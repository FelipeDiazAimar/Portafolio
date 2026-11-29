const { getSupabaseClient } = require('../lib/supabaseClient');

// Notas de la reseña del footer (tabla en supabase/002_resenas_portafolio.sql).
const TABLA = 'resenas_portafolio';
const CUBETAS = 10; // 0–9, 10–19, …, 90–100
const POR_PAGINA = 1000; // PostgREST devuelve hasta 1000 filas por pedido

function errorDeTabla(error) {
  const err = new Error(`${TABLA}: ${error.message}`);
  // tabla que todavía no se creó (falta correr el SQL): se avisa como servicio no disponible
  const faltante = error.code === 'PGRST205' || error.code === '42P01' || /does not exist|Could not find the table/i.test(error.message);
  err.status = faltante ? 503 : 502;
  err.codigo = faltante ? 'sin_tabla' : 'supabase';
  return err;
}

// Resumen público: promedio, cantidad y cuántas notas cayeron en cada décima (nunca filas sueltas).
function resumir(notas) {
  const histograma = Array.from({ length: CUBETAS }, () => 0);
  let suma = 0;
  for (const nota of notas) {
    histograma[Math.min(CUBETAS - 1, Math.floor(nota / 10))] += 1;
    suma += nota;
  }
  const cantidad = notas.length;
  return { cantidad, promedio: cantidad ? Math.round((suma / cantidad) * 10) / 10 : null, histograma };
}

async function leerResumen() {
  const supabase = getSupabaseClient();
  const notas = [];
  for (let desde = 0; ; desde += POR_PAGINA) {
    const { data, error } = await supabase.from(TABLA).select('nota').range(desde, desde + POR_PAGINA - 1);
    if (error) throw errorDeTabla(error);
    for (const fila of data ?? []) notas.push(fila.nota);
    if (!data || data.length < POR_PAGINA) break;
  }
  return resumir(notas);
}

function validar({ visitante, nota } = {}) {
  const n = Number(nota);
  const idValido = typeof visitante === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(visitante);
  if (!idValido || !Number.isInteger(n) || n < 0 || n > 100) {
    const err = new Error('Nota inválida: { visitante: id de 8 a 64 caracteres, nota: entero de 0 a 100 }');
    err.status = 400;
    throw err;
  }
  return { visitante, nota: n };
}

// Guarda (o actualiza) la nota de un visitante y devuelve el resumen ya con ella.
async function guardarNota(cuerpo) {
  const { visitante, nota } = validar(cuerpo);
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from(TABLA)
    .upsert({ visitante, nota, actualizada: new Date().toISOString() }, { onConflict: 'visitante' });
  if (error) throw errorDeTabla(error);
  return leerResumen();
}

module.exports = { leerResumen, guardarNota, resumir, validar };
