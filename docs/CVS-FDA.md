# CVs y ABM `/fda`

Guía para armar, guardar y publicar CVs. **Si sos la IA y Felipe te pide "armame un CV para X", seguí la sección "Receta para la IA".**

## Qué es

- `/fda` (https://aimarfelipe.vercel.app/fda): ABM privado (con contraseña) de CVs. Lista de CVs con fecha, puesto, empresa, estado y el contexto de la oferta; editor de HTML con vista previa A4; descargar PDF/HTML, copiar, hacer oficial, compartir (WhatsApp, correo, enlace, archivo) y borrar.
- Cada CV es **un documento HTML completo** (HTML + CSS, sin scripts) guardado en Supabase, tabla `cvs`. El PDF se genera del mismo HTML con Chromium.
- **CV oficial** = el que usa el portafolio. El botón "Descargar CV" del footer apunta a `/CV-Felipe-Diaz-Aimar.pdf`, que ahora entrega el PDF del oficial (`/cv/oficial/pdf`). Hay **uno por idioma**: español (`/cv/oficial`, `/CV-Felipe-Diaz-Aimar.pdf`) e inglés (`/cv/oficial-en`, `/CV-Felipe-Diaz-Aimar-EN.pdf`, link "Resume in English" en el footer). El idioma se toma de `<html lang>` o de `--idioma es|en`. Requiere correr una vez `apps/api/supabase/004_cvs_idioma.sql` en Supabase; hasta entonces todo cuenta como español y hay un solo oficial.
- El dominio vigente del portafolio es **https://aimarfelipe.vercel.app** (va en la franja inferior de cada CV).

## Qué hay en la pantalla

- **Qué sigue** (inicio de `/fda`, y botón con el logo o tecla `H`): borradores para terminar, CVs a los que les faltan puesto, empresa o contexto, estado del CV oficial (avisa si hace 3 meses o más que no se edita) y el reparto por estado.
- **Deshacer**: al borrar un CV aparece "Deshacer" por 10 segundos; vuelve con el mismo id y la misma hora de armado (`POST /api/fda/cvs/restaurar`).
- **Atajos** (se ignoran al escribir): `/` buscar, `N` nuevo CV, `C` copiar el abierto, `P` descargar su PDF, `H` volver a "Qué sigue", `Ctrl+S` guardar, `?` ver la lista de atajos.

## Dónde vive cada cosa

| Qué | Dónde |
| --- | --- |
| Tabla y función SQL | `apps/api/supabase/003_cvs.sql` (correr UNA vez en el SQL Editor de Supabase) |
| Servicio (validación + acceso a datos) | `apps/api/src/services/cvs.service.js` |
| Sesión del ABM (cookie firmada, `FDA_PASSWORD`) | `apps/api/src/lib/fdaAuth.js` |
| API del ABM (`/api/fda/*`, requiere sesión) | `apps/api/src/{routes,controllers}/fda.*` |
| Interfaz de `/fda` | `apps/web/src/components/Fda/` + `apps/web/src/app/(fda)/` |
| Rutas públicas del CV | `apps/web/src/app/cv/[id]/route.js` (HTML) y `.../pdf/route.js` (PDF) |
| HTML→PDF (Chromium) | `apps/web/src/lib/cvPdf.js` |
| CV base de respaldo (si no hay oficial en la base) | `apps/web/src/data/cvs/cv-base.html` |
| PDF de respaldo (si falla la generación) | `apps/web/public/cv-assets/respaldo.pdf` |
| Foto y assets de los CVs | `apps/web/public/cv-assets/` (en el HTML: `/cv-assets/foto.jpg`) |
| CLI para la IA | `apps/web/scripts/cv.mjs` |
| Generador de los CV ATS (es/en) y sus herramientas | `apps/web/scripts/cv-ats/` (`gen_ats.py`, `caben.mjs`, `render.py`) |
| CV ATS ya generados | `apps/web/src/data/cvs/cv-ats-es.html`, `cv-ats-en.html` |
| Migraciones SQL | `apps/api/supabase/003_cvs.sql`, `004_cvs_estados.sql`, `004_cvs_idioma.sql` (correr en ese orden) |

Rutas públicas (el id es un uuid imposible de adivinar; así se comparten por WhatsApp/mail):
`/cv/oficial`, `/cv/<id>` (HTML; `?descargar` baja el .html), `/cv/oficial/pdf`, `/cv/<id>/pdf` (`?ver` lo muestra en vez de bajarlo). `/cv` redirige a `/cv/oficial`.

## Variables de entorno

- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`: ya existen (apps/api/.env y Vercel).
- `FDA_PASSWORD`: contraseña de `/fda`. Sin ella el login queda apagado. Local: `apps/api/.env`. Producción: Vercel → Settings → Environment Variables. Si se cambia, las sesiones abiertas se cierran.

## Receta para la IA: armar un CV nuevo

1. **Pedir/recibir el contexto del trabajo**: texto de la oferta, empresa, puesto, link, y qué quiere resaltar Felipe. Guardalo en un archivo temporal (p. ej. `contexto.md`).
2. **Partir del CV oficial** (no desde cero):
   `node apps/web/scripts/cv.mjs ver oficial --html cv-nuevo.html`
3. **Adaptar `cv-nuevo.html`** a la oferta. Reglas:
   - Es una **hoja fija de 595,5 × 842,25 pt** (`.hoja`, `overflow: hidden`): **tiene que entrar en una página**. Si algo no entra, acortá textos o sacá ítems; nunca achiques fuentes por debajo de ~8 pt. El diseño es una réplica medida del CV original hecho en Canva (íconos vectoriales de `/cv-assets/ico/`, logo de `/cv-assets/logo-portfolio.png`).
   - Lo que más se adapta: el **resumen** (columna izquierda), el orden y la redacción de las **viñetas de experiencia**, **habilidades técnicas** (poner primero lo que pide la oferta) y formación extra.
   - **No inventar** experiencia, títulos, tecnologías ni fechas. Sólo reordenar, resaltar y reformular lo que Felipe ya tiene. Ante la duda, preguntar.
   - Estructura: la columna izquierda `.izq` tiene sus bloques posicionados con `top` en pt (foto, `.nombre`, `.resumen`, `.formacion`, `.habilidades`, filas de contacto): si el resumen o una lista crecen, bajá los bloques de abajo. La derecha (`.der`) fluye: `.barra` (título de sección) + `.item` (uno por estudio, experiencia o título) con un `margin-top` calibrado contra el original; duplicar o borrar un `.item` entero agrega o quita uno y empuja lo de abajo.
   - Tipografías: Figtree (texto), Libre Franklin (títulos) y Arimo (dos títulos de Educación), con el espaciado de letras ajustado para que cada línea mida lo mismo que en el original. No cambiarlas sin recalibrar.
   - Sin `<script>`, sin librerías: la respuesta lleva una CSP que los bloquea. Imágenes sólo de `/cv-assets/…` o `https://`. Fuentes: Google Fonts (ya enlazadas).
   - Mantener la URL **https://aimarfelipe.vercel.app** en la franja inferior.
4. **Verificar**: `node apps/web/scripts/cv.mjs pdf <id> --salida prueba.pdf` (o subirlo y mirarlo en `/fda`) y confirmar que es **1 página** y se ve bien (renderizar a imagen y mirar).
5. **Guardar en el ABM** con el contexto (esto es lo que Felipe ve después en `/fda`):
   ```
   node apps/web/scripts/cv.mjs crear --html cv-nuevo.html \
     --titulo "CV para Acme — Dev Full Stack" --puesto "Desarrollador Full Stack" \
     --empresa "Acme S.A." --fecha 2026-11-29 --estado borrador \
     --url "https://…/oferta" --contexto contexto.md \
     --notas "Qué se cambió y por qué (resumen más backend, Node primero en habilidades)"
   ```
   - `--fecha` = hoy (AAAA-MM-DD). `--titulo` descriptivo: "CV para <empresa> — <puesto>".
   - **Siempre** cargar `--puesto`, `--empresa`, `--contexto` y `--notas`: son la memoria de para qué trabajo se hizo.
   - Por defecto queda como **borrador y NO oficial**. Sólo hacerlo oficial (`oficial <id>` o `--oficial`) si Felipe lo pide.
6. Borrar los archivos temporales y avisarle a Felipe el título y que ya está en `/fda`.

### Otros comandos útiles

```
node apps/web/scripts/cv.mjs listar                       # todos, con id corto
node apps/web/scripts/cv.mjs ver <id>                      # datos (sin el HTML)
node apps/web/scripts/cv.mjs actualizar <id> --html x.html --estado rubro --notas "…"
node apps/web/scripts/cv.mjs oficial <id>                  # lo pone en el portafolio
node apps/web/scripts/cv.mjs duplicar <id>
node apps/web/scripts/cv.mjs borrar <id>                   # confirmar con Felipe antes
```
El CLI usa `apps/api/.env` (Supabase). Estados: `borrador`, `particular` (trabajo particular), `rubro`, `descartado`, `otro`.

## CVs para filtros ATS (los dos CV base actuales)

Los CV base para postular son `apps/web/src/data/cvs/cv-ats-es.html` y `cv-ats-en.html` (también cargados en Mis CVs). El diseño anterior, de dos columnas y con foto (`cv-base.html`, réplica del original de Canva), queda como versión visual para mandar a mano.

**Qué cumplen** (reglas de [Toptal](https://www.toptal.com/resume/career-center/ats-friendly-resumes-formatting-examples-and-common-mistakes), [techinterview](https://www.techinterview.org/post/3233474603/ats-friendly-resume-formatting-engineers/?format=md) y los skills `resume-ats-optimizer` y `resume-formatter`, de ParamChoudhary/ResumeSkills, MIT, instalados en `~/.claude/skills`):
- Una sola columna, sin foto, íconos, tablas, cajas de texto ni encabezado o pie con datos.
- Títulos de sección estándar: Resumen profesional, Habilidades técnicas, Experiencia profesional, Proyectos, Educación, Idiomas.
- Contacto en el cuerpo, con ciudad (sin dirección). Sin fecha de nacimiento ni CUIL.
- Texto real y seleccionable en el PDF, en orden de lectura; tipografía Arimo (equivalente libre de Arial), cuerpo de ~10 pt; viñetas estándar; años en vez de meses.
- **Una sola hoja** (la hoja no crece). El editor de Mis CVs avisa en rojo si el texto se sale.
- Los porcentajes de "éxito" que dan los blogs de ATS son de empresas que venden plantillas: no se toman como cifras.

**Receta para adaptar uno a una oferta** (hacerlo con la IA, cambiando solo texto):
1. Leer la oferta y sacar las palabras clave: herramientas y lenguajes (duras), competencias (blandas) y términos del rubro. Anotar con qué palabras exactas las nombra la oferta.
2. Compararlas con el CV: ¿están con esas mismas palabras? ("React.js" y "React" no siempre cuentan igual.) El skill `resume-ats-optimizer` calcula un puntaje de coincidencia (objetivo: 80 % o más).
3. **Solo si es verdad**, usar esas palabras: en el titular, en el resumen (5 a 8 claves), al principio de la línea de habilidades que corresponda y dentro de las viñetas. Las claves críticas deben aparecer 2 a 4 veces en total, sin repetirlas de más.
4. Reordenar las viñetas para que las más relevantes para ese puesto vayan primero, y sacar las que no aportan. Mantener cada viñeta en 1 o 2 líneas, empezando con un verbo.
5. Verificar que sigue entrando en una hoja y guardar con `cv.mjs crear` (o "Copiar" en Mis CVs) con puesto, empresa, contexto de la oferta y notas de lo que se cambió.

**Hechos verdaderos que se pueden usar** (no inventar nada más; si falta un dato, preguntarle a Felipe):
- **Más de 3 años** desarrollando (freelance desde 2024); MBRF desde 2026; 4 plantas con tableros contra SAP HANA; más de 90 alumnos en el ingreso 2025. (No volver a escribir "2 años".)
- Stack real: React, Next.js, Node.js, Express, TypeScript, Python, Go, PostgreSQL, SQL Server, Supabase, Docker, Kubernetes, SAP.
- Cargos y fechas: Desarrollador Full Stack en MBRF (2026 – actualidad); Desarrollador Full Stack freelance (2024 – actualidad); Técnico informático en Darío Martínez Computación (2025 – 2026); Profesor de ingreso de Programación (2024 – 2025) y Ayudante de laboratorio (2024) en la UTN.
- Estudios: Ingeniería en Sistemas de Información (UTN, en curso); Cambridge English B2 (Grade C); Python nivel Federal (Aprendé Programando).

**Qué no hacer:** inventar cifras, cargos o tecnologías; meter palabras en blanco o invisibles para engañar al filtro (los ATS y los reclutadores lo descartan); repetir una palabra clave una y otra vez.

## Regenerar los CV ATS (español e inglés)

Los dos CV ATS **no se editan a mano**: salen de un generador que está en el repo.

```
python apps/web/scripts/cv-ats/gen_ats.py                                  # reescribe cv-ats-es.html y cv-ats-en.html
node   apps/web/scripts/cv-ats/caben.mjs cv-ats-es.html cv-ats-en.html     # margen inferior en pt; negativo = NO CABE
python apps/web/scripts/cv-ats/render.py apps/web/src/data/cvs/cv-ats-es.html prueba.pdf   # PDF + PNG para mirarlo (pip install pymupdf)
node apps/web/scripts/cv.mjs actualizar <id> --html apps/web/src/data/cvs/cv-ats-es.html  # subir a la base
```

- Los textos están en los diccionarios `ES` y `EN` de `gen_ats.py` (`resumen`, `skills`, `exp`, `proy`, `edu`, `idiomas`). Cambiar siempre **los dos idiomas** y mantenerlos equivalentes.
- **Es una sola hoja.** Si `caben.mjs` da `NO CABE`, acortar (no achicar la letra). Conviene que cada proyecto ocupe **una línea**, salvo los más importantes (Traza SF y trazabilidad de elaborados, dos). Mirar el PDF: las líneas con una sola palabra suelta se acortan.
- La estructura es la de un ATS: títulos estándar (Resumen profesional, Habilidades técnicas, Experiencia profesional, Proyectos, Educación, Idiomas y disponibilidad), una columna, sin foto ni íconos ni tablas.
- IDs actuales en la base: el español es `8ac01db6-a8c6-482a-923e-db766d801557` y el inglés `48ffa2fc-8af0-47bc-86ad-0bf814d6f5a9` (`cv.mjs listar` los muestra). Están como **borrador**: hacerlos oficiales lo decide Felipe (uno por idioma, desde `/fda` → "Hacer oficial del portafolio").

### Cómo se escriben los proyectos en el CV

- **Vender lo que hace y para qué sirve**, no solo la tecnología: "reemplaza la carga manual de facturas con OCR…", no "automatización". Evitar frases como "migración de un sistema legacy": decir qué hace el sistema nuevo.
- Los proyectos del trabajo llevan la marca **(MBRF)** y se describen en general: **sin cifras internas, servidores, IPs ni nombres de personas**. Las cifras que sí se pueden usar son las que ya están públicas en el portafolio.
- Cifras: solo las verificables en el repo (por ejemplo "más de 60 pantallas" en Traza SF, "73 herramientas" del servidor MCP de FlexSim). No inventar resultados.
- Orden actual de Proyectos: portafolio, Traza SF, trazabilidad de elaborados, gastos de exportación, planificación de formulación, SprayChilling, control de calidad de etiquetas, control de salidas eventuales, Darío Martínez, asistente con IA, Movii, Campus UTN. Los proyectos de clientes freelance (Neifert, JustPhones, Algo Bonito, Calida Escencia) van **en la experiencia freelance**, sin enlaces.
- Ya quedaron afuera del CV (siguen en el portafolio): OpenAge-LAN, simulación de la planta de hamburguesas, servidor MCP de FlexSim, MiniResolverHUD, ARES.
- Qué **no** es de Felipe y no se pone: el panel de datos Natura, el editor de etiquetas y los bots de Neifert (de compañeros).

## Interfaz de `/fda` (para quien la modifique)

Todo está en `apps/web/src/components/Fda/` y un solo CSS Module (`Fda.module.css`) con paleta propia (variables `--mesa`, `--panel`, `--acento`…, oscuro por defecto y claro con `prefers-color-scheme` o `data-theme`).

| Archivo | Qué es |
| --- | --- |
| `Fda.jsx` | Contenedor: sesión, lista, CV abierto, atajos, deshacer, barra superior. |
| `Login.jsx` | Entrada: tres hojas de CV en abanico que se enderezan al escribir; en celular asoman por arriba de la tarjeta. |
| `PanelLista.jsx`, `Buscador.jsx`, `FiltroEstado.jsx`, `FiltroFechas.jsx` | Lista lateral, búsqueda, estados y rango de fechas. |
| `EditorCv.jsx`, `HojaEditable.jsx` | Editor: la hoja A4 en un iframe, escalada al ancho; se edita el texto directamente (sin ver el código). Acciones: Guardar, Descargar, Compartir, Más. |
| `Seguimiento.jsx` | "Qué sigue" (pantalla de inicio). |
| `Selector.jsx`, `Desplegable.jsx`, `Calendario.jsx`, `CampoFecha.jsx`, `Atajos.jsx`, `Iconos.jsx` | Componentes propios (sin librerías de UI). Los íconos son trazos SVG en `Iconos.jsx` (agregar uno = una línea). |
| `api.js` | Llamadas a `/api/fda/*`. |

**Responsive (celular, hasta 900 px):** la lista y el editor se alternan (`verEditor`); las acciones del editor pasan a **una barra fija abajo** (Guardar, Descargar, Compartir, Más) y sus menús se abren hacia arriba; la barra superior esconde los atajos de teclado; "Qué sigue" es de una columna. Las reglas de celular están **al final** de `Fda.module.css` a propósito: las reglas base de esa hoja vienen después de los `@media` anteriores y los pisan, así que cualquier ajuste de celular nuevo va al final. Verificar a 390 px y a 331 px de ancho (que `scrollWidth` sea igual a `clientWidth`, sin desborde).

Login: si cambia el diseño, probar con sesión cerrada (borrar la cookie) en celular y escritorio.

## Puesta en marcha (una sola vez)

1. Supabase → SQL Editor → pegar y correr `apps/api/supabase/003_cvs.sql` y, después, `apps/api/supabase/004_cvs_estados.sql` (deja los estados vigentes).
2. Correr también `apps/api/supabase/004_cvs_idioma.sql` (agrega la columna `idioma` y permite **un CV oficial por idioma**). Hasta correrlo, todo cuenta como español y hay un solo oficial; crear o marcar un CV en inglés da el error "Falta la columna idioma".
3. Definir `FDA_PASSWORD` en Vercel (y redeployar). **Local**: `apps/api/.env` (ese archivo no se sube a git; el valor se lo pregunta la IA a Felipe, no va en ningún documento del repo).
4. Entrar a `/fda` y, con la lista vacía, "Cargar el CV base como oficial" (o `cv.mjs crear --html apps/web/src/data/cvs/cv-base.html --titulo "CV general (base)" --oficial`).

Mientras no haya oficial en la base, `/cv/oficial` y el botón del portafolio sirven `cv-base.html`; si falla la generación del PDF, el botón entrega `respaldo.pdf`.

## Notas técnicas

- PDF en Vercel: `@sparticuz/chromium` + `puppeteer-core` (`serverExternalPackages` en `next.config.js`); local usa el Chrome instalado (o `CHROME_PATH`). Tarda unos segundos; el PDF del oficial se cachea 2 min en el CDN.
- La app `/fda` tiene su propio layout (`app/(fda)`), sin la portada ni las escenas 3D del sitio (`app/(sitio)`).
- Los CVs contienen datos personales: las URLs `/cv/<uuid>` son públicas por diseño (para compartirlas) pero no listables; `/fda` y `/api/fda/*` exigen sesión. Todas las respuestas del CV llevan `X-Robots-Tag: noindex`.
- `/cv/oficial-en` sin un oficial en inglés sirve el CV base (español): marcar el inglés como oficial desde `/fda` después de correr la migración.
- Si se cambia el diseño base (`cv-base.html`), el oficial en la base **no** se actualiza solo: hay que actualizarlo con `cv.mjs actualizar`.
