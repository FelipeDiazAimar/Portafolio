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

// Datos personales (/datos): un campo por cada cosa que piden los formularios.
export const listarDatos = (filtros = {}) => {
  const consulta = new URLSearchParams(Object.entries(filtros).filter(([, v]) => v !== undefined && v !== '' && v !== false)).toString();
  return pedir(`/datos${consulta ? `?${consulta}` : ''}`);
};
export const resumenDatos = () => pedir('/datos/resumen');
export const crearDato = (datos) => pedir('/datos', { metodo: 'POST', cuerpo: datos });
export const guardarDato = (id, cambios) => pedir(`/datos/${id}`, { metodo: 'PATCH', cuerpo: cambios });
export const borrarDato = (id) => pedir(`/datos/${id}`, { metodo: 'DELETE' });
export const sembrarDatos = () => pedir('/datos/sembrar', { metodo: 'POST' });

// Postulaciones (/postulaciones)
export const listarPostulaciones = (filtros = {}) => {
  const consulta = new URLSearchParams(Object.entries(filtros).filter(([, v]) => v !== undefined && v !== '')).toString();
  return pedir(`/postulaciones${consulta ? `?${consulta}` : ''}`);
};
export const crearPostulacion = (datos) => pedir('/postulaciones?forzar=1', { metodo: 'POST', cuerpo: datos });
export const guardarPostulacion = (id, cambios) => pedir(`/postulaciones/${id}`, { metodo: 'PATCH', cuerpo: cambios });
export const borrarPostulacion = (id) => pedir(`/postulaciones/${id}`, { metodo: 'DELETE' });
