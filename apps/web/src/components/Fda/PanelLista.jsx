'use client';

import { useMemo, useRef, useState } from 'react';
import Ico from './Iconos.jsx';
import Buscador from './Buscador.jsx';
import FiltroEstado from './FiltroEstado.jsx';
import Desplegable, { OpcionMenu } from './Desplegable.jsx';
import FiltroFechas from './FiltroFechas.jsx';
import { ESTADOS, ETIQUETAS_ESTADO, horaCorta } from '@/lib/cvs.js';
import styles from './Fda.module.css';

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const ORDENES = [
  ['recientes', 'Más recientes'],
  ['antiguos', 'Más antiguos'],
  ['empresa', 'Empresa (A–Z)'],
  ['estado', 'Por estado'],
];

const coincide = (cv, q) => [cv.titulo, cv.puesto, cv.empresa, cv.contexto, cv.notas].some((t) => t?.toLowerCase().includes(q));
const porFecha = (a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado);

function ordenar(lista, orden) {
  const copia = [...lista];
  if (orden === 'antiguos') return copia.sort((a, b) => -porFecha(a, b));
  if (orden === 'empresa') return copia.sort((a, b) => (a.empresa || '￿').localeCompare(b.empresa || '￿', 'es') || porFecha(a, b));
  if (orden === 'estado') return copia.sort((a, b) => ESTADOS.indexOf(a.estado) - ESTADOS.indexOf(b.estado) || porFecha(a, b));
  return copia.sort(porFecha);
}

// Con orden por fecha los CVs se agrupan por mes; con los otros órdenes va una sola lista.
function agrupar(lista, orden) {
  const oficial = lista.filter((cv) => cv.oficial);
  const resto = ordenar(lista.filter((cv) => !cv.oficial), orden);
  const grupos = oficial.length ? [{ clave: 'oficial', titulo: oficial.length > 1 ? 'Oficiales del portafolio' : 'Oficial del portafolio', cvs: oficial }] : [];
  if (orden === 'recientes' || orden === 'antiguos') {
    for (const cv of resto) {
      const clave = cv.fecha.slice(0, 7);
      const ultimo = grupos[grupos.length - 1];
      if (ultimo?.clave === clave) ultimo.cvs.push(cv);
      else grupos.push({ clave, titulo: `${MESES[Number(clave.slice(5)) - 1]} ${clave.slice(0, 4)}`, cvs: [cv] });
    }
  } else if (resto.length) {
    grupos.push({ clave: 'todos', titulo: oficial.length ? 'Resto' : null, cvs: resto });
  }
  return grupos;
}

function Tarjeta({ cv, activa, alElegir }) {
  return (
    <button type="button" className={`${styles.tarjeta} ${activa ? styles.tarjetaActiva : ''}`} onClick={() => alElegir(cv.id)} aria-current={activa ? 'true' : undefined}>
      <span className={styles.dia} aria-hidden="true">
        <b>{cv.fecha.slice(8, 10)}</b>
        <small>{MESES_CORTOS[Number(cv.fecha.slice(5, 7)) - 1]}</small>
      </span>
      <span className={styles.tarjetaCuerpo}>
        <span className={styles.tarjetaTitulo}>
          {cv.oficial && <Ico nombre="estrella" tam={13} className={styles.estrella} />}
          <span>{cv.titulo}</span>
          {cv.idioma === 'en' && <small title="CV en inglés">EN</small>}
        </span>
        <span className={styles.tarjetaPuesto}>{[cv.puesto, cv.empresa].filter(Boolean).join(' · ') || 'Sin puesto ni empresa'}</span>
        <span className={styles.tarjetaPie}>
          <span className={`${styles.estado} ${styles[`punto_${cv.estado}`]}`}>
            <span className={styles.fichaPunto} aria-hidden="true" />
            {ETIQUETAS_ESTADO[cv.estado]}
          </span>
          <time className={styles.hora} dateTime={cv.creado} title="Hora en que se armó este CV">{horaCorta(cv.creado)}</time>
        </span>
      </span>
    </button>
  );
}

// Panel lateral: buscador, filtro por estado, orden y la lista de CVs agrupada.
export default function PanelLista({ lista, idActual, alElegir, error, alReintentar, alCargarBase, ocupado }) {
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState('todos');
  const [orden, setOrden] = useState('recientes');
  const [rango, setRango] = useState({ desde: null, hasta: null });
  const contenedor = useRef(null);

  const q = busqueda.trim().toLowerCase();
  const porBusqueda = useMemo(
    () =>
      lista.filter((cv) => {
        if (rango.desde && cv.fecha < rango.desde) return false;
        if (rango.hasta && cv.fecha > rango.hasta) return false;
        return !q || coincide(cv, q);
      }),
    [lista, q, rango],
  );
  const cuentas = useMemo(() => {
    const c = { todos: porBusqueda.length };
    for (const cv of porBusqueda) c[cv.estado] = (c[cv.estado] ?? 0) + 1;
    return c;
  }, [porBusqueda]);
  const visibles = useMemo(() => (estado === 'todos' ? porBusqueda : porBusqueda.filter((cv) => cv.estado === estado)), [porBusqueda, estado]);
  const grupos = useMemo(() => agrupar(visibles, orden), [visibles, orden]);
  const hayFiltros = Boolean(q) || estado !== 'todos' || Boolean(rango.desde);
  const limpiar = () => {
    setBusqueda('');
    setEstado('todos');
    setRango({ desde: null, hasta: null });
  };

  // ↑ ↓ recorren las tarjetas
  function alTeclear(e) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const tarjetas = [...contenedor.current.querySelectorAll('button')];
    const i = tarjetas.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    tarjetas[Math.max(0, Math.min(tarjetas.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  }

  return (
    <aside className={styles.lateral} aria-label="CVs guardados">
      <div className={styles.controles}>
        <Buscador valor={busqueda} alCambiar={setBusqueda} placeholder="Buscar puesto, empresa u oferta" />
        <FiltroEstado valor={estado} alCambiar={setEstado} cuentas={cuentas} />
        <div className={styles.resumenLista}>
          <span aria-live="polite">
            {lista.length ? (hayFiltros ? `${visibles.length} de ${lista.length} CVs` : `${lista.length} ${lista.length === 1 ? 'CV' : 'CVs'}`) : ''}
          </span>
          {hayFiltros && (
            <button type="button" className={styles.enlaceBoton} onClick={limpiar}>
              Quitar filtros
            </button>
          )}
          <span className={styles.espacio} />
          <FiltroFechas rango={rango} alCambiar={setRango} />
          <Desplegable icono="ordenar" etiqueta={ORDENES.find(([id]) => id === orden)[1]} titulo="Ordenar la lista" alineacion="derecha">
            {({ cerrar }) =>
              ORDENES.map(([id, texto]) => (
                <OpcionMenu key={id} marcada={orden === id} onClick={() => { setOrden(id); cerrar(); }}>
                  {texto}
                </OpcionMenu>
              ))
            }
          </Desplegable>
        </div>
      </div>

      {error && (
        <div className={styles.errorCaja} role="alert">
          <strong>{error.codigo === 'sin_tabla' ? 'Falta crear la tabla de CVs' : 'No se pudieron cargar los CVs'}</strong>
          <p>{error.message}</p>
          <button type="button" onClick={alReintentar}>Reintentar</button>
        </div>
      )}

      <div className={styles.listado} ref={contenedor} onKeyDown={alTeclear}>
        {grupos.map((g) => (
          <section key={g.clave} className={styles.grupo} aria-label={g.titulo ?? 'CVs'}>
            {g.titulo && <h2 className={styles.grupoTitulo}>{g.titulo}</h2>}
            <ul className={styles.lista}>
              {g.cvs.map((cv) => (
                <li key={cv.id}>
                  <Tarjeta cv={cv} activa={cv.id === idActual} alElegir={alElegir} />
                </li>
              ))}
            </ul>
          </section>
        ))}

        {!error && !lista.length && (
          <div className={styles.vacio}>
            <p>Todavía no hay CVs guardados.</p>
            <p className={styles.tenue}>Empezá con tu CV base: queda como el oficial del portafolio y lo podés copiar para cada trabajo.</p>
            <button type="button" className={styles.primario} onClick={alCargarBase} disabled={ocupado}>
              Cargar el CV base
            </button>
          </div>
        )}
        {!error && lista.length > 0 && !visibles.length && (
          <div className={styles.vacio}>
            <p>Ningún CV coincide{q ? ` con “${busqueda.trim()}”` : ''}{estado !== 'todos' ? ` en estado ${ETIQUETAS_ESTADO[estado].toLowerCase()}` : ''}{rango.desde ? ' en ese rango de fechas' : ''}.</p>
            <button type="button" onClick={limpiar}>Quitar filtros</button>
          </div>
        )}
      </div>
    </aside>
  );
}
