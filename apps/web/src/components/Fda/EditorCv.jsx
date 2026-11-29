'use client';

import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import Ico from './Iconos.jsx';
import VistaHoja from './VistaHoja.jsx';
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

// Editor de un CV: HTML + vista previa, datos del trabajo (contexto de la oferta) y todas las acciones.
const EditorCv = forwardRef(function EditorCv({ cv, alActualizar, alDuplicar, alOficial, alBorrar, alCambiarSucio, avisar }, ref) {
  const [base, setBase] = useState(cv); // última versión guardada
  const [borrador, setBorrador] = useState(() => aBorrador(cv));
  const [pestana, setPestana] = useState('html');
  const [ocupado, setOcupado] = useState('');
  const [confirmaBorrar, setConfirmaBorrar] = useState(false);
  const [menuCompartir, setMenuCompartir] = useState(false);
  const [puedeCompartirArchivo, setPuedeCompartirArchivo] = useState(false);
  const menuRef = useRef(null);

  const sucio = useMemo(() => CAMPOS.some((c) => borrador[c] !== (base[c] ?? '')), [borrador, base]);
  useEffect(() => {
    alCambiarSucio(sucio);
  }, [sucio, alCambiarSucio]);
  useEffect(() => {
    setPuedeCompartirArchivo(typeof navigator.canShare === 'function');
  }, []);

  // cierra el menú de compartir al hacer click afuera
  useEffect(() => {
    if (!menuCompartir) return undefined;
    const cerrar = (e) => {
      if (!menuRef.current?.contains(e.target)) setMenuCompartir(false);
    };
    document.addEventListener('pointerdown', cerrar);
    return () => document.removeEventListener('pointerdown', cerrar);
  }, [menuCompartir]);

  const poner = (campo) => (e) => setBorrador((b) => ({ ...b, [campo]: e.target.value }));

  const guardar = useCallback(async () => {
    const cambios = Object.fromEntries(CAMPOS.filter((c) => borrador[c] !== (base[c] ?? '')).map((c) => [c, borrador[c]]));
    if (!Object.keys(cambios).length) return base;
    setOcupado('guardar');
    try {
      const nuevo = await guardarCv(cv.id, cambios);
      setBase(nuevo);
      // si en el medio se siguió escribiendo, no se pisa lo nuevo: sólo se actualiza lo que no cambió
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

  useImperativeHandle(ref, () => ({ guardar, descartar: () => setBorrador(aBorrador(base)) }), [guardar, base]);

  const alTeclear = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (sucio) guardar().catch(() => {});
    }
  };

  // Tab dentro del HTML inserta dos espacios (en vez de saltar de campo)
  const alTeclearHtml = (e) => {
    if (e.key !== 'Tab' || e.shiftKey) return;
    e.preventDefault();
    const t = e.target;
    const { selectionStart: a, selectionEnd: b, value } = t;
    const nuevo = `${value.slice(0, a)}  ${value.slice(b)}`;
    setBorrador((x) => ({ ...x, html: nuevo }));
    requestAnimationFrame(() => t.setSelectionRange(a + 2, a + 2));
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
    setMenuCompartir(false);
    try {
      await navigator.clipboard.writeText(urlPublica());
      avisar('Enlace copiado');
    } catch {
      avisar(urlPublica());
    }
  }

  async function enviarArchivo() {
    setMenuCompartir(false);
    setOcupado('pdf');
    try {
      const blob = await pedirPdf();
      const archivo = new File([blob], nombreArchivo(base, 'pdf'), { type: 'application/pdf' });
      if (!navigator.canShare?.({ files: [archivo] })) {
        avisar('Este navegador no puede compartir archivos: usá WhatsApp, mail o el enlace.', 'error');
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
          {base.oficial && <span className={`${styles.insignia} ${styles.insigniaOficial}`}><Ico nombre="estrella" tam={12} /> Oficial del portafolio</span>}
          {sucio && <span className={`${styles.insignia} ${styles.insigniaSucio}`}>Sin guardar</span>}
        </div>
      </header>

      <div className={styles.acciones} role="toolbar" aria-label="Acciones del CV">
        <button type="button" className={styles.primario} onClick={() => guardar().catch(() => {})} disabled={!sucio || ocupado === 'guardar'}>
          <Ico nombre="guardar" /> {ocupado === 'guardar' ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" onClick={bajarPdf} disabled={ocupado === 'pdf'} title="Descargar como PDF (A4)">
          <Ico nombre="pdf" /> {ocupado === 'pdf' ? 'Generando PDF…' : 'PDF'}
        </button>
        <button type="button" onClick={bajarHtml} title="Descargar el código HTML">
          <Ico nombre="codigo" /> HTML
        </button>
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

        <div className={styles.menuWrap} ref={menuRef}>
          <button type="button" onClick={() => setMenuCompartir((v) => !v)} aria-expanded={menuCompartir} aria-haspopup="menu">
            <Ico nombre="compartir" /> Compartir
          </button>
          {menuCompartir && (
            <div className={styles.menu} role="menu">
              <a role="menuitem" href={enlaceWhatsApp(mensaje().texto)} target="_blank" rel="noopener noreferrer" onClick={() => setMenuCompartir(false)}>
                <Ico nombre="whatsapp" /> WhatsApp
              </a>
              <a role="menuitem" href={enlaceCorreo(mensaje().asunto, mensaje().texto)} onClick={() => setMenuCompartir(false)}>
                <Ico nombre="correo" /> Correo
              </a>
              <button role="menuitem" type="button" onClick={copiarEnlace}>
                <Ico nombre="enlace" /> Copiar enlace al PDF
              </button>
              {puedeCompartirArchivo && (
                <button role="menuitem" type="button" onClick={enviarArchivo}>
                  <Ico nombre="archivo" /> Enviar el archivo…
                </button>
              )}
            </div>
          )}
        </div>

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
          ['html', 'HTML y vista'],
          ['vista', 'Vista previa'],
          ['trabajo', 'Trabajo y contexto'],
        ].map(([id, texto]) => (
          <button key={id} type="button" role="tab" aria-selected={pestana === id} className={pestana === id ? styles.pestanaActiva : ''} onClick={() => setPestana(id)}>
            {texto}
          </button>
        ))}
      </nav>

      {pestana === 'html' && (
        <div className={styles.dividido}>
          <textarea
            className={styles.codigo}
            value={borrador.html}
            onChange={poner('html')}
            onKeyDown={alTeclearHtml}
            spellCheck={false}
            aria-label="Código HTML del CV"
          />
          <div className={styles.vistaLateral}>
            <VistaHoja html={borrador.html} />
          </div>
        </div>
      )}

      {pestana === 'vista' && (
        <div className={styles.soloVista}>
          <VistaHoja html={borrador.html} />
        </div>
      )}

      {pestana === 'trabajo' && (
        <div className={styles.trabajo}>
          <p className={styles.tenue}>
            Para qué trabajo se armó este CV. La IA guarda acá el contexto de la oferta cada vez que arma uno nuevo.
          </p>
          <div className={styles.rejilla}>
            <label>Puesto<input value={borrador.puesto} onChange={poner('puesto')} maxLength={200} placeholder="Ej: Desarrollador full stack" /></label>
            <label>Empresa<input value={borrador.empresa} onChange={poner('empresa')} maxLength={200} placeholder="Ej: Acme S.A." /></label>
            <label>Fecha<input type="date" value={borrador.fecha} onChange={poner('fecha')} /></label>
            <label>
              Estado
              <select value={borrador.estado} onChange={poner('estado')}>
                {ESTADOS.map((e) => <option key={e} value={e}>{ETIQUETAS_ESTADO[e]}</option>)}
              </select>
            </label>
            <label className={styles.ancha}>
              Enlace a la oferta
              <span className={styles.conAccion}>
                <input value={borrador.url_oferta} onChange={poner('url_oferta')} maxLength={500} placeholder="https://…" inputMode="url" />
                {/^https?:\/\//i.test(borrador.url_oferta) && <a href={borrador.url_oferta} target="_blank" rel="noopener noreferrer">Abrir</a>}
              </span>
            </label>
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
