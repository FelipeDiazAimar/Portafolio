const { Router } = require('express');
const { exigirSesion } = require('../lib/fdaAuth');
const c = require('../controllers/fda.controller');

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

module.exports = router;
