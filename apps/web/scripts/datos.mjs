// CLI para que los agentes (y vos) consulten y completen los DATOS PERSONALES del ABM /datos sin pasar por el navegador.
// Habla directo con Supabase (usa apps/api/.env). Uso: node apps/web/scripts/datos.mjs <comando> …  (ver docs/DATOS-Y-POSTULACIONES.md)
import { createRequire } from 'node:module';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const datos = require('../../api/src/services/datos.service.js');

const AYUDA = `Datos personales del ABM /datos

  pedir "<pregunta del formulario>"   LO QUE USA UN AGENTE. Busca el campo que corresponde; si no existe lo crea
                                      como pendiente. Código de salida: 0 = listo (usar el valor), 4 = hay valor pero
                                      es sensible (consultar a Felipe antes), 3 = pendiente (no inventar: saltear y anotar)
  ver <clave>                          imprime solo el valor (--json para el registro completo)
  anios "<tecnología>"                 años que corresponde declarar de una tecnología: 3 si figura en el CV, 0 si no
  listar [--categoria x] [--pendientes] [--sensibles] [--q texto]
  pendientes                           lo que falta completar (primero lo que pidieron los agentes)
  fijar <clave> "<valor>" [--etiqueta "…"] [--categoria x] [--tipo x] [--alias "a,b"] [--notas "…"] [--sensible] [--politica usar|preguntar]
                                       completa el valor de un campo; si la clave no existe la crea
  borrar <clave>
  exportar [--con-sensibles]           JSON { clave: valor } de todo lo completo (sin sensibles salvo que se pida)
  sembrar                              crea los campos iniciales que falten (nunca pisa valores)
  resumen                              cuántos hay, completos y pendientes

Categorías: ${datos.CATEGORIAS.join(', ')}
Tipos: ${datos.TIPOS.join(', ')}`;

function leerArgumentos(argv) {
  const posicionales = [];
  const opciones = {};
  const banderas = new Set(['pendientes', 'sensibles', 'sensible', 'json', 'con-sensibles']);
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (!a.startsWith('--')) {
      posicionales.push(a);
      continue;
    }
    const nombre = a.slice(2);
    if (banderas.has(nombre)) opciones[nombre] = true;
    else {
      opciones[nombre] = argv[i + 1];
      i += 1;
    }
  }
  return { posicionales, opciones };
}

async function textoOArchivo(valor) {
  if (typeof valor !== 'string') return valor;
  try {
    const ruta = path.resolve(valor);
    if ((await fs.stat(ruta)).isFile()) return await fs.readFile(ruta, 'utf8');
  } catch {
    // no es un archivo: se toma como texto
  }
  return valor;
}

const corto = (t, n = 70) => (t.length > n ? `${t.replace(/\s+/g, ' ').slice(0, n - 1)}…` : t.replace(/\s+/g, ' '));
const linea = (d) => `${d.clave.padEnd(38)} ${d.categoria.padEnd(14)} ${d.valor ? corto(d.valor) : '— PENDIENTE —'}${d.sensible ? '  [sensible]' : ''}${d.politica === 'preguntar' ? ' [preguntar]' : ''}`;

async function principal() {
  const [comando, ...resto] = process.argv.slice(2);
  const { posicionales, opciones } = leerArgumentos(resto);

  if (!comando || comando === 'ayuda' || comando === '--help') {
    console.log(AYUDA);
    return;
  }

  if (comando === 'pedir') {
    const pregunta = posicionales.join(' ');
    const r = await datos.pedir(pregunta, { categoria: opciones.categoria, tipo: opciones.tipo, sensible: Boolean(opciones.sensible) });
    const { dato } = r;
    if (r.estado === 'pendiente') {
      console.log(`PENDIENTE ${dato.clave}${r.creado ? ' (campo nuevo creado)' : ''}: falta completarlo en /datos. NO lo inventes: saltea esta postulación y anotalo en el reporte.`);
      process.exitCode = 3;
    } else if (r.estado === 'preguntar') {
      console.log(`PREGUNTAR ${dato.clave}: dato sensible. Consultá a Felipe antes de usarlo. Valor guardado: ${dato.valor}`);
      process.exitCode = 4;
    } else {
      console.log(dato.valor);
      if (dato.notas) console.error(`(${dato.clave}) ${dato.notas}`);
    }
    return;
  }

  if (comando === 'ver') {
    const dato = await datos.obtener(posicionales[0]);
    if (opciones.json) console.log(JSON.stringify(dato, null, 2));
    else {
      console.log(dato.valor || '');
      if (!dato.valor) process.exitCode = 3;
    }
    return;
  }

  if (comando === 'anios') {
    const tecnologia = datos.normalizar(posicionales.join(' '));
    if (!tecnologia) throw new Error('Pasá el nombre de la tecnología');
    const incluye = (texto) => texto.split(',').map((t) => datos.normalizar(t)).some((t) => t === tecnologia || t.split(' ').includes(tecnologia) || (tecnologia.length > 3 && t.includes(tecnologia)));
    const con = (await datos.obtener('tecnologias_con_experiencia')).valor;
    const sin = (await datos.obtener('tecnologias_sin_experiencia')).valor;
    if (incluye(sin)) console.log('0');
    else if (incluye(con)) console.log((await datos.obtener('experiencia_tecnologia_cv_anios')).valor);
    else {
      console.log('0');
      console.error('(no figura en ninguna lista: se asume que no está en el CV → 0 años y "No")');
    }
    return;
  }

  if (comando === 'listar' || comando === 'pendientes') {
    const filas = await datos.listar({ categoria: opciones.categoria, pendientes: comando === 'pendientes' || opciones.pendientes, q: opciones.q });
    const ordenadas = comando === 'pendientes' ? [...filas].sort((a, b) => Number(Boolean(b.pedido_en)) - Number(Boolean(a.pedido_en))) : filas;
    const visibles = opciones.sensibles ? ordenadas.filter((x) => x.sensible) : ordenadas;
    for (const d of visibles) console.log(linea(d) + (comando === 'pendientes' && d.pedido_por ? `\n    pidió: "${corto(d.pedido_por, 100)}"` : ''));
    console.log(`\n${visibles.length} campo(s)`);
    return;
  }

  if (comando === 'fijar') {
    const [clave, ...valorPartes] = posicionales;
    if (!clave || valorPartes.length === 0) throw new Error('Uso: fijar <clave> "<valor>"');
    const extra = {};
    if (opciones.etiqueta) extra.etiqueta = opciones.etiqueta;
    if (opciones.categoria) extra.categoria = opciones.categoria;
    if (opciones.tipo) extra.tipo = opciones.tipo;
    if (opciones.alias) extra.alias = opciones.alias;
    if (opciones.politica) extra.politica = opciones.politica;
    if (opciones.notas) extra.notas = await textoOArchivo(opciones.notas);
    if (opciones.sensible) {
      extra.sensible = true;
      if (!opciones.politica) extra.politica = 'preguntar';
    }
    const valor = await textoOArchivo(valorPartes.join(' '));
    const dato = await datos.fijar(clave, valor, extra);
    console.log(`Guardado: ${linea(dato)}`);
    return;
  }

  if (comando === 'borrar') {
    const dato = await datos.borrar(posicionales[0]);
    console.log(`Borrado: ${dato.clave}`);
    return;
  }

  if (comando === 'exportar') {
    const todos = await datos.listar();
    const salida = {};
    for (const d of todos) {
      if (!d.valor) continue;
      if ((d.sensible || d.politica === 'preguntar') && !opciones['con-sensibles']) continue;
      salida[d.clave] = d.valor;
    }
    console.log(JSON.stringify(salida, null, 2));
    return;
  }

  if (comando === 'sembrar') {
    const r = await datos.sembrar();
    console.log(`Campos iniciales: ${r.creados} creados, ${r.yaExistian} ya existían (total ${r.total}).`);
    return;
  }

  if (comando === 'resumen') {
    const r = await datos.resumen();
    console.log(`${r.total} campos: ${r.completos} completos, ${r.pendientes} pendientes (${r.pedidosPorAgentes} pedidos por agentes).`);
    return;
  }

  throw new Error(`Comando desconocido: ${comando}\n\n${AYUDA}`);
}

principal().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exitCode = 1;
});
