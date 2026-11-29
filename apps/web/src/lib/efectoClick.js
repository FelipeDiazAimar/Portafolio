// Efecto de click para botones: una onda que nace donde se toca (dentro del recorte del botón) y una
// ráfaga de chispas que salen disparadas hacia afuera (fuera del recorte). Se dibuja con la Web
// Animations API y se limpia sola; con movimiento reducido no hace nada.
//   onda:   elemento con overflow hidden y position relative (el interior del botón)
//   chispas: elemento sin recorte y position relative (el botón entero)
export function efectoClick(onda, chispas, evento, { color = 'var(--contacto-acento)', cantidad = 12 } = {}) {
  if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // (con teclado el evento no trae posición: se usa el centro)
  const caja = onda.getBoundingClientRect();
  const x = evento?.clientX ? evento.clientX - caja.left : caja.width / 2;
  const y = evento?.clientY ? evento.clientY - caja.top : caja.height / 2;

  const gota = document.createElement('span');
  const radio = Math.hypot(Math.max(x, caja.width - x), Math.max(y, caja.height - y));
  Object.assign(gota.style, {
    position: 'absolute',
    left: `${x}px`,
    top: `${y}px`,
    width: `${radio * 2}px`,
    height: `${radio * 2}px`,
    marginLeft: `${-radio}px`,
    marginTop: `${-radio}px`,
    borderRadius: '50%',
    background: `radial-gradient(circle, rgb(255 255 255 / 0.55), ${color} 38%, transparent 70%)`,
    pointerEvents: 'none',
    mixBlendMode: 'screen',
    zIndex: '0',
  });
  onda.appendChild(gota);
  gota
    .animate([{ transform: 'scale(0)', opacity: 0.9 }, { transform: 'scale(1)', opacity: 0 }], { duration: 650, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' })
    .finished.then(() => gota.remove(), () => gota.remove());

  // chispas: salen desde el punto del click, en abanico, con un poco de azar
  const base = chispas.getBoundingClientRect();
  const cx = evento?.clientX ? evento.clientX - base.left : base.width / 2;
  const cy = evento?.clientY ? evento.clientY - base.top : base.height / 2;
  for (let i = 0; i < cantidad; i++) {
    const angulo = (i / cantidad) * Math.PI * 2 + Math.random() * 0.5;
    const distancia = 34 + Math.random() * 38;
    const tamano = 3 + Math.random() * 3;
    const chispa = document.createElement('span');
    Object.assign(chispa.style, {
      position: 'absolute',
      left: `${cx}px`,
      top: `${cy}px`,
      width: `${tamano}px`,
      height: `${tamano}px`,
      marginLeft: `${-tamano / 2}px`,
      marginTop: `${-tamano / 2}px`,
      borderRadius: i % 3 === 0 ? '1px' : '50%',
      background: i % 2 ? '#bfe6ff' : color,
      boxShadow: `0 0 6px ${color}`,
      pointerEvents: 'none',
      zIndex: '5',
    });
    chispas.appendChild(chispa);
    const dx = Math.cos(angulo) * distancia;
    const dy = Math.sin(angulo) * distancia;
    chispa
      .animate(
        [
          { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.2) rotate(${180 + Math.random() * 180}deg)`, opacity: 0 },
        ],
        { duration: 520 + Math.random() * 300, easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)' },
      )
      .finished.then(() => chispa.remove(), () => chispa.remove());
  }
}
