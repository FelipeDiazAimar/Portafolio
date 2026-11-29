const cors = require('cors');
const { ALLOWED_ORIGINS } = require('../config/env');

// El propio sitio siempre puede: la web monta esta API en su mismo dominio (pages/api), y el navegador
// manda `Origin` también en los POST al mismo dominio. Sin esto, en Vercel (y en cada preview, con su
// URL propia) guardar una nota fallaba si el dominio no estaba en ALLOWED_ORIGINS. Esa lista queda
// para orígenes de AFUERA (otra app que consuma la API).
function mismoSitio(origen, host) {
  try {
    return Boolean(host) && new URL(origen).host === host;
  } catch {
    return false;
  }
}

module.exports = cors((req, callback) => {
  const origen = req.headers.origin;
  const permitido = !origen || mismoSitio(origen, req.headers['x-forwarded-host'] ?? req.headers.host) || ALLOWED_ORIGINS.includes(origen);
  if (permitido) {
    callback(null, { origin: true });
    return;
  }
  callback(new Error(`Origen no permitido por CORS: ${origen}`));
});
