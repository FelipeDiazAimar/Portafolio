'use client';

// Después de ponerle nota a la gelatina, el gráfico ocupa su lugar: el promedio de todos (número que
// cuenta hasta su valor) y cómo se reparten las notas por décimas (histograma con la décima propia
// marcada). Efectos: borde que gira, foco de luz que sigue al mouse, barras con brillo y resplandor,
// línea del promedio que se desliza hasta su lugar. Pasar el mouse o tocar una barra muestra cuántas
// notas tiene. Para lectores de pantalla, una tabla.
import { useEffect, useRef, useState } from 'react';
import styles from './GraficoNotas.module.css';

const rango = (i) => (i === 9 ? '90–100' : `${i * 10}–${i * 10 + 9}`);
const notas = (n) => `${n} ${n === 1 ? 'nota' : 'notas'}`;

// Número que sube de 0 a su valor (ease-out); con movimiento reducido salta directo.
function useContador(objetivo, duracion = 1400) {
  const [valor, setValor] = useState(0);
  useEffect(() => {
    if (objetivo === null) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValor(objetivo);
      return undefined;
    }
    let cuadro = 0;
    const inicio = performance.now();
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - inicio) / duracion);
      setValor(objetivo * (1 - Math.pow(1 - t, 4)));
      if (t < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [objetivo, duracion]);
  return valor;
}

export default function GraficoNotas({ resumen, miNota }) {
  const [apuntada, setApuntada] = useState(null);
  const [montado, setMontado] = useState(false);
  const refFigura = useRef(null);
  const { cantidad, promedio, histograma } = resumen;
  const maximo = Math.max(1, ...histograma);
  const mia = miNota === null ? -1 : Math.min(9, Math.floor(miNota / 10));
  const contado = useContador(promedio);

  // la línea del promedio arranca en 0 y se desliza a su lugar
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setMontado(true)));
    return () => cancelAnimationFrame(id);
  }, []);

  // el foco de luz sigue al puntero (variables CSS, sin re-render)
  function moverLuz(e) {
    const r = refFigura.current?.getBoundingClientRect();
    if (!r) return;
    refFigura.current.style.setProperty('--mx', `${e.clientX - r.left}px`);
    refFigura.current.style.setProperty('--my', `${e.clientY - r.top}px`);
  }

  return (
    <figure ref={refFigura} className={styles.grafico} onPointerMove={moverLuz}>
      <span className={styles.haz} aria-hidden="true" />
      <span className={styles.luz} aria-hidden="true" />
      <figcaption className={styles.cabeza}>
        <span className={styles.kicker}>
          <i className={styles.vivo} />
          Promedio de todos
        </span>
        <span className={styles.promedio}>
          {promedio === null ? '—' : Math.round(contado)}
          <small>%</small>
        </span>
        <span className={styles.cuenta}>
          {notas(cantidad)}
          {miNota !== null && <b className={styles.chip}>la tuya · {miNota}%</b>}
        </span>
      </figcaption>

      <div className={styles.plot} aria-hidden="true" onPointerLeave={() => setApuntada(null)}>
        <div className={styles.grilla}>
          <span />
          <span />
          <span />
        </div>
        <div className={styles.barras}>
          {histograma.map((n, i) => (
            <div
              key={i}
              className={styles.columna}
              data-mia={i === mia || undefined}
              data-apuntada={i === apuntada || undefined}
              onPointerEnter={() => setApuntada(i)}
              onPointerDown={() => setApuntada(i)}
              style={{ '--alto': n / maximo, '--orden': i }}
            >
              <span className={styles.barra} data-vacia={n === 0 || undefined} />
              {i === mia && <span className={styles.etiquetaMia}>vos</span>}
              {i === apuntada && (
                <span className={styles.tooltip}>
                  <b>{rango(i)} %</b>
                  {notas(n)}
                </span>
              )}
            </div>
          ))}
        </div>
        {promedio !== null && (
          <span className={styles.promedioLinea} style={{ left: montado ? `${promedio}%` : '0%' }}>
            <span>prom.</span>
          </span>
        )}
        <div className={styles.eje}>
          <span>0</span>
          <span>50</span>
          <span>100</span>
        </div>
      </div>

      <table className={styles.soloLectores}>
        <caption>Notas de todos los visitantes, por rango</caption>
        <thead>
          <tr>
            <th scope="col">Rango</th>
            <th scope="col">Notas</th>
          </tr>
        </thead>
        <tbody>
          {histograma.map((n, i) => (
            <tr key={i}>
              <th scope="row">{rango(i)} %</th>
              <td>{n}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
