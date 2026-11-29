// Cliente de la API del ABM (apps/api, montada en el mismo dominio: /api/fda/*). La sesión viaja en
// una cookie HttpOnly, así que acá no se guarda nada.
async function pedir(ruta, { metodo = 'GET', cuerpo } = {}) {
  const respuesta = await fetch(`/api/fda${ruta}`, {
    method: metodo,
    cache: 'no-store',
    credentials: 'same-origin',
    headers: cuerpo === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const error = new Error(datos.error ?? `Error ${respuesta.status}`);
    error.status = respuesta.status;
    error.codigo = datos.codigo ?? null;
    throw error;
  }
  return datos;
}

export const estadoSesion = () => pedir('/sesion');
export const entrar = (password) => pedir('/sesion', { metodo: 'POST', cuerpo: { password } });
export const salir = () => pedir('/sesion', { metodo: 'DELETE' });

export const listarCvs = () => pedir('/cvs');
export const leerCv = (id) => pedir(`/cvs/${id}`);
export const crearCv = (datos) => pedir('/cvs', { metodo: 'POST', cuerpo: datos });
export const guardarCv = (id, cambios) => pedir(`/cvs/${id}`, { metodo: 'PATCH', cuerpo: cambios });
export const borrarCv = (id) => pedir(`/cvs/${id}`, { metodo: 'DELETE' });
export const restaurarCv = (cv) => pedir('/cvs/restaurar', { metodo: 'POST', cuerpo: cv });
export const duplicarCv = (id) => pedir(`/cvs/${id}/duplicar`, { metodo: 'POST' });
export const marcarOficial = (id) => pedir(`/cvs/${id}/oficial`, { metodo: 'POST' });

// El CV base (o el oficial vigente) en HTML: sirve de punto de partida para un CV nuevo.
export async function leerHtmlBase() {
  const respuesta = await fetch('/cv/oficial', { cache: 'no-store' });
  if (!respuesta.ok) throw new Error('No pude leer el CV base');
  return respuesta.text();
}
