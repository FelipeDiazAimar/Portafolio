'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './Fda.module.css';

// Hoja A4 del CV: 210 × 297 mm a 96 dpi.
const ANCHO = 794;
const ALTO = 1123;

// Muestra el HTML del CV como hoja A4 escalada al ancho disponible. Va en un iframe sin permisos
// (sandbox vacío): el HTML del CV no puede ejecutar scripts ni tocar el ABM.
export default function VistaHoja({ html }) {
  const caja = useRef(null);
  const [escala, setEscala] = useState(0.6);

  useEffect(() => {
    const el = caja.current;
    if (!el) return undefined;
    const medir = () => setEscala(Math.min(1.25, Math.max(0.2, (el.clientWidth - 2) / ANCHO)));
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  return (
    <div ref={caja} className={styles.hojaCaja} style={{ height: ALTO * escala + 2 }}>
      <iframe
        title="Vista previa del CV"
        className={styles.hojaMarco}
        sandbox=""
        srcDoc={html}
        style={{ width: ANCHO, height: ALTO, transform: `scale(${escala})` }}
      />
    </div>
  );
}
