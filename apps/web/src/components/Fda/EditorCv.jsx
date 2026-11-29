'use client';

import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import Ico from './Iconos.jsx';
import HojaEditable from './HojaEditable.jsx';
import Desplegable, { OpcionMenu } from './Desplegable.jsx';
import Segmentado from './Segmentado.jsx';
import { guardarCv } from './api.js';
import { ESTADOS, ETIQUETAS_ESTADO, URL_PORTAFOLIO, conBase, enlaceCorreo, enlaceWhatsApp, mensajeCompartir, nombreArchivo } from '@/lib/cvs.js';
import styles from './Fda.module.css';

const CAMPOS = ['titulo', 'puesto', 'empresa', 'fecha', 'estado', 'url_oferta', 'contexto', 'notas', 'html'];
const aBorrador = (cv) => Object.fromEntries(CAMPOS.map((c) => [c, cv[c] ?? '']));

function bajarBlob(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const origenPublico = () => (/^(localhost|127\.)/.test(location.hostname) ? URL_PORTAFOLIO : location.origin);

// Editor de un CV: la hoja se edita directo (clic en un texto y escribir) y una pestaña guarda los datos del trabajo.
const EditorCv = forwardRef(function EditorCv({ cv, alActualizar, alDuplicar, alOficial, alBorrar, alCambiarSucio, avisar }, ref) {
  const [base, setBase] = useState(cv); // última versión guardada
  const [borrador, setBorrador] = useState(() => aBorrador(cv));
  const [pestana, setPestana] = useState('hoja');
  const [ocupado, setOcupado] = useState('');
  const [confirmaBorrar, setConfirmaBorrar] = useState(false);
  const [puedeCompartirArchivo, setPuedeCompartirArchivo] = useState(false);

  const sucio = useMemo(() => CAMPOS.some((c) => borrador[c] !== (base[c] ?? '')), [borrador, base]);
  useEffect(() => {
    alCambiarSucio(sucio);
  }, [sucio, alCambiarSucio]);
  useEffect(() => {
    setPuedeCompartirArchivo(typeof navigator.canShare === 'function');
  }, []);

  const poner = (campo) => (e) => setBorrador((b) => ({ ...b, [campo]: e.target.value }));
  const ponerValor = (campo) => (valor) => setBorrador((b) => ({ ...b, [campo]: valor }));

  const guardar = useCallback(async () => {
    const cambios = Object.fromEntries(CAMPOS.filter((c) => borrador[c] !== (base[c] ?? '')).map((c) => [c, borrador[c]]));
    if (!Object.keys(cambios).length) return base;
    setOcupado('guardar');
    try {
      const nuevo = await guardarCv(cv.id, cambios);
      setBase(nuevo);
      // si en el medio se siguió escribiendo, no se pisa lo nuevo
      setBorrador((actual) => Object.fromEntries(CAMPOS.map((c) => [c, actual[c] === borrador[c] ? (nuevo[c] ?? '') : actual[c]])));
      alActualizar(nuevo);
      avisar('Guardado');
      return nuevo;
    } catch (err) {
      avisar(err.message, 'error');
      throw err;
    } finally {
      setOcupado('');
    }
  }, [borrador, base, cv.id, alActualizar, avisar]);

  useImperativeHandle(ref, () => ({ guardar }), [guardar]);

  const guardarSinError = useCallback(() => {
    guardar().catch(() => {});
  }, [guardar]);

  // Ctrl+S dentro de la hoja lo captura HojaEditable (el iframe tiene su propio foco); acá, el resto de la pantalla.
  const alTeclear = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (sucio) guardarSinError();
    }
  };

  // El PDF sale del CV guardado: si hay cambios pendientes se guardan antes.
  async function pedirPdf() {
    if (sucio) await guardar();
    const respuesta = await fetch(`/cv/${cv.id}/pdf?v=${Date.now()}`, { cache: 'no-store' });
    if (!respuesta.ok) throw new Error((await respuesta.text()) || `Error ${respuesta.status}`);
    return respuesta.blob();
  }

  async function bajarPdf() {
    setOcupado('pdf');
    try {
      bajarBlob(await pedirPdf(), nombreArchivo(base, 'pdf'));
      avisar('PDF descargado');
    } catch (err) {
      avisar(err.message, 'error');
    } finally {
      setOcupado('');
    }
  }

  function bajarHtml() {
    bajarBlob(new Blob([conBase(borrador.html, URL_PORTAFOLIO)], { type: 'text/html;charset=utf-8' }), nombreArchivo(base, 'html'));
  }

  const urlPublica = () => `${origenPublico()}/cv/${cv.id}/pdf`;
  const mensaje = () => mensajeCompartir(base, urlPublica());

  async function copiarEnlace() {
    try {
      await navigator.clipboard.writeText(urlPublica());
      avisar('Enlace copiado');
    } catch {
      avisar(urlPublica());
    }
  }

  async function enviarArchivo() {
    setOcupado('pdf');
    try {
      const blob = await pedirPdf();
      const archivo = new File([blob], nombreArchivo(base, 'pdf'), { type: 'application/pdf' });
      if (!navigator.canShare?.({ files: [archivo] })) {
        avisar('Este navegador no puede compartir archivos: usá WhatsApp, correo o el enlace.', 'error');
        return;
      }
      await navigator.share({ files: [archivo], title: mensaje().asunto, text: mensaje().texto });
    } catch (err) {
      if (err.name !== 'AbortError') avisar(err.message, 'error');
    } finally {
      setOcupado('');
    }
  }

  return (
    <section className={styles.editor} onKeyDown={alTeclear} aria-label={`Editor del CV ${base.titulo}`}>
      <header className={styles.cabecera}>
        <input className={styles.titulo} value={borrador.titulo} onChange={poner('titulo')} aria-label="Título del CV" maxLength={160} />
        <div className={styles.insignias}>
          {base.oficial && (
            <span className={`${styles.insignia} ${styles.insigniaOficial}`}>
              <Ico nombre="estrella" tam={12} /> Oficial del portafolio
            </span>
          )}
          {sucio && <span className={`${styles.insignia} ${styles.insigniaSucio}`}>Sin guardar</span>}
        </div>
      </header>

      <div className={styles.acciones} role="toolbar" aria-label="Acciones del CV">
        <button type="button" className={styles.primario} onClick={guardarSinError} disabled={!sucio || ocupado === 'guardar'}>
          <Ico nombre="guardar" /> {ocupado === 'guardar' ? 'Guardando…' : 'Guardar'}
        </button>

        <Desplegable icono="descargar" etiqueta={ocupado === 'pdf' ? 'Generando…' : 'Descargar'} titulo="Descargar el CV">
          {({ cerrar }) => (
            <>
              <OpcionMenu icono="pdf" onClick={() => { cerrar(); bajarPdf(); }}>PDF (A4)</OpcionMenu>
              <OpcionMenu icono="codigo" onClick={() => { cerrar(); bajarHtml(); }}>Página web (.html)</OpcionMenu>
            </>
          )}
        </Desplegable>

        <Desplegable icono="compartir" etiqueta="Compartir" titulo="Mandar el CV">
          {({ cerrar }) => (
            <>
              <OpcionMenu icono="whatsapp" href={enlaceWhatsApp(mensaje().texto)} target="_blank" rel="noopener noreferrer" onClick={cerrar}>WhatsApp</OpcionMenu>
              <OpcionMenu icono="correo" href={enlaceCorreo(mensaje().asunto, mensaje().texto)} onClick={cerrar}>Correo</OpcionMenu>
              <OpcionMenu icono="enlace" onClick={() => { cerrar(); copiarEnlace(); }}>Copiar enlace al PDF</OpcionMenu>
              {puedeCompartirArchivo && <OpcionMenu icono="archivo" onClick={() => { cerrar(); enviarArchivo(); }}>Enviar el archivo…</OpcionMenu>}
            </>
          )}
        </Desplegable>

        <button type="button" onClick={() => alDuplicar(cv.id)} title="Hacer una copia para armar otro CV">
          <Ico nombre="copiar" /> Copiar
        </button>
        <button
          type="button"
          onClick={() => alOficial(cv.id)}
          disabled={base.oficial || sucio}
          title={sucio ? 'Guardá los cambios primero' : 'Usar este CV en el portafolio (botón "Descargar CV")'}
        >
          <Ico nombre="estrella" /> {base.oficial ? 'Es el oficial' : 'Hacer oficial'}
        </button>

        <span className={styles.espacio} />
        {confirmaBorrar ? (
          <span className={styles.confirmar}>
            ¿Borrar este CV?
            <button type="button" className={styles.peligro} onClick={() => alBorrar(cv.id)}>Sí, borrar</button>
            <button type="button" onClick={() => setConfirmaBorrar(false)}>No</button>
          </span>
        ) : (
          <button type="button" className={styles.peligroSuave} onClick={() => setConfirmaBorrar(true)} title="Borrar este CV">
            <Ico nombre="papelera" /> Borrar
          </button>
        )}
      </div>

      <nav className={styles.pestanas} role="tablist">
        {[
          ['hoja', 'Hoja'],
          ['trabajo', 'Trabajo y contexto'],
        ].map(([id, texto]) => (
          <button key={id} type="button" role="tab" aria-selected={pestana === id} className={pestana === id ? styles.pestanaActiva : ''} onClick={() => setPestana(id)}>
            {texto}
          </button>
        ))}
      </nav>

      {/* la hoja queda montada aunque se cambie de pestaña: así no se pierde lo escrito ni el deshacer */}
      <div className={styles.soloVista} hidden={pestana !== 'hoja'}>
        <p className={styles.pista}>
          <Ico nombre="lapiz" tam={14} /> Hacé clic en cualquier texto de la hoja para editarlo. Ctrl + S guarda.
        </p>
        <HojaEditable inicial={cv.html} alCambiar={ponerValor('html')} alGuardar={guardarSinError} />
      </div>

      {pestana === 'trabajo' && (
        <div className={styles.trabajo}>
          <p className={styles.tenue}>Para qué trabajo se armó este CV. La IA guarda acá el contexto de la oferta cada vez que arma uno nuevo.</p>
          <div className={styles.rejilla}>
            <label>Puesto<input value={borrador.puesto} onChange={poner('puesto')} maxLength={200} placeholder="Ej: Desarrollador full stack" /></label>
            <label>Empresa<input value={borrador.empresa} onChange={poner('empresa')} maxLength={200} placeholder="Ej: Acme S.A." /></label>
            <label>Fecha<input type="date" value={borrador.fecha} onChange={poner('fecha')} /></label>
            <label className={styles.ancha}>
              Enlace a la oferta
              <span className={styles.conAccion}>
                <input value={borrador.url_oferta} onChange={poner('url_oferta')} maxLength={500} placeholder="https://…" inputMode="url" />
                {/^https?:\/\//i.test(borrador.url_oferta) && <a href={borrador.url_oferta} target="_blank" rel="noopener noreferrer">Abrir</a>}
              </span>
            </label>
          </div>
          <div className={styles.campo}>
            <span className={styles.campoEtiqueta}>Estado</span>
            <Segmentado
              etiqueta="Estado del CV"
              valor={borrador.estado}
              alCambiar={ponerValor('estado')}
              opciones={ESTADOS.map((e) => [e, ETIQUETAS_ESTADO[e]])}
            />
          </div>
          <label className={styles.bloque}>
            Contexto del trabajo (oferta, requisitos, lo que se le pasó a la IA)
            <textarea value={borrador.contexto} onChange={poner('contexto')} rows={12} placeholder="Pegá acá la descripción del puesto y lo que se conversó…" />
          </label>
          <label className={styles.bloque}>
            Notas (qué se cambió en este CV y por qué)
            <textarea value={borrador.notas} onChange={poner('notas')} rows={5} />
          </label>
        </div>
      )}
    </section>
  );
});

export default EditorCv;
