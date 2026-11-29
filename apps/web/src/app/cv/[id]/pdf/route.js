// GET /cv/<id|oficial>/pdf — el CV como PDF (se baja con el nombre CV-Felipe-Diaz-Aimar[-empresa].pdf).
// `?ver` lo muestra en el navegador en vez de bajarlo. El PDF sale del mismo HTML que se ve en /cv/<id>.
import { buscarCv, cabecerasCv, esOficial, origenDe } from '@/lib/cvServidor.js';
import { conBase, nombreArchivo } from '@/lib/cvs.js';
import { htmlAPdf } from '@/lib/cvPdf.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(pedido, { params }) {
  const { id } = await params;
  let cv;
  try {
    cv = await buscarCv(id);
  } catch (err) {
    return new Response(err.message, { status: err.status ?? 502 });
  }
  if (!cv) return new Response('CV no encontrado', { status: 404 });

  const ver = new URL(pedido.url).searchParams.has('ver');
  try {
    const pdf = await htmlAPdf(conBase(cv.html, origenDe(pedido)));
    return new Response(pdf, {
      headers: cabecerasCv({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${ver ? 'inline' : 'attachment'}; filename="${nombreArchivo(cv, 'pdf')}"`,
        // el oficial lo baja cualquiera desde el portafolio: se cachea un rato en el CDN
        'Cache-Control': esOficial(id) ? 'public, max-age=0, s-maxage=120, stale-while-revalidate=600' : 'no-store',
      }),
    });
  } catch (err) {
    console.error('[cv] no se pudo generar el PDF:', err);
    // el botón "Descargar CV" del portafolio no puede quedar roto: se entrega el PDF de respaldo
    if (esOficial(id)) return Response.redirect(new URL('/cv-assets/respaldo.pdf', pedido.url), 302);
    return new Response(`No se pudo generar el PDF: ${err.message}`, { status: 500 });
  }
}
