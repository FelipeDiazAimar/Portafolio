'use client';

import Desplegable from './Desplegable.jsx';
import styles from './Fda.module.css';

// Atajos de teclado de /fda. Se ignoran mientras se escribe en un campo o en la hoja.
export const ATAJOS = [
  [['/'], 'Buscar en la lista'],
  [['N'], 'Nuevo CV'],
  [['C'], 'Copiar el CV abierto'],
  [['P'], 'Descargar el PDF del CV abierto'],
  [['H'], 'Volver a “Qué sigue”'],
  [['Ctrl', 'S'], 'Guardar'],
  [['↑', '↓'], 'Moverse por la lista'],
  [['?'], 'Ver estos atajos'],
];

export default function Atajos({ abierto, setAbierto }) {
  return (
    <Desplegable tipo="panel" icono="teclado" soloIcono titulo="Atajos de teclado" alineacion="derecha" controlado={{ abierto, setAbierto }}>
      {() => (
        <div className={styles.atajosPanel}>
          <h2 className={styles.datosTitulo}>Atajos de teclado</h2>
          <dl className={styles.atajosLista}>
            {ATAJOS.map(([teclas, texto]) => (
              <div key={texto}>
                <dt>
                  {teclas.map((t) => <kbd key={t} className={styles.tecla}>{t}</kbd>)}
                </dt>
                <dd>{texto}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Desplegable>
  );
}
