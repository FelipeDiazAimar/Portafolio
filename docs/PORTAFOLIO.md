# Portafolio: mapa del proyecto y cómo hacer los cambios comunes

Guía para la próxima IA (o persona). Léela primero: dice **dónde está cada cosa** y **cómo se hacen** las tareas que más se repiten. Para el ABM de CVs (`/fda`) ver [`CVS-FDA.md`](CVS-FDA.md); para correr en local, [`DEV-LOCAL.md`](DEV-LOCAL.md); para la sección Experiencia (pasillo 3D), [`EXPERIENCIA-PASILLO.md`](EXPERIENCIA-PASILLO.md).

## Qué es

Portafolio de Felipe Diaz Aimar (desarrollador Full Stack, Argentina) en https://aimarfelipe.vercel.app. Monorepo con npm workspaces:

| Carpeta | Qué es |
| --- | --- |
| `apps/web` | El sitio (Next.js 15 App Router, React 19, CSS Modules, three.js, GSAP, Lenis). **Casi todo pasa acá.** |
| `apps/api` | Express montado dentro de Next (`apps/web/pages/api/[...path].js`), con Supabase. Contacto, reseñas, ABM de CVs. |
| `apps/playground` | Demos sueltas (Vite). |
| `packages/ui`, `packages/config` | Componentes y configuración compartidos. |
| `PRODUCT.md`, `DESIGN.md` | Contexto de producto y de diseño (los lee la skill `impeccable`). |

Despliegue: push a `main` → Vercel (Root Directory `apps/web`). Ver `README.md`.

## Mapa de `apps/web`

| Qué | Dónde |
| --- | --- |
| Rutas del sitio (portada + secciones) | `src/app/(sitio)/` (`page.jsx` arma la página; `proyectos/` la vista de proyectos) |
| ABM de CVs | `src/app/(fda)/` + `src/components/Fda/` |
| Rutas públicas del CV (`/cv/...`) | `src/app/cv/[id]/` (HTML y `pdf/`) |
| Componentes por sección | `src/components/<Seccion>/` (Bienvenida, HeroInmersivo, SobreMi, Experiencia, Habilidades, Proyectos, Titulos, Contacto, PiePagina…) |
| **Datos** (casi todo el contenido) | `src/data/` (ver tabla siguiente) |
| Lógica y utilidades (con tests `*.test.js`) | `src/lib/` |
| Scripts de mantenimiento | `scripts/` |
| Imágenes y modelos | `public/` (`proyectos/<slug>/`, `titulos/`, `hitos/`, `cv-assets/`, `modelos/`, `draco/`…) |
| Redirecciones y rewrites (`/cv`, `/CV-Felipe-Diaz-Aimar.pdf`) | `next.config.js` |

### Datos editables (`src/data/`)

| Archivo | Contenido |
| --- | --- |
| `proyectos.json` | **Los proyectos** (ver receta abajo). |
| `tecnologias.js` | Catálogo de tecnologías (`id`, color, ícono). Los proyectos las referencian por `id`. |
| `categoriasTecnologias.js` | En qué categoría va cada tecnología (xilófono de Habilidades). Cada tecnología va en **una sola** categoría. |
| `experiencia.js` | Trabajos del pasillo de Experiencia (`TRABAJOS`). |
| `hitos.json`, `puntosHitos.json`, `lineaPuntos.json` | Reel de "Sobre mí" y la línea guía (editor en `?editarLinea`). |
| `titulos.js` | Títulos y certificaciones. |
| `contacto.js` | Datos de contacto copiables (footer). |
| `cvs/` | HTML de los CV base (`cv-base.html`, `cv-ats-es.html`, `cv-ats-en.html`). |

Otros documentos: `HABILIDADES.md` (xilófono), `FRASE-PIE.md`, `PROMPT-SOBRE-MI.md`.

## Receta: agregar un proyecto al portafolio

Ejemplo real: `control-calidad-etiquetas`. Hay que tocar **estos archivos** (todos bajo `apps/web`):

1. **`src/data/proyectos.json`**: agregar el objeto al final. Campos: `slug` (kebab-case, único), `orden` (siguiente número, sin huecos), `titulo`, `cliente`, `tipo` (`laboral` | `cliente` | `personal` | `academico`), `periodo`, `estado` (`produccion` | `demo`), `destacado`, `privado` (true si es del trabajo: no lleva enlaces), `color`, `problema` (**60 a 220 caracteres**), `resumen`, `contexto`, `features` (**3 a 8**), `metricas`, `stack` (ids de `tecnologias.js`), `enlaces` (`sitio`, `repo`, `repoFrontend`, `repoBackend`), `imagenes` (`portada` y `logo` con la ruta `/proyectos/<slug>/portada.webp` y `logo.webp`; `movil` y `completa` en `null`) y `caso` (vacío).
2. **`src/data/tecnologias.js`**: si el stack usa una tecnología que no está, agregarla (`icono` es un componente de `react-icons/si`; si no existe usar `null` y una `sigla`). Además:
   - importar el ícono en `src/components/Proyectos/iconosTecnologias.jsx` (dos veces: en el `import` y en el mapa; copiar cómo está `SiKubernetes`);
   - ponerla en una categoría de `src/data/categoriasTecnologias.js`.
3. **`src/lib/resaltadoProblema.js`** (`FRASES_CLAVE`): 2 o más frases que aparezcan **tal cual** dentro de `problema` (se resaltan en la vista del proyecto).
4. **`scripts/generar-logos.mjs`** (`MAPA`): `slug: { sigla, brand }`. Después correr, desde `apps/web`:
   ```
   node scripts/generar-logos.mjs      # regenera TODOS los logos; descartar los que cambien sin querer: git checkout public/proyectos/<slug>/logo.webp
   node scripts/generar-portadas.mjs   # solo crea las portadas que faltan
   ```
   Son plantillas sintéticas (sin logos de terceros). Con sitio publicado se puede usar `scripts/capturar-proyectos.mjs` para una captura real.
5. **`src/lib/proyectos.test.js`**: actualizar los conteos (total de proyectos, lista de `orden`, `laborales`, `clientes`).
6. Verificar: `node --test src/lib/*.test.js` (tiene que dar todo verde) y mirar `http://localhost:3000/proyectos`.

**Reglas de contenido**
- **No inventar**: ni cifras, ni clientes, ni tecnologías. Si no hay un dato verificable, no se pone. Las cifras de resultados de clientes no existen: no escribirlas.
- Los proyectos del trabajo (MBRF) van con `privado: true`, descritos **en general**: sin nombres de servidores, IPs, personas ni cifras internas.
- Autoría: contar solo lo que es de Felipe. Revisar el historial de git (`git shortlog -sn`) antes de atribuirse un repo; los commits hechos en la PC del trabajo pueden figurar con otro perfil de git (Felipe lo confirmó). Lo hecho en equipo se escribe "participé" o con el rol real (por ejemplo, "Líder técnico" en Movii).
- El tono es español rioplatense, claro, sin relleno.

## Receta: cambiar otros textos

- **Contacto / footer**: `src/data/contacto.js` y `src/components/Contacto/`.
- **Trabajos del pasillo**: `src/data/experiencia.js` (+ `docs/EXPERIENCIA-PASILLO.md`).
- **Títulos**: `src/data/titulos.js` y `public/titulos/`.
- **Habilidades**: `src/data/tecnologias.js` + `categoriasTecnologias.js` (+ `docs/HABILIDADES.md`).
- **Botón "Descargar CV"** y su versión en inglés: `src/components/Contacto/DatosContacto.jsx`; los PDF salen del CV oficial de cada idioma (ver `CVS-FDA.md`).

## Verificar cambios

```
npm run dev:web                      # http://localhost:3000  (desde la raíz; dejarlo corriendo)
cd apps/web && node --test src/lib/*.test.js    # tests (118 al escribir esto)
cd apps/web && npx next build        # build de producción
```

Trampas conocidas:
- **No correr `next build` con el servidor de desarrollo abierto**: mezcla la carpeta `.next` y el sitio responde 500. Si pasa: parar el servidor, borrar `apps/web/.next` y volver a levantarlo.
- El indicador "N" de Next (abajo a la izquierda) solo existe en desarrollo.
- Para capturas con Chrome headless hay ayudantes en `scripts/` (`cdp-ayuda.mjs`, `captura-*.mjs`); `puppeteer-core` está instalado y usa el Chrome del sistema.
- Respetar `prefers-reduced-motion` en toda animación nueva.

## Diseño

Cualquier trabajo visual pasa por la skill **impeccable** (Felipe lo pide siempre). El contexto está en `PRODUCT.md` y `DESIGN.md`. El ABM `/fda` tiene su propia paleta oscura (variables en `src/components/Fda/Fda.module.css`) y es independiente del sitio.
