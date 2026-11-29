'use client';

// Panel para probar el medio tono del retrato en vivo: se abre con ?ajustarMediotono en la URL.
// Los puntos quedan armados sobre el hero mientras se mueven los sliders; "Repetir" corre la entrada
// entera (con el paso a la foto incluido si está marcado). Abajo, los valores para pasarlos al código
// (MEDIOTONO en MediotonoRetrato.jsx).
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MEDIOTONO } from './MediotonoRetrato.jsx';
import styles from './AjustesMediotono.module.css';

export const PARAMETRO_AJUSTE = 'ajustarMediotono';

export function quiereAjustarMediotono() {
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).has(PARAMETRO_AJUSTE);
}

export default function AjustesMediotono({ ajustes, alCambiar, alRepetir, verFoto, alVerFoto }) {
  const [montado, setMontado] = useState(false);
  const [abierto, setAbierto] = useState(true);
  const [copiado, setCopiado] = useState(false);
  const [telefono, setTelefono] = useState(false);
  useEffect(() => {
    setMontado(true);
    setTelefono(window.innerWidth < 640);
  }, []);
  if (!montado) return null;

  const campoPuntos = telefono ? 'puntosTelefono' : 'puntosPc';
  const sliders = [
    { campo: campoPuntos, etiqueta: `Puntos a lo ancho (${telefono ? 'teléfono' : 'PC'})`, min: 20, max: 180, paso: 1, formato: (v) => Math.round(v) },
    { campo: 'contraste', etiqueta: 'Contraste (curva)', min: 0.5, max: 3, paso: 0.05, formato: (v) => v.toFixed(2) },
    { campo: 'tamano', etiqueta: 'Tamaño del punto', min: 0.25, max: 0.8, paso: 0.01, formato: (v) => v.toFixed(2) },
    { campo: 'acento', etiqueta: 'Puntos azules', min: 0, max: 0.6, paso: 0.01, formato: (v) => `${Math.round(v * 100)} %` },
  ];
  const texto = `puntosPc: ${Math.round(ajustes.puntosPc)}, puntosTelefono: ${Math.round(ajustes.puntosTelefono)}, contraste: ${ajustes.contraste.toFixed(2)}, tamano: ${ajustes.tamano.toFixed(2)}, acento: ${ajustes.acento.toFixed(2)}`;

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1400);
    } catch {
      /* sin portapapeles: el texto queda a la vista para copiarlo a mano */
    }
  };

  return createPortal(
    <aside className={styles.panel} data-abierto={abierto} aria-label="Ajustes del medio tono">
      <button type="button" className={styles.cabeza} onClick={() => setAbierto((v) => !v)} aria-expanded={abierto}>
        <span>Medio tono</span>
        <span aria-hidden="true">{abierto ? '–' : '+'}</span>
      </button>
      {abierto && (
        <div className={styles.cuerpo}>
          {sliders.map(({ campo, etiqueta, min, max, paso, formato }) => (
            <label key={campo} className={styles.fila}>
              <span className={styles.etiqueta}>
                {etiqueta}
                <b>{formato(ajustes[campo])}</b>
              </span>
              <input type="range" min={min} max={max} step={paso} value={ajustes[campo]} onChange={(e) => alCambiar({ ...ajustes, [campo]: Number(e.target.value) })} />
            </label>
          ))}
          <label className={styles.casilla}>
            <input type="checkbox" checked={verFoto} onChange={(e) => alVerFoto(e.target.checked)} />
            Al repetir, pasar a la foto (como en la página)
          </label>
          <div className={styles.botones}>
            <button type="button" onClick={alRepetir}>
              Repetir animación
            </button>
            <button type="button" onClick={() => alCambiar({ ...MEDIOTONO })}>
              Restablecer
            </button>
          </div>
          <div className={styles.valores}>
            <code>{texto}</code>
            <button type="button" onClick={copiar}>
              {copiado ? 'Copiado ✓' : 'Copiar valores'}
            </button>
          </div>
        </div>
      )}
    </aside>,
    document.body
  );
}
