-- Notas de la reseña del footer ("¿Qué tal estuvo el portafolio?").
-- Una fila por visitante (un id anónimo que guarda su navegador): si vuelve a votar, se actualiza.
-- Correr una vez en el SQL Editor de Supabase.

create table if not exists public.resenas_portafolio (
  visitante   text primary key check (char_length(visitante) between 8 and 64),
  nota        smallint not null check (nota between 0 and 100),
  creada      timestamptz not null default now(),
  actualizada timestamptz not null default now()
);

-- Sin políticas: con RLS activo nadie la lee ni la escribe con la clave pública (anon).
-- Sólo la API, que usa la service_role, la toca.
alter table public.resenas_portafolio enable row level security;
