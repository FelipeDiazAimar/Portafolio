-- Cambia los estados de los CVs a: borrador, particular (trabajo particular), rubro, descartado y otro.
-- Correr UNA vez en el SQL Editor de Supabase si ya habías corrido 003_cvs.sql con los estados viejos.

alter table public.cvs drop constraint if exists cvs_estado_check;

-- Los CVs que tuvieran un estado viejo pasan a "otro" (no se pierde nada).
update public.cvs set estado = 'otro' where estado not in ('borrador', 'particular', 'rubro', 'descartado', 'otro');

alter table public.cvs
  add constraint cvs_estado_check check (estado in ('borrador', 'particular', 'rubro', 'descartado', 'otro'));
