'use client';

import Desplegable from './Desplegable.jsx';
import Calendario from './Calendario.jsx';
import { fechaCorta } from '@/lib/cvs.js';

// Campo de fecha de un solo día: botón con la fecha y un calendario propio que se abre debajo.
export default function CampoFecha({ valor, alCambiar }) {
  return (
    <Desplegable tipo="panel" icono="calendario" etiqueta={valor ? fechaCorta(valor) : 'Elegir fecha'} titulo="Elegir la fecha" alineacion="derecha" ancho>
      {({ cerrar }) => (
        <Calendario
          modo="dia"
          valor={valor}
          alCambiar={(iso) => {
            alCambiar(iso);
            cerrar();
          }}
        />
      )}
    </Desplegable>
  );
}
