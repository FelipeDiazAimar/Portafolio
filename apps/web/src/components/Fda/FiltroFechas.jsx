'use client';

import Desplegable from './Desplegable.jsx';
import Calendario, { aIso } from './Calendario.jsx';
import styles from './Fda.module.css';

const corta = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export function etiquetaRango({ desde, hasta }) {
  if (desde && hasta) return desde === hasta ? corta(desde) : `${corta(desde)} – ${corta(hasta)}`;
  if (desde) return `Desde ${corta(desde)}`;
  return 'Fechas';
}

function atajo(dias) {
  const fin = new Date();
  const ini = new Date();
  ini.setDate(ini.getDate() - dias + 1);
  return { desde: aIso(ini), hasta: aIso(fin) };
}

function esteMes() {
  const h = new Date();
  return { desde: aIso(new Date(h.getFullYear(), h.getMonth(), 1)), hasta: aIso(new Date(h.getFullYear(), h.getMonth() + 1, 0)) };
}

// Filtro por rango de fechas de los CVs: calendario propio de rango y atajos.
export default function FiltroFechas({ rango, alCambiar }) {
  const activo = Boolean(rango.desde);
  return (
    <Desplegable tipo="panel" icono="calendario" etiqueta={etiquetaRango(rango)} titulo="Filtrar por rango de fechas" activo={activo}>
      {() => (
        <div className={styles.filtroFechas}>
          <div className={styles.atajos}>
            <button type="button" onClick={() => alCambiar(atajo(7))}>7 días</button>
            <button type="button" onClick={() => alCambiar(atajo(30))}>30 días</button>
            <button type="button" onClick={() => alCambiar(esteMes())}>Este mes</button>
          </div>
          <Calendario modo="rango" rango={rango} alCambiar={alCambiar} />
          <p className={styles.tenue} aria-live="polite">
            {rango.desde && !rango.hasta ? 'Elegí el último día del rango.' : rango.desde ? 'Rango elegido.' : 'Elegí el primer día del rango.'}
          </p>
          {activo && (
            <button type="button" className={styles.enlaceBoton} onClick={() => alCambiar({ desde: null, hasta: null })}>
              Quitar el rango
            </button>
          )}
        </div>
      )}
    </Desplegable>
  );
}
