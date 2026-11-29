// HTML → PDF con Chromium sin interfaz. En Vercel usa @sparticuz/chromium (build para funciones
// serverless); en la compu usa el Chrome instalado (o el de CHROME_PATH).
import { existsSync } from 'node:fs';
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

const CHROMES_LOCALES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

async function lanzar() {
  const enNube = Boolean(process.env.VERCEL || process.env.AWS_EXECUTION_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME);
  if (enNube) {
    return puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: 'shell' });
  }
  const executablePath = CHROMES_LOCALES.find((ruta) => existsSync(ruta));
  if (!executablePath) throw new Error('No encontré Chrome para generar el PDF: instalalo o definí CHROME_PATH.');
  return puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
}

// `html` tiene que ser un documento completo con rutas absolutas (ver conBase en lib/cvs.js).
// Devuelve un Buffer con el PDF: una página A4 (la hoja del CV ya mide A4 exacto).
export async function htmlAPdf(html) {
  const navegador = await lanzar();
  try {
    const pagina = await navegador.newPage();
    await pagina.emulateMediaType('print');
    // networkidle2: espera la foto y las fuentes de Google; si tardan, sigue con lo que haya
    await pagina.setContent(html, { waitUntil: 'networkidle2', timeout: 25000 }).catch(() => {});
    await pagina.evaluate(() => document.fonts?.ready).catch(() => {});
    const pdf = await pagina.pdf({ preferCSSPageSize: true, printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
    return Buffer.from(pdf);
  } finally {
    await navegador.close();
  }
}
