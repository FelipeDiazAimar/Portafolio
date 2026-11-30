// CLI para que los agentes (y vos) registren y consulten las POSTULACIONES del ABM /postulaciones sin pasar por el navegador.
// Habla directo con Supabase (usa apps/api/.env). Uso: node apps/web/scripts/postulaciones.mjs <comando> …  (ver docs/DATOS-Y-POSTULACIONES.md)
import { createRequire } from 'node:module';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const postulaciones = require('../../api/src/services/postulaciones.service.js');
const datosPersonales = require('../../api/src/services/datos.service.js');

const AYUDA = `Postulaciones del ABM /postulaciones

  existe --empresa "…" [--cargo "…"]   ¿ya se postuló? Usarlo ANTES de abrir una oferta (código de salida 0 = ya existe, 1 = no)
  registrar --cargo "…" --empresa "…" [opciones]    registra una postulación recién enviada (solo si viste la confirmación)
  listar [--hoy] [--estado x] [--via x] [--q texto] [--limite n]
  ver <id>                              datos completos (el id acepta los primeros caracteres)
  actualizar <id> [opciones]            por ejemplo --estado entrevista, o completar --descripcion / --requisitos
  borrar <id>
  resumen                               totales por estado y vía
  importar <reporte.md|archivo.json>    carga lo que dejó un agente en su reporte (bloque json con "postulaciones" y "datos_pendientes")
  sembrar                               carga las postulaciones del 2026-11-29 que se enviaron antes de existir esta tabla

Opciones (registrar / actualizar):
  --fecha AAAA-MM-DD[THH:MM]           cuándo se envió, hora de Argentina (por defecto: ahora)
  --descripcion <archivo|texto>        descripción de la oferta   --requisitos <archivo|texto>   requisitos pedidos
  --url "https://…"                    link a la oferta           --plataforma "Lever"  (LinkedIn Easy Apply, Ashby, Greenhouse…)
  --via easy_apply|externa|otra        --modalidad remoto|hibrido|presencial   --ubicacion "…"
  --cv es|en   --cv-id <uuid>          qué CV se mandó            --agente "opencode 13"   --confirmacion "Application submitted!"
  --estado ${postulaciones.ESTADOS.join('|')}
  --notas <archivo|texto>              respuestas dudosas, cosas a revisar
  --forzar                             registrar aunque ya exista la misma empresa y cargo`;

const BANDERAS = new Set(['hoy', 'forzar']);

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
    if (BANDERAS.has(nombre)) opciones[nombre] = true;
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

const corto = (t, n = 60) => (t.length > n ? `${t.replace(/\s+/g, ' ').slice(0, n - 1)}…` : t.replace(/\s+/g, ' '));
const cuando = (iso) => new Date(iso).toLocaleString('es-AR', { timeZone: 'America/Argentina/Cordoba', dateStyle: 'short', timeStyle: 'short' });
const linea = (p) => `${p.id.replace(/-/g, '').slice(0, 8)}  ${cuando(p.enviada_en).padEnd(17)} ${p.estado.padEnd(13)} ${corto(p.empresa || '—', 24).padEnd(24)} ${corto(p.cargo, 50)}`;

async function datosDesdeOpciones(opciones) {
  const d = {};
  const directos = { cargo: 'cargo', empresa: 'empresa', url: 'url_oferta', plataforma: 'plataforma', via: 'via', modalidad: 'modalidad', ubicacion: 'ubicacion', agente: 'agente', confirmacion: 'confirmacion', estado: 'estado', 'cv-id': 'cv_id', cv: 'cv_idioma' };
  for (const [opcion, campo] of Object.entries(directos)) if (opciones[opcion] !== undefined) d[campo] = opciones[opcion];
  if (opciones.fecha !== undefined) d.enviada_en = opciones.fecha;
  for (const opcion of ['descripcion', 'requisitos', 'notas']) if (opciones[opcion] !== undefined) d[opcion] = await textoOArchivo(opciones[opcion]);
  return d;
}

async function principal() {
  const [comando, ...resto] = process.argv.slice(2);
  const { posicionales, opciones } = leerArgumentos(resto);

  if (!comando || comando === 'ayuda' || comando === '--help') {
    console.log(AYUDA);
    return;
  }

  if (comando === 'existe') {
    const coinciden = await postulaciones.existe({ empresa: opciones.empresa, cargo: opciones.cargo });
    if (coinciden.length) {
      for (const p of coinciden) console.log(`YA POSTULADA: ${linea(p)}`);
      process.exitCode = 0;
    } else {
      console.log('NO: todavía no hay postulación a esa empresa/cargo.');
      process.exitCode = 1;
    }
    return;
  }

  if (comando === 'registrar') {
    const d = await datosDesdeOpciones(opciones);
    try {
      const p = await postulaciones.crear(d, { forzar: Boolean(opciones.forzar) });
      console.log(`Registrada: ${linea(p)}`);
    } catch (err) {
      if (err.codigo === 'duplicada') {
        console.log(`DUPLICADA: ${err.message}`);
        process.exitCode = 2;
        return;
      }
      throw err;
    }
    return;
  }

  if (comando === 'listar') {
    const filas = await postulaciones.listar({ q: opciones.q, estado: opciones.estado, via: opciones.via, limite: opciones.limite });
    const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Cordoba' });
    const visibles = opciones.hoy ? filas.filter((p) => new Date(p.enviada_en).toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Cordoba' }) === hoy) : filas;
    for (const p of visibles) console.log(linea(p));
    console.log(`\n${visibles.length} postulación(es)`);
    return;
  }

  if (comando === 'ver') {
    const id = await postulaciones.resolverId(posicionales[0]);
    console.log(JSON.stringify(await postulaciones.obtener(id), null, 2));
    return;
  }

  if (comando === 'actualizar') {
    const id = await postulaciones.resolverId(posicionales[0]);
    const p = await postulaciones.actualizar(id, await datosDesdeOpciones(opciones));
    console.log(`Actualizada: ${linea(p)}`);
    return;
  }

  if (comando === 'borrar') {
    const id = await postulaciones.resolverId(posicionales[0]);
    const p = await postulaciones.borrar(id);
    console.log(`Borrada: ${linea(p)}`);
    return;
  }

  if (comando === 'resumen') {
    const r = await postulaciones.resumen();
    console.log(`${r.total} postulaciones (${r.hoy} hoy).`);
    console.log(`Por estado: ${Object.entries(r.porEstado).map(([k, v]) => `${k} ${v}`).join(', ') || '—'}`);
    console.log(`Por vía: ${Object.entries(r.porVia).map(([k, v]) => `${k} ${v}`).join(', ') || '—'}`);
    return;
  }

  if (comando === 'importar') {
    const archivo = posicionales[0];
    if (!archivo) throw new Error('Uso: importar <reporte.md|archivo.json>');
    const texto = await fs.readFile(path.resolve(archivo), 'utf8');
    // un reporte .md trae el JSON dentro de un bloque ```json; un .json se lee entero
    const bloques = /\.json$/i.test(archivo) ? [texto] : [...texto.matchAll(/```json\s*([\s\S]*?)```/g)].map((m) => m[1]);
    if (!bloques.length) throw new Error('No encontré ningún bloque ```json en ese archivo');
    const agente = opciones.agente ?? path.basename(archivo).replace(/\.[^.]+$/, '').replace(/^reporte-/, '').replace(/-/g, ' ');
    let creadas = 0;
    let repetidas = 0;
    let completadas = 0;
    let pendientes = 0;
    for (const bloque of bloques) {
      const contenido = JSON.parse(bloque);
      const lista = Array.isArray(contenido) ? contenido : (contenido.postulaciones ?? []);
      for (const item of lista) {
        try {
          await postulaciones.crear({ agente, estado: 'enviada', ...item });
          creadas += 1;
        } catch (err) {
          if (err.codigo === 'duplicada') {
            repetidas += 1;
            // el registro ya existía: se le completan los campos que tenga vacíos con lo que trae el reporte
            const vacios = {};
            for (const campo of ['descripcion', 'requisitos', 'url_oferta', 'ubicacion', 'plataforma']) {
              if (!err.existente[campo] && item[campo]) vacios[campo] = item[campo];
            }
            if (Object.keys(vacios).length) {
              await postulaciones.actualizar(err.existente.id, vacios);
              completadas += 1;
            }
          } else throw new Error(`${item.empresa ?? '?'} / ${item.cargo ?? '?'}: ${err.message}`);
        }
      }
      for (const pregunta of contenido.datos_pendientes ?? []) {
        const r = await datosPersonales.pedir(String(pregunta));
        if (r.estado === 'pendiente') pendientes += 1;
      }
    }
    console.log(`Importado de ${path.basename(archivo)}: ${creadas} postulaciones nuevas, ${repetidas} ya registradas (${completadas} completadas con descripción o requisitos), ${pendientes} dato(s) pendiente(s) para completar en /datos.`);
    return;
  }

  if (comando === 'sembrar') {
    // lista local (no se sube al repo público: tiene el historial de empresas y notas personales)
    let INICIALES;
    try {
      ({ INICIALES } = require('../../api/src/data/postulacionesIniciales.js'));
    } catch (err) {
      if (err.code === 'MODULE_NOT_FOUND') throw new Error('Falta apps/api/src/data/postulacionesIniciales.js (lista local, no versionada).');
      throw err;
    }
    let creadas = 0;
    let repetidas = 0;
    for (const inicial of INICIALES) {
      try {
        await postulaciones.crear(inicial);
        creadas += 1;
      } catch (err) {
        if (err.codigo === 'duplicada') repetidas += 1;
        else throw err;
      }
    }
    console.log(`Postulaciones iniciales: ${creadas} creadas, ${repetidas} ya estaban (de ${INICIALES.length}).`);
    return;
  }

  throw new Error(`Comando desconocido: ${comando}\n\n${AYUDA}`);
}

principal().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exitCode = 1;
});
