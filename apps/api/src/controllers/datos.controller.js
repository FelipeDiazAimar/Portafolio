const datos = require('../services/datos.service');
const postulaciones = require('../services/postulaciones.service');

// Datos personales y postulaciones del ABM /fda. Todas las rutas pasan por `exigirSesion` (ver fda.routes.js).
const envolver = (fn) => async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

// ── datos personales ──
const listarDatos = envolver(async (req, res) => {
  const { categoria, pendientes, q } = req.query;
  res.json({
    datos: await datos.listar({ categoria, pendientes: pendientes === '1' || pendientes === 'true', q }),
    categorias: datos.CATEGORIAS,
    tipos: datos.TIPOS,
  });
});
const resumenDatos = envolver(async (req, res) => res.json(await datos.resumen()));
const obtenerDato = envolver(async (req, res) => res.json(await datos.obtener(req.params.id)));
const crearDato = envolver(async (req, res) => res.status(201).json(await datos.crear({ origen: 'felipe', ...req.body })));
const actualizarDato = envolver(async (req, res) => res.json(await datos.actualizar(req.params.id, req.body)));
const borrarDato = envolver(async (req, res) => {
  await datos.borrar(req.params.id);
  res.json({ ok: true });
});
const sembrarDatos = envolver(async (req, res) => res.json(await datos.sembrar()));

// ── postulaciones ──
const listarPostulaciones = envolver(async (req, res) => {
  const { q, estado, via, desde, hasta, limite } = req.query;
  res.json({
    postulaciones: await postulaciones.listar({ q, estado, via, desde, hasta, limite }),
    resumen: await postulaciones.resumen(),
    estados: postulaciones.ESTADOS,
    vias: postulaciones.VIAS,
  });
});
const obtenerPostulacion = envolver(async (req, res) => res.json(await postulaciones.obtener(req.params.id)));
const crearPostulacion = envolver(async (req, res) => res.status(201).json(await postulaciones.crear(req.body, { forzar: req.query.forzar === '1' })));
const actualizarPostulacion = envolver(async (req, res) => res.json(await postulaciones.actualizar(req.params.id, req.body)));
const borrarPostulacion = envolver(async (req, res) => {
  await postulaciones.borrar(req.params.id);
  res.json({ ok: true });
});

module.exports = {
  listarDatos, resumenDatos, obtenerDato, crearDato, actualizarDato, borrarDato, sembrarDatos,
  listarPostulaciones, obtenerPostulacion, crearPostulacion, actualizarPostulacion, borrarPostulacion,
};
