# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Monorepo con npm workspaces. `apps/web`: Next.js 15 (App Router y `pages/api`), React 19, CSS Modules, three.js / react-three-fiber, GSAP, Lenis, matter-js. `apps/api`: Express montado dentro de Next (`pages/api/[...path].js`) con Supabase. Despliegue en Vercel (Root Directory `apps/web`), dominio https://aimarfelipe.vercel.app.

## Users

Dos superficies con visitantes distintos:

- **Portafolio público** (`/`, `/proyectos`): reclutadores y empresas que evalúan contratar a Felipe, y colegas de la comunidad dev que miran cómo trabaja. Llegan con poco tiempo y quieren decidir si "este tipo sabe".
- **ABM privado `/fda`**: Felipe mismo, con una IA que arma y guarda CVs por consola (`apps/web/scripts/cv.mjs`) mientras él los edita, descarga, comparte y marca como oficial. Un solo usuario, sesión por contraseña.

## Product Purpose

Felipe Diaz Aimar (San Francisco, Córdoba, Argentina; estudiante de Ingeniería en Sistemas en la UTN, desarrollador de software) usa el portafolio para demostrar con hechos cómo trabaja: que sabe desarrollar, diseñar, proyectar, implementar, dar soporte, desenvolver problemas y hacer ingeniería inversa. El éxito es que quien lo visita concluya, sección por sección, que sabe de backend, de frontend, de bases de datos, de SAP y de lo que haga falta.

El ABM `/fda` existe para tener un CV por cada trabajo al que aplica, con la fecha, la hora, el puesto, la empresa y el contexto de la oferta guardados junto al CV, y poder mantener uno oficial que el portafolio entrega en "Descargar CV".

## Positioning

Cada sección del portafolio es en sí misma una demostración de oficio, no una descripción de él: el sitio es la prueba. Se muestra la forma de trabajar y los gustos, la pasión y la disciplina de Felipe a través de lo construido. Los proyectos reales de industria (dashboards y sistemas de planta) acompañan con su problemática y su stack.

## Operating Context

- El portafolio se difunde junto con el CV en PDF; el botón "Descargar CV" del footer apunta a `/CV-Felipe-Diaz-Aimar.pdf`, que entrega el CV oficial del ABM.
- La IA conversa con Felipe sobre cada oferta, arma el CV adaptado y lo guarda en `/fda` con el contexto del trabajo. La guía operativa está en `docs/CVS-FDA.md`.
- Los CVs se comparten por WhatsApp, correo o enlace público (`/cv/<uuid>/pdf`).
- El idioma de la interfaz y los textos es español rioplatense.

## Capabilities and Constraints

- Cada CV es un documento HTML de una sola hoja A4, sin scripts, que se imprime a PDF con Chromium.
- `/fda` exige `FDA_PASSWORD` (cookie firmada, un solo usuario). Las URLs `/cv/<uuid>` son públicas pero no listables y llevan `noindex`.
- Datos en Supabase (tabla `cvs`, RLS sin políticas: solo la API con service_role).
- El CV oficial cae a `cv-base.html` y a `respaldo.pdf` si la base o el PDF fallan.
- El CV no debe inventar experiencia, títulos, tecnologías ni fechas de Felipe.
- Sin decidir: abrir el ABM a otras personas (por ahora es solo de Felipe).

## Brand Commitments

Nombre: Felipe Diaz Aimar. Dominio vigente: aimarfelipe.vercel.app (va en la franja inferior de cada CV). El CV usa azul #2978ab y celeste #dfeffa como identidad impresa.

## Evidence on Hand

- Proyectos reales en `apps/web/src/data/proyectos.json` (por ejemplo MBRF y Neifert), con capturas generadas por scripts.
- Experiencia laboral, títulos y habilidades en el CV base (`apps/web/src/data/cvs/cv-base.html`).
- No hay testimonios, métricas de clientes ni casos de prensa: no inventarlos.

## Product Principles

- Demostrar antes que contar: cada sección prueba una capacidad real de Felipe.
- Amplitud creíble: backend, frontend, datos, SAP, soporte e ingeniería inversa tienen que sentirse presentes y verdaderos.
- Cada CV es verdadero: solo se reordena y reformula lo que Felipe ya hizo.
- El ABM es una herramienta de trabajo: rápido, claro y sin ceremonia.
- La IA y Felipe comparten el mismo lugar de trabajo: lo que la IA guarda, Felipe lo ve y lo edita en `/fda`.

## Accessibility & Inclusion

El sitio respeta `prefers-reduced-motion` y tiene un modo rendimiento para equipos modestos; el portafolio tiene versión celular completa. El ABM debe ser operable con teclado.
