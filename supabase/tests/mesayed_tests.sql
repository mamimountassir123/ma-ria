-- BHAR — tests Mesayed (spots de pêche) : droits, modération, confidentialité, validation, pagination.
-- SQL pur (sans méta-commandes psql) : exécutable par run-local.sh après rls_tests.sql, ou par tout client SQL.
set client_min_messages = notice;

insert into auth.users (email, raw_user_meta_data) values
 ('m1@test.ma', '{"username":"mesayed_one"}'), ('m2@test.ma', '{"username":"mesayed_two"}'), ('mmod@test.ma', '{"username":"mesayed_mod"}');
insert into public.user_roles (user_id, role) select id, 'moderator' from auth.users where email = 'mmod@test.ma';

create or replace function public._as(mail text) returns void language sql security definer as $$
  select set_config('request.jwt.claim.sub', coalesce((select id::text from auth.users where email = mail), ''), false)
$$;
grant execute on function public._as(text) to anon, authenticated;
create table public._mt (k text primary key, v uuid);
grant all on public._mt to anon, authenticated;

-- ===== 1. Création : statut forcé à « en attente », coordonnées publiques dérivées =====
select public._as('m1@test.ma');
set role authenticated;
do $$ declare sid uuid; s record; begin
  insert into public.fishing_spots (author_id, city_id, name, place_type, techniques, description, status, public_lat, public_lon, created_at)
  values (auth.uid(), 'sale', '  Rochers du phare  ', 'rocks', '{rod,spinning}', 'Accès par l''escalier. Dangereux par forte houle.', 'published', 1, 1, '2000-01-01')
  returning id into sid;
  insert into public._mt values ('s1', sid);
  select status, name, public_lat, public_lon, created_at into s from public.fishing_spots where id = sid;
  assert s.status = 'pending', 'client cannot self-publish';
  assert s.name = 'Rochers du phare', 'name trimmed';
  assert s.public_lat is null, 'no public coords without location';
  assert s.created_at > now() - interval '1 minute', 'client cannot backdate created_at (rate limit bypass)';
  insert into public.fishing_spot_locations values (sid, 34.0512, -6.8123);
  select status, name, public_lat, public_lon, created_at into s from public.fishing_spots where id = sid;
  assert s.public_lat = 34.075 and s.public_lon = -6.825, format('approximate snapped, got %s,%s', s.public_lat, s.public_lon);
  assert s.status = 'pending', 'still pending after location';
  insert into public.fishing_spot_species values (sid, 'loup', '{autumn,winter}', 'Ver de sable', 'Le loup chasse dans l''écume.');
  insert into public.fishing_spot_species values (sid, 'sar', '{summer}', null, null);
  raise notice 'OK spot créé en attente, coordonnées publiques approximatives calculées';
end $$;

-- validation serveur
do $$ declare ok boolean; sid uuid := (select v from public._mt where k = 's1'); begin
  ok := false; begin
    insert into public.fishing_spots (author_id, city_id, name, place_type, techniques) values (auth.uid(), 'sale', 'ab', 'rocks', '{rod}');
  exception when check_violation then ok := true; end;
  assert ok, 'name too short refused';
  ok := false; begin
    insert into public.fishing_spots (author_id, city_id, name, place_type, techniques) values (auth.uid(), 'sale', 'Sans technique', 'rocks', '{}');
  exception when check_violation then ok := true; end;
  assert ok, 'at least one technique';
  ok := false; begin
    update public.fishing_spot_locations set lat = 48.85, lon = 2.35 where spot_id = sid;
  exception when check_violation then ok := true; end;
  assert ok, 'coordinates outside Morocco refused';
  ok := false; begin
    update public.fishing_spot_locations set lat = 23.70, lon = -15.95 where spot_id = sid; -- Dakhla, ville choisie = Salé
  exception when check_violation then ok := true; end;
  assert ok, 'spot farther than 60 km from its city refused';
  ok := false; begin
    insert into public.fishing_spots (author_id, city_id, name, place_type, techniques) values (auth.uid(), 'ville-inconnue', 'Spot fantôme', 'rocks', '{rod}');
  exception when foreign_key_violation then ok := true; end;
  assert ok, 'unknown city refused';
  ok := false; begin
    insert into public.fishing_spots (author_id, city_id, name, place_type, techniques, description) values (auth.uid(), 'sale', 'Trop long', 'rocks', '{rod}', repeat('x', 2001));
  exception when check_violation then ok := true; end;
  assert ok, 'description length limited';
  ok := false; begin
    insert into public.fishing_spots (author_id, city_id, name, place_type, techniques)
    values ((select id from auth.users where email = 'm2@test.ma'), 'sale', 'Au nom d''un autre', 'rocks', '{rod}');
  exception when insufficient_privilege then ok := true; end;
  assert ok, 'cannot create a spot for someone else';
  raise notice 'OK validation serveur (texte, techniques, coordonnées, distance à la ville, ville, auteur)';
end $$;

-- photos : dossier de l'auteur obligatoire, 6 maximum
do $$ declare ok boolean; sid uuid := (select v from public._mt where k = 's1'); i int; begin
  ok := false; begin
    insert into public.fishing_spot_media (spot_id, path) values (sid, '11111111-1111-1111-1111-111111111111/spots/22222222-2222-2222-2222-222222222222.jpg');
  exception when insufficient_privilege then ok := true; end;
  assert ok, 'photo outside author folder refused';
  ok := false; begin
    insert into public.fishing_spot_media (spot_id, path) values (sid, auth.uid()::text || '/spots/' || gen_random_uuid()::text || '.exe');
  exception when check_violation then ok := true; end;
  assert ok, 'non-image extension refused';
  for i in 0..5 loop
    insert into public.fishing_spot_media (spot_id, path, position) values (sid, auth.uid()::text || '/spots/' || gen_random_uuid()::text || '.jpg', i);
  end loop;
  ok := false; begin
    insert into public.fishing_spot_media (spot_id, path, position) values (sid, auth.uid()::text || '/spots/' || gen_random_uuid()::text || '.jpg', 5);
  exception when program_limit_exceeded then ok := true; end;
  assert ok, '7th photo refused';
  raise notice 'OK photos : dossier de l''auteur, format image, 6 maximum';
end $$;

-- l'auteur ne peut pas se publier lui-même
do $$ declare ok boolean := false; sid uuid := (select v from public._mt where k = 's1'); begin
  update public.fishing_spots set status = 'published' where id = sid;
  assert (select status from public.fishing_spots where id = sid) = 'pending', 'status change ignored for author';
  begin perform public.review_fishing_spot(sid, 'approve'); exception when insufficient_privilege then ok := true; end;
  assert ok, 'author cannot approve';
  raise notice 'OK seul le staff publie';
end $$;
reset role;

-- ===== 2. Visibilité avant publication =====
select public._as('m2@test.ma');
set role authenticated;
do $$ begin
  assert (select count(*) from public.fishing_spots) = 0, 'other user cannot see pending spot';
  assert (select count(*) from public.fishing_spot_species) = 0, 'nor its species';
  assert (select count(*) from public.search_fishing_spots(p_city => 'sale')) = 0, 'search hides pending';
  assert (select count(*) from public.search_fishing_spots(p_q => 'phare')) = 0, 'name search hides pending';
  raise notice 'OK spot en attente invisible des autres membres';
end $$;
reset role;

-- ===== 3. Modération =====
select public._as('mmod@test.ma');
set role authenticated;
do $$ declare ok boolean := false; sid uuid := (select v from public._mt where k = 's1'); begin
  assert (select count(*) from public.search_fishing_spots(p_status => 'pending')) >= 1, 'staff lists pending spots';
  assert (select count(*) from public.fishing_spot_locations) = 0, 'staff does not read exact coordinates';
  begin perform public.review_fishing_spot(sid, 'reject', '  '); exception when invalid_parameter_value then ok := true; end;
  assert ok, 'rejection requires a reason';
  ok := false;
  begin perform public.review_fishing_spot(sid, 'approve', null, '2000-01-01'); exception when serialization_failure then ok := true; end;
  assert ok, 'approval of a stale version refused';
  perform public.review_fishing_spot(sid, 'approve', null, (select updated_at from public.fishing_spots where id = sid));
  assert (select status from public.fishing_spots where id = sid) = 'published';
  -- l'équipe corrige le texte d'un spot publié : il reste publié
  update public.fishing_spots set dangers = 'Houle sur la digue' where id = sid;
  assert (select (status, dangers) from public.fishing_spots where id = sid) = ('published'::spot_status, 'Houle sur la digue'::text), 'staff text edit keeps the spot published';
  raise notice 'OK modération : publication par le staff, motif obligatoire pour un refus';
end $$;
reset role;
do $$ begin
  assert exists (select 1 from public.moderation_actions where target_type = 'fishing_spot' and action = 'approve'), 'review audited';
  assert (select reviewed_by from public.fishing_spots where id = (select v from public._mt where k = 's1')) = (select id from auth.users where email = 'mmod@test.ma'), 'reviewer recorded';
end $$;

select public._as('m2@test.ma');
set role authenticated;
do $$ declare r record; sid uuid := (select v from public._mt where k = 's1'); ok boolean; begin
  select * into r from public.search_fishing_spots(p_city => 'sale');
  assert r.id = sid and r.username = 'mesayed_one' and r.photo_count = 6 and r.species_ids = '{loup,sar}', 'published spot listed with details';
  assert (select count(*) from public.fishing_spot_locations) = 0, 'exact location stays private';
  ok := false; begin perform reviewed_by from public.fishing_spots limit 1; exception when insufficient_privilege then ok := true; end;
  assert ok, 'reviewer identity not readable by members';
  -- colonnes lues par la fiche du spot (dont l'indice de clarté) : lisibles par les membres
  perform id, author_id, depth_m, shore_facing_deg, near_river from public.fishing_spots where id = sid;
  assert (select count(*) from public.search_fishing_spots(p_species => 'loup', p_season => 'winter')) = 1, 'species+season filter';
  assert (select count(*) from public.search_fishing_spots(p_species => 'loup', p_season => 'summer')) = 0, 'season filter is per species';
  assert (select count(*) from public.search_fishing_spots(p_technique => 'surfcasting')) = 0, 'technique filter';
  assert (select id from public.search_fishing_spots(p_q => '  PHARE ')) = sid, 'name search (case, spaces)';
  assert (select count(*) from public.search_fishing_spots(p_q => '%')) = 0, 'name search: no wildcard';
  assert (select count(*) from public.search_fishing_spots(p_q => 'rochers', p_city => 'rabat')) = 0, 'name search + city';
  assert (select count(*) from public.search_fishing_spots(p_q => '')) = 1, 'empty query = no name filter';
  assert (select count(*) from public.search_fishing_spots(p_place_type => 'rocks', p_min_lat => 33.9, p_min_lon => -7.0, p_max_lat => 34.2, p_max_lon => -6.7)) = 1, 'bbox filter';
  assert (select count(*) from public.search_fishing_spots(p_min_lat => 35, p_min_lon => -6, p_max_lat => 36, p_max_lon => -5)) = 0, 'outside bbox';
  ok := false; begin perform * from public.search_fishing_spots(p_min_lat => 35, p_max_lat => 34, p_min_lon => -7, p_max_lon => -6); exception when invalid_parameter_value then ok := true; end;
  assert ok, 'invalid bbox refused';
  assert (select spot_count from public.fishing_spot_city_counts() where city_id = 'sale') = 1, 'city counts';
  assert (select spot_count from public.season_species_reports('autumn') where species_id = 'loup') = 1, 'season community reports';
  -- un autre membre ne peut ni modifier ni supprimer
  update public.fishing_spots set name = 'Piraté' where id = sid;
  delete from public.fishing_spots where id = sid;
  delete from public.fishing_spot_species where spot_id = sid;
  raise notice 'OK spot publié visible ; filtres ville/type/technique/espèce/saison/zone ; compteurs';
end $$;
reset role;
do $$ begin
  assert (select name from public.fishing_spots where id = (select v from public._mt where k = 's1')) = 'Rochers du phare', 'other user cannot edit';
  assert (select count(*) from public.fishing_spot_species where spot_id = (select v from public._mt where k = 's1')) = 2, 'other user cannot delete species';
  raise notice 'OK un autre membre ne peut ni modifier ni supprimer';
end $$;

-- anonyme
set role anon;
select public._as('nobody');
do $$ begin
  assert (select count(*) from public.search_fishing_spots(p_city => 'sale')) = 1, 'anon sees published spots';
  raise notice 'OK visiteur non connecté voit les spots publiés';
end $$;
reset role;

-- ===== 4. Modification par l'auteur → retour en modération =====
select public._as('m1@test.ma');
set role authenticated;
do $$ declare sid uuid := (select v from public._mt where k = 's1'); begin
  update public.fishing_spots set description = 'Nouvelle description' where id = sid;
  assert (select status from public.fishing_spots where id = sid) = 'pending', 'edit of published spot goes back to review';
  raise notice 'OK une modification par l''auteur repasse en modération';
end $$;
reset role;
select public._as('mmod@test.ma');
set role authenticated;
select public.review_fishing_spot((select v from public._mt where k = 's1'), 'approve');
reset role;
select public._as('m1@test.ma');
set role authenticated;
do $$ declare sid uuid := (select v from public._mt where k = 's1'); begin
  update public.fishing_spot_species set baits = 'Crevette' where spot_id = sid and species_id = 'sar';
  assert (select status from public.fishing_spots where id = sid) = 'pending', 'species edit goes back to review';
  update public.fishing_spot_locations set lat = 34.06 where spot_id = sid;
  -- position exacte choisie par l'auteur
  update public.fishing_spots set location_visibility = 'exact' where id = sid;
  assert (select public_lat from public.fishing_spots where id = sid) = 34.06, 'exact visibility publishes exact coords (author choice)';
  update public.fishing_spots set location_visibility = 'approximate' where id = sid;
  delete from public.fishing_spot_locations where spot_id = sid;
  assert (select public_lat from public.fishing_spots where id = sid) is null, 'deleting the location clears public coords';
  insert into public.fishing_spot_locations values (sid, 34.0512, -6.8123);
  raise notice 'OK position exacte uniquement sur choix de l''auteur';
end $$;

-- ===== 5. Pagination keyset (insérés côté serveur avec des dates distinctes) =====
reset role;
select public._as('');
do $$ declare a uuid; b uuid; c uuid; m1 uuid := (select id from auth.users where email = 'm1@test.ma'); begin
  insert into public.fishing_spots (author_id, city_id, name, place_type, techniques, created_at) values (m1, 'tanger', 'Digue A', 'jetty', '{rod}', now() - interval '3 hours') returning id into a;
  insert into public.fishing_spots (author_id, city_id, name, place_type, techniques, created_at) values (m1, 'tanger', 'Digue B', 'jetty', '{rod}', now() - interval '2 hours') returning id into b;
  insert into public.fishing_spots (author_id, city_id, name, place_type, techniques, created_at) values (m1, 'tanger', 'Digue C', 'jetty', '{rod}', now() - interval '1 hours') returning id into c;
  insert into public._mt values ('a', a), ('b', b), ('c', c);
end $$;
select public._as('mmod@test.ma');
set role authenticated;
select public.review_fishing_spot(v, 'approve') from public._mt where k in ('a', 'b', 'c');
reset role;
select public._as('m2@test.ma');
set role authenticated;
do $$ declare p1 uuid[]; p2 uuid[]; lastc timestamptz; lasti uuid; begin
  select array_agg(id order by created_at desc, id desc), (array_agg(created_at order by created_at desc, id desc))[2], (array_agg(id order by created_at desc, id desc))[2] into p1, lastc, lasti
    from (select * from public.search_fishing_spots(p_city => 'tanger', p_limit => 2)) x;
  select array_agg(id order by created_at desc, id desc) into p2 from public.search_fishing_spots(p_city => 'tanger', p_limit => 2, p_before => lastc, p_before_id => lasti);
  assert p1 = array[(select v from public._mt where k = 'c'), (select v from public._mt where k = 'b')], 'page 1 newest first';
  assert p2 = array[(select v from public._mt where k = 'a')], 'page 2 continues without duplicates';
  raise notice 'OK pagination par curseur';
end $$;

-- ===== 6. Signalements → masquage automatique =====
insert into public.reports (reporter_id, target_type, target_id, reason) values (auth.uid(), 'fishing_spot', (select v from public._mt where k = 'a'), 'private_location');
reset role;
insert into public.reports (reporter_id, target_type, target_id, reason)
select u.id, 'fishing_spot', (select v from public._mt where k = 'a'), 'spam' from auth.users u where u.email in ('m1@test.ma', 'mmod@test.ma');
do $$ begin
  assert (select is_removed from public.fishing_spots where id = (select v from public._mt where k = 'a')), '3 reports hide the spot';
  raise notice 'OK 3 signalements masquent un spot';
end $$;
select public._as('mmod@test.ma');
set role authenticated;
select public.moderate('fishing_spot', (select v from public._mt where k = 'a'), 'restore', 'vérifié');
reset role;
do $$ begin
  assert not (select is_removed from public.fishing_spots where id = (select v from public._mt where k = 'a')), 'staff can restore';
end $$;

-- ===== 7. Appâts de référence : affichés seulement si vérifiés avec source =====
do $$ declare ok boolean := false; begin
  begin
    insert into public.species_baits (species_id, bait_fr, bait_ar, verification) values ('loup', 'Test', 'اختبار', 'verified');
  exception when check_violation then ok := true; end;
  assert ok, 'verified bait without source refused';
  ok := false; begin
    insert into public.species_baits (species_id, bait_fr, bait_ar, verification, sources) values ('loup', 'Sans date', 'بدون تاريخ', 'verified', '[{"title":"x","url":"https://example.org"}]');
  exception when check_violation then ok := true; end;
  assert ok, 'verified bait without verification date refused';
  insert into public.species_baits (species_id, bait_fr, bait_ar, verification) values ('loup', 'Brouillon', 'مسودة', 'to_verify');
  insert into public.species_baits (species_id, bait_fr, bait_ar, verification, sources, verified_at) values ('loup', 'Vérifié', 'موثق', 'verified', '[{"title":"Source de test","url":"https://example.org"}]', '2026-11-20');
end $$;
select public._as('m2@test.ma');
set role authenticated;
do $$ declare ok boolean := false; begin
  assert (select array_agg(bait_fr) from public.species_baits) = '{Vérifié}', 'only verified baits are readable';
  begin insert into public.species_baits (species_id, bait_fr, bait_ar) values ('loup', 'x', 'x'); exception when insufficient_privilege then ok := true; end;
  assert ok, 'members cannot write reference baits';
  raise notice 'OK appâts de référence : lecture des seules entrées vérifiées, écriture réservée aux éditeurs';
end $$;
reset role;

-- ===== 8. Export et suppression du compte =====
select public._as('m1@test.ma');
set role authenticated;
do $$ declare j jsonb; begin
  j := public.export_my_data();
  assert jsonb_array_length(j->'fishing_spots') = 4, 'export contains spots';
  assert (select count(*) from jsonb_array_elements(j->'fishing_spots') e where e->'exact_location' <> 'null'::jsonb) = 1, 'export contains exact location';
  raise notice 'OK export des données inclut les spots';
end $$;
reset role;
delete from auth.users where email = 'm1@test.ma';
do $$ begin
  assert (select count(*) from public.fishing_spots) = 0 and (select count(*) from public.fishing_spot_locations) = 0
     and (select count(*) from public.fishing_spot_media) = 0, 'spots deleted with the account';
  raise notice 'OK suppression du compte supprime ses spots';
end $$;

drop table public._mt;
drop function public._as(text);
select 'mesayed_tests.sql: all assertions passed' as result;
