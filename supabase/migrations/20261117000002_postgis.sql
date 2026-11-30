-- BHAR — geospatial extras (requires PostGIS; enabled by default on Supabase via `create extension`).
create extension if not exists postgis with schema extensions;

-- Generated geography columns from PUBLIC (already privacy-filtered) coordinates only.
alter table public.posts
  add column if not exists public_geog extensions.geography(Point, 4326)
  generated always as (case when public_lat is not null and public_lon is not null
    then extensions.st_setsrid(extensions.st_makepoint(public_lon, public_lat), 4326)::extensions.geography end) stored;
create index if not exists posts_public_geog_idx on public.posts using gist (public_geog);

alter table public.observations
  add column if not exists public_geog extensions.geography(Point, 4326)
  generated always as (case when public_lat is not null and public_lon is not null
    then extensions.st_setsrid(extensions.st_makepoint(public_lon, public_lat), 4326)::extensions.geography end) stored;
create index if not exists observations_public_geog_idx on public.observations using gist (public_geog);

alter table public.spots
  add column if not exists geog extensions.geography(Point, 4326)
  generated always as (extensions.st_setsrid(extensions.st_makepoint(lon, lat), 4326)::extensions.geography) stored;
create index if not exists spots_geog_idx on public.spots using gist (geog);

-- Community map: visible (RLS applies: security invoker) posts & observations within a radius.
create or replace function public.nearby_public_content(lat double precision, lon double precision, radius_km double precision default 50, since_hours int default 72)
returns table (kind text, id uuid, author_id uuid, public_lat double precision, public_lon double precision, created_at timestamptz, summary text)
language sql stable security invoker set search_path = public, extensions as $$
  with c as (select st_setsrid(st_makepoint(lon, lat), 4326)::geography g)
  select 'post', p.id, p.author_id, p.public_lat, p.public_lon, p.publish_at, left(coalesce(p.body, ''), 140)
    from public.posts p, c
   where p.public_geog is not null and st_dwithin(p.public_geog, c.g, radius_km * 1000)
     and p.publish_at > now() - make_interval(hours => since_hours)
  union all
  select 'observation', o.id, o.author_id, o.public_lat, o.public_lon, o.observed_at, left(coalesce(o.body, ''), 140)
    from public.observations o, c
   where o.public_geog is not null and st_dwithin(o.public_geog, c.g, radius_km * 1000)
     and o.observed_at > now() - make_interval(hours => since_hours)
$$;
grant execute on function public.nearby_public_content(double precision, double precision, double precision, int) to anon, authenticated;
