// Mide si el texto de un CV ATS entra en la hoja (A4 fija). Uso desde la raíz del repo:
//   node apps/web/scripts/cv-ats/caben.mjs cv-ats-es.html cv-ats-en.html
// Imprime el margen inferior en pt: negativo = NO CABE (acortar textos); ~15 a 40 pt = cómodo.
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aca = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aca, '..', '..');
const require = createRequire(path.join(raiz, 'package.json'));
const puppeteer = require('puppeteer-core');
const carpetaCvs = path.join(raiz, 'src', 'data', 'cvs');
// Chrome instalado (o CHROME_PATH)
const chrome = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const b = await puppeteer.launch({ executablePath: chrome, headless: true });
for (const f of process.argv.slice(2)) {
  const p = await b.newPage();
  await p.setViewport({ width: 900, height: 1200 });
  await p.goto('file:///' + path.join(carpetaCvs, f).replace(/\\/g, '/'), { waitUntil: 'networkidle2', timeout: 60000 });
  await p.evaluate(() => document.fonts.ready);
  const r = await p.evaluate(() => {
    const h = document.querySelector('.hoja');
    const ultimo = [...h.children].at(-1);
    const caja = h.getBoundingClientRect();
    const fin = ultimo.getBoundingClientRect().bottom - caja.top;
    const pad = parseFloat(getComputedStyle(h).paddingBottom);
    return { alto: Math.round(caja.height * 0.75 * 10) / 10, finContenidoPt: Math.round(fin * 0.75 * 10) / 10, margenInferiorPt: Math.round((caja.height - fin) * 0.75 * 10) / 10, padInfPt: Math.round(pad * 0.75 * 10) / 10 };
  });
  console.log(f, JSON.stringify(r), r.margenInferiorPt >= 0 ? 'CABE' : 'NO CABE');
  await p.close();
}
await b.close();
