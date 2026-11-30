const { getSupabaseClient } = require('../lib/supabaseClient');

// El catálogo de campos iniciales (con datos personales y la pretensión salarial) NO se sube al repo público: vive solo en
// apps/api/src/data/datosIniciales.js, local. Se carga recién al sembrar, así la API funciona sin él.
function cargarIniciales() {
  try {
    return require('../data/datosIniciales').CAMPOS;
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND') {
      const e = new Error('Falta apps/api/src/data/datosIniciales.js (catálogo local, no versionado). Ver docs/DATOS-Y-POSTULACIONES.md.');
      e.status = 404;
      throw e;
    }
    throw err;
  }
}

// Datos personales del ABM (/datos). Tabla en supabase/005_datos_postulaciones.sql. Lo usan la API web (/api/fda/datos)
// y el script de los agentes (apps/web/scripts/datos.mjs): los dos pasan por acá para validar igual.
const TABLA = 'datos_personales';
const CATEGORIAS = ['contacto', 'identidad', 'domicilio', 'enlaces', 'laboral', 'experiencia', 'estudios', 'idiomas', 'disponibilidad', 'salario', 'legal', 'diversidad', 'documentos', 'textos', 'otro'];
const TIPOS = ['texto', 'texto_largo', 'fecha', 'numero', 'si_no', 'email', 'telefono', 'url', 'lista'];
const POLITICAS = ['usar', 'preguntar'];
const ORIGENES = ['inicial', 'felipe', 'agente'];
const MAX_VALOR = 40000;
const UMBRAL_COINCIDENCIA = 60;

function fallo(mensaje, status = 400, codigo) {
  const err = new Error(mensaje);
  err.status = status;
  if (codigo) err.codigo = codigo;
  return err;
}

function errorDeTabla(error) {
  const faltante = error.code === 'PGRST205' || error.code === '42P01' || /does not exist|Could not find the table/i.test(error.message);
  if (faltante) return fallo('Falta crear la tabla "datos_personales": correr apps/api/supabase/005_datos_postulaciones.sql en el SQL Editor de Supabase.', 503, 'sin_tabla');
  return fallo(`${TABLA}: ${error.message}`, 502, 'supabase');
}

const esUuid = (id) => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

// minúsculas, sin acentos ni signos: "¿Fecha de nacimiento?" y "fecha de nacimiento" son lo mismo
const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// "Fecha de nacimiento (DD/MM/AAAA)" → "fecha_de_nacimiento_dd_mm_aaaa"
function claveDesdeTexto(texto) {
  return normalizar(texto).replace(/ /g, '_').slice(0, 80).replace(/^_+|_+$/g, '');
}

function listaDeAlias(valor) {
  if (valor === undefined) return undefined;
  const lista = Array.isArray(valor) ? valor : String(valor).split(',');
  if (lista.some((a) => typeof a !== 'string' && typeof a !== 'number')) throw fallo('"alias" tiene que ser una lista de textos');
  return [...new Set(lista.map((a) => String(a).trim()).filter(Boolean))].slice(0, 40);
}

// Valida y limpia los campos que llegan (parcial = para actualizar).
function limpiar(datos = {}, { parcial = false } = {}) {
  const fila = {};
  if (datos.clave !== undefined) {
    const clave = String(datos.clave).trim();
    if (!/^[a-z0-9_]{2,80}$/.test(clave)) throw fallo('"clave" tiene que tener 2 a 80 caracteres: minúsculas, números y guion bajo');
    fila.clave = clave;
  }
  if (datos.etiqueta !== undefined) {
    if (typeof datos.etiqueta !== 'string' || !datos.etiqueta.trim()) throw fallo('"etiqueta" no puede quedar vacía');
    if (datos.etiqueta.length > 160) throw fallo('"etiqueta" es demasiado larga (máximo 160 caracteres)');
    fila.etiqueta = datos.etiqueta.trim();
  }
  if (datos.categoria !== undefined) {
    if (!CATEGORIAS.includes(datos.categoria)) throw fallo(`"categoria" tiene que ser una de: ${CATEGORIAS.join(', ')}`);
    fila.categoria = datos.categoria;
  }
  if (datos.tipo !== undefined) {
    if (!TIPOS.includes(datos.tipo)) throw fallo(`"tipo" tiene que ser uno de: ${TIPOS.join(', ')}`);
    fila.tipo = datos.tipo;
  }
  if (datos.politica !== undefined) {
    if (!POLITICAS.includes(datos.politica)) throw fallo(`"politica" tiene que ser una de: ${POLITICAS.join(', ')}`);
    fila.politica = datos.politica;
  }
  if (datos.origen !== undefined) {
    if (!ORIGENES.includes(datos.origen)) throw fallo(`"origen" tiene que ser uno de: ${ORIGENES.join(', ')}`);
    fila.origen = datos.origen;
  }
  if (datos.valor !== undefined) {
    if (typeof datos.valor !== 'string' && typeof datos.valor !== 'number') throw fallo('"valor" tiene que ser texto');
    const valor = String(datos.valor);
    if (valor.length > MAX_VALOR) throw fallo(`"valor" es demasiado largo (máximo ${MAX_VALOR} caracteres)`);
    fila.valor = valor.trim();
  }
  for (const campo of ['notas', 'pedido_por']) {
    if (datos[campo] === undefined) continue;
    if (typeof datos[campo] !== 'string') throw fallo(`"${campo}" tiene que ser texto`);
    if (datos[campo].length > 10000) throw fallo(`"${campo}" es demasiado largo`);
    fila[campo] = datos[campo];
  }
  if (datos.sensible !== undefined) fila.sensible = datos.sensible === true || datos.sensible === 'true';
  if (datos.alias !== undefined) fila.alias = listaDeAlias(datos.alias);
  if (!parcial) {
    if (!fila.clave) throw fallo('"clave" es obligatoria');
    if (!fila.etiqueta) throw fallo('"etiqueta" es obligatoria');
  }
  return fila;
}

async function listar({ categoria, pendientes, q } = {}) {
  const supabase = getSupabaseClient();
  let consulta = supabase.from(TABLA).select('*').order('categoria').order('etiqueta');
  if (categoria) consulta = consulta.eq('categoria', categoria);
  if (pendientes) consulta = consulta.eq('valor', '');
  const { data, error } = await consulta;
  if (error) throw errorDeTabla(error);
  let filas = data ?? [];
  if (q) {
    const t = normalizar(q);
    filas = filas.filter((d) => normalizar([d.clave, d.etiqueta, ...(d.alias ?? []), d.notas].join(' ')).includes(t));
  }
  return filas;
}

// Acepta el uuid o la clave (lo normal para los agentes).
async function obtener(idOClave) {
  const supabase = getSupabaseClient();
  const columna = esUuid(idOClave) ? 'id' : 'clave';
  const { data, error } = await supabase.from(TABLA).select('*').eq(columna, String(idOClave)).maybeSingle();
  if (error) throw errorDeTabla(error);
  if (!data) throw fallo(`No existe el dato "${idOClave}"`, 404);
  return data;
}

// Busca el campo que corresponde a lo que pregunta un formulario ("Date of birth *", "¿Cuántos años de React?").
// Devuelve { dato, puntaje } o null si nada alcanza el umbral.
function mejorCoincidencia(todos, texto) {
  const t = normalizar(texto);
  if (!t) return null;
  let mejor = null;
  for (const d of todos) {
    const terminos = [d.clave.replace(/_/g, ' '), d.etiqueta, ...(d.alias ?? [])].map(normalizar).filter(Boolean);
    for (const termino of terminos) {
      let puntaje = 0;
      if (t === termino) puntaje = 100;
      else if (termino.length >= 4 && ` ${t} `.includes(` ${termino} `)) puntaje = 70 + Math.min(termino.length, 20) / 2;
      else if (t.length >= 4 && ` ${termino} `.includes(` ${t} `)) puntaje = 50;
      if (puntaje && (!mejor || puntaje > mejor.puntaje || (puntaje === mejor.puntaje && termino.length > mejor.largo))) {
        mejor = { dato: d, puntaje, largo: termino.length };
      }
    }
  }
  return mejor && mejor.puntaje >= UMBRAL_COINCIDENCIA ? { dato: mejor.dato, puntaje: mejor.puntaje } : null;
}

async function buscar(texto) {
  return mejorCoincidencia(await listar(), texto);
}

async function crear(datos) {
  const fila = limpiar(datos);
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from(TABLA).insert(fila).select('*').single();
  if (error) {
    if (error.code === '23505') throw fallo(`Ya existe un dato con la clave "${fila.clave}"`, 409);
    throw errorDeTabla(error);
  }
  return data;
}

async function actualizar(idOClave, datos) {
  const fila = limpiar(datos, { parcial: true });
  const actual = await obtener(idOClave);
  if (Object.keys(fila).length) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from(TABLA).update({ ...fila, actualizado: new Date().toISOString() }).eq('id', actual.id);
    if (error) {
      if (error.code === '23505') throw fallo(`Ya existe un dato con la clave "${fila.clave}"`, 409);
      throw errorDeTabla(error);
    }
  }
  return obtener(actual.id);
}

async function borrar(idOClave) {
  const actual = await obtener(idOClave);
  const supabase = getSupabaseClient();
  const { error } = await supabase.from(TABLA).delete().eq('id', actual.id);
  if (error) throw errorDeTabla(error);
  return actual;
}

// Fija el valor de un campo por clave; si no existe lo crea (con `extra` para etiqueta, categoría, alias…).
async function fijar(clave, valor, extra = {}) {
  let existente = null;
  try {
    existente = await obtener(clave);
  } catch (err) {
    if (err.status !== 404) throw err;
  }
  if (existente) return actualizar(existente.id, { valor, ...extra });
  return crear({ clave, etiqueta: extra.etiqueta ?? clave.replace(/_/g, ' '), origen: 'felipe', ...extra, valor });
}

// Lo que llama un agente cuando un formulario le pide algo: devuelve el campo que corresponde o, si no existe,
// lo CREA como pendiente (con la pregunta textual) para que Felipe lo complete en /datos y los demás agentes lo reutilicen.
// Resultado: { estado: 'listo' | 'preguntar' | 'pendiente', dato, creado }
//   listo     → hay valor y se puede usar
//   preguntar → hay valor pero es de los que se consultan a Felipe antes de usar (politica = 'preguntar')
//   pendiente → falta el valor: el agente NO inventa; saltea esa postulación o la deja para Felipe
async function pedir(pregunta, { categoria = 'otro', tipo = 'texto', sensible = false } = {}) {
  if (typeof pregunta !== 'string' || !pregunta.trim()) throw fallo('Falta la pregunta del formulario');
  const todos = await listar();
  const coincide = mejorCoincidencia(todos, pregunta);
  let dato;
  let creado = false;
  if (coincide) {
    dato = coincide.dato;
  } else {
    let clave = claveDesdeTexto(pregunta) || 'dato_nuevo';
    if (todos.some((d) => d.clave === clave)) clave = `${clave.slice(0, 70)}_${Date.now().toString(36)}`;
    dato = await crear({
      clave,
      etiqueta: pregunta.replace(/\s+/g, ' ').trim().replace(/[*:?¿]+/g, '').trim().slice(0, 160) || clave,
      categoria,
      tipo,
      sensible,
      politica: sensible ? 'preguntar' : 'usar',
      valor: '',
      origen: 'agente',
    });
    creado = true;
  }
  if (!dato.valor || creado) {
    const supabase = getSupabaseClient();
    await supabase.from(TABLA).update({ pedido_por: pregunta.trim().slice(0, 1000), pedido_en: new Date().toISOString() }).eq('id', dato.id);
  }
  const estado = !dato.valor ? 'pendiente' : dato.politica === 'preguntar' ? 'preguntar' : 'listo';
  return { estado, dato, creado };
}

// Crea los campos iniciales que falten. Nunca pisa un valor ni una edición de Felipe.
async function sembrar() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from(TABLA).select('clave');
  if (error) throw errorDeTabla(error);
  const existentes = new Set((data ?? []).map((d) => d.clave));
  const CAMPOS = cargarIniciales();
  const nuevos = CAMPOS.filter((c) => !existentes.has(c.clave)).map((c) => ({ ...limpiar(c), origen: 'inicial' }));
  if (nuevos.length) {
    const { error: errorInsertar } = await supabase.from(TABLA).insert(nuevos);
    if (errorInsertar) throw errorDeTabla(errorInsertar);
  }
  return { creados: nuevos.length, yaExistian: CAMPOS.length - nuevos.length, total: CAMPOS.length };
}

// Resumen para el ABM y para los agentes: cuántos hay, cuántos faltan y cuáles se pidieron.
async function resumen() {
  const todos = await listar();
  const pendientes = todos.filter((d) => !d.valor);
  return {
    total: todos.length,
    completos: todos.length - pendientes.length,
    pendientes: pendientes.length,
    pedidosPorAgentes: pendientes.filter((d) => d.pedido_en).length,
  };
}

module.exports = {
  CATEGORIAS, TIPOS, POLITICAS,
  listar, obtener, buscar, crear, actualizar, borrar, fijar, pedir, sembrar, resumen,
  normalizar, claveDesdeTexto, mejorCoincidencia, limpiar,
};
