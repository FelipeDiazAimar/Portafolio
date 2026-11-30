'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Ico from './Iconos.jsx';
import PantallaGestion from './PantallaGestion.jsx';
import Selector from './Selector.jsx';
import CampoFecha from './CampoFecha.jsx';
import CampoHora from './CampoHora.jsx';
import FiltroFechas from './FiltroFechas.jsx';
import { borrarPostulacion, crearPostulacion, guardarPostulacion, listarPostulaciones } from './api.js';
import styles from './Gestion.module.css';
import fda from './Fda.module.css';

const ZONA = 'America/Argentina/Cordoba';
const ESTADOS = {
  enviada: ['Enviada', ''],
  en_revision: ['En revisión', 'insigniaAcento'],
  entrevista: ['Entrevista', 'insigniaOk'],
  oferta: ['Oferta', 'insigniaOk'],
  rechazada: ['Rechazada', 'insigniaMal'],
  sin_respuesta: ['Sin respuesta', 'insigniaAlerta'],
  retirada: ['Retirada', ''],
};
const VIAS = { easy_apply: 'Easy Apply', externa: 'Sitio externo', otra: 'Otra' };
const MODALIDADES = { '': 'Sin dato', remoto: 'Remoto', hibrido: 'Híbrido', presencial: 'Presencial' };

const OPC_ESTADOS = Object.entries(ESTADOS).map(([k, [t]]) => [k, t]);
const OPC_VIAS = Object.entries(VIAS);
const OPC_MODALIDADES = Object.entries(MODALIDADES);

// 2026-11-29T15:00:00.000Z → "2026-11-29T12:00" (hora de Argentina, lo que entiende <input type="datetime-local">)
const aLocal = (iso) => new Date(iso).toLocaleString('sv-SE', { timeZone: ZONA }).replace(' ', 'T').slice(0, 16);
const fechaHora = (iso) => new Date(iso).toLocaleString('es-AR', { timeZone: ZONA, dateStyle: 'short', timeStyle: 'short' });
const dia = (iso) => new Date(iso).toLocaleDateString('es-AR', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const claveDia = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: ZONA });
const resumenTexto = (t, n = 140) => {
  const limpio = (t ?? '').replace(/\s+/g, ' ').trim();
  return limpio.length > n ? `${limpio.slice(0, n - 1)}…` : limpio;
};
const urlSegura = (u) => (/^https?:\/\//i.test(u ?? '') ? u : null);

function FilaPostulacion({ p, abierta, alAbrir, alGuardar, alBorrar, ocupado }) {
  const [b, setB] = useState(null);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);

  useEffect(() => {
    if (abierta) {
      setB({ cargo: p.cargo, empresa: p.empresa, estado: p.estado, via: p.via, modalidad: p.modalidad, plataforma: p.plataforma, ubicacion: p.ubicacion, url_oferta: p.url_oferta, enviada_en: aLocal(p.enviada_en), descripcion: p.descripcion, requisitos: p.requisitos, notas: p.notas });
    } else {
      setB(null);
      setConfirmarBorrado(false);
    }
  }, [abierta, p]);

  const cambia = (campo) => (e) => setB((x) => ({ ...x, [campo]: e.target.value }));
  const elegir = (campo) => (v) => setB((x) => ({ ...x, [campo]: v }));
  const [textoEstado, claseEstado] = ESTADOS[p.estado] ?? [p.estado, ''];
  const hayCambios = b && (Object.keys(b).some((k) => (k === 'enviada_en' ? b[k] !== aLocal(p.enviada_en) : b[k] !== p[k])));
  const enlace = urlSegura(p.url_oferta);

  return (
    <li className={`${styles.fila} ${abierta ? styles.filaAbierta : ''}`}>
      <button type="button" className={styles.filaCabeza} onClick={alAbrir} aria-expanded={abierta}>
        <span style={{ minWidth: 0 }}>
          <span className={styles.titulo}>{p.cargo}</span>
          <span className={styles.subtitulo}>{p.empresa || 'Empresa sin dato'}{p.plataforma ? ` · ${p.plataforma}` : ''}{p.modalidad ? ` · ${MODALIDADES[p.modalidad]}` : ''}</span>
          {(p.descripcion || p.requisitos) && (
            <span className={styles.subtitulo} style={{ whiteSpace: 'normal', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
              {p.descripcion ? resumenTexto(p.descripcion) : `Requisitos: ${resumenTexto(p.requisitos)}`}
            </span>
          )}
        </span>
        <span className={styles.cola}>
          <span className={`${styles.insignia} ${p.via === 'easy_apply' ? '' : styles.insigniaAcento}`}>{VIAS[p.via] ?? p.via}</span>
          <span className={`${styles.insignia} ${claseEstado ? styles[claseEstado] : ''}`}>{textoEstado}</span>
          <span className={styles.fecha}>{fechaHora(p.enviada_en)}</span>
        </span>
      </button>

      {abierta && b && (
        <div className={styles.detalle}>
          {!p.descripcion && !p.requisitos && <p className={styles.nota}>Esta postulación se registró sin descripción ni requisitos. Podés completarlos acá abajo.</p>}
          <div className={styles.rejilla}>
            <label className={styles.campo}><span className={styles.campoEtiqueta}>Cargo</span><input className={styles.entrada} value={b.cargo} onChange={cambia('cargo')} /></label>
            <label className={styles.campo}><span className={styles.campoEtiqueta}>Empresa</span><input className={styles.entrada} value={b.empresa} onChange={cambia('empresa')} /></label>
            <div className={styles.campo}>
              <span className={styles.campoEtiqueta}>Fecha y hora (Argentina)</span>
              <span style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                <span style={{ flex: '1 1 9rem' }}>
                  <CampoFecha valor={b.enviada_en.slice(0, 10)} alCambiar={(iso) => setB((x) => ({ ...x, enviada_en: `${iso}T${x.enviada_en.slice(11, 16)}` }))} />
                </span>
                <CampoHora valor={b.enviada_en.slice(11, 16)} alCambiar={(hora) => setB((x) => ({ ...x, enviada_en: `${x.enviada_en.slice(0, 10)}T${hora}` }))} />
              </span>
            </div>
            <div className={styles.campo}>
              <span className={styles.campoEtiqueta}>Estado</span>
              <Selector etiqueta="Estado" valor={b.estado} opciones={OPC_ESTADOS} alCambiar={elegir('estado')} />
            </div>
            <div className={styles.campo}>
              <span className={styles.campoEtiqueta}>Cómo se envió</span>
              <Selector etiqueta="Cómo se envió" valor={b.via} opciones={OPC_VIAS} alCambiar={elegir('via')} />
            </div>
            <div className={styles.campo}>
              <span className={styles.campoEtiqueta}>Modalidad</span>
              <Selector etiqueta="Modalidad" valor={b.modalidad} opciones={OPC_MODALIDADES} alCambiar={elegir('modalidad')} />
            </div>
            <label className={styles.campo}><span className={styles.campoEtiqueta}>Plataforma</span><input className={styles.entrada} value={b.plataforma} onChange={cambia('plataforma')} /></label>
            <label className={styles.campo}><span className={styles.campoEtiqueta}>Ubicación</span><input className={styles.entrada} value={b.ubicacion} onChange={cambia('ubicacion')} /></label>
            <label className={`${styles.campo} ${styles.campoAncho}`}>
              <span className={styles.campoEtiqueta}>Enlace de la oferta {enlace && <a className={styles.enlace} href={enlace} target="_blank" rel="noopener noreferrer">abrir</a>}</span>
              <input className={styles.entrada} value={b.url_oferta} onChange={cambia('url_oferta')} placeholder="https://…" />
            </label>
            <label className={`${styles.campo} ${styles.campoAncho}`}><span className={styles.campoEtiqueta}>Descripción de la oferta</span><textarea className={styles.area} rows={6} value={b.descripcion} onChange={cambia('descripcion')} /></label>
            <label className={`${styles.campo} ${styles.campoAncho}`}><span className={styles.campoEtiqueta}>Requisitos</span><textarea className={styles.area} rows={5} value={b.requisitos} onChange={cambia('requisitos')} /></label>
            <label className={`${styles.campo} ${styles.campoAncho}`}><span className={styles.campoEtiqueta}>Notas (respuestas dudosas, seguimiento)</span><textarea className={styles.area} rows={3} value={b.notas} onChange={cambia('notas')} /></label>
          </div>
          {(p.agente || p.confirmacion) && <p className={styles.nota}>{p.agente ? `Enviada por: ${p.agente}. ` : ''}{p.confirmacion ? `Confirmación: ${p.confirmacion}` : ''}</p>}
          <div className={styles.pie}>
            <button type="button" className={`${fda.primario}`} disabled={ocupado || !hayCambios || !b.cargo.trim()} onClick={() => alGuardar(p, b)}><Ico nombre="guardar" tam={15} /> Guardar</button>
            <button type="button" onClick={alAbrir}>Cerrar</button>
            <span style={{ flex: 1 }} />
            {confirmarBorrado ? (
              <>
                <span className={styles.nota}>¿Borrar esta postulación del registro?</span>
                <button type="button" className={`${fda.peligroSuave}`} disabled={ocupado} onClick={() => alBorrar(p)}>Sí, borrar</button>
                <button type="button" onClick={() => setConfirmarBorrado(false)}>No</button>
              </>
            ) : (
              <button type="button" className={`${fda.peligroSuave}`} onClick={() => setConfirmarBorrado(true)}><Ico nombre="papelera" tam={15} /> Borrar</button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

function NuevaPostulacion({ alCrear, alCancelar, ocupado }) {
  const [f, setF] = useState({ cargo: '', empresa: '', url_oferta: '', plataforma: '', via: 'externa', descripcion: '', requisitos: '' });
  const cambia = (campo) => (e) => setF((x) => ({ ...x, [campo]: e.target.value }));
  return (
    <div className={`${styles.fila} ${styles.filaAbierta}`} style={{ marginBottom: '1rem' }}>
      <div className={styles.detalle} style={{ borderTop: 0 }}>
        <div className={styles.rejilla}>
          <label className={styles.campo}><span className={styles.campoEtiqueta}>Cargo *</span><input className={styles.entrada} value={f.cargo} onChange={cambia('cargo')} autoFocus /></label>
          <label className={styles.campo}><span className={styles.campoEtiqueta}>Empresa</span><input className={styles.entrada} value={f.empresa} onChange={cambia('empresa')} /></label>
          <label className={styles.campo}><span className={styles.campoEtiqueta}>Plataforma</span><input className={styles.entrada} value={f.plataforma} onChange={cambia('plataforma')} placeholder="Lever, Ashby…" /></label>
          <div className={styles.campo}>
            <span className={styles.campoEtiqueta}>Cómo se envió</span>
            <Selector etiqueta="Cómo se envió" valor={f.via} opciones={OPC_VIAS} alCambiar={(v) => setF((x) => ({ ...x, via: v }))} />
          </div>
          <label className={`${styles.campo} ${styles.campoAncho}`}><span className={styles.campoEtiqueta}>Enlace de la oferta</span><input className={styles.entrada} value={f.url_oferta} onChange={cambia('url_oferta')} placeholder="https://…" /></label>
          <label className={`${styles.campo} ${styles.campoAncho}`}><span className={styles.campoEtiqueta}>Descripción</span><textarea className={styles.area} rows={3} value={f.descripcion} onChange={cambia('descripcion')} /></label>
          <label className={`${styles.campo} ${styles.campoAncho}`}><span className={styles.campoEtiqueta}>Requisitos</span><textarea className={styles.area} rows={3} value={f.requisitos} onChange={cambia('requisitos')} /></label>
        </div>
        <p className={styles.nota}>Se registra con la fecha y hora de ahora; después podés cambiarlas.</p>
        <div className={styles.pie}>
          <button type="button" className={`${fda.primario}`} disabled={ocupado || !f.cargo.trim()} onClick={() => alCrear(f)}><Ico nombre="mas" tam={15} /> Registrar</button>
          <button type="button" onClick={alCancelar}>Cancelar</button>
        </div>
      </div>
    </div>
  );
}

function ContenidoPostulaciones({ avisar, alExpirar }) {
  const [respuesta, setRespuesta] = useState(null);
  const [error, setError] = useState(null);
  const [abierta, setAbierta] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState('');
  const [via, setVia] = useState('');
  const [rango, setRango] = useState({ desde: null, hasta: null });
  const [creando, setCreando] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setRespuesta(await listarPostulaciones());
      setError(null);
    } catch (err) {
      if (err.status === 401) alExpirar();
      else setError(err);
    }
  }, [alExpirar]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // los agentes registran postulaciones por consola: al volver a la pestaña se refresca (sin pisar lo que se está editando)
  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState === 'visible' && !abierta && !creando) cargar();
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [abierta, creando, cargar]);

  async function ejecutar(fn, exito) {
    setOcupado(true);
    try {
      await fn();
      if (exito) avisar(exito);
      await cargar();
    } catch (err) {
      if (err.status === 401) alExpirar();
      else avisar(err.message, 'error');
    } finally {
      setOcupado(false);
    }
  }

  const guardar = (p, b) =>
    ejecutar(async () => {
      const cambios = {};
      for (const k of Object.keys(b)) {
        if (k === 'enviada_en') {
          if (b[k] !== aLocal(p.enviada_en)) cambios[k] = b[k];
        } else if (b[k] !== p[k]) cambios[k] = b[k];
      }
      await guardarPostulacion(p.id, cambios);
      setAbierta(null);
    }, 'Guardado');
  const borrar = (p) => ejecutar(async () => { await borrarPostulacion(p.id); setAbierta(null); }, 'Postulación borrada');
  const crear = (campos) => ejecutar(async () => { const nueva = await crearPostulacion({ ...campos, agente: 'felipe' }); setCreando(false); setAbierta(nueva.id); }, 'Postulación registrada');

  const todas = respuesta?.postulaciones ?? [];
  const visibles = useMemo(() => {
    const t = busqueda.trim().toLowerCase();
    return todas.filter((p) => {
      if (estado && p.estado !== estado) return false;
      if (via && p.via !== via) return false;
      if (rango.desde) {
        const d = claveDia(p.enviada_en);
        if (d < rango.desde || d > (rango.hasta ?? rango.desde)) return false;
      }
      if (!t) return true;
      return [p.cargo, p.empresa, p.descripcion, p.requisitos, p.plataforma, p.notas, p.agente].join(' ').toLowerCase().includes(t);
    });
  }, [todas, busqueda, estado, via, rango]);

  const dias = useMemo(() => {
    const mapa = new Map();
    for (const p of visibles) {
      const k = claveDia(p.enviada_en);
      if (!mapa.has(k)) mapa.set(k, { titulo: dia(p.enviada_en), filas: [] });
      mapa.get(k).filas.push(p);
    }
    return [...mapa.values()];
  }, [visibles]);

  if (error) {
    return (
      <div className={styles.errorCaja} role="alert">
        {error.message}
        <div className={styles.pie} style={{ marginTop: '0.6rem' }}><button type="button" onClick={cargar}>Reintentar</button></div>
      </div>
    );
  }
  if (!respuesta) return <p className={styles.nota}>Cargando…</p>;

  const r = respuesta.resumen;
  const sinDetalle = todas.filter((p) => !p.descripcion && !p.requisitos).length;

  return (
    <>
      <div className={styles.encabezado}>
        <div>
          <h1>Postulaciones</h1>
          <p>Todo lo que se envió, con fecha y hora, cargo, empresa, descripción y requisitos.</p>
        </div>
        <div className={styles.acciones}>
          <button type="button" className={`${fda.primario}`} onClick={() => setCreando(true)} disabled={creando}><Ico nombre="mas" tam={15} /> Registrar una</button>
        </div>
      </div>

      <div className={styles.contadores}>
        <div className={styles.contador}><strong>{r.total}</strong><span>postulaciones</span></div>
        <div className={styles.contador}><strong>{r.hoy}</strong><span>hoy</span></div>
        <div className={styles.contador}><strong>{r.porEstado.entrevista ?? 0}</strong><span>entrevistas</span></div>
        <div className={styles.contador}><strong>{r.porEstado.rechazada ?? 0}</strong><span>rechazadas</span></div>
        <div className={`${styles.contador} ${sinDetalle ? styles.contadorAlerta : ''}`}><strong>{sinDetalle}</strong><span>sin descripción ni requisitos</span></div>
      </div>

      <div className={styles.filtros}>
        <input className={`${styles.entrada} ${styles.buscar}`} type="search" placeholder="Buscar por cargo, empresa, descripción, plataforma…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar" />
        <div className={styles.filtroSelector}>
          <Selector etiqueta="Estado" valor={estado} opciones={[['', 'Todos los estados'], ...OPC_ESTADOS]} alCambiar={setEstado} />
        </div>
        <div className={styles.filtroSelector}>
          <Selector etiqueta="Cómo se envió" valor={via} opciones={[['', 'Todas las vías'], ...OPC_VIAS]} alCambiar={setVia} />
        </div>
        <FiltroFechas rango={rango} alCambiar={setRango} />
      </div>

      {creando && <NuevaPostulacion alCrear={crear} alCancelar={() => setCreando(false)} ocupado={ocupado} />}

      {todas.length === 0 && (
        <div className={styles.vacio}>
          Todavía no hay postulaciones registradas. Cargá las de hoy con <code>node apps/web/scripts/postulaciones.mjs sembrar</code> o registrá una a mano.
        </div>
      )}
      {todas.length > 0 && dias.length === 0 && <div className={styles.vacio}>Ninguna postulación coincide con el filtro.</div>}
      {dias.map((d) => (
        <section key={d.titulo} className={styles.grupo}>
          <h2 className={styles.grupoTitulo}>{d.titulo} <span className={styles.grupoCuenta}>{d.filas.length}</span></h2>
          <ul className={styles.lista}>
            {d.filas.map((p) => (
              <FilaPostulacion key={p.id} p={p} abierta={abierta === p.id} alAbrir={() => setAbierta(abierta === p.id ? null : p.id)} alGuardar={guardar} alBorrar={borrar} ocupado={ocupado} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

export default function Postulaciones() {
  return (
    <PantallaGestion actual="postulaciones" titulo="Postulaciones">
      {(ctx) => <ContenidoPostulaciones {...ctx} />}
    </PantallaGestion>
  );
}
