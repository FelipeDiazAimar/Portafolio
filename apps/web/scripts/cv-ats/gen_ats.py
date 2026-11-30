"""Genera los CV para filtros ATS (español e inglés) a partir de los textos de abajo.

Uso (desde la raíz del repo):  python apps/web/scripts/cv-ats/gen_ats.py
  1. Editar los textos de ES y EN (resumen, skills, exp, proy, edu, idiomas) o el CSS.
  2. Correrlo: reescribe apps/web/src/data/cvs/cv-ats-es.html y cv-ats-en.html.
  3. Medir que entran en UNA hoja:  node apps/web/scripts/cv-ats/caben.mjs cv-ats-es.html cv-ats-en.html
  4. Subir a la base:  node apps/web/scripts/cv.mjs actualizar <id> --html apps/web/src/data/cvs/cv-ats-es.html
Ver docs/CVS-FDA.md ("CVs para filtros ATS").
"""
import html as H
import pathlib
OUT = str(pathlib.Path(__file__).resolve().parents[2] / 'src' / 'data' / 'cvs') + '/'

CSS = """
  @page { size: 595.5pt 842.25pt; margin: 0; }
  :root { --tinta: #111111; --acento: #14365d; --base: 9.3pt; --linea: 11.4pt; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: #e9edf1; }
  body {
    font-family: 'Arimo', Arial, Helvetica, sans-serif; font-size: var(--base); line-height: var(--linea);
    color: var(--tinta); -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  .hoja { position: relative; width: 595.5pt; height: 842.25pt; margin: 0 auto; padding: 22pt 34pt 18pt; background: #fff; overflow: hidden; }
  @media screen { .hoja { box-shadow: 0 6px 30px rgba(0, 0, 0, 0.18); } }
  @media print { html, body { background: none; } }
  a { color: inherit; text-decoration: none; }

  /* encabezado: nombre, titular y contacto en el cuerpo (no en header/footer) */
  h1 { font-size: 20pt; line-height: 23pt; font-weight: 700; color: var(--acento); letter-spacing: 0.01em; text-transform: uppercase; }
  .titular { font-size: 10.8pt; line-height: 14pt; font-weight: 700; }
  .contacto { margin-top: 1.5pt; font-size: 9.2pt; line-height: 12.4pt; }

  /* secciones con títulos estándar */
  h2 { margin: 4.5pt 0 2.2pt; padding-bottom: 1.2pt; border-bottom: 0.75pt solid var(--acento); font-size: 10.4pt; line-height: 12.5pt; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--acento); }
  p + p { margin-top: 0.6pt; }
  b { font-weight: 700; }

  .puesto { display: flex; justify-content: space-between; align-items: baseline; gap: 10pt; margin-top: 4pt; }
  .puesto h3 { font-size: var(--base); line-height: var(--linea); font-weight: 700; }
  .fechas { flex: none; font-weight: 700; white-space: nowrap; }
  ul { margin: 0.8pt 0 0 12pt; list-style: disc; }
  li { margin-top: 0.6pt; padding-left: 1pt; }
"""

def pagina(c):
    skills = ''.join(f'<p><b>{H.escape(k)}:</b> {H.escape(v)}</p>' for k, v in c['skills'])
    exp = ''
    for cargo, lugar, fechas, bullets in c['exp']:
        lis = ''.join(f'<li>{H.escape(b)}</li>' for b in bullets)
        exp += f'<div class="puesto"><h3>{H.escape(cargo)} — {H.escape(lugar)}</h3><span class="fechas">{H.escape(fechas)}</span></div><ul>{lis}</ul>'
    proy = ''.join(f'<li><b>{H.escape(n)}</b> — {H.escape(d)}</li>' for n, d in c['proy'])
    edu = ''.join(f'<p>{H.escape(t)}</p>' for t in c['edu'])
    idi = ''.join(f'<p>{H.escape(t)}</p>' for t in c['idiomas'])
    refs = ''.join(f'<p>{H.escape(t)}</p>' for t in c.get('refs', []))
    ref_html = f"\n  <h2>{c['h']['ref']}</h2>\n  {refs}\n" if refs else ''
    return f"""<!doctype html>
<html lang="{c['lang']}">
<head>
<meta charset="utf-8">
<title>{H.escape(c['title'])}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<!--
  CV ATS de Felipe Diaz Aimar ({c['idioma']}). Una columna, sin fotos, tablas, íconos ni cajas de texto: el PDF sale con texto
  seleccionable en orden de lectura (encabezado, resumen, habilidades, experiencia, proyectos, educación, idiomas).
  Cómo se adapta a cada oferta (ver docs/CVS-FDA.md, sección "CVs para filtros ATS"):
  - Cambiá SOLO el texto: titular, resumen, orden y redacción de las viñetas, y el orden de las habilidades, usando las
    palabras exactas de la oferta (siempre que sean ciertas). No inventes experiencia, cargos, fechas ni cifras.
  - Mantené los títulos de sección estándar (Resumen, Habilidades, Experiencia, Proyectos, Educación, Idiomas).
  - Tiene que entrar en UNA hoja (la hoja no crece): si no entra, acortá viñetas o sacá las menos relevantes.
  - Tipografía Arimo (equivalente libre de Arial); cuerpo de ~10 pt. No usar color para información importante.
-->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Arimo:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<style>{CSS}</style>
</head>
<body>
<div class="hoja">

  <h1>Felipe Diaz Aimar</h1>
  <p class="titular">{H.escape(c['titular'])}</p>
  <p class="contacto">{H.escape(c['contacto'])}</p>

  <h2>{c['h']['resumen']}</h2>
  <p>{H.escape(c['resumen'])}</p>

  <h2>{c['h']['skills']}</h2>
  {skills}

  <h2>{c['h']['exp']}</h2>
  {exp}

  <h2>{c['h']['proy']}</h2>
  <ul>{proy}</ul>

  <h2>{c['h']['edu']}</h2>
  {edu}

  <h2>{c['h']['idi']}</h2>
  {idi}
{ref_html}
</div>
</body>
</html>
"""

CONTACTO = 'San Francisco, Córdoba, Argentina | +54 9 3564 690844 | felipediazaimar@gmail.com | linkedin.com/in/felipe-aimar | github.com/FelipeDiazAimar | aimarfelipe.vercel.app'

ES = {
    'lang': 'es', 'idioma': 'español', 'title': 'Felipe Diaz Aimar — Desarrollador Full Stack — CV',
    'titular': 'Desarrollador Full Stack | Estudiante de Ingeniería en Sistemas de Información (UTN)',
    'contacto': CONTACTO,
    'h': {'resumen': 'Resumen profesional', 'skills': 'Habilidades técnicas', 'exp': 'Experiencia profesional', 'proy': 'Proyectos', 'edu': 'Educación', 'idi': 'Idiomas y disponibilidad', 'ref': 'Referencias'},
    'resumen': 'Desarrollador Full Stack con más de 3 años de experiencia en sistemas web para industria y comercio (React, Next.js, Node.js, TypeScript, PostgreSQL). Integración con SAP (HANA, OData e interfaces), OCR e IA, Docker, Kubernetes y metodologías ágiles (Scrum, Jira). Estudiante de Ingeniería en Sistemas (UTN) con base en soporte IT y docencia.',
    'skills': [
        ('Lenguajes', 'JavaScript, TypeScript, Python, SQL, Java, C#, C++, C, Go, GDScript, PHP, Kotlin, HTML5, CSS3'),
        ('SAP e industria', 'SAP, SAP HANA (consultas SQL), SAP OData, interfaces con SAP, módulos SAP, balanzas y escaneo'),
        ('Frontend', 'React, Next.js, Vite, Tailwind CSS, Material UI, Zustand, TanStack Query, Expo (React Native), Three.js'),
        ('Backend', 'Node.js, Express, Flask, .NET Core, APIs REST, WebSockets (Socket.IO), JWT, Active Directory'),
        ('Bases de datos', 'PostgreSQL, SQL Server, MySQL, MariaDB, MongoDB, SQLite, Supabase, Firebase'),
        ('DevOps y pruebas', 'Docker, Kubernetes, Git, GitHub, CI/CD, Linux, Vercel, Cloudflare, Vitest, Testing Library'),
        ('IA y automatización', 'IA generativa (Gemini, OpenRouter), agentes de IA, servidores MCP, OCR (RapidOCR, Tesseract)'),
        ('Análisis y soporte IT', 'análisis de requerimientos, Scrum, Agile, Jira, BPMN, UML, Figma; soporte IT, AnyDesk, SSH, Excel'),
    ],
    'exp': [
        ('Desarrollador Full Stack', 'MBRF, San Jorge', '2026 – Actualidad', [
            'Desarrollo full stack de sistemas de producción para 4 plantas (React, Node.js, PostgreSQL, Socket.IO), con relevamiento con usuarios de planta y despliegue multiplanta con Docker y Kubernetes.',
            'Integración con SAP por OData y SAP HANA, y data collector con balanzas, escaneo y etiquetas junto al sistema legacy.']),
        ('Desarrollador Full Stack Freelance', 'Clientes propios', '2024 – Actualidad', [
            'Neifert Automotores (equipo de 3): catálogo web y CRM de leads con presupuestos.',
            'JustPhones: tienda online con catálogo propio, pedidos por WhatsApp y panel de finanzas.',
            'Algo Bonito SV: e-commerce con Mercado Pago y panel de pedidos.',
            'Calida Escencia: tienda online con Mercado Pago o pedido por WhatsApp.']),
        ('Técnico Informático', 'Darío Martínez Computación', '2025 – 2026', [
            'Diagnóstico y reparación de hardware y software, y soporte técnico a usuarios con resolución de incidencias.',
            'Instalación y configuración de equipos: PC, notebooks, celulares e impresoras.',
            'Documentación de tareas y procesos internos, y automatización de tareas con Excel y macros.']),
        ('Profesor de ingreso de Programación y Ayudante de laboratorio', 'UTN San Francisco', '2024 – 2025', [
            'Curso de ingreso en Python y C, con diagramas de flujo y lógica; más de 90 alumnos en 2025. Reparación, instalación y mantenimiento de equipos del laboratorio.']),
    ],
    'proy': [
        ('Portafolio personal', 'escenas 3D y ABM propio de CVs con PDF (Next.js, Three.js). aimarfelipe.vercel.app'),
        ('Traza SF (MBRF)', 'trazabilidad de faena a caja y SAP, con más de 60 pantallas, tableros en vivo y control de PCC (React, Node.js).'),
        ('Trazabilidad de elaborados (MBRF)', 'lotes, pallets y traslados de 4 plantas conectados con SAP, con planeamiento semanal (React, Node.js, PostgreSQL).'),
        ('Gastos de exportación (MBRF)', 'reemplaza la carga manual de facturas con OCR, parsers con IA y validación contra SAP.'),
        ('Planificación de formulación (MBRF)', 'propone qué formular en cada planta según stock de SAP, fórmulas y precios.'),
        ('SprayChilling (MBRF)', 'ingeniería inversa de un sistema de PLC sin documentación, rehecho en NestJS y React.'),
        ('Control de calidad de etiquetas (MBRF)', 'cámara con OpenCV y OCR que revisa cada etiqueta y marca el defecto.'),
        ('Darío Martínez Computación', 'sitio y panel para gestionar artículos, precios, ventas y stock (Next.js, Supabase).'),
        ('Control de salidas eventuales (MBRF)', 'pedido y autorización de salidas en tiempo real, paneles por rol y Active Directory (React, Node.js).'),
        ('Asistente con IA para Atención Primaria', 'chat con IA sobre los archivos del usuario (Next.js, Gemini).'),
        ('Movii', 'Líder técnico de una plataforma de última milla: API en Go, web y app móvil. github.com/FelipeDiazAimar/Movii'),
        ('Campus UTN', 'interfaz alternativa del campus virtual, pensada para celular y probada con compañeros (Next.js).'),
    ],
    'edu': [
        'Ingeniería en Sistemas de Información — Universidad Tecnológica Nacional (UTN), San Francisco | 2022 – Actualidad',
        'Certificación Cambridge English, nivel B2 (Grade C) — English Private Institute',
        'Desarrollo con Python (Nivel Federal), Aprendé Programando | Cursos: Desarrollo Web, Arduino, Informática',
    ],
    'idiomas': [
        'Español: nativo | Inglés: B2 (Cambridge English) | Jornada completa | Remoto (UTC-3) | Dispuesto a mudarme',
    ],
    'refs': [
        'Victorio Montedoro — Analista de Sistemas, MBRF — +54 9 3406 415561',
        'Darío Martínez — Jefa de personal y dueña del negocio, Darío Martínez Computación — +54 9 3564 548868',
    ],
}

EN = {
    'lang': 'en', 'idioma': 'inglés', 'title': 'Felipe Diaz Aimar — Full Stack Developer — Resume',
    'titular': 'Full Stack Developer | Information Systems Engineering Student (UTN, Argentina)',
    'contacto': CONTACTO,
    'h': {'resumen': 'Professional summary', 'skills': 'Technical skills', 'exp': 'Professional experience', 'proy': 'Projects', 'edu': 'Education', 'idi': 'Languages and availability', 'ref': 'References'},
    'resumen': 'Full Stack Developer with 3+ years of experience building web systems for industry and retail (React, Next.js, Node.js, TypeScript, PostgreSQL). SAP integration (HANA, OData and interfaces), OCR and AI, Docker, Kubernetes and agile methodologies (Scrum, Jira). Information Systems Engineering student (UTN) with a background in IT support and teaching.',
    'skills': [
        ('Languages', 'JavaScript, TypeScript, Python, SQL, Java, C#, C++, C, Go, GDScript, PHP, Kotlin, HTML5, CSS3'),
        ('SAP and industry', 'SAP, SAP HANA (SQL queries), SAP OData, SAP interfaces, SAP modules, scales and scanning'),
        ('Frontend', 'React, Next.js, Vite, Tailwind CSS, Material UI, Zustand, TanStack Query, Expo (React Native), Three.js'),
        ('Backend', 'Node.js, Express, Flask, .NET Core, REST APIs, WebSockets (Socket.IO), JWT, Active Directory'),
        ('Databases', 'PostgreSQL, SQL Server, MySQL, MariaDB, MongoDB, SQLite, Supabase, Firebase'),
        ('DevOps and testing', 'Docker, Kubernetes, Git, GitHub, CI/CD, Linux, Vercel, Cloudflare, Vitest, Testing Library'),
        ('AI and automation', 'generative AI (Gemini, OpenRouter), AI agents, MCP servers, OCR (RapidOCR, Tesseract)'),
        ('Analysis and IT support', 'requirements analysis, Scrum, Agile, Jira, BPMN, UML, Figma; IT support, AnyDesk, SSH, Excel'),
    ],
    'exp': [
        ('Full Stack Developer', 'MBRF, San Jorge, Argentina', '2026 – Present', [
            'Full stack development of production systems for 4 plants (React, Node.js, PostgreSQL, Socket.IO), with requirements gathering with plant users and multi-plant deployment with Docker and Kubernetes.',
            'SAP integration through OData and SAP HANA, and a data collector with scales, scanning and labels alongside the legacy system.']),
        ('Freelance Full Stack Developer', 'Independent clients', '2024 – Present', [
            'Neifert Automotores (team of 3): web catalog and lead CRM with quotes.',
            'JustPhones: online store with its own catalog, WhatsApp ordering and a finance dashboard.',
            'Algo Bonito SV: e-commerce with Mercado Pago and an orders panel.',
            'Calida Escencia: online store with Mercado Pago or WhatsApp ordering.']),
        ('IT Technician', 'Darío Martínez Computación', '2025 – 2026', [
            'Hardware and software diagnosis and repair, and user technical support with incident resolution.',
            'Equipment installation and setup: PCs, laptops, phones and printers.',
            'Documentation of internal tasks and processes, and task automation with Excel and macros.']),
        ('Programming Admission Course Instructor and Laboratory Assistant', 'UTN San Francisco', '2024 – 2025', [
            'Admission course in Python and C, with flowcharts and logic; 90+ students in 2025. Repair, installation and maintenance of lab equipment.']),
    ],
    'proy': [
        ('Personal portfolio', 'real-time 3D scenes and a custom resume manager with PDF export (Next.js, Three.js). aimarfelipe.vercel.app'),
        ('Traza SF (MBRF)', 'slaughter-to-box traceability into SAP, with 60+ screens, live dashboards and critical-control-point tracking (React, Node.js).'),
        ('Processed-food traceability (MBRF)', 'lots, pallets and transfers across 4 plants connected to SAP, with weekly planning (React, Node.js, PostgreSQL).'),
        ('Export expenses (MBRF)', 'replaces manual invoice entry: OCR, AI-built parsers and validation against SAP (Python).'),
        ('Formulation planning (MBRF)', 'suggests what to formulate at each plant from SAP stock, formulas and prices.'),
        ('SprayChilling (MBRF)', 'reverse engineering of an undocumented PLC system, rebuilt in NestJS and React.'),
        ('Label quality control (MBRF)', 'camera with OpenCV and OCR that checks every label and flags the defect (Python).'),
        ('Darío Martínez Computación', 'website and panel to manage products, prices, sales and stock (Next.js, Supabase).'),
        ('Temporary exit control (MBRF)', 'real-time exit requests and approvals, role-based panels and Active Directory login (React, Node.js).'),
        ('AI assistant for Primary Care', 'AI chat that answers from the user\'s own files (Next.js, Gemini).'),
        ('Movii', 'Tech lead of a last-mile delivery platform: Go API, web and mobile app. github.com/FelipeDiazAimar/Movii'),
        ('Campus UTN', 'alternative university campus interface, built for phones and tested with classmates (Next.js).'),
    ],
    'edu': [
        'Information Systems Engineering — Universidad Tecnológica Nacional (UTN), San Francisco | 2022 – Present',
        'Cambridge English certificate, level B2 (Grade C) — English Private Institute',
        'Python Development (Federal level), Aprendé Programando | Courses: Web Development, Arduino, Computer Science',
    ],
    'idiomas': [
        'Spanish: native | English: B2 (Cambridge English) | Full time | Remote (UTC-3) | Open to relocation',
    ],
    'refs': [
        'Victorio Montedoro — Systems Analyst, MBRF — +54 9 3406 415561',
        'Darío Martínez — HR Manager and Business Owner, Darío Martínez Computación — +54 9 3564 548868',
    ],
}

open(OUT + 'cv-ats-es.html', 'w', encoding='utf8').write(pagina(ES))
open(OUT + 'cv-ats-en.html', 'w', encoding='utf8').write(pagina(EN))
print('listo')
