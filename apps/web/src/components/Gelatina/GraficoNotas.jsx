'use client';

// Después de ponerle nota a la gelatina: el promedio de todos (número grande) y cómo se reparten
// las notas por décimas (histograma de una sola serie, con la décima propia marcada y nombrada).
// Pasar el mouse o tocar una barra muestra cuántas notas tiene. Para lectores de pantalla, una tabla.
import { useState } from 'react';
import styles from './GraficoNotas.module.css';

const rango = (i) => (i === 9 ? '90–100' : `${i * 10}–${i * 10 + 9}`);
const notas = (n) => `${n} ${n === 1 ? 'nota' : 'notas'}`;

export default function GraficoNotas({ resumen, miNota }) {
  const [apuntada, setApuntada] = useState(null);
  const { cantidad, promedio, histograma } = resumen;
  const maximo = Math.max(1, ...histograma);
  const mia = miNota === null ? -1 : Math.min(9, Math.floor(miNota / 10));

  return (
    <figure className={styles.grafico}>
      <figcaption className={styles.cabeza}>
        <span className={styles.kicker}>Promedio de todos</span>
        <span className={styles.promedio}>
          {promedio === null ? '—' : Math.round(promedio)}
          <small>%</small>
        </span>
        <span className={styles.cuenta}>
          {notas(cantidad)}
          {miNota !== null ? ` · la tuya: ${miNota} %` : ''}
        </span>
      </figcaption>

      <div className={styles.plot} aria-hidden="true" onPointerLeave={() => setApuntada(null)}>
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
          <span className={styles.promedioLinea} style={{ left: `${promedio}%` }}>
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
