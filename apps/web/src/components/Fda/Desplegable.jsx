'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Ico from './Iconos.jsx';
import styles from './Fda.module.css';

// Botón + panel flotante (menú). Cierra al hacer click afuera o con Esc; ↑ ↓ mueven entre opciones.
// `children` es una función ({ cerrar }) que devuelve las opciones (usar <OpcionMenu/>).
export default function Desplegable({ icono, etiqueta, titulo, alineacion = 'izquierda', tipo = 'menu', ancho = false, activo = false, soloIcono = false, controlado, children }) {
  const [interno, setInterno] = useState(false);
  // `controlado` ({ abierto, setAbierto }) deja abrirlo desde un atajo de teclado
  const abierto = controlado ? controlado.abierto : interno;
  const setAbierto = controlado ? controlado.setAbierto : setInterno;
  const raiz = useRef(null);
  const boton = useRef(null);
  const panel = useRef(null);
  const id = useId();

  const cerrar = useCallback((devolverFoco = false) => {
    setAbierto(false);
    if (devolverFoco) boton.current?.focus();
  }, [setAbierto]);

  useEffect(() => {
    if (!abierto) return undefined;
    const fuera = (e) => {
      if (!raiz.current?.contains(e.target)) setAbierto(false);
    };
    document.addEventListener('pointerdown', fuera);
    // al abrir, el foco va a la opción marcada (o a la primera); en un panel, al elemento marcado con data-foco
    if (tipo === 'panel') {
      panel.current?.querySelector('[data-foco]')?.focus();
    } else {
      const opciones = panel.current?.querySelectorAll('[role^="menuitem"]');
      (panel.current?.querySelector('[aria-checked="true"]') ?? opciones?.[0])?.focus();
    }
    return () => document.removeEventListener('pointerdown', fuera);
  }, [abierto, tipo, setAbierto]);

  function alTeclear(e) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      cerrar(true);
      return;
    }
    if (tipo === 'panel' || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    const opciones = [...(panel.current?.querySelectorAll('[role^="menuitem"]') ?? [])];
    if (!opciones.length) return;
    const i = opciones.indexOf(document.activeElement);
    const sig = e.key === 'ArrowDown' ? (i + 1) % opciones.length : (i - 1 + opciones.length) % opciones.length;
    e.preventDefault();
    opciones[sig]?.focus();
  }

  return (
    <div className={`${styles.desplegable} ${ancho ? styles.desplegableAncho : ''}`} ref={raiz} onKeyDown={alTeclear}>
      <button
        ref={boton}
        type="button"
        title={titulo}
        className={`${activo ? styles.botonActivo : ''} ${soloIcono ? styles.circular : ''}`}
        aria-label={soloIcono ? titulo : undefined}
        aria-haspopup={tipo === 'panel' ? 'dialog' : 'menu'}
        aria-expanded={abierto}
        aria-controls={abierto ? id : undefined}
        onClick={() => setAbierto((v) => !v)}
      >
        {icono && <Ico nombre={icono} />}
        {etiqueta && <span className={styles.desplegableTexto}>{etiqueta}</span>}
        {!soloIcono && <Ico nombre="abajo" tam={12} className={styles.flechita} />}
      </button>
      {abierto && (
        <div className={`${styles.panelFlotante} ${alineacion === 'derecha' ? styles.alDerecha : ''}`} role={tipo === 'panel' ? 'dialog' : 'menu'} aria-label={titulo} id={id} ref={panel}>
          {children({ cerrar: () => cerrar(true) })}
        </div>
      )}
    </div>
  );
}

// Una opción del menú: botón, o enlace si lleva `href`. `marcada` la muestra como elegida (menuitemradio).
export function OpcionMenu({ icono, marcada, href, onClick, children, ...resto }) {
  const rol = marcada === undefined ? 'menuitem' : 'menuitemradio';
  const contenido = (
    <>
      {icono && <Ico nombre={icono} />}
      <span className={styles.opcionTexto}>{children}</span>
      {marcada && <Ico nombre="check" tam={14} className={styles.opcionCheck} />}
    </>
  );
  if (href) {
    return (
      <a role={rol} className={styles.opcion} href={href} onClick={onClick} {...resto}>
        {contenido}
      </a>
    );
  }
  return (
    <button type="button" role={rol} aria-checked={marcada} className={styles.opcion} onClick={onClick} {...resto}>
      {contenido}
    </button>
  );
}
