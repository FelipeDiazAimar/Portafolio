// Lado servidor de las rutas públicas /cv/*: busca el CV (por id, o el oficial) y arma las respuestas.
// Los CVs son públicos por id (un uuid imposible de adivinar): así se comparten por WhatsApp o mail.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import cvs from '../../../api/src/services/cvs.service.js';
import { POLITICA_CV } from './cvs.js';

// Si todavía no hay un oficial en la base (o la base no está), se usa el CV base del repo.
async function cvBase() {
  const archivo = path.join(process.cwd(), 'src', 'data', 'cvs', 'cv-base.html');
  return {
    id: 'oficial',
    titulo: 'CV general (base)',
    oficial: true,
    html: await fs.readFile(archivo, 'utf8'),
    actualizado: null,
  };
}

// /cv/oficial = español; /cv/oficial-en = inglés (también acepta oficial-es)
export const esOficial = (id) => id === 'oficial' || id === 'oficial-es' || id === 'oficial-en';
export const idiomaDeOficial = (id) => (id === 'oficial-en' ? 'en' : 'es');

// Devuelve { cv, base } o null si no existe.
export async function buscarCv(id) {
  if (esOficial(id)) {
    try {
      const oficial = await cvs.obtenerOficial(idiomaDeOficial(id));
      if (oficial) return oficial;
    } catch {
      // base caída o sin tabla: se sirve el CV base
    }
    // sin oficial en inglés no hay CV base en inglés: se entrega el de español
    return cvBase();
  }
  if (!cvs.esUuid(id)) return null;
  try {
    return await cvs.obtener(id);
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

export function origenDe(pedido) {
  const host = pedido.headers.get('x-forwarded-host') ?? pedido.headers.get('host');
  if (!host) return new URL(pedido.url).origin;
  const protocolo = pedido.headers.get('x-forwarded-proto') ?? (/^(localhost|127\.)/.test(host) ? 'http' : 'https');
  return `${protocolo}://${host.split(',')[0].trim()}`;
}

export const cabecerasCv = (extra = {}) => ({
  'Content-Security-Policy': POLITICA_CV,
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  ...extra,
});
