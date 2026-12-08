// Lo que vive en el layout (Revelador, PausaFueraDeVista) se hidrata antes que la página, que llega
// después (por streaming, dentro del Suspense de loading.jsx). Si tocaba el DOM de la página en ese
// momento (clases, estilos, data-*), React encontraba atributos que el servidor no mandó y avisaba
// "A tree hydrated but some attributes... didn't match". Esto espera a que la página termine de
// hidratarse: cada página monta <PaginaHidratada /> al final y su efecto da la señal.
const EVENTO = 'portafolio:pagina-hidratada';
// por si una página no tiene la marca: arranca igual, más tarde
const RESPALDO_MS = 2500;

export function marcarPaginaHidratada() {
  window.__paginaHidratada = true;
  window.dispatchEvent(new Event(EVENTO));
}

// Llama a `fn` cuando la página está hidratada (enseguida si ya lo está). Devuelve cómo cancelarlo.
export function alHidratarPagina(fn) {
  if (typeof window === 'undefined') return () => {};
  if (window.__paginaHidratada) {
    fn();
    return () => {};
  }
  let hecho = false;
  const correr = () => {
    if (hecho) return;
    hecho = true;
    window.removeEventListener(EVENTO, correr);
    clearTimeout(respaldo);
    fn();
  };
  window.addEventListener(EVENTO, correr);
  const respaldo = setTimeout(correr, RESPALDO_MS);
  return () => {
    hecho = true;
    window.removeEventListener(EVENTO, correr);
    clearTimeout(respaldo);
  };
}

// ¿Teléfono, tablet o equipo con poca memoria? (táctil, pantalla angosta o deviceMemory ≤ 4 GB)
export function memoriaJusta() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(pointer: coarse), (max-width: 768px)').matches) return true;
  return (navigator.deviceMemory ?? 8) <= 4;
}

// Llama a `fn` cuando la página ya cargó y está quieta (sin scroll hace `quietudMs`): el momento
// para crear escenas pesadas que todavía no se ven, sin trabar a quien está scrolleando. Devuelve
// cómo cancelarlo.
// Con `noEnTelefono`, en teléfonos/tablets (o equipos con poca memoria) no corre nunca: crear de
// antemano una escena pesada (el pasillo sube ~450 MB de texturas a la GPU) mientras se mira la
// portada mataba la pestaña del celular, que se recargaba sola en la Bienvenida. Ahí esas escenas
// se crean sólo al acercarse scrolleando.
export function cuandoEsteQuieta(fn, { quietudMs = 700, noEnTelefono = false } = {}) {
  if (typeof window === 'undefined') return () => {};
  if (noEnTelefono && memoriaJusta()) return () => {};
  let ultimoScroll = performance.now();
  let hecho = false;
  let intervalo = 0;
  const alScroll = () => {
    ultimoScroll = performance.now();
  };
  const revisar = () => {
    if (hecho || document.readyState !== 'complete') return;
    if (window.__lenis?.isScrolling || performance.now() - ultimoScroll < quietudMs) return;
    cancelar();
    hecho = true;
    fn();
  };
  const cancelar = () => {
    clearInterval(intervalo);
    window.removeEventListener('scroll', alScroll);
  };
  window.addEventListener('scroll', alScroll, { passive: true });
  intervalo = window.setInterval(revisar, 250);
  return () => {
    hecho = true;
    cancelar();
  };
}
