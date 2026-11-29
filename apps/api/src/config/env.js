const path = require('node:path');

require('dotenv').config();
// La web monta esta API dentro de Next (pages/api/[...path].js), que corre desde apps/web: ahí el
// .env de arriba no es el de la API. Se lee también el de apps/api (no pisa lo ya definido).
// (dentro del bundle de Next, __dirname no es la carpeta real: se prueba también desde apps/web)
for (const ruta of [path.join(__dirname, '..', '..', '.env'), path.resolve(process.cwd(), '..', 'api', '.env')]) {
  require('dotenv').config({ path: ruta, quiet: true });
}

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

module.exports = {
  PORT: process.env.PORT || 4000,
  SUPABASE_URL: process.env.SUPABASE_URL || '',
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  // contraseña del ABM de CVs (/fda); sin ella el login queda deshabilitado
  FDA_PASSWORD: process.env.FDA_PASSWORD || '',
  CONTACT_EMAIL_TO: process.env.CONTACT_EMAIL_TO || '',
  ALLOWED_ORIGINS,
};
