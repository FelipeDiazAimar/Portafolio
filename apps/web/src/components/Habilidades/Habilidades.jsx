'use client';

import useConsulta from '@/hooks/useConsulta.js';
import useUnionSeccion from '@/hooks/useUnionSeccion.js';
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { TECNOLOGIAS } from '@/data/tecnologias.js';
import { CATEGORIAS } from '@/data/categoriasTecnologias.js';
import { ordenDeBarras } from '@/lib/xilofono.js';
import PanelHabilidades from './PanelHabilidades.jsx';
import DockCategorias from './DockCategorias.jsx';
import MarcaUso from './MarcaUso.jsx';
import useTema from '@/hooks/useTema.js';
import useEmbudo from '@/hooks/useEmbudo.js';
import { IconoTecnologia } from '@/components/Proyectos/iconosTecnologias.jsx';
import { hayWebGL } from '@/lib/soporteWebGL.js';
import { cuandoInactivo, esEscritorio } from '@/lib/precarga.js';
import estilos from './Habilidades.module.css';
import LineaSeccion from '@/components/LineasScroll/LineaSeccion.jsx';

import { EsqueletoEscena } from '@/components/Esqueleto/Esqueleto.jsx';
// Habilidades: un xilófono de vidrio con una barra por tecnología (adaptado de
// https://github.com/Sujenphea/xylophone, MIT). La cinta de barras avanza sola y con el scroll de
// la página; cada barra se enciende (con su nombre) al pasar por el foco, y pasar el mouse por
// una barra la golpea, la resalta y frena la cinta. A la izquierda: buscador, explosión de color
// y chips por categoría (PanelHabilidades).
// Sin WebGL queda la lista de tecnologías como píldoras (y los chips también la filtran).

// Índice de cada tecnología en el catálogo (= su celda en los atlas de logos y nombres).
const INDICE = new Map(TECNOLOGIAS.map((t, i) => [t.id, i]));
// Qué tecnología va en cada barra: las de una misma categoría repartidas por toda la hélice.
const ORDEN = ordenDeBarras(CATEGORIAS, TECNOLOGIAS);
export default function Habilidades() {
  const refSeccion = useRef(null);
  const refLienzo = useRef(null);
  const refLogos = useRef(null);
  const refMotor = useRef(null);
  const refMarca = useRef(null);
  const refSenalada = useRef(null);
  const refOpcion = useRef(null); // salida elegida de la marca (se mantiene mientras entre)
  // tecnología resaltada en la hélice (la marca de puntería dice dónde se usó)
  const [senalada, setSenalada] = useState(null);
  const [conWebGL, setConWebGL] = useState(true);
  const [listo, setListo] = useState(false);
  const [categoria, setCategoria] = useState(null);
  const [modo, setModo] = useState('helice'); // 'helice' | 'arbol'
  const { tema } = useTema();
  const reducido = useReducedMotion();
  const refTema = useRef(tema);
  refTema.current = tema;
  // Embudo: si el scroll se detiene cerca de la sección, la acomoda sola en pantalla.
  useEmbudo(refSeccion);
  // teléfono: el borde de arriba se funde con la página (la unión con Títulos era un corte seco)
  const telefono = useConsulta('(max-width: 768px)');
  useUnionSeccion(refSeccion, { arriba: true, abajo: false, fraccion: 0.35, activo: telefono });

  // En el celular el xilófono sólo existe con la sección cerca de la pantalla: un canvas WebGL parado
  // sigue ocupando memoria de video y, sumado al resto, Safari cierra la página. En PC queda montado.
  const [cerca, setCerca] = useState(true);
  // Si el navegador le quita el contexto WebGL (en el celular pasa por memoria, con varias escenas 3D
  // en la página) y no lo devuelve, la hélice quedaba en negro: "aparecía y se iba". Se arma de nuevo
  // sobre un canvas nuevo (uno que perdió el contexto ya no sirve).
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    if (!window.matchMedia('(max-width: 900px), (pointer: coarse) and (max-height: 520px)').matches) return undefined;
    const seccion = refSeccion.current;
    const o = new IntersectionObserver(([e]) => setCerca(e.isIntersecting), { rootMargin: '60% 0px' });
    o.observe(seccion);
    return () => o.disconnect();
  }, []);

  useEffect(() => {
    if (!cerca) return undefined;
    if (!hayWebGL()) {
      setConWebGL(false);
      return undefined;
    }
    setListo(false);
    let cancelado = false;
    let motor = null;
    let observadorTamano = null;
    let observadorVista = null;
    let alRueda = null;
    let reintento = 0;
    const alPerderContexto = () => {
      clearTimeout(reintento);
      reintento = setTimeout(() => {
        if (!cancelado && motor?.perdido) setIntento((n) => n + 1);
      }, 1200);
    };
    const alRecuperarContexto = () => clearTimeout(reintento);
    let cancelarPrecalentado = () => {};
    let cancelarDioramas = () => {};
    const lienzo = refLienzo.current;
    const seccion = refSeccion.current;

    (async () => {
      const [{ Xilofono }, { crearAtlas, crearAtlasNombres }] = await Promise.all([import('./xilofono/Xilofono.js'), import('./xilofono/atlas.js')]);
      if (cancelado) return;
      const nodos = Array.from(refLogos.current.querySelectorAll('[data-logo]'));
      const atlas = crearAtlas(nodos);
      try {
        motor = new Xilofono(lienzo, {
          atlas: atlas.textura,
          nombres: crearAtlasNombres(TECNOLOGIAS.map((t) => t.nombre)),
          orden: ORDEN,
          categorias: CATEGORIAS,
          tecnologias: TECNOLOGIAS,
          // tocar una categoría del árbol la elige (o la quita si ya estaba)
          alCategoria: (id) => setCategoria(id),
          // la barra resaltada: la marca se mueve con ella directo en el DOM, sin pasar por React
          alSenalar: (info) => {
            const marca = refMarca.current;
            const id = info ? TECNOLOGIAS[info.tecnologia]?.id ?? null : null;
            if (id !== refSenalada.current && id) {
              refSenalada.current = id;
              setSenalada(TECNOLOGIAS[info.tecnologia]);
            }
            if (!marca) return;
            if (!info || !id) {
              marca.dataset.visible = 'false';
              return;
            }
            marca.dataset.visible = 'true';
            // Hacia dónde sale la marca. Se elige al cambiar de tecnología y después NO cambia mientras siga
            // entrando en pantalla (con un margen de tolerancia): así, al girar el modelo, la línea acompaña a
            // su extremo de la barra sin saltar de lado. Preferencia: arriba-derecha desde el extremo que está
            // a la derecha, o abajo-izquierda desde el otro (no cruzan el modelo, que se inclina hacia arriba a
            // la izquierda); si no entran, las otras dos. El ancho se mide del texto real (una sola línea).
            const W = lienzo.clientWidth;
            const H = lienzo.clientHeight;
            // El texto parte en renglones si no entra (ver --ancho-texto abajo): alcanza con que quepan
            // ANCHO_MIN px de texto; la línea guía y la cruz ocupan ~200px antes de que empiece.
            const ANCHO_MIN = 110;
            const ANCHO_MAX = 230;
            const SALIDA = 200;
            const necesito = SALIDA + ANCHO_MIN * 1.7;
            const cabe = (o, holgura = 0) => {
              const p = info[o.extremo];
              const ancho = o.lado === 'der' ? p.x + necesito <= W + holgura : p.x - necesito >= -holgura;
              // cada proyecto va en su renglón: el texto crece hacia afuera de la barra
              const renglones = marca.querySelectorAll('[data-texto] > div').length || 1;
              const extra = Math.max(0, renglones - 1) * 12 * 1.7;
              const alto = o.vert === 'arr' ? p.y - 175 - extra >= -holgura : p.y + 120 + extra <= H - 130 + holgura;
              return ancho && alto;
            };
            let elegida = refOpcion.current;
            if (!elegida || elegida.id !== id || !cabe(elegida, 90)) {
              const der = info.a.x >= info.b.x ? 'a' : 'b';
              const izq = der === 'a' ? 'b' : 'a';
              const opciones = [
                { lado: 'der', vert: 'arr', extremo: der },
                { lado: 'izq', vert: 'aba', extremo: izq },
                { lado: 'izq', vert: 'arr', extremo: izq },
                { lado: 'der', vert: 'aba', extremo: der },
              ];
              elegida = { id, ...(opciones.find((o) => cabe(o)) ?? opciones[0]) };
              refOpcion.current = elegida;
            }
            const p = info[elegida.extremo];
            // ancho que le queda al texto hacia el lado elegido (se descuenta la escala 1.7 y un margen)
            const libre = (elegida.lado === 'der' ? W - p.x : p.x) - SALIDA - 16;
            const ancho = Math.round(Math.max(ANCHO_MIN, Math.min(ANCHO_MAX, libre / 1.7)));
            if (marca.dataset.ancho !== String(ancho)) {
              marca.dataset.ancho = String(ancho);
              marca.style.setProperty('--ancho-texto', `${ancho}px`);
            }
            marca.dataset.lado = elegida.lado;
            marca.dataset.vert = elegida.vert;
            marca.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
          },
          tema: refTema.current,
          reducido,
          // cursor de agarre sólo sobre las barras (el modelo se agarra desde ahí)
          alCursor: (tipo) => {
            lienzo.style.cursor = tipo;
          },
        });
      } catch (error) {
        console.error('[Habilidades] sin xilófono', error);
        setConWebGL(false);
        return;
      }
      refMotor.current = motor;
      lienzo.addEventListener('webglcontextlost', alPerderContexto);
      lienzo.addEventListener('webglcontextrestored', alRecuperarContexto);
      const medir = () => {
        const caja = lienzo.getBoundingClientRect();
        motor.redimensionar(Math.max(1, Math.round(caja.width)), Math.max(1, Math.round(caja.height)));
      };
      medir();
      observadorTamano = new ResizeObserver(medir);
      observadorTamano.observe(lienzo);
      // el ciclo sólo corre con la sección a la vista
      observadorVista = new IntersectionObserver(([entrada]) => (entrada.isIntersecting ? motor.iniciar() : motor.pausar()), { rootMargin: '120px 0px' });
      observadorVista.observe(seccion);
      // Zoom con Ctrl + rueda (y el pellizco del trackpad, que llega así). La rueda sola sigue
      // scrolleando la página.
      alRueda = (evento) => {
        if (!evento.ctrlKey && !evento.metaKey) return;
        evento.preventDefault();
        const caja = lienzo.getBoundingClientRect();
        motor.zoomRelativo(Math.exp(-evento.deltaY * 0.0045), evento.clientX - caja.left, evento.clientY - caja.top);
      };
      lienzo.addEventListener('wheel', alRueda, { passive: false });
      const [cargado] = await Promise.all([motor.listo, atlas.listo]);
      if (!cancelado && cargado) setListo(true);
      // en la PC, los shaders se compilan antes de llegar (si no, la llegada se traba)
      if (!cancelado && cargado && esEscritorio()) cancelarPrecalentado = cuandoInactivo(() => motor?.precalentar(), 2500);
      // los logos en relieve se arman en un momento libre, una vez
      if (!cancelado && cargado) cancelarDioramas = cuandoInactivo(() => motor?.hornearDioramas(), 1500);
      if (!cancelado && !cargado) setConWebGL(false);
    })();

    return () => {
      cancelado = true;
      clearTimeout(reintento);
      lienzo.removeEventListener('webglcontextlost', alPerderContexto);
      lienzo.removeEventListener('webglcontextrestored', alRecuperarContexto);
      cancelarPrecalentado();
      cancelarDioramas();
      observadorTamano?.disconnect();
      observadorVista?.disconnect();
      if (alRueda) lienzo.removeEventListener('wheel', alRueda);
      const renderer = motor?.renderer;
      motor?.liberar();
      // renderer.dispose() no suelta el contexto WebGL: queda vivo hasta que lo recoja el GC. En el
      // celular la hélice se arma de nuevo cada vez que la sección se acerca, así que tras un rato de
      // ir y venir había más de 16 contextos y el navegador mataba el más viejo (a veces, el que se
      // estaba mirando: "la hélice desaparecía"). Si el canvas ya salió de la página, se suelta ahora.
      // (Si sigue conectado —el doble montaje de desarrollo— se va a reusar: no se toca.)
      setTimeout(() => {
        if (renderer && !lienzo.isConnected) renderer.forceContextLoss();
      }, 0);
      refMotor.current = null;
    };
  }, [reducido, cerca, intento]);

  useEffect(() => {
    refMotor.current?.aplicarTema(tema);
  }, [tema]);

  const categoriaActual = CATEGORIAS.find((c) => c.id === categoria) ?? null;
  const idsFiltro = categoriaActual ? categoriaActual.tecnologias : null;
  useEffect(() => {
    const motor = refMotor.current;
    if (!motor) return;
    const indices = idsFiltro ? idsFiltro.map((id) => INDICE.get(id)).filter((i) => i !== undefined) : null;
    motor.filtrar(indices, categoriaActual?.id ?? null);
  }, [categoriaActual, idsFiltro, listo]);

  useEffect(() => {
    refMotor.current?.usarArbol(modo === 'arbol');
  }, [modo, listo]);

  function posicion(evento) {
    const caja = evento.currentTarget.getBoundingClientRect();
    return [evento.clientX - caja.left, evento.clientY - caja.top];
  }

  function alBajar(evento) {
    const [x, y] = posicion(evento);
    refMotor.current?.moverPuntero(x, y);
    if (refMotor.current?.bajarPuntero(evento.pointerId, x, y)) evento.currentTarget.style.cursor = refMotor.current.arrastre?.modo === 'mover' ? 'move' : 'grabbing';
  }

  function alMover(evento) {
    const [x, y] = posicion(evento);
    const motor = refMotor.current;
    if (!motor) return;
    motor.moverPuntero(x, y);
    // al empezar a arrastrar se captura el puntero, así el giro sigue aunque salga del canvas
    if (motor.arrastrar(evento.pointerId, x, y) && !evento.currentTarget.hasPointerCapture(evento.pointerId)) {
      try {
        evento.currentTarget.setPointerCapture(evento.pointerId);
      } catch {
        /* puntero que ya no está activo: se sigue sin capturar */
      }
    }
  }

  function alSubir(evento) {
    const [x, y] = posicion(evento);
    const motor = refMotor.current;
    if (!motor) return;
    // un toque (sin arrastrar) sobre una barra la hace explotar en color
    motor.subirPuntero(evento.pointerId, evento.type === 'pointercancel' ? undefined : x, y);
    if (evento.currentTarget.style.cursor === 'grabbing') evento.currentTarget.style.cursor = motor.cursorActual;
  }

  function alSalir(evento) {
    if (!evento.currentTarget.hasPointerCapture(evento.pointerId)) refMotor.current?.soltarPuntero();
  }

  return (
    <div className={estilos.contenedor}>
      <section id="habilidades" ref={refSeccion} className={estilos.seccion} data-webgl={conWebGL} data-listo={listo}>
        <header className={estilos.encabezado}>
          <PanelHabilidades
            alBuscar={(id) => refMotor.current?.enfocar(INDICE.get(id))}
            alLimpiar={() => refMotor.current?.limpiarBusqueda()}
            modo={modo}
            alModo={setModo}
          />
        </header>

        {/* Dock de categorías: pegado abajo a la izquierda de la sección, sin contenedor. */}
        <div className={estilos.dock}>
          <DockCategorias
            categoria={categoria}
            alCategoria={setCategoria}
            alPrevia={(id) => refMotor.current?.previsualizar(id)}
          />
        </div>

        {conWebGL && cerca && (
          <div className={estilos.escenario}>
            <canvas
              key={intento}
              ref={refLienzo}
              className={estilos.lienzo}
              aria-hidden="true"
              onPointerMove={alMover}
              onPointerDown={alBajar}
              onPointerUp={alSubir}
              onPointerCancel={alSubir}
              onPointerLeave={alSalir}
              onDoubleClick={() => refMotor.current?.restablecerVista()}
            />
            <EsqueletoEscena visible={!listo} etiqueta="Cargando la hélice de tecnologías" />
            {/* en el teléfono no: las píldoras con los proyectos tapaban la hélice y se veían mal */}
            {listo && !telefono && <MarcaUso refMarca={refMarca} tecnologia={senalada} />}
            {listo && (
              <div className={estilos.controles} role="group" aria-label="Vista del modelo">
                <button type="button" className={estilos.control} aria-label="Alejar" onClick={() => refMotor.current?.zoomRelativo(1 / 1.5)}>
                  −
                </button>
                <button type="button" className={estilos.control} aria-label="Acercar" onClick={() => refMotor.current?.zoomRelativo(1.5)}>
                  +
                </button>
                <button type="button" className={estilos.control} aria-label="Restablecer la vista" onClick={() => refMotor.current?.restablecerVista()}>
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 12a9 9 0 1 0 3-6.7" />
                    <path d="M3 4v5h5" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        )}

        {/* la línea del sitio pasa por acá: entre la escena (fondo) y el panel */}
        <LineaSeccion />

        {/* Lista real de tecnologías: sin WebGL se ve como píldoras; con WebGL queda para lectores
            de pantalla, y sus logos (los mismos de Proyectos) alimentan el atlas de las barras. */}
        <ul ref={refLogos} className={estilos.lista}>
          {TECNOLOGIAS.map((t) => (
            <li key={t.id} className={estilos.item} data-fuera={Boolean(idsFiltro && !idsFiltro.includes(t.id))}>
              <span data-logo className={estilos.logo}>
                <IconoTecnologia id={t.id} />
              </span>
              {t.nombre}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
