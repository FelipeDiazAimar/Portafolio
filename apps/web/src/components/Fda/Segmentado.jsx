'use client';

import styles from './Fda.module.css';

// Selector de una opción entre pocas, a la vista (reemplaza al <select> nativo).
export default function Segmentado({ valor, alCambiar, opciones, etiqueta }) {
  return (
    <div className={styles.segmentado} role="radiogroup" aria-label={etiqueta}>
      {opciones.map(([id, texto]) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={valor === id}
          className={`${styles.segmento} ${valor === id ? styles.segmentoActivo : ''} ${styles[`punto_${id}`] ?? ''}`}
          onClick={() => alCambiar(id)}
        >
          <span className={styles.fichaPunto} aria-hidden="true" />
          {texto}
        </button>
      ))}
    </div>
  );
}
