const auth = require('../lib/fdaAuth');
const cvs = require('../services/cvs.service');

// Freno simple por IP para el login (en memoria: frena un bucle, no es un rate limit real).
const VENTANA_MS = 10 * 60_000;
const MAXIMO_INTENTOS = 10;
const intentos = new Map();

function permitido(ip) {
  const ahora = Date.now();
  const recientes = (intentos.get(ip) ?? []).filter((t) => ahora - t < VENTANA_MS);
  if (recientes.length >= MAXIMO_INTENTOS) return false;
  recientes.push(ahora);
  intentos.set(ip, recientes);
  return true;
}

const produccion = () => process.env.NODE_ENV === 'production';

function estadoSesion(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json({ habilitado: auth.habilitado(), sesion: auth.enSesion(req) });
}

function entrar(req, res) {
  res.set('Cache-Control', 'no-store');
  if (!auth.habilitado()) {
    res.status(503).json({ error: 'El ABM no está habilitado: falta FDA_PASSWORD en el servidor.', codigo: 'sin_password' });
    return;
  }
  if (!permitido(req.ip ?? 'sin-ip')) {
    res.status(429).json({ error: 'Demasiados intentos: probá en unos minutos.' });
    return;
  }
  if (!auth.passwordCorrecta(req.body?.password)) {
    res.status(401).json({ error: 'Contraseña incorrecta.' });
    return;
  }
  res.set('Set-Cookie', auth.cookieSesion(auth.crearToken(), { produccion: produccion() }));
  res.json({ sesion: true });
}

function salir(req, res) {
  res.set('Cache-Control', 'no-store');
  res.set('Set-Cookie', auth.cookieSesion(null, { produccion: produccion() }));
  res.json({ sesion: false });
}

// Todos los handlers de CVs pasan por `exigirSesion` (ver las rutas) y no se cachean.
const envolver = (fn) => async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

const listar = envolver(async (req, res) => res.json(await cvs.listar()));
const obtener = envolver(async (req, res) => res.json(await cvs.obtener(req.params.id)));
const crear = envolver(async (req, res) => res.status(201).json(await cvs.crear(req.body)));
const actualizar = envolver(async (req, res) => res.json(await cvs.actualizar(req.params.id, req.body)));
const borrar = envolver(async (req, res) => {
  await cvs.borrar(req.params.id);
  res.json({ ok: true });
});
const restaurar = envolver(async (req, res) => res.status(201).json(await cvs.restaurar(req.body)));
const duplicar = envolver(async (req, res) => res.status(201).json(await cvs.duplicar(req.params.id)));
const oficial = envolver(async (req, res) => res.json(await cvs.marcarOficial(req.params.id)));

module.exports = { estadoSesion, entrar, salir, listar, obtener, crear, actualizar, borrar, restaurar, duplicar, oficial };
