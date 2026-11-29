'use client';

import { useEffect, useRef } from 'react';
import Ico from './Iconos.jsx';
import styles from './Fda.module.css';

// Campo de búsqueda propio: lupa, botón para limpiar y atajo "/" para enfocarlo desde cualquier lado.
export default function Buscador({ valor, alCambiar, placeholder = 'Buscar' }) {
  const entrada = useRef(null);

  useEffect(() => {
    const atajo = (e) => {
      const en = document.activeElement;
      const escribiendo = en && (en.tagName === 'INPUT' || en.tagName === 'TEXTAREA' || en.isContentEditable);
      if (e.key === '/' && !escribiendo && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        entrada.current?.focus();
      }
    };
    document.addEventListener('keydown', atajo);
    return () => document.removeEventListener('keydown', atajo);
  }, []);

  return (
    <div className={styles.buscador} role="search">
      <Ico nombre="busqueda" tam={16} className={styles.buscadorLupa} />
      <input
        ref={entrada}
        type="text"
        value={valor}
        onChange={(e) => alCambiar(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && valor) {
            e.stopPropagation();
            alCambiar('');
          }
        }}
        placeholder={placeholder}
        aria-label="Buscar CVs"
        autoComplete="off"
        spellCheck={false}
      />
      {valor ? (
        <button type="button" className={styles.buscadorLimpiar} onClick={() => { alCambiar(''); entrada.current?.focus(); }} aria-label="Borrar búsqueda">
          <Ico nombre="cerrar" tam={14} />
        </button>
      ) : (
        <kbd className={styles.buscadorTecla} aria-hidden="true">/</kbd>
      )}
    </div>
  );
}
