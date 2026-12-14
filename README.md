# ClarIA

**ClarIA: tus papeles, paso a paso** / *ClarIA: your paperwork, step by step*

ClarIA - Hackathon AWS desde cero (Código Facilito), Reto 3 Impacto Social

ClarIA ayuda a adultos mayores y personas con discapacidad en Latinoamérica a entender sus documentos y papeles del
día a día: documentos de salud (recetas, órdenes de laboratorio, indicaciones de alta) y trámites (recibos de luz o
agua, constancias del seguro social (INSS, IMSS, IESS, etc.), requisitos del documento de identidad (cédula, DNI, INE,
etc.), matrícula universitaria, cartas o notificaciones oficiales). También explica **formularios**, en
papel o en pantalla (una foto del papel o una captura de una página web o app): qué escribir en cada campo y dónde
encontrar ese dato. Se toma una foto del documento y la app devuelve un resumen en lenguaje simple, los pasos a seguir
y un aviso, y lo puede leer en voz alta.

ClarIA usa el país, la moneda y los nombres de instituciones que aparecen en cada documento, sin asumir ningún país
si el documento no lo dice, y responde en español neutro (tuteo, sin voseo ni modismos) o, si se pide, en inglés
(`"idioma": "en"`), aunque el documento esté en español. El equipo es de Nicaragua, por
eso algunos documentos de prueba de este README son nicaragüenses (córdobas `C$`, INSS, NIS del recibo de luz).

## Arquitectura

![Arquitectura de ClarIA](docs/arquitectura.png)

**Flujo de una foto:**

1. La persona toma o sube una foto del documento desde el celular o la computadora.
2. El frontend, publicado en **AWS Amplify Hosting**, reduce la foto a un máximo de 1800 px (JPEG) y la envía en base64 con `POST /documentos`.
3. **Amazon API Gateway** (HTTP API) recibe la petición y llama a la función **AWS Lambda** `pasoclaro-api`.
4. La Lambda guarda la foto en un bucket privado de **Amazon S3**.
5. **Amazon Bedrock** con **Amazon Nova Lite** (`us.amazon.nova-lite-v1:0`) lee la imagen y devuelve un JSON con la categoría, el resumen, una explicación sencilla, los pasos y las señales de alarma.
6. La Lambda aplica en código las reglas de `normalizar_analisis` (frecuencias, datos dudosos, avisos, pagos, formularios) y guarda el resultado en **Amazon DynamoDB**.
7. Cuando la persona pide escuchar, `POST /audio` usa **Amazon Polly** para generar el MP3. El audio se guarda en S3 y se reutiliza si se vuelve a pedir.
8. La respuesta vuelve por API Gateway al frontend: los pasos en JSON o una URL prefirmada del audio.
9. La persona ve los pasos, los escucha, marca su progreso y puede traducirlos con `POST /traducir`, que también usa Nova Lite y guarda la traducción en DynamoDB.

Todo el backend está en la región `us-east-2`.

| Servicio | Para qué se usa | Por qué se eligió |
|---|---|---|
| **AWS Amplify Hosting** | Publica el frontend (HTML, CSS y JavaScript puro) con HTTPS. | Publicación sencilla desde un `.zip`, sin servidores que administrar. |
| **Amazon API Gateway (HTTP API)** | Expone las rutas `/documentos`, `/documentos/{id}`, `/documentos/{id}/progreso`, `/audio` y `/traducir`, y maneja CORS. | Es la opción más económica de API Gateway y se integra directo con Lambda. |
| **AWS Lambda** | Toda la lógica: validar la imagen, llamar a Bedrock y Polly, aplicar las reglas y leer o escribir en S3 y DynamoDB. | Serverless: solo cobra cuando alguien la usa y escala sola. Está en Python 3.13, arm64, con 512 MB. |
| **Amazon Bedrock (Amazon Nova Lite)** | Lee la foto del documento (es multimodal) y traduce entre español e inglés. | Un solo modelo económico hace la lectura de la imagen y la traducción. No hizo falta un servicio de OCR aparte. |
| **Amazon S3** | Guarda las fotos y los MP3 en un bucket privado. Las imágenes y los audios se entregan con URL prefirmadas que vencen. | Almacenamiento durable y barato; el bucket no es público. |
| **Amazon DynamoDB** | Guarda cada documento por sesión (`session_id` + `doc_id`): resultado, pasos completados y traducciones en caché. Modo bajo demanda (`PAY_PER_REQUEST`). | Base NoSQL serverless con latencia de milisegundos que escala sola. |
| **Amazon Polly** | Convierte los pasos en voz (motor estándar: Lupe en español, Joanna en inglés). | Voz clara para personas con poca visión; el motor estándar es el más económico de Polly. |

---

## Casos de uso

*Los casos siguientes son ejemplos ficticios, pensados para mostrar cómo se usa ClarIA.*

**1. Doña Rosa, 72 años, con su receta médica.**
Doña Rosa sale de la consulta con una receta de tres medicamentos y letra pequeña. Su hija le toma una foto con ClarIA. La app le devuelve una explicación sencilla ("Esta receta es para controlar tu hipertensión…") y un paso por medicamento, con la dosis y la frecuencia escritas claro: "1 vez al día (cada 24 horas)". Doña Rosa toca el botón de escuchar para oír los pasos con la voz de Polly, marca cada toma como hecha y ve las señales de alarma que trae la receta.

**2. Don Carlos, 65 años, con baja visión y un recibo de luz.**
Don Carlos casi no distingue las letras del recibo. Sube la foto y activa la letra grande (A+). ClarIA le dice cuánto pagar, la fecha límite y qué pasa si no paga, en un primer paso armado por el código. Si prefiere escuchar, reproduce el audio completo, incluso a velocidad 0.8x.

**3. Marta, 40 años, con un formulario o un trámite en línea.**
Marta ayuda a su papá a llenar un formulario de registro. Toma una captura de pantalla y ClarIA le explica, campo por campo, qué escribir y en qué documento encontrar cada dato (cédula, carnet del seguro social, recibo de luz). En los campos de contraseña, PIN o datos bancarios le recuerda: "Escribe esto tú mismo, no lo compartas con nadie."

---

## Rendimiento y costo

### Tiempos de respuesta medidos (13 de diciembre de 2026)

Se usó una receta médica ficticia de prueba (JPEG de 1200 × 1600 px, unos 177 KB después de la compresión que hace el frontend). Las llamadas se hicieron igual que las hace el frontend (`POST /documentos` con `session_id`, `imagen_base64` e `idioma`), desde la misma región aproximada del servicio. Se incluye la red.

| Operación | Llamadas | Mínimo | Promedio | Máximo |
|---|---:|---:|---:|---:|
| `POST /documentos` (analizar la foto) | 4 | 4.17 s | 4.83 s | 5.58 s |
| `POST /audio` (texto de un paso, 186 caracteres) | 1 | — | 0.45 s | — |
| `POST /audio` (documento completo, primera vez) | 1 | — | 0.76 s | — |
| `POST /audio` (documento completo, audio reutilizado) | 1 | — | 0.08 s | — |
| `POST /traducir` (español → inglés) | 1 | — | 1.65 s | — |

Los documentos de prueba se borraron después con `DELETE /documentos/{id}`.

### Costo estimado por documento

Precios de las páginas oficiales de AWS consultados el 13 de diciembre de 2026.

Es una **estimación**. El API no devuelve el conteo de tokens, así que los tokens se estimaron de forma conservadora: unos 6,200 tokens de entrada (prompt del sistema de unos 9,500 caracteres a 3 caracteres por token, más unos 3,000 tokens por la imagen de 1200 × 1600, según la tabla de conversión de imágenes a tokens de la documentación de Amazon Nova) y 1,500 tokens de salida (el máximo que permite la configuración, `maxTokens: 1500`). Para Lambda se usó la latencia medida como duración, 512 MB y arquitectura arm64, según `backend/scripts/deploy.sh`.

| Componente | Precio en us-east-2 | Costo por documento analizado |
|---|---|---:|
| Amazon Bedrock, Nova Lite | US$0.06 por millón de tokens de entrada; US$0.24 por millón de salida | US$0.000730 |
| AWS Lambda (arm64) | US$0.20 por millón de solicitudes; US$0.0000133334 por GB-segundo | US$0.000032 |
| Amazon S3 | US$0.005 por cada 1,000 PUT; US$0.023 por GB-mes (foto de ~177 KB, un mes) | US$0.000009 |
| Amazon DynamoDB (bajo demanda) | US$0.625 por millón de escrituras (2 unidades por documento de ~1.5 KB) | US$0.000001 |
| Amazon API Gateway (HTTP API) | US$1.00 por millón de solicitudes | US$0.000001 |
| **Total: analizar un documento** | | **≈ US$0.00077** |
| **1,000 documentos analizados** | | **≈ US$0.77** |

Uso completo (analizar + escuchar el documento completo con Polly + traducirlo):

| Paso adicional | Detalle | Costo adicional |
|---|---|---:|
| `POST /audio` del documento | Polly estándar, US$4.00 por millón de caracteres; ~832 caracteres por documento | ≈ US$0.0034 |
| `POST /traducir` | Nova Lite, solo texto | ≈ US$0.0003 |
| **Total: uso completo** | | **≈ US$0.0044 por documento (≈ US$4.37 por 1,000)** |

Notas:
- Con una estimación menos conservadora (4 caracteres por token, 2,600 tokens de imagen y 800 de salida), analizar un documento cuesta unos US$0.00053.
- El audio se guarda en S3: si se vuelve a pedir el mismo documento, no se llama a Polly otra vez. La traducción también queda en caché en DynamoDB.
- **Capa gratuita:** Lambda incluye 1 millón de solicitudes y 400,000 GB-segundos al mes. Polly estándar incluye 5 millones de caracteres al mes. API Gateway incluye 1 millón de llamadas a HTTP API al mes durante 12 meses. Además, las cuentas nuevas reciben créditos del AWS Free Tier. Con esos montos, un hackathon o un piloto pequeño cabe dentro de la capa gratuita.
- Fuentes de precios: [Amazon Bedrock](https://aws.amazon.com/bedrock/pricing/), [Amazon Polly](https://aws.amazon.com/polly/pricing/), [AWS Lambda](https://aws.amazon.com/lambda/pricing/), [Amazon API Gateway](https://aws.amazon.com/api-gateway/pricing/), [Amazon DynamoDB bajo demanda](https://aws.amazon.com/dynamodb/pricing/on-demand/), [Amazon S3](https://aws.amazon.com/s3/pricing/) y la [lista oficial de precios de AWS](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/index.json). Conversión de imagen a tokens: [documentación de Amazon Nova](https://docs.aws.amazon.com/nova/latest/userguide/modalities-image.html).

---

## Escalabilidad y mantenimiento

- **Pago por uso, sin servidores:** Amplify, API Gateway, Lambda, DynamoDB, S3, Bedrock y Polly son servicios administrados. No hay servidores que mantener ni que pagar cuando nadie usa la app.
- **Escala automática:** Lambda crea más instancias cuando llegan más peticiones al mismo tiempo, y DynamoDB en modo bajo demanda ajusta su capacidad solo. API Gateway tiene un límite configurado de 5 solicitudes por segundo (ráfaga de 10) para proteger la cuenta; se puede subir si el uso crece.
- **Menos llamadas repetidas:** los audios se guardan en S3 y las traducciones en DynamoDB, así que repetir una lectura o una traducción no vuelve a llamar a Polly ni a Bedrock.
- **Reglas en código, no solo en el prompt:** `normalizar_analisis` corrige y completa lo que devuelve el modelo: reescribe las frecuencias como "N veces al día (cada X horas)", marca con "⚠️ No se lee bien:" los datos dudosos, arma los avisos fijos por categoría, agrega las señales de alarma y construye el paso de pago y los pasos de los formularios.
- **Pruebas automáticas:** el backend tiene **130 pruebas unitarias** (`python3 -m unittest discover -s tests` en `backend/`), que no llaman a AWS.
- **Despliegue repetible:** `backend/scripts/deploy.sh` crea o actualiza el rol, la Lambda, el API, las rutas y los permisos.

---

## ¿En qué se diferencia de usar ChatGPT?

| | ChatGPT u otro chat general | ClarIA |
|---|---|---|
| **Cómo se usa** | Hay que saber escribir una instrucción (prompt) y pedir el formato. | Se toma la foto y listo: no hay que escribir nada. |
| **Resultado** | Un texto libre que cambia cada vez. | Pasos numerados y concretos, una explicación sencilla, avisos fijos por tipo de documento y señales de alarma. |
| **Voz y accesibilidad** | Depende de la configuración o de la app. | Lectura en voz alta con Amazon Polly, letra grande (A+), modo oscuro y tutorial guiado, todo incluido. |
| **Seguimiento** | La conversación queda en un historial de chat. | Historial de documentos por sesión y progreso de pasos marcados, guardados en DynamoDB. |
| **Cuando la foto no se lee bien** | Puede completar el dato sin avisar. | Si un dato crítico es dudoso, el código marca el paso con "⚠️ No se lee bien:", muestra lo que dice el papel y pide confirmarlo. |
| **Idioma** | Hay que pedirlo. | Español o inglés con un botón, conservando nombres, montos y fechas del documento. |
| **Dónde quedan los datos** | En el servicio del proveedor del chat. | En la cuenta de AWS del proyecto: fotos y audios en un bucket privado de S3, datos en DynamoDB. |

---

## Backend

Todo vive en `us-east-2`.

> Los recursos de AWS conservan el nombre interno `pasoclaro` (Lambda, API, bucket, tabla DynamoDB y rol IAM).

| Pieza | Recurso |
|---|---|
| API | API Gateway HTTP API `pasoclaro-api` (CORS abierto `AllowOrigins=*`, `AllowHeaders=*`, throttling 5 req/s, ráfaga 10) |
| Lógica | Lambda Python 3.13 `pasoclaro-api` (`backend/src/app.py`), timeout 60 s, 512 MB (integración API 29 s) |
| Rol IAM | `pasoclaro-api-role` con permisos para S3 (`PutObject`, `GetObject`, `DeleteObject`), DynamoDB (`PutItem`, `GetItem`, `Query`, `UpdateItem`, `DeleteItem`), Bedrock (Nova Lite), Polly, Textract, Translate y CloudWatch Logs |
| Fotos | S3 privado (bucket del proyecto), clave `documentos/{session_id}/{doc_id}.{ext}` |
| Datos | DynamoDB `PasoClaro` (PK `session_id`, SK `doc_id`, `PAY_PER_REQUEST`) |
| IA | Bedrock `us.amazon.nova-lite-v1:0` (Converse con imagen y traducción bajo demanda en `POST /traducir`) |
| Voz | Polly, engine `standard`: voz `Lupe` en español y `Joanna` en inglés (mp3 en S3 bajo `audio/`) |

> **Nota sobre Free Tier:** el rol IAM `pasoclaro-api-role` incluye permisos para Textract, Bedrock (Nova Lite), Translate, Polly, S3 y DynamoDB. En este proyecto de AWS Free Tier, la política SCP de la cuenta (`p-yhsnxuay`) bloquea `textract:DetectDocumentText` y `translate:TranslateText`, por lo que `us.amazon.nova-lite-v1:0` realiza de forma unificada la lectura multimodal de imágenes y la traducción simplificada (`POST /traducir`) manteniendo todas las reglas de claridad y sin inventar datos.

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
- **Aviso y señales de alarma:** el `aviso` lo arma el código, nunca el modelo (Nova copiaba la plantilla de una
  categoría en otra, p. ej. "confirma los montos y fechas" en una receta). Es el texto fijo de la categoría y, si el
  documento menciona señales de alarma, **siempre** termina con "Señales de alarma, busca atención médica de inmediato
  si: …". Nova las devuelve en un campo interno `senales_alarma`; si lo deja vacío, el código las saca de los pasos que
  hablan de urgencias o emergencias. Así no se pierden aunque no quepan en los 8 pasos, y el audio siempre las lee.
- **Recibos y cobros:** Nova devuelve el campo interno `pago` (monto con su moneda, fecha límite y fecha de corte,
  copiados tal cual) y el código arma siempre el **primer paso**: "Paga C$ 850.00 a más tardar el 15/12/2026 (fecha
  límite de pago). Si no pagas, te pueden cortar el servicio a partir del 22/12/2026 (fecha de corte)." Si falta un
  dato, esa parte se omite. Los pasos de Nova que solo repiten el pago (mismo monto, o mismo día y año aunque el mes
  esté en letras) se quitan; el aviso de un dato dudoso va después del pago.
- **Idioma:** todos los textos fijos que añade el código (avisos, "⚠️ No se lee bien:" / "⚠️ Hard to read:", la frase
  de privacidad, el paso de pago, las señales de alarma, "Campo 'X'", "Paso N" en el audio) tienen versión en español
  y en inglés (`TEXTOS` en `app.py`). Las frecuencias en inglés se escriben "N times a day (every X hours)" ("once a day
  (every 24 hours)" para 24 horas). Lo que se copia del documento no se traduce: nombres de campos, montos, fechas e
  instituciones.
- Categoría válida (`salud`, `tramite`, `formulario` u `otro`) y máximo 8 pasos (10 en formularios).

Los documentos guardados antes de este cambio (con `aviso_medico`) se devuelven con la forma nueva:
`aviso`, `categoria: "salud"` y `requiere_verificacion: false`.

## Contrato API para el Frontend

- **URL base de producción (`us-east-2`):** `https://vhq4j03nr5.execute-api.us-east-2.amazonaws.com`
- **CORS configurado:** `AllowOrigins: *`, `AllowMethods: GET, POST, PUT, DELETE, OPTIONS`, `AllowHeaders: *`, `MaxAge: 300 s` (acepta peticiones desde `http://localhost:*` y desde cualquier dominio de **AWS Amplify**).
- **Throttling y tiempos:** máximo `5 req/s` (ráfaga `10`); límite de API Gateway `29 s` por petición (`POST /documentos` responde en ~3–6 s).
- **Identificador de sesión (`session_id`):** sin login; el frontend genera un UUID aleatorio una sola vez, lo guarda en `localStorage` y lo envía en las peticiones (`1` a `128` caracteres).
- **Errores comunes (todas las rutas):** `400` con `{"error": "..."}` por datos inválidos o faltantes, `404` cuando el documento no existe, `429` si se excede el throttling, `500` error interno.

| Método y ruta | Propósito | Parámetros requeridos |
|---|---|---|
| `POST /documentos` | Sube foto base64 (~1 MB), analiza y guarda pasos | Body JSON: `imagen_base64` (`session_id`, `idioma` opcionales) |
| `GET /documentos` | Lista historial del usuario (más reciente primero) | Query: `session_id` |
| `GET /documentos/{id}` | Obtiene un documento + `imagen_url` prefirmada (15 min) | Path: `id`, Query: `session_id` |
| `PUT /documentos/{id}` | Edita título, nota personal y/o pasos de un documento | Path: `id`, `session_id`, Body: `{tipo_documento?, nota_personal?, pasos?}` |
| `DELETE /documentos/{id}` | Elimina el documento en DynamoDB y su imagen/audio en S3 | Path: `id`, `session_id` (query o body) |
| `PUT /documentos/{id}/progreso` | Marca pasos completados (índices base 0) | Path: `id`, Query: `session_id`, Body: `pasos_completados` |
| `POST /documentos/{id}/preguntar` | "Pregúntale a ClarIA": responde una pregunta solo con el documento | Path: `id`, Body: `{session_id, pregunta, idioma?}` |
| `POST /audio` | Genera o reutiliza MP3 de Polly (URL prefirmada 1 h) | Body: `{session_id, doc_id, idioma?}` o `{texto, idioma?}` |
| `POST /traducir` | Traduce documento guardado (caché DynamoDB) o texto/pasos | Body: `{session_id, doc_id, idioma_destino}` o `{pasos/resumen/texto, idioma_destino}` |

### `POST /documentos`

Request (`Content-Type: application/json`, imagen JPEG/PNG/WEBP/GIF de hasta 4 MB):

```json
{
  "session_id": "sesion-prueba",
  "imagen_base64": "/9j/4AAQSkZJRgABAQ...",
  "idioma": "es"
}
```

- `session_id` es opcional; si no se manda, se genera uno y viene en la respuesta.
- `idioma` es opcional: `"es"` (por defecto) o `"en"`. Con `"en"` todos los textos de la respuesta salen en inglés
  aunque el documento esté en español. Cualquier otro valor (incluidos `""` y `"EN"`) devuelve `400`:
  `{"error": "'idioma' debe ser 'es' o 'en' (recibido: \"fr\")"}`, sin subir la foto ni llamar a Nova.
- `imagen_base64` también acepta el formato data URL (`data:image/jpeg;base64,...`).

Response `201`:

| Campo | Descripción |
|---|---|
| `categoria` | `"salud"`, `"tramite"`, `"formulario"` u `"otro"` (`otro` y `pasos: []` solo si la imagen no es un documento o no se lee) |
| `tipo_documento` | p. ej. `"Receta medica"`, `"Recibo de energia electrica"` |
| `resumen` | oración introductoria corta en lenguaje simple |
| `explicacion_sencilla` | interpretación práctica en 2–3 oraciones (qué es el papel, para qué sirve y su urgencia/consecuencia; también la traduce `POST /traducir` y la lee `POST /audio`) |
| `pasos` | hasta 8 acciones (10 en formularios, un campo por paso); las que usan datos dudosos empiezan con `⚠️ No se lee bien:` |
| `aviso` | texto fijo por categoría (salud: no sustituye la consulta médica; trámite: confirmar requisitos, montos y fechas en la institución; formulario: "Revisa todo antes de enviar o entregar el formulario.") + señales de alarma del documento, si las hay |
| `requiere_verificacion` | `true` si algo no se leyó con seguridad |
| `idioma` | `"es"` o `"en"`; se guarda en DynamoDB y lo devuelven todas las rutas (los documentos viejos sin idioma salen como `"es"`) |

Trámite (recibo de luz ficticio de Managua, Nicaragua; por eso el monto en córdobas `C$`):

```json
{
  "session_id": "sesion-pago",
  "doc_id": "a9da51aa-ab12-4956-be05-84e24fa9381d",
  "s3_key": "documentos/sesion-pago/a9da51aa-ab12-4956-be05-84e24fa9381d.jpeg",
  "categoria": "tramite",
  "tipo_documento": "Recibo de energia electrica",
  "resumen": "Este es un recibo de energía eléctrica emitido por Distribuidora Electrica del Pacifico para el cliente Jose Antonio Martinez. El recibo detalla el consumo de energía para el periodo del 01/11/2026 al 30/11/2026, el cargo por energía, el alumbrado público, el IVA, y el total a pagar. La fecha límite de pago es el 15/12/2026, y si no se paga a tiempo, el servicio se cortará el 22/12/2026.",
  "pasos": [
    "Paga C$ 850.00 a más tardar el 15/12/2026 (fecha límite de pago). Si no pagas, te pueden cortar el servicio a partir del 22/12/2026 (fecha de corte)."
  ],
  "aviso": "Confirma los requisitos, montos y fechas directamente en la institución correspondiente.",
  "requiere_verificacion": false,
  "pasos_completados": [],
  "creado_en": "2026-12-13T07:36:28.464991+00:00"
}
```

Salud (receta impresa ficticia con una señal de alarma; la señal está garantizada en `aviso` aunque no quepa en los
8 pasos):

```json
{
  "categoria": "salud",
  "tipo_documento": "Receta medica",
  "resumen": "Este documento es una receta medica para Maria Gonzalez, de 67 años, con hipertension arterial y diabetes tipo 2. Incluye tres medicamentos con sus frecuencias y unas indicaciones para su cuidado.",
  "pasos": [
    "Toma 1 tableta de Losartan 50 mg 1 vez al día (cada 24 horas) por la manana.",
    "Toma 1 tableta de Metformina 850 mg 2 veces al día (cada 12 horas) con alimentos.",
    "Toma 1 tableta de Paracetamol 500 mg 3 veces al día (cada 8 horas) en caso de dolor, pero no mas de 3 dias.",
    "Manten una dieta baja en sal y azucares.",
    "Camina 30 minutos diarios.",
    "Realiza examenes de laboratorio para glucosa, HbA1c y perfil lipidico.",
    "Controla tu tension arterial en casa y anota los resultados.",
    "Acuda a un control medico en 1 mes con los resultados."
  ],
  "aviso": "Esta información no sustituye la consulta con un profesional de salud. Señales de alarma, busca atención médica de inmediato si: dolor de pecho; tension arterial > 180/110.",
  "requiere_verificacion": false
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
  "aviso": "Esta información no sustituye la consulta con un profesional de salud.",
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

La misma receta impresa con `"idioma": "en"`:

```json
{
  "categoria": "salud",
  "tipo_documento": "Medical prescription",
  "resumen": "This is a medical prescription for Maria Gonzalez, aged 67, with systemic arterial hypertension and uncontrolled DM2. She should take Losartan 50 mg tablet once a day (every 24 hours) in the morning, Metformin 850 mg tablet 2 times a day (every 12 hours) with meals, and Paracetamol 500 mg tablet 3 times a day (every 8 hours) in case of pain for up to 3 days. She should also follow a low-salt and low-sugar diet, walk for 30 minutes daily, and monitor her blood pressure at home. She needs to have lab tests and a follow-up appointment in one month.",
  "pasos": [
    "Take Losartan 50 mg tablet once a day (every 24 hours) in the morning.",
    "Take Metformin 850 mg tablet 2 times a day (every 12 hours) with meals.",
    "Take Paracetamol 500 mg tablet 3 times a day (every 8 hours) in case of pain for up to 3 days.",
    "Follow a low-salt and low-sugar diet.",
    "Walk for 30 minutes daily.",
    "Monitor your blood pressure at home.",
    "Have lab tests: glucose, HbA1c, lipid profile.",
    "Attend a follow-up appointment in one month with results."
  ],
  "aviso": "This information does not replace a consultation with a health professional. Warning signs, seek medical care right away if: chest pain or blood pressure > 180/110.",
  "requiere_verificacion": false,
  "idioma": "en"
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

### `PUT /documentos/{id}`

Actualiza campos editables opcionales de un documento existente (`tipo_documento`, `nota_personal`, `pasos`), validando que el registro pertenezca al `session_id`. Si cambian los `pasos`, depura índices de `pasos_completados` fuera de rango, recalcula `requiere_verificacion` según la presencia de `⚠️`, limpia caché de traducciones (`traducciones`) y elimina audios previos en S3.

Request (`session_id` en query `?session_id=...` o en el body):

```json
{
  "session_id": "sesion-prueba",
  "tipo_documento": "Receta de la presión",
  "nota_personal": "Comprar en farmacia del centro",
  "pasos": [
    "Toma 1 tableta de Losartán 50 mg al día.",
    "Control médico en 1 mes."
  ]
}
```

Response `200`: devuelve el objeto completo del documento actualizado en DynamoDB (`tipo_documento`, `nota_personal`, `pasos`, `pasos_completados`, `requiere_verificacion`, `actualizado_en`, etc.). Errores: `400` si falta `session_id` o algún campo válido; `404` si no existe en la sesión.

### `DELETE /documentos/{id}`

Elimina el registro del documento en DynamoDB (validando pertenencia a `session_id` vía query `?session_id=...` o body JSON) y borra de forma segura su imagen (`s3_key`) y archivos MP3 asociados en S3.

```bash
curl -X DELETE "$API/documentos/10959511-dbfb-4698-b798-1cea0e0fdc26?session_id=sesion-prueba"
```

Response `200`:

```json
{
  "eliminado": true,
  "doc_id": "10959511-dbfb-4698-b798-1cea0e0fdc26"
}
```

Errores: `400` si falta `session_id`; `404` si el documento no existe.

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

### `POST /documentos/{id}/preguntar`

"Pregúntale a ClarIA": responde una pregunta sobre un documento ya analizado, usando **solo** el análisis guardado en
DynamoDB (tipo, resumen, explicación sencilla, pasos, aviso y nota personal). Llama a Nova Lite; no guarda nada.

```json
{ "session_id": "sesion-prueba", "pregunta": "¿Puedo tomar la metformina sin comida?", "idioma": "es" }
```

```json
{
  "doc_id": "…",
  "pregunta": "¿Puedo tomar la metformina sin comida?",
  "respuesta": "No. Tu receta dice que tomes 1 tableta de Metformina 850 mg con los alimentos. Ante cualquier duda, consulta a tu médico o farmacéutico.",
  "en_documento": true,
  "idioma": "es"
}
```

- `pregunta`: texto de 1 a 300 caracteres. `session_id` va en el body (o en la query). `idioma` es opcional
  (`"es"` | `"en"`, por defecto el del documento); el frontend manda el idioma de la interfaz o, si el documento se tradujo con el botón Traducir, el idioma en que se muestra.
- Reglas aplicadas en código: máximo 3 oraciones. En preguntas de salud (documento de salud o pregunta sobre
  medicamentos, síntomas, etc.) la última oración es siempre el recordatorio fijo de consultar al médico o farmacéutico.
- Si la respuesta no está en el documento (`"en_documento": false`), se devuelve un texto fijo, sin nada del modelo:
  "Esa información no aparece en este documento." más a quién consultar (médico o farmacéutico, o la institución).
  Lo mismo si Nova no devuelve un JSON válido.
- Errores: `400` (falta `session_id` o `pregunta`, pregunta de más de 300 caracteres, `idioma` inválido; se valida
  antes de llamar a AWS), `404` (documento no encontrado). Para escucharla: `POST /audio` con `{texto, idioma}`.

### `POST /audio`

Genera un mp3 con Amazon Polly (engine `standard`; voz `Lupe` para `"es"`, `Joanna` para `"en"`) y devuelve una URL
prefirmada válida 1 hora.
Acepta uno de estos dos bodies:

```json
{ "session_id": "sesion-prueba", "doc_id": "10959511-dbfb-4698-b798-1cea0e0fdc26" }
```
```json
{ "texto": "Recuerda tomar tu pastilla a las 8." }
```
```json
{ "texto": "Remember to take your pill at 8.", "idioma": "en" }
```

- **Documento:** usa la voz del idioma del documento (o el `idioma` solicitado si ya existe traducción guardada en `POST /traducir`). Lee el resumen y luego "Paso 1: ..." ("Step 1: ..." en inglés),
  y termina con la primera frase de `aviso`
  (como máximo 200 caracteres) y, si las hay, las señales de alarma completas. Se guarda en
  `audio/{session_id}/{doc_id}.mp3` (o `audio/{session_id}/{doc_id}_{idioma}.mp3` para traducciones); si ya existe, se reutiliza sin volver a llamar a Polly.
- **Texto libre:** acepta `idioma` (`"es"` por defecto o `"en"`; otro valor da `400`) y se guarda en
  `audio/textos/{uuid}.mp3`.
- En los dos casos se quitan el markdown y los emojis antes de mandar el texto a Polly (el "⚠️" no se lee).

Response `200`:

```json
{ "audio_url": "https://<bucket>.s3.amazonaws.com/audio/...mp3?X-Amz-...", "reutilizado": false }
```

Errores: `400` si el body no trae ni documento ni texto, si falta `session_id` o `doc_id`, si el texto queda vacío
después de limpiarlo o si pasa de 3000 caracteres; `404` si el documento no existe.

### `POST /traducir`

Traduce un documento guardado (guardando la traducción en caché en DynamoDB bajo `traducciones`) o un contenido enviado directamente (`pasos`/`resumen` o `texto`) a `"es"` o `"en"` mediante Bedrock Nova Lite, conservando nombres de medicamentos, dosis, montos, fechas e instituciones.

**Opción 1 — Documento guardado en DynamoDB (recomendada para el frontend):**

Request:

```json
{
  "session_id": "sesion-prueba",
  "doc_id": "10959511-dbfb-4698-b798-1cea0e0fdc26",
  "idioma_destino": "en"
}
```

Response `200`:

```json
{
  "session_id": "sesion-prueba",
  "doc_id": "10959511-dbfb-4698-b798-1cea0e0fdc26",
  "idioma": "en",
  "tipo_documento": "Medical Prescription",
  "resumen": "This medical prescription...",
  "pasos": [
    "Take 1 tablet of Losartan 50 mg once a day (every 24 hours) in the morning."
  ],
  "aviso": "This information does not replace consultation with a healthcare professional.",
  "reutilizado": false
}
```

**Opción 2 — Contenido directo (`pasos`/`resumen` o `texto`):**

Request con texto libre:

```json
{
  "texto": "Toma 1 pastilla con el desayuno.",
  "idioma_destino": "en"
}
```

Response `200`:

```json
{
  "idioma": "en",
  "texto": "Take 1 pill with breakfast.",
  "reutilizado": false
}
```

Errores: `400` si falta `idioma_destino`, si es distinto de `"es"`/`"en"`, si falta `session_id` o `doc_id`, o si no se envía ni documento ni texto/pasos; `404` si el documento no existe.

### Desplegar

Requisitos: AWS CLI v2 con credenciales del proyecto, `zip` y `bash`.

```bash
cd backend
./scripts/deploy.sh
```

El script se puede ejecutar todas las veces que haga falta: crea lo que falta y actualiza lo que existe (rol IAM y
su política en `backend/iam/`, código de la Lambda, HTTP API con CORS, integración, rutas, stage `$default` con
throttling y permiso de invocación). Al terminar imprime la URL del API y la guarda en `backend/.build/api_url.txt`.

El ID de la cuenta y el nombre del bucket no están escritos en el repo. El script toma la cuenta de las credenciales
activas (`aws sts get-caller-identity`) y el bucket de la variable `BUCKET_NAME` o, si no existe, de la Lambda ya
desplegada. Las políticas de `backend/iam/` usan los marcadores `<ACCOUNT_ID>`, `<REGION>` y `<BUCKET_NAME>`, que
el script rellena en `backend/.build/` antes de aplicarlas. En un despliegue desde cero:
`BUCKET_NAME=<tu-bucket> ./scripts/deploy.sh`.

Para añadir una ruta: implementar la función en `app.py`, registrarla en `ROUTES` y añadir la clave de ruta al
arreglo `ROUTES` de `deploy.sh`.

### Probar

```bash
cd backend
./scripts/test_post_documentos.sh ../docs/ejemplos/receta-nicaragua.png mi-sesion      # prueba end-to-end contra el API (español)
./scripts/test_post_documentos.sh ../docs/ejemplos/recibo-luz-nicaragua.png mi-sesion   # recibo eléctrico nicaragüense ficticio
python3 -m unittest discover -s tests                                                   # 99 pruebas unitarias (requiere boto3)
```

Los 2 documentos ficticios impresos de contexto nicaragüense para pruebas están en `docs/ejemplos/`.

## Frontend (`/frontend`) y AWS Amplify

- **URL pública en vivo (AWS Amplify, `us-east-2`):** https://claria.amplify.app/
- **App en Amplify:** `claria` (Amplify Gen 3, entorno `production`)

Interfaz web de **ClarIA** en HTML, CSS y JavaScript puro (sin React ni compilación), responsiva (móvil y escritorio `>= 960 px`) y pensada para adultos mayores y personas con discapacidad en Latinoamérica:

- **Identidad, tema y tipografía:** marca **ClarIA** con logo SVG inline (`Outfit` + `Nunito`), PWA ligera (`frontend/manifest.json`), **Modo Claro** (`#F7F3EC`) y **Modo Oscuro** (`#0B1320`) mediante `data-theme`, escalado tipográfico `A+` en 3 niveles (`18 px`, `21 px` y `24 px`) y selector **Español (`es`) / English (`en`)** que arranca siempre en `es` si no hay preferencia previa en `localStorage`.
- **Guías interactivas y accesibilidad:** tutorial guiado interactivo de **Fase 1** (inicio) y **Fase 2** (pantalla de resultados, reactivable con **🎓 Guía**), con narración opcional por voz (`speechSynthesis`) únicamente durante el recorrido, detección automática de usuarios recurrentes para no repetir guías, cinta de alcance claro y tarjeta amable para archivos fuera de rango (`categoria: "otro"`).
- **Captura inteligente y compresión:** cámara directa en celular, modal de **Webcam** en computadora (`getUserMedia`), galería/archivo, **Drag & Drop** y pegado con `Ctrl + V`; detector previo de foto muy oscura en `<canvas>`, redimensionado a máximo `1800 px` de lado en JPEG (calidad `0.88`, límite `4 MB`) y envío de base64 puro a `POST /documentos`.
- **Escaneo Inteligente, Resultado y CRUD:** pantalla de escaneo animado en 3 etapas y vista de resultado en 2 columnas en escritorio con barra superior (`← Inicio`, categoría, `👁️ Ver foto` en móvil, `🎓 Guía`, `✏️ Editar`), título + tarjeta destacada **💡 En palabras sencillas** (`explicacion_sencilla`, con respaldo en `resumen`), barra de progreso y pasos inmediatamente visibles arriba de las acciones: modo **Lista completa** o **Modo Enfoque** (`1 paso a la vez`), lectura individual (`speechSynthesis`), progreso en vivo (`PUT /documentos/{id}/progreso`) con vibración háptica, reproductor de Amazon Polly (`POST /audio`, velocidad `0.8x / 1.0x`), visor de foto original con zoom, rotación y nitidez (`GET /documentos/{id}`), modal de edición accesible (`PUT /documentos/{id}`) con dictado por voz (`🎙️ Dictar`) en nota personal y búsqueda, eliminación segura con modal de confirmación (`DELETE /documentos/{id}`), traducción (`POST /traducir`), recordatorio de calendario (`.ics`), compartir por WhatsApp, impresión en letra grande (`16pt`), historial buscable/filtrable (`GET /documentos`), sincronización vía `?session=<session_id>` y cuenta híbrida opcional (Google Identity Services o modal amigable **Conectar tu cuenta** por correo).

### Correr localmente

```bash
npx serve frontend
```

Luego abre la URL local que imprime `serve` (por defecto `http://localhost:3000`).

### Desplegar en AWS Amplify (`us-east-2`)

1. Empaqueta `index.html`, `styles.css`, `app.js` y `manifest.json` directamente en la raíz de `pasoclaro-frontend-amplify.zip`:

```bash
zip -j pasoclaro-frontend-amplify.zip frontend/index.html frontend/styles.css frontend/app.js frontend/manifest.json
```

2. Despliega el `.zip` en producción con la CLI de Amplify Gen 3 (incluida en la AWS CLI). `--prebuilt` sube los
   archivos tal cual, sin compilar nada, y el comando espera hasta que el despliegue termina:

```bash
aws amplifygen3 deploy --prebuilt pasoclaro-frontend-amplify.zip --app claria -e production --region us-east-2
```

   Al terminar imprime `Deployment succeeded!`, la URL (`Visit:`) y el enlace a la consola (`Monitor:`).

> `claria` es una app de **Amplify Gen 3**: los comandos de la API clásica (`aws amplify list-apps`,
> `create-deployment`, `start-deployment`) no la ven. Para ver sus despliegues:
> `aws amplifygen3 deployment list --env production --app claria --region us-east-2`.
> Para volver al despliegue anterior: `aws amplifygen3 rollback --env production --app claria --region us-east-2`.
