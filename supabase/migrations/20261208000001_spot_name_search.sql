-- Mesayed : recherche des spots des membres par leur nom (p_q).
-- Un spot publié est ainsi trouvé depuis la recherche Mesayed, en plus de la liste de sa ville.
-- Mêmes règles de visibilité qu'avant (publiés et non retirés ; les siens avec p_mine ; staff avec p_status).
drop function if exists public.search_fishing_spots(text, spot_place_type, spot_technique, text, fishing_season, double precision, double precision, double precision, double precision, timestamptz, uuid, int, boolean, spot_status);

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
  p_status spot_status default null,
  p_q text default null)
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
     -- recherche par nom du spot (sans jokers : strpos, insensible à la casse)
     and (nullif(btrim(p_q), '') is null or strpos(lower(s.name), lower(btrim(p_q))) > 0)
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

grant execute on function public.search_fishing_spots(text, spot_place_type, spot_technique, text, fishing_season, double precision, double precision, double precision, double precision, timestamptz, uuid, int, boolean, spot_status, text) to anon, authenticated;
