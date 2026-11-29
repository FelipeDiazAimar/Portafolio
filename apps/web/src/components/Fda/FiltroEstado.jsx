'use client';

import { ESTADOS, ETIQUETAS_ESTADO } from '@/lib/cvs.js';
import styles from './Fda.module.css';

// Filtro por estado: fichas con la cantidad de CVs de cada uno. Una sola activa a la vez.
export default function FiltroEstado({ valor, alCambiar, cuentas }) {
  const opciones = [['todos', 'Todos', cuentas.todos], ...ESTADOS.map((e) => [e, ETIQUETAS_ESTADO[e], cuentas[e] ?? 0])];
  return (
    <div className={styles.fichas} role="radiogroup" aria-label="Filtrar por estado">
      {opciones.map(([id, texto, cantidad]) => {
        const activa = valor === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={activa}
            disabled={cantidad === 0 && !activa}
            className={`${styles.ficha} ${activa ? styles.fichaActiva : ''} ${id !== 'todos' ? styles[`punto_${id}`] : ''}`}
            onClick={() => alCambiar(id)}
          >
            {id !== 'todos' && <span className={styles.fichaPunto} aria-hidden="true" />}
            {texto}
            <span className={styles.fichaCuenta}>{cantidad}</span>
          </button>
        );
      })}
    </div>
  );
}
