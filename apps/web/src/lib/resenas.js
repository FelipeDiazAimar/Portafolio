// Notas de la reseña del footer: se guardan anónimas (un id al azar que queda en este navegador) y
// vuelve el resumen de todas. La API vive en el mismo dominio (pages/api → apps/api).
const CLAVE_VISITANTE = 'portafolio:visitante';
const RUTA = '/api/resenas';

export function idVisitante() {
  try {
    let id = localStorage.getItem(CLAVE_VISITANTE);
    if (!id) {
      id = crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(CLAVE_VISITANTE, id);
    }
    return id;
  } catch {
    // sin localStorage (modo privado estricto): un id por visita
    return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

async function pedir(opciones) {
  const respuesta = await fetch(RUTA, { cache: 'no-store', ...opciones });
  const cuerpo = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const error = new Error(cuerpo.error ?? `HTTP ${respuesta.status}`);
    error.codigo = cuerpo.codigo ?? null;
    throw error;
  }
  return cuerpo; // { cantidad, promedio, histograma: [10] }
}

export const leerResumenNotas = () => pedir();

export const enviarNota = (nota) =>
  pedir({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visitante: idVisitante(), nota }) });
