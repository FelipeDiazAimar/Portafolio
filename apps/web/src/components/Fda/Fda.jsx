'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Ico from './Iconos.jsx';
import Login from './Login.jsx';
import EditorCv from './EditorCv.jsx';
import { borrarCv, crearCv, duplicarCv, estadoSesion, leerCv, leerHtmlBase, listarCvs, marcarOficial, salir } from './api.js';
import { ESTADOS, ETIQUETAS_ESTADO } from '@/lib/cvs.js';
import styles from './Fda.module.css';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const hoy = () => new Date().toISOString().slice(0, 10);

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

// ABM de CVs (/fda): lista a la izquierda, editor a la derecha. Todo lo que toca datos pasa por /api/fda.
export default function Fda() {
  const [fase, setFase] = useState('cargando'); // cargando | login | app
  const [habilitado, setHabilitado] = useState(true);
  const [lista, setLista] = useState([]);
  const [errorLista, setErrorLista] = useState(null);
  const [idActual, setIdActual] = useState(null);
  const [cvActual, setCvActual] = useState(null);
  const [cargandoCv, setCargandoCv] = useState(false);
  const [sucio, setSucio] = useState(false);
  const [pendiente, setPendiente] = useState(null); // id al que se quiere ir con cambios sin guardar
  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('todos');
  const [aviso, setAviso] = useState(null);
  const [ocupadoGlobal, setOcupadoGlobal] = useState(false);
  const [verEditorMovil, setVerEditorMovil] = useState(false);
  const editorRef = useRef(null);
  const temporizadorAviso = useRef(null);

  const avisar = useCallback((texto, tipo = 'ok') => {
    clearTimeout(temporizadorAviso.current);
    setAviso({ texto, tipo });
    temporizadorAviso.current = setTimeout(() => setAviso(null), tipo === 'error' ? 6000 : 2200);
  }, []);

  const cargarLista = useCallback(async () => {
    try {
      const datos = await listarCvs();
      setLista(datos);
      setErrorLista(null);
      return datos;
    } catch (err) {
      if (err.status === 401) {
        setFase('login');
        return [];
      }
      setErrorLista(err);
      return [];
    }
  }, []);

  // arranque: ¿hay sesión?
  useEffect(() => {
    estadoSesion()
      .then(async (estado) => {
        setHabilitado(estado.habilitado);
        if (estado.sesion) {
          setFase('app');
          await cargarLista();
        } else {
          setFase('login');
        }
      })
      .catch(() => setFase('login'));
  }, [cargarLista]);

  const abrir = useCallback(
    async (id) => {
      setIdActual(id);
      setPendiente(null);
      setSucio(false);
      setVerEditorMovil(true);
      setCargandoCv(true);
      try {
        setCvActual(await leerCv(id));
      } catch (err) {
        avisar(err.message, 'error');
        setCvActual(null);
      } finally {
        setCargandoCv(false);
      }
    },
    [avisar],
  );

  // cambiar de CV: si hay cambios sin guardar, primero se pregunta
  const elegir = (id) => {
    if (id === idActual) {
      setVerEditorMovil(true);
      return;
    }
    if (sucio) setPendiente(id);
    else abrir(id);
  };

  async function guardarYCambiar() {
    try {
      await editorRef.current?.guardar();
      abrir(pendiente);
    } catch {
      // el editor ya mostró el error
    }
  }

  // El editor guardó: se refresca la fila de la lista sin recargarla toda.
  const alActualizar = useCallback((cv) => {
    const { html, ...meta } = cv; // eslint-disable-line no-unused-vars
    setLista((l) => l.map((fila) => (fila.id === cv.id ? meta : fila)));
    setCvActual((actual) => (actual?.id === cv.id ? { ...actual, ...cv } : actual));
  }, []);

  async function ejecutar(accion) {
    setOcupadoGlobal(true);
    try {
      return await accion();
    } catch (err) {
      avisar(err.message, 'error');
      return null;
    } finally {
      setOcupadoGlobal(false);
    }
  }

  async function nuevoCv() {
    if (sucio) {
      avisar('Guardá o descartá los cambios del CV abierto primero', 'error');
      return;
    }
    const creado = await ejecutar(async () => {
      const html = await leerHtmlBase();
      return crearCv({ titulo: 'CV nuevo', fecha: hoy(), html, notas: 'Armado a partir del CV oficial.' });
    });
    if (creado) {
      await cargarLista();
      await abrir(creado.id);
      avisar('CV creado: editá el título y el contexto del trabajo');
    }
  }

  async function cargarBaseComoOficial() {
    const creado = await ejecutar(async () => {
      const html = await leerHtmlBase();
      return crearCv({ titulo: 'CV general (base)', fecha: hoy(), html, oficial: true, notas: 'CV base con el dominio actual del portafolio.' });
    });
    if (creado) {
      await cargarLista();
      await abrir(creado.id);
      avisar('CV base cargado como oficial');
    }
  }

  async function duplicar(id) {
    const copia = await ejecutar(() => duplicarCv(id));
    if (copia) {
      await cargarLista();
      await abrir(copia.id);
      avisar('Copia creada');
    }
  }

  async function hacerOficial(id) {
    const cv = await ejecutar(() => marcarOficial(id));
    if (cv) {
      await cargarLista();
      setCvActual((actual) => (actual?.id === id ? { ...actual, ...cv } : actual));
      avisar('Ahora es el CV oficial del portafolio');
    }
  }

  async function borrar(id) {
    const ok = await ejecutar(() => borrarCv(id));
    if (ok) {
      const datos = await cargarLista();
      setSucio(false);
      setCvActual(null);
      setIdActual(null);
      setVerEditorMovil(false);
      avisar('CV borrado');
      if (datos.length && window.innerWidth > 900) abrir(datos[0].id);
    }
  }

  async function cerrarSesion() {
    await salir().catch(() => {});
    setLista([]);
    setCvActual(null);
    setIdActual(null);
    setFase('login');
  }

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return lista.filter((cv) => {
      if (estadoFiltro !== 'todos' && cv.estado !== estadoFiltro) return false;
      if (!q) return true;
      return [cv.titulo, cv.puesto, cv.empresa, cv.contexto, cv.notas].some((t) => t?.toLowerCase().includes(q));
    });
  }, [lista, busqueda, estadoFiltro]);

  if (fase === 'cargando') return <div className={`${styles.tema} ${styles.login}`}><p className={styles.tenue}>Cargando…</p></div>;
  if (fase === 'login') {
    return (
      <Login
        habilitado={habilitado}
        alEntrar={async () => {
          setFase('app');
          const datos = await cargarLista();
          if (datos.length && window.innerWidth > 900) abrir((datos.find((c) => c.oficial) ?? datos[0]).id);
        }}
      />
    );
  }

  return (
    <div className={`${styles.tema} ${styles.app} ${verEditorMovil ? styles.verEditor : ''}`}>
      <header className={styles.barra}>
        <button type="button" className={styles.soloMovil} onClick={() => setVerEditorMovil(false)} aria-label="Volver a la lista">
          <Ico nombre="atras" />
        </button>
        <strong className={styles.marca}>FDA<span> CVs</span></strong>
        <span className={styles.espacio} />
        <button type="button" onClick={nuevoCv} disabled={ocupadoGlobal} className={styles.primario}>
          <Ico nombre="mas" /> <span className={styles.ocultoChico}>Nuevo CV</span>
        </button>
        <button type="button" onClick={alternarTema} aria-label="Cambiar tema"><Ico nombre="luna" /></button>
        <button type="button" onClick={cerrarSesion} aria-label="Cerrar sesión"><Ico nombre="salir" /></button>
      </header>

      <aside className={styles.lateral}>
        <div className={styles.filtros}>
          <label className={styles.buscador}>
            <Ico nombre="busqueda" tam={15} />
            <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por puesto, empresa, contexto…" aria-label="Buscar CVs" />
          </label>
          <select value={estadoFiltro} onChange={(e) => setEstadoFiltro(e.target.value)} aria-label="Filtrar por estado">
            <option value="todos">Todos</option>
            {ESTADOS.map((e) => <option key={e} value={e}>{ETIQUETAS_ESTADO[e]}</option>)}
          </select>
        </div>

        {errorLista && (
          <div className={styles.errorCaja} role="alert">
            <strong>{errorLista.codigo === 'sin_tabla' ? 'Falta crear la tabla de CVs' : 'No pude cargar los CVs'}</strong>
            <p>{errorLista.message}</p>
            <button type="button" onClick={cargarLista}>Reintentar</button>
          </div>
        )}

        <ul className={styles.lista}>
          {visibles.map((cv) => (
            <li key={cv.id}>
              <button type="button" className={`${styles.tarjeta} ${cv.id === idActual ? styles.tarjetaActiva : ''}`} onClick={() => elegir(cv.id)}>
                <span className={styles.dia} aria-hidden="true">
                  <b>{cv.fecha.slice(8, 10)}</b>
                  <small>{MESES[Number(cv.fecha.slice(5, 7)) - 1]}</small>
                </span>
                <span className={styles.tarjetaCuerpo}>
                  <span className={styles.tarjetaTitulo}>
                    {cv.oficial && <Ico nombre="estrella" tam={13} className={styles.estrella} />}
                    {cv.titulo}
                  </span>
                  <span className={styles.tarjetaPuesto}>{[cv.puesto, cv.empresa].filter(Boolean).join(' · ') || 'Sin puesto ni empresa'}</span>
                  <span className={`${styles.estado} ${styles[`estado_${cv.estado}`]}`}>{ETIQUETAS_ESTADO[cv.estado]}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        {!errorLista && !lista.length && (
          <div className={styles.vacio}>
            <p>Todavía no hay CVs guardados.</p>
            <button type="button" className={styles.primario} onClick={cargarBaseComoOficial} disabled={ocupadoGlobal}>
              Cargar el CV base como oficial
            </button>
          </div>
        )}
        {!errorLista && lista.length > 0 && !visibles.length && <p className={styles.vacio}>Ningún CV coincide con la búsqueda.</p>}
      </aside>

      <div className={styles.principal}>
        {pendiente && (
          <div className={styles.banner} role="alert">
            Hay cambios sin guardar en este CV.
            <button type="button" className={styles.primario} onClick={guardarYCambiar}>Guardar y cambiar</button>
            <button type="button" className={styles.peligroSuave} onClick={() => abrir(pendiente)}>Descartar y cambiar</button>
            <button type="button" onClick={() => setPendiente(null)}>Seguir editando</button>
          </div>
        )}
        {cargandoCv && <p className={styles.centro}>Cargando CV…</p>}
        {!cargandoCv && cvActual && (
          <EditorCv
            // al marcar como oficial se recrea el editor (esa acción exige no tener cambios pendientes)
            key={`${cvActual.id}:${cvActual.oficial}`}
            ref={editorRef}
            cv={cvActual}
            alActualizar={alActualizar}
            alDuplicar={duplicar}
            alOficial={hacerOficial}
            alBorrar={borrar}
            alCambiarSucio={setSucio}
            avisar={avisar}
          />
        )}
        {!cargandoCv && !cvActual && <p className={styles.centro}>Elegí un CV de la lista o creá uno nuevo.</p>}
      </div>

      {aviso && <div className={`${styles.aviso} ${aviso.tipo === 'error' ? styles.avisoError : ''}`} role="status">{aviso.texto}</div>}
    </div>
  );
}
