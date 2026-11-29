'use client';

// Datos de contacto copiables uno a uno (footer).
import { DATOS_CONTACTO } from '@/data/contacto.js';
import { ICONOS_CONTACTO } from './iconos.jsx';
import useCopiar from './useCopiar.js';
import { efectoClick } from '@/lib/efectoClick.js';
import styles from './DatosContacto.module.css';

// `nombre`: el nombre ASCII del footer (lo arma PiePagina porque lleva el efecto del stickman).
export default function DatosContacto({ nombre }) {
  const { copiar, texto, copiando } = useCopiar();
  return (
    <div className={styles.datos}>
      <div className={styles.marca} data-revelar="subir">
        {nombre}
        <span>Desarrollador Full Stack · San Francisco, Córdoba, Argentina</span>
        {/* borde de luz que gira + interior con brillo que lo barre (ver .cv en el CSS) */}
        <a
          className={styles.cv}
          href="/CV-Felipe-Diaz-Aimar.pdf"
          download="CV-Felipe-Diaz-Aimar.pdf"
          onClick={(e) => {
            const a = e.currentTarget;
            efectoClick(a.firstElementChild, a, e);
            // la flecha da un envión hacia abajo al descargar
            a.firstElementChild.querySelector('svg')?.animate(
              [{ transform: 'translateY(0)' }, { transform: 'translateY(5px)' }, { transform: 'translateY(-2px)' }, { transform: 'translateY(0)' }],
              { duration: 480, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
            );
          }}
        >
          <span className={styles.cvInterior}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path className={styles.cvFlecha} d="M12 4v11M7 11l5 5 5-5" />
              <path d="M5 20h14" />
            </svg>
            <span className={styles.cvTexto}>Descargar CV</span>
            <small>PDF</small>
          </span>
        </a>
        <a className={styles.cvIngles} href="/CV-Felipe-Diaz-Aimar-EN.pdf" download="CV-Felipe-Diaz-Aimar-EN.pdf" lang="en">
          Resume in English (PDF)
        </a>
      </div>
      <ul className={styles.lista} data-revelar="grupo">
        {DATOS_CONTACTO.map((dato) => {
          const Icono = ICONOS_CONTACTO[dato.icono];
          return (
            <li key={dato.id}>
              <button
                type="button"
                className={`${styles.dato} ${copiando(dato.id) ? styles.copiado : ''}`}
                onClick={() => copiar(dato.id, dato.valor, dato.copiar)}
                aria-label={`Copiar ${dato.etiqueta}: ${dato.valor}`}
              >
                <Icono className={styles.icono} aria-hidden="true" />
                <small>{dato.etiqueta}</small>
                {/* el valor real, invisible, reserva el lugar: mientras se borra y se reescribe
                    ("copiado ✓") el renglón no cambia de alto y no se mueve lo de abajo */}
                <span className={styles.valor}>
                  <span className={styles.reserva} aria-hidden="true">
                    {dato.valor}
                  </span>
                  <span>{texto(dato.id, dato.valor)}</span>
                </span>
                <span className={styles.accion} aria-hidden="true">copiar</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
