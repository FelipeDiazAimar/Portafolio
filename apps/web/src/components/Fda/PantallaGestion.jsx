'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Ico from './Iconos.jsx';
import Login from './Login.jsx';
import { estadoSesion, salir } from './api.js';
import fda from './Fda.module.css';
import styles from './Gestion.module.css';

function alternarTema() {
  const raiz = document.documentElement;
  const actual = raiz.getAttribute('data-theme') ?? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  const nuevo = actual === 'light' ? 'dark' : 'light';
  raiz.setAttribute('data-theme', nuevo);
  try {
    localStorage.setItem('theme', nuevo);
  } catch {
    // sin localStorage: el tema vale sólo para esta visita
  }
}

const SECCIONES = [
  { clave: 'cvs', texto: 'CVs', href: '/fda' },
  { clave: 'postulaciones', texto: 'Postulaciones', href: '/postulaciones' },
  { clave: 'datos', texto: 'Datos', href: '/datos' },
];

// Marco de las pantallas /postulaciones y /datos: misma sesión y misma barra que /fda. Si no hay sesión muestra el login.
// `children` recibe { avisar } para mostrar avisos y { alExpirar } para volver al login si la sesión caduca (401).
export default function PantallaGestion({ actual, titulo, children }) {
  const [fase, setFase] = useState('cargando'); // cargando | login | app
  const [habilitado, setHabilitado] = useState(true);
  const [aviso, setAviso] = useState(null);
  const temporizador = useRef(null);

  const avisar = useCallback((texto, tipo = 'ok') => {
    clearTimeout(temporizador.current);
    setAviso({ texto, tipo });
    temporizador.current = setTimeout(() => setAviso(null), tipo === 'error' ? 8000 : 3500);
  }, []);

  // estable: las pantallas lo usan como dependencia de sus efectos
  const alExpirar = useCallback(() => setFase('login'), []);

  useEffect(() => {
    estadoSesion()
      .then((estado) => {
        setHabilitado(estado.habilitado);
        setFase(estado.sesion ? 'app' : 'login');
      })
      .catch(() => setFase('login'));
  }, []);

  if (fase === 'cargando') return <div className={`${fda.tema} ${fda.login}`}><p className={fda.tenue}>Cargando…</p></div>;
  if (fase === 'login') return <Login habilitado={habilitado} alEntrar={() => setFase('app')} />;

  return (
    <div className={`${fda.tema} ${fda.app} ${styles.pagina}`}>
      <header className={styles.barra}>
        <a className={styles.marca} href="/fda" title="Volver a los CVs">
          <span className={fda.logo} aria-hidden="true">C</span>
          <strong>{titulo}</strong>
        </a>
        <nav className={styles.navegacion} aria-label="Secciones">
          {SECCIONES.map((s) => (
            <a key={s.clave} href={s.href} className={`${styles.pestana} ${s.clave === actual ? styles.pestanaActual : ''}`} aria-current={s.clave === actual ? 'page' : undefined}>
              {s.texto}
            </a>
          ))}
        </nav>
        <span className={styles.espacio} />
        <button type="button" className={fda.circular} onClick={alternarTema} aria-label="Cambiar tema" title="Cambiar tema"><Ico nombre="luna" /></button>
        <button
          type="button"
          className={fda.circular}
          onClick={async () => {
            await salir().catch(() => {});
            setFase('login');
          }}
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
        >
          <Ico nombre="salir" />
        </button>
      </header>

      <main className={styles.contenido}>{children({ avisar, alExpirar })}</main>

      {aviso && (
        <div className={`${styles.aviso} ${aviso.tipo === 'error' ? styles.avisoError : ''}`} role="status">{aviso.texto}</div>
      )}
    </div>
  );
}
