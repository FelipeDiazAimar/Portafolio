const crypto = require('node:crypto');
const { FDA_PASSWORD } = require('../config/env');

// Sesión del ABM de CVs (/fda): una cookie firmada con HMAC. No hay usuarios: una sola contraseña
// (FDA_PASSWORD). Si cambia la contraseña, todas las sesiones abiertas dejan de valer.
const COOKIE = 'fda_sesion';
const DURACION_MS = 30 * 24 * 60 * 60 * 1000;

const sha = (texto) => crypto.createHash('sha256').update(texto).digest();

function firmar(texto) {
  return crypto.createHmac('sha256', sha(`fda-sesion:${FDA_PASSWORD}`)).update(texto).digest('base64url');
}

function iguales(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function habilitado() {
  return FDA_PASSWORD.length > 0;
}

function passwordCorrecta(intento) {
  if (!habilitado() || typeof intento !== 'string') return false;
  // se comparan los hashes: tiempo constante y sin filtrar el largo
  return crypto.timingSafeEqual(sha(intento), sha(FDA_PASSWORD));
}

function crearToken() {
  const vence = String(Date.now() + DURACION_MS);
  return `${vence}.${firmar(vence)}`;
}

function tokenValido(token) {
  if (!habilitado() || typeof token !== 'string') return false;
  const [vence, firma] = token.split('.');
  if (!vence || !firma || !/^\d+$/.test(vence)) return false;
  return iguales(firma, firmar(vence)) && Number(vence) > Date.now();
}

function leerCookie(req, nombre) {
  for (const parte of (req.headers.cookie ?? '').split(';')) {
    const i = parte.indexOf('=');
    if (i > 0 && parte.slice(0, i).trim() === nombre) return decodeURIComponent(parte.slice(i + 1).trim());
  }
  return null;
}

function enSesion(req) {
  return tokenValido(leerCookie(req, COOKIE));
}

function cookieSesion(token, { produccion }) {
  const maxAge = token ? Math.floor(DURACION_MS / 1000) : 0;
  return `${COOKIE}=${token ?? ''}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${produccion ? '; Secure' : ''}`;
}

// Middleware: sólo pasa con sesión válida.
function exigirSesion(req, res, next) {
  if (!habilitado()) {
    res.status(503).json({ error: 'El ABM no está habilitado: falta FDA_PASSWORD en el servidor.', codigo: 'sin_password' });
    return;
  }
  if (!enSesion(req)) {
    res.status(401).json({ error: 'Sesión vencida o inexistente.', codigo: 'sin_sesion' });
    return;
  }
  next();
}

module.exports = { habilitado, passwordCorrecta, crearToken, enSesion, cookieSesion, exigirSesion };
