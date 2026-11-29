'use client';

import { useMemo, useRef, useState } from 'react';
import Ico from './Iconos.jsx';
import styles from './Fda.module.css';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const NOMBRES_DIA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

const dos = (n) => String(n).padStart(2, '0');
export const aIso = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export const deIso = (s) => {
  const [a, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, d);
};

// Calendario propio (sin librerías). Semana de lunes a domingo, en español.
// modo "dia": `valor` es un AAAA-MM-DD y `alCambiar(iso)` recibe el día elegido.
// modo "rango": `rango` es { desde, hasta } y `alCambiar({ desde, hasta })` recibe el rango; el primer clic fija
// el inicio y el segundo el final (si es anterior, se invierten).
export default function Calendario({ modo = 'dia', valor, rango, alCambiar }) {
  const hoy = useMemo(() => aIso(new Date()), []);
  const referencia = modo === 'dia' ? valor : rango?.desde ?? rango?.hasta;
  const inicial = referencia ? deIso(referencia) : new Date();
  const [visible, setVisible] = useState({ anio: inicial.getFullYear(), mes: inicial.getMonth() });
  const rejilla = useRef(null);

  const dias = useMemo(() => {
    const primero = new Date(visible.anio, visible.mes, 1);
    const hueco = (primero.getDay() + 6) % 7; // lunes = 0
    const cantidad = new Date(visible.anio, visible.mes + 1, 0).getDate();
    return [...Array(hueco).fill(null), ...Array.from({ length: cantidad }, (_, i) => aIso(new Date(visible.anio, visible.mes, i + 1)))];
  }, [visible]);

  const mover = (delta) =>
    setVisible(({ anio, mes }) => {
      const d = new Date(anio, mes + delta, 1);
      return { anio: d.getFullYear(), mes: d.getMonth() };
    });

  function elegir(iso) {
    if (modo === 'dia') {
      alCambiar(iso);
      return;
    }
    const { desde, hasta } = rango ?? {};
    if (!desde || hasta) alCambiar({ desde: iso, hasta: null });
    else if (iso < desde) alCambiar({ desde: iso, hasta: desde });
    else alCambiar({ desde, hasta: iso });
  }

  // flechas: ±1 día, ±1 semana
  function alTeclear(e) {
    const paso = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!paso) return;
    const botones = [...rejilla.current.querySelectorAll('button[data-dia]')];
    const i = botones.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const destino = botones[i + paso];
    if (destino) destino.focus();
    else mover(paso > 0 ? 1 : -1);
  }

  const enRango = (iso) => modo === 'rango' && rango?.desde && rango?.hasta && iso > rango.desde && iso < rango.hasta;
  const extremo = (iso) => (modo === 'dia' ? iso === valor : iso === rango?.desde || iso === rango?.hasta);
  const dondeFoco = dias.find((d) => d && extremo(d)) ?? dias.find((d) => d === hoy) ?? dias.find(Boolean);

  return (
    <div className={styles.calendario}>
      <div className={styles.calCabecera}>
        <button type="button" className={styles.circular} onClick={() => mover(-1)} aria-label="Mes anterior">
          <Ico nombre="atras" tam={15} />
        </button>
        <strong aria-live="polite">{MESES[visible.mes]} {visible.anio}</strong>
        <button type="button" className={styles.circular} onClick={() => mover(1)} aria-label="Mes siguiente">
          <Ico nombre="adelante" tam={15} />
        </button>
      </div>

      <div className={styles.calSemana} aria-hidden="true">
        {DIAS.map((d, i) => <span key={d + i}>{d}</span>)}
      </div>

      <div className={styles.calDias} role="grid" ref={rejilla} onKeyDown={alTeclear} aria-label={`${MESES[visible.mes]} ${visible.anio}`}>
        {dias.map((iso, i) => {
          if (!iso) return <span key={`h${i}`} />;
          const n = Number(iso.slice(8));
          const seleccionado = extremo(iso);
          return (
            <button
              key={iso}
              type="button"
              data-dia={iso}
              data-foco={iso === dondeFoco ? '' : undefined}
              tabIndex={iso === dondeFoco ? 0 : -1}
              aria-label={`${NOMBRES_DIA[(new Date(iso.replace(/-/g, '/')).getDay() + 6) % 7]} ${n} de ${MESES[visible.mes]}`}
              aria-pressed={seleccionado || enRango(iso)}
              className={`${styles.calDia} ${seleccionado ? styles.calElegido : ''} ${enRango(iso) ? styles.calEnRango : ''} ${iso === hoy ? styles.calHoy : ''}`}
              onClick={() => elegir(iso)}
            >
              {n}
            </button>
          );
        })}
      </div>

      <div className={styles.calPie}>
        <button type="button" className={styles.enlaceBoton} onClick={() => { const h = new Date(); setVisible({ anio: h.getFullYear(), mes: h.getMonth() }); if (modo === 'dia') alCambiar(hoy); }}>
          {modo === 'dia' ? 'Hoy' : 'Ir a este mes'}
        </button>
      </div>
    </div>
  );
}
