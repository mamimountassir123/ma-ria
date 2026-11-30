-- =====================================================================
-- BHAR — « Mesayed » : spots de pêche partagés par la communauté, classés par ville.
-- Réversible : supabase/rollbacks/20261120000001_mesayed.down.sql
--
-- Règles appliquées (voir CLAUDE.md) :
--  * Coordonnées exactes dans une table séparée lisible par l'auteur seul ; les coordonnées
--    publiques sont CALCULÉES par trigger (exactes seulement si l'auteur l'a choisi, sinon grille ~5,5 km).
--  * Un spot n'est visible du public qu'après modération (status = 'published').
--  * Saisons et appâts « de référence » (species_baits) : lisibles seulement si vérifiés avec source.
--    Ce que l'auteur d'un spot déclare (espèces, saisons, appâts) est une observation communautaire.
--  * Aucune dépendance PostGIS (testable sur PostgreSQL nu) : recherche par cadre lat/lon indexé.
-- =====================================================================

create type spot_place_type as enum ('beach','rocks','jetty','port','cliff','estuary','other');
create type spot_technique as enum ('rod','surfcasting','spinning','ghtis','other');
create type spot_status as enum ('pending','published','rejected');
create type fishing_season as enum ('winter','spring','summer','autumn');

-- ---------- Villes (référence ; seed généré depuis @bhar/core PLACES) ----------
create table public.cities (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name_fr text not null check (char_length(name_fr) between 1 and 80),
  name_ar text not null check (char_length(name_ar) between 1 and 80),
  region_id text not null references public.regions(id),
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180)
);

-- Distance orthodromique en km (pas besoin de PostGIS)
create or replace function public.km_between(lat1 double precision, lon1 double precision, lat2 double precision, lon2 double precision)
returns double precision language sql immutable as $$
  select 2 * 6371 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lon2 - lon1) / 2), 2)))
$$;

-- ---------- Spots ----------
create table public.fishing_spots (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  city_id text not null references public.cities(id),
  name text not null check (char_length(btrim(name)) between 3 and 80),
  place_type spot_place_type not null,
  techniques spot_technique[] not null check (cardinality(techniques) between 1 and 5),
  description text not null default '' check (char_length(description) <= 2000),
  access_info text check (char_length(access_info) <= 1000),
  dangers text check (char_length(dangers) <= 1000),
  best_time text check (char_length(best_time) <= 500),
  location_visibility location_visibility not null default 'approximate' check (location_visibility in ('exact','approximate')),
  public_lat double precision,
  public_lon double precision,
  status spot_status not null default 'pending',
  rejection_reason text check (char_length(rejection_reason) <= 500),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  is_removed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index fishing_spots_city_idx on public.fishing_spots (city_id, created_at desc, id desc) where status = 'published' and not is_removed;
create index fishing_spots_bbox_idx on public.fishing_spots (public_lat, public_lon) where status = 'published' and not is_removed;
create index fishing_spots_author_idx on public.fishing_spots (author_id, created_at desc);
create index fishing_spots_pending_idx on public.fishing_spots (created_at) where status = 'pending';
create trigger fishing_spots_updated before update on public.fishing_spots for each row execute function public.set_updated_at();

-- Coordonnées exactes : lisibles par l'auteur uniquement. Validation : Maroc (côte atlantique
-- saharienne comprise) et à moins de 60 km du point de référence de la ville choisie.
create table public.fishing_spot_locations (
  spot_id uuid primary key references public.fishing_spots(id) on delete cascade,
  lat double precision not null check (lat between 20.5 and 36.2),
  lon double precision not null check (lon between -17.5 and -0.9)
);

create table public.fishing_spot_media (
  id uuid primary key default gen_random_uuid(),
  spot_id uuid not null references public.fishing_spots(id) on delete cascade,
  path text not null unique check (path ~* '^[0-9a-f-]{36}/spots/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'),
  position int not null default 0 check (position between 0 and 5),
  created_at timestamptz not null default now()
);
create index fishing_spot_media_spot_idx on public.fishing_spot_media (spot_id, position);

-- Espèces pêchées sur le spot, saisons et appâts — DÉCLARÉS PAR L'AUTEUR (observation communautaire)
create table public.fishing_spot_species (
  spot_id uuid not null references public.fishing_spots(id) on delete cascade,
  species_id text not null references public.species(id),
  seasons fishing_season[] not null check (cardinality(seasons) between 1 and 4),
  baits text check (char_length(baits) <= 200),
  bait_note text check (char_length(bait_note) <= 500),
  primary key (spot_id, species_id)
);
create index fishing_spot_species_idx on public.fishing_spot_species (species_id);

-- Appâts de référence par espèce : saisis par un éditeur, affichés UNIQUEMENT si vérifiés avec source
create table public.species_baits (
  id uuid primary key default gen_random_uuid(),
  species_id text not null references public.species(id) on delete cascade,
  bait_fr text not null check (char_length(bait_fr) between 1 and 120),
  bait_ar text not null check (char_length(bait_ar) between 1 and 120),
  explanation_fr text check (char_length(explanation_fr) <= 1000),
  explanation_ar text check (char_length(explanation_ar) <= 1000),
  seasons fishing_season[] not null default '{}',
  verification verification not null default 'to_verify',
  sources jsonb not null default '[]',
  verified_at date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  -- Règle CLAUDE.md : « vérifié » exige une source ET une date de vérification
  check (verification <> 'verified' or (jsonb_array_length(sources) > 0 and verified_at is not null))
);

-- ---------- Helpers ----------
create or replace function public.can_view_fishing_spot(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select s.author_id = auth.uid() or public.is_staff()
                       or (s.status = 'published' and not s.is_removed and public.can_view_author(s.author_id))
                     from public.fishing_spots s where s.id = sid), false)
$$;
create or replace function public.is_fishing_spot_author(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.fishing_spots where id = sid and author_id = auth.uid())
$$;

-- Photos / espèces modifiées par l'auteur : le spot (re)passe en modération et son updated_at change,
-- ce qui invalide une approbation préparée sur l'ancienne version (contexte système pour passer la garde).
create or replace function public.fishing_spot_back_to_review(sid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.is_staff() or auth.uid() is null then return; end if;
  perform set_config('bhar.system', 'on', true);
  update public.fishing_spots set status = 'pending', reviewed_by = null, reviewed_at = null where id = sid;
  perform set_config('bhar.system', 'off', true);
end $$;
revoke execute on function public.fishing_spot_back_to_review(uuid) from public, anon, authenticated;

-- ---------- Garde : droits, validation, coordonnées publiques dérivées ----------
create or replace function public.fishing_spots_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare loc record; r record; recent int; staff boolean := public.is_staff(); sys boolean := public.in_system_context();
begin
  new.name := btrim(new.name);
  new.description := btrim(coalesce(new.description, ''));
  if tg_op = 'INSERT' then
    if public.is_suspended(new.author_id) then raise exception 'account suspended' using errcode = '42501'; end if;
    select count(*) into recent from public.fishing_spots where author_id = new.author_id and created_at > now() - interval '24 hours';
    if recent >= 10 then raise exception 'rate limit: too many spots' using errcode = '54000'; end if;
    if not staff then
      new.status := 'pending'; new.reviewed_by := null; new.reviewed_at := null;
      new.rejection_reason := null; new.is_removed := false;
      -- la date de création n'est jamais fournie par un client (limite par 24 h, ordre des listes)
      if auth.uid() is not null then new.created_at := now(); end if;
    end if;
  end if;

  -- Coordonnées publiques : toujours recalculées depuis la table privée (le client ne peut pas les écrire)
  select lat, lon into loc from public.fishing_spot_locations where spot_id = new.id;
  if found then
    if public.km_between(loc.lat, loc.lon, (select lat from public.cities where id = new.city_id), (select lon from public.cities where id = new.city_id)) > 60 then
      raise exception 'spot too far from city (% km max)', 60 using errcode = '23514';
    end if;
    select * into r from public.apply_public_location(new.location_visibility, loc.lat, loc.lon);
    new.public_lat := r.plat; new.public_lon := r.plon;
  else
    new.public_lat := null; new.public_lon := null;
  end if;

  if tg_op = 'UPDATE' then
    if not staff and not sys and auth.uid() is not null then
      -- champs de modération réservés au staff
      new.status := old.status; new.reviewed_by := old.reviewed_by; new.reviewed_at := old.reviewed_at;
      new.rejection_reason := old.rejection_reason; new.is_removed := old.is_removed; new.author_id := old.author_id;
      new.created_at := old.created_at;
      -- contenu modifié (texte, ville, type, techniques, position) → nouvelle modération
      if (new.name, new.city_id, new.place_type, new.techniques, new.description, new.access_info, new.dangers,
          new.best_time, new.location_visibility, new.public_lat, new.public_lon)
         is distinct from
         (old.name, old.city_id, old.place_type, old.techniques, old.description, old.access_info, old.dangers,
          old.best_time, old.location_visibility, old.public_lat, old.public_lon)
         and old.status <> 'pending' then
        new.status := 'pending'; new.reviewed_by := null; new.reviewed_at := null; new.rejection_reason := null;
      end if;
    elsif staff and new.status is distinct from old.status then
      new.reviewed_by := auth.uid(); new.reviewed_at := now();
    end if;
    if new.status <> 'rejected' then new.rejection_reason := null; end if;
  end if;
  return new;
end $$;
create trigger fishing_spots_bi before insert or update on public.fishing_spots for each row execute function public.fishing_spots_guard();

create or replace function public.fishing_spot_locations_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  select ci.lat, ci.lon, ci.name_fr into c from public.fishing_spots s join public.cities ci on ci.id = s.city_id where s.id = new.spot_id;
  if found and public.km_between(new.lat, new.lon, c.lat, c.lon) > 60 then
    raise exception 'spot too far from city (% km max)', 60 using errcode = '23514';
  end if;
  return new;
end $$;
create trigger fishing_spot_locations_bi before insert or update on public.fishing_spot_locations
for each row execute function public.fishing_spot_locations_guard();

create or replace function public.fishing_spot_location_sync() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- « touche » le spot : sa garde recalcule les coordonnées publiques (effacées si la position est supprimée)
  -- et le remet en modération si besoin
  update public.fishing_spots set updated_at = now()
   where id = case when tg_op = 'DELETE' then old.spot_id else new.spot_id end;
  return null;
end $$;
create trigger fishing_spot_locations_sync after insert or update or delete on public.fishing_spot_locations
for each row execute function public.fishing_spot_location_sync();

create or replace function public.fishing_spot_children_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; author uuid;
begin
  if tg_table_name = 'fishing_spot_media' then
    select author_id into author from public.fishing_spots where id = new.spot_id;
    if split_part(new.path, '/', 1) <> author::text then
      raise exception 'media path must be in the author folder' using errcode = '42501';
    end if;
    if tg_op = 'INSERT' then
      select count(*) into n from public.fishing_spot_media where spot_id = new.spot_id;
      if n >= 6 then raise exception 'too many photos (6 max)' using errcode = '54000'; end if;
    end if;
  else
    if tg_op = 'INSERT' then
      select count(*) into n from public.fishing_spot_species where spot_id = new.spot_id;
      if n >= 15 then raise exception 'too many species (15 max)' using errcode = '54000'; end if;
    end if;
    new.baits := nullif(btrim(new.baits), '');
    new.bait_note := nullif(btrim(new.bait_note), '');
  end if;
  perform public.fishing_spot_back_to_review(new.spot_id);
  return new;
end $$;
create trigger fishing_spot_media_bi before insert or update on public.fishing_spot_media
for each row execute function public.fishing_spot_children_guard();
create trigger fishing_spot_species_bi before insert or update on public.fishing_spot_species
for each row execute function public.fishing_spot_children_guard();

-- ---------- Modération (RPC auditée) ----------
alter table public.moderation_actions drop constraint if exists moderation_actions_action_check;
alter table public.moderation_actions add constraint moderation_actions_action_check
  check (action in ('remove','restore','suspend','unsuspend','dismiss_report','warn','role_grant','role_revoke','approve','reject'));

-- `seen` = updated_at de la version affichée au modérateur : si l'auteur a modifié le spot entre-temps,
-- la décision est refusée (le modérateur doit relire la nouvelle version).
create or replace function public.review_fishing_spot(spot uuid, decision text, reason text default null, seen timestamptz default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  if decision not in ('approve','reject') then raise exception 'unsupported decision' using errcode = '22023'; end if;
  if decision = 'reject' and coalesce(btrim(reason), '') = '' then raise exception 'reason required' using errcode = '22023'; end if;
  update public.fishing_spots
     set status = case when decision = 'approve' then 'published'::spot_status else 'rejected'::spot_status end,
         rejection_reason = case when decision = 'reject' then left(reason, 500) end
   where id = spot and (seen is null or updated_at = seen);
  if not found then
    if exists (select 1 from public.fishing_spots where id = spot) then
      raise exception 'spot changed since it was displayed' using errcode = '40001';
    end if;
    raise exception 'spot not found' using errcode = 'P0002';
  end if;
  insert into public.moderation_actions (actor_id, target_type, target_id, action, note)
  values (auth.uid(), 'fishing_spot', spot, decision, reason);
end $$;

-- Signalements : les spots deviennent signalables (3 signalements → masquage automatique)
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('post','comment','user','group','message','observation','fishing_spot'));

create or replace function public.reports_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  select count(*) into n from public.reports where target_type = new.target_type and target_id = new.target_id and status = 'open';
  if n >= 3 then
    perform set_config('bhar.system', 'on', true);
    if new.target_type = 'post' then update public.posts set needs_review = true, is_removed = true, removed_reason = 'auto_hidden_reports' where id = new.target_id;
    elsif new.target_type = 'comment' then update public.comments set is_removed = true where id = new.target_id;
    elsif new.target_type = 'observation' then update public.observations set is_removed = true where id = new.target_id;
    elsif new.target_type = 'fishing_spot' then update public.fishing_spots set is_removed = true where id = new.target_id;
    end if;
    perform set_config('bhar.system', 'off', true);
  end if;
  return new;
end $$;

create or replace function public.moderate(target_type text, target_id uuid, action text, note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  if action in ('remove','restore') then
    if target_type = 'post' then update public.posts set is_removed = (action = 'remove'), removed_reason = note, needs_review = false where id = target_id;
    elsif target_type = 'comment' then update public.comments set is_removed = (action = 'remove') where id = target_id;
    elsif target_type = 'observation' then update public.observations set is_removed = (action = 'remove') where id = target_id;
    elsif target_type = 'message' then update public.messages set is_removed = (action = 'remove') where id = target_id;
    elsif target_type = 'fishing_spot' then update public.fishing_spots set is_removed = (action = 'remove') where id = target_id;
    else raise exception 'unsupported target' using errcode = '22023'; end if;
  elsif action in ('suspend','unsuspend') then
    update public.profiles set is_suspended = (action = 'suspend') where id = target_id;
  elsif action <> 'dismiss_report' and action <> 'warn' then
    raise exception 'unsupported action' using errcode = '22023';
  end if;
  update public.reports set status = case when action = 'dismiss_report' then 'dismissed'::report_status else 'resolved'::report_status end,
         resolved_by = auth.uid(), resolved_at = now()
   where reports.target_id = moderate.target_id and status = 'open';
  insert into public.moderation_actions (actor_id, target_type, target_id, action, note) values (auth.uid(), target_type, target_id, action, note);
end $$;

-- Export RGPD : inclut les spots et leurs coordonnées exactes
create or replace function public.export_my_data() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'profile', (select to_jsonb(p) from public.profiles p where id = auth.uid()),
    'posts', (select coalesce(jsonb_agg(to_jsonb(p)), '[]') from public.posts p where author_id = auth.uid()),
    'post_locations', (select coalesce(jsonb_agg(to_jsonb(l)), '[]') from public.post_private_locations l join public.posts p on p.id = l.post_id where p.author_id = auth.uid()),
    'comments', (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from public.comments c where author_id = auth.uid()),
    'catches', (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from public.catches c where user_id = auth.uid()),
    'spots', (select coalesce(jsonb_agg(to_jsonb(s)), '[]') from public.spots s where owner_id = auth.uid()),
    'fishing_spots', (select coalesce(jsonb_agg(to_jsonb(s) || jsonb_build_object(
        'exact_location', (select to_jsonb(l) from public.fishing_spot_locations l where l.spot_id = s.id),
        'species', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.fishing_spot_species x where x.spot_id = s.id))), '[]')
      from public.fishing_spots s where author_id = auth.uid()),
    'observations', (select coalesce(jsonb_agg(to_jsonb(o)), '[]') from public.observations o where author_id = auth.uid()),
    'alert_rules', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.alert_rules a where user_id = auth.uid()),
    'follows', (select coalesce(jsonb_agg(to_jsonb(f)), '[]') from public.follows f where follower_id = auth.uid() or followee_id = auth.uid()),
    'messages', (select coalesce(jsonb_agg(to_jsonb(m)), '[]') from public.messages m where sender_id = auth.uid()),
    'exported_at', now())
$$;

-- ---------- Lecture : recherche paginée (keyset) + cadre visible de la carte ----------
-- security invoker : la RLS de l'appelant s'applique en plus des filtres.
create or replace function public.search_fishing_spots(
  p_city text default null,
  p_place_type spot_place_type default null,
  p_technique spot_technique default null,
  p_species text default null,
  p_season fishing_season default null,
  p_min_lat double precision default null, p_min_lon double precision default null,
  p_max_lat double precision default null, p_max_lon double precision default null,
  p_before timestamptz default null, p_before_id uuid default null,
  p_limit int default 20,
  p_mine boolean default false,
  p_status spot_status default null)
returns table (
  id uuid, author_id uuid, username text, city_id text, name text, place_type spot_place_type,
  techniques spot_technique[], description text, location_visibility location_visibility,
  public_lat double precision, public_lon double precision, status spot_status, rejection_reason text,
  created_at timestamptz, updated_at timestamptz, species_ids text[], cover_path text, photo_count int)
language plpgsql stable security invoker set search_path = public as $$
declare lim int := least(greatest(coalesce(p_limit, 20), 1), 300);
begin
  if (p_min_lat is null) <> (p_max_lat is null) or (p_min_lon is null) <> (p_max_lon is null)
     or p_min_lat > p_max_lat or p_min_lon > p_max_lon then
    raise exception 'invalid bounding box' using errcode = '22023';
  end if;
  return query
  select s.id, s.author_id, pr.username, s.city_id, s.name, s.place_type, s.techniques, s.description, s.location_visibility,
         s.public_lat, s.public_lon, s.status, s.rejection_reason, s.created_at, s.updated_at,
         coalesce((select array_agg(x.species_id order by x.species_id) from public.fishing_spot_species x where x.spot_id = s.id), '{}'),
         (select m.path from public.fishing_spot_media m where m.spot_id = s.id order by m.position limit 1),
         (select count(*)::int from public.fishing_spot_media m where m.spot_id = s.id)
    from public.fishing_spots s join public.profiles pr on pr.id = s.author_id
   where (case
            when p_mine then s.author_id = auth.uid()
            when p_status is not null and public.is_staff() then s.status = p_status
            else s.status = 'published' and not s.is_removed
          end)
     and (p_city is null or s.city_id = p_city)
     and (p_place_type is null or s.place_type = p_place_type)
     and (p_technique is null or p_technique = any (s.techniques))
     and (p_species is null and p_season is null or exists (
            select 1 from public.fishing_spot_species x where x.spot_id = s.id
               and (p_species is null or x.species_id = p_species)
               and (p_season is null or p_season = any (x.seasons))))
     and (p_min_lat is null or (s.public_lat between p_min_lat and p_max_lat and s.public_lon between p_min_lon and p_max_lon))
     and (p_before is null or (s.created_at, s.id) < (p_before, coalesce(p_before_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid)))
   order by s.created_at desc, s.id desc
   limit lim;
end $$;

-- Nombre de spots publiés par ville (liste des villes)
create or replace function public.fishing_spot_city_counts() returns table (city_id text, spot_count int)
language sql stable security invoker set search_path = public as $$
  select s.city_id, count(*)::int from public.fishing_spots s
   where s.status = 'published' and not s.is_removed group by s.city_id
$$;

-- Espèces signalées par la communauté pour une saison (et éventuellement une ville)
create or replace function public.season_species_reports(p_season fishing_season, p_city text default null)
returns table (species_id text, spot_count int)
language sql stable security invoker set search_path = public as $$
  select x.species_id, count(distinct s.id)::int
    from public.fishing_spot_species x join public.fishing_spots s on s.id = x.spot_id
   where s.status = 'published' and not s.is_removed and p_season = any (x.seasons)
     and (p_city is null or s.city_id = p_city)
   group by x.species_id order by 2 desc, 1
$$;

-- ---------- RLS ----------
alter table public.cities enable row level security;
alter table public.fishing_spots enable row level security;
alter table public.fishing_spot_locations enable row level security;
alter table public.fishing_spot_media enable row level security;
alter table public.fishing_spot_species enable row level security;
alter table public.species_baits enable row level security;

create policy "read cities" on public.cities for select using (true);
create policy "edit cities" on public.cities for all using (public.is_editor()) with check (public.is_editor());

create policy "read spots" on public.fishing_spots for select using (
  author_id = auth.uid() or public.is_staff()
  or (status = 'published' and not is_removed and public.can_view_author(author_id)));
create policy "create spot" on public.fishing_spots for insert with check (author_id = auth.uid());
create policy "edit spot" on public.fishing_spots for update using (author_id = auth.uid() or public.is_staff());
create policy "delete spot" on public.fishing_spots for delete using (author_id = auth.uid() or public.is_staff());

create policy "own spot location" on public.fishing_spot_locations for all
  using (public.is_fishing_spot_author(spot_id)) with check (public.is_fishing_spot_author(spot_id));

create policy "read spot media" on public.fishing_spot_media for select using (public.can_view_fishing_spot(spot_id));
create policy "own spot media" on public.fishing_spot_media for all
  using (public.is_fishing_spot_author(spot_id) or public.is_staff()) with check (public.is_fishing_spot_author(spot_id));

create policy "read spot species" on public.fishing_spot_species for select using (public.can_view_fishing_spot(spot_id));
create policy "own spot species" on public.fishing_spot_species for all
  using (public.is_fishing_spot_author(spot_id) or public.is_staff()) with check (public.is_fishing_spot_author(spot_id));

create policy "read verified baits" on public.species_baits for select using (verification = 'verified' or public.is_editor());
create policy "edit baits" on public.species_baits for all using (public.is_editor()) with check (public.is_editor());

grant select on public.cities, public.fishing_spot_media, public.fishing_spot_species, public.species_baits to anon;
grant select, insert, update, delete on public.cities, public.fishing_spot_locations,
  public.fishing_spot_media, public.fishing_spot_species, public.species_baits to authenticated;
-- fishing_spots : lecture par colonnes (l'identité du modérateur, reviewed_by, n'est jamais exposée aux clients).
-- Le revoke annule aussi les privilèges par défaut que Supabase accorde sur les nouvelles tables.
revoke select on public.fishing_spots from anon, authenticated;
grant select (id, author_id, city_id, name, place_type, techniques, description, access_info, dangers, best_time,
  location_visibility, public_lat, public_lon, status, rejection_reason, is_removed, created_at, updated_at)
  on public.fishing_spots to anon, authenticated;
grant insert, update, delete on public.fishing_spots to authenticated;
grant execute on function public.search_fishing_spots(text, spot_place_type, spot_technique, text, fishing_season, double precision, double precision, double precision, double precision, timestamptz, uuid, int, boolean, spot_status) to anon, authenticated;
grant execute on function public.fishing_spot_city_counts() to anon, authenticated;
grant execute on function public.season_species_reports(fishing_season, text) to anon, authenticated;
grant execute on function public.review_fishing_spot(uuid, text, text, timestamptz) to authenticated;
grant execute on function public.can_view_fishing_spot(uuid), public.is_fishing_spot_author(uuid), public.km_between(double precision, double precision, double precision, double precision) to anon, authenticated;
