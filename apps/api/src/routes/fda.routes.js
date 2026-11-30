const { Router } = require('express');
const { exigirSesion } = require('../lib/fdaAuth');
const c = require('../controllers/fda.controller');
const d = require('../controllers/datos.controller');

const router = Router();

// sesión (pública: es la puerta)
router.get('/sesion', c.estadoSesion);
router.post('/sesion', c.entrar);
router.delete('/sesion', c.salir);

// ABM de CVs (con sesión)
router.get('/cvs', exigirSesion, c.listar);
router.post('/cvs', exigirSesion, c.crear);
router.post('/cvs/restaurar', exigirSesion, c.restaurar); // "Deshacer" tras borrar
router.get('/cvs/:id', exigirSesion, c.obtener);
router.patch('/cvs/:id', exigirSesion, c.actualizar);
router.delete('/cvs/:id', exigirSesion, c.borrar);
router.post('/cvs/:id/duplicar', exigirSesion, c.duplicar);
router.post('/cvs/:id/oficial', exigirSesion, c.oficial);

// ABM de datos personales (con sesión). `/datos/resumen` y `/datos/sembrar` van antes de `/datos/:id`.
router.get('/datos', exigirSesion, d.listarDatos);
router.get('/datos/resumen', exigirSesion, d.resumenDatos);
router.post('/datos/sembrar', exigirSesion, d.sembrarDatos);
router.post('/datos', exigirSesion, d.crearDato);
router.get('/datos/:id', exigirSesion, d.obtenerDato);
router.patch('/datos/:id', exigirSesion, d.actualizarDato);
router.delete('/datos/:id', exigirSesion, d.borrarDato);

// Postulaciones enviadas (con sesión)
router.get('/postulaciones', exigirSesion, d.listarPostulaciones);
router.post('/postulaciones', exigirSesion, d.crearPostulacion);
router.get('/postulaciones/:id', exigirSesion, d.obtenerPostulacion);
router.patch('/postulaciones/:id', exigirSesion, d.actualizarPostulacion);
router.delete('/postulaciones/:id', exigirSesion, d.borrarPostulacion);

module.exports = router;
