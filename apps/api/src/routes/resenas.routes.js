const { Router } = require('express');
const { getResenas, postResena } = require('../controllers/resenas.controller');

const router = Router();
router.get('/', getResenas);
router.post('/', postResena);

module.exports = router;
