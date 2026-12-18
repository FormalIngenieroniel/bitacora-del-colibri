# Datos de la Bitácora del Colibrí

Para quien monte el hosting y conecte la base de datos. Aquí está qué datos produce la web, cómo se guardan para analizarlos después (por país, pregunta, rol, idioma, fecha, proyecto…) y cómo descargarlos. Todo está probado en PostgreSQL 16 con datos simulados: reglas, permisos, reintentos, vistas y exportación.

> La carpeta `datos/` no se publica en el hosting. No tiene claves ni datos, pero no hace falta que sea pública.

| Archivo | Para qué |
|---|---|
| `esquema.sql` | Crea tablas, reglas, funciones, vistas y permisos. Se puede volver a correr. |
| `catalogos.sql` | Llena países, roles, preguntas, pistas, opciones, regiones, ODS y proyectos. Es generado: no se edita a mano. |
| `generar-catalogos.mjs` | Vuelve a generar `catalogos.sql` desde `listen-data.js` y `map-data.js`. |
| `exportar.py` | Descarga todo en Excel, CSV y Parquet. |

## 1. Instalar

Recomendamos PostgreSQL administrado (Supabase, Neon, Amazon RDS, Google Cloud SQL…). Una base NoSQL (Firebase, MongoDB) complica justo lo que se necesita después: agrupar y cruzar.

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f datos/esquema.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f datos/catalogos.sql
```

Los roles quedan creados; falta asignarlos:

```sql
GRANT bitacora_web TO usuario_de_la_web;                        -- la cuenta con que se conecta la web o su API
CREATE ROLE ana LOGIN PASSWORD '…' IN ROLE bitacora_analista;   -- solo lectura: Power BI, Excel, exportar.py
```

Cuando cambien `listen-data.js` o `map-data.js` (preguntas, opciones, proyectos), corran `node datos/generar-catalogos.mjs` y vuelvan a cargar `catalogos.sql`. Nunca borra: lo que sale de la web queda en la base para no romper respuestas viejas.

## 2. Qué datos produce la web hoy

Hoy todo se guarda solo en el navegador (localStorage). Esto es lo que hay que llevar a la base:

| Dato | Dónde nace | Hoy en localStorage | En la base |
|---|---|---|---|
| Quién llega: nombre, país, rol | `listen.js` · `setMe()` | `bitacora.voz.yo` | `participantes` |
| Canto en uno de los 5 árboles | `listen.js` · `submitSong()` | `bitacora.voz.cantos` | `cantos` |
| Respuesta al cronosaurio | `listen.js` · `krSubmit()` | `bitacora.voz.cantos` (`tree: "kronos"`) | `cantos` (pregunta `kronos`) |
| «Dejar mi nota» y «Proponer un proyecto» del mapa | `map.js` → `LST.compose()` → `submitSong()` | dentro del canto (`ctx`) | `cantos.proyecto_codigo` / `cantos.region_codigo` |
| Quitar mi canto | `listen.js` · `removeSong()` | se borra de la lista | `cantos.retirado_en` |
| Trinos rápidos (4 preguntas cerradas) | `listen.js` · `finishTrinos()` | `bitacora.voz.trinos` | `trinos` + `trinos_respuestas` |
| Cantos escuchados | `listen.js` · `hearNow()` y `leave()` | `bitacora.voz.oidos` | `escuchas` |
| Hallazgos del subsuelo (opcional) | `listen.js` · clic en un hallazgo (`found.add`) | `bitacora.voz.hallazgos` | `eventos` (`hallazgo`) |
| Fotos y recuerdos coleccionados (opcional) | `collection.js` · `collect()` | `bitacora.fotos.vistas`, `bitacora.recuerdos.vistos` | `eventos` (`foto`, `recuerdo`) |
| Idioma y avisos ya vistos | — | `lang`, `bitacora.col.intro`, `bitacora.recuerdos.pista` | no se guardan |

El contenido (árboles y sus preguntas, pistas, trinos, países, roles, regiones, proyectos, ODS) sale de `listen-data.js` y `map-data.js` y va a los catálogos.

## 3. Cómo se organiza

- **Una fila por respuesta.** Cada respuesta lleva quién (un id anónimo), cuándo, qué pregunta, en qué idioma y qué contestó. Agrupar por país, pregunta u opción es un filtro, no una transformación.
- **Códigos, no textos.** Las respuestas guardan el código de la pregunta (`palma`, `tool`…), del país (ISO: `CO`, `MX`…) y de la opción. Los textos en español e inglés viven en los catálogos: una misma pregunta respondida en los dos idiomas queda junta.
- **El país es el que la persona elige**, no el de su IP: puede estar de viaje o conectada al wifi del evento. La IP no se guarda.
- **Personas sin cuentas.** Cada navegador tiene un id anónimo (`dispositivo_id`) y cada persona que se presenta, el suyo (`participantes.id`). Si corrige sus datos se actualiza la misma fila; si pulsa «No soy yo» (otra persona en el mismo equipo), se crea otra.
- **Nada se borra por accidente.** Retirar o moderar un canto lo marca con fecha o estado. Solo `olvidar_participante()` borra de verdad, para atender solicitudes de borrado.
- **Hora de Colombia al analizar.** La base guarda la hora con su zona; las vistas la entregan en `America/Bogota`.

```mermaid
erDiagram
    paises ||--o{ participantes : "país"
    roles |o--o{ participantes : "rol"
    participantes ||--o{ cantos : "escribe"
    participantes |o--o{ trinos : "responde"
    participantes |o--o{ escuchas : "escucha"
    participantes |o--o{ eventos : "descubre"
    preguntas ||--o{ cantos : "pregunta"
    preguntas ||--o{ pistas : "tiene"
    preguntas ||--o{ opciones : "tiene"
    pistas |o--o{ cantos : "pista elegida"
    proyectos |o--o{ cantos : "Dejar mi nota"
    regiones |o--o{ cantos : "Proponer un proyecto"
    regiones ||--o{ proyectos : "queda en"
    proyectos ||--o{ proyectos_ods : "ODS"
    trinos ||--o{ trinos_respuestas : "contiene"
    preguntas ||--o{ trinos_respuestas : "pregunta"
    opciones |o--o{ trinos_respuestas : "opción"
    cantos ||--o{ escuchas : "se escucha"
    cantos ||--o{ cantos_temas : "temas"
```

| Tabla | Una fila es |
|---|---|
| `paises`, `roles`, `preguntas`, `pistas`, `opciones`, `regiones`, `ods`, `proyectos`, `proyectos_ods` | catálogos: código y textos en español e inglés |
| `participantes` | una persona que se presentó: nombre, país, rol, idioma |
| `cantos` | una respuesta abierta (5 árboles, cronosaurio, propuestas del mapa) con su pista, proyecto o región, estado de moderación y fechas |
| `trinos` | una vuelta a los trinos rápidos (para analizar cuenta la última de cada persona) |
| `trinos_respuestas` | una respuesta de un trino; en «¿Y qué esperas encontrar allí?», una por opción elegida |
| `escuchas` | un canto que abrió un navegador (una vez por canto) |
| `eventos` | opcional: hallazgos, fotos, recuerdos, cartas del mapa |
| `temas`, `cantos_temas` | para clasificar los cantos al analizarlos |

La base rechaza datos incoherentes, con mensajes claros en español: un país, una pregunta o una opción que no existen; una pista de otra pregunta; un trino de escala fuera de 1–5; dos opciones en un trino de una sola; una propuesta sin región; un canto de menos de 2 o más de 400 caracteres; un idioma que no sea `es` o `en`.

## 4. Qué manda la web

La web no escribe en las tablas: llama a estas funciones, desde una API propia o por RPC. Todas comprueban que la persona sea de ese navegador y se pueden repetir sin duplicar, porque los id los crea el navegador.

| Función | Desde | Notas |
|---|---|---|
| `guardar_participante(p_id, p_dispositivo, p_nombre, p_pais, p_rol, p_idioma)` | `setMe()` | `p_rol` puede ir vacío |
| `guardar_canto(…)` | `submitSong()`, `krSubmit()` | ver el ejemplo |
| `retirar_canto(p_id, p_dispositivo)` | `removeSong()` | devuelve `true` si lo retiró |
| `guardar_trinos(p_id, p_participante, p_dispositivo, p_idioma, p_respuestas, p_creado_en)` | `finishTrinos()` | `p_respuestas` es el objeto `quick` tal cual; `p_participante` puede ir vacío |
| `guardar_escucha(p_canto, p_dispositivo, p_participante, p_creado_en)` | `hearNow()`, `leave()` | solo cantos de la base, no los de ejemplo |
| `guardar_evento(p_dispositivo, p_tipo, p_objeto, p_participante, p_creado_en)` | opcional | `p_tipo`: `hallazgo`, `foto`, `recuerdo` o `carta` |

Para leer, la web usa la vista `cantos_publicos` (publicados y no retirados) y los catálogos.

```sql
SELECT guardar_canto(
  p_id => 'c0a8…', p_participante => '5f1e…', p_dispositivo => '9b2d…',
  p_pregunta => 'mangle',
  p_pregunta_texto => '¿Te sentiste identificado con algún proyecto y sus problemáticas?',
  p_texto => 'El proyecto del humedal…', p_idioma => 'es', p_aviso_version => 'aviso-1',
  p_pista => 'proyecto.2', p_proyecto => 'DC-2');

SELECT guardar_trinos('7d4c…', '5f1e…', '9b2d…', 'es',
  '{"section":"mapa","map":"algo","tool":4,"expect":["guias","ods"]}');
```

### Cambios en la web al conectar

1. **Id del navegador**: crear una vez `crypto.randomUUID()` y guardarlo en localStorage (por ejemplo, `bitacora.dispositivo`).
2. **Id de la persona**: `setMe()` guarda también un `id`; se conserva al corregir datos y se crea uno nuevo después de «No soy yo».
3. **Id de cantos y trinos**: `crypto.randomUUID()` en lugar de `"yo" + Date.now().toString(36)`.
4. **Pregunta**: `propuesta` cuando el canto viene de «Proponer un proyecto» (`ctx.kind === "propose"`); si no, el id del árbol (`palma`…, `kronos`).
5. **Pista**: mandar el código, no el texto (hoy `sub` guarda el texto): `<árbol>.<n>` con n = `CP.hint + 1` o, si el canto viene de un proyecto, `proyecto.<n>`.
6. **Códigos estables**: hoy el código de cada proyecto sale de su orden (`map.js`, línea 21: `MET-1`, `MET-2`…), y el id de cada foto también (`timeline.js`, línea 36: `p0`, `p1`…). Antes de cargar los datos reales, denle a cada proyecto (y a cada foto, si se registran) un código fijo en los datos y hagan que `map.js` lo respete. Si no, al reordenar se mezclan las respuestas.
7. **Aviso de datos**: el texto `cp_note` de `listen-data.js` (español e inglés) dice «Demo: se guarda solo en este dispositivo». Cámbienlo por el aviso real y manden su versión en `p_aviso_version`.
8. **Cantos reales en el bosque**: hoy el bosque muestra 36 cantos de ejemplo (`LISTEN_DATA.answers`, convertidos en `listen.js`, línea 57). Hay que cambiarlos por `cantos_publicos`: `arbol` → `tree`, `creado_en` → `t` (milisegundos), `nombre` → `name`, `pais_codigo` → `co`, `rol_codigo` → `role`, `texto` → `text`, `idioma` → `lang`. Quiten los que ya están en la lista propia (`own`) para no mostrarlos dos veces.
9. **Sin conexión**: sigan guardando primero en el navegador, como hoy, y envíen en segundo plano con reintentos. Los id evitan duplicados y `p_creado_en` conserva la hora en que se escribió (la base acepta hasta 7 días atrás; si no, usa la suya).
10. **Abuso**: si el navegador llama directo a la base (por ejemplo, por RPC en Supabase), la cuenta pública solo debe tener los permisos de `bitacora_web`. Limiten los envíos por IP en el hosting o en la API.

## 5. Para analizar

Las vistas `v_*` vienen listas, con nombres en español y hora de Colombia:

| Vista | Una fila es | Sirve para |
|---|---|---|
| `v_respuestas` | una respuesta (o una opción elegida) | **el archivo principal**: agrupar por país, subregión, rol, idioma, pregunta, opción, fecha, proyecto o región. No lleva nombres. |
| `v_cantos` | un canto | leerlos y citarlos, con nombre, pista, temas y cuántas veces se escuchó |
| `v_trinos` | una persona | los trinos como encuesta: una columna por pregunta |
| `v_participantes` | una persona | cuántas personas por país y rol, y cuánto participaron |
| `v_conteo_pais_pregunta` | pregunta × país × respuesta | gráficos directos |
| `v_escuchas_entre_paises` | país que escucha × país que canta | ver quién escucha a quién |
| `v_eventos` | un descubrimiento | hallazgos, fotos, recuerdos y cartas, si se registran |

La subregión sigue la clasificación de la ONU: Norteamérica (Canadá y Estados Unidos), Centroamérica (incluye México), Caribe y Sudamérica. Si prefieren otra agrupación, se cambia en `generar-catalogos.mjs`.

**Descargar todo:**

```bash
pip install "psycopg[binary]>=3.1,<4" "openpyxl>=3.1,<4" pyarrow
export DATABASE_URL="postgresql://ana:clave@servidor:5432/base"   # PowerShell: $env:DATABASE_URL = "…"
python datos/exportar.py                                          # queda en ~/bitacora-exportes/AAAA-MM-DD_HHMM
```

- `bitacora.xlsx`: una hoja por vista, el catálogo de preguntas y opciones, y la hoja «diccionario», que explica cada columna. **Para Excel, usen este.**
- `csv/`: un archivo por hoja, en UTF-8 y separado por comas, para Power BI, Google Sheets, R o Python. Un Excel en español abre ese CSV en una sola columna: por eso, para Excel, el `.xlsx`.
- `parquet/`: lo mismo con los tipos conservados, para pandas, R, DuckDB o Power BI.

El script no escribe nada en la base, toma todas las hojas del mismo instante y se niega a exportar dentro de la carpeta de la web.

**En vivo:** Power BI, Excel («Obtener datos → PostgreSQL») o Looker Studio pueden leer las vistas con el usuario de solo lectura.

**Ejemplos:**
- Excel: hoja `respuestas` → Insertar → Tabla dinámica. Filtro: `pregunta_codigo`; filas: `pais`; columnas: `opcion`; valores: recuento de `persona_id`.
- Python: `pd.read_parquet("respuestas.parquet").groupby(["pregunta_codigo", "pais"]).persona_id.nunique()`.
- Para contar personas usen `persona_id` distintos, no filas: en «¿Y qué esperas encontrar allí?» cada opción es una fila.

**Clasificar los cantos:** creen temas en `temas` (por ejemplo `naturaleza`, `liderazgo`) y asígnenlos en `cantos_temas`. `v_cantos` los muestra, y con ellos las respuestas abiertas también se pueden agrupar.

## 6. Moderación, privacidad y respaldo

- **Estados de un canto**: `pendiente` (recién llegado), `publicado` (se ve en el bosque), `oculto` (no se ve, pero cuenta para el análisis; por ejemplo, si trae datos personales) y `spam` (ni se ve ni se analiza). Hoy todo canto entra `pendiente` y nada aparece hasta que alguien lo publique: la cola está en la vista `moderacion_pendiente`, y se publica con `UPDATE cantos SET estado = 'publicado' WHERE id = '…';`. Para publicar directo: `ALTER TABLE cantos ALTER COLUMN estado SET DEFAULT 'publicado';`.
- **Datos personales**: solo el nombre como lo escriba la persona, su país y su rol. Ni correo, ni teléfono, ni IP.
- **Menores de edad**: el rol «Joven scout» puede incluir menores. Scouts de Colombia debe definir el aviso y la autorización según su política de tratamiento de datos (Ley 1581 de 2012) antes de abrir la web.
- **Borrado a pedido**: `SELECT olvidar_participante('<id>');` borra a la persona y todo lo suyo. Solo administradores.
- **Respaldo**: copias diarias automáticas (los servicios administrados las traen) y un plazo definido para guardar los datos.

## 7. Al cambiar algo después

- **Pregunta, pista, opción o proyecto nuevos**: agréguenlos en la web, corran `node datos/generar-catalogos.mjs` y carguen `catalogos.sql`. Un trino nuevo aparece solo en `v_respuestas`; en `v_trinos` hay que agregar su columna.
- **Una pregunta que cambia de sentido**: denle un código nuevo para no mezclar sus respuestas con las viejas. Cada canto guarda además la pregunta tal como la vio (`pregunta_texto`).
- **Cambios de tablas**: `esquema.sql` usa `CREATE TABLE IF NOT EXISTS` y no altera tablas que ya existen. Para cambiarlas, hagan una migración aparte.

## 8. Lo que falta decidir

- ¿Los cantos se revisan antes de publicarse o salen directo?
- El texto del aviso de datos y cómo se autoriza a los menores.
- ¿Se traducen los cantos? Los de ejemplo se ven en el idioma de quien lee; los reales llegan en uno solo. La columna `traduccion` ya existe.
- ¿El bosque arranca vacío o con algunos cantos del equipo?
- ¿Cuánto tiempo se guardan los datos?
