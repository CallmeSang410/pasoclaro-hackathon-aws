"""PasoClaro API - Lambda handler for API Gateway HTTP API (payload v2.0).

Implemented routes:
    POST /documentos                         -> photo (base64) -> S3 -> Bedrock Nova Lite -> DynamoDB
    GET  /documentos?session_id=...          -> all documents of a session (DynamoDB Query)
    GET  /documentos/{id}?session_id=...     -> one document + presigned image URL
    PUT  /documentos/{id}/progreso?session_id=...  -> mark completed steps (UpdateItem)
    POST /audio                              -> Polly (standard, Lupe) mp3 of a document or free text
"""

import base64
import binascii
import json
import os
import re
import traceback
import uuid
from datetime import datetime, timezone
from decimal import Decimal

import boto3
from boto3.dynamodb.conditions import Key
from botocore.config import Config

BUCKET = os.environ["BUCKET_NAME"]
TABLE = os.environ["TABLE_NAME"]
MODEL_ID = os.environ.get("MODEL_ID", "us.amazon.nova-lite-v1:0")

# Clients created once per container (reused across invocations).
s3 = boto3.client("s3")
table = boto3.resource("dynamodb").Table(TABLE)
# API Gateway cuts the request at ~29-30 s, so Bedrock must answer before that.
bedrock = boto3.client(
    "bedrock-runtime",
    config=Config(read_timeout=22, connect_timeout=3, retries={"total_max_attempts": 2, "mode": "standard"}),
)

polly = boto3.client("polly")

MAX_IMAGE_BYTES = 4 * 1024 * 1024  # Lambda sync payload limit is 6 MB (base64 adds ~33%)
PRESIGNED_TTL = 900  # seconds the image URL returned by GET /documentos/{id} stays valid
AUDIO_URL_TTL = 3600  # seconds the mp3 URL returned by POST /audio stays valid
MAX_AUDIO_CHARS = 3000  # Polly SynthesizeSpeech limit for plain text
POLLY_VOICE = "Lupe"  # Spanish (US); neural is not available in us-east-2, so engine=standard
CIERRE_AUDIO = "Recuerda: esta informacion no reemplaza la consulta con tu medico."

SYSTEM_PROMPT = """Eres un asistente que ayuda a personas sin formacion medica a entender documentos de salud \
(recetas, ordenes de laboratorio, resultados, indicaciones de alta, citas, etc.).
Lee la imagen del documento y responde UNICAMENTE con un objeto JSON valido, sin texto adicional ni bloques de codigo, \
con exactamente estas claves:
{
  "tipo_documento": "string corto, p. ej. 'Receta medica'",
  "resumen": "explicacion en espanol muy sencillo (nivel primaria), 2 a 4 frases, sin tecnicismos",
  "pasos": ["Tomar Amoxicilina 500 mg 3 veces al dia (cada 8 horas) durante 7 dias.", "otro paso concreto", "..."],
  "aviso_medico": "recordatorio breve de que esto no sustituye la consulta con un profesional de salud, \
mas cualquier senal de alarma relevante"
}
Reglas: los pasos deben ser acciones claras y ordenadas (maximo 8). \
Escribe las frecuencias de los medicamentos de forma explicita y simple, diciendo cuantas veces al dia y luego el intervalo \
entre parentesis, p. ej. "2 veces al dia (cada 12 horas)", "3 veces al dia (cada 8 horas)", "1 vez al dia (cada 24 horas)"; \
nunca escribas "una vez cada 12 horas". No inventes datos que no aparezcan en el documento; \
si algo no se lee, dilo. Si la imagen no es un documento de salud o no se puede leer, devuelve "pasos": [] y explicalo en "resumen"."""


class BadRequest(Exception):
    pass


def _json_default(o):
    # DynamoDB returns every number as Decimal; send them as JSON numbers, not strings.
    if isinstance(o, Decimal):
        return int(o) if o == o.to_integral_value() else float(o)
    return str(o)


def _response(status, body):
    return {
        "statusCode": status,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps(body, ensure_ascii=False, default=_json_default),
    }


def _parse_body(event):
    raw = event.get("body") or ""
    if event.get("isBase64Encoded"):
        raw = base64.b64decode(raw).decode("utf-8")
    try:
        return json.loads(raw) if raw else {}
    except json.JSONDecodeError as e:
        raise BadRequest(f"Body no es JSON valido: {e}") from e


def _decode_image(data):
    """Decode base64 (optionally a data URL) and detect the format from magic bytes."""
    if not data or not isinstance(data, str):
        raise BadRequest("Falta 'imagen_base64'")
    data = re.sub(r"^data:image/[a-zA-Z]+;base64,", "", data.strip())
    try:
        img = base64.b64decode(data, validate=False)
    except (binascii.Error, ValueError) as e:
        raise BadRequest("'imagen_base64' no es base64 valido") from e
    if len(img) > MAX_IMAGE_BYTES:
        raise BadRequest(f"Imagen demasiado grande ({len(img)} bytes, max {MAX_IMAGE_BYTES})")
    if img.startswith(b"\xff\xd8\xff"):
        return img, "jpeg"
    if img.startswith(b"\x89PNG\r\n\x1a\n"):
        return img, "png"
    if img[:4] == b"RIFF" and img[8:12] == b"WEBP":
        return img, "webp"
    if img[:6] in (b"GIF87a", b"GIF89a"):
        return img, "gif"
    raise BadRequest("Formato de imagen no soportado (usa JPEG, PNG, WEBP o GIF)")


def _extract_json(text):
    """Nova sometimes wraps JSON in ```json fences or adds text; grab the outermost object."""
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end == -1:
        raise ValueError(f"El modelo no devolvio JSON: {text[:200]}")
    return json.loads(text[start : end + 1])


# Matches "cada 12 horas" plus whatever frequency wording the model put around it
# ("una vez", "1 vez al dia (", "2 veces al día (", trailing ")"), so the whole phrase is rewritten.
_FREQ_RE = re.compile(
    r"(?:\b(?:\d+|una|un|dos|tres|cuatro)\s+(?:vez|veces)\s+(?:al\s+d[ií]a\s*)?)?"
    r"\(?\s*cada\s+(\d+)\s*(?:horas|hrs?|h)\b(?:\s*\))?",
    re.IGNORECASE,
)


def _frecuencia(match):
    horas = int(match.group(1))
    if horas <= 0:
        return match.group(0)
    if horas < 24 and 24 % horas == 0:
        n = 24 // horas
        return f"{n} {'vez' if n == 1 else 'veces'} al día (cada {horas} horas)"
    if horas == 24:
        return "1 vez al día (cada 24 horas)"
    if horas % 24 == 0:
        return f"1 vez cada {horas // 24} días (cada {horas} horas)"
    return f"cada {horas} horas"


def normalizar_frecuencias(texto):
    """Deterministic: the LLM gets 24/N wrong, so frequencies are computed here, not by Nova."""
    return _FREQ_RE.sub(_frecuencia, texto)


def _analyze_with_nova(img, fmt):
    resp = bedrock.converse(
        modelId=MODEL_ID,
        system=[{"text": SYSTEM_PROMPT}],
        messages=[
            {
                "role": "user",
                "content": [
                    {"image": {"format": fmt, "source": {"bytes": img}}},
                    {
                        "text": "Analiza este documento y responde solo con el JSON indicado. "
                        "Recuerda: cada medicamento con su frecuencia como 'N veces al dia (cada X horas)', "
                        "por ejemplo 'cada 12 horas' se escribe '2 veces al dia (cada 12 horas)'."
                    },
                ],
            }
        ],
        inferenceConfig={"maxTokens": 1500, "temperature": 0.2},
    )
    text = "".join(c.get("text", "") for c in resp["output"]["message"]["content"])
    data = _extract_json(text)
    pasos = data.get("pasos") or []
    return {
        "tipo_documento": str(data.get("tipo_documento", "")),
        "resumen": str(data.get("resumen", "")),
        "pasos": [normalizar_frecuencias(str(p)) for p in pasos if str(p).strip()],
        "aviso_medico": str(
            data.get("aviso_medico")
            or "Esta informacion no sustituye la consulta con un profesional de salud."
        ),
    }


def crear_documento(event):
    body = _parse_body(event)
    img, fmt = _decode_image(body.get("imagen_base64"))
    session_id = str(body.get("session_id") or uuid.uuid4())
    doc_id = str(uuid.uuid4())
    s3_key = f"documentos/{session_id}/{doc_id}.{fmt}"

    s3.put_object(Bucket=BUCKET, Key=s3_key, Body=img, ContentType=f"image/{fmt}")
    analisis = _analyze_with_nova(img, fmt)

    item = {
        "session_id": session_id,
        "doc_id": doc_id,
        "s3_key": s3_key,
        **analisis,
        "pasos_completados": [],
        "creado_en": datetime.now(timezone.utc).isoformat(),
    }
    table.put_item(Item=item)
    return _response(201, item)


def _session_id_param(event):
    session_id = ((event.get("queryStringParameters") or {}).get("session_id") or "").strip()
    if not session_id:
        raise BadRequest("Falta el parametro de query 'session_id'")
    if len(session_id) > 128:
        raise BadRequest("'session_id' demasiado largo (max 128)")
    return session_id


def listar_documentos(event):
    session_id = _session_id_param(event)
    # Paginator from the resource's client keeps native Python types and follows LastEvaluatedKey.
    paginator = table.meta.client.get_paginator("query")
    items = []
    for page in paginator.paginate(TableName=TABLE, KeyConditionExpression=Key("session_id").eq(session_id)):
        items.extend(page["Items"])
    # doc_id is a random UUID, so sort by creation date (newest first) in code.
    items.sort(key=lambda d: d.get("creado_en", ""), reverse=True)
    return _response(200, {"session_id": session_id, "total": len(items), "documentos": items})


def obtener_documento(event):
    session_id = _session_id_param(event)
    doc_id = (event.get("pathParameters") or {}).get("id", "")
    item = table.get_item(Key={"session_id": session_id, "doc_id": doc_id}).get("Item")
    if item is None:
        return _response(404, {"error": "Documento no encontrado"})
    item["imagen_url"] = s3.generate_presigned_url(
        "get_object", Params={"Bucket": BUCKET, "Key": item["s3_key"]}, ExpiresIn=PRESIGNED_TTL
    )
    return _response(200, item)


def validar_indices(valor, num_pasos):
    """Return the step indices sorted and without duplicates, or raise BadRequest."""
    # bool is a subclass of int in Python, so exclude it explicitly (true/false are not indices).
    if not isinstance(valor, list) or any(isinstance(i, bool) or not isinstance(i, int) for i in valor):
        raise BadRequest("'pasos_completados' debe ser una lista de enteros")
    fuera = sorted({i for i in valor if i < 0 or i >= num_pasos})
    if fuera:
        raise BadRequest(f"Indices fuera de rango {fuera}: el documento tiene {num_pasos} pasos (0 a {num_pasos - 1})")
    return sorted(set(valor))


def actualizar_progreso(event):
    session_id = _session_id_param(event)
    doc_id = (event.get("pathParameters") or {}).get("id", "")
    body = _parse_body(event)
    if "pasos_completados" not in body:
        raise BadRequest("Falta 'pasos_completados'")
    key = {"session_id": session_id, "doc_id": doc_id}

    # Need the number of steps to validate the indices.
    item = table.get_item(Key=key, ProjectionExpression="pasos").get("Item")
    if item is None:
        return _response(404, {"error": "Documento no encontrado"})
    num_pasos = len(item.get("pasos", []))
    completados = validar_indices(body["pasos_completados"], num_pasos)

    try:
        updated = table.update_item(
            Key=key,
            UpdateExpression="SET pasos_completados = :c, actualizado_en = :t",
            ConditionExpression="attribute_exists(doc_id)",  # never create a new document
            ExpressionAttributeValues={":c": completados, ":t": datetime.now(timezone.utc).isoformat()},
            ReturnValues="ALL_NEW",
        )["Attributes"]
    except table.meta.client.exceptions.ConditionalCheckFailedException:
        return _response(404, {"error": "Documento no encontrado"})
    updated["progreso"] = f"{len(completados)}/{num_pasos}"
    return _response(200, updated)


_EMOJI_RE = re.compile(
    "[\U0001f000-\U0001faff\U00002600-\U000027bf\U00002b00-\U00002bff"
    "\U0000fe00-\U0000fe0f\U0000200d\U000020e3\U000e0000-\U000e007f]"
)


def limpiar_texto(texto):
    """Strip markdown and emojis so Polly reads only plain words."""
    t = str(texto)
    t = re.sub(r"```.*?```", " ", t, flags=re.DOTALL)  # code blocks
    t = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", t)  # [text](url) / images -> text
    t = re.sub(r"(?m)^\s{0,3}(?:#{1,6}|>|[-*+])\s+", "", t)  # headings, quotes, bullets
    t = re.sub(r"(\*\*|__|\*|_|~~|`)", "", t)  # bold, italics, strike, inline code
    t = _EMOJI_RE.sub("", t)
    t = re.sub(r"[\x00-\x1f\x7f]", " ", t)  # control chars (also newlines)
    return re.sub(r"\s+", " ", t).strip()


def _texto_documento(doc):
    partes = [doc.get("resumen", "")]
    partes += [f"Paso {n}: {p}" for n, p in enumerate(doc.get("pasos", []), start=1)]
    partes.append(CIERRE_AUDIO)
    # Make sure every part ends with a pause so Polly does not run sentences together.
    return " ".join(p if p.rstrip().endswith((".", "!", "?", ":")) else f"{p}." for p in partes if p.strip())


def _s3_existe(key):
    resp = s3.list_objects_v2(Bucket=BUCKET, Prefix=key, MaxKeys=1)
    return any(o["Key"] == key for o in resp.get("Contents", []))


def generar_audio(event):
    body = _parse_body(event)
    reutilizado = False

    if body.get("doc_id") or body.get("session_id"):
        session_id, doc_id = str(body.get("session_id") or ""), str(body.get("doc_id") or "")
        if not session_id or not doc_id:
            raise BadRequest("Para audio de documento se necesitan 'session_id' y 'doc_id'")
        s3_key = f"audio/{session_id}/{doc_id}.mp3"
        if _s3_existe(s3_key):
            reutilizado = True  # already synthesized: skip Polly
        else:
            doc = table.get_item(Key={"session_id": session_id, "doc_id": doc_id}).get("Item")
            if doc is None:
                return _response(404, {"error": "Documento no encontrado"})
            texto = limpiar_texto(_texto_documento(doc))
    elif "texto" in body:
        texto = limpiar_texto(body["texto"])
        s3_key = f"audio/textos/{uuid.uuid4()}.mp3"
    else:
        raise BadRequest("Manda {'session_id','doc_id'} o {'texto'}")

    if not reutilizado:
        if not texto:
            raise BadRequest("El texto esta vacio")
        if len(texto) > MAX_AUDIO_CHARS:
            raise BadRequest(f"Texto demasiado largo ({len(texto)} caracteres, max {MAX_AUDIO_CHARS})")
        resp = polly.synthesize_speech(
            Text=texto, VoiceId=POLLY_VOICE, Engine="standard", OutputFormat="mp3", TextType="text"
        )
        with resp["AudioStream"] as stream:
            s3.put_object(Bucket=BUCKET, Key=s3_key, Body=stream.read(), ContentType="audio/mpeg")

    url = s3.generate_presigned_url("get_object", Params={"Bucket": BUCKET, "Key": s3_key}, ExpiresIn=AUDIO_URL_TTL)
    return _response(200, {"audio_url": url, "reutilizado": reutilizado})


ROUTES = {
    "POST /documentos": crear_documento,
    "GET /documentos": listar_documentos,
    "GET /documentos/{id}": obtener_documento,
    "PUT /documentos/{id}/progreso": actualizar_progreso,
    "POST /audio": generar_audio,
}


def handler(event, context):
    route = event.get("routeKey", "")
    fn = ROUTES.get(route)
    if fn is None:
        return _response(404, {"error": f"Ruta no encontrada: {route}"})
    try:
        return fn(event)
    except BadRequest as e:
        return _response(400, {"error": str(e)})
    except Exception:  # top-level: full trace goes to CloudWatch, client gets a clean 500
        traceback.print_exc()
        return _response(500, {"error": "Error interno procesando la solicitud"})
