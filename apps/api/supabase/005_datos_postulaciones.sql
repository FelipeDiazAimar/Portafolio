-- Datos personales y postulaciones (rutas /datos y /postulaciones del ABM /fda).
-- Correr UNA vez en el SQL Editor de Supabase (o con el conector de Supabase).
--
-- datos_personales: UN campo por cada cosa que piden los formularios (fecha de nacimiento, CUIL, años en una
-- tecnología, pretensión salarial…). Los agentes los consultan con `node apps/web/scripts/datos.mjs`; si falta
-- alguno lo crean como "pendiente" y Felipe lo completa en /datos.
-- postulaciones: una fila por cada postulación enviada (fecha y hora, cargo, empresa, descripción, requisitos…).

create table if not exists public.datos_personales (
  id           uuid primary key default gen_random_uuid(),
  clave        text not null unique
               check (clave ~ '^[a-z0-9_]{2,80}$'),             -- identificador estable, ej. fecha_nacimiento
  etiqueta     text not null check (char_length(etiqueta) between 1 and 160), -- nombre legible, ej. "Fecha de nacimiento"
  categoria    text not null default 'otro'
               check (categoria in ('contacto', 'identidad', 'domicilio', 'enlaces', 'laboral', 'experiencia',
                                    'estudios', 'idiomas', 'disponibilidad', 'salario', 'legal', 'diversidad',
                                    'documentos', 'textos', 'otro')),
  tipo         text not null default 'texto'
               check (tipo in ('texto', 'texto_largo', 'fecha', 'numero', 'si_no', 'email', 'telefono', 'url', 'lista')),
  valor        text not null default '',                          -- vacío = pendiente (falta completarlo)
  sensible     boolean not null default false,                    -- dato personal delicado (DNI, nacimiento, domicilio…)
  politica     text not null default 'usar'
               check (politica in ('usar', 'preguntar')),         -- 'preguntar' = el agente NO lo usa sin consultar a Felipe
  alias        text[] not null default '{}',                      -- otros nombres con los que aparece en formularios
  notas        text not null default '',                          -- regla de uso / de dónde sale / formato esperado
  origen       text not null default 'felipe'
               check (origen in ('inicial', 'felipe', 'agente')), -- quién lo creó
  pedido_por   text not null default '',                          -- pregunta textual del formulario que lo originó
  pedido_en    timestamptz,                                       -- cuándo lo pidió un agente por última vez
  creado       timestamptz not null default now(),
  actualizado  timestamptz not null default now()
);

create index if not exists datos_personales_categoria_idx on public.datos_personales (categoria, etiqueta);
create index if not exists datos_personales_pendientes_idx on public.datos_personales ((valor = '')) where valor = '';

create table if not exists public.postulaciones (
  id           uuid primary key default gen_random_uuid(),
  enviada_en   timestamptz not null default now(),                -- fecha y hora de la postulación
  cargo        text not null check (char_length(cargo) between 1 and 200),
  empresa      text not null default '' check (char_length(empresa) <= 200),
  descripcion  text not null default '',                          -- descripción de la oferta (resumen o texto)
  requisitos   text not null default '',                          -- requisitos pedidos por la oferta
  url_oferta   text not null default '',                          -- link a la oferta (LinkedIn, sitio de la empresa…)
  plataforma   text not null default '',                          -- LinkedIn Easy Apply, Lever, Ashby, Greenhouse…
  via          text not null default 'otra'
               check (via in ('easy_apply', 'externa', 'otra')),
  modalidad    text not null default ''
               check (modalidad in ('', 'remoto', 'hibrido', 'presencial')),
  ubicacion    text not null default '',
  cv_id        uuid references public.cvs (id) on delete set null,  -- CV que se mandó (si está en el ABM)
  cv_idioma    text not null default '' check (cv_idioma in ('', 'es', 'en')),
  estado       text not null default 'enviada'
               check (estado in ('enviada', 'en_revision', 'entrevista', 'oferta', 'rechazada', 'sin_respuesta', 'retirada')),
  agente       text not null default '',                          -- quién la mandó (claude, opencode 13, felipe…)
  confirmacion text not null default '',                          -- texto de confirmación visto al enviar
  notas        text not null default '',                          -- respuestas dudosas, cosas a revisar, seguimiento
  creado       timestamptz not null default now(),
  actualizado  timestamptz not null default now()
);

create index if not exists postulaciones_fecha_idx on public.postulaciones (enviada_en desc);
create index if not exists postulaciones_empresa_idx on public.postulaciones (lower(empresa), lower(cargo));

-- Sin políticas: con RLS activo la clave pública (anon) no ve nada. Sólo la API (service_role) las toca.
alter table public.datos_personales enable row level security;
alter table public.postulaciones enable row level security;
