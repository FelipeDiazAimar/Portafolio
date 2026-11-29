'use client';

import useRendimiento from '@/hooks/useRendimiento.js';
import styles from './InterruptorRendimiento.module.css';

// Modo rendimiento en el menú del teléfono (en pantallas anchas está la píldora del header, que acá
// se oculta). Mismo estado que esa píldora: useRendimiento lo guarda y avisa a las escenas.
export default function InterruptorRendimiento() {
  const { activo, alternar } = useRendimiento();
  return (
    <button type="button" role="switch" aria-checked={activo} className={styles.boton} onClick={alternar}>
      <span className={styles.etiqueta}>Modo rendimiento</span>
      <span className={styles.pista} data-activo={activo ? 'true' : 'false'} aria-hidden="true">
        <span className={styles.perilla} />
      </span>
    </button>
  );
}
