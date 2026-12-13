# pasoclaro-hackathon-aws
PasoClaro - Hackathon AWS desde cero (Código Facilito), Reto 3 Impacto Social

PasoClaro ayuda a adultos mayores y personas con discapacidad en Latinoamérica a entender sus documentos y papeles del
día a día: documentos de salud (recetas, órdenes de laboratorio, indicaciones de alta) y trámites (recibos de luz o
agua, constancias del seguro social (INSS, IMSS, IESS, etc.), requisitos del documento de identidad (cédula, DNI, INE,
etc.), matrícula universitaria, cartas o notificaciones oficiales). También explica **formularios**, en
papel o en pantalla (una foto del papel o una captura de una página web o app): qué escribir en cada campo y dónde
encontrar ese dato. Se toma una foto del documento y la app devuelve un resumen en lenguaje simple, los pasos a seguir
y un aviso, y lo puede leer en voz alta.

PasoClaro usa el país, la moneda y los nombres de instituciones que aparecen en cada documento, sin asumir ningún país
si el documento no lo dice, y responde en español neutro (tuteo, sin voseo ni modismos). El equipo es de Nicaragua, por
eso algunos documentos de prueba de este README son nicaragüenses (córdobas `C$`, INSS, NIS del recibo de luz).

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

Flujo de `POST /documentos`: foto en base64 → se guarda en S3 → Nova Lite la lee y devuelve JSON → el código
aplica las reglas que el modelo no cumple siempre → se guarda en DynamoDB → se responde al cliente.

Reglas que se aplican en código (`normalizar_analisis` en `backend/src/app.py`), no solo en el prompt:

- **Frecuencias:** se reescriben como "N veces al día (cada X horas)" calculando 24 ÷ X, en los pasos y en el resumen.
  Nova Lite hace mal esta cuenta.
- **Datos que no se leen bien:** Nova devuelve también un campo interno `datos_clave` con cada medicamento, dosis,
  monto y fecha copiado letra por letra y su interpretación. El código marca un dato como dudoso si el modelo no está
  seguro, si la copia tiene `?`, si el nombre copiado se parece poco al interpretado (p. ej. "Amxclvnto" leído como
  "Amoxicilina") o si los números no coinciden. Cada paso que use un dato dudoso empieza con "⚠️ No se lee bien:" y
  muestra lo que dice el papel; el resumen empieza con un aviso y `requiere_verificacion` es `true`.
- **Formularios:** Nova devuelve la lista estructurada `campos` (nombre, qué escribir, dónde encontrarlo, si es
  privado) y el código arma un paso por campo con el formato `Campo 'X': qué escribir, dónde encontrarlo.`
  - Hasta 10 pasos. Si hay más campos, los fáciles (nombre, apellidos, dirección, teléfono, correo, fecha de
    nacimiento) se agrupan en un paso; lo que aún no cabe se junta en el último paso, nunca se descarta.
  - Contraseña, PIN, clave o datos bancarios: el paso termina con "Escribe esto tú mismo, no lo compartas con nadie."
    y esos campos nunca se agrupan ni se recortan. Las "claves" que son identificadores (clave de elector, Clave Única
    o CURP, clave catastral) no cuentan como secretas.
  - Si Nova solo dice "lo sabes tú" o habla de "la parte del formulario", el código usa el documento conocido donde
    está el dato: documento de identidad (cédula, DNI, INE), carnet del seguro social (INSS, IMSS, IESS), recibo de luz
    (NIS), recibo de agua, libreta o estado de cuenta del banco.
  - `aviso` fijo: "Revisa todo antes de enviar o entregar el formulario." Nova nunca sugiere datos de la persona.
- Categoría válida (`salud`, `tramite`, `formulario` u `otro`), máximo 8 pasos (10 en formularios) y un `aviso` por
  defecto según la categoría.

Los documentos guardados antes de este cambio (con `aviso_medico`) se devuelven con la forma nueva:
`aviso`, `categoria: "salud"` y `requiere_verificacion: false`.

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

| Campo | Descripción |
|---|---|
| `categoria` | `"salud"`, `"tramite"`, `"formulario"` u `"otro"` (`otro` y `pasos: []` solo si la imagen no es un documento o no se lee) |
| `tipo_documento` | p. ej. `"Receta medica"`, `"Recibo de energia electrica"` |
| `resumen` | explicación en lenguaje simple |
| `pasos` | hasta 8 acciones (10 en formularios, un campo por paso); las que usan datos dudosos empiezan con `⚠️ No se lee bien:` |
| `aviso` | salud: no sustituye la consulta médica; trámite: confirmar requisitos y fechas en la institución; formulario: "Revisa todo antes de enviar o entregar el formulario." |
| `requiere_verificacion` | `true` si algo no se leyó con seguridad |

Trámite (recibo de luz ficticio de Managua, Nicaragua; por eso el monto en córdobas `C$`):

```json
{
  "session_id": "sesion-latam",
  "doc_id": "a0fc1e5b-6034-49e0-a00f-eff9c0a05e88",
  "s3_key": "documentos/sesion-latam/a0fc1e5b-6034-49e0-a00f-eff9c0a05e88.jpeg",
  "categoria": "tramite",
  "tipo_documento": "Recibo de energia electrica",
  "resumen": "Este es tu recibo de energia electrica para el periodo de noviembre 2026. Debes pagar C$ 850.00 antes del 15 de diciembre 2026. Si no pagas, tu servicio se cortara el 22 de diciembre 2026.",
  "pasos": [
    "Paga C$ 850.00 antes del 15/12/2026 para evitar que se corte el servicio el 22/12/2026.",
    "Puedes pagar en sucursales, agentes autorizados o banco en linea."
  ],
  "aviso": "Recuerda confirmar los montos y fechas directamente en la institucion correspondiente.",
  "requiere_verificacion": false,
  "pasos_completados": [],
  "creado_en": "2026-12-13T07:18:47.985263+00:00"
}
```

Receta manuscrita y borrosa (los nombres y dosis no se leen con seguridad):

```json
{
  "categoria": "salud",
  "tipo_documento": "Receta medica",
  "resumen": "Atencion: parte de este documento no se lee bien. Los datos marcados pueden estar equivocados; confirmalos antes de seguirlos. La receta indica...",
  "pasos": [
    "⚠️ No se lee bien: \"1tab/8hsi dd0r\". Confirmalo con el farmaceutico.",
    "⚠️ No se lee bien: Tomar Amoxicilina 875mg 2 veces al día (cada 12 horas) durante 7 dias. (en el documento dice \"Amxclvnto 875mg\"; confirmalo con el farmaceutico)"
  ],
  "aviso": "Recuerda que esta información no reemplaza la consulta con un profesional de salud...",
  "requiere_verificacion": true
}
```

Formulario web (captura de pantalla de un portal ficticio con 13 campos):

```json
{
  "categoria": "formulario",
  "tipo_documento": "Solicitud de registro de usuario",
  "resumen": "Este es un formulario para registrarte como usuario en un sitio web. Debes completar todos los campos obligatorios con tu información personal y financiera.",
  "pasos": [
    "Campos 'Nombres', 'Apellidos', 'Fecha de nacimiento', 'Dirección domiciliaria', 'Teléfono celular' y 'Correo electrónico': escribe tu nombre, tu apellido, tu fecha de nacimiento en formato dd/mm/aaaa, tu dirección de residencia, tu número de teléfono celular y tu correo electrónico; lo sabes tú.",
    "Campo 'Número de cédula': escribe tu número de cédula, está en tu documento de identidad (cédula, DNI, INE, etc.).",
    "Campo 'Número de seguro social (NSS)': escribe tu número de seguro social, está en tu carnet del seguro social (INSS, IMSS, IESS, etc.).",
    "Campo 'NIS (número de su recibo de luz)': escribe tu número de recibo de luz, está en tu recibo de luz.",
    "Campo 'Número de cuenta bancaria para depósito': escribe tu número de cuenta bancaria, está en tu libreta o estado de cuenta del banco. Escribe esto tú mismo, no lo compartas con nadie.",
    "Campo 'Contraseña': escribe tu contraseña, lo sabes tú. Escribe esto tú mismo, no lo compartas con nadie.",
    "Campo 'PIN de 4 dígitos': escribe tu PIN de 4 dígitos, lo sabes tú. Escribe esto tú mismo, no lo compartas con nadie.",
    "Campo 'Acepto los términos y condiciones': marca la casilla si aceptas los términos y condiciones."
  ],
  "aviso": "Revisa todo antes de enviar o entregar el formulario.",
  "requiere_verificacion": false
}
```

Imagen que no es un documento: `"categoria": "otro"`, `"pasos": []` y el motivo en `resumen`.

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

- **Documento:** lee el resumen y luego "Paso 1: ...", "Paso 2: ...", y termina con la primera frase de `aviso`
  (como máximo 200 caracteres). Se guarda en
  `audio/{session_id}/{doc_id}.mp3`; si ya existe, se reutiliza sin volver a llamar a Polly.
- **Texto libre:** se guarda en `audio/textos/{uuid}.mp3`.
- En los dos casos se quitan el markdown y los emojis antes de mandar el texto a Polly (el "⚠️" no se lee).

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
python3 -m unittest discover -s tests                         # 49 pruebas unitarias (requiere boto3)
```
