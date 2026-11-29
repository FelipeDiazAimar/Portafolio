// Utilidades compartidas del ABM de CVs (/fda) y de las rutas públicas /cv/*. Sin dependencias de Node:
// se usan tanto en el navegador como en el servidor.

// Dominio vigente del portafolio: va en los CVs y en los enlaces que se comparten.
export const URL_PORTAFOLIO = 'https://aimarfelipe.vercel.app';

export const ESTADOS = ['borrador', 'particular', 'rubro', 'descartado', 'otro'];
export const ETIQUETAS_ESTADO = {
  borrador: 'Borrador',
  particular: 'Trabajo particular',
  rubro: 'Rubro',
  descartado: 'Descartado',
  otro: 'Otro',
};

// El CV es un documento que se imprime: no lleva scripts. Esta política se manda en cada respuesta
// para que, aunque alguien pegue un <script>, el navegador no lo ejecute (ni fuera ni dentro del ABM).
export const POLITICA_CV =
  "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https:; frame-ancestors 'self'";

function sinAcentos(texto) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function slug(texto) {
  return sinAcentos(String(texto ?? ''))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
}

// CV-Felipe-Diaz-Aimar-<empresa o título>.<extensión>; el oficial va sin sufijo.
export function nombreArchivo(cv, extension = 'pdf') {
  const sufijo = cv?.oficial ? (cv.idioma === 'en' ? 'EN' : '') : slug(cv?.empresa || cv?.puesto || cv?.titulo);
  return `CV-Felipe-Diaz-Aimar${sufijo ? `-${sufijo}` : ''}.${extension}`;
}

// Las imágenes del CV son rutas del sitio (/cv-assets/foto.jpg). Fuera del sitio (PDF, archivo
// descargado) no se resolverían: se fija el origen con <base>.
export function conBase(html, origen) {
  if (/<base\s/i.test(html)) return html;
  const base = `<base href="${origen.replace(/\/$/, '')}/">`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => `${m}\n${base}`);
  return `${base}\n${html}`;
}

export function fechaCorta(iso) {
  if (!iso) return '';
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

// Hora local (24 h) de un instante ISO, ej. "14:32".
export function horaCorta(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
}

// "29/11/2026 · 14:32" en hora local.
export function fechaHora(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const fecha = d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  return `${fecha} · ${horaCorta(iso)}`;
}

// Enlaces para mandar un CV (WhatsApp / mail). `url` es el PDF público del CV.
export function mensajeCompartir(cv, url) {
  const para = [cv?.puesto, cv?.empresa && `en ${cv.empresa}`].filter(Boolean).join(' ');
  return {
    asunto: `CV Felipe Diaz Aimar${para ? ` — ${para}` : ''}`,
    texto: `Hola! Te paso mi CV${para ? ` para ${para}` : ''}: ${url}`,
  };
}

export const enlaceWhatsApp = (texto) => `https://wa.me/?text=${encodeURIComponent(texto)}`;
export const enlaceCorreo = (asunto, texto) => `mailto:?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(texto)}`;
