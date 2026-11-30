'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Ico from './Iconos.jsx';
import Login from './Login.jsx';
import EditorCv from './EditorCv.jsx';
import PanelLista from './PanelLista.jsx';
import Seguimiento from './Seguimiento.jsx';
import Atajos from './Atajos.jsx';
import { borrarCv, crearCv, duplicarCv, estadoSesion, leerCv, leerHtmlBase, listarCvs, marcarOficial, restaurarCv, salir } from './api.js';
import styles from './Fda.module.css';

const hoy = () => new Date().toISOString().slice(0, 10);
const SEGUIMIENTO = '__seguimiento__'; // destino especial: la pantalla "Qué sigue"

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
  const [aviso, setAviso] = useState(null);
  const [ocupadoGlobal, setOcupadoGlobal] = useState(false);
  const [verEditorMovil, setVerEditorMovil] = useState(false);
  const [ayuda, setAyuda] = useState(false);
  const editorRef = useRef(null);
  const temporizadorAviso = useRef(null);

  // `accion` ({ texto, hacer }) suma un botón al aviso, por ejemplo "Deshacer" (dura más para dar tiempo)
  const avisar = useCallback((texto, tipo = 'ok', accion = null) => {
    clearTimeout(temporizadorAviso.current);
    setAviso({ texto, tipo, accion });
    temporizadorAviso.current = setTimeout(() => setAviso(null), accion ? 10000 : tipo === 'error' ? 8000 : 3500);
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

  // cambios sin guardar: el navegador avisa antes de cerrar o recargar la pestaña
  useEffect(() => {
    if (!sucio) return undefined;
    const avisarSalida = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', avisarSalida);
    return () => window.removeEventListener('beforeunload', avisarSalida);
  }, [sucio]);

  // la IA también guarda CVs por consola: al volver a la pestaña se refresca la lista (si no hay nada sin guardar)
  useEffect(() => {
    if (fase !== 'app' || sucio) return undefined;
    const alVolver = () => {
      if (document.visibilityState === 'visible') cargarLista();
    };
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener('focus', alVolver);
    return () => {
      document.removeEventListener('visibilitychange', alVolver);
      window.removeEventListener('focus', alVolver);
    };
  }, [fase, sucio, cargarLista]);

  const abrir = useCallback(
    async (id) => {
      setPendiente(null);
      setSucio(false);
      setVerEditorMovil(true);
      if (id === SEGUIMIENTO) {
        setIdActual(null);
        setCvActual(null);
        return;
      }
      setIdActual(id);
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

  const irASeguimiento = () => {
    if (sucio) setPendiente(SEGUIMIENTO);
    else abrir(SEGUIMIENTO);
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
      avisar(`Ahora es el CV oficial del portafolio en ${cv.idioma === 'en' ? 'inglés' : 'español'}`);
    }
  }

  async function borrar(id) {
    // se guarda una copia completa para poder deshacer
    const copia = cvActual?.id === id ? cvActual : await leerCv(id).catch(() => null);
    const ok = await ejecutar(() => borrarCv(id));
    if (!ok) return;
    await cargarLista();
    setSucio(false);
    setCvActual(null);
    setIdActual(null);
    setVerEditorMovil(false);
    if (!copia) {
      avisar('CV borrado');
      return;
    }
    avisar(`«${copia.titulo}» borrado`, 'ok', {
      texto: 'Deshacer',
      hacer: async () => {
        const vuelto = await ejecutar(() => restaurarCv(copia));
        if (vuelto) {
          await cargarLista();
          await abrir(vuelto.id);
          avisar('CV restaurado');
        }
      },
    });
  }

  async function cerrarSesion() {
    if (sucio) {
      avisar('Guardá o descartá los cambios del CV abierto antes de cerrar sesión', 'error');
      return;
    }
    await salir().catch(() => {});
    setLista([]);
    setCvActual(null);
    setIdActual(null);
    setFase('login');
  }

  const oficiales = lista.filter((cv) => cv.oficial); // uno por idioma
  const oficial = oficiales.find((cv) => cv.idioma !== 'en');
  const oficialDe = (cv) => oficiales.find((o) => (o.idioma ?? 'es') === (cv?.idioma ?? 'es'));

  // Atajos de una tecla. Siempre ven las acciones más recientes (la ref se actualiza en cada render).
  const atajos = useRef({});
  atajos.current = {
    n: nuevoCv,
    c: () => cvActual && duplicar(cvActual.id),
    p: () => editorRef.current?.descargarPdf?.(),
    h: irASeguimiento,
  };
  useEffect(() => {
    if (fase !== 'app') return undefined;
    const alTeclear = (e) => {
      if (e.key === 'Escape') {
        setAyuda(false);
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const en = document.activeElement;
      const escribiendo = en && (['INPUT', 'TEXTAREA', 'SELECT', 'IFRAME'].includes(en.tagName) || en.isContentEditable);
      if (escribiendo) return;
      if (e.key === '?') {
        e.preventDefault();
        setAyuda((v) => !v);
        return;
      }
      const accion = atajos.current[e.key.toLowerCase()];
      if (accion) {
        e.preventDefault();
        accion();
      }
    };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [fase]);

  if (fase === 'cargando') return <div className={`${styles.tema} ${styles.login}`}><p className={styles.tenue}>Cargando…</p></div>;
  if (fase === 'login') {
    return (
      <Login
        habilitado={habilitado}
        alEntrar={async () => {
          setFase('app');
          await cargarLista();
        }}
      />
    );
  }

  return (
    <div className={`${styles.tema} ${styles.app} ${verEditorMovil ? styles.verEditor : ''}`}>
      <header className={styles.barra}>
        <button type="button" className={`${styles.soloMovil} ${styles.circular}`} onClick={() => setVerEditorMovil(false)} aria-label="Volver a la lista">
          <Ico nombre="atras" />
        </button>
        <button type="button" className={styles.marcaBoton} onClick={irASeguimiento} title="Ir a “Qué sigue” (H)">
          <span className={styles.logo} aria-hidden="true">C</span>
          <strong className={styles.marca}>Mis CVs</strong>
        </button>
        <span className={styles.espacio} />
        {oficiales.map((o) => (
          <button key={o.id} type="button" className={styles.chipOficial} onClick={() => elegir(o.id)} title={`Abrir el CV oficial del portafolio en ${o.idioma === 'en' ? 'inglés' : 'español'}`}>
            <Ico nombre="estrella" tam={14} />
            <span>{(o.idioma ?? 'es').toUpperCase()} · {o.titulo}</span>
          </button>
        ))}
        <a className={styles.enlacePildora} href="/postulaciones" title="Ver todas las postulaciones enviadas">
          <Ico nombre="archivo" tam={14} /> <span className={styles.ocultoChico}>Postulaciones</span>
        </a>
        <a className={styles.enlacePildora} href="/datos" title="Datos personales para completar formularios">
          <Ico nombre="lapiz" tam={14} /> <span className={styles.ocultoChico}>Datos</span>
        </a>
        <a className={`${styles.enlacePildora} ${styles.ocultoChico}`} href="/" target="_blank" rel="noopener noreferrer">
          <Ico nombre="externo" tam={14} /> Portafolio
        </a>
        <button type="button" onClick={nuevoCv} disabled={ocupadoGlobal} className={styles.primario}>
          <Ico nombre="mas" /> <span className={styles.ocultoChico}>Nuevo CV</span>
        </button>
        <span className={styles.soloEscritorio}><Atajos abierto={ayuda} setAbierto={setAyuda} /></span>
        <button type="button" className={styles.circular} onClick={alternarTema} aria-label="Cambiar tema" title="Cambiar tema"><Ico nombre="luna" /></button>
        <button type="button" className={styles.circular} onClick={cerrarSesion} aria-label="Cerrar sesión" title="Cerrar sesión"><Ico nombre="salir" /></button>
      </header>

      <PanelLista
        lista={lista}
        idActual={idActual}
        alElegir={elegir}
        error={errorLista}
        alReintentar={cargarLista}
        alCargarBase={cargarBaseComoOficial}
        ocupado={ocupadoGlobal}
      />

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
            oficialActual={oficialDe(cvActual) && oficialDe(cvActual).id !== cvActual.id ? oficialDe(cvActual).titulo : null}
          />
        )}
        {!cargandoCv && !cvActual && <Seguimiento lista={lista} alElegir={elegir} alCargarBase={cargarBaseComoOficial} ocupado={ocupadoGlobal} />}
      </div>

      {aviso && (
        <div className={`${styles.aviso} ${aviso.tipo === 'error' ? styles.avisoError : ''}`} role="status">
          <span>{aviso.texto}</span>
          {aviso.accion && (
            <button type="button" onClick={() => { const { hacer } = aviso.accion; setAviso(null); hacer(); }}>{aviso.accion.texto}</button>
          )}
        </div>
      )}
    </div>
  );
}
