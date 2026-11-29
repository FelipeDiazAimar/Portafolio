// GET /cv/<id|oficial> — el CV como página HTML (se ve en el navegador). `?descargar` lo baja como archivo .html.
import { buscarCv, cabecerasCv, origenDe } from '@/lib/cvServidor.js';
import { conBase, nombreArchivo } from '@/lib/cvs.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(pedido, { params }) {
  const { id } = await params;
  let cv;
  try {
    cv = await buscarCv(id);
  } catch (err) {
    return new Response(err.message, { status: err.status ?? 502 });
  }
  if (!cv) return new Response('CV no encontrado', { status: 404 });

  const descargar = new URL(pedido.url).searchParams.has('descargar');
  const cuerpo = descargar ? conBase(cv.html, origenDe(pedido)) : cv.html;
  return new Response(cuerpo, {
    headers: cabecerasCv({
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      ...(descargar ? { 'Content-Disposition': `attachment; filename="${nombreArchivo(cv, 'html')}"` } : {}),
    }),
  });
}
