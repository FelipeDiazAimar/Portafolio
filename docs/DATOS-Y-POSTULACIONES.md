# Datos personales y postulaciones (`/datos` y `/postulaciones`)

Dos pantallas privadas del ABM `/fda` y dos scripts para que los agentes (Claude, opencode, agy) trabajen con **los mismos datos** y no tengan que preguntar lo mismo una y otra vez.

- `/postulaciones`: lista de todo lo que se envió, con fecha y hora, cargo, empresa, descripción, requisitos, plataforma, estado y notas.
- `/datos`: **un campo por cada cosa que piden los formularios** (fecha de nacimiento, CUIL, años en una tecnología, pretensión salarial, cartas de presentación…). Si un agente se topa con algo que no existe, lo crea como *pendiente*; Felipe lo completa en `/datos` y los agentes siguientes ya lo encuentran.
- Se entra desde `/fda` con los botones **Postulaciones** y **Datos** de la barra superior. Las tres pantallas comparten la sesión y la barra de pestañas.

## Cómo funciona el ciclo con los agentes

```
Agente abre un formulario
   └─ para cada pregunta:  node apps/web/scripts/datos.mjs pedir "<pregunta textual>"
         ├─ exit 0  → imprime el valor: usarlo
         ├─ exit 4  → dato sensible: consultar a Felipe antes de usarlo
         └─ exit 3  → PENDIENTE: el campo quedó creado y marcado con la pregunta;
                       el agente NO inventa nada, saltea esa postulación y lo anota en su reporte
Felipe entra a /datos → ve los pendientes (resaltados, con la pregunta que los originó) → los completa
Los agentes siguientes ya los encuentran con valor.
```

Al terminar una postulación (solo si se vio la confirmación en pantalla):
`node apps/web/scripts/postulaciones.mjs registrar --cargo "…" --empresa "…" …`

Antes de abrir una oferta, para no repetir: `node apps/web/scripts/postulaciones.mjs existe --empresa "…"`.

## ¿Por qué no hay un endpoint público para los agentes?

Se evaluó y se descartó a propósito: los datos incluyen fecha de nacimiento, DNI, CUIL y domicilio, y un endpoint en Vercel queda expuesto a internet (una llave filtrada = todos esos datos). Los agentes corren en la PC de Felipe, así que usan **scripts locales** que hablan directo con Supabase con la clave de `apps/api/.env`, igual que `cv.mjs`. La API web (`/api/fda/datos`, `/api/fda/postulaciones`) solo responde con la sesión de `/fda`.

Si algún día hace falta consultar desde otra máquina, lo prudente es un endpoint con un token propio (`AGENTES_TOKEN`) apagado por defecto, y que **nunca** devuelva los campos con `sensible: true`.

## Qué hay en cada campo de datos

| Columna | Qué es |
| --- | --- |
| `clave` | Identificador estable en minúsculas con guion bajo (`fecha_nacimiento`). Es lo que usan los scripts. |
| `etiqueta` | Nombre legible (“Fecha de nacimiento”). |
| `categoria` | `contacto`, `identidad`, `domicilio`, `enlaces`, `laboral`, `experiencia`, `estudios`, `idiomas`, `disponibilidad`, `salario`, `legal`, `diversidad`, `documentos`, `textos`, `otro`. |
| `tipo` | `texto`, `texto_largo`, `fecha`, `numero`, `si_no`, `email`, `telefono`, `url`, `lista`. |
| `valor` | El dato. **Vacío = pendiente.** |
| `sensible` | Dato delicado (DNI, nacimiento, domicilio…): se muestra oculto en `/datos`. |
| `politica` | `usar` (el agente lo usa directo) o `preguntar` (consultar a Felipe antes de usarlo). Los sensibles nacen en `preguntar`. |
| `alias` | Otros nombres con los que aparece en los formularios (`date of birth`, `birthday`, `nacimiento`). Mejoran la búsqueda de `pedir`. |
| `notas` | Regla de uso, formato esperado, excepciones. Los agentes las leen. |
| `origen` | `inicial` (lo cargó el sistema), `felipe` o `agente`. |
| `pedido_por`, `pedido_en` | La pregunta textual del formulario que lo originó y cuándo. |

### Cómo `pedir` encuentra el campo

Normaliza la pregunta (minúsculas, sin acentos ni signos) y la compara con la clave, la etiqueta y los alias de cada campo. Coincidencia exacta = 100; el nombre del campo contenido en la pregunta = 70 a 80; la pregunta contenida en el nombre = 50. Debajo de 60 se considera que **no existe** y se crea un campo nuevo pendiente. Ejemplos probados: “Date of birth *” → `fecha_nacimiento`, “How did you hear about us?” → `fuente_postulacion`, “CUIL/CUIT” → `cuil`, “Zip code” → `codigo_postal`.

### Campos iniciales

Se crean ~80 campos con lo que Felipe ya decidió en el chat (`docs/BUSQUEDA-LABORAL-LINKEDIN.md`, sección 3) y con su CV: contacto, enlaces, ubicación, años de experiencia (3 en tecnologías del CV, 0 en las que no figuran, 1 en sistemas críticos), listas de tecnologías con y sin experiencia, estudios, inglés B2, aviso previo de 3 semanas, pretensión salarial en USD/ARS/EUR, autorización de trabajo, diversidad (“prefiero no decirlo”), cartas de presentación en español e inglés y los textos “Sobre mí”.

**Quedan vacíos (pendientes, sensibles, `preguntar`)** porque no se saben y no se inventan: fecha de nacimiento, DNI, CUIL/CUIT, nacionalidad, pasaporte, estado civil, domicilio (calle, número, piso, código postal), salario actual, referencias laborales, antecedentes penales. También quedan pendientes, sin ser sensibles: fecha de graduación, motivo de búsqueda, solape horario con EE. UU., disponibilidad para viajar, otros idiomas y el pitch de 60 segundos.

El catálogo vive en `apps/api/src/data/datosIniciales.js`, un archivo **local que no se sube a git** (el repo es público y ahí están el correo, el teléfono, la pretensión salarial y las cartas). Si falta, `sembrar` avisa y el resto de la API funciona igual. `datos.mjs sembrar` solo **crea** los que faltan: nunca pisa un valor que Felipe editó.

## Script de datos (`apps/web/scripts/datos.mjs`)

```
node apps/web/scripts/datos.mjs pedir "<pregunta del formulario>" [--categoria x] [--tipo x] [--sensible]
node apps/web/scripts/datos.mjs ver <clave> [--json]
node apps/web/scripts/datos.mjs anios "<tecnología>"      # 3 si figura en el CV, 0 si no
node apps/web/scripts/datos.mjs listar [--categoria x] [--pendientes] [--sensibles] [--q texto]
node apps/web/scripts/datos.mjs pendientes                # lo que falta, primero lo que pidieron los agentes
node apps/web/scripts/datos.mjs fijar <clave> "<valor>" [--etiqueta …] [--categoria …] [--tipo …] [--alias "a,b"] [--notas …] [--sensible]
node apps/web/scripts/datos.mjs exportar [--con-sensibles]   # JSON {clave: valor} de lo completo
node apps/web/scripts/datos.mjs sembrar | resumen | borrar <clave>
```

Códigos de salida de `pedir`: `0` listo, `3` pendiente, `4` consultar antes. Un agente puede cargar todo de una vez con `exportar` y usar `pedir` solo para lo que no esté.

## Script de postulaciones (`apps/web/scripts/postulaciones.mjs`)

```
node apps/web/scripts/postulaciones.mjs existe --empresa "Acme" [--cargo "…"]    # exit 0 = ya existe, 1 = no
node apps/web/scripts/postulaciones.mjs registrar --cargo "Senior Full Stack" --empresa "Acme" \
   --via externa --plataforma "Lever" --url "https://…" --modalidad remoto --cv en \
   --agente "opencode 15" --confirmacion "Application submitted!" \
   --descripcion descripcion.txt --requisitos requisitos.txt --notas "salario pedido: 1800"
node apps/web/scripts/postulaciones.mjs listar [--hoy] [--estado x] [--via x] [--q texto]
node apps/web/scripts/postulaciones.mjs ver <id> | actualizar <id> --estado entrevista | borrar <id>
node apps/web/scripts/postulaciones.mjs resumen | sembrar
```

- `--fecha` acepta `AAAA-MM-DD` o `AAAA-MM-DDTHH:MM` **en hora de Argentina**; sin él se usa el momento actual.
- `registrar` rechaza (exit 2) una postulación a la **misma empresa y cargo** ya registrada; con `--forzar` la registra igual.
- `--descripcion`, `--requisitos` y `--notas` aceptan texto o la ruta de un archivo.
- Estados: `enviada`, `en_revision`, `entrevista`, `oferta`, `rechazada`, `sin_respuesta`, `retirada`. Vías: `easy_apply`, `externa`, `otra`.
- `sembrar` carga las 57 postulaciones del 2026-11-29 que se enviaron antes de que existiera la tabla (de `docs/BUSQUEDA-LABORAL-LINKEDIN.md`, de los reportes y de los mails de confirmación). Su hora exacta, descripción y requisitos **no se guardaron**: quedan en 12:00 y vacíos, con una nota que lo aclara; en `/postulaciones` aparecen contadas como “sin descripción ni requisitos” para completarlas.

## Dónde vive cada cosa

| Qué | Dónde |
| --- | --- |
| Tablas `datos_personales` y `postulaciones` | `apps/api/supabase/005_datos_postulaciones.sql` (correr UNA vez en el SQL Editor de Supabase, después de `003_cvs.sql` porque `postulaciones.cv_id` apunta a `cvs`) |
| Servicios (validación + acceso a datos) | `apps/api/src/services/datos.service.js`, `postulaciones.service.js` |
| Catálogo de campos iniciales (local, en `.gitignore`) | `apps/api/src/data/datosIniciales.js` |
| Postulaciones iniciales del 2026-11-29 (local, en `.gitignore`) | `apps/api/src/data/postulacionesIniciales.js` |
| API del ABM (requiere sesión) | `apps/api/src/{routes/fda.routes.js,controllers/datos.controller.js}` → `/api/fda/datos`, `/api/fda/postulaciones` |
| Pantallas | `apps/web/src/components/Fda/{Datos,Postulaciones,PantallaGestion}.jsx` + `Gestion.module.css`; rutas en `apps/web/src/app/(fda)/{datos,postulaciones}/page.jsx` |
| Scripts para agentes | `apps/web/scripts/datos.mjs`, `postulaciones.mjs` |

Endpoints (todos con la cookie de sesión de `/fda`): `GET/POST /api/fda/datos`, `GET /api/fda/datos/resumen`, `POST /api/fda/datos/sembrar`, `GET/PATCH/DELETE /api/fda/datos/:id`; `GET/POST /api/fda/postulaciones`, `GET/PATCH/DELETE /api/fda/postulaciones/:id` (`POST ?forzar=1` registra aunque esté repetida).

## Puesta en marcha (una sola vez)

1. Crear las tablas: pegar `apps/api/supabase/005_datos_postulaciones.sql` en el SQL Editor de Supabase y ejecutarlo.
2. Cargar los campos iniciales: `node apps/web/scripts/datos.mjs sembrar` (necesita el archivo local `datosIniciales.js`).
3. Cargar las postulaciones de hoy: `node apps/web/scripts/postulaciones.mjs sembrar` (necesita el archivo local `postulacionesIniciales.js`).
4. Entrar a `/datos`, completar los pendientes sensibles (fecha de nacimiento, DNI, CUIL, domicilio…) y revisar los textos.

Hasta el paso 1 las pantallas muestran “Falta crear la tabla … correr 005_datos_postulaciones.sql” (mismo aviso que usa `/fda` con la tabla de CVs).

## Limitación de opencode: shell arreglado; el bloque JSON queda como respaldo

**Estado (2026-11-29): arreglado.** Se cambió `"shell"` en `~/.config/opencode/opencode.jsonc` a Windows PowerShell y un agente ya ejecuta `datos.mjs` sin problema; se deja el bloque JSON como respaldo. Antes los agentes de opencode NO podían ejecutar comandos en esta PC: su herramienta de shell falla con `failed to spawn …\WindowsApps\pwsh.exe: Acceso denegado` (probado 2026-11-29; el `shell: "pwsh"` de `~/.config/opencode/opencode.jsonc` apunta al alias de la Microsoft Store, y ni un `opencode.json` local ni `OPENCODE_CONFIG_CONTENT` lo reemplazan). Mientras eso siga, los agentes no pueden correr `datos.mjs` ni `postulaciones.mjs`.

Por eso los prompts llevan un bloque que les pide dejar **al final de su reporte** un bloque ` ```json ` con `postulaciones` (las confirmadas) y `datos_pendientes` (las preguntas que no pudieron responder). Se importa con:

```
node apps/web/scripts/postulaciones.mjs importar <reporte-opencode-N.md> [--agente "opencode N"]
```

Crea las postulaciones nuevas (salteando las repetidas por empresa y cargo) y crea cada pregunta de `datos_pendientes` como campo pendiente en `/datos`. El bloque está en `apps/web/scripts/bloque-prompt-agentes.md` (se agregó a los prompts de los agentes 13 a 22 y de agy 3 a 6; los agentes que ya estaban corriendo cuando se agregó siguen con el prompt viejo).

Para que los agentes usen los scripts directamente, alcanza con arreglar el shell de opencode (por ejemplo, `"shell"` apuntando a `C:\Windows\System32\WindowsPowerShell1.0\powershell.exe` o a Git Bash en `opencode.jsonc`) y probar con `opencode run "ejecutá node apps/web/scripts/datos.mjs resumen"`.

## Bloque para pegar en el prompt de un agente (cuando el shell funcione)

```
## Datos y postulaciones compartidos (obligatorio, reemplaza las respuestas fijas del prompt)
Todos los datos de Felipe viven en el ABM y se consultan con scripts locales (desde la raíz del repo, C:\Users\Asus\Desktop\Trabajo\PORTAFOLIO):
- Antes de abrir una oferta:   node apps/web/scripts/postulaciones.mjs existe --empresa "<empresa>"   (si dice YA POSTULADA, saltearla)
- Por cada pregunta del formulario:   node apps/web/scripts/datos.mjs pedir "<pregunta textual>"
    · exit 0 → usá el valor impreso (leé también la nota que sale por stderr).
    · exit 4 → es un dato sensible: NO lo uses sin consultar a Felipe; anotalo en tu reporte.
    · exit 3 → PENDIENTE: el campo quedó creado para que Felipe lo complete; NO inventes nada, cerrá el formulario sin enviar y anotalo como "falta dato: <clave>".
- Años de una tecnología:   node apps/web/scripts/datos.mjs anios "<tecnología>"
- Al ver la pantalla de confirmación: node apps/web/scripts/postulaciones.mjs registrar --cargo "…" --empresa "…" --via externa|easy_apply --plataforma "…" --url "…" --modalidad remoto|hibrido|presencial --cv es|en --agente "<tu nombre>" --confirmacion "<texto visto>" --descripcion <texto o archivo> --requisitos <texto o archivo>
Registrá SOLO lo que viste confirmado. No hay captchas, cuentas ni contraseñas: eso sigue siendo de Felipe.
```

## Limitaciones conocidas

- Los videos, audios y llamadas telefónicas (pitch, evaluaciones grabadas) los graba Felipe; los agentes no los hacen.
- Las postulaciones previas a esta tabla no tienen hora ni descripción reales.
- La coincidencia de `pedir` es por texto: una pregunta rara puede crear un campo nuevo en vez de reutilizar uno existente. En ese caso conviene agregar el alias en `/datos` (campo “otros nombres”) para que la próxima vez lo encuentre.
