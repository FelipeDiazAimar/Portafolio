'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './Fda.module.css';

// Hoja A4 del CV: 210 × 297 mm a 96 dpi.
const ANCHO = 794;
const ALTO = 1123;

// Se inyecta sólo mientras se edita: marca lo editable y se quita al guardar (ver `serializar`).
const ESTILO_EDICION = `
[data-fda-e] { cursor: text; border-radius: 2px; transition: outline-color .12s, background-color .12s; outline: 1.5px solid transparent; outline-offset: 2px; }
[data-fda-e]:hover { outline-color: rgba(41, 120, 171, .55); background-color: rgba(41, 120, 171, .07); }
[data-fda-e]:focus { outline: 2px solid #2978ab; background-color: rgba(41, 120, 171, .12); }
.izq [data-fda-e]:hover { outline-color: rgba(255, 255, 255, .7); background-color: rgba(255, 255, 255, .1); }
.izq [data-fda-e]:focus { outline-color: #fff; background-color: rgba(255, 255, 255, .16); }
::selection { background: rgba(74, 163, 216, .45); }
`;

// Elementos que contienen texto propio (no sólo otros elementos), sin tocar íconos ni estructura.
function elementosDeTexto(doc) {
  const elegidos = [];
  const recorrer = (el) => {
    if (['SCRIPT', 'STYLE', 'SVG', 'svg', 'NOSCRIPT'].includes(el.tagName) || el.closest('svg')) return;
    const tieneTexto = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (tieneTexto && !el.querySelector('svg')) {
      elegidos.push(el);
      return; // lo de adentro (<small>, <b>…) se edita como parte de este
    }
    for (const hijo of el.children) recorrer(hijo);
  };
  recorrer(doc.body);
  return elegidos;
}

// ¿Algún elemento del CV se sale por abajo de la hoja? La hoja no crece: lo que sobra se recorta y no entra en el PDF.
function seSale(doc) {
  const hoja = doc.querySelector('.hoja');
  if (!hoja) return false;
  const limite = hoja.getBoundingClientRect().bottom + 0.5;
  for (const el of hoja.querySelectorAll('*')) {
    if (el.getBoundingClientRect().bottom > limite) return true;
  }
  return false;
}

// Devuelve el documento tal como se guarda: sin las marcas de edición.
function serializar(doc) {
  const clon = doc.documentElement.cloneNode(true);
  for (const el of clon.querySelectorAll('[data-fda-e]')) {
    el.removeAttribute('contenteditable');
    el.removeAttribute('data-fda-e');
    el.removeAttribute('spellcheck');
  }
  for (const estilo of clon.querySelectorAll('style[data-fda]')) estilo.remove();
  return `<!doctype html>\n${clon.outerHTML}`;
}

// El CV a tamaño de hoja, escalado al ancho disponible, y editable directamente: se hace clic en un texto
// y se escribe. El HTML no se ve ni se toca: cada cambio de texto vuelve a `alCambiar` ya serializado.
// El iframe es `allow-same-origin` SIN `allow-scripts`: el CV no puede ejecutar código, sólo se lo lee.
export default function HojaEditable({ inicial, alCambiar, alGuardar, alExceder }) {
  const caja = useRef(null);
  const marco = useRef(null);
  const [escala, setEscala] = useState(0.6);
  const [html] = useState(inicial); // el documento del iframe no se recarga mientras se edita
  const callbacks = useRef({ alCambiar, alGuardar, alExceder });
  callbacks.current = { alCambiar, alGuardar, alExceder };

  useEffect(() => {
    const el = caja.current;
    if (!el) return undefined;
    const medir = () => setEscala(Math.min(1.25, Math.max(0.2, (el.clientWidth - 2) / ANCHO)));
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  function prepararEdicion() {
    const doc = marco.current?.contentDocument;
    if (!doc?.body) return;
    const estilo = doc.createElement('style');
    estilo.setAttribute('data-fda', '');
    estilo.textContent = ESTILO_EDICION;
    doc.head.appendChild(estilo);

    for (const el of elementosDeTexto(doc)) {
      el.setAttribute('data-fda-e', '');
      el.setAttribute('contenteditable', 'plaintext-only');
      if (el.contentEditable !== 'plaintext-only') el.setAttribute('contenteditable', 'true');
      el.setAttribute('spellcheck', 'true');
    }

    // las fuentes web cambian el alto del texto: se mide cuando terminan de cargar y en cada cambio
    const medir = () => callbacks.current.alExceder?.(seSale(doc));
    medir();
    doc.fonts?.ready.then(medir);
    let cuadro = 0;
    doc.addEventListener('input', () => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(() => {
        callbacks.current.alCambiar(serializar(doc));
        medir();
      });
    });
    doc.addEventListener('keydown', (e) => {
      // el CV es texto plano: nada de saltos de línea ni de estructura nueva
      if (e.key === 'Enter') e.preventDefault();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        callbacks.current.alGuardar();
      }
    });
    // los enlaces del CV se editan como texto: no se navega
    doc.addEventListener('click', (e) => {
      if (e.target.closest('a')) e.preventDefault();
    });
  }

  return (
    <div ref={caja} className={styles.hojaCaja} style={{ height: ALTO * escala + 2 }}>
      <iframe
        ref={marco}
        title="Hoja del CV: hacé clic en un texto para editarlo"
        className={styles.hojaMarco}
        sandbox="allow-same-origin"
        srcDoc={html}
        onLoad={prepararEdicion}
        style={{ width: ANCHO, height: ALTO, transform: `scale(${escala})` }}
      />
    </div>
  );
}
