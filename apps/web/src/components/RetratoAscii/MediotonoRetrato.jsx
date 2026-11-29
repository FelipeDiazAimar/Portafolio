'use client';

// Entrada del retrato del hero: la foto se arma primero con puntos de medio tono (halftone) y después
// se convierte en la foto real. Va en un canvas dentro del mismo marco que la foto (misma proporción y
// mismos difuminados), así cada punto cae sobre su lugar de la foto.
//
// Recorrido:
//   1. aparición: con la grilla más gruesa (pocos puntos grandes), los puntos crecen escalonados en
//      diagonal, con un pequeño rebote;
//   2. afinado: la grilla pasa por pasos de la menor a la mayor cantidad de puntos a lo ancho (cada
//      paso: los puntos de antes se achican mientras crecen los nuevos, más chicos y más juntos), hasta
//      que el detalle ya es el de la foto;
//   3. paso a la foto: la foto aparece por debajo (alPasarAFoto) y la última trama se apaga.
// Con `fijo` (el panel de ?ajustarMediotono) se arma una sola grilla, la de los sliders, y se queda.
import { useEffect, useRef } from 'react';
import styles from './RetratoAscii.module.css';

// Valores de partida (se pueden probar en vivo con ?ajustarMediotono, ver AjustesMediotono.jsx)
export const MEDIOTONO = {
  puntosPc: 72, // puntos a lo ancho de la foto en PC (la grilla del modo fijo)
  puntosTelefono: 46, // y en el teléfono
  contraste: 1.35, // curva: más alto = medios tonos más chicos, rasgos más marcados
  tamano: 0.52, // radio máximo del punto, en fracción de su celda (0,5 = se tocan)
  acento: 0.14, // proporción de puntos de medio tono en el azul del sitio
};

// El afinado: de cuántos a cuántos puntos a lo ancho, y en cuántos pasos
const AFINADO = {
  pc: { desde: 20, hasta: 180 },
  telefono: { desde: 14, hasta: 110 },
  pasos: 7,
};

// Total ≈ 5 s: aparición 1,4 s + afinado (5 pasos de 0,38 s + 0,32 s de cruce) + 0,45 s quieto + 0,93 s
const APARICION_MS = 1400; // de que aparece el primer punto (grilla gruesa) a que crece el último
const CRECER_MS = 520; // lo que tarda cada punto en llegar a su tamaño
const PASO_MS = 380; // cada paso del afinado
const CAMBIO_MS = 320; // dentro de un paso, lo que dura el cruce entre una grilla y la siguiente
const QUIETO_MS = 450; // con la grilla más fina, antes de pasar a la foto
const SALIDA_MS = 930; // la trama se apaga mientras aparece la foto

const suave = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
// sale un poco de su tamaño y vuelve: el punto "rebota" al aparecer
const conRebote = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
};

// `ajustes`: pisa los de MEDIOTONO. `fijo`: los puntos se quedan (no pasan a la foto): para ajustar.
// `repetir`: al cambiar, vuelve a correr la entrada.
export default function MediotonoRetrato({ src, alPasarAFoto, alTerminar, ajustes = null, fijo = false, repetir = 0 }) {
  const a = { ...MEDIOTONO, ...ajustes };
  const claveAjustes = JSON.stringify(a);
  const refRepetir = useRef(repetir);
  const refLienzo = useRef(null);
  const refPasar = useRef(alPasarAFoto);
  const refTerminar = useRef(alTerminar);
  refPasar.current = alPasarAFoto;
  refTerminar.current = alTerminar;

  useEffect(() => {
    const lienzo = refLienzo.current;
    if (!lienzo) return undefined;
    let cancelado = false;
    let cuadro = 0;

    const terminar = () => {
      refPasar.current?.();
      refTerminar.current?.();
    };

    const imagen = new Image();
    imagen.decoding = 'async';
    imagen.src = src;
    imagen
      .decode()
      .then(() => {
        if (cancelado) return;
        const caja = lienzo.getBoundingClientRect();
        if (caja.width < 2 || caja.height < 2) {
          terminar();
          return;
        }
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        lienzo.width = Math.round(caja.width * dpr);
        lienzo.height = Math.round(caja.height * dpr);
        const ctx = lienzo.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const telefono = caja.width < 640;

        // Tema: en claro, puntos oscuros más grandes donde la foto es oscura (como una impresión); en
        // oscuro, puntos claros más grandes donde la foto es clara (si no, la cara quedaba en negativo)
        const estilos = getComputedStyle(document.documentElement);
        const tema = document.documentElement.dataset.theme;
        const claro = tema === 'light' || (!tema && matchMedia('(prefers-color-scheme: light)').matches);
        const tinta = estilos.getPropertyValue('--color-fg').trim() || (claro ? '#0b1220' : '#f2f5fa');
        const acento = estilos.getPropertyValue('--contacto-acento').trim() || '#4d8dff';

        // Una grilla: la foto reducida a una celda por punto (de cada celda salen su brillo y cuánto
        // hay de foto) → la lista de puntos con su radio.
        const muestra = document.createElement('canvas');
        const mctx = muestra.getContext('2d', { willReadFrequently: true });
        function armarGrilla(columnas) {
          const celda = caja.width / columnas;
          const filas = Math.ceil(caja.height / celda);
          muestra.width = columnas;
          muestra.height = filas;
          mctx.clearRect(0, 0, columnas, filas);
          // object-fit: contain dentro de una caja con la misma proporción: ocupa todo
          mctx.drawImage(imagen, 0, 0, columnas, filas);
          const datos = mctx.getImageData(0, 0, columnas, filas).data;
          const brilloDe = (i) => (0.299 * datos[i] + 0.587 * datos[i + 1] + 0.114 * datos[i + 2]) / 255;
          // Contraste: los brillos se estiran entre sus extremos reales (percentiles 4 y 96); sin esto
          // la cara salía pareja (casi todos los puntos al máximo) y se perdían ojos y boca.
          const brillos = [];
          for (let i = 0; i < datos.length; i += 4) if (datos[i + 3] > 64) brillos.push(brilloDe(i));
          brillos.sort((x, y) => x - y);
          const bajo = brillos[Math.floor(brillos.length * 0.04)] ?? 0;
          const alto = brillos[Math.floor(brillos.length * 0.96)] ?? 1;
          const rango = Math.max(0.05, alto - bajo);
          const radioMax = celda * a.tamano;
          const puntos = [];
          for (let fila = 0; fila < filas; fila++) {
            for (let col = 0; col < columnas; col++) {
              const i = (fila * columnas + col) * 4;
              const alfa = datos[i + 3] / 255;
              if (alfa < 0.25) continue;
              const brillo = Math.min(1, Math.max(0, (brilloDe(i) - bajo) / rango));
              const peso = claro ? 1 - brillo : brillo;
              const radio = radioMax * Math.pow(peso, a.contraste) * Math.min(1, alfa * 1.2);
              if (radio < 0.3) continue;
              const azar = Math.random();
              puntos.push({
                x: (col + 0.5) * celda,
                y: (fila + 0.5) * celda,
                radio,
                // escalonado en diagonal (de arriba a la izquierda hacia abajo a la derecha), con azar
                diagonal: (col / columnas) * 0.45 + (fila / filas) * 0.55,
                azar,
                // los medios tonos llevan el acento del sitio (los extremos, la tinta)
                acento: peso > 0.3 && peso < 0.55 && azar < a.acento,
              });
            }
          }
          return puntos;
        }

        // Dibuja una grilla con un factor de tamaño por punto (`escala(p)` → 0..1+)
        function dibujar(puntos, escala) {
          for (const [color, deAcento] of [
            [tinta, false],
            [acento, true],
          ]) {
            ctx.fillStyle = color;
            ctx.beginPath();
            for (const p of puntos) {
              if (p.acento !== deAcento) continue;
              const r = p.radio * escala(p);
              if (r < 0.2) continue;
              ctx.moveTo(p.x + r, p.y);
              ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
            }
            ctx.fill();
          }
        }
        const crecida = (t, p) => conRebote((t - p.diagonal * (APARICION_MS - CRECER_MS) - p.azar * 140) / CRECER_MS);

        // ---- modo fijo (ajustes): una sola grilla, la de los sliders, que se arma y se queda ----
        if (fijo) {
          const puntos = armarGrilla(Math.round(telefono ? a.puntosTelefono : a.puntosPc));
          // al mover un slider se redibuja ya armado; sólo "repetir" vuelve a correr la aparición
          const saltar = refRepetir.current === repetir && lienzo.dataset.dibujado === '1';
          refRepetir.current = repetir;
          lienzo.dataset.dibujado = '1';
          const inicio = performance.now() - (saltar ? APARICION_MS + 200 : 0);
          const pintarFijo = (ahora) => {
            if (cancelado) return;
            const t = ahora - inicio;
            ctx.clearRect(0, 0, caja.width, caja.height);
            dibujar(puntos, (p) => crecida(t, p));
            if (t < APARICION_MS + 100) cuadro = requestAnimationFrame(pintarFijo);
          };
          cuadro = requestAnimationFrame(pintarFijo);
          return;
        }
        refRepetir.current = repetir;

        // ---- entrada completa: aparición con la grilla gruesa, afinado por pasos y paso a la foto ----
        const rangoAfinado = AFINADO[telefono ? 'telefono' : 'pc'];
        const niveles = Array.from({ length: AFINADO.pasos }, (_, k) => {
          const f = k / (AFINADO.pasos - 1);
          // progresión geométrica: cada paso multiplica la densidad por lo mismo (se nota parejo)
          return armarGrilla(Math.round(rangoAfinado.desde * Math.pow(rangoAfinado.hasta / rangoAfinado.desde, f)));
        });
        const ultimo = niveles.length - 1;
        const inicioPaso = (k) => APARICION_MS + (k - 1) * PASO_MS; // k ≥ 1
        const finAfinado = inicioPaso(ultimo) + CAMBIO_MS;
        const finQuieto = finAfinado + QUIETO_MS;
        const finSalida = finQuieto + SALIDA_MS;
        const inicio = performance.now();
        let pasado = false;

        const pintar = (ahora) => {
          if (cancelado) return;
          const t = ahora - inicio;
          if (!pasado && t >= finQuieto) {
            pasado = true;
            refPasar.current?.();
          }
          ctx.clearRect(0, 0, caja.width, caja.height);
          if (t < APARICION_MS + 1) {
            // 1. aparición de la grilla gruesa
            dibujar(niveles[0], (p) => crecida(t, p));
          } else if (t < finAfinado) {
            // 2. afinado: en el paso k, la grilla k-1 se achica mientras crece la k (con algo de azar
            // por punto, así el cambio no es un corte parejo)
            const k = Math.min(ultimo, Math.floor((t - APARICION_MS) / PASO_MS) + 1);
            const u = (t - inicioPaso(k)) / CAMBIO_MS;
            dibujar(niveles[k - 1], (p) => 1 - suave((u - p.azar * 0.3) / 0.7));
            dibujar(niveles[k], (p) => conRebote((u - p.azar * 0.3) / 0.7));
          } else {
            // 3. la trama más fina: quieta y, al pasar a la foto, se apaga
            const salida = t > finQuieto ? suave((t - finQuieto) / SALIDA_MS) : 0;
            ctx.globalAlpha = 1 - salida;
            dibujar(niveles[ultimo], () => 1);
            ctx.globalAlpha = 1;
          }
          if (t < finSalida) cuadro = requestAnimationFrame(pintar);
          else {
            ctx.clearRect(0, 0, caja.width, caja.height);
            refTerminar.current?.();
          }
        };
        cuadro = requestAnimationFrame(pintar);
      })
      // si la foto no se pudo leer, se muestra directo
      .catch(() => !cancelado && terminar());

    return () => {
      cancelado = true;
      cancelAnimationFrame(cuadro);
    };
    // (`a` entra resumido en claveAjustes)
  }, [src, claveAjustes, fijo, repetir]);

  return <canvas ref={refLienzo} className={styles.mediotono} aria-hidden="true" />;
}
