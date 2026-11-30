'use client';

import { useEffect } from 'react';

// Embudo de scroll: dentro de esta fracción del alto de pantalla, la sección se centra sola
// tras quedar quieta ese tiempo.
const EMBUDO_FRACCION = 0.45;
const EMBUDO_ESPERA_MS = 220;

// Al pasar por una sección a pantalla completa, si el scroll se detiene cerca de ella, la
// acomoda sola (su borde de arriba con el de la pantalla). No actúa con el dedo apoyado ni
// cuando otra parte de la página pidió no imantar (data-sin-iman en <html>).
// `fraccionAngosta`: en pantallas angostas (celular) puede usarse una zona de atracción más grande,
// porque las secciones son mucho más altas que la pantalla.
// `objetivoY`: en vez del borde de arriba de la sección, una posición de scroll propia (px
// absolutos de la página) a la que asentarse; devuelve null si ahora no hay que imantar.
// `fraccionAlBajar`: zona de atracción más grande SOLO cuando se viene bajando y el destino queda más abajo
// (se está llegando): si el scroll se detiene a media llegada, termina de acomodarse. Al subir o pasado el
// destino rige la zona normal, para no llevar a nadie de vuelta cuando ya se está yendo.
export default function useEmbudo(refSeccion, { fraccionAngosta = EMBUDO_FRACCION, objetivoY = null, fraccionAlBajar = null } = {}) {
  useEffect(() => {
    const seccion = refSeccion.current;
    if (!seccion) return undefined;
    let espera = 0;
    let dedos = 0;
    let ultimoY = window.scrollY;
    let bajando = false;
    const intentar = () => {
      if (dedos > 0 || document.documentElement.dataset.sinIman) return;
      let distancia = seccion.getBoundingClientRect().top;
      if (objetivoY) {
        const destino = objetivoY();
        if (destino === null) return;
        distancia = destino - window.scrollY;
      }
      let fraccion = window.innerWidth < 900 ? fraccionAngosta : EMBUDO_FRACCION;
      if (fraccionAlBajar && bajando && distancia > 0) fraccion = Math.max(fraccion, fraccionAlBajar);
      if (Math.abs(distancia) < 2 || Math.abs(distancia) > window.innerHeight * fraccion) return;
      window.scrollTo({ top: window.scrollY + distancia, behavior: 'smooth' });
    };
    const alScroll = () => {
      const y = window.scrollY;
      if (y !== ultimoY) {
        bajando = y > ultimoY;
        ultimoY = y;
      }
      clearTimeout(espera);
      espera = setTimeout(intentar, EMBUDO_ESPERA_MS);
    };
    const alTocar = (evento) => {
      dedos = evento.touches.length;
      if (!dedos) alScroll();
    };
    window.addEventListener('scroll', alScroll, { passive: true });
    window.addEventListener('touchstart', alTocar, { passive: true });
    window.addEventListener('touchend', alTocar, { passive: true });
    window.addEventListener('touchcancel', alTocar, { passive: true });
    return () => {
      clearTimeout(espera);
      window.removeEventListener('scroll', alScroll);
      window.removeEventListener('touchstart', alTocar);
      window.removeEventListener('touchend', alTocar);
      window.removeEventListener('touchcancel', alTocar);
    };
  }, [refSeccion, fraccionAngosta, objetivoY, fraccionAlBajar]);
}
