'use client';

// Pausa las animaciones CSS de las secciones que están fuera de la pantalla. Una animación CSS que
// no corre en el compositor (brillos de los skeletons, barridos, las ilustraciones SVG...) obliga al
// navegador a recalcular estilos en cada cuadro aunque no se vea, y cada lectura del scroll (líneas,
// ScrollTrigger, carruseles) pagaba ese recálculo: ~20 % del hilo principal al scrollear. Fuera de
// vista no se nota la pausa; al volver siguen donde estaban.
//
// No toca las secciones (son de React: marcarlas con un atributo antes de que se hidrataran hacía
// que React avisara de una diferencia con el HTML del servidor). Escribe su propia etiqueta <style>
// con una regla por id de sección.
import { useEffect } from 'react';

// un poco antes de entrar ya se reanudan (así no se ve nada quieto al aparecer)
const MARGEN = '35% 0px';

export default function PausaFueraDeVista() {
  useEffect(() => {
    const main = document.querySelector('main');
    if (!main || typeof IntersectionObserver === 'undefined') return undefined;
    const estilo = document.createElement('style');
    estilo.dataset.pausaFueraDeVista = '';
    document.head.appendChild(estilo);
    const fuera = new Set(); // ids de las secciones fuera de pantalla
    let pendiente = 0;
    const escribir = () => {
      pendiente = 0;
      const ids = [...fuera].map((id) => CSS.escape(id));
      estilo.textContent = ids.length ? `${ids.map((id) => `#${id} *, #${id} *::before, #${id} *::after`).join(', ')} { animation-play-state: paused !important; }` : '';
    };
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) fuera.delete(e.target.id);
          else fuera.add(e.target.id);
        }
        if (!pendiente) pendiente = requestAnimationFrame(escribir);
      },
      { rootMargin: MARGEN },
    );
    const observados = new Set();
    // las secciones de la página con id (sólo las de primer nivel: una sección dentro de otra ya
    // queda cubierta por la de afuera) y el pie
    const observar = () => {
      for (const n of [...main.querySelectorAll('section[id]'), document.getElementById('pie')]) {
        if (!n || observados.has(n)) continue;
        if (n.parentElement?.closest('section[id]')) continue;
        observados.add(n);
        observador.observe(n);
      }
    };
    observar();
    // las secciones que llegan después (carga diferida) también se observan
    // (con espera: hay partes de la página que agregan nodos seguido)
    let espera = 0;
    const mutaciones = new MutationObserver(() => {
      clearTimeout(espera);
      espera = setTimeout(observar, 250);
    });
    mutaciones.observe(main, { childList: true, subtree: true });
    return () => {
      observador.disconnect();
      mutaciones.disconnect();
      cancelAnimationFrame(pendiente);
      clearTimeout(espera);
      estilo.remove();
    };
  }, []);
  return null;
}
