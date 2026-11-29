// CLI para que la IA (o vos) guarde y consulte los CVs del ABM /fda sin pasar por el navegador.
// Habla directo con Supabase (usa apps/api/.env), con las mismas validaciones que la web.
// Uso: node apps/web/scripts/cv.mjs <comando> …   (ver docs/CVS-FDA.md)
import { createRequire } from 'node:module';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const cvs = require('../../api/src/services/cvs.service.js');

const AYUDA = `CVs del ABM /fda

  listar                              lista todos (id corto, fecha, estado, oficial, título)
  ver <id|oficial|oficial-en> [--html salida]    muestra los datos; con --html guarda el HTML en ese archivo
  crear --html <archivo> --titulo "…" [opciones]
  actualizar <id> [--html <archivo>] [opciones]
  oficial <id>                        lo marca como el CV del portafolio
  duplicar <id>                       copia (queda como borrador)
  borrar <id>
  pdf <id|oficial> [--salida <archivo.pdf>]   genera el PDF acá (necesita Chrome instalado)

Opciones (crear / actualizar):
  --titulo "…"  --puesto "…"  --empresa "…"  --fecha AAAA-MM-DD
  --estado borrador|particular|rubro|descartado|otro
  --url "https://…"                   enlace a la oferta
  --contexto <archivo|texto>          contexto del trabajo (si es una ruta existente, se lee el archivo)
  --notas <archivo|texto>             notas (qué se cambió y por qué)
  --oficial                           (sólo crear) dejarlo como oficial de su idioma
  --idioma es|en                      idioma del CV (por defecto el de <html lang>); hay un oficial por idioma

<id> acepta el uuid completo o los primeros caracteres que muestra "listar".`;

function leerArgumentos(argv) {
  const posicionales = [];
  const opciones = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (!a.startsWith('--')) {
      posicionales.push(a);
      continue;
    }
    const nombre = a.slice(2);
    const sigue = argv[i + 1];
    if (nombre === 'oficial' && (sigue === undefined || sigue.startsWith('--'))) opciones[nombre] = true;
    else {
      opciones[nombre] = sigue;
      i += 1;
    }
  }
  return { posicionales, opciones };
}

// Un valor puede ser texto directo o la ruta de un archivo (útil para contextos largos).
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

async function datosDe(opciones) {
  const datos = {};
  for (const [opcion, campo] of [['titulo', 'titulo'], ['puesto', 'puesto'], ['empresa', 'empresa'], ['fecha', 'fecha'], ['estado', 'estado'], ['url', 'url_oferta']]) {
    if (opciones[opcion] !== undefined) datos[campo] = opciones[opcion];
  }
  if (opciones.contexto !== undefined) datos.contexto = await textoOArchivo(opciones.contexto);
  if (opciones.notas !== undefined) datos.notas = await textoOArchivo(opciones.notas);
  if (opciones.html !== undefined) datos.html = await fs.readFile(path.resolve(opciones.html), 'utf8');
  return datos;
}

const corto = (id) => id.replace(/-/g, '').slice(0, 8);
const resumen = (cv) => `${corto(cv.id)}  ${cv.fecha}  ${cv.estado.padEnd(10)} ${cv.oficial ? `★ OFICIAL ${(cv.idioma ?? 'es').toUpperCase()} ` : `${(cv.idioma ?? 'es').padEnd(3)}       `}${cv.titulo}${cv.puesto || cv.empresa ? `  [${[cv.puesto, cv.empresa].filter(Boolean).join(' · ')}]` : ''}`;

async function obtenerPorId(id) {
  if (id === 'oficial' || id === 'oficial-en' || id === 'oficial-es') {
    const oficial = await cvs.obtenerOficial(id === 'oficial-en' ? 'en' : 'es');
    if (!oficial) throw new Error('Todavía no hay un CV oficial');
    return oficial;
  }
  return cvs.obtener(await cvs.resolverId(id));
}

async function main() {
  const [comando, ...resto] = process.argv.slice(2);
  const { posicionales, opciones } = leerArgumentos(resto);
  const [id] = posicionales;

  switch (comando) {
    case 'listar': {
      const todos = await cvs.listar();
      console.log(todos.length ? todos.map(resumen).join('\n') : '(no hay CVs)');
      break;
    }
    case 'ver': {
      const cv = await obtenerPorId(id);
      if (opciones.html) {
        await fs.writeFile(path.resolve(opciones.html), cv.html, 'utf8');
        console.log(`HTML guardado en ${path.resolve(opciones.html)}`);
      }
      const { html, ...meta } = cv; // eslint-disable-line no-unused-vars
      console.log(JSON.stringify({ ...meta, html_bytes: html.length }, null, 2));
      break;
    }
    case 'crear': {
      const cv = await cvs.crear({ ...(await datosDe(opciones)), oficial: opciones.oficial === true });
      console.log(`Creado: ${resumen(cv)}\nid completo: ${cv.id}`);
      break;
    }
    case 'actualizar': {
      if (!id) throw new Error('Falta el id');
      const cv = await cvs.actualizar(await cvs.resolverId(id), await datosDe(opciones));
      console.log(`Actualizado: ${resumen(cv)}`);
      break;
    }
    case 'oficial': {
      const cv = await cvs.marcarOficial(await cvs.resolverId(id));
      console.log(`Ahora es el oficial: ${resumen(cv)}`);
      break;
    }
    case 'duplicar': {
      const cv = await cvs.duplicar(await cvs.resolverId(id));
      console.log(`Copia creada: ${resumen(cv)}\nid completo: ${cv.id}`);
      break;
    }
    case 'borrar': {
      const cv = await cvs.borrar(await cvs.resolverId(id));
      console.log(`Borrado: ${resumen(cv)}`);
      break;
    }
    case 'pdf': {
      const cv = await obtenerPorId(id ?? 'oficial');
      const { htmlAPdf } = await import('../src/lib/cvPdf.js');
      const { conBase, nombreArchivo, URL_PORTAFOLIO } = await import('../src/lib/cvs.js');
      const salida = path.resolve(opciones.salida ?? nombreArchivo(cv, 'pdf'));
      await fs.writeFile(salida, await htmlAPdf(conBase(cv.html, URL_PORTAFOLIO)));
      console.log(`PDF guardado en ${salida}`);
      break;
    }
    default:
      console.log(AYUDA);
      process.exitCode = comando ? 1 : 0;
  }
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
