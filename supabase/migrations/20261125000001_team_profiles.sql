-- BHAR — Comptes de l'équipe Lmaria (contenu de lancement clairement identifié).
-- Un profil « équipe » affiche un badge dans l'app ; ses photos sont signalées comme images d'illustration.
-- Seuls le staff et les routines serveur peuvent définir ce statut.

alter table public.profiles add column if not exists is_team boolean not null default false;

create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff() and not public.in_system_context() then
    new.is_suspended := old.is_suspended;
    new.is_team := old.is_team;
    new.id := old.id;
  end if;
  return new;
end $$;

-- Publication dans un groupe : l'adhésion est vérifiée pour les utilisateurs connectés.
-- Les appels serveur (clé service, auth.uid() nul) peuvent publier le contenu de l'équipe.
create or replace function public.posts_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare loc record; r record; recent int; sp record;
begin
  if tg_op = 'INSERT' then
    if public.is_suspended(new.author_id) then raise exception 'account suspended' using errcode = '42501'; end if;
    select count(*) into recent from public.posts where author_id = new.author_id and created_at > now() - interval '1 hour';
    if recent >= 20 then raise exception 'rate limit: too many posts' using errcode = '54000'; end if;
    if new.group_id is not null and auth.uid() is not null and not public.is_group_member(new.group_id) then
      raise exception 'not a group member' using errcode = '42501';
    end if;
    if new.publish_at < now() then new.publish_at := now(); end if;
  end if;
  -- Catches of species VERIFIED as protected, or below a VERIFIED legal size, are refused.
  if new.type = 'catch' and new.species_id is not null then
    select protection_status, legal_min_size into sp from public.species where id = new.species_id;
    if sp.protection_status->>'verification' = 'verified'
       and coalesce(sp.protection_status->>'value','') ~* '(prot[eé]g|interdit|protected|prohibited)' then
      raise exception 'protected species' using errcode = '23514';
    end if;
    if sp.legal_min_size->>'verification' = 'verified' and sp.legal_min_size->'value'->>'unit' = 'cm'
       and new.catch_size_cm is not null and new.catch_size_cm < (sp.legal_min_size->'value'->>'value')::numeric then
      raise exception 'below legal minimum size' using errcode = '23514';
    end if;
  end if;
  -- Recompute public coordinates (ignore anything the client sent)
  select lat, lon into loc from public.post_private_locations where post_id = new.id;
  if found then
    select * into r from public.apply_public_location(new.location_visibility, loc.lat, loc.lon);
    new.public_lat := r.plat; new.public_lon := r.plon;
  else
    new.public_lat := null; new.public_lon := null;
  end if;
  -- Only staff may change moderation fields
  if tg_op = 'UPDATE' and not public.is_staff() and auth.uid() is not null and not public.in_system_context() then
    new.is_removed := old.is_removed; new.removed_reason := old.removed_reason;
    new.spam_score := old.spam_score; new.needs_review := old.needs_review;
    new.author_id := old.author_id;
  end if;
  return new;
end $$;
