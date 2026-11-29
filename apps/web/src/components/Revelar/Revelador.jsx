'use client';

// Apariciones atadas al scroll en todo el sitio. Nada corre por tiempo: cada elemento marcado con
// `data-revelar` se construye mientras entra en pantalla y se deconstruye al volver (scrub), y si
// lleva `data-revelar-salida` también se desarma al irse por arriba.
//
// Modos (`data-revelar`):
//   letras | palabras  sube cada unidad de un <TextoPartido> desde su máscara, escalonadas
//   subir              sube, aparece y se enfoca
//   tarjeta            se abre con un recorte redondeado y crece un poco
//   media              recorte de abajo hacia arriba + la imagen/video de adentro se desinfla
//   linea              se traza de izquierda a derecha (divisores, reglas)
//   grupo              sus hijos (o los `[data-revelar-hijo]`) suben escalonados
// Opciones:
//   data-revelar-en="seccion"  el disparador es la <section> que lo contiene (contenido sticky)
//   data-revelar-desde / -hasta  inicio y fin del tramo (sintaxis de ScrollTrigger)
//   data-revelar-salida        se desarma al salir por arriba (sube y se desvanece)
//   data-parallax="0.12"       desplazamiento vertical mientras cruza la pantalla (fracción)
//
// Además escribe `--ola` (−1..1) en <html> con la velocidad del scroll: `[data-ola]` se inclina y
// estira un poco en un scroll rápido (el "wave" de las imágenes de Lusion).
import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { alCuadro, movimientoReducido } from '@/lib/movimiento.js';
import { alHidratarPagina } from '@/lib/hidratacion.js';

gsap.registerPlugin(ScrollTrigger);

const SCRUB = 0.7;

function disparador(el) {
  if (el.dataset.revelarEn === 'seccion') return el.closest('section') ?? el;
  return el;
}

function rango(el, enSeccion) {
  return {
    start: el.dataset.revelarDesde || (enSeccion ? 'top 80%' : 'top 94%'),
    end: el.dataset.revelarHasta || (enSeccion ? 'top 10%' : 'top 58%'),
  };
}

function armar(el) {
  const modo = el.dataset.revelar;
  const enSeccion = el.dataset.revelarEn === 'seccion';
  const trigger = disparador(el);
  const { start, end } = rango(el, enSeccion);
  const st = { trigger, start, end, scrub: SCRUB, invalidateOnRefresh: true };
  const animaciones = [];

  if (modo === 'letras' || modo === 'palabras') {
    const unidades = el.querySelectorAll('.rv-i');
    if (unidades.length) {
      animaciones.push(
        gsap.fromTo(
          unidades,
          { yPercent: 118, rotate: modo === 'letras' ? 9 : 4, opacity: 0.001 },
          {
            yPercent: 0,
            rotate: 0,
            opacity: 1,
            ease: 'power3.out',
            stagger: { amount: modo === 'letras' ? 0.55 : 0.4 },
            scrollTrigger: st,
          }
        )
      );
    }
  } else if (modo === 'subir') {
    el.classList.add('rv');
    animaciones.push(gsap.fromTo(el, { '--rv-y': '56px', opacity: 0 }, { '--rv-y': '0px', opacity: 1, ease: 'power2.out', scrollTrigger: st }));
  } else if (modo === 'tarjeta') {
    el.classList.add('rv');
    animaciones.push(
      gsap.fromTo(
        el,
        { clipPath: 'inset(18% 10% 18% 10% round 32px)', '--rv-e': 0.9, '--rv-y': '70px', opacity: 0.15 },
        { clipPath: 'inset(0% 0% 0% 0% round 0px)', '--rv-e': 1, '--rv-y': '0px', opacity: 1, ease: 'power3.out', scrollTrigger: st }
      )
    );
  } else if (modo === 'media') {
    const interior = el.querySelector('img, video, canvas, [data-revelar-interior]');
    animaciones.push(gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power3.inOut', scrollTrigger: st }));
    if (interior) {
      interior.classList.add('rv');
      animaciones.push(gsap.fromTo(interior, { '--rv-e': 1.35 }, { '--rv-e': 1, ease: 'power3.out', scrollTrigger: { ...st } }));
    }
  } else if (modo === 'linea') {
    el.classList.add('rv');
    animaciones.push(gsap.fromTo(el, { '--rv-sx': 0 }, { '--rv-sx': 1, ease: 'power2.inOut', scrollTrigger: st }));
  } else if (modo === 'grupo') {
    const marcados = el.querySelectorAll('[data-revelar-hijo]');
    const hijos = [...(marcados.length ? marcados : el.children)];
    if (hijos.length) {
      hijos.forEach((h) => h.classList.add('rv'));
      animaciones.push(
        gsap.fromTo(hijos, { '--rv-y': '44px', opacity: 0 }, { '--rv-y': '0px', opacity: 1, ease: 'power2.out', stagger: { amount: 0.45 }, scrollTrigger: st })
      );
    }
  }

  if (el.dataset.revelarSalida !== undefined) {
    // Se desarma al irse: sube, se achica y (si la entrada no maneja su opacidad) se desvanece.
    // Todo va en variables que se componen en CSS (.rv, ver globals.css): no pisa el transform
    // propio del elemento ni el de la entrada.
    const seccion = el.closest('section') ?? el;
    const propia = modo === 'subir' || modo === 'tarjeta';
    el.classList.add('rv');
    animaciones.push(
      gsap.fromTo(
        el,
        { '--rv-s': 0, ...(propia ? {} : { opacity: 1 }) },
        {
          '--rv-s': 1,
          ...(propia ? {} : { opacity: 0 }),
          ease: 'power1.in',
          immediateRender: false,
          scrollTrigger: { trigger: seccion, start: 'bottom 70%', end: 'bottom 12%', scrub: SCRUB, invalidateOnRefresh: true },
        }
      )
    );
  }

  if (el.dataset.parallax) {
    const k = parseFloat(el.dataset.parallax) || 0.1;
    const objetivo = el.querySelector('img, video, [data-revelar-interior]') ?? el;
    objetivo.classList.add('rv');
    animaciones.push(
      gsap.fromTo(
        objetivo,
        { '--rv-p': `${-k * 100}%` },
        { '--rv-p': `${k * 100}%`, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }
      )
    );
  }

  return animaciones;
}

export default function Revelador() {
  useEffect(() => {
    // espera a que la página termine de hidratarse: si marcaba los elementos antes (clase rv,
    // estilos iniciales), React encontraba atributos que el servidor no mandó (ver lib/hidratacion.js)
    let limpiar = () => {};
    const cancelar = alHidratarPagina(() => {
      limpiar = iniciarRevelador();
    });
    return () => {
      cancelar();
      limpiar();
    };
  }, []);
  return null;
}

// ¿React ya hidrató este nodo y lo confirmó? Al hidratar le agrega su fibra como propiedad propia, pero
// eso solo no alcanza: si un intento de hidratación se interrumpe (llega una actualización a mitad de
// camino) React lo descarta y lo repite, y el nodo queda con la fibra del intento descartado. Marcarlo
// ahí (clase rv, estilos) hacía que el intento siguiente avisara una diferencia con el HTML. Se exige
// que la fibra (o su alternativa) cuelgue del árbol que React ya confirmó (root.current).
function enArbolConfirmado(fibra) {
  if (!fibra) return false;
  let nodo = fibra;
  while (nodo.return) nodo = nodo.return;
  return nodo.tag === 3 && nodo.stateNode?.current === nodo;
}

function hidratado(el) {
  const clave = Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
  if (!clave) return false;
  const fibra = el[clave];
  return enArbolConfirmado(fibra) || enArbolConfirmado(fibra.alternate);
}

function iniciarRevelador() {
  if (movimientoReducido()) {
    document.documentElement.classList.add('rv-quieto');
    return () => document.documentElement.classList.remove('rv-quieto');
  }
  const vivos = new Map(); // elemento → animaciones
  const vistos = new Map(); // elemento todavía sin hidratar → cuándo se lo vio por primera vez
  let olas = []; // los [data-ola] (los arma escanear)
  let espera = 0;

  const escanear = () => {
    espera = 0;
    let cambios = false;
    vivos.forEach((anims, el) => {
      if (!el.isConnected) {
        anims.forEach((a) => {
          a.scrollTrigger?.kill();
          a.kill();
        });
        vivos.delete(el);
        cambios = true;
      }
    });
    let faltan = false;
    const ahora = performance.now();
    document.querySelectorAll('[data-revelar], [data-parallax]').forEach((el) => {
      if (vivos.has(el)) return;
      // sólo lo que React ya hidrató: las secciones de carga diferida se hidratan más tarde, y
      // marcarlas antes (clase rv, estilos iniciales) hacía que React avisara de una diferencia con
      // el HTML del servidor. Todo lo marcado es de React: se espera lo que haga falta (en desarrollo,
      // entrando directo a /#habilidades, la hidratación tardaba más de 5 s y el respaldo de 5 s la
      // pisaba). Sólo un nodo huérfano de verdad se arma igual, al minuto.
      if (!hidratado(el)) {
        if (!vistos.has(el)) vistos.set(el, ahora);
        if (ahora - vistos.get(el) < 60000) {
          faltan = true;
          return;
        }
      }
      vistos.delete(el);
      vivos.set(el, armar(el));
      cambios = true;
    });
    // (también sólo los hidratados: el estilo --ola en uno sin hidratar era otra diferencia)
    olas = [...document.querySelectorAll('[data-ola]')].filter(hidratado);
    if (olas.length < document.querySelectorAll('[data-ola]').length) faltan = true;
    if (cambios) ScrollTrigger.refresh();
    // hidratar no cambia el DOM (no avisa el MutationObserver): se vuelve a mirar en un rato
    if (faltan) pedir();
  };
  const pedir = () => {
    if (!espera) espera = window.setTimeout(escanear, 120);
  };
  escanear();
  const mo = new MutationObserver(pedir);
  mo.observe(document.body, { childList: true, subtree: true });

  // "wave" por velocidad: se escribe sólo en los [data-ola] (en <html> recalcularía los
  // estilos de toda la página en cada cuadro)
  let ultimo = 0;
  const quitar = alCuadro((_dt, s) => {
    const ola = Math.max(-1, Math.min(1, s.vel / 60));
    const redondeado = Math.round(ola * 200) / 200;
    if (redondeado !== ultimo) {
      ultimo = redondeado;
      for (const el of olas) el.style.setProperty('--ola', String(redondeado));
    }
  });

  return () => {
    clearTimeout(espera);
    mo.disconnect();
    quitar();
    vivos.forEach((anims) =>
      anims.forEach((a) => {
        a.scrollTrigger?.kill();
        a.kill();
      })
    );
    olas.forEach((el) => el.style.removeProperty('--ola'));
  };
}
