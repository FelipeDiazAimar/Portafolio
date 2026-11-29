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

// Llama a `fn` cuando la página ya cargó y está quieta (sin scroll hace `quietudMs`): el momento
// para crear escenas pesadas que todavía no se ven, sin trabar a quien está scrolleando. Devuelve
// cómo cancelarlo.
export function cuandoEsteQuieta(fn, { quietudMs = 700 } = {}) {
  if (typeof window === 'undefined') return () => {};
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
