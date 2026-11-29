const { getSupabaseClient } = require('../lib/supabaseClient');

// CVs del ABM /fda (tabla en supabase/003_cvs.sql). Lo usan la API web y el script de la IA
// (apps/web/scripts/cv.mjs): los dos pasan por acá para validar igual.
const TABLA = 'cvs';
const ESTADOS = ['borrador', 'particular', 'rubro', 'descartado', 'otro'];
// columnas de la lista: todo menos el HTML (pesa)
const COLUMNAS_LISTA = 'id,titulo,puesto,empresa,fecha,estado,url_oferta,contexto,notas,oficial,creado,actualizado';
const IDIOMAS = ['es', 'en'];
// sin la migración 004 todavía no existe la columna idioma: se sigue funcionando como antes (todo en español)
const sinColumnaIdioma = (error) => error && (error.code === '42703' || error.code === 'PGRST204' || /idioma/i.test(error.message ?? ''));
const CAMPOS_TEXTO = { titulo: 160, puesto: 200, empresa: 200, url_oferta: 500, contexto: 40000, notas: 10000 };
const MAX_HTML = 1_500_000;

function fallo(mensaje, status = 400, codigo) {
  const err = new Error(mensaje);
  err.status = status;
  if (codigo) err.codigo = codigo;
  return err;
}

function errorDeTabla(error) {
  if (sinColumnaIdioma(error)) return fallo('Falta la columna "idioma": correr apps/api/supabase/004_cvs_idioma.sql en el SQL Editor de Supabase.', 503, 'sin_tabla');
  const faltante = error.code === 'PGRST205' || error.code === '42P01' || /does not exist|Could not find the table/i.test(error.message);
  if (faltante) return fallo('Falta crear la tabla "cvs": correr apps/api/supabase/003_cvs.sql en el SQL Editor de Supabase.', 503, 'sin_tabla');
  const sinFuncion = error.code === 'PGRST202' || /Could not find the function/i.test(error.message);
  if (sinFuncion) return fallo('Falta la función cv_marcar_oficial: correr de nuevo apps/api/supabase/003_cvs.sql.', 503, 'sin_tabla');
  return fallo(`${TABLA}: ${error.message}`, 502, 'supabase');
}

const esUuid = (id) => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

// Valida y limpia los campos que llegan (parcial = para actualizar).
function limpiar(datos = {}, { parcial = false } = {}) {
  const fila = {};
  for (const [campo, max] of Object.entries(CAMPOS_TEXTO)) {
    if (datos[campo] === undefined) continue;
    if (typeof datos[campo] !== 'string') throw fallo(`"${campo}" tiene que ser texto`);
    if (datos[campo].length > max) throw fallo(`"${campo}" es demasiado largo (máximo ${max} caracteres)`);
    fila[campo] = campo === 'contexto' || campo === 'notas' ? datos[campo] : datos[campo].trim();
  }
  if (datos.estado !== undefined) {
    if (!ESTADOS.includes(datos.estado)) throw fallo(`"estado" tiene que ser uno de: ${ESTADOS.join(', ')}`);
    fila.estado = datos.estado;
  }
  if (datos.idioma !== undefined) {
    if (!IDIOMAS.includes(datos.idioma)) throw fallo(`"idioma" tiene que ser uno de: ${IDIOMAS.join(', ')}`);
    fila.idioma = datos.idioma;
  } else if (!parcial && /<html[^>]*lang\s*=\s*["']?en/i.test(String(datos.html ?? ''))) {
    fila.idioma = 'en'; // un CV nuevo con <html lang="en"> queda en inglés
  }
  if (datos.fecha !== undefined) {
    if (typeof datos.fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(datos.fecha) || Number.isNaN(Date.parse(datos.fecha))) {
      throw fallo('"fecha" tiene que ser AAAA-MM-DD');
    }
    fila.fecha = datos.fecha;
  }
  if (datos.html !== undefined) {
    if (typeof datos.html !== 'string' || !datos.html.trim()) throw fallo('"html" no puede estar vacío');
    if (datos.html.length > MAX_HTML) throw fallo('El HTML del CV es demasiado grande');
    fila.html = datos.html;
  }
  if (!parcial) {
    if (!fila.titulo) throw fallo('"titulo" es obligatorio');
    if (!fila.html) throw fallo('"html" es obligatorio');
  } else if (fila.titulo === '') {
    throw fallo('"titulo" no puede quedar vacío');
  }
  return fila;
}

async function listar() {
  const supabase = getSupabaseClient();
  const pedir = (columnas) => supabase.from(TABLA).select(columnas).order('fecha', { ascending: false }).order('creado', { ascending: false });
  let { data, error } = await pedir(`${COLUMNAS_LISTA},idioma`);
  if (sinColumnaIdioma(error)) ({ data, error } = await pedir(COLUMNAS_LISTA));
  if (error) throw errorDeTabla(error);
  return (data ?? []).map((cv) => ({ idioma: 'es', ...cv }));
}

// Acepta el id completo o su prefijo (los primeros caracteres que muestra el script).
async function resolverId(id) {
  if (esUuid(id)) return id;
  if (typeof id === 'string' && /^[0-9a-f]{4,32}$/i.test(id)) {
    const coinciden = (await listar()).filter((cv) => cv.id.replace(/-/g, '').startsWith(id.toLowerCase()));
    if (coinciden.length === 1) return coinciden[0].id;
    if (coinciden.length > 1) throw fallo(`El prefijo "${id}" coincide con varios CVs: usá más caracteres`);
  }
  throw fallo('CV no encontrado', 404);
}

async function obtener(id) {
  if (!esUuid(id)) throw fallo('CV no encontrado', 404);
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from(TABLA).select('*').eq('id', id).maybeSingle();
  if (error) throw errorDeTabla(error);
  if (!data) throw fallo('CV no encontrado', 404);
  return data;
}

// El oficial del idioma pedido (por defecto español), o null si todavía no hay uno marcado.
async function obtenerOficial(idioma = 'es') {
  const supabase = getSupabaseClient();
  let { data, error } = await supabase.from(TABLA).select('*').eq('oficial', true).eq('idioma', idioma).maybeSingle();
  if (sinColumnaIdioma(error)) {
    // sin la migración 004 hay un solo oficial y es el español
    if (idioma !== 'es') return null;
    ({ data, error } = await supabase.from(TABLA).select('*').eq('oficial', true).maybeSingle());
  }
  if (error) throw errorDeTabla(error);
  return data ? { idioma: 'es', ...data } : null;
}

async function marcarOficial(id) {
  await obtener(id);
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('cv_marcar_oficial', { p_id: id });
  if (error) throw errorDeTabla(error);
  return obtener(id);
}

async function crear(datos) {
  const fila = limpiar(datos);
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from(TABLA).insert(fila).select('*').single();
  if (error) throw errorDeTabla(error);
  if (datos.oficial === true) await marcarOficial(data.id);
  return obtener(data.id);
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
  const cv = await obtener(id);
  const supabase = getSupabaseClient();
  const { error } = await supabase.from(TABLA).delete().eq('id', id);
  if (error) throw errorDeTabla(error);
  return cv;
}

// Vuelve a crear un CV que se acababa de borrar ("Deshacer"): mismo id y misma hora de armado.
async function restaurar(datos = {}) {
  if (!esUuid(datos.id)) throw fallo('"id" inválido');
  const fila = limpiar(datos);
  fila.id = datos.id;
  for (const campo of ['creado', 'actualizado']) {
    if (datos[campo] === undefined) continue;
    const t = Date.parse(datos[campo]);
    if (Number.isNaN(t)) throw fallo(`"${campo}" tiene que ser una fecha y hora`);
    fila[campo] = new Date(t).toISOString();
  }
  const supabase = getSupabaseClient();
  const { error } = await supabase.from(TABLA).insert(fila);
  if (error) {
    if (error.code === '23505') throw fallo('Ese CV ya existe: no hace falta restaurarlo', 409);
    throw errorDeTabla(error);
  }
  if (datos.oficial === true) await marcarOficial(fila.id);
  return obtener(fila.id);
}

// Copia un CV (la copia nunca queda como oficial). Sirve para armar uno nuevo a partir de otro.
async function duplicar(id) {
  const origen = await obtener(id);
  return crear({
    titulo: `${origen.titulo} (copia)`.slice(0, 160),
    puesto: origen.puesto,
    empresa: origen.empresa,
    url_oferta: origen.url_oferta,
    contexto: origen.contexto,
    notas: origen.notas,
    html: origen.html,
    estado: 'borrador',
    ...(origen.idioma ? { idioma: origen.idioma } : {}),
  });
}

module.exports = { ESTADOS, IDIOMAS, listar, obtener, obtenerOficial, crear, actualizar, borrar, restaurar, duplicar, marcarOficial, resolverId, esUuid, limpiar };
