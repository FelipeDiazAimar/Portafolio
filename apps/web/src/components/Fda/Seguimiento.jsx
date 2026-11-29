'use client';

import { useMemo } from 'react';
import { ESTADOS, ETIQUETAS_ESTADO } from '@/lib/cvs.js';
import styles from './Fda.module.css';

const MAX_FILAS = 6;
const DIAS_OFICIAL_VIEJO = 90;

// Días enteros entre una fecha AAAA-MM-DD (o un instante ISO) y hoy, en hora local.
function diasDesde(valor) {
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return 0;
  const hoy = new Date();
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const b = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.round((b - a) / 86_400_000);
}

// "fecha" llega como AAAA-MM-DD: se lee como día local (new Date('2026-11-25') sería UTC y puede correrse un día).
const diasDesdeFecha = (iso) => {
  const [a, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return diasDesde(new Date(a, m - 1, d));
};

export function hace(dias) {
  if (dias <= 0) return 'hoy';
  if (dias === 1) return 'ayer';
  if (dias < 14) return `hace ${dias} días`;
  if (dias < 60) return `hace ${Math.round(dias / 7)} semanas`;
  return `hace ${Math.round(dias / 30)} meses`;
}

function Fila({ cv, detalle, alElegir }) {
  return (
    <li>
      <button type="button" className={styles.segFila} onClick={() => alElegir(cv.id)}>
        <span className={styles.segFilaTitulo}>{cv.titulo}</span>
        <span className={styles.segFilaDetalle}>{detalle}</span>
      </button>
    </li>
  );
}

function Bloque({ titulo, cantidad, vacio, children }) {
  return (
    <section className={styles.segBloque}>
      <h2 className={styles.segTitulo}>
        {titulo}
        {cantidad > 0 && <span className={styles.segCuenta}>{cantidad}</span>}
      </h2>
      {cantidad > 0 ? children : <p className={styles.tenue}>{vacio}</p>}
    </section>
  );
}

// Pantalla de inicio: qué hay para hacer con los CVs (borradores, datos que faltan, estado del oficial).
export default function Seguimiento({ lista, alElegir, alCargarBase, ocupado }) {
  const datos = useMemo(() => {
    const oficial = lista.find((cv) => cv.oficial && cv.idioma !== 'en');
    const oficialEn = lista.find((cv) => cv.oficial && cv.idioma === 'en');
    const borradores = lista.filter((cv) => cv.estado === 'borrador' && !cv.oficial).sort((a, b) => a.fecha.localeCompare(b.fecha));
    const faltan = lista
      .filter((cv) => !cv.oficial)
      .map((cv) => ({ cv, faltantes: [!cv.puesto && 'puesto', !cv.empresa && 'empresa', !cv.contexto?.trim() && 'contexto de la oferta'].filter(Boolean) }))
      .filter((x) => x.faltantes.length)
      .sort((a, b) => b.cv.fecha.localeCompare(a.cv.fecha));
    const ahora = new Date();
    const esteMes = lista.filter((cv) => {
      const d = new Date(cv.creado);
      return d.getFullYear() === ahora.getFullYear() && d.getMonth() === ahora.getMonth();
    }).length;
    const porEstado = ESTADOS.map((e) => [e, lista.filter((cv) => cv.estado === e).length]);
    return { oficial, oficialEn, borradores, faltan, esteMes, porEstado };
  }, [lista]);

  if (!lista.length) {
    return (
      <section className={styles.seguimiento} aria-label="Qué sigue">
        <h1 className={styles.segH1}>Qué sigue</h1>
        <p className={styles.tenue}>Todavía no hay CVs. Empezá con tu CV base: queda como el oficial del portafolio y lo copiás para cada trabajo.</p>
        <p>
          <button type="button" className={styles.primario} onClick={alCargarBase} disabled={ocupado}>Cargar el CV base</button>
        </p>
      </section>
    );
  }

  const { oficial, oficialEn, borradores, faltan, esteMes, porEstado } = datos;
  const diasOficial = oficial ? diasDesde(oficial.actualizado ?? oficial.creado) : 0;

  return (
    <section className={styles.seguimiento} aria-label="Qué sigue">
      <header>
        <h1 className={styles.segH1}>Qué sigue</h1>
        <p className={styles.tenue}>
          {lista.length} {lista.length === 1 ? 'CV' : 'CVs'} guardados · {esteMes} {esteMes === 1 ? 'armado' : 'armados'} este mes
        </p>
      </header>

      <div className={styles.segGrilla}>
        <Bloque titulo="Para terminar" cantidad={borradores.length} vacio="No hay borradores pendientes.">
          <ul className={styles.segLista}>
            {borradores.slice(0, MAX_FILAS).map((cv) => (
              <Fila key={cv.id} cv={cv} alElegir={alElegir} detalle={`borrador ${hace(diasDesdeFecha(cv.fecha))}`} />
            ))}
          </ul>
          {borradores.length > MAX_FILAS && <p className={styles.tenue}>y {borradores.length - MAX_FILAS} más en la lista.</p>}
        </Bloque>

        <Bloque titulo="Faltan datos" cantidad={faltan.length} vacio="Todos los CVs tienen puesto, empresa y contexto.">
          <ul className={styles.segLista}>
            {faltan.slice(0, MAX_FILAS).map(({ cv, faltantes }) => (
              <Fila key={cv.id} cv={cv} alElegir={alElegir} detalle={`sin ${faltantes.join(' ni ')}`} />
            ))}
          </ul>
          {faltan.length > MAX_FILAS && <p className={styles.tenue}>y {faltan.length - MAX_FILAS} más en la lista.</p>}
        </Bloque>

        <section className={styles.segBloque}>
          <h2 className={styles.segTitulo}>CV oficial</h2>
          {oficial ? (
            <>
              <ul className={styles.segLista}>
                <Fila cv={oficial} alElegir={alElegir} detalle={`${oficial.idioma === 'en' ? 'inglés · ' : 'español · '}editado ${hace(diasOficial)}`} />
                {oficialEn && <Fila cv={oficialEn} alElegir={alElegir} detalle={`inglés · editado ${hace(diasDesde(oficialEn.actualizado ?? oficialEn.creado))}`} />}
              </ul>
              {diasOficial >= DIAS_OFICIAL_VIEJO && (
                <p className={styles.segAviso}>Hace {Math.round(diasOficial / 30)} meses que no se actualiza: revisá que la experiencia y las habilidades sigan al día.</p>
              )}
            </>
          ) : (
            <p className={styles.segAviso}>Todavía no hay un CV oficial: el botón del portafolio entrega el CV base de respaldo.</p>
          )}
        </section>

        <section className={styles.segBloque}>
          <h2 className={styles.segTitulo}>Por estado</h2>
          <div className={styles.segBarra} role="img" aria-label={porEstado.map(([e, n]) => `${ETIQUETAS_ESTADO[e]}: ${n}`).join(', ')}>
            {porEstado.filter(([, n]) => n > 0).map(([e, n]) => (
              <span key={e} className={styles[`punto_${e}`]} style={{ flexGrow: n }} />
            ))}
          </div>
          <ul className={styles.segLeyenda}>
            {porEstado.map(([e, n]) => (
              <li key={e} className={styles[`punto_${e}`]}>
                <span className={styles.fichaPunto} aria-hidden="true" />
                {ETIQUETAS_ESTADO[e]}
                <b>{n}</b>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}
