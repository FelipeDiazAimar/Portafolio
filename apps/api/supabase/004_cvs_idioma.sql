-- CVs con idioma: puede haber UN oficial por idioma (español e inglés). Correr UNA vez en el SQL Editor de Supabase,
-- después de 003_cvs.sql. Los CVs que ya existen quedan como 'es'; el CV en inglés se marca con idioma = 'en'.

alter table public.cvs add column if not exists idioma text not null default 'es' check (idioma in ('es', 'en'));
update public.cvs set idioma = 'en' where html ~* '<html[^>]*lang="en' and idioma = 'es';

-- un oficial por idioma (antes era uno solo en total)
drop index if exists public.cvs_un_oficial;
create unique index if not exists cvs_un_oficial_por_idioma on public.cvs (idioma) where oficial;

-- Marca un CV como oficial de su idioma; el oficial del otro idioma no se toca.
create or replace function public.cv_marcar_oficial(p_id uuid) returns void
language plpgsql as $$
declare v_idioma text;
begin
  select idioma into v_idioma from public.cvs where id = p_id;
  if v_idioma is null then
    raise exception 'CV no encontrado' using errcode = 'P0002';
  end if;
  update public.cvs set oficial = false where oficial and idioma = v_idioma and id <> p_id;
  update public.cvs set oficial = true, actualizado = now() where id = p_id;
end;
$$;
