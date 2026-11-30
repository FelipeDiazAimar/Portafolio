'use client';

import Selector from './Selector.jsx';

const dos = (n) => String(n).padStart(2, '0');
const HORAS = Array.from({ length: 24 }, (_, i) => [dos(i), dos(i)]);
const MINUTOS = Array.from({ length: 60 }, (_, i) => [dos(i), dos(i)]);

// Hora de un día (HH:MM, 24 h) con dos selectores propios. Se puede escribir en el buscador del selector ("21", "05").
export default function CampoHora({ valor, alCambiar }) {
  const [hh, mm] = /^\d{2}:\d{2}$/.test(valor ?? '') ? valor.split(':') : ['12', '00'];
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
      <span style={{ width: '5rem' }}><Selector etiqueta="Hora" valor={hh} opciones={HORAS} alCambiar={(h) => alCambiar(`${h}:${mm}`)} /></span>
      <span aria-hidden="true">:</span>
      <span style={{ width: '5rem' }}><Selector etiqueta="Minutos" valor={mm} opciones={MINUTOS} alCambiar={(m) => alCambiar(`${hh}:${m}`)} /></span>
    </span>
  );
}
