const { getSupabaseClient } = require('../lib/supabaseClient');

// Postulaciones enviadas (/postulaciones del ABM). Tabla en supabase/005_datos_postulaciones.sql. Lo usan la API web
// (/api/fda/postulaciones) y el script de los agentes (apps/web/scripts/postulaciones.mjs).
const TABLA = 'postulaciones';
const ESTADOS = ['enviada', 'en_revision', 'entrevista', 'oferta', 'rechazada', 'sin_respuesta', 'retirada'];
const VIAS = ['easy_apply', 'externa', 'otra'];
const MODALIDADES = ['', 'remoto', 'hibrido', 'presencial'];
const IDIOMAS = ['', 'es', 'en'];
const CAMPOS_TEXTO = {
  cargo: 200, empresa: 200, descripcion: 60000, requisitos: 40000, url_oferta: 800,
  plataforma: 120, ubicacion: 200, agente: 120, confirmacion: 1000, notas: 10000,
};

function fallo(mensaje, status = 400, codigo) {
  const err = new Error(mensaje);
  err.status = status;
  if (codigo) err.codigo = codigo;
  return err;
}

function errorDeTabla(error) {
  const faltante = error.code === 'PGRST205' || error.code === '42P01' || /does not exist|Could not find the table/i.test(error.message);
  if (faltante) return fallo('Falta crear la tabla "postulaciones": correr apps/api/supabase/005_datos_postulaciones.sql en el SQL Editor de Supabase.', 503, 'sin_tabla');
  return fallo(`${TABLA}: ${error.message}`, 502, 'supabase');
}

const esUuid = (id) => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
const normalizar = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// "2026-11-29" (mediodía de Argentina) o "2026-11-29T21:15" (hora de Argentina, UTC-3) o un ISO completo.
function leerMomento(valor) {
  if (typeof valor !== 'string' || !valor.trim()) throw fallo('"enviada_en" tiene que ser una fecha y hora');
  let texto = valor.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) texto += 'T12:00:00-03:00';
  else if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/.test(texto)) texto = `${texto.replace(' ', 'T')}-03:00`;
  const t = Date.parse(texto);
  if (Number.isNaN(t)) throw fallo('"enviada_en" tiene que ser una fecha y hora válidas (AAAA-MM-DD o AAAA-MM-DDTHH:MM)');
  return new Date(t).toISOString();
}

function limpiar(datos = {}, { parcial = false } = {}) {
  const fila = {};
  for (const [campo, max] of Object.entries(CAMPOS_TEXTO)) {
    if (datos[campo] === undefined) continue;
    if (typeof datos[campo] !== 'string') throw fallo(`"${campo}" tiene que ser texto`);
    if (datos[campo].length > max) throw fallo(`"${campo}" es demasiado largo (máximo ${max} caracteres)`);
    fila[campo] = ['descripcion', 'requisitos', 'notas'].includes(campo) ? datos[campo] : datos[campo].trim();
  }
  const listas = { estado: ESTADOS, via: VIAS, modalidad: MODALIDADES, cv_idioma: IDIOMAS };
  for (const [campo, validos] of Object.entries(listas)) {
    if (datos[campo] === undefined) continue;
    if (!validos.includes(datos[campo])) throw fallo(`"${campo}" tiene que ser uno de: ${validos.map((v) => v || '(vacío)').join(', ')}`);
    fila[campo] = datos[campo];
  }
  if (datos.enviada_en !== undefined) fila.enviada_en = leerMomento(datos.enviada_en);
  if (datos.cv_id !== undefined) {
    if (datos.cv_id !== null && !esUuid(datos.cv_id)) throw fallo('"cv_id" inválido');
    fila.cv_id = datos.cv_id;
  }
  if (!parcial) {
    if (!fila.cargo) throw fallo('"cargo" es obligatorio');
  } else if (fila.cargo === '') {
    throw fallo('"cargo" no puede quedar vacío');
  }
  return fila;
}

async function listar({ q, estado, via, desde, hasta, limite } = {}) {
  const supabase = getSupabaseClient();
  let consulta = supabase.from(TABLA).select('*').order('enviada_en', { ascending: false });
  if (estado) consulta = consulta.eq('estado', estado);
  if (via) consulta = consulta.eq('via', via);
  if (desde) consulta = consulta.gte('enviada_en', leerMomento(desde));
  if (hasta) consulta = consulta.lte('enviada_en', leerMomento(`${hasta}`.length === 10 ? `${hasta}T23:59:59` : hasta));
  if (limite) consulta = consulta.limit(Math.min(Number(limite) || 200, 1000));
  const { data, error } = await consulta;
  if (error) throw errorDeTabla(error);
  let filas = data ?? [];
  if (q) {
    const t = normalizar(q);
    filas = filas.filter((p) => normalizar([p.cargo, p.empresa, p.descripcion, p.requisitos, p.plataforma, p.notas, p.agente].join(' ')).includes(t));
  }
  return filas;
}

async function obtener(id) {
  if (!esUuid(id)) throw fallo('Postulación no encontrada', 404);
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from(TABLA).select('*').eq('id', id).maybeSingle();
  if (error) throw errorDeTabla(error);
  if (!data) throw fallo('Postulación no encontrada', 404);
  return data;
}

// ¿Ya hay una postulación a esa empresa (y, si se pasa, a ese cargo)? Los agentes lo consultan ANTES de abrir una oferta.
async function existe({ empresa, cargo } = {}) {
  if (!empresa && !cargo) throw fallo('Pasá al menos la empresa o el cargo');
  const e = normalizar(empresa);
  const c = normalizar(cargo);
  const todas = await listar();
  return todas.filter((p) => (!e || normalizar(p.empresa) === e || normalizar(p.empresa).includes(e) || e.includes(normalizar(p.empresa) || '\u0000')) && (!c || normalizar(p.cargo) === c));
}

async function crear(datos, { forzar = false } = {}) {
  const fila = limpiar(datos);
  if (!forzar && fila.empresa) {
    const repetidas = (await listar()).filter((p) => normalizar(p.empresa) === normalizar(fila.empresa) && normalizar(p.cargo) === normalizar(fila.cargo));
    if (repetidas.length) {
      const err = fallo(`Ya hay una postulación a ${fila.empresa} como "${fila.cargo}" (${repetidas[0].enviada_en.slice(0, 10)}). Usá forzar para registrarla igual.`, 409, 'duplicada');
      err.existente = repetidas[0];
      throw err;
    }
  }
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from(TABLA).insert(fila).select('*').single();
  if (error) throw errorDeTabla(error);
  return data;
}

async function actualizar(id, datos) {
  const fila = limpiar(datos, { parcial: true });
  await obtener(id);
  if (Object.keys(fila).length) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from(TABLA).update({ ...fila, actualizado: new Date().toISOString() }).eq('id', id);
    if (error) throw errorDeTabla(error);
  }
  return obtener(id);
}

async function borrar(id) {
  const actual = await obtener(id);
  const supabase = getSupabaseClient();
  const { error } = await supabase.from(TABLA).delete().eq('id', id);
  if (error) throw errorDeTabla(error);
  return actual;
}

// Acepta el uuid o los primeros caracteres que muestra el script.
async function resolverId(id) {
  if (esUuid(id)) return id;
  if (typeof id === 'string' && /^[0-9a-f]{4,32}$/i.test(id)) {
    const coinciden = (await listar()).filter((p) => p.id.replace(/-/g, '').startsWith(id.toLowerCase()));
    if (coinciden.length === 1) return coinciden[0].id;
    if (coinciden.length > 1) throw fallo(`El prefijo "${id}" coincide con varias postulaciones: usá más caracteres`);
  }
  throw fallo('Postulación no encontrada', 404);
}

async function resumen() {
  const todas = await listar();
  const porEstado = {};
  const porVia = {};
  for (const p of todas) {
    porEstado[p.estado] = (porEstado[p.estado] ?? 0) + 1;
    porVia[p.via] = (porVia[p.via] ?? 0) + 1;
  }
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Cordoba' });
  const deHoy = todas.filter((p) => new Date(p.enviada_en).toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Cordoba' }) === hoy).length;
  return { total: todas.length, hoy: deHoy, porEstado, porVia };
}

module.exports = { ESTADOS, VIAS, MODALIDADES, listar, obtener, existe, crear, actualizar, borrar, resolverId, resumen, limpiar, leerMomento };
