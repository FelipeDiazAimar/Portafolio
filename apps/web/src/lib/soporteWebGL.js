// ¿Hay WebGL? `crearLienzo` se inyecta para poder probar la función sin DOM.
// El resultado se guarda: crear un contexto WebGL cuesta 50–150 ms y la home lo preguntaba 8 veces
// al cargar (cada componente con escena), además de dejar esos contextos de prueba abiertos (el
// navegador admite pocos a la vez y los más viejos se pierden).
let guardado = null;

export function hayWebGL(crearLienzo) {
  const conLienzoPropio = typeof crearLienzo === 'function';
  if (!conLienzoPropio && guardado !== null) return guardado;
  let resultado = false;
  try {
    const lienzo = conLienzoPropio ? crearLienzo() : document.createElement('canvas');
    const gl = lienzo.getContext('webgl2') || lienzo.getContext('webgl');
    resultado = Boolean(gl);
    // el contexto de prueba se libera enseguida
    gl?.getExtension?.('WEBGL_lose_context')?.loseContext();
  } catch {
    resultado = false;
  }
  if (!conLienzoPropio) guardado = resultado;
  return resultado;
}
