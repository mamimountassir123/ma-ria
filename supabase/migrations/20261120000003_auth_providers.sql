-- Sign-in with Google, Apple and phone (SMS OTP).
-- Accounts created by these providers carry no `username` and phone accounts no e-mail:
-- derive a safe username, use the provider's full name as display name, never expose the phone number.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  base text := lower(regexp_replace(coalesce(
    nullif(meta->>'username', ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'pecheur'), '[^a-z0-9_.]', '', 'g'));
  display text := left(coalesce(
    nullif(meta->>'display_name', ''),
    nullif(meta->>'full_name', ''),   -- Google
    nullif(meta->>'name', '')), 60);
  candidate text;
begin
  if char_length(base) < 3 then base := 'pecheur'; end if;
  base := left(base, 24);
  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    candidate := base || floor(random() * 100000)::int;
  end loop;
  insert into public.profiles (id, username, display_name, language)
  values (new.id, candidate, coalesce(display, candidate),
          coalesce(nullif(meta->>'language', ''), 'fr'));
  return new;
end $$;
