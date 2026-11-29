-- ABM de CVs (ruta /fda del portafolio). Correr UNA vez en el SQL Editor de Supabase.
-- Cada fila es un CV armado para un trabajo: el HTML del CV + el contexto del puesto al que se aplica.

create table if not exists public.cvs (
  id          uuid primary key default gen_random_uuid(),
  titulo      text not null check (char_length(titulo) between 1 and 160),
  puesto      text not null default '',          -- puesto al que se aplica
  empresa     text not null default '',          -- empresa / cliente
  fecha       date not null default current_date, -- cuándo se armó / se mandó
  estado      text not null default 'borrador'
              check (estado in ('borrador', 'enviado', 'entrevista', 'oferta', 'descartado')),
  url_oferta  text not null default '',          -- link a la publicación
  contexto    text not null default '',          -- descripción del trabajo / lo que se le pasó a la IA
  notas       text not null default '',          -- notas libres (qué se cambió y por qué)
  html        text not null,                     -- el CV completo, en HTML (se descarga como PDF)
  oficial     boolean not null default false,    -- el que usa el portafolio ("Descargar CV")
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

-- Como mucho UN CV oficial.
create unique index if not exists cvs_un_oficial on public.cvs (oficial) where oficial;
create index if not exists cvs_fecha_idx on public.cvs (fecha desc, creado desc);

-- Marca un CV como oficial en una sola transacción (saca la marca a los demás).
create or replace function public.cv_marcar_oficial(p_id uuid) returns void
language plpgsql as $$
begin
  if not exists (select 1 from public.cvs where id = p_id) then
    raise exception 'CV no encontrado' using errcode = 'P0002';
  end if;
  update public.cvs set oficial = false where oficial and id <> p_id;
  update public.cvs set oficial = true, actualizado = now() where id = p_id;
end;
$$;

-- Sin políticas: con RLS activo la clave pública (anon) no ve nada. Sólo la API (service_role) la toca.
alter table public.cvs enable row level security;
