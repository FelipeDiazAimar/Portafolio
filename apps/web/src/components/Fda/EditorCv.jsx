'use client';

import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import Ico from './Iconos.jsx';
import HojaEditable from './HojaEditable.jsx';
import Desplegable, { OpcionMenu } from './Desplegable.jsx';
import Selector from './Selector.jsx';
import CampoFecha from './CampoFecha.jsx';
import { guardarCv } from './api.js';
import { ESTADOS, ETIQUETAS_ESTADO, URL_PORTAFOLIO, conBase, enlaceCorreo, enlaceWhatsApp, fechaHora, mensajeCompartir, nombreArchivo } from '@/lib/cvs.js';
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
const EditorCv = forwardRef(function EditorCv({ cv, alActualizar, alDuplicar, alOficial, alBorrar, alCambiarSucio, avisar, oficialActual }, ref) {
  const [base, setBase] = useState(cv); // última versión guardada
  const [borrador, setBorrador] = useState(() => aBorrador(cv));
  const [ocupado, setOcupado] = useState('');
  const [excede, setExcede] = useState(false); // el texto se sale de la hoja
  const [confirma, setConfirma] = useState(null); // 'borrar' | 'oficial' | null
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

  // sin lista de dependencias: así el atajo "P" siempre usa el estado más reciente
  useImperativeHandle(ref, () => ({ guardar, descargarPdf: bajarPdf }));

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
        <div className={styles.cabTitulo}>
          <input className={styles.titulo} value={borrador.titulo} onChange={poner('titulo')} aria-label="Título del CV" maxLength={160} />
          <p className={styles.meta}>
            <span title="Cuándo se armó este CV">Armado el {fechaHora(base.creado)}</span>
            {base.actualizado && base.actualizado !== base.creado && <span title="Último guardado">editado {fechaHora(base.actualizado)}</span>}
            {base.oficial && (
              <span className={`${styles.insignia} ${styles.insigniaOficial}`}>
                <Ico nombre="estrella" tam={12} /> Oficial del portafolio · {base.idioma === 'en' ? 'inglés' : 'español'}
              </span>
            )}
            {sucio && <span className={`${styles.insignia} ${styles.insigniaSucio}`}>Sin guardar</span>}
          </p>
        </div>

        <div className={styles.acciones} role="toolbar" aria-label="Acciones del CV">
          <button type="button" className={styles.primario} onClick={guardarSinError} disabled={!sucio || ocupado === 'guardar'}>
            <Ico nombre="guardar" /> {ocupado === 'guardar' ? 'Guardando…' : 'Guardar'}
          </button>

          <Desplegable icono="descargar" etiqueta={ocupado === 'pdf' ? 'Generando…' : 'Descargar'} titulo="Descargar el CV" alineacion="derecha">
            {({ cerrar }) => (
              <>
                <OpcionMenu icono="pdf" onClick={() => { cerrar(); bajarPdf(); }}>PDF (A4)</OpcionMenu>
                <OpcionMenu icono="codigo" onClick={() => { cerrar(); bajarHtml(); }}>Página web (.html)</OpcionMenu>
              </>
            )}
          </Desplegable>

          <Desplegable icono="compartir" etiqueta="Compartir" titulo="Mandar el CV" alineacion="derecha">
            {({ cerrar }) => (
              <>
                <OpcionMenu icono="whatsapp" href={enlaceWhatsApp(mensaje().texto)} target="_blank" rel="noopener noreferrer" onClick={cerrar}>WhatsApp</OpcionMenu>
                <OpcionMenu icono="correo" href={enlaceCorreo(mensaje().asunto, mensaje().texto)} onClick={cerrar}>Correo</OpcionMenu>
                <OpcionMenu icono="enlace" onClick={() => { cerrar(); copiarEnlace(); }}>Copiar enlace al PDF</OpcionMenu>
                {puedeCompartirArchivo && <OpcionMenu icono="archivo" onClick={() => { cerrar(); enviarArchivo(); }}>Enviar el archivo…</OpcionMenu>}
              </>
            )}
          </Desplegable>

          <Desplegable icono="puntos" etiqueta="Más" titulo="Copiar, hacer oficial o borrar" alineacion="derecha">
            {({ cerrar }) => (
              <>
                <OpcionMenu icono="copiar" onClick={() => { cerrar(); alDuplicar(cv.id); }}>Copiar para otro trabajo</OpcionMenu>
                {!base.oficial && (
                  <OpcionMenu
                    icono="estrella"
                    onClick={() => {
                      cerrar();
                      if (sucio) avisar('Guardá los cambios antes de hacerlo oficial', 'error');
                      else setConfirma('oficial');
                    }}
                  >
                    Hacer oficial del portafolio ({base.idioma === 'en' ? 'inglés' : 'español'})
                  </OpcionMenu>
                )}
                <OpcionMenu icono="papelera" onClick={() => { cerrar(); setConfirma('borrar'); }}>Borrar este CV</OpcionMenu>
              </>
            )}
          </Desplegable>
        </div>
      </header>

      {confirma === 'borrar' && (
        <div className={styles.confirmacion} role="alertdialog" aria-label="Confirmar borrado">
          <span>¿Borrar «{base.titulo}»? No se puede deshacer.</span>
          <button type="button" className={styles.peligro} onClick={() => alBorrar(cv.id)}>Sí, borrar</button>
          <button type="button" onClick={() => setConfirma(null)}>Cancelar</button>
        </div>
      )}
      {confirma === 'oficial' && (
        <div className={styles.confirmacion} role="alertdialog" aria-label="Confirmar CV oficial">
          <span>
            {oficialActual ? `«${oficialActual}» deja de ser el oficial en ${base.idioma === 'en' ? 'inglés' : 'español'} y este lo reemplaza` : `Este pasa a ser el CV en ${base.idioma === 'en' ? 'inglés' : 'español'} que se descarga desde el portafolio (el oficial del otro idioma no cambia)`}.
          </span>
          <button type="button" className={styles.primario} onClick={() => { setConfirma(null); alOficial(cv.id); }}>Hacer oficial</button>
          <button type="button" onClick={() => setConfirma(null)}>Cancelar</button>
        </div>
      )}

      <div className={styles.cuerpo}>
        <div className={styles.colHoja}>
          <p className={styles.pista}>
            <Ico nombre="lapiz" tam={14} /> Tocá cualquier texto de la hoja para editarlo.<span className={styles.soloEscritorio}> Ctrl + S guarda.</span>
          </p>
          {excede && (
            <p className={styles.excede} role="alert">
              El texto no entra en la hoja: lo que se sale queda recortado en el PDF. Acortá alguna viñeta o sacá lo menos importante para este trabajo.
            </p>
          )}
          <HojaEditable inicial={cv.html} alCambiar={ponerValor('html')} alGuardar={guardarSinError} alExceder={setExcede} />
        </div>

        <aside className={styles.datos} aria-label="Datos del trabajo">
          <h2 className={styles.datosTitulo}>Para qué trabajo es</h2>
          <div className={styles.rejilla}>
            <label className={styles.ancha}>Puesto<input value={borrador.puesto} onChange={poner('puesto')} maxLength={200} placeholder="Ej: Desarrollador full stack" /></label>
            <label>Empresa<input value={borrador.empresa} onChange={poner('empresa')} maxLength={200} placeholder="Ej: Acme S.A." /></label>
            <div className={styles.etiquetado}>
              <span>Fecha</span>
              <CampoFecha valor={borrador.fecha} alCambiar={ponerValor('fecha')} />
            </div>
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
            <Selector
              etiqueta="Estado del CV"
              valor={borrador.estado}
              alCambiar={ponerValor('estado')}
              opciones={ESTADOS.map((e) => [e, ETIQUETAS_ESTADO[e]])}
              puntoDe={(e) => `punto_${e}`}
              placeholder="Buscar estado…"
            />
          </div>
          <label className={styles.bloque}>
            Contexto de la oferta
            <textarea value={borrador.contexto} onChange={poner('contexto')} rows={7} placeholder="Descripción del puesto y lo que se le pasó a la IA…" />
          </label>
          <label className={styles.bloque}>
            Notas
            <textarea value={borrador.notas} onChange={poner('notas')} rows={4} placeholder="Qué se cambió en este CV y por qué" />
          </label>
        </aside>
      </div>
    </section>
  );
});

export default EditorCv;
