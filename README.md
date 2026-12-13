# pasoclaro-hackathon-aws
PasoClaro - Hackathon AWS desde cero (Código Facilito), Reto 3 Impacto Social

PasoClaro ayuda a personas sin formación médica a entender sus documentos de salud (recetas, órdenes de
laboratorio, indicaciones de alta). Se toma una foto del documento y la app devuelve un resumen en lenguaje
simple, los pasos a seguir y un aviso médico.

## Backend

Todo vive en `us-east-2` (cuenta `018702068663`).

| Pieza | Recurso |
|---|---|
| API | API Gateway HTTP API `pasoclaro-api` (CORS abierto, throttling 5 req/s, ráfaga 10) |
| Lógica | Lambda Python 3.13 `pasoclaro-api` (`backend/src/app.py`), timeout 29 s |
| Fotos | S3 privado `pasoclaro-owen-018702068663`, clave `documentos/{session_id}/{doc_id}.{ext}` |
| Datos | DynamoDB `PasoClaro` (PK `session_id`, SK `doc_id`, on-demand) |
| IA | Bedrock `us.amazon.nova-lite-v1:0` (Converse con imagen) |
| Voz | Polly, engine `standard`, voz `Lupe` (mp3 en S3 bajo `audio/`) |

Flujo de `POST /documentos`: foto en base64 → se guarda en S3 → Nova Lite la lee y devuelve JSON
(resumen, pasos, aviso médico) → las frecuencias de medicamentos se normalizan en código
(p. ej. "2 veces al día (cada 12 horas)") → se guarda en DynamoDB → se responde al cliente.

**URL del API:** `https://vhq4j03nr5.execute-api.us-east-2.amazonaws.com`

### `POST /documentos`

Request (`Content-Type: application/json`, imagen JPEG/PNG/WEBP/GIF de hasta 4 MB):

```json
{
  "session_id": "sesion-prueba",
  "imagen_base64": "/9j/4AAQSkZJRgABAQ..."
}
```

- `session_id` es opcional; si no se manda, se genera uno y viene en la respuesta.
- `imagen_base64` también acepta el formato data URL (`data:image/jpeg;base64,...`).

Response `201`:

```json
{
  "session_id": "sesion-prueba",
  "doc_id": "10959511-dbfb-4698-b798-1cea0e0fdc26",
  "s3_key": "documentos/sesion-prueba/10959511-dbfb-4698-b798-1cea0e0fdc26.jpeg",
  "tipo_documento": "Receta medica",
  "resumen": "Este documento es una receta médica para tratar la hipertensión y la diabetes tipo 2...",
  "pasos": [
    "Tomar Losartan 50 mg 1 vez al día (cada 24 horas) por la mañana.",
    "Tomar Metformina 850 mg 2 veces al día (cada 12 horas) con alimentos.",
    "Acudir a control en 1 mes con resultados."
  ],
  "aviso_medico": "Este resumen no reemplaza la consulta con un profesional de la salud...",
  "pasos_completados": [],
  "creado_en": "2026-12-13T06:01:07.652051+00:00"
}
```

Errores (todas las rutas): `400` con `{"error": "..."}` si falta la imagen, no es base64 o el formato no es válido; `500` si falla
algo interno (el detalle queda en CloudWatch Logs `/aws/lambda/pasoclaro-api`); `429` si se supera el throttling.

### `GET /documentos?session_id=...`

Lista todos los documentos de una sesión (Query por la PK), del más reciente al más antiguo.

```bash
curl "$API/documentos?session_id=sesion-prueba"
```

Response `200`: `{"session_id": "sesion-prueba", "total": 2, "documentos": [ {...}, {...} ]}`. Cada documento
tiene la misma forma que la respuesta de `POST /documentos`. Una sesión sin documentos devuelve `total: 0`.

### `GET /documentos/{id}?session_id=...`

Devuelve un documento. Hace falta `session_id` porque la clave de la tabla es `session_id` + `doc_id`.

```bash
curl "$API/documentos/10959511-dbfb-4698-b798-1cea0e0fdc26?session_id=sesion-prueba"
```

Response `200`: el documento más `imagen_url`, una URL prefirmada de S3 válida 15 minutos para mostrar la foto
(el bucket es privado). `404` si no existe; `400` si falta `session_id`.

### `PUT /documentos/{id}/progreso?session_id=...`

Guarda qué pasos marcó el usuario como hechos. Los índices empiezan en 0; se ordenan y se quitan los repetidos.
Nunca crea un documento nuevo (`ConditionExpression attribute_exists(doc_id)`).

```bash
curl -X PUT "$API/documentos/10959511-dbfb-4698-b798-1cea0e0fdc26/progreso?session_id=sesion-prueba" \
  -H 'Content-Type: application/json' -d '{"pasos_completados": [2, 0, 2]}'
```

Response `200`: el documento actualizado más el campo calculado `progreso`.

```json
{
  "session_id": "sesion-prueba",
  "doc_id": "10959511-dbfb-4698-b798-1cea0e0fdc26",
  "pasos": ["...", "..."],
  "pasos_completados": [0, 2],
  "actualizado_en": "2026-12-13T06:32:21.853221+00:00",
  "progreso": "2/8"
}
```

Errores: `400` si falta `session_id` o `pasos_completados`, si no es una lista de enteros o si algún índice no
existe (`"Indices fuera de rango [8, 99]: el documento tiene 8 pasos (0 a 7)"`); `404` si el documento no existe.

### `POST /audio`

Genera un mp3 con Amazon Polly (engine `standard`, voz `Lupe`) y devuelve una URL prefirmada válida 1 hora.
Acepta uno de estos dos bodies:

```json
{ "session_id": "sesion-prueba", "doc_id": "10959511-dbfb-4698-b798-1cea0e0fdc26" }
```
```json
{ "texto": "Recuerda tomar tu pastilla a las 8." }
```

- **Documento:** lee el resumen y luego "Paso 1: ...", "Paso 2: ...", y termina con una frase corta
  ("Recuerda: esta informacion no reemplaza la consulta con tu medico."). Se guarda en
  `audio/{session_id}/{doc_id}.mp3`; si ya existe, se reutiliza sin volver a llamar a Polly.
- **Texto libre:** se guarda en `audio/textos/{uuid}.mp3`.
- En los dos casos se quitan el markdown y los emojis antes de mandar el texto a Polly.

Response `200`:

```json
{ "audio_url": "https://pasoclaro-owen-018702068663.s3.amazonaws.com/audio/...mp3?X-Amz-...", "reutilizado": false }
```

Errores: `400` si el body no trae ni documento ni texto, si falta `session_id` o `doc_id`, si el texto queda vacío
después de limpiarlo o si pasa de 3000 caracteres; `404` si el documento no existe.

### Desplegar

Requisitos: AWS CLI v2 con credenciales de la cuenta, `zip` y `bash`.

```bash
cd backend
./scripts/deploy.sh
```

El script se puede ejecutar todas las veces que haga falta: crea lo que falta y actualiza lo que existe (rol IAM y
su política en `backend/iam/`, código de la Lambda, HTTP API con CORS, integración, rutas, stage `$default` con
throttling y permiso de invocación). Al terminar imprime la URL del API y la guarda en `backend/.build/api_url.txt`.

Para añadir una ruta: implementar la función en `app.py`, registrarla en `ROUTES` y añadir la clave de ruta al
arreglo `ROUTES` de `deploy.sh`.

### Probar

```bash
cd backend
./scripts/test_post_documentos.sh ruta/a/foto.jpg mi-sesion   # prueba end-to-end contra el API
python3 -m unittest discover -s tests                         # 15 pruebas unitarias (requiere boto3)
```
