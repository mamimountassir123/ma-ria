-- =====================================================================
-- BHAR — core schema (shared by Android, iOS and Web clients)
-- Postgres 15+ / Supabase. Row Level Security on EVERY table.
-- Geospatial (PostGIS) extras live in 20261117000002_postgis.sql.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Enums ----------------------------------------------------
create type technique as enum ('rock_fishing','shore','surfcasting','boat','spearfishing','general');
create type post_type as enum ('text','catch','trip','tip','question','observation');
create type location_visibility as enum ('exact','approximate','region','none');
create type app_role as enum ('admin','moderator','editor');
create type group_role as enum ('owner','moderator','member');
create type verification as enum ('verified','reported','to_verify','outdated');
create type report_status as enum ('open','resolved','dismissed');
create type alert_kind as enum ('preference','safety');

-- ---------- Helpers ---------------------------------------------------
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- Internal flag set by trusted server-side routines (moderation, triggers) to bypass client guards
create or replace function public.in_system_context() returns boolean language sql stable as $$
  select coalesce(current_setting('bhar.system', true), '') = 'on'
$$;

-- ~5.5 km grid snapping for "approximate" locations (same algorithm as @bhar/core privacy.ts)
create or replace function public.snap_coord(v double precision, step double precision default 0.05)
returns double precision language sql immutable as $$
  select round(((floor(v / step) * step) + step / 2)::numeric, 4)::double precision
$$;

-- ---------- Reference data -------------------------------------------
create table public.regions (
  id text primary key,
  name_fr text not null,
  name_ar text not null,
  country text not null default 'MA'
);

create table public.data_sources (
  id text primary key,
  name text not null,
  url text not null,
  kind text not null check (kind in ('model','official','scientific','reference_db','community','secondary','local_usage')),
  terms text,
  free_tier text,
  limitations text,
  status text not null default 'active' check (status in ('active','planned','unavailable')),
  last_checked date
);

create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- ---------- Users & roles ---------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_.]{3,30}$'),
  display_name text check (char_length(display_name) <= 60),
  avatar_url text,
  bio text check (char_length(bio) <= 500),
  city text check (char_length(city) <= 80),
  region_id text references public.regions(id),
  techniques technique[] not null default '{}',
  favorite_species text[] not null default '{}',
  experience_level text check (experience_level in ('beginner','intermediate','advanced','expert')),
  is_private boolean not null default false,
  show_catch_stats boolean not null default false,
  allow_dm text not null default 'followers' check (allow_dm in ('everyone','followers','nobody')),
  language text not null default 'fr' check (language in ('fr','ar')),
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

-- Users cannot lift their own suspension or change their id
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff() and not public.in_system_context() then
    new.is_suspended := old.is_suspended;
    new.id := old.id;
  end if;
  return new;
end $$;

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

create or replace function public.has_role(r app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = r)
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('admin','moderator'))
$$;

create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('admin','editor'))
$$;

create or replace function public.is_suspended(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_suspended from public.profiles where id = uid), false)
$$;

create trigger profiles_guard_bu before update on public.profiles for each row execute function public.profiles_guard();

-- Auto-create a profile when a user signs up (username from metadata or derived)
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
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- Social graph ----------------------------------------------
create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create or replace function public.is_blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a))
$$;

create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'accepted' check (status in ('accepted','pending')),
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

-- Following a private account creates a pending request; blocked users cannot follow.
create or replace function public.follows_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_blocked_between(new.follower_id, new.followee_id) then
    raise exception 'blocked' using errcode = '42501';
  end if;
  new.status := case when (select is_private from public.profiles where id = new.followee_id) then 'pending' else 'accepted' end;
  return new;
end $$;
create trigger follows_bi before insert on public.follows for each row execute function public.follows_before_insert();

-- Blocking removes follow relations both ways
create or replace function public.blocks_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.follows where (follower_id = new.blocker_id and followee_id = new.blocked_id)
                               or (follower_id = new.blocked_id and followee_id = new.blocker_id);
  return new;
end $$;
create trigger blocks_ai after insert on public.blocks for each row execute function public.blocks_after_insert();

-- Can `viewer` see content authored by `author`? (privacy + blocks)
create or replace function public.can_view_author(author uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select
    author = auth.uid()
    or public.is_staff()
    or (
      not public.is_blocked_between(author, auth.uid())
      and not coalesce((select is_suspended from public.profiles where id = author), false)
      and (
        not coalesce((select is_private from public.profiles where id = author), false)
        or exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.followee_id = author and f.status = 'accepted')
      )
    )
$$;

-- ---------- Species, calendar, regulations -----------------------------
create table public.species (
  id text primary key,
  fr_name text not null,
  ar_name text not null,
  scientific_name text not null,
  alt_scientific_names text[] not null default '{}',
  techniques technique[] not null default '{}',
  -- Verified-field objects: {"value":..., "verification":"verified|to_verify", "sources":[...], "verifiedAt":...}
  description jsonb, habitat jsonb, feeding jsonb, distribution jsonb, depth_range jsonb, temp_range jsonb,
  spawning jsonb, legal_min_size jsonb, protection_status jsonb, closures jsonb,
  photo_url text,
  fishbase_url text,
  priority boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create trigger species_updated before update on public.species for each row execute function public.set_updated_at();

create table public.species_local_names (
  id uuid primary key default gen_random_uuid(),
  species_id text not null references public.species(id) on delete cascade,
  name text not null,
  arabic text,
  region text,
  verification verification not null default 'reported',
  sources jsonb not null default '[]',
  note text,
  check (jsonb_array_length(sources) > 0)
);

create table public.species_calendar (
  id uuid primary key default gen_random_uuid(),
  species_id text not null references public.species(id) on delete cascade,
  region_id text not null references public.regions(id),
  kind text not null check (kind in ('presence','migration','spawning','feeding','restriction')),
  months int[] not null check (months <@ array[1,2,3,4,5,6,7,8,9,10,11,12]),
  verification verification not null default 'to_verify',
  sources jsonb not null default '[]',
  note text,
  created_by uuid,
  created_at timestamptz not null default now(),
  -- Rule: nothing can be marked verified without a source
  check (verification <> 'verified' or jsonb_array_length(sources) > 0)
);

create table public.regulations (
  id text primary key,
  title text not null,
  kind text not null check (kind in ('min_size','protected_species','closure','zone','technique','license','reference')),
  species_id text references public.species(id),
  scope text not null,
  value text,
  verification verification not null default 'to_verify',
  official_source jsonb,
  verified_at date,
  valid_from date,
  valid_to date,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  -- Rule: a verified regulation MUST have an official source and a verification date
  check (verification <> 'verified' or (official_source is not null and verified_at is not null))
);
create trigger regulations_updated before update on public.regulations for each row execute function public.set_updated_at();

-- ---------- Groups -----------------------------------------------------
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]{3,60}$'),
  name text not null check (char_length(name) between 3 and 80),
  description text check (char_length(description) <= 1000),
  kind text not null check (kind in ('city','region','technique','species','type')),
  region_id text references public.regions(id),
  technique technique,
  species_id text references public.species(id),
  is_private boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role group_role not null default 'member',
  status text not null default 'active' check (status in ('active','pending','banned')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create or replace function public.is_group_member(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = g and user_id = auth.uid() and status = 'active')
$$;
create or replace function public.is_group_mod(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_staff() or exists (select 1 from public.group_members where group_id = g and user_id = auth.uid() and status = 'active' and role in ('owner','moderator'))
$$;
create or replace function public.can_view_group(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select not is_private from public.groups where id = g), false) or public.is_group_member(g) or public.is_staff()
$$;

create or replace function public.groups_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.created_by is null then return new; end if;
  perform set_config('bhar.system', 'on', true);
  insert into public.group_members (group_id, user_id, role) values (new.id, new.created_by, 'owner')
  on conflict do nothing;
  perform set_config('bhar.system', 'off', true);
  return new;
end $$;
create trigger groups_ai after insert on public.groups for each row execute function public.groups_after_insert();

-- Joining: public group → active member; private group → pending. Role always 'member' on self-join.
create or replace function public.group_members_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.user_id = auth.uid() and not public.is_group_mod(new.group_id) and not public.in_system_context() then
    new.role := 'member';
    new.status := case when (select is_private from public.groups where id = new.group_id) then 'pending' else 'active' end;
  end if;
  return new;
end $$;
create trigger group_members_bi before insert on public.group_members for each row execute function public.group_members_before_insert();

-- ---------- Posts --------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  type post_type not null default 'text',
  body text check (char_length(body) <= 5000),
  species_id text references public.species(id),
  technique technique,
  region_id text references public.regions(id),
  group_id uuid references public.groups(id) on delete cascade,
  shared_post_id uuid references public.posts(id) on delete set null,
  location_visibility location_visibility not null default 'none',
  public_lat double precision,
  public_lon double precision,
  publish_at timestamptz not null default now(),
  -- catch fields
  caught_at timestamptz,
  catch_size_cm numeric(6,1) check (catch_size_cm is null or catch_size_cm > 0),
  catch_weight_kg numeric(7,3) check (catch_weight_kg is null or catch_weight_kg > 0),
  bait text check (char_length(bait) <= 120),
  conditions_observed jsonb, -- what the author saw (personal observation)
  conditions_model jsonb,    -- reconstituted by model (Open-Meteo), only with consent; includes provenance
  spam_score real not null default 0,
  needs_review boolean not null default false,
  is_removed boolean not null default false,
  removed_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_feed_idx on public.posts (publish_at desc) where not is_removed;
create index posts_author_idx on public.posts (author_id, created_at desc);
create index posts_region_idx on public.posts (region_id, publish_at desc);
create index posts_group_idx on public.posts (group_id, publish_at desc);
create trigger posts_updated before update on public.posts for each row execute function public.set_updated_at();

-- Exact coordinates: separate table, readable ONLY by the author.
create table public.post_private_locations (
  post_id uuid primary key references public.posts(id) on delete cascade,
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180)
);

create or replace function public.apply_public_location(vis location_visibility, lat double precision, lon double precision,
  out plat double precision, out plon double precision) language sql immutable as $$
  select case vis when 'exact' then lat when 'approximate' then public.snap_coord(lat) else null end,
         case vis when 'exact' then lon when 'approximate' then public.snap_coord(lon) else null end
$$;

create or replace function public.post_location_sync() returns trigger
language plpgsql security definer set search_path = public as $$
declare v location_visibility; r record;
begin
  select location_visibility into v from public.posts where id = new.post_id;
  select * into r from public.apply_public_location(v, new.lat, new.lon);
  update public.posts set public_lat = r.plat, public_lon = r.plon where id = new.post_id;
  return new;
end $$;
create trigger post_private_locations_sync after insert or update on public.post_private_locations
for each row execute function public.post_location_sync();

-- Clients can never write public coordinates directly; they are derived from the private table.
create or replace function public.posts_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare loc record; r record; recent int; sp record;
begin
  if tg_op = 'INSERT' then
    if public.is_suspended(new.author_id) then raise exception 'account suspended' using errcode = '42501'; end if;
    select count(*) into recent from public.posts where author_id = new.author_id and created_at > now() - interval '1 hour';
    if recent >= 20 then raise exception 'rate limit: too many posts' using errcode = '54000'; end if;
    if new.group_id is not null and not public.is_group_member(new.group_id) then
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
create trigger posts_bi before insert or update on public.posts for each row execute function public.posts_guard();

create or replace function public.can_view_post(p public.posts) returns boolean
language sql stable security definer set search_path = public as $$
  select (p.author_id = auth.uid() or public.is_staff())
      or (not p.is_removed and p.publish_at <= now()
          and public.can_view_author(p.author_id)
          and (p.group_id is null or public.can_view_group(p.group_id)))
$$;
create or replace function public.can_view_post_id(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select public.can_view_post(p) from public.posts p where p.id = pid), false)
$$;

create table public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  path text not null,       -- storage path in bucket 'media': <user_id>/<uuid>.<ext>
  kind text not null check (kind in ('image','video')),
  width int, height int,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  is_removed boolean not null default false,
  created_at timestamptz not null default now()
);
create index comments_post_idx on public.comments (post_id, created_at);

create or replace function public.comments_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare recent int; post_author uuid;
begin
  if public.is_suspended(new.author_id) then raise exception 'account suspended' using errcode = '42501'; end if;
  select count(*) into recent from public.comments where author_id = new.author_id and created_at > now() - interval '1 hour';
  if recent >= 60 then raise exception 'rate limit: too many comments' using errcode = '54000'; end if;
  select author_id into post_author from public.posts where id = new.post_id;
  if public.is_blocked_between(post_author, new.author_id) then raise exception 'blocked' using errcode = '42501'; end if;
  return new;
end $$;
create trigger comments_bi before insert on public.comments for each row execute function public.comments_guard();

create or replace function public.comments_update_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() and auth.uid() is not null and not public.in_system_context() then
    new.is_removed := old.is_removed; new.author_id := old.author_id; new.post_id := old.post_id;
  end if;
  return new;
end $$;
create trigger comments_bu before update on public.comments for each row execute function public.comments_update_guard();

create table public.reactions (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'like' check (kind in ('like','fish','useful','respect')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.saves (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- ---------- Community observations ----------------------------------------
create table public.observations (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  region_id text references public.regions(id),
  place_id text,
  location_visibility location_visibility not null default 'region',
  public_lat double precision,
  public_lon double precision,
  observed_at timestamptz not null default now(),
  sea_state text check (sea_state in ('calm','slight','moderate','rough','very_rough')),
  visibility_m numeric(4,1) check (visibility_m is null or visibility_m between 0 and 60),
  current_strength text check (current_strength in ('none','weak','moderate','strong')),
  fish_presence text check (char_length(fish_presence) <= 200),
  fish_activity text check (fish_activity in ('none','low','moderate','high')),
  access_state text check (char_length(access_state) <= 200),
  species_ids text[] not null default '{}',
  body text check (char_length(body) <= 2000),
  photo_paths text[] not null default '{}',
  is_removed boolean not null default false,
  created_at timestamptz not null default now(),
  check (observed_at <= now() + interval '10 minutes')
);
create index observations_recent_idx on public.observations (observed_at desc) where not is_removed;

create table public.observation_private_locations (
  observation_id uuid primary key references public.observations(id) on delete cascade,
  lat double precision not null, lon double precision not null
);
create or replace function public.observation_location_sync() returns trigger
language plpgsql security definer set search_path = public as $$
declare v location_visibility; r record;
begin
  select location_visibility into v from public.observations where id = new.observation_id;
  select * into r from public.apply_public_location(v, new.lat, new.lon);
  update public.observations set public_lat = r.plat, public_lon = r.plon where id = new.observation_id;
  return new;
end $$;
create trigger observation_private_locations_sync after insert or update on public.observation_private_locations
for each row execute function public.observation_location_sync();

create or replace function public.observations_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare loc record; r record;
begin
  if tg_op = 'INSERT' and public.is_suspended(new.author_id) then raise exception 'account suspended' using errcode = '42501'; end if;
  select lat, lon into loc from public.observation_private_locations where observation_id = new.id;
  if found then
    select * into r from public.apply_public_location(new.location_visibility, loc.lat, loc.lon);
    new.public_lat := r.plat; new.public_lon := r.plon;
  else new.public_lat := null; new.public_lon := null; end if;
  if tg_op = 'UPDATE' and not public.is_staff() and auth.uid() is not null and not public.in_system_context() then
    new.is_removed := old.is_removed; new.author_id := old.author_id;
  end if;
  return new;
end $$;
create trigger observations_bi before insert or update on public.observations for each row execute function public.observations_guard();

-- ---------- Personal (private by default) ----------------------------------
create table public.spots (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  lat double precision not null, lon double precision not null,
  region_id text references public.regions(id),
  notes text,
  created_at timestamptz not null default now()
);

create table public.catches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  caught_at timestamptz not null,
  species_id text references public.species(id),
  technique technique,
  size_cm numeric(6,1) check (size_cm is null or size_cm > 0),
  weight_kg numeric(7,3) check (weight_kg is null or weight_kg > 0),
  bait text,
  spot_id uuid references public.spots(id) on delete set null,
  lat double precision, lon double precision,
  notes text,
  photo_paths text[] not null default '{}',
  conditions_observed jsonb,
  conditions_model jsonb,
  model_consent boolean not null default false,
  shared_post_id uuid references public.posts(id) on delete set null,
  created_at timestamptz not null default now(),
  check (model_consent or conditions_model is null)
);
create index catches_user_idx on public.catches (user_id, caught_at desc);

create table public.alert_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind alert_kind not null,
  location_name text not null,
  place_id text,
  lat double precision not null, lon double precision not null,
  technique technique,
  species_id text references public.species(id),
  wave_max numeric(4,2), wave_min numeric(4,2), wind_max numeric(5,1),
  tide text check (tide in ('rising','falling')),
  window_start_hour int check (window_start_hour between 0 and 23),
  window_end_hour int check (window_end_hour between 0 and 24),
  days_ahead int not null default 2 check (days_ahead between 1 and 6),
  min_activity text check (min_activity in ('moderate','favorable')),
  quiet_start_hour int check (quiet_start_hour between 0 and 23),
  quiet_end_hour int check (quiet_end_hour between 0 and 24),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  check (wave_min is null or wave_max is null or kind = 'safety' or wave_min <= wave_max)
);
create index alert_rules_enabled_idx on public.alert_rules (enabled) where enabled;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('alert_preference','alert_safety','social','system')),
  title text not null,
  body text not null,
  data jsonb not null default '{}',
  dedup_key text,
  read_at timestamptz,
  push_sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, dedup_key)
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.push_tokens (
  token text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  platform text not null check (platform in ('ios','android','web')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

-- ---------- Private messaging ------------------------------------------------
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);
create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  last_read_at timestamptz,
  primary key (conversation_id, user_id)
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  is_removed boolean not null default false,
  created_at timestamptz not null default now()
);
create index messages_conv_idx on public.messages (conversation_id, created_at);

create or replace function public.is_conversation_member(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.conversation_members where conversation_id = c and user_id = auth.uid())
$$;

-- DMs: respects recipient's allow_dm setting and blocks.
create or replace function public.start_conversation(other uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); pref text; conv uuid;
begin
  if me is null or other = me then raise exception 'invalid' using errcode = '22023'; end if;
  if public.is_suspended(me) then raise exception 'account suspended' using errcode = '42501'; end if;
  if public.is_blocked_between(me, other) then raise exception 'blocked' using errcode = '42501'; end if;
  select allow_dm into pref from public.profiles where id = other;
  if pref = 'nobody' then raise exception 'recipient does not accept messages' using errcode = '42501'; end if;
  if pref = 'followers' and not exists (select 1 from public.follows where follower_id = me and followee_id = other and status = 'accepted') then
    raise exception 'recipient only accepts messages from followers' using errcode = '42501';
  end if;
  select cm1.conversation_id into conv from public.conversation_members cm1
    join public.conversation_members cm2 on cm2.conversation_id = cm1.conversation_id and cm2.user_id = other
   where cm1.user_id = me limit 1;
  if conv is null then
    insert into public.conversations default values returning id into conv;
    insert into public.conversation_members (conversation_id, user_id) values (conv, me), (conv, other);
  end if;
  return conv;
end $$;

create or replace function public.messages_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare other uuid; recent int;
begin
  if public.is_suspended(new.sender_id) then raise exception 'account suspended' using errcode = '42501'; end if;
  select user_id into other from public.conversation_members where conversation_id = new.conversation_id and user_id <> new.sender_id limit 1;
  if other is not null and public.is_blocked_between(new.sender_id, other) then raise exception 'blocked' using errcode = '42501'; end if;
  select count(*) into recent from public.messages where sender_id = new.sender_id and created_at > now() - interval '1 minute';
  if recent >= 20 then raise exception 'rate limit' using errcode = '54000'; end if;
  return new;
end $$;
create trigger messages_bi before insert on public.messages for each row execute function public.messages_guard();

-- ---------- Moderation ---------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post','comment','user','group','message','observation')),
  target_id uuid not null,
  reason text not null check (reason in ('spam','harassment','illegal_fishing','protected_species','dangerous','fake_account','private_location','other')),
  details text check (char_length(details) <= 1000),
  status report_status not null default 'open',
  resolved_by uuid references public.profiles(id),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);

create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  target_type text not null,
  target_id uuid not null,
  action text not null check (action in ('remove','restore','suspend','unsuspend','dismiss_report','warn','role_grant','role_revoke')),
  note text,
  created_at timestamptz not null default now()
);

-- Auto-hide content that received >= 3 distinct open reports, pending moderator review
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
    end if;
    perform set_config('bhar.system', 'off', true);
  end if;
  return new;
end $$;
create trigger reports_ai after insert on public.reports for each row execute function public.reports_after_insert();

-- Staff moderation RPC (audited)
create or replace function public.moderate(target_type text, target_id uuid, action text, note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  if action in ('remove','restore') then
    if target_type = 'post' then update public.posts set is_removed = (action = 'remove'), removed_reason = note, needs_review = false where id = target_id;
    elsif target_type = 'comment' then update public.comments set is_removed = (action = 'remove') where id = target_id;
    elsif target_type = 'observation' then update public.observations set is_removed = (action = 'remove') where id = target_id;
    elsif target_type = 'message' then update public.messages set is_removed = (action = 'remove') where id = target_id;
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

-- ---------- Forecast cache (server only) ------------------------------------------
create table public.forecast_cache (
  key text primary key,
  lat double precision not null, lon double precision not null,
  payload jsonb not null,
  fetched_at timestamptz not null default now(),
  expires_at timestamptz not null
);

-- ---------- Views (security_invoker → RLS of the caller applies) ---------------------
create view public.feed with (security_invoker = true) as
select p.*, pr.username, pr.display_name, pr.avatar_url,
       (select count(*) from public.reactions r where r.post_id = p.id) as reaction_count,
       (select count(*) from public.comments c where c.post_id = p.id and not c.is_removed) as comment_count,
       exists (select 1 from public.reactions r where r.post_id = p.id and r.user_id = auth.uid()) as reacted_by_me,
       exists (select 1 from public.saves s where s.post_id = p.id and s.user_id = auth.uid()) as saved_by_me
from public.posts p join public.profiles pr on pr.id = p.author_id;

create view public.profile_stats with (security_invoker = true) as
select pr.id,
  (select count(*) from public.follows f where f.followee_id = pr.id and f.status = 'accepted') as followers,
  (select count(*) from public.follows f where f.follower_id = pr.id and f.status = 'accepted') as following,
  (select count(*) from public.posts p where p.author_id = pr.id and not p.is_removed) as posts
from public.profiles pr;

-- Public catch statistics only for users who opted in (show_catch_stats)
create or replace function public.public_catch_stats(uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when (select show_catch_stats from public.profiles where id = uid) or uid = auth.uid() then
    jsonb_build_object(
      'total', (select count(*) from public.catches where user_id = uid),
      'species', (select coalesce(jsonb_object_agg(species_id, n), '{}') from (select coalesce(species_id,'unknown') species_id, count(*) n from public.catches where user_id = uid group by 1) s))
  else null end
$$;

-- ---------- GDPR-like: export & delete my data ------------------------------------
create or replace function public.export_my_data() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'profile', (select to_jsonb(p) from public.profiles p where id = auth.uid()),
    'posts', (select coalesce(jsonb_agg(to_jsonb(p)), '[]') from public.posts p where author_id = auth.uid()),
    'post_locations', (select coalesce(jsonb_agg(to_jsonb(l)), '[]') from public.post_private_locations l join public.posts p on p.id = l.post_id where p.author_id = auth.uid()),
    'comments', (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from public.comments c where author_id = auth.uid()),
    'catches', (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from public.catches c where user_id = auth.uid()),
    'spots', (select coalesce(jsonb_agg(to_jsonb(s)), '[]') from public.spots s where owner_id = auth.uid()),
    'observations', (select coalesce(jsonb_agg(to_jsonb(o)), '[]') from public.observations o where author_id = auth.uid()),
    'alert_rules', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.alert_rules a where user_id = auth.uid()),
    'follows', (select coalesce(jsonb_agg(to_jsonb(f)), '[]') from public.follows f where follower_id = auth.uid() or followee_id = auth.uid()),
    'messages', (select coalesce(jsonb_agg(to_jsonb(m)), '[]') from public.messages m where sender_id = auth.uid()),
    'exported_at', now())
$$;

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  delete from auth.users where id = auth.uid(); -- cascades to profile and all personal data
end $$;

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.regions enable row level security;
alter table public.data_sources enable row level security;
alter table public.app_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.blocks enable row level security;
alter table public.follows enable row level security;
alter table public.species enable row level security;
alter table public.species_local_names enable row level security;
alter table public.species_calendar enable row level security;
alter table public.regulations enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.posts enable row level security;
alter table public.post_private_locations enable row level security;
alter table public.post_media enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.saves enable row level security;
alter table public.observations enable row level security;
alter table public.observation_private_locations enable row level security;
alter table public.spots enable row level security;
alter table public.catches enable row level security;
alter table public.alert_rules enable row level security;
alter table public.notifications enable row level security;
alter table public.push_tokens enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.moderation_actions enable row level security;
alter table public.forecast_cache enable row level security; -- no policy: service role only

-- Reference data: public read, editors write
create policy "read regions" on public.regions for select using (true);
create policy "edit regions" on public.regions for all using (public.is_editor()) with check (public.is_editor());
create policy "read sources" on public.data_sources for select using (true);
create policy "edit sources" on public.data_sources for all using (public.is_editor()) with check (public.is_editor());
create policy "read settings" on public.app_settings for select using (true);
create policy "edit settings" on public.app_settings for all using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "read species" on public.species for select using (true);
create policy "edit species" on public.species for all using (public.is_editor()) with check (public.is_editor());
create policy "read names" on public.species_local_names for select using (true);
create policy "edit names" on public.species_local_names for all using (public.is_editor()) with check (public.is_editor());
create policy "read calendar" on public.species_calendar for select using (true);
create policy "edit calendar" on public.species_calendar for all using (public.is_editor()) with check (public.is_editor());
create policy "read regulations" on public.regulations for select using (true);
create policy "edit regulations" on public.regulations for all using (public.is_editor()) with check (public.is_editor());

-- Profiles
create policy "read profiles" on public.profiles for select using (not public.is_blocked_between(id, auth.uid()) or public.is_staff());
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "staff update profiles" on public.profiles for update using (public.is_staff());

-- Roles: users see their own roles; admins manage
create policy "read own roles" on public.user_roles for select using (user_id = auth.uid() or public.has_role('admin'));
create policy "admin manage roles" on public.user_roles for all using (public.has_role('admin')) with check (public.has_role('admin'));

-- Blocks: private to the blocker
create policy "own blocks" on public.blocks for all using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

-- Follows
create policy "read follows" on public.follows for select using (
  follower_id = auth.uid() or followee_id = auth.uid() or (status = 'accepted' and not public.is_blocked_between(follower_id, auth.uid()) and not public.is_blocked_between(followee_id, auth.uid())));
create policy "follow" on public.follows for insert with check (follower_id = auth.uid());
create policy "accept follow" on public.follows for update using (followee_id = auth.uid()) with check (followee_id = auth.uid());
create policy "unfollow" on public.follows for delete using (follower_id = auth.uid() or followee_id = auth.uid());

-- Groups
create policy "read groups" on public.groups for select using (not is_private or public.is_group_member(id) or public.is_staff());
create policy "create group" on public.groups for insert with check (created_by = auth.uid() and not public.is_suspended(auth.uid()));
create policy "edit group" on public.groups for update using (public.is_group_mod(id));
create policy "delete group" on public.groups for delete using (public.is_staff() or exists (select 1 from public.group_members m where m.group_id = id and m.user_id = auth.uid() and m.role = 'owner'));
create policy "read members" on public.group_members for select using (public.can_view_group(group_id));
create policy "join group" on public.group_members for insert with check (user_id = auth.uid() or public.is_group_mod(group_id));
create policy "manage members" on public.group_members for update using (public.is_group_mod(group_id));
create policy "leave or kick" on public.group_members for delete using (user_id = auth.uid() or public.is_group_mod(group_id));

-- Posts
create policy "read posts" on public.posts for select using (public.can_view_post(posts));
create policy "create post" on public.posts for insert with check (author_id = auth.uid());
create policy "edit own post" on public.posts for update using (author_id = auth.uid() or public.is_staff() or (group_id is not null and public.is_group_mod(group_id)));
create policy "delete own post" on public.posts for delete using (author_id = auth.uid() or public.is_staff() or (group_id is not null and public.is_group_mod(group_id)));
create policy "own exact location" on public.post_private_locations for all
  using (exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()))
  with check (exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()));
create policy "read media" on public.post_media for select using (public.can_view_post_id(post_id));
create policy "own media" on public.post_media for all
  using (exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()))
  with check (exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()));

-- Comments / reactions / saves
create policy "read comments" on public.comments for select using (
  public.can_view_post_id(post_id) and (not is_removed or author_id = auth.uid() or public.is_staff()) and public.can_view_author(author_id));
create policy "write comment" on public.comments for insert with check (author_id = auth.uid() and public.can_view_post_id(post_id));
create policy "edit own comment" on public.comments for update using (author_id = auth.uid() or public.is_staff());
create policy "delete own comment" on public.comments for delete using (author_id = auth.uid() or public.is_staff()
  or exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()));
create policy "read reactions" on public.reactions for select using (public.can_view_post_id(post_id));
create policy "react" on public.reactions for insert with check (user_id = auth.uid() and public.can_view_post_id(post_id));
create policy "change reaction" on public.reactions for update using (user_id = auth.uid());
create policy "unreact" on public.reactions for delete using (user_id = auth.uid());
create policy "own saves" on public.saves for all using (user_id = auth.uid()) with check (user_id = auth.uid() and public.can_view_post_id(post_id));

-- Observations
create policy "read observations" on public.observations for select using (
  author_id = auth.uid() or public.is_staff() or (not is_removed and public.can_view_author(author_id)));
create policy "create observation" on public.observations for insert with check (author_id = auth.uid());
create policy "edit own observation" on public.observations for update using (author_id = auth.uid() or public.is_staff());
create policy "delete own observation" on public.observations for delete using (author_id = auth.uid() or public.is_staff());
create policy "own observation location" on public.observation_private_locations for all
  using (exists (select 1 from public.observations o where o.id = observation_id and o.author_id = auth.uid()))
  with check (exists (select 1 from public.observations o where o.id = observation_id and o.author_id = auth.uid()));

-- Personal data: owner only
create policy "own spots" on public.spots for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "own catches" on public.catches for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own alert rules" on public.alert_rules for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "read own notifications" on public.notifications for select using (user_id = auth.uid());
create policy "mark own notifications read" on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own notifications" on public.notifications for delete using (user_id = auth.uid());
create policy "own push tokens" on public.push_tokens for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Messaging
create policy "read own conversations" on public.conversations for select using (public.is_conversation_member(id));
create policy "read conversation members" on public.conversation_members for select using (public.is_conversation_member(conversation_id));
create policy "update own membership" on public.conversation_members for update using (user_id = auth.uid());
create policy "read messages" on public.messages for select using (public.is_conversation_member(conversation_id) and (not is_removed or public.is_staff()));
create policy "send message" on public.messages for insert with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id));
create policy "staff read messages" on public.messages for select using (public.is_staff() and exists (select 1 from public.reports r where r.target_type = 'message' and r.target_id = messages.id));

-- Moderation
create policy "create report" on public.reports for insert with check (reporter_id = auth.uid());
create policy "read reports" on public.reports for select using (reporter_id = auth.uid() or public.is_staff());
create policy "staff update reports" on public.reports for update using (public.is_staff());
create policy "staff read actions" on public.moderation_actions for select using (public.is_staff());

-- =====================================================================
-- Grants (Supabase defaults made explicit; RLS still applies)
-- =====================================================================
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on public.forecast_cache from anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;
revoke execute on function public.delete_my_account() from anon;
revoke execute on function public.export_my_data() from anon;
revoke execute on function public.moderate(text, uuid, text, text) from anon;
revoke execute on function public.start_conversation(uuid) from anon;

-- Realtime (Supabase): notifications, messages, comments
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.notifications, public.messages, public.comments;
  end if;
end $$;
