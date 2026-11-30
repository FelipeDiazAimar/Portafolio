'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Ico from './Iconos.jsx';
import PantallaGestion from './PantallaGestion.jsx';
import Selector from './Selector.jsx';
import CampoFecha from './CampoFecha.jsx';
import { borrarDato, crearDato, guardarDato, listarDatos, sembrarDatos } from './api.js';
import styles from './Gestion.module.css';
import fda from './Fda.module.css';

const NOMBRE_CATEGORIA = {
  contacto: 'Contacto',
  identidad: 'Identidad',
  domicilio: 'Domicilio',
  enlaces: 'Enlaces',
  laboral: 'Situación laboral',
  experiencia: 'Experiencia',
  estudios: 'Estudios',
  idiomas: 'Idiomas',
  disponibilidad: 'Disponibilidad',
  salario: 'Salario',
  legal: 'Legal y consentimientos',
  diversidad: 'Diversidad',
  documentos: 'Documentos',
  textos: 'Textos largos',
  otro: 'Otros',
};
const NOMBRE_TIPO = { texto: 'Texto', texto_largo: 'Texto largo', fecha: 'Fecha', numero: 'Número', si_no: 'Sí / No', email: 'Correo', telefono: 'Teléfono', url: 'Enlace', lista: 'Lista' };

const OPC_CATEGORIAS = Object.entries(NOMBRE_CATEGORIA);
const OPC_TIPOS = Object.entries(NOMBRE_TIPO);
const OPC_POLITICA = [['usar', 'Usarlo directamente'], ['preguntar', 'Consultarme antes de usarlo']];
const esFechaCompleta = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v ?? '');

const slug = (t) =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80);
const enMascara = (d) => d.sensible && d.valor;

// Una fila: cabecera con el valor (enmascarado si es sensible) y, al abrirla, el formulario del campo.
function FilaDato({ dato, abierta, alAbrir, alGuardar, alBorrar, ocupado }) {
  const [borrador, setBorrador] = useState(null);
  const [ver, setVer] = useState(false);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);

  useEffect(() => {
    if (!abierta) {
      setBorrador(null);
      setVer(false);
      setConfirmarBorrado(false);
    } else {
      setBorrador({ valor: dato.valor, etiqueta: dato.etiqueta, categoria: dato.categoria, tipo: dato.tipo, politica: dato.politica, sensible: dato.sensible, alias: (dato.alias ?? []).join(', '), notas: dato.notas });
    }
  }, [abierta, dato]);

  const pendiente = !dato.valor;
  const cambia = (campo) => (e) => setBorrador((b) => ({ ...b, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const elegir = (campo) => (v) => setBorrador((b) => ({ ...b, [campo]: v }));
  const largo = dato.tipo === 'texto_largo' || dato.tipo === 'lista';
  const hayCambios = borrador && (borrador.valor !== dato.valor || borrador.etiqueta !== dato.etiqueta || borrador.categoria !== dato.categoria || borrador.tipo !== dato.tipo || borrador.politica !== dato.politica || borrador.sensible !== dato.sensible || borrador.alias !== (dato.alias ?? []).join(', ') || borrador.notas !== dato.notas);

  return (
    <li className={`${styles.fila} ${abierta ? styles.filaAbierta : ''} ${pendiente ? styles.filaPendiente : ''}`}>
      <button type="button" className={styles.filaCabeza} onClick={alAbrir} aria-expanded={abierta}>
        <span style={{ minWidth: 0 }}>
          <span className={styles.titulo}>{dato.etiqueta}</span>
          <span className={styles.subtitulo}>{dato.clave}</span>
        </span>
        <span className={styles.cola}>
          {dato.pedido_en && pendiente && <span className={`${styles.insignia} ${styles.insigniaAcento}`}>lo pidió un agente</span>}
          {dato.sensible && <span className={styles.insignia}><Ico nombre="candado" tam={11} /> sensible</span>}
          {dato.politica === 'preguntar' && <span className={styles.insignia}>preguntar antes</span>}
          <span className={`${styles.valor} ${pendiente ? styles.valorVacio : ''}`}>
            {pendiente ? 'Pendiente' : enMascara(dato) ? '••••••••' : dato.valor.replace(/\s+/g, ' ')}
          </span>
        </span>
      </button>

      {abierta && borrador && (
        <div className={styles.detalle}>
          {dato.pedido_por && (
            <div className={styles.pidio}>Un agente lo pidió con esta pregunta: “{dato.pedido_por}”{dato.pedido_en ? ` (${new Date(dato.pedido_en).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })})` : ''}</div>
          )}
          <div className={styles.rejilla}>
            <div className={`${styles.campo} ${styles.campoAncho}`}>
              <span className={styles.campoEtiqueta}>Valor {dato.sensible ? '(sensible)' : ''}</span>
              {largo ? (
                <textarea className={styles.area} rows={dato.tipo === 'texto_largo' ? 8 : 4} value={borrador.valor} onChange={cambia('valor')} />
              ) : dato.sensible && !ver ? (
                <span style={{ display: 'flex', gap: '0.5rem' }}>
                  <input className={styles.entrada} style={{ flex: 1 }} value={borrador.valor ? '••••••••' : ''} readOnly aria-label="Valor oculto" />
                  <button type="button" onClick={() => setVer(true)}><Ico nombre="ojo" tam={15} /> Mostrar y editar</button>
                </span>
              ) : dato.tipo === 'fecha' && (!borrador.valor || esFechaCompleta(borrador.valor)) ? (
                <span style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span style={{ minWidth: '12rem' }}><CampoFecha valor={borrador.valor || null} alCambiar={(iso) => setBorrador((b) => ({ ...b, valor: iso }))} /></span>
                  {borrador.valor && <button type="button" onClick={() => setBorrador((b) => ({ ...b, valor: '' }))}>Quitar</button>}
                </span>
              ) : (
                <input className={styles.entrada} value={borrador.valor} onChange={cambia('valor')} placeholder={dato.tipo === 'fecha' ? 'AAAA-MM-DD (o AAAA-MM)' : ''} autoComplete="off" aria-label="Valor" />
              )}
            </div>
            <label className={styles.campo}>
              <span className={styles.campoEtiqueta}>Etiqueta</span>
              <input className={styles.entrada} value={borrador.etiqueta} onChange={cambia('etiqueta')} />
            </label>
            <div className={styles.campo}>
              <span className={styles.campoEtiqueta}>Categoría</span>
              <Selector etiqueta="Categoría" valor={borrador.categoria} opciones={OPC_CATEGORIAS} alCambiar={elegir('categoria')} />
            </div>
            <div className={styles.campo}>
              <span className={styles.campoEtiqueta}>Tipo</span>
              <Selector etiqueta="Tipo" valor={borrador.tipo} opciones={OPC_TIPOS} alCambiar={elegir('tipo')} />
            </div>
            <div className={styles.campo}>
              <span className={styles.campoEtiqueta}>Uso por los agentes</span>
              <Selector etiqueta="Uso por los agentes" valor={borrador.politica} opciones={OPC_POLITICA} alCambiar={elegir('politica')} />
            </div>
            <label className={`${styles.campo} ${styles.campoAncho}`}>
              <span className={styles.campoEtiqueta}>Otros nombres con los que aparece en los formularios (separados por coma)</span>
              <input className={styles.entrada} value={borrador.alias} onChange={cambia('alias')} placeholder="date of birth, birthday, nacimiento" />
            </label>
            <label className={`${styles.campo} ${styles.campoAncho}`}>
              <span className={styles.campoEtiqueta}>Notas para los agentes (cómo usarlo, formato, excepciones)</span>
              <textarea className={styles.area} rows={3} value={borrador.notas} onChange={cambia('notas')} />
            </label>
          </div>
          <label className={styles.marcaCasilla}>
            <input type="checkbox" checked={borrador.sensible} onChange={cambia('sensible')} /> Dato sensible (se muestra oculto)
          </label>
          <div className={styles.pie}>
            <button type="button" className={`${fda.primario}`} disabled={ocupado || !hayCambios} onClick={() => alGuardar(dato, borrador)}>
              <Ico nombre="guardar" tam={15} /> Guardar
            </button>
            <button type="button" onClick={alAbrir}>Cerrar</button>
            <span className={styles.espacio} style={{ flex: 1 }} />
            {confirmarBorrado ? (
              <>
                <span className={styles.nota}>¿Borrar este campo? Los agentes lo volverían a crear como pendiente si lo piden.</span>
                <button type="button" className={`${fda.peligroSuave}`} disabled={ocupado} onClick={() => alBorrar(dato)}>Sí, borrar</button>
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

function NuevoCampo({ alCrear, alCancelar, ocupado }) {
  const [f, setF] = useState({ etiqueta: '', categoria: 'otro', tipo: 'texto', valor: '' });
  const cambia = (campo) => (e) => setF((x) => ({ ...x, [campo]: e.target.value }));
  return (
    <div className={`${styles.fila} ${styles.filaAbierta}`} style={{ marginBottom: '1rem' }}>
      <div className={styles.detalle} style={{ borderTop: 0 }}>
        <div className={styles.rejilla}>
          <label className={`${styles.campo} ${styles.campoAncho}`}>
            <span className={styles.campoEtiqueta}>Qué piden los formularios (ej. “Fecha de nacimiento”)</span>
            <input className={styles.entrada} value={f.etiqueta} onChange={cambia('etiqueta')} autoFocus />
          </label>
          <div className={styles.campo}>
            <span className={styles.campoEtiqueta}>Categoría</span>
            <Selector etiqueta="Categoría" valor={f.categoria} opciones={OPC_CATEGORIAS} alCambiar={(v) => setF((x) => ({ ...x, categoria: v }))} />
          </div>
          <div className={styles.campo}>
            <span className={styles.campoEtiqueta}>Tipo</span>
            <Selector etiqueta="Tipo" valor={f.tipo} opciones={OPC_TIPOS} alCambiar={(v) => setF((x) => ({ ...x, tipo: v }))} />
          </div>
          <label className={`${styles.campo} ${styles.campoAncho}`}>
            <span className={styles.campoEtiqueta}>Valor (podés dejarlo vacío y completarlo después)</span>
            <input className={styles.entrada} value={f.valor} onChange={cambia('valor')} autoComplete="off" />
          </label>
        </div>
        <div className={styles.pie}>
          <button type="button" className={`${fda.primario}`} disabled={ocupado || !slug(f.etiqueta)} onClick={() => alCrear({ clave: slug(f.etiqueta), ...f })}>
            <Ico nombre="mas" tam={15} /> Crear campo
          </button>
          <button type="button" onClick={alCancelar}>Cancelar</button>
        </div>
      </div>
    </div>
  );
}

function ContenidoDatos({ avisar, alExpirar }) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const [abierta, setAbierta] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('');
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [soloSensibles, setSoloSensibles] = useState(false);
  const [creando, setCreando] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const r = await listarDatos();
      setDatos(r.datos);
      setError(null);
    } catch (err) {
      if (err.status === 401) alExpirar();
      else setError(err);
    }
  }, [alExpirar]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // los agentes también completan datos por consola: al volver a la pestaña se refresca (sin pisar lo que se está editando)
  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState === 'visible' && !abierta) cargar();
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [abierta, cargar]);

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

  const guardar = (dato, b) =>
    ejecutar(async () => {
      const cambios = {};
      for (const k of ['valor', 'etiqueta', 'categoria', 'tipo', 'politica', 'sensible', 'notas']) if (b[k] !== dato[k]) cambios[k] = b[k];
      if (b.alias !== (dato.alias ?? []).join(', ')) cambios.alias = b.alias;
      await guardarDato(dato.id, cambios);
      setAbierta(null);
    }, 'Guardado');

  const borrar = (dato) =>
    ejecutar(async () => {
      await borrarDato(dato.id);
      setAbierta(null);
    }, 'Campo borrado');

  const crear = (campos) =>
    ejecutar(async () => {
      const nuevo = await crearDato({ ...campos, sensible: false });
      setCreando(false);
      setAbierta(nuevo.id);
    }, 'Campo creado');

  const visibles = useMemo(() => {
    if (!datos) return [];
    const t = busqueda.trim().toLowerCase();
    return datos.filter((d) => {
      if (categoria && d.categoria !== categoria) return false;
      if (soloPendientes && d.valor) return false;
      if (soloSensibles && !d.sensible) return false;
      if (!t) return true;
      return [d.clave, d.etiqueta, ...(d.alias ?? []), d.notas, d.sensible ? '' : d.valor].join(' ').toLowerCase().includes(t);
    });
  }, [datos, busqueda, categoria, soloPendientes, soloSensibles]);

  const grupos = useMemo(() => {
    const mapa = new Map(Object.keys(NOMBRE_CATEGORIA).map((c) => [c, []]));
    for (const d of visibles) (mapa.get(d.categoria) ?? mapa.get('otro')).push(d);
    // dentro de cada grupo, primero lo pendiente
    for (const lista of mapa.values()) lista.sort((a, b) => Number(Boolean(a.valor)) - Number(Boolean(b.valor)));
    return [...mapa.entries()].filter(([, lista]) => lista.length);
  }, [visibles]);

  if (error) {
    return (
      <div className={styles.errorCaja} role="alert">
        {error.message}
        <div className={styles.pie} style={{ marginTop: '0.6rem' }}><button type="button" onClick={cargar}>Reintentar</button></div>
      </div>
    );
  }
  if (!datos) return <p className={styles.nota}>Cargando…</p>;

  const pendientes = datos.filter((d) => !d.valor);
  const pedidos = pendientes.filter((d) => d.pedido_en);

  return (
    <>
      <div className={styles.encabezado}>
        <div>
          <h1>Datos para postular</h1>
          <p>Un campo por cada cosa que piden los formularios. Los agentes los consultan, y si falta uno lo crean acá como pendiente.</p>
        </div>
        <div className={styles.acciones}>
          <button type="button" className={`${fda.primario}`} onClick={() => setCreando(true)} disabled={creando}><Ico nombre="mas" tam={15} /> Nuevo campo</button>
        </div>
      </div>

      <div className={styles.contadores}>
        <div className={styles.contador}><strong>{datos.length}</strong><span>campos</span></div>
        <div className={styles.contador}><strong>{datos.length - pendientes.length}</strong><span>completos</span></div>
        <div className={`${styles.contador} ${pendientes.length ? styles.contadorAlerta : ''}`}><strong>{pendientes.length}</strong><span>pendientes</span></div>
        <div className={`${styles.contador} ${pedidos.length ? styles.contadorAlerta : ''}`}><strong>{pedidos.length}</strong><span>pedidos por agentes</span></div>
      </div>

      {datos.length === 0 && (
        <div className={styles.vacio}>
          <p>Todavía no hay campos. Cargo los iniciales con tus datos de contacto, reglas de respuesta, salarios y cartas de presentación.</p>
          <button type="button" className={`${fda.primario}`} disabled={ocupado} onClick={() => ejecutar(async () => { const r = await sembrarDatos(); avisar(`${r.creados} campos creados`); }, null)}>
            Cargar campos iniciales
          </button>
        </div>
      )}

      {datos.length > 0 && (
        <>
          {datos.length > 0 && (
            <div className={styles.filtros}>
              <input className={`${styles.entrada} ${styles.buscar}`} type="search" placeholder="Buscar un campo, un alias o una nota…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar" />
              <div className={styles.filtroSelector}>
                <Selector etiqueta="Categoría" valor={categoria} opciones={[['', 'Todas las categorías'], ...OPC_CATEGORIAS]} alCambiar={setCategoria} />
              </div>
              <button type="button" className={`${styles.chipFiltro} ${soloPendientes ? styles.chipFiltroActivo : ''}`} aria-pressed={soloPendientes} onClick={() => setSoloPendientes((v) => !v)}>Solo pendientes</button>
              <button type="button" className={`${styles.chipFiltro} ${soloSensibles ? styles.chipFiltroActivo : ''}`} aria-pressed={soloSensibles} onClick={() => setSoloSensibles((v) => !v)}>Solo sensibles</button>
            </div>
          )}

          {creando && <NuevoCampo alCrear={crear} alCancelar={() => setCreando(false)} ocupado={ocupado} />}

          {grupos.length === 0 && <div className={styles.vacio}>Ningún campo coincide con el filtro.</div>}
          {grupos.map(([clave, lista]) => (
            <section key={clave} className={styles.grupo}>
              <h2 className={styles.grupoTitulo}>{NOMBRE_CATEGORIA[clave]} <span className={styles.grupoCuenta}>{lista.length}{lista.some((d) => !d.valor) ? ` · ${lista.filter((d) => !d.valor).length} pendiente(s)` : ''}</span></h2>
              <ul className={styles.lista}>
                {lista.map((d) => (
                  <FilaDato key={d.id} dato={d} abierta={abierta === d.id} alAbrir={() => setAbierta(abierta === d.id ? null : d.id)} alGuardar={guardar} alBorrar={borrar} ocupado={ocupado} />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </>
  );
}

export default function Datos() {
  return (
    <PantallaGestion actual="datos" titulo="Datos">
      {(ctx) => <ContenidoDatos {...ctx} />}
    </PantallaGestion>
  );
}
