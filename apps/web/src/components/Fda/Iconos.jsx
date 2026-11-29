// Íconos de línea del ABM (24×24, trazo currentColor). Un solo componente con los trazos por nombre.
const TRAZOS = {
  mas: 'M12 5v14M5 12h14',
  guardar: 'M5 3h11l3 3v15H5zM8 3v6h7V3M8 21v-7h8v7',
  pdf: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 14h6M9 17h4',
  codigo: 'm8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14',
  copiar: 'M9 9h10v11H9zM5 15V4h10',
  estrella: 'm12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  compartir: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
  papelera: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  salir: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
  atras: 'm15 5-7 7 7 7',
  luna: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  sol: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4',
  whatsapp: 'M3 21l1.6-4.9A8.5 8.5 0 1 1 8 19.4zM9 9c0 3 3 6 6 6l1-1.6-2-1-.8.8c-1-.4-2-1.4-2.4-2.4l.8-.8-1-2z',
  correo: 'M3 6h18v12H3zM3 7l9 7 9-7',
  enlace: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  archivo: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M12 18v-6M9 15l3 3 3-3',
  descargar: 'M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14',
  ordenar: 'M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5',
  externo: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  puntos: 'M5 12h.01M12 12h.01M19 12h.01',
  calendario: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  adelante: 'm9 5 7 7-7 7',
  teclado: 'M3 7h18v10H3zM7 11h.01M11 11h.01M15 11h.01M7 14h10',
  inicio: 'M4 11 12 4l8 7v9h-5v-5H9v5H4z',
  ojo: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  ojoNo: 'M3 3l18 18M10.6 6.2A9.8 9.8 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 7.6C3.6 9.4 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2',
  abajo: 'm6 9 6 6 6-6',
  candado: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 15v2',
  cerrar: 'M6 6l12 12M18 6 6 18',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  lapiz: 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4',
  busqueda: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
};

export default function Ico({ nombre, tam = 16, ...resto }) {
  return (
    <svg viewBox="0 0 24 24" width={tam} height={tam} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...resto}>
      <path d={TRAZOS[nombre]} />
    </svg>
  );
}
