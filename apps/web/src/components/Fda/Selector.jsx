'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Ico from './Iconos.jsx';
import styles from './Fda.module.css';

const normalizar = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Select propio con buscador (combobox). `opciones`: [[valor, etiqueta], …]; `puntos`: clases de color por valor.
// `buscable` muestra el buscador (por defecto, solo si hay más de 7 opciones); sin él la lista igual se maneja con el teclado.
export default function Selector({ valor, alCambiar, opciones, etiqueta, puntoDe, placeholder = 'Buscar…', buscable }) {
  const conBuscador = buscable ?? opciones.length > 7;
  const [abierto, setAbierto] = useState(false);
  const [consulta, setConsulta] = useState('');
  const [activo, setActivo] = useState(0);
  const raiz = useRef(null);
  const boton = useRef(null);
  const entrada = useRef(null);
  const id = useId();

  const visibles = useMemo(() => {
    const q = normalizar(consulta.trim());
    return q ? opciones.filter(([, texto]) => normalizar(texto).includes(q)) : opciones;
  }, [opciones, consulta]);
  const actual = opciones.find(([v]) => v === valor);

  function abrir() {
    setConsulta('');
    setActivo(Math.max(0, opciones.findIndex(([v]) => v === valor)));
    setAbierto(true);
  }

  function cerrar(devolverFoco = true) {
    setAbierto(false);
    if (devolverFoco) boton.current?.focus();
  }

  function elegir(v) {
    alCambiar(v);
    cerrar();
  }

  useEffect(() => {
    if (!abierto) return undefined;
    entrada.current?.focus();
    const fuera = (e) => {
      if (!raiz.current?.contains(e.target)) setAbierto(false);
    };
    document.addEventListener('pointerdown', fuera);
    return () => document.removeEventListener('pointerdown', fuera);
  }, [abierto]);

  // la opción activa siempre queda a la vista
  useEffect(() => {
    if (abierto) document.getElementById(`${id}-${activo}`)?.scrollIntoView({ block: 'nearest' });
  }, [abierto, activo, id]);

  function alTeclear(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActivo((i) => Math.min(visibles.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActivo((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (visibles[activo]) elegir(visibles[activo][0]);
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      cerrar();
    } else if (e.key === 'Tab') {
      setAbierto(false);
    }
  }

  return (
    <div className={styles.selector} ref={raiz}>
      <button
        ref={boton}
        type="button"
        className={styles.selectorBoton}
        role="combobox"
        aria-label={etiqueta}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={abierto ? `${id}-lista` : undefined}
        onClick={() => (abierto ? cerrar(false) : abrir())}
        onKeyDown={(e) => {
          if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !abierto) {
            e.preventDefault();
            abrir();
          }
        }}
      >
        {puntoDe && <span className={`${styles.fichaPunto} ${styles[puntoDe(valor)] ?? ''}`} aria-hidden="true" />}
        <span className={styles.selectorTexto}>{actual ? actual[1] : 'Elegir…'}</span>
        <Ico nombre="abajo" tam={14} className={styles.flechita} />
      </button>

      {abierto && (
        <div className={styles.selectorPanel}>
          <div className={conBuscador ? styles.selectorBusca : styles.ocultoVisual}>
            {conBuscador && <Ico nombre="busqueda" tam={15} />}
            <input
              ref={entrada}
              value={consulta}
              onChange={(e) => {
                setConsulta(e.target.value);
                setActivo(0);
              }}
              onKeyDown={alTeclear}
              placeholder={placeholder}
              role="combobox"
              aria-expanded="true"
              aria-controls={`${id}-lista`}
              aria-activedescendant={visibles[activo] ? `${id}-${activo}` : undefined}
              aria-label={`Buscar en ${etiqueta}`}
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <ul className={styles.selectorLista} role="listbox" id={`${id}-lista`} aria-label={etiqueta}>
            {visibles.map(([v, texto], i) => (
              <li
                key={v}
                id={`${id}-${i}`}
                role="option"
                aria-selected={v === valor}
                className={`${styles.selectorOpcion} ${i === activo ? styles.selectorActiva : ''}`}
                onPointerEnter={() => setActivo(i)}
                onClick={() => elegir(v)}
              >
                {puntoDe && <span className={`${styles.fichaPunto} ${styles[puntoDe(v)] ?? ''}`} aria-hidden="true" />}
                <span className={styles.opcionTexto}>{texto}</span>
                {v === valor && <Ico nombre="check" tam={14} className={styles.opcionCheck} />}
              </li>
            ))}
            {!visibles.length && <li className={styles.selectorVacio}>Nada coincide con “{consulta}”</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
