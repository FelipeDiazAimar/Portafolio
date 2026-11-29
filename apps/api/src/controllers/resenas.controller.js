const { leerResumen, guardarNota } = require('../services/resenas.service');

// Freno simple por IP para el voto (en memoria: alcanza para frenar un bucle, no es un rate limit real).
const VENTANA_MS = 60_000;
const MAXIMO_POR_VENTANA = 20;
const votos = new Map();

function permitido(ip) {
  const ahora = Date.now();
  const recientes = (votos.get(ip) ?? []).filter((t) => ahora - t < VENTANA_MS);
  if (recientes.length >= MAXIMO_POR_VENTANA) return false;
  recientes.push(ahora);
  votos.set(ip, recientes);
  return true;
}

async function getResenas(req, res, next) {
  try {
    res.set('Cache-Control', 'no-store');
    res.json(await leerResumen());
  } catch (err) {
    next(err);
  }
}

async function postResena(req, res, next) {
  try {
    if (!permitido(req.ip ?? 'sin-ip')) {
      res.status(429).json({ error: 'Demasiadas notas seguidas: probá en un minuto.' });
      return;
    }
    res.set('Cache-Control', 'no-store');
    res.status(201).json(await guardarNota(req.body));
  } catch (err) {
    next(err);
  }
}

module.exports = { getResenas, postResena };
