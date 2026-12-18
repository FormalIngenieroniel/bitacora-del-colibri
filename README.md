# Bitácora del Colibrí

Sitio web de Scouts de Colombia para el ILT · Interamérica: un recorrido en cuatro secciones (Inicio, Memoria, Mapa y Colombia escucha) en español e inglés.

Es un sitio **estático**: HTML, CSS y JavaScript, sin dependencias, sin compilación y sin servidor propio. Hoy lo que hace cada visitante se guarda solo en su navegador. La carpeta [`datos/`](datos/LEEME.md) trae el plan y los scripts para guardarlo en PostgreSQL y analizarlo.

| Rol | Quién | Secciones |
|---|---|---|
| **Contenido** | Quien mantiene textos, fechas, fotos y anécdotas. Su cuenta de GitHub es la dueña del repositorio. | 2, 6, 7, 8 |
| **Despliegue** | Quien publica la página y conecta la base de datos | 2.2, 3, 4, 5, 6 |

> **Lo más importante**
> 1. Se publica **solo el sitio**: nunca `datos/` ni la carpeta `.git` (sección 3.2).
> 2. El repositorio es **la única fuente**: nada se edita directamente en el servidor (6.1).
> 3. **Una coma de menos deja toda la página en la pantalla de carga.** Revisa la sintaxis antes de subir (6.2).
> 4. **Contraseñas y datos de personas nunca van al repositorio**, aunque sea privado (6.5).
> 5. Antes de abrir al público hay **contenido de ejemplo que reemplazar** y decisiones que tomar (5).

## Índice

1. [Qué hay aquí](#1-qué-hay-aquí)
2. [Subirlo a GitHub](#2-subirlo-a-github)
3. [Publicar la página](#3-publicar-la-página)
4. [Conectar la base de datos](#4-conectar-la-base-de-datos)
5. [Antes de abrir al público](#5-antes-de-abrir-al-público)
6. [Cómo llega un cambio a la página](#6-cómo-llega-un-cambio-a-la-página)
7. [Dónde vive cada contenido](#7-dónde-vive-cada-contenido)
8. [Si algo falla](#8-si-algo-falla)
9. [Mejoras recomendadas](#9-mejoras-recomendadas)

## 1. Qué hay aquí

| Archivo | Qué es | ¿Se publica? |
|---|---|---|
| `index.html` | La única página. Las secciones cambian con `#/inicio`, `#/memoria`, `#/mapa` y `#/escucha`. | Sí |
| `timeline-data.js` | **Contenido** de Memoria: eras, fechas, fotos sin fecha, fondos y recuerdos | Sí |
| `map-data.js` | **Contenido** del Mapa: regiones, ODS y proyectos | Sí |
| `listen-data.js` | **Contenido** de Colombia escucha: preguntas, pistas, trinos, roles, países y cantos de ejemplo | Sí |
| `data.js` | **Textos** del menú y de Inicio, la franja de palabras y las preguntas de reflexión de Memoria | Sí |
| `app.js`, `timeline.js`, `collection.js`, `memories.js`, `map.js`, `map-geo.js`, `map-icons.js`, `listen.js`, `listen-art.js`, `shapes.js` | Código y dibujos | Sí |
| `styles.css`, `listen.css` | Estilos | Sí |
| `datos/` | Base de datos (PostgreSQL) y exportación para análisis. Ver [`datos/LEEME.md`](datos/LEEME.md). | **No** |
| `README.md`, `.gitignore`, `.gitattributes`, `.github/` | Este instructivo y la configuración del repositorio | **No** |

Lo único que se carga de afuera: las letras de Google Fonts (Jost y Barlow Condensed) y las fotos de prueba de picsum.photos, que hay que reemplazar. El mapa de Colombia está dentro de `map-geo.js` (Natural Earth, dominio público).

## 2. Subirlo a GitHub

**Contenido · una sola vez · en cmd** (Símbolo del sistema). Donde diga `TU_USUARIO`, escribe tu usuario de GitHub (o el de la organización, si creas el repositorio en una).

> Si la ventana muestra `PS C:\…>`, estás en **PowerShell**, no en cmd: escribe `cmd` y presiona Enter (el indicador cambia a `C:\…>`) y sigue la guía tal cual. Si prefieres quedarte en PowerShell, los comandos `git` y `ssh` son iguales; solo cambian estos:
>
> | En cmd | En PowerShell |
> |---|---|
> | `dir %USERPROFILE%\.ssh` | `dir ~\.ssh` |
> | `clip < %USERPROFILE%\.ssh\id_ecdsa.pub` | `Get-Content ~\.ssh\id_ecdsa.pub \| Set-Clipboard` |
> | `cd /d %USERPROFILE%\bitacora-del-colibri` | `cd ~\bitacora-del-colibri` |
>
> La revisión de sintaxis (6.2) y el arreglo del puerto 443 (2.6) sí necesitan cmd.

### 2.1 Revisa que tienes Git

```
git --version
```

Debe responder `git version 2.28` o mayor. Si cmd no reconoce el comando, instala Git para Windows desde https://git-scm.com/download/win con las opciones por defecto y abre un cmd nuevo.

### 2.2 Llave SSH

La llave SSH le demuestra a GitHub que eres tú, sin escribir contraseña. Se crea una vez por computador; Despliegue hace lo mismo en el suyo para clonar.

1. Mira si ya tienes una:

   ```
   dir %USERPROFILE%\.ssh
   ```

   Si aparece `id_ecdsa.pub`, `id_ed25519.pub` o `id_rsa.pub`, ya tienes llave: **no crees otra** y sigue en el paso 3 con ese nombre.

2. Si no tienes, créala con tu correo de GitHub:

   ```
   ssh-keygen -t ecdsa -b 384 -C "tu_correo@ejemplo.com"
   ```

   - Cuando pregunte dónde guardarla, presiona **Enter**.
   - Si responde `already exists. Overwrite (y/n)?`, escribe **n**: ya tenías una llave, y sobrescribirla te deja sin acceso donde la uses. Usa esa.
   - Después pide una frase de contraseña (*passphrase*). Es recomendable: protege la llave si alguien copia tus archivos, y Git te la pedirá en cada `push`. Si la dejas vacía, no la pide.

   Es el tipo de llave que recomienda hoy la documentación de GitHub.

3. Copia la llave **pública** (la que termina en `.pub`):

   ```
   clip < %USERPROFILE%\.ssh\id_ecdsa.pub
   ```

   Si tu llave tiene otro nombre (paso 1), cámbialo en el comando. El archivo sin `.pub` es la llave privada: no se comparte nunca.

4. En GitHub: tu foto (arriba a la derecha) → **Settings** → **SSH and GPG keys** → **New SSH key**. En *Title* escribe algo como «Computador de la oficina», deja el tipo de autenticación (*Authentication Key*), pega con Ctrl+V en *Key* y pulsa **Add SSH key**.

5. Prueba la conexión:

   ```
   ssh -T git@github.com
   ```

   La primera vez muestra una huella (*fingerprint*) y pregunta si confías en el servidor. Debe coincidir con una de las [huellas oficiales de GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/githubs-ssh-key-fingerprints):

   | Tipo | Huella |
   |---|---|
   | ED25519 | `SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU` |
   | ECDSA | `SHA256:p2QAMXNIC1TJYWeIOttrVc98/R1BUFWu3/LiyKgUfQM` |
   | RSA | `SHA256:uNiVztksCsDhcc0u9e8BujQXVUpKZIDTMczCvj3tD2s` |

   Si coincide, escribe `yes`. Si no, **detente**: no estás hablando con GitHub. Si todo va bien, verás:

   ```
   Hi TU_USUARIO! You've successfully authenticated, but GitHub does not provide shell access.
   ```

   Si se queda pegado o dice `Connection timed out`, la red bloquea el puerto de SSH: ver la sección 2.6.

### 2.3 Crea el repositorio vacío en GitHub

1. Entra a https://github.com/new
2. **Owner**: tu cuenta. Si el equipo tiene una organización en GitHub, considera crearlo allí: así el repositorio no depende de la cuenta de una sola persona.
3. **Repository name**: `bitacora-del-colibri`
4. **Private**.
5. **No** agregues README, `.gitignore` ni licencia: el repositorio debe nacer vacío.
6. **Create repository**.

### 2.4 Sube la carpeta

> ⚠️ Estos comandos se corren **solo** dentro de la carpeta de la Bitácora. Nunca dentro de otro proyecto (por ejemplo, el repositorio de tu trabajo).

```
cd /d %USERPROFILE%\bitacora-del-colibri
git status
```

Debe responder `fatal: not a git repository`. Si responde otra cosa (por ejemplo `On branch …`), **detente**: estás dentro de otro repositorio.

```
git init -b main
git config user.name "Tu Nombre"
git config user.email "ID+TU_USUARIO@users.noreply.github.com"
```

- Sin `--global`: ese nombre y ese correo quedan **solo** para este repositorio. Los de tus otros proyectos no cambian.
- Cada commit lleva ese correo, y cualquiera con acceso al repositorio lo ve. El correo `…@users.noreply.github.com` es el que GitHub te da para no publicar el tuyo: lo ves en GitHub → **Settings** → **Emails** al activar *Keep my email addresses private* (`ID` es un número).

```
git add .
git status
```

Revisa la lista *Changes to be committed*: deben ser 26 archivos (`index.html`, 14 `.js`, 2 `.css`, 5 en `datos/`, `README.md`, `.gitignore`, `.gitattributes` y `.github/workflows/revisar.yml`). Si aparece algo que no debe subir (exportes, `.env`, fotos originales, contraseñas), sácalo con `git rm --cached NOMBRE` y agrégalo a `.gitignore` antes de seguir.

El aviso `warning: in the working copy of 'shapes.js', CRLF will be replaced by LF…` es normal: ese archivo tiene finales de línea de Windows, y Git guarda todos con el mismo tipo. La página no cambia.

```
git commit -m "Primera versión de la Bitácora del Colibrí"
git remote add origin git@github.com:TU_USUARIO/bitacora-del-colibri.git
git push -u origin main
```

Recarga el repositorio en GitHub: verás los archivos y, debajo, este instructivo. En la pestaña **Actions**, la revisión automática (sección 6.4) debe terminar con una ✓ verde.

### 2.5 Comparte el repositorio

1. En el repositorio: **Settings** → **Collaborators** (sección *Access*) → **Add people** → el usuario de GitHub de quien despliega → **Add … to this repository**.
2. Esa persona recibe la invitación por correo (o en https://github.com/notifications) y la acepta. Si vence, se envía otra.
3. Clona con su propia llave SSH (sección 2.2, en su computador):

   ```
   git clone git@github.com:TU_USUARIO/bitacora-del-colibri.git
   ```

En un repositorio de cuenta personal, un colaborador puede leer y subir cambios, pero solo la cuenta dueña invita personas y administra las llaves de despliegue (*deploy keys*) y los *webhooks*. Por eso algunos pasos del despliegue los hace Contenido (sección 3.4).

### 2.6 Si algo falla

| Mensaje | Qué pasa | Qué hacer |
|---|---|---|
| `Permission denied (publickey)` | GitHub no reconoce tu llave | Revisa que la `.pub` esté en Settings → SSH and GPG keys. Con `ssh -vT git@github.com` ves qué llaves prueba. |
| `Connection timed out`, o `ssh -T` se queda pegado | La red (por ejemplo, la de una oficina) bloquea el puerto 22 | Prueba `ssh -T -p 443 git@ssh.github.com`. Si responde `Hi …`, corre el comando de abajo y vuelve a probar `ssh -T git@github.com`. |
| `fatal: not a git repository` | No estás en la carpeta, o faltó `git init` | `cd /d %USERPROFILE%\bitacora-del-colibri` |
| `Author identity unknown` | Faltan el nombre o el correo | Los dos `git config` de la sección 2.4 |
| `src refspec main does not match any` | Todavía no hay commit (el commit falló) | Mira el error que dio `git commit`, corrígelo y repite el commit |
| `remote origin already exists` | El remoto ya estaba agregado | `git remote set-url origin git@github.com:TU_USUARIO/bitacora-del-colibri.git` |
| `! [rejected] main -> main (fetch first)` | El repositorio de GitHub no nació vacío (se creó con README o licencia) | Como es nuevo, bórralo (Settings → *Delete this repository*) y créalo otra vez sin nada (2.3) |
| El push se rechaza porque expondría tu correo privado | Está activo *Block command line pushes that expose my email* | Pon el correo noreply (2.4), corre `git commit --amend --reset-author --no-edit` y repite `git push -u origin main` |

SSH por el puerto 443. Solo cambia cómo se llega a github.com; no toca otros servidores:

```
(echo Host github.com& echo     Hostname ssh.github.com& echo     Port 443& echo     User git) >> %USERPROFILE%\.ssh\config
```

La primera vez vuelve a preguntar por la huella: compárala con la misma tabla de 2.2.

## 3. Publicar la página

**Despliegue.**

### 3.1 Probarla en tu computador

- Doble clic en `index.html`: funciona sin servidor.
- O con un servidor local, desde la carpeta:

  ```
  python -m http.server 8000
  ```

  y abre http://localhost:8000
- Recorre las cuatro secciones en español y en inglés. En F12 → Consola no debe haber errores en rojo.

### 3.2 Qué se publica: solo el sitio

Se publican **únicamente** `index.html` y los `.js` y `.css` de la raíz (más las carpetas de imágenes del sitio, cuando existan).

**No** se publican `datos/`, `README.md`, `.github/`, `.gitignore`, `.gitattributes` ni, sobre todo, la carpeta `.git`.

> Si el servidor se actualiza con `git clone` o `git pull`, que no sea dentro de la carpeta pública, o bloqueen `/.git`: con esa carpeta publicada, cualquiera descarga el historial completo del repositorio.

En servicios que construyen desde GitHub (Netlify, Vercel, Cloudflare Pages u otro):

| Opción | Valor |
|---|---|
| Rama | `main` |
| Comando de construcción (*build command*) | `mkdir -p public && cp index.html *.js *.css public/` |
| Carpeta a publicar (*publish* u *output directory*) | `public` |

Cuando haya carpetas de imágenes, se suman al comando: `… && cp -r img public/`. Revisen las condiciones del plan: algunos planes gratuitos son solo para uso personal.

### 3.3 Requisitos del hosting

- **HTTPS siempre**, con redirección desde `http`. Lo exige, por ejemplo, `crypto.randomUUID()`, que usará la conexión con la base.
- **Sin reglas de reescritura**: las secciones van después del `#` (`/#/mapa`), así que el servidor siempre entrega `index.html`.
- **Funciona en una subcarpeta** (`ejemplo.org/bitacora/`): todas las rutas son relativas.
- **Caché**: `Cache-Control: no-cache` para `.html`, `.js` y `.css`. El navegador reutiliza lo que tiene, pero antes pregunta si cambió. Los archivos no llevan versión en el nombre: con caché larga, tras una actualización algunas personas quedarían con una mezcla de archivos viejos y nuevos, y la página podría quedarse en la pantalla de carga.
- **El dominio definitivo, desde el principio**: el avance de cada visitante (lo coleccionado, sus cantos, su nombre) se guarda en su navegador, atado al dominio. Si después cambia el dominio, o se pasa de `http` a `https`, todos empiezan de cero.
- **Si configuran una política de seguridad de contenido (CSP)**:
  - Orígenes externos: `fonts.googleapis.com` (estilos de las letras), `fonts.gstatic.com` (letras), `picsum.photos` y `fastly.picsum.photos` (fotos de prueba, mientras existan) y el de la API. Las imágenes también usan `data:`.
  - La página usa atributos `style="…"` y `onload="…"` en línea: hace falta `'unsafe-inline'` en `style-src` y en `script-src-attr`. Sin eso se rompen estilos, y las fotos de las fechas y del mapa quedan invisibles: aparecen gracias a ese `onload`.

### 3.4 Despliegue automático (recomendado)

- Conecten el hosting al repositorio: cada cambio que entra a `main` se publica solo, y cada *pull request* recibe una **vista previa** (un enlace temporal para revisar antes de unir). Así Contenido no necesita acceso al hosting.
- Si el hosting pide instalar su aplicación de GitHub en el repositorio, o si el servidor usa una llave de despliegue, ese paso lo hace la cuenta dueña del repositorio (sección 2.5): pídanselo a Contenido.
- **Llave de despliegue** (si el servidor descarga con `git pull`): se crea en el servidor y su parte `.pub` se agrega en Settings → **Deploy keys**. Debe quedar de solo lectura, que es lo predeterminado: no marquen *Allow write access*.
- Lo publicado es siempre lo que está en `main`. **No editen archivos en el servidor**: el siguiente despliegue los borra y nunca llegan al repositorio.
- Si el despliegue no es automático, Contenido avisa después de cada *merge* y Despliegue publica exactamente lo que hay en `main`.

## 4. Conectar la base de datos

**Despliegue.** El plan completo, probado en PostgreSQL 16, está en [`datos/LEEME.md`](datos/LEEME.md). En resumen:

1. Creen la base (PostgreSQL administrado) y carguen `datos/esquema.sql` y `datos/catalogos.sql` (LEEME §1).
2. Creen los usuarios con contraseña: uno para la web o su API, con el rol `bitacora_web`, y otro de solo lectura para analizar, con `bitacora_analista`.
3. Hagan la API (o el RPC) y los diez cambios de la web de LEEME §4, «Cambios en la web al conectar».
4. Prueben en una base aparte, nunca en la real.

Reglas:

- **El navegador nunca recibe usuario ni contraseña de la base.** Habla con una API, o por RPC con una cuenta pública que solo tenga los permisos de `bitacora_web` (LEEME §4, punto 10).
- **Contraseñas, `DATABASE_URL` y llaves**: solo en las variables de entorno del hosting o de la API. Nunca en el repositorio, aunque sea privado.
- **La dirección de la API, en el despliegue.** Recomendado: si no está configurada (cuando Contenido abre `index.html` en su computador para revisar un cambio, o en una vista previa), la página funciona como hoy y guarda solo en el navegador. Así nadie escribe en la base real por probar.
- **Los cambios de la web para conectarla van al repositorio**, en una rama con su *pull request*; nunca solo en el servidor. Si recibiste la carpeta antes por otro medio y ya la modificaste, clona el repositorio, pasa tus cambios a una rama y súbelos: si no, el siguiente cambio de Contenido los borraría.
- **Cuando un cambio toque `datos/catalogos.sql`**, cárguenlo en la base. Se puede repetir sin dañar nada:

  ```bash
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f datos/catalogos.sql
  ```

  Si cambia `datos/esquema.sql`, lean antes LEEME §7: no altera tablas que ya existen.

## 5. Antes de abrir al público

**Despliegue y Contenido**, con las decisiones de Scouts de Colombia.

- [ ] **Aviso de datos real.** `cp_note` en `listen-data.js` dice «Demo: se guarda solo en este dispositivo». Debe llevar el aviso real, en español y en inglés, con la autorización para menores de edad (Ley 1581 de 2012; LEEME §6).
- [ ] **Moderación decidida.** Hoy cada canto entra como `pendiente` y no se ve hasta que alguien lo publique (LEEME §6).
- [ ] **Sin cantos inventados.** El bosque muestra 36 cantos de ejemplo (`answers` en `listen-data.js`) como si fueran de personas reales. Se reemplazan por los de la base (`cantos_publicos`) o se quitan.
- [ ] **Textos reales.** Todo lo marcado «(Texto de ejemplo)» / «(Sample text)», la fuente «Fuente de ejemplo» de las fechas, los 28 recuerdos y los 15 proyectos del mapa (son de ejemplo, con direcciones `example.org`).
- [ ] **Fotos reales** en lugar de picsum.photos, con permiso de uso y consentimiento de quienes aparecen (sección 7.6).
- [ ] **Códigos fijos** para proyectos y fotos antes de recoger datos reales (sección 9 y LEEME §4, punto 6).
- [ ] **HTTPS, dominio definitivo y caché** (sección 3.3).
- [ ] **Probada en teléfonos reales**: un iPhone (Safari) y un Android (Chrome), en español y en inglés, las cuatro secciones. En iPhone, revisen el bosque horizontal de Colombia escucha.
- [ ] **Respaldos** diarios de la base, con una restauración de prueba.
- [ ] **Límites contra abuso** en la API: envíos por IP y tamaño de los textos.
- [ ] Opcional: **ícono de la pestaña** (hoy no hay: el navegador pide `/favicon.ico` y anota un error 404 inofensivo) e **imagen de vista previa** para cuando se comparte el enlace (etiquetas Open Graph en `index.html`).

## 6. Cómo llega un cambio a la página

### 6.1 Reglas

1. **El repositorio es la única fuente.** Lo que no está en `main` no existe para la página.
2. **Nada se edita en el servidor**, tampoco los arreglos de Despliegue: todo entra por el repositorio.
3. **`git pull` antes de empezar**, para trabajar sobre lo último, incluidos los cambios de la otra persona.
4. **Un cambio = una rama + un *pull request*.** Antes de unirlo (*merge*) se revisan la ✓ de la revisión automática y la vista previa. Si su plan de GitHub lo permite, protejan la rama `main` para que solo reciba cambios así; si no, queda como acuerdo.
5. **Si algo sale mal, se vuelve atrás desde el repositorio** (6.3), no a mano en el servidor.

### 6.2 Paso a paso

**Contenido, en cmd** (después de la sección 2; si ves `PS C:\…>`, escribe `cmd` primero):

```
cd /d %USERPROFILE%\bitacora-del-colibri
git switch main
git pull
git switch -c contenido/fotos-1980
```

Haz los cambios (sección 7). Antes de subirlos, revisa la sintaxis (necesitas [Node.js](https://nodejs.org)):

```
for %f in (*.js) do @node --check "%f" || echo ERROR en %f
```

Si no imprime nada, está bien. Si imprime `ERROR en …`, encima aparecen el archivo y la línea; casi siempre falta una coma, comilla o llave al final del elemento **anterior** a esa línea. Después abre `index.html` y mira lo que cambiaste, en español y en inglés.

```
git add -A
git status
git commit -m "Contenido: fotos de 1980"
git push -u origin contenido/fotos-1980
```

En GitHub aparece **Compare & pull request** → **Create pull request**. Espera la ✓ verde y revisa la vista previa, si el hosting la ofrece. Luego **Merge pull request**: en unos minutos queda publicado. Por último, en tu computador:

```
git switch main
git pull
```

### 6.3 Volver atrás

- En GitHub, un *pull request* ya unido tiene el botón **Revert**: crea otro *pull request* que deshace el cambio. Al unirlo, se publica la versión anterior.
- Muchos hostings permiten además volver a publicar un despliegue anterior con un clic (Despliegue).

### 6.4 La revisión automática

`.github/workflows/revisar.yml` corre en GitHub con cada *push* y cada *pull request*:

1. Revisa la sintaxis de todos los `.js`.
2. Comprueba que `datos/catalogos.sql` esté al día con las preguntas, pistas, trinos, roles, países, regiones y proyectos.
3. Comprueba que `datos/exportar.py` compile.

Si algo falla, el commit queda con una ✗ roja; en **Actions** → la ejecución → el paso en rojo dice qué arreglar. Es opcional: si no la quieren, borren el archivo.

### 6.5 Qué nunca va al repositorio

- Contraseñas, `DATABASE_URL`, llaves de API, archivos `.env` y llaves SSH.
- Exportes y respaldos de la base: tienen datos de personas. `exportar.py` ya guarda fuera de esta carpeta (en `bitacora-exportes`, dentro de la carpeta personal) y se niega a exportar dentro de ella.
- Fotos originales sin optimizar.

`.gitignore` ya bloquea esos nombres, pero revisa siempre `git status` antes del commit. Si algo secreto llega a GitHub, borrarlo después no basta, porque queda en el historial: cambien esa contraseña o llave de inmediato.

## 7. Dónde vive cada contenido

**Contenido.** Todos los textos van en los dos idiomas: `{ es: "…", en: "…" }`.

### 7.1 Reglas de oro

1. **Una coma, comilla o llave de menos deja TODA la página en la pantalla de carga**: las cuatro secciones, no solo la que cambiaste (lo comprobamos quitando una sola coma entre dos fechas). Revisa la sintaxis antes de subir (6.2).
2. **Copia un elemento que ya exista** y cambia sus valores. Pon coma después de cada elemento, también del último: JavaScript lo permite, y así no se olvida al agregar otro.
3. **Español e inglés siempre juntos.**
4. **Las fotos sin fecha y los proyectos no se reordenan ni se borran; los nuevos van al final.** Hoy su código sale de su posición (7.2 y 7.3): si uno se mueve, lo que los visitantes ya coleccionaron y los datos de la base quedan apuntando a otro.
5. **Los `id` no se cambian ni se reutilizan** (recuerdos `m01`…, árboles `palma`…, trinos, opciones, roles, países, regiones): con ellos se guarda lo que cada persona vio o respondió. Si una pregunta cambia de sentido, lleva un `id` nuevo (LEEME §7).
6. **Si cambias preguntas, pistas, trinos, opciones, roles, países, regiones o proyectos**, regenera los catálogos y súbelos en el mismo commit:

   ```
   node datos\generar-catalogos.mjs
   ```

   y avisa a Despliegue para cargarlos en la base. Si se te olvida, la revisión automática lo marca en rojo. El aviso que empieza por «Ojo: los proyectos no traen…» es normal hasta aplicar la mejora 1 de la sección 9.

### 7.2 Memoria · `timeline-data.js`

| Qué | Dónde | Formato |
|---|---|---|
| Eras | `eras` | `{ from: 1920, to: 1939, name: {…}, lead: {…} }`. La última llega hasta el año actual (`NOW`). |
| Fechas (hitos) | `events` | `ev(año, mes, día, foto, título, texto, cita)` |
| Fotos sin fecha | `raw` | `[tipo, desde, hasta, forma]` |
| Tipos de objeto de esas fotos | `kinds` | `{ es, en }`. Las fotos los usan por posición: los nuevos van al final. |
| Fondos de cada época | `bgs` | `{ y: año, id: foto, tint: color encima }` |
| Recuerdos (anécdotas, testimonios) | `memories` | `mem(id, año, título, texto, quién)` |
| Textos de la sección | `ui` | `es` y `en`, con las mismas claves |

**Fechas.** El orden de los valores importa: si cruzas mes y día, la fecha sale mal sin ningún aviso. Mes y día pueden ser `null`, y la cita es opcional. Hoy `foto` es el número de una foto de prueba, y todas las fechas muestran la fuente «Fuente de ejemplo» (`S`).

```js
ev(1931, 7, null, 83,                                                       // año, mes, día, foto
  { es: "Primer campamento regional", en: "First regional camp" },           // título
  { es: "Tiendas de lona y fogata…", en: "Canvas tents and a campfire…" },   // texto
  { es: "“Aquí empezó todo.”", en: "“This is where it all began.”" }),       // cita (opcional)
```

**Fotos sin fecha.** `tipo` es la posición en `kinds` (0 Insignia, 1 Uniforme, 2 Campamento, 3 Banderín…). `desde` y `hasta` son los años entre los que se cree que se tomó; la foto cuelga en la época que contiene la mitad de ese periodo. `forma`: `"p"` vertical, `"l"` horizontal, `"s"` cuadrada, `"w"` panorámica; debe coincidir con la foto real. Hoy la imagen sale, según la posición, de una lista de fotos de prueba (`pool`).

**Recuerdos.** El `id` es único (hoy van de `m01` a `m28`: el siguiente es `m29`) y la época sale del año.

```js
mem("m29", 1987,
  L("Título", "Title"),
  L("Texto del recuerdo…", "Memory text…"),
  L("Quién lo cuenta · Ciudad", "Who tells it · City")),
```

### 7.3 Mapa · `map-data.js`

| Qué | Dónde | Formato |
|---|---|---|
| Regiones (33) | `regions` | código (`MET`, `DC`…) → nombre `n`, color `c` y motivo `m`. Los códigos coinciden con el dibujo del mapa (`map-geo.js`): no se cambian. |
| ODS (17) | `ods` | número → color `c` y nombre |
| Proyectos | `projects` | ver abajo |
| Nombres de los íconos | `icons` | `{ es, en }` |
| Textos de la sección | `ui` | `es` y `en`, con las mismas claves |

```js
{ r: "MET", city: "Villavicencio", year: 2024, ods: [6, 13, 15], ph: 5,
  name: { es: "…", en: "…" },
  problem: { es: "…", en: "…" },
  acts: { es: ["…", "…"], en: ["…", "…"] },
  impact: [{ n: 1200, l: { es: "árboles sembrados", en: "trees planted" } }],
  people: { es: "…", en: "…" },
  link: "morichal.example.org" },
```

`r` es el código de la región; `ods`, los números de sus ODS; `ph`, cuántas fotos tiene; `acts`, la lista de acciones en cada idioma; `impact`, cifras (`n`) con su etiqueta (`l`) y una unidad opcional (`u`); `link`, la dirección que se muestra en la carta. El código del proyecto (`MET-1`, `MET-2`…) sale de su orden dentro de la región: los nuevos van al final de la lista.

### 7.4 Colombia escucha · `listen-data.js`

| Qué | Dónde | Formato |
|---|---|---|
| Los 5 árboles (preguntas abiertas) | `trees` | `id` (código de la pregunta en la base), nombre `n`, ecosistema `eco`, por qué ese árbol `why`, pregunta `q` y pistas `hints` (cada una con su pregunta `q` y el inicio de frase `s`) |
| Cronosaurio | `kronos` | su pregunta `q`, sus 17 datos de Colombia (`facts`), las eras del subsuelo (`eras`) y lo que dice cada hallazgo (`tk`) |
| Trinos rápidos | `quick` | 4 preguntas cerradas: con opciones (`opts`), escala (`scale`, `lo`, `hi`) u opción múltiple (`multi: true`) |
| Roles y países | `roles`, `countries` | `id` fijo; los países usan el código ISO de 2 letras y `XX` es «otro país» |
| Cantos de ejemplo | `answers` | 36 inventados: se quitan antes de abrir (sección 5) |
| Textos, incluido el aviso `cp_note` | `ui` | `es` y `en`, con las mismas claves |

### 7.5 Inicio y textos generales · `data.js`

`I18N` (menú e Inicio), `MEM_PROMPTS` (preguntas de «Para reflexionar» en Memoria) y `WORDS` (franja de palabras de Inicio), cada uno en `es` y `en`. Los textos que se ven en `index.html` se reemplazan con los de `I18N`: cámbialos en `data.js`.

### 7.6 Fotos reales

Hoy todas las imágenes son de prueba (picsum.photos) y salen de dos funciones: `pic()` en `timeline.js` (Memoria) e `IMG()` en `data.js` (Mapa). Usar fotos propias es un cambio de código, no solo de contenido (sección 9). Para cuando se haga:

- Una carpeta `img/` en el sitio, con subcarpetas (`img/memoria/`, `img/mapa/`).
- Nombres en minúsculas, sin espacios, tildes ni ñ: `campamento-1968.jpg`. Los servidores suelen distinguir mayúsculas: `Foto.JPG` no es `foto.jpg`, aunque en Windows funcione.
- JPG o WebP, máximo 1600 px en el lado mayor e, idealmente, menos de 300 KB.
- Sin metadatos: las fotos de celular guardan dónde se tomaron. En Windows: clic derecho → Propiedades → Detalles → *Quitar propiedades e información personal* → crear una copia sin propiedades.
- Con permiso de uso y consentimiento de las personas que aparecen, sobre todo si son menores.
- Los originales, fuera del repositorio (la carpeta `fotos-originales/` ya está ignorada).

## 8. Si algo falla

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| Toda la página se queda en la pantalla de carga | Error de sintaxis en algún `.js` | La revisión de 6.2, o F12 → Consola: dice archivo y línea |
| Un texto falta o dice `undefined` en un idioma | Falta su versión en ese idioma | Agrega el `es` o el `en` que falta |
| Una foto se ve en tu computador pero no en la página publicada | Mayúsculas, tildes o espacios en el nombre | Renómbrala en minúsculas y sin tildes, y actualiza la referencia |
| Tras publicar, alguien sigue viendo la versión anterior | Caché del navegador | Recarga forzada (Ctrl+F5). Si pasa a menudo, revisar la caché del hosting (3.3) |
| La revisión automática falla en «catalogos.sql al día» | Cambiaron preguntas o proyectos y no se regeneró | `node datos\generar-catalogos.mjs` y sube `datos/catalogos.sql` |
| `git push` rechazado (`fetch first` o `non-fast-forward`) | La otra persona subió cambios antes a esa rama | `git pull` y repite el `git push` |
| Conflicto (*merge conflict*) al hacer `git pull` | Los dos cambiaron las mismas líneas | Abre el archivo, busca `<<<<<<<`, deja la versión correcta, borra las marcas y haz `git add` y `git commit`. La revisión automática detecta marcas olvidadas en los `.js`. |

## 9. Mejoras recomendadas

Aún no aplicadas; las deciden Contenido y Despliegue:

1. **Códigos fijos** para proyectos y fotos (hoy salen del orden: `map.js`, línea 21, y `timeline.js`, línea 36). Permiten reordenar y quitar sin mezclar datos. Conviene antes de abrir.
2. **Contenido con campos con nombre** (`fecha: "1931-07"`, `foto: "img/memoria/…"`) en lugar de valores por posición, y un **validador** que avise de fechas imposibles, traducciones que faltan, `id` repetidos o fotos inexistentes.
3. **Fotos reales**: que `pic()` e `IMG()` lean archivos del sitio, y un script que las reduzca y les quite los metadatos.
4. **Versión en las direcciones de los archivos** (`app.js?v=…`) para no depender de la configuración de caché.

Las decisiones sobre los datos (moderación, aviso, traducción, cuánto tiempo se guardan…) están en [LEEME §8](datos/LEEME.md#8-lo-que-falta-decidir).
