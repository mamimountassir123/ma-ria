-- Annule 20261120000003_auth_providers.sql : restaure handle_new_user() de 20261117000001_core.sql.
-- Usage : psql "$DATABASE_URL" -f supabase/rollbacks/20261120000003_auth_providers.down.sql
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  base text := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'username', split_part(coalesce(new.email, 'user'), '@', 1)), '[^a-z0-9_.]', '', 'g'));
  candidate text;
begin
  if char_length(base) < 3 then base := 'pecheur'; end if;
  base := left(base, 24);
  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    candidate := base || floor(random() * 100000)::int;
  end loop;
  insert into public.profiles (id, username, display_name, language)
  values (new.id, candidate, coalesce(new.raw_user_meta_data->>'display_name', candidate),
          coalesce(nullif(new.raw_user_meta_data->>'language', ''), 'fr'));
  return new;
end $$;
