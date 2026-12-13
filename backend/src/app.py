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
import unicodedata
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from difflib import SequenceMatcher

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
MAX_PASOS = 8
MAX_PASOS_FORMULARIO = 10  # one step per field, easy fields grouped
CATEGORIAS = ("salud", "tramite", "formulario", "otro")
AVISO_FORMULARIO = "Revisa todo antes de enviar o entregar el formulario."
NOTA_DATO_PRIVADO = "Escribe esto tú mismo, no lo compartas con nadie."
# Where common personal data is printed (Latin America); used when the model only says "lo sabes tu" (accents stripped).
_DONDE_CONOCIDO = (
    (r"\bnis\b|recibo de luz", "está en tu recibo de luz"),
    (r"recibo de(?:l)? agua", "está en tu recibo de agua"),
    (r"\bnss\b|seguro social|\binss\b|\bimss\b|\biess\b",
     "está en tu carnet del seguro social (INSS, IMSS, IESS, etc.)"),
    (r"cuenta bancaria|numero de cuenta|\biban\b", "está en tu libreta o estado de cuenta del banco"),
    (r"cedula|\bdni\b|\bine\b|documento de identidad", "está en tu documento de identidad (cédula, DNI, INE, etc.)"),
)
# Fields that can be grouped into one step when a form has more than 10 fields (accents stripped).
_CAMPO_FACIL_RE = re.compile(
    r"nombre|apellido|direccion|domicilio|telefono|celular|correo|e-?mail|fecha de nacimiento|sexo|genero|edad"
)
# Form fields the user must fill alone (accents already stripped before matching).
_DATO_PRIVADO_RE = re.compile(
    r"contrasena|password|\bclave\b(?! de elector| unica| catastral)|\bpin\b|\bcvv\b|\bcvc\b|codigo de seguridad|codigo de verificacion"
    r"|tarjeta de (?:credito|debito)|numero de (?:la )?tarjeta|cuenta bancaria|numero de (?:la )?cuenta|\biban\b"
)
PREFIJO_NO_SE_LEE = "⚠️ No se lee bien:"
_NO_SE_LEE_RE = re.compile(r"^\W*no se lee bien\s*[:\-.,]?\s*", re.IGNORECASE)
AVISO_POR_DEFECTO = {
    "salud": "Esta información no sustituye la consulta con un profesional de salud.",
    "tramite": "Confirma los requisitos, montos y fechas directamente en la institución correspondiente.",
    "formulario": AVISO_FORMULARIO,
    "otro": "Si tienes dudas sobre este documento, consúltalo con la persona o institución que lo emitió.",
}
MAX_CIERRE_AUDIO = 200  # the closing sentence of the audio stays short
ENCABEZADO_ALARMA = "Señales de alarma, busca atención médica de inmediato si:"
MAX_ALARMA_AUDIO = 400  # the alarm part of the audio closing is never cut to the short-closing limit
# Steps that talk about urgent care; used when the model leaves senales_alarma empty (accents stripped).
_PASO_URGENCIA_RE = re.compile(r"urgencia|emergencia")
# Words that mean "go get help" at the start of an alarm sign, before its "si ..." condition (accents stripped).
_ACCION_AYUDA_RE = re.compile(r"urgencia|emergencia|medic|doctor|hospital|acud|llam|busca|\bve\b|\bir\b|regres|consulta")
AVISO_RESUMEN_VERIFICAR = (
    "Atencion: parte de este documento no se lee bien. Los datos marcados pueden estar equivocados; "
    "confirmalos antes de seguirlos."
)
MIN_PARECIDO_NOMBRE = 0.8  # copied vs interpreted drug name; "Amxclvnto" vs "Amoxicilina" = 0.60

SYSTEM_PROMPT = """Eres PasoClaro, un asistente que ayuda a personas de Latinoamerica, sobre todo adultos mayores y \
personas con discapacidad, a entender documentos y papeles del dia a dia, explicados en lenguaje muy sencillo. \
Aceptas tres tipos de documentos:
- salud: recetas, ordenes de laboratorio, resultados, indicaciones de alta, citas medicas, etc.
- tramite: recibos de luz o agua, constancias del seguro social (INSS, IMSS, IESS, etc.), requisitos del documento \
de identidad (cédula, DNI, INE, etc.), matricula escolar o universitaria, \
cartas o notificaciones oficiales, facturas, contratos, etc.
- formulario: un formulario para llenar, en papel o en una captura de pantalla de una pagina web o app \
(solicitudes, inscripciones, registros, fichas de matricula, formularios del seguro social, etc.).
Lee la imagen y responde UNICAMENTE con un objeto JSON valido, sin texto adicional ni bloques de codigo, \
con exactamente estas claves:
{
  "categoria": "salud" o "tramite" o "formulario" o "otro",
  "tipo_documento": "string corto, p. ej. 'Receta medica' o 'Recibo de luz'",
  "datos_clave": [{"tipo": "medicamento" o "dosis" o "monto" o "fecha", \
"texto_original": "copia letra por letra EXACTAMENTE lo que se ve escrito, aunque parezca un error o una abreviatura; \
pon ? en cada caracter que no se distingue", "interpretacion": "el valor que crees que es (nombre, numero o fecha), \
no una descripcion", "seguro": true o false}],
  "campos": [{"nombre": "nombre del campo tal como aparece, sin asteriscos", "que_escribir": "que escribir, en \
palabras simples, empezando con un verbo (escribe, marca, elige)", "donde_encontrarlo": "en que documento o lugar \
encuentra la persona ese dato", "privado": true o false}],
  "resumen": "explicacion en espanol muy sencillo (nivel primaria), 2 a 4 frases, sin tecnicismos",
  "pasos": ["accion concreta con los nombres, dosis, montos y fechas exactos del documento", "..."],
  "requiere_verificacion": true o false,
  "pago": {"monto": "monto total a pagar copiado exactamente como aparece, con su moneda, o null", \
"fecha_limite": "fecha limite de pago copiada exactamente como aparece, o null", \
"fecha_corte": "fecha de corte o suspension del servicio por falta de pago copiada exactamente como aparece, o null"},
  "senales_alarma": ["cada situacion en la que el documento dice buscar ayuda medica urgente (ir a urgencias, llamar \
al medico de inmediato), escrita con las palabras del documento y sin la accion: solo la condicion"]
}
Reglas:
1. Usa "categoria": "otro" y "pasos": [] SOLO si la imagen no es un documento o no se puede leer; explicalo en "resumen". \
Todo documento legible de salud, tramite o formulario debe tener pasos.
2. Los pasos deben ser acciones claras, concretas y ordenadas (maximo 8; para formularios maximo 10). \
Incluye un paso por cada medicamento, indicacion, examen, cita, pago, requisito y senal de alarma del documento; \
no omitas ninguno (si no caben, junta los mas sencillos). Nunca agregues duraciones, montos ni datos que no esten escritos. \
Un paso de pago dice el monto exacto con su moneda y la fecha limite, tal como aparecen en el documento.
3. Escribe las frecuencias de los medicamentos de forma explicita y simple, diciendo cuantas veces al dia y luego el \
intervalo entre parentesis, p. ej. "2 veces al dia (cada 12 horas)", "3 veces al dia (cada 8 horas)", \
"1 vez al dia (cada 24 horas)"; nunca escribas "una vez cada 12 horas".
4. NO adivines. Si el documento es manuscrito o algo no se lee con seguridad (sobre todo nombres de medicamentos, \
dosis, montos, fechas o nombres de instituciones), no lo completes con suposiciones: escribe ese paso empezando \
exactamente con "⚠️ No se lee bien:", di que parte no se lee y recomienda confirmarlo con el farmaceutico \
(salud) o en la institucion (tramite). En ese caso pon "requiere_verificacion": true; si todo se lee con seguridad, false.
5. En "datos_clave" incluye cada nombre de medicamento, dosis, monto y fecha importante. "texto_original" es una copia \
fiel de la imagen, NO tu correccion: si dice "Amxclvnto" escribe "Amxclvnto". Marca "seguro": false si tuviste que \
deducir o completar letras o numeros.
6. No inventes datos que no aparezcan en el documento.
7. Si es formulario, llena "campos" con TODOS los campos del formulario, en orden, uno por campo (no agrupes, no \
omitas ninguno, aunque sean mas de 10), y deja "pasos": []. Fuera de los formularios, "campos" va vacio. \
"donde_encontrarlo" dice en que documento personal esta el dato, nunca en que parte del formulario: p. ej. "está en \
tu documento de identidad (cédula, DNI, INE, etc.)", "está en tu carnet del seguro social (INSS, IMSS, IESS, etc.)", \
"está en tu recibo de luz", "está en tu libreta o estado de cuenta del \
banco"; solo si es algo que la persona ya sabe o elige (telefono, correo, contrasena), "lo sabes tú" o "lo eliges tú". \
"privado": true si el campo pide \
contrasena, PIN, clave o datos bancarios. En un formulario "datos_clave" va vacio salvo montos o fechas impresos.
8. NUNCA escribas ni sugieras datos de la persona (nombres, numeros, fechas, contrasenas): solo explica que va en \
cada campo. "que_escribir" nunca lleva valores de ejemplo inventados.
9. Usa el pais, la moneda y los nombres de instituciones tal como aparecen en el documento (moneda, \
siglas de instituciones, nombres de oficinas). Si el documento no dice el pais, no asumas ninguno ni conviertas monedas: copia la moneda tal como esta escrita.
10. Escribe en espanol neutro y trata a la persona de "tu" en todo el texto (toma, paga, acude, revisa; nunca \
tome, pague, acuda, revise, ni voseo como toma vos o pagá), sin modismos ni palabras de un solo pais.
11. En "senales_alarma" incluye TODAS las senales de alarma o urgencia que el documento menciona, aunque tambien \
esten en los pasos o en el aviso. Si el documento no menciona ninguna, deja []. No inventes senales que no esten \
escritas.
12. Si es un recibo, factura o aviso de cobro, llena "pago" con los valores del documento (copiados tal cual, sin \
calcular ni convertir). Si el documento no es un cobro, o un dato no aparece, usa null."""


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
    r"(?:\(\s*)?\bcada\s+(\d+)\s*(?:horas|hrs?|h)\b(?:\s*\))?",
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
                        "por ejemplo 'cada 12 horas' se escribe '2 veces al dia (cada 12 horas)'. "
                        "Si algo no se lee con seguridad, no adivines: usa el prefijo de la regla 4."
                    },
                ],
            }
        ],
        inferenceConfig={"maxTokens": 1500, "temperature": 0.2},
    )
    text = "".join(c.get("text", "") for c in resp["output"]["message"]["content"])
    return normalizar_analisis(_extract_json(text))


def _es_verdadero(valor):
    return valor is True or str(valor).strip().lower() in ("true", "si", "sí", "1")


def _sin_acentos(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()


def dato_dudoso(dato):
    """Decide in code whether the model guessed a key value: it tends to "correct" illegible text silently."""
    original = str(dato.get("texto_original", "")).strip()
    interpretacion = str(dato.get("interpretacion", "")).strip()
    if not original:
        return False
    if dato.get("seguro") is not None and not _es_verdadero(dato.get("seguro")):
        return True
    if "?" in original:
        return True
    tipo = str(dato.get("tipo", "")).lower()
    if tipo == "medicamento" and interpretacion:
        a = re.sub(r"[^a-z]", "", _sin_acentos(original))
        b = re.sub(r"[^a-z]", "", _sin_acentos(interpretacion))
        # A faithful copy contained in the interpretation is fine (e.g. a clear name expanded with its full form).
        if a and a not in b and SequenceMatcher(None, a, b).ratio() < MIN_PARECIDO_NOMBRE:
            return True
    if tipo in ("dosis", "monto", "fecha"):
        numeros_interp = re.findall(r"\d+", interpretacion)
        # Only compare when the interpretation is a value; the model sometimes writes a label ("Monto total").
        if numeros_interp and re.findall(r"\d+", original) != numeros_interp:
            return True
    return False


def _paso_usa_dato(paso, dato):
    """Loose match: the model rewrites values ("470 mg" vs "470mg"), so compare names by word and values by digits."""
    interp = str(dato.get("interpretacion", ""))
    original = str(dato.get("texto_original", ""))
    if str(dato.get("tipo", "")).lower() == "medicamento":
        palabras_paso = set(re.findall(r"[a-z]+", _sin_acentos(paso)))
        nombres = [w for w in re.findall(r"[a-z]+", _sin_acentos(interp)) if len(w) >= 4]
        return any(w in palabras_paso for w in nombres)
    numeros = re.findall(r"\d+", interp) or re.findall(r"\d+", original)
    numeros_paso = re.findall(r"\d+", paso)
    return bool(numeros) and all(n in numeros_paso for n in numeros)


def marcar_pasos_dudosos(pasos, dudosos, categoria):
    """Prefix every step that uses a guessed value and show what the paper really says.

    Returns (pasos, sueltos): sueltos is a warning for guessed values no step mentions, or "".
    """
    quien = _quien_confirma(categoria)
    pasos = list(pasos)
    no_usados = []
    for dato in dudosos:
        original = str(dato.get("texto_original", "")).strip()
        nota = f'(en el documento dice "{original}"; confirmalo con {quien})'
        usados = [i for i, p in enumerate(pasos) if _paso_usa_dato(p, dato)]
        for i in usados:
            if nota not in pasos[i]:
                cuerpo = pasos[i][len(PREFIJO_NO_SE_LEE):].strip() if pasos[i].startswith(PREFIJO_NO_SE_LEE) else pasos[i]
                pasos[i] = f"{PREFIJO_NO_SE_LEE} {cuerpo} {nota}"
        if not usados:
            no_usados.append(f'"{original}"')
    sueltos = f"{PREFIJO_NO_SE_LEE} {', '.join(no_usados)}. Confirmalo con {quien}." if no_usados else ""
    return pasos, sueltos


def _quien_confirma(categoria):
    return "el farmaceutico" if categoria == "salud" else "la institucion correspondiente"


def max_pasos(categoria):
    return MAX_PASOS_FORMULARIO if categoria == "formulario" else MAX_PASOS


def nota_dato_privado(paso):
    """Form steps about passwords, PINs or bank data always end telling the user to type it alone."""
    plano = _sin_acentos(paso)
    if not _DATO_PRIVADO_RE.search(plano) or _sin_acentos(NOTA_DATO_PRIVADO) in plano:
        return paso
    paso = paso.rstrip()
    separador = " " if paso.endswith((".", "!", "?")) else ". "
    return f"{paso}{separador}{NOTA_DATO_PRIVADO}"


def _donde_conocido(nombre):
    plano = _sin_acentos(nombre)
    return next((donde for patron, donde in _DONDE_CONOCIDO if re.search(patron, plano)), "")


def _campo(campo):
    """Return (nombre, que, donde) cleaned up; 'donde' falls back to a known document for common personal data."""
    nombre = re.sub(r"\s*\*\s*", " ", str(campo.get("nombre", ""))).strip(" :")
    que = str(campo.get("que_escribir", "")).strip().rstrip(".")
    donde = str(campo.get("donde_encontrarlo", "")).strip().rstrip(".")
    if "formulario" in _sin_acentos(donde):  # "esta en la primera parte del formulario" helps nobody
        donde = ""
    # The model answers "lo sabes tu" by default, even for data printed on a known document.
    if not donde or re.fullmatch(r"lo (?:sabes|eliges) tu", _sin_acentos(donde)):
        donde = _donde_conocido(nombre) or donde
    return nombre, que, donde


def pasos_de_formulario(campos, limite=MAX_PASOS_FORMULARIO):
    """Build one step per form field in code, so format, grouping and privacy notes do not depend on the model.

    If there are more fields than steps, the easy ones (name, address, phone...) are grouped into one step.
    Private fields (password, PIN, bank data) are never grouped or dropped.
    """
    items = []
    for c in campos or []:
        if not isinstance(c, dict):
            continue
        nombre, que, donde = _campo(c)
        if not nombre:
            continue
        privado = _es_verdadero(c.get("privado")) or bool(_DATO_PRIVADO_RE.search(_sin_acentos(nombre)))
        facil = not privado and bool(_CAMPO_FACIL_RE.search(_sin_acentos(nombre)))
        detalle = ", ".join(x for x in (que, donde) if x)
        texto = f"Campo '{nombre}': {detalle}." if detalle else f"Campo '{nombre}'."
        if privado:
            texto = f"{texto} {NOTA_DATO_PRIVADO}"
        items.append({"nombre": nombre, "que": que, "donde": donde, "texto": texto, "facil": facil})

    faciles = [i for i in items if i["facil"]]
    if len(items) > limite and len(faciles) >= 2:
        primero = items.index(faciles[0])
        agrupado = _paso_agrupado(faciles)
        items = [i for i in items if not i["facil"]]
        items.insert(primero, {"texto": agrupado})
    return juntar_sobrantes([i["texto"] for i in items], limite)


def _lista(partes):
    return partes[0] if len(partes) == 1 else ", ".join(partes[:-1]) + f" y {partes[-1]}"


def _paso_agrupado(faciles):
    """One compact step: "Campos 'A', 'B' y 'C': escribe tu a, tu b y tu c; lo sabes tú." (each 'donde' once)."""
    nombres = _lista([f"'{i['nombre']}'" for i in faciles])
    ques = [i["que"] for i in faciles if i["que"]]
    if ques and all(_sin_acentos(q).startswith("escribe ") for q in ques):
        que = "escribe " + _lista([q[len("escribe "):] for q in ques])
    else:
        que = "; ".join(ques)
    dondes = list(dict.fromkeys(i["donde"] for i in faciles if i["donde"]))  # unique, in order
    detalle = "; ".join(x for x in (que, "; ".join(dondes)) if x) or "escribe tus datos personales"
    return f"Campos {nombres}: {detalle}."


def juntar_sobrantes(pasos, limite):
    """Never drop form steps silently: whatever does not fit goes into the last step."""
    if len(pasos) <= limite:
        return list(pasos)
    return list(pasos[: limite - 1]) + [" ".join(pasos[limite - 1 :])]


def limpiar_senal(senal):
    """Keep only the condition: "Acude a urgencias si tienes dolor de pecho" -> "tienes dolor de pecho".

    The text before "si" is removed only when it is a call for help, so "dolor de pecho si caminas" stays intact.
    """
    senal = str(senal).strip().rstrip(".;")
    m = re.match(r"^(.*?)\bsi\s+(.+)$", senal, flags=re.IGNORECASE)
    if m and (not m.group(1).strip() or _ACCION_AYUDA_RE.search(_sin_acentos(m.group(1)))):
        senal = m.group(2).strip()
    return senal


def senales_de_alarma(data, pasos):
    """Alarm signs from the model's internal field, or recovered from steps that mention urgent care."""
    senales = [str(x) for x in (data.get("senales_alarma") or []) if str(x).strip()]
    if not senales:
        senales = [p for p in pasos if _PASO_URGENCIA_RE.search(_sin_acentos(p))]
    senales = [normalizar_frecuencias(limpiar_senal(x)) for x in senales]
    # They follow a colon: "Dolor de pecho" -> "dolor de pecho" (acronyms such as "TA" stay as they are).
    senales = [x[0].lower() + x[1:] if len(x) > 1 and not x[:2].isupper() else x for x in senales]
    return list(dict.fromkeys(x for x in senales if x))  # unique, in order


def agregar_alarma(aviso, senales):
    """Always end 'aviso' with the alarm signs, even if the model already mentioned them in other words."""
    if not senales:
        return aviso
    return f"{aviso.rstrip()} {ENCABEZADO_ALARMA} {'; '.join(senales)}.".strip()


def _valor_pago(valor):
    """A payment value is usable only if it has digits (the model sometimes writes a label or "no indica")."""
    valor = str(valor or "").strip().rstrip(".")
    valor = re.sub(r"^(?:el|del)\s+", "", valor, flags=re.IGNORECASE)
    return valor if re.search(r"\d", valor) else ""


def _entero(numero):
    """ "1,250.00" / "1.250,00" / "850" -> "1250" / "1250" / "850": integer part without separators or cents."""
    return re.sub(r"\D", "", re.sub(r"[.,]\d{1,2}$", "", numero))


def _menciona_monto(paso, monto):
    clave = _entero(next(iter(re.findall(r"\d[\d.,]*", monto)), ""))
    return bool(clave) and clave in {_entero(n) for n in re.findall(r"\d[\d.,]*", paso)}


def _menciona_fecha(paso, fecha):
    """Same day and year, whatever the month looks like ("15/12/2026" vs "15 de diciembre de 2026")."""
    numeros = re.findall(r"\d+", fecha)
    if not numeros:
        return False
    dia = numeros[0].lstrip("0")
    anio = next((n for n in numeros if len(n) == 4), None)
    del_paso = {n.lstrip("0") for n in re.findall(r"\d+", paso)}
    return dia in del_paso and (anio is None or anio in del_paso)


def paso_de_pago(pago):
    """First step of a bill, built in code: amount, due date and cut-off date exactly as printed."""
    if not isinstance(pago, dict):
        return ""
    monto = _valor_pago(pago.get("monto"))
    limite = _valor_pago(pago.get("fecha_limite"))
    corte = _valor_pago(pago.get("fecha_corte"))
    if not monto and not limite:
        return ""
    paso = f"Paga {monto or 'el total del recibo'}"
    paso += f" a más tardar el {limite} (fecha límite de pago)." if limite else "."
    if corte:
        paso += f" Si no pagas, te pueden cortar el servicio a partir del {corte} (fecha de corte)."
    return paso


def repite_pago(paso, pago):
    """True for model steps that only repeat the payment step (same amount, due date or cut-off date)."""
    if not isinstance(pago, dict):
        return False
    plano = _sin_acentos(paso)
    if not re.search(r"\bpag|\bcort|suspen|fecha limite|vence", plano):
        return False
    monto = _valor_pago(pago.get("monto"))
    fechas = [_valor_pago(pago.get(k)) for k in ("fecha_limite", "fecha_corte")]
    return bool(monto and _menciona_monto(paso, monto)) or any(f and _menciona_fecha(paso, f) for f in fechas)


def normalizar_analisis(data):
    """Enforce the response contract in code: the model does not always follow the format exactly."""
    categoria = str(data.get("categoria", "")).strip().lower().replace("á", "a")
    if categoria not in CATEGORIAS:
        categoria = "otro"
    limite = max_pasos(categoria)
    paso_pago = ""
    if categoria == "formulario":
        # Preferred: structured fields. Fallback: the model's own steps, merging the overflow instead of cutting it.
        fuente = pasos_de_formulario(data.get("campos"), limite) or juntar_sobrantes(
            [str(p) for p in (data.get("pasos") or []) if str(p).strip()], limite
        )
    else:
        fuente = [str(p) for p in (data.get("pasos") or [])]
        if categoria == "tramite":
            # Bills: paying always comes first, with amount, due date and cut-off date.
            paso_pago = paso_de_pago(data.get("pago"))
            if paso_pago:
                fuente = [paso_pago] + [p for p in fuente if not repite_pago(p, data["pago"])]
        fuente = fuente[:limite]
    pasos = []
    for p in fuente:
        p = str(p).strip()
        if not p:
            continue
        # Same prefix always, whatever variant the model wrote ("No se lee bien:", "(!) no se lee bien -", ...).
        p = _NO_SE_LEE_RE.sub(PREFIJO_NO_SE_LEE + " ", p, count=1)
        p = normalizar_frecuencias(p)
        if categoria == "formulario":
            p = nota_dato_privado(p)
        pasos.append(p)
    # Built in code, never taken from the model: it copied one category's template into another
    # ("Revisa todo antes de enviar el formulario" or "confirmar los montos" on a prescription).
    aviso = AVISO_POR_DEFECTO[categoria]
    dudosos = [d for d in (data.get("datos_clave") or []) if isinstance(d, dict) and dato_dudoso(d)]
    if dudosos:
        pasos, sueltos = marcar_pasos_dudosos(pasos, dudosos, categoria)
        if sueltos and len(pasos) < limite:
            pasos.insert(1 if paso_pago else 0, sueltos)  # the payment step stays first
        elif sueltos:  # never drop a real step (the last one is often the alarm sign) to fit the warning
            aviso = f"{sueltos} {aviso}"
    # Alarm signs are guaranteed in 'aviso': the model sometimes drops them from the steps to fit the limit.
    aviso = agregar_alarma(aviso, senales_de_alarma(data, pasos))
    requiere = (
        _es_verdadero(data.get("requiere_verificacion"))
        or bool(dudosos)
        or any(p.startswith(PREFIJO_NO_SE_LEE) for p in pasos)
    )
    resumen = normalizar_frecuencias(str(data.get("resumen", "")))
    if requiere:  # the summary may repeat guessed names/doses as facts, and the audio reads it first
        resumen = f"{AVISO_RESUMEN_VERIFICAR} {resumen}".strip()
    return {
        "categoria": categoria,
        "tipo_documento": str(data.get("tipo_documento", "")),
        "resumen": resumen,
        "pasos": pasos,
        "aviso": aviso,
        "requiere_verificacion": requiere,
    }


def compat_documento(item):
    """Documents saved before the scope change have 'aviso_medico' and no categoria/verification flag."""
    if "aviso" not in item and "aviso_medico" in item:
        item["aviso"] = item.pop("aviso_medico")
    item.setdefault("categoria", "salud")  # before the change every document was a health document
    item.setdefault("requiere_verificacion", False)
    return item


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
    items = [compat_documento(i) for i in items]
    items.sort(key=lambda d: d.get("creado_en", ""), reverse=True)
    return _response(200, {"session_id": session_id, "total": len(items), "documentos": items})


def obtener_documento(event):
    session_id = _session_id_param(event)
    doc_id = (event.get("pathParameters") or {}).get("id", "")
    item = table.get_item(Key={"session_id": session_id, "doc_id": doc_id}).get("Item")
    if item is None:
        return _response(404, {"error": "Documento no encontrado"})
    item = compat_documento(item)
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
    updated = compat_documento(updated)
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


def _cierre_audio(doc):
    """First sentence of 'aviso' as a short reminder, plus the alarm signs, which are always read."""
    aviso = str(doc.get("aviso") or AVISO_POR_DEFECTO.get(doc.get("categoria"), AVISO_POR_DEFECTO["otro"]))
    aviso, _, alarma = aviso.partition(ENCABEZADO_ALARMA)
    aviso = aviso.strip() or AVISO_POR_DEFECTO.get(doc.get("categoria"), AVISO_POR_DEFECTO["otro"])
    primera = re.split(r"(?<=[.!?])\s", aviso, maxsplit=1)[0]
    if len(primera) > MAX_CIERRE_AUDIO:
        primera = primera[:MAX_CIERRE_AUDIO].rsplit(" ", 1)[0] + "."
    # The model often starts the warning with "Recuerda"/"Recuerde" already; avoid "Recuerda: Recuerde ...".
    cierre = primera if _sin_acentos(primera).startswith("recuerd") else f"Recuerda: {primera}"
    alarma = alarma.strip()
    if alarma:
        if len(alarma) > MAX_ALARMA_AUDIO:
            alarma = alarma[:MAX_ALARMA_AUDIO].rsplit(" ", 1)[0] + "."
        cierre = f"{cierre} {ENCABEZADO_ALARMA} {alarma}"
    return cierre


def _texto_documento(doc):
    doc = compat_documento(dict(doc))
    partes = [doc.get("resumen", "")]
    partes += [f"Paso {n}: {p}" for n, p in enumerate(doc.get("pasos", []), start=1)]
    partes.append(_cierre_audio(doc))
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
