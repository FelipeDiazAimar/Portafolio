'use client';

// Reseña del footer: "¿Qué tal estuvo el portafolio?" con un Jelly Slider.
// La física corre en JS (fisicaGelatina.js) y el render es un shader WebGL2
// (shaderGelatina.js). La nota se guarda anónima y, al ponerla, aparece el promedio de todos
// (GraficoNotas, con lib/resenas.js).
import { useEffect, useRef, useState } from 'react';
import { enviarNota } from '@/lib/resenas.js';
import { efectoClick } from '@/lib/efectoClick.js';
import GraficoNotas from './GraficoNotas.jsx';
import { Gelatina, subdividirCurva } from './fisicaGelatina.js';
import { DOMINIO_SDF, FRAGMENT, FRAGMENT_SDF, PUNTOS_CURVA, TEXELES_SDF, VERTEX } from './shaderGelatina.js';
import LineaSeccion from '@/components/LineasScroll/LineaSeccion.jsx';
import styles from './GelatinaResena.module.css';

const AZUL_ELECTRICO = [0.12, 0.48, 1];
const LUZ = normalizar([0.19, -0.24, 0.75]);
const SUAVIZADO_PUNTERO = 0.08; // el MOUSE_SMOOTHING del original
const CORRIMIENTO_X_ANGOSTO = 0.1;
const CORRIMIENTO_X = 0.14; // la escena se corre a la izquierda dentro del lienzo: más lugar para el resplandor
const SUBDIVISIONES = 8; // cada tramo de la física se parte en 8: 16 tramos → 128 (sin caras visibles)

function normalizar(v) {
  const largo = Math.hypot(...v) || 1;
  return v.map((c) => c / largo);
}
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const porcentajeDe = (x) => Math.round(Math.min(100, Math.max(0, ((x - Gelatina.MIN_X) / (Gelatina.MAX_X - Gelatina.MIN_X)) * 100)));

function fraseDe(nota) {
  if (nota >= 96) return '¡100 %! Me hiciste el día ✦';
  if (nota >= 75) return '¡Qué bueno que te guste! Gracias.';
  if (nota >= 45) return 'Gracias por la sinceridad, voy por más.';
  if (nota >= 15) return 'Uh… contame qué mejorarías.';
  return 'Auch. Escribime y lo arreglamos.';
}

// Color de fondo real detrás del lienzo (el primer ancestro con fondo opaco):
// la superficie de la gelatina se calibra a ese color y no deja ningún borde.
function fondoDetras(nodo) {
  for (let n = nodo; n; n = n.parentElement) {
    const color = getComputedStyle(n).backgroundColor;
    const m = color.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    if (m && (m[4] === undefined || Number(m[4]) > 0.95)) return [m[1], m[2], m[3]].map((c) => Number(c) / 255);
  }
  return [0.969, 0.973, 0.98];
}

function compilar(gl, tipo, fuente) {
  const shader = gl.createShader(tipo);
  gl.shaderSource(shader, fuente);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

// Botón con borde de luz que gira, imán hacia el puntero, foco de luz, ícono que gira y efecto de
// click (onda + chispas). El cambio de estado espera a que termine el efecto: el botón se desmonta.
function BotonCambiar({ onClick, children, icono = 'girar' }) {
  const refBoton = useRef(null);
  const refEspera = useRef(0);
  useEffect(() => () => clearTimeout(refEspera.current), []);

  function seguir(e) {
    const el = refBoton.current;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    el.style.setProperty('--tx', `${(dx * 0.14).toFixed(1)}px`);
    el.style.setProperty('--ty', `${(dy * 0.25).toFixed(1)}px`);
    el.style.setProperty('--px', `${e.clientX - r.left}px`);
    el.style.setProperty('--py', `${e.clientY - r.top}px`);
  }
  function soltar() {
    refBoton.current?.style.setProperty('--tx', '0px');
    refBoton.current?.style.setProperty('--ty', '0px');
  }
  function pulsar(e) {
    const el = refBoton.current;
    efectoClick(el.firstElementChild, el, e, { cantidad: 16 });
    el.querySelector('[data-icono]')?.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(-360deg) scale(1.35)' }, { transform: 'rotate(-360deg) scale(1)' }], {
      duration: 520,
      easing: 'cubic-bezier(0.34, 1.3, 0.64, 1)',
    });
    clearTimeout(refEspera.current);
    refEspera.current = setTimeout(onClick, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380);
  }

  return (
    <button ref={refBoton} type="button" className={styles.cambiar} onPointerMove={seguir} onPointerLeave={soltar} onClick={pulsar}>
      <span className={styles.cambiarInterior}>
        <span className={styles.cambiarIcono} data-icono aria-hidden="true">
          {icono === 'girar' ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
              <path d="M21 3v5h-5" />
              <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
              <path d="M3 21v-5h5" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
            </svg>
          )}
        </span>
        <span className={styles.cambiarTexto}>{children}</span>
      </span>
    </button>
  );
}

export default function GelatinaResena() {
  const refLienzo = useRef(null);
  const refNota = useRef(null);
  const [sinWebGL, setSinWebGL] = useState(false);
  const [activa, setActiva] = useState(false);
  // arranca en 100 %, con su frase
  const [frase, setFrase] = useState({ texto: fraseDe(100), clave: 0 });
  // la nota propia y el promedio de todos: { estado: 'cargando' | 'listo' | 'error', resumen }
  const [miNota, setMiNota] = useState(null);
  const [promedio, setPromedio] = useState(null);
  const refEnvio = useRef({ temporizador: 0, pedido: 0 });
  // el gráfico ocupa el lugar de la gelatina (que se pausa mientras no se ve)
  const [verGrafico, setVerGrafico] = useState(false);
  const refPausa = useRef(false);
  // (se pausa recién cuando la gelatina terminó de asentarse: así el número final queda bien)
  useEffect(() => {
    if (!verGrafico) {
      refPausa.current = false;
      return undefined;
    }
    const t = setTimeout(() => {
      refPausa.current = true;
    }, 1500);
    return () => clearTimeout(t);
  }, [verGrafico]);

  // Se manda la última nota (si se sigue arrastrando, sólo la final) y se muestra el resumen.
  function registrarNota(nota) {
    setMiNota(nota);
    const envio = refEnvio.current;
    clearTimeout(envio.temporizador);
    setPromedio((p) => ({ estado: 'cargando', resumen: p?.resumen ?? null }));
    envio.temporizador = setTimeout(() => {
      const pedido = ++envio.pedido;
      enviarNota(nota)
        .then((resumen) => {
          if (pedido !== envio.pedido) return;
          setPromedio({ estado: 'listo', resumen });
          setVerGrafico(true);
        })
        .catch((error) => {
          if (pedido !== envio.pedido) return;
          console.warn('[reseña] sin promedio:', error.message);
          setPromedio({ estado: 'error', resumen: null });
        });
    }, 600);
  }
  const refRegistrar = useRef(registrarNota);
  refRegistrar.current = registrarNota;
  useEffect(() => () => clearTimeout(refEnvio.current.temporizador), []);

  useEffect(() => {
    // La gelatina está al final de la página: su WebGL (contexto y dos programas que se compilan de
    // forma sincrónica, ~0,8 s) se arma recién cuando el footer se acerca, no al cargar la página.
    const lienzo = refLienzo.current;
    if (!lienzo) return undefined;
    let limpiar = () => {};
    const cerca = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return;
        cerca.disconnect();
        limpiar = iniciar(lienzo) ?? (() => {});
      },
      { rootMargin: '150% 0px' },
    );
    cerca.observe(lienzo);
    return () => {
      cerca.disconnect();
      limpiar();
    };
  }, []);

  function iniciar(lienzo) {
    const gl = lienzo.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl) {
      setSinWebGL(true);
      return undefined;
    }
    function crearPrograma(fuenteFragmento) {
      const prog = gl.createProgram();
      gl.attachShader(prog, compilar(gl, gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(prog, compilar(gl, gl.FRAGMENT_SHADER, fuenteFragmento));
      gl.bindAttribLocation(prog, 0, 'a');
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      return prog;
    }
    let programa;
    let programaSdf;
    let texturaSdf;
    let fbo;
    try {
      // El campo de distancia de la curva se dibuja en una textura de 16 bits en coma flotante.
      if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) {
        throw new Error('el navegador no puede dibujar en texturas de coma flotante');
      }
      programaSdf = crearPrograma(FRAGMENT_SDF);
      programa = crearPrograma(FRAGMENT);
      texturaSdf = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, texturaSdf);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, TEXELES_SDF[0], TEXELES_SDF[1], 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texturaSdf, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        throw new Error('no se pudo armar la textura del campo de distancia');
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    } catch (error) {
      console.error('[gelatina]', error);
      setSinWebGL(true);
      return undefined;
    }
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const uSdf = Object.fromEntries(['uPts', 'uDominio'].map((n) => [n, gl.getUniformLocation(programaSdf, n)]));
    const u = Object.fromEntries(
      ['uRes', 'uCam', 'uRight', 'uUp', 'uFwd', 'uTan', 'uSdf', 'uDominio', 'uPunta', 'uBox', 'uJelly', 'uLight', 'uBg', 'uTexto'].map((n) => [n, gl.getUniformLocation(programa, n)])
    );
    const tanMitadFov = Math.tan(Math.PI / 8);
    const dominio = [DOMINIO_SDF.x0, DOMINIO_SDF.y0, DOMINIO_SDF.ancho, DOMINIO_SDF.alto];
    gl.useProgram(programaSdf);
    gl.uniform4fv(uSdf.uDominio, dominio);
    gl.useProgram(programa);
    gl.uniform3fv(u.uJelly, AZUL_ELECTRICO);
    gl.uniform3fv(u.uLight, LUZ);
    gl.uniform1f(u.uTan, tanMitadFov);
    gl.uniform4fv(u.uDominio, dominio);
    gl.uniform1i(u.uTexto, 0);
    gl.uniform1i(u.uSdf, 1);

    // Porcentaje: se dibuja en un canvas 2D y se sube como textura cuando cambia.
    const lienzoTexto = document.createElement('canvas');
    lienzoTexto.width = 256;
    lienzoTexto.height = 160;
    const ctxTexto = lienzoTexto.getContext('2d');
    const textura = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, textura);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    let porcentajeDibujado = -1;
    function dibujarPorcentaje(valor) {
      if (valor === porcentajeDibujado) return;
      porcentajeDibujado = valor;
      ctxTexto.clearRect(0, 0, 256, 160);
      ctxTexto.fillStyle = '#fff';
      ctxTexto.textAlign = 'right';
      ctxTexto.textBaseline = 'middle';
      ctxTexto.font = '600 104px ui-monospace, "JetBrains Mono", monospace';
      ctxTexto.fillText(String(valor), 196, 84);
      ctxTexto.font = '600 64px ui-monospace, "JetBrains Mono", monospace';
      ctxTexto.fillText('%', 246, 96);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textura);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lienzoTexto);
    }

    // Cámara: misma dirección que el original; la distancia se ajusta al ancho.
    const camara = { pos: [0, 0, 0], derecha: [1, 0, 0], arriba: [0, 1, 0], frente: [0, 0, -1] };
    let aspecto = 2;
    let sucio = true;
    function medir() {
      gl.useProgram(programa);
      const rect = lienzo.getBoundingClientRect();
      const escala = Math.min(window.devicePixelRatio || 1, 1.5);
      lienzo.width = Math.max(2, Math.round(rect.width * escala));
      lienzo.height = Math.max(2, Math.round(rect.height * escala));
      gl.viewport(0, 0, lienzo.width, lienzo.height);
      gl.uniform2f(u.uRes, lienzo.width, lienzo.height);
      aspecto = rect.width / Math.max(1, rect.height);
      const dir = normalizar([0.024, 2.7, 1.9]);
      // Vista un 11 % más ancha y corrida a la derecha: con la nota al 100 % la punta queda cerca del
      // borde del lienzo y el resplandor azul se cortaba con un borde recto.
      // En el celular el lienzo es angosto y la gelatina se veía muy chica: se acerca la cámara.
      const angosto = rect.width < 640;
      const corrimiento = angosto ? CORRIMIENTO_X_ANGOSTO : CORRIMIENTO_X;
      // (2,35 en el celular: antes 2,7 y quedaba corta para el ancho de la pantalla)
      const distancia = Math.max((angosto ? 2.35 : 3.4) / (0.83 * aspecto), angosto ? 1.5 : 1.7);
      camara.pos = dir.map((c) => c * distancia);
      camara.pos[0] += corrimiento;
      const objetivo = [corrimiento, 0.06, 0.02];
      camara.frente = normalizar(objetivo.map((c, i) => c - camara.pos[i]));
      camara.derecha = normalizar(cruz(camara.frente, [0, 1, 0]));
      camara.arriba = cruz(camara.derecha, camara.frente);
      gl.uniform3fv(u.uCam, camara.pos);
      gl.uniform3fv(u.uRight, camara.derecha);
      gl.uniform3fv(u.uUp, camara.arriba);
      gl.uniform3fv(u.uFwd, camara.frente);
      gl.uniform3fv(u.uBg, fondoDetras(lienzo.parentElement));
      sucio = true;
    }

    const gel = new Gelatina();
    let punteroX = Gelatina.MAX_X;
    let objetivoX = Gelatina.MAX_X;
    let abajo = false;
    let visible = true;
    gel.setDragX(punteroX);
    for (let i = 0; i < 90; i++) gel.update(1 / 60);

    // El rayo del puntero corta el plano de la gelatina: la punta sigue al dedo.
    function xEnMundo(evento) {
      const rect = lienzo.getBoundingClientRect();
      const nx = ((evento.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((evento.clientY - rect.top) / rect.height) * 2 - 1);
      const rayo = normalizar([0, 1, 2].map((k) => camara.frente[k] + nx * tanMitadFov * aspecto * camara.derecha[k] + ny * tanMitadFov * camara.arriba[k]));
      if (Math.abs(rayo[1]) < 1e-4) return objetivoX;
      const s = (0.05 - camara.pos[1]) / rayo[1];
      return Math.min(Gelatina.MAX_X, Math.max(Gelatina.MIN_X, camara.pos[0] + rayo[0] * s));
    }
    const agradecer = () => {
      const nota = porcentajeDe(objetivoX);
      if (refNota.current) refNota.current.textContent = `${nota}%`;
      setFrase((f) => ({ texto: fraseDe(nota), clave: f.clave + 1 }));
      refRegistrar.current(nota);
    };
    function alBajar(evento) {
      abajo = true;
      lienzo.setPointerCapture(evento.pointerId);
      objetivoX = xEnMundo(evento);
      setActiva(true);
    }
    function alMover(evento) {
      if (abajo) objetivoX = xEnMundo(evento);
    }
    function alSoltar() {
      if (!abajo) return;
      abajo = false;
      setActiva(false);
      agradecer();
    }
    let temporizadorTeclado = 0;
    function alTeclear(evento) {
      const paso = (Gelatina.MAX_X - Gelatina.MIN_X) / 20;
      if (evento.key === 'ArrowRight' || evento.key === 'ArrowUp') objetivoX = Math.min(Gelatina.MAX_X, objetivoX + paso);
      else if (evento.key === 'ArrowLeft' || evento.key === 'ArrowDown') objetivoX = Math.max(Gelatina.MIN_X, objetivoX - paso);
      else if (evento.key === 'Home') objetivoX = Gelatina.MIN_X;
      else if (evento.key === 'End') objetivoX = Gelatina.MAX_X;
      else return;
      evento.preventDefault();
      clearTimeout(temporizadorTeclado);
      temporizadorTeclado = setTimeout(agradecer, 700);
    }
    lienzo.addEventListener('pointerdown', alBajar);
    lienzo.addEventListener('pointermove', alMover);
    lienzo.addEventListener('pointerup', alSoltar);
    lienzo.addEventListener('pointercancel', alSoltar);
    lienzo.addEventListener('keydown', alTeclear);

    const observadorVista = new IntersectionObserver(([entrada]) => {
      visible = entrada.isIntersecting;
      if (visible) sucio = true;
    });
    observadorVista.observe(lienzo);
    const observadorTamano = new ResizeObserver(medir);
    observadorTamano.observe(lienzo);
    medir();
    // El tema cambia el fondo de la página: se vuelve a leer para recalibrar.
    const observadorTema = new MutationObserver(() => {
      gl.useProgram(programa);
      gl.uniform3fv(u.uBg, fondoDetras(lienzo.parentElement));
      sucio = true;
    });
    observadorTema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const puntos = new Float32Array(PUNTOS_CURVA * 2);
    let anterior = performance.now();
    let quieto = 0;
    let cuadro = 0;
    function dibujar(ahora) {
      const dt = Math.min(0.1, (ahora - anterior) / 1000);
      anterior = ahora;
      // fuera de pantalla no hace falta simular ni dibujar (se retoma donde quedó)
      if (!visible || refPausa.current) {
        cuadro = requestAnimationFrame(dibujar);
        return;
      }
      punteroX += (objetivoX - punteroX) * SUAVIZADO_PUNTERO;
      gel.setDragX(punteroX);
      const movimiento = gel.update(dt);
      quieto = movimiento > 1e-5 || Math.abs(objetivoX - punteroX) > 1e-4 ? 0 : quieto + 1;
      // En reposo no se redibuja: el shader es caro y la escena no cambia.
      if (visible && (quieto < 3 || sucio)) {
        const piso = gel.baseY + gel.yOffset;
        const curva = subdividirCurva(gel.pos.map((p) => [p[0], Math.max(p[1], piso)]), SUBDIVISIONES, piso);
        let izq = Infinity;
        let der = -Infinity;
        let abajoY = Infinity;
        let arribaY = -Infinity;
        curva.forEach(([x, y], i) => {
          puntos[i * 2] = x;
          puntos[i * 2 + 1] = y;
          izq = Math.min(izq, x);
          der = Math.max(der, x);
          abajoY = Math.min(abajoY, y);
          arribaY = Math.max(arribaY, y);
        });
        // Pase 1: campo de distancia de la curva, en la textura.
        gl.useProgram(programaSdf);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.viewport(0, 0, TEXELES_SDF[0], TEXELES_SDF[1]);
        gl.uniform2fv(uSdf.uPts, puntos);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        // Pase 2: la escena, que sólo lee esa textura.
        gl.viewport(0, 0, lienzo.width, lienzo.height);
        gl.useProgram(programa);
        gl.uniform2f(u.uPunta, puntos[(PUNTOS_CURVA - 1) * 2], puntos[(PUNTOS_CURVA - 1) * 2 + 1]);
        gl.uniform4f(u.uBox, izq - 0.25, der + 0.25, abajoY - 0.25, arribaY + 0.25);
        const nota = porcentajeDe(gel.targetX);
        dibujarPorcentaje(nota);
        if (refNota.current) refNota.current.textContent = `${nota}%`;
        lienzo.setAttribute('aria-valuenow', String(nota));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        sucio = false;
      }
      cuadro = requestAnimationFrame(dibujar);
    }
    document.fonts?.ready.then(() => {
      porcentajeDibujado = -1;
      sucio = true;
    });
    cuadro = requestAnimationFrame(dibujar);

    return () => {
      cancelAnimationFrame(cuadro);
      clearTimeout(temporizadorTeclado);
      observadorVista.disconnect();
      observadorTamano.disconnect();
      observadorTema.disconnect();
      lienzo.removeEventListener('pointerdown', alBajar);
      lienzo.removeEventListener('pointermove', alMover);
      lienzo.removeEventListener('pointerup', alSoltar);
      lienzo.removeEventListener('pointercancel', alSoltar);
      lienzo.removeEventListener('keydown', alTeclear);
      // Sin loseContext(): en modo estricto el efecto se monta dos veces sobre el
      // mismo canvas y el segundo montaje recibiría un contexto ya perdido.
      gl.deleteProgram(programa);
      gl.deleteProgram(programaSdf);
      gl.deleteFramebuffer(fbo);
      gl.deleteBuffer(buffer);
      gl.deleteTexture(textura);
      gl.deleteTexture(texturaSdf);
    };
  }

  return (
    <section className={styles.resena} aria-labelledby="titulo-resena">
      <div className={styles.texto}>
        <span className={styles.kicker}>Reseña</span>
        <h3 id="titulo-resena" className={styles.titulo}>¿Qué tal estuvo el portafolio?</h3>
        <p className={styles.bajada}>Arrastrá la gelatina para ponerle nota. Se suma, anónima, al promedio de todos los que pasaron.</p>
        <div className={styles.nota}>
          <b ref={refNota}>100%</b>
          <span key={frase.clave} className={frase.texto ? styles.frase : undefined}>{frase.texto}</span>
        </div>
        <div aria-live="polite">
          {verGrafico ? (
            <BotonCambiar onClick={() => setVerGrafico(false)}>Cambiar mi nota</BotonCambiar>
          ) : (
            <>
              {promedio?.estado === 'cargando' && <p className={styles.estadoPromedio}>Sumando tu nota…</p>}
              {promedio?.estado === 'error' && <p className={styles.estadoPromedio}>No pude traer el promedio ahora. Tu nota quedó acá igual.</p>}
              {promedio?.estado === 'listo' && promedio.resumen && (
                <BotonCambiar onClick={() => setVerGrafico(true)} icono="grafico">Ver el promedio</BotonCambiar>
              )}
            </>
          )}
        </div>
      </div>
      <div className={`${styles.caja} ${activa ? styles.activa : ''} ${verGrafico ? styles.conGrafico : ''}`}>
        {sinWebGL ? (
          <p className={styles.falla}>Tu navegador no soporta WebGL2, así que la gelatina no puede renderizarse.</p>
        ) : (
          <canvas
            ref={refLienzo}
            className={styles.lienzo}
            tabIndex={0}
            role="slider"
            aria-label="Nota del portafolio"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={100}
          />
        )}
        <span className={styles.pista} aria-hidden="true">arrastrá ↔</span>
        {verGrafico && promedio?.resumen && (
          <div className={styles.graficoLugar}>
            <GraficoNotas resumen={promedio.resumen} miNota={miNota} />
          </div>
        )}
      </div>
      {/* la línea del sitio pasa por encima de la gelatina (al final: queda arriba del lienzo) */}
      <LineaSeccion />
    </section>
  );
}
