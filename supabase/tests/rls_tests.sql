-- BHAR database tests: RLS, privacy of locations, blocks, moderation, rules integrity.
-- Run through run-local.sh (plain PostgreSQL + auth stub) or against a Supabase branch DB.
\set QUIET on
set client_min_messages = notice;

-- ---------- fixtures (as superuser) ----------
insert into auth.users (email, raw_user_meta_data) values
 ('alice@test.ma', '{"username":"alice"}'), ('bob@test.ma', '{"username":"bob"}'),
 ('carol@test.ma', '{"username":"carol"}'), ('mod@test.ma', '{"username":"modo"}'),
 ('dave@test.ma', '{"username":"dave"}');
select id as alice from auth.users where email = 'alice@test.ma' \gset
select id as bob from auth.users where email = 'bob@test.ma' \gset
select id as carol from auth.users where email = 'carol@test.ma' \gset
select id as modo from auth.users where email = 'mod@test.ma' \gset
select id as dave from auth.users where email = 'dave@test.ma' \gset
insert into public.user_roles values (:'modo', 'moderator');
create table public._t (k text primary key, v text);
grant all on public._t to authenticated;

do $$ begin
  assert (select count(*) from public.profiles) = 5, 'profiles auto-created by trigger';
  assert (select username from public.profiles p join auth.users u on u.id = p.id where u.email = 'alice@test.ma') = 'alice';
  raise notice 'OK profiles created on signup';
end $$;

-- ===== 1. Location privacy =====
select set_config('request.jwt.claim.sub', :'alice', false);
set role authenticated;
insert into public.posts (id, author_id, type, body, location_visibility, region_id, public_lat, public_lon)
values ('00000000-0000-0000-0000-0000000000a1', :'alice', 'catch', 'Loup ce matin', 'approximate', 'atlantique_nord', 1, 1);
insert into public.post_private_locations values ('00000000-0000-0000-0000-0000000000a1', 34.0512, -6.8123);
do $$ declare p record; begin
  select * into p from public.posts where id = '00000000-0000-0000-0000-0000000000a1';
  assert p.public_lat = 34.075 and p.public_lon = -6.825, format('approximate location snapped, got %s,%s', p.public_lat, p.public_lon);
  raise notice 'OK client-supplied public coords ignored; approximate = snapped grid';
end $$;
-- author tries to cheat by writing public coordinates
update public.posts set public_lat = 34.0512, public_lon = -6.8123 where id = '00000000-0000-0000-0000-0000000000a1';
do $$ begin
  assert (select public_lat from public.posts where id = '00000000-0000-0000-0000-0000000000a1') = 34.075, 'public coords always derived';
  raise notice 'OK public coords cannot be overwritten';
end $$;
-- switch to "region only" → coordinates disappear
update public.posts set location_visibility = 'region' where id = '00000000-0000-0000-0000-0000000000a1';
do $$ begin
  assert (select public_lat from public.posts where id = '00000000-0000-0000-0000-0000000000a1') is null, 'region-only hides coords';
  raise notice 'OK region-only visibility removes coordinates';
end $$;
update public.posts set location_visibility = 'approximate' where id = '00000000-0000-0000-0000-0000000000a1';
reset role;

select set_config('request.jwt.claim.sub', :'bob', false);
set role authenticated;
do $$ begin
  assert (select count(*) from public.post_private_locations) = 0, 'bob cannot read alice exact location';
  assert (select count(*) from public.posts where id = '00000000-0000-0000-0000-0000000000a1') = 1, 'bob sees public post';
  assert (select count(*) from public.feed where id = '00000000-0000-0000-0000-0000000000a1') = 1, 'feed view works under RLS';
  raise notice 'OK exact spot coordinates are private to the author';
end $$;
-- bob cannot attach a location to alice's post
do $$ declare ok boolean := false; begin
  begin
    insert into public.post_private_locations values ('00000000-0000-0000-0000-0000000000a1', 1, 1);
  exception when others then ok := true; end;
  assert ok, 'bob cannot write alice post location';
  raise notice 'OK cannot write others'' locations';
end $$;
-- bob comments, reacts, saves
insert into public.comments (post_id, author_id, body) values ('00000000-0000-0000-0000-0000000000a1', :'bob', 'Bravo !');
insert into public.reactions (post_id, user_id, kind) values ('00000000-0000-0000-0000-0000000000a1', :'bob', 'fish');
insert into public.saves (post_id, user_id) values ('00000000-0000-0000-0000-0000000000a1', :'bob');
do $$ begin
  assert (select reaction_count from public.feed where id = '00000000-0000-0000-0000-0000000000a1') = 1;
  assert (select comment_count from public.feed where id = '00000000-0000-0000-0000-0000000000a1') = 1;
  assert (select saved_by_me from public.feed where id = '00000000-0000-0000-0000-0000000000a1');
  raise notice 'OK comment / reaction / save';
end $$;
-- bob cannot impersonate alice
do $$ declare ok boolean := false; begin
  begin insert into public.posts (author_id, body) values ((select id from public.profiles where username='alice'), 'fake'); exception when others then ok := true; end;
  assert ok, 'cannot post as someone else';
  raise notice 'OK impersonation refused';
end $$;
reset role;

-- ===== 2. Delayed publication =====
select set_config('request.jwt.claim.sub', :'alice', false);
set role authenticated;
insert into public.posts (id, author_id, body, publish_at) values ('00000000-0000-0000-0000-0000000000a2', :'alice', 'Publié demain', now() + interval '1 day');
reset role;
select set_config('request.jwt.claim.sub', :'bob', false);
set role authenticated;
do $$ begin
  assert (select count(*) from public.posts where id = '00000000-0000-0000-0000-0000000000a2') = 0, 'delayed post hidden';
  raise notice 'OK delayed publication hidden until publish_at';
end $$;
reset role;

-- ===== 3. Private account & follow requests =====
update public.profiles set is_private = true where id = :'alice';
select set_config('request.jwt.claim.sub', :'carol', false);
set role authenticated;
do $$ begin
  assert (select count(*) from public.posts where author_id = (select id from public.profiles where username='alice')) = 0, 'private account hidden';
end $$;
insert into public.follows (follower_id, followee_id, status) values (:'carol', :'alice', 'accepted');
do $$ begin
  assert (select status from public.follows where followee_id = (select id from public.profiles where username='alice') and follower_id = (select id from public.profiles where username='carol')) = 'pending', 'follow of private = pending';
  assert (select count(*) from public.posts where author_id = (select id from public.profiles where username='alice')) = 0, 'still hidden while pending';
  raise notice 'OK private account: follow request pending';
end $$;
reset role;
select set_config('request.jwt.claim.sub', :'alice', false);
set role authenticated;
update public.follows set status = 'accepted' where follower_id = :'carol' and followee_id = :'alice';
reset role;
select set_config('request.jwt.claim.sub', :'carol', false);
set role authenticated;
do $$ begin
  assert (select count(*) from public.posts where author_id = (select id from public.profiles where username='alice')) = 1, 'visible after acceptance (delayed one still hidden)';
  raise notice 'OK accepted follower sees private posts';
end $$;
reset role;
update public.profiles set is_private = false where id = :'alice';

-- ===== 4. Blocking =====
select set_config('request.jwt.claim.sub', :'bob', false);
set role authenticated;
insert into public.posts (id, author_id, body) values ('00000000-0000-0000-0000-0000000000b1', :'bob', 'Post de Bob');
insert into public.blocks (blocker_id, blocked_id) values (:'bob', :'alice');
reset role;
select set_config('request.jwt.claim.sub', :'alice', false);
set role authenticated;
do $$ declare ok boolean := false; begin
  assert (select count(*) from public.posts where id = '00000000-0000-0000-0000-0000000000b1') = 0, 'blocked user cannot see blocker posts';
  assert (select count(*) from public.profiles where username = 'bob') = 0, 'blocked user cannot see blocker profile';
  begin insert into public.follows (follower_id, followee_id) values ((select auth.uid()), '00000000-0000-0000-0000-000000000000'::uuid); exception when others then null; end;
  begin insert into public.comments (post_id, author_id, body) values ('00000000-0000-0000-0000-0000000000b1', auth.uid(), 'x'); exception when others then ok := true; end;
  assert ok, 'blocked user cannot comment';
  raise notice 'OK blocking hides content and prevents interaction';
end $$;
reset role;

-- ===== 5. Personal data stays private =====
select set_config('request.jwt.claim.sub', :'alice', false);
set role authenticated;
insert into public.catches (user_id, caught_at, species_id, size_cm, technique) values (:'alice', now(), 'loup', 48, 'rock_fishing');
insert into public.spots (owner_id, name, lat, lon) values (:'alice', 'Mon spot secret', 34.06, -6.82);
insert into public.alert_rules (user_id, kind, location_name, lat, lon, wave_max) values (:'alice', 'safety', 'Salé', 34.05, -6.83, 0.9);
do $$ declare ok boolean := false; begin
  begin insert into public.catches (user_id, caught_at, conditions_model, model_consent) values (auth.uid(), now(), '{"x":1}', false); exception when others then ok := true; end;
  assert ok, 'model conditions require consent';
  raise notice 'OK model conditions only with consent';
end $$;
reset role;
select set_config('request.jwt.claim.sub', :'carol', false);
set role authenticated;
do $$ declare ok boolean := false; begin
  assert (select count(*) from public.catches) = 0, 'catches private';
  assert (select count(*) from public.spots) = 0, 'spots private';
  assert (select count(*) from public.alert_rules) = 0, 'alerts private';
  assert public.public_catch_stats((select id from public.profiles where username='alice')) is null, 'stats hidden unless opted in';
  begin insert into public.notifications (user_id, kind, title, body) values (auth.uid(), 'system', 'x', 'y'); exception when others then ok := true; end;
  assert ok, 'clients cannot forge notifications';
  ok := false;
  begin perform * from public.forecast_cache; exception when others then ok := true; end;
  assert ok, 'forecast cache is server-only';
  raise notice 'OK logbook, spots, alerts private; notifications server-only';
end $$;
reset role;

-- ===== 6. Moderation =====
select set_config('request.jwt.claim.sub', :'carol', false);
set role authenticated;
insert into public.reports (reporter_id, target_type, target_id, reason) values (:'carol', 'post', '00000000-0000-0000-0000-0000000000a1', 'private_location');
reset role;
select set_config('request.jwt.claim.sub', :'dave', false);
set role authenticated;
insert into public.reports (reporter_id, target_type, target_id, reason) values (:'dave', 'post', '00000000-0000-0000-0000-0000000000a1', 'spam');
do $$ begin
  assert (select count(*) from public.reports) = 1, 'reporters only see their own reports';
end $$;
reset role;
select set_config('request.jwt.claim.sub', :'bob', false);
set role authenticated;
-- bob blocked alice but can still report
insert into public.reports (reporter_id, target_type, target_id, reason) values (:'bob', 'post', '00000000-0000-0000-0000-0000000000a1', 'spam');
reset role;
do $$ begin
  assert (select is_removed from public.posts where id = '00000000-0000-0000-0000-0000000000a1'), '3 reports auto-hide content';
  raise notice 'OK 3 distinct reports auto-hide content pending review';
end $$;
select set_config('request.jwt.claim.sub', :'alice', false);
set role authenticated;
update public.posts set is_removed = false where id = '00000000-0000-0000-0000-0000000000a1';
update public.profiles set is_suspended = true where id = :'alice';
reset role;
do $$ begin
  assert (select is_removed from public.posts where id = '00000000-0000-0000-0000-0000000000a1'), 'author cannot restore moderated post';
  assert not (select is_suspended from public.profiles where username = 'alice'), 'user cannot change own suspension flag';
  raise notice 'OK authors cannot bypass moderation';
end $$;
select set_config('request.jwt.claim.sub', :'carol', false);
set role authenticated;
do $$ declare ok boolean := false; begin
  begin perform public.moderate('post', '00000000-0000-0000-0000-0000000000a1', 'restore'); exception when others then ok := true; end;
  assert ok, 'non-staff cannot moderate';
end $$;
reset role;
select set_config('request.jwt.claim.sub', :'modo', false);
set role authenticated;
select public.moderate('post', '00000000-0000-0000-0000-0000000000a1', 'restore', 'false positive');
select public.moderate('user', :'dave', 'suspend', 'spam account');
do $$ begin
  assert not (select is_removed from public.posts where id = '00000000-0000-0000-0000-0000000000a1'), 'moderator restored';
  assert (select count(*) from public.reports where status = 'open') = 0, 'reports resolved';
  assert (select count(*) from public.moderation_actions) = 2, 'actions audited';
  raise notice 'OK moderator tools (restore, suspend, audit trail)';
end $$;
reset role;
select set_config('request.jwt.claim.sub', :'dave', false);
set role authenticated;
do $$ declare ok boolean := false; begin
  begin insert into public.posts (author_id, body) values (auth.uid(), 'spam'); exception when others then ok := true; end;
  assert ok, 'suspended user cannot post';
  raise notice 'OK suspended accounts cannot publish';
end $$;
reset role;

-- ===== 7. Groups =====
select set_config('request.jwt.claim.sub', :'alice', false);
set role authenticated;
insert into public.groups (id, slug, name, kind, created_by) values ('00000000-0000-0000-0000-0000000000c1', 'peche-sale-test', 'Pêche Salé test', 'city', :'alice');
reset role;
select set_config('request.jwt.claim.sub', :'carol', false);
set role authenticated;
insert into public.group_members (group_id, user_id, role) values ('00000000-0000-0000-0000-0000000000c1', :'carol', 'owner');
insert into public.posts (author_id, body, group_id) values (:'carol', 'Hello groupe', '00000000-0000-0000-0000-0000000000c1');
do $$ begin
  assert (select role from public.group_members where group_id = '00000000-0000-0000-0000-0000000000c1' and user_id = auth.uid()) = 'member', 'self-join forced to member';
  assert (select role from public.group_members where group_id = '00000000-0000-0000-0000-0000000000c1' and user_id = (select id from public.profiles where username='alice')) = 'owner', 'creator is owner';
  raise notice 'OK groups: creator owner, joiners are members';
end $$;
reset role;
select set_config('request.jwt.claim.sub', :'bob', false);
set role authenticated;
do $$ declare ok boolean := false; begin
  begin insert into public.posts (author_id, body, group_id) values (auth.uid(), 'x', '00000000-0000-0000-0000-0000000000c1'); exception when others then ok := true; end;
  assert ok, 'non-member cannot post in group';
  raise notice 'OK only members post in groups';
end $$;
reset role;

-- ===== 8. Messaging =====
update public.profiles set allow_dm = 'followers' where id = :'carol';
select set_config('request.jwt.claim.sub', :'bob', false);
set role authenticated;
do $$ declare ok boolean := false; begin
  begin perform public.start_conversation((select id from public.profiles where username = 'carol')); exception when others then ok := true; end;
  assert ok, 'followers-only DM refused to non-follower';
end $$;
insert into public.follows (follower_id, followee_id) values (:'bob', :'carol');
select public.start_conversation(:'carol') as conv \gset
insert into public.messages (conversation_id, sender_id, body) values (:'conv', :'bob', 'Salam, tu pêches où ce week-end ?');
reset role;
select set_config('request.jwt.claim.sub', :'alice', false);
set role authenticated;
do $$ begin
  assert (select count(*) from public.messages) = 0, 'third party cannot read DMs';
  raise notice 'OK DMs: allow_dm respected, private to members';
end $$;
reset role;

-- ===== 9. Reference data integrity =====
do $$ declare ok boolean := false; begin
  begin insert into public.regulations (id, title, kind, scope, verification) values ('x', 'Règle sans source', 'min_size', 'MA', 'verified'); exception when check_violation then ok := true; end;
  assert ok, 'verified regulation requires official source + date';
  ok := false;
  begin insert into public.species_calendar (species_id, region_id, kind, months, verification) values ('loup', 'sahara', 'spawning', '{1}', 'verified'); exception when check_violation then ok := true; end;
  assert ok, 'verified calendar entry requires a source';
  assert (select count(*) from public.species where priority) = 13, '13 priority species seeded';
  assert (select count(*) from public.species_local_names) > 0, 'darija names seeded';
  assert (select count(*) from public.regulations where verification = 'verified') = 0, 'no unverified rule shown as verified';
  raise notice 'OK no rule/calendar entry can be verified without source';
end $$;
select set_config('request.jwt.claim.sub', :'carol', false);
set role authenticated;
do $$ declare ok boolean := false; begin
  begin update public.species set fr_name = 'x' where id = 'loup'; exception when others then ok := true; end;
  assert (select fr_name from public.species where id = 'loup') <> 'x', 'non-editor cannot edit species';
  raise notice 'OK only editors edit reference data';
end $$;
reset role;

-- Protected species (only when VERIFIED) blocks catch publication
update public.species set protection_status = '{"value":"Espèce protégée","verification":"verified","sources":[{"title":"test"}]}' where id = 'merou';
update public.species set legal_min_size = '{"value":{"value":30,"unit":"cm"},"verification":"verified","sources":[{"title":"test"}]}' where id = 'sar';
select set_config('request.jwt.claim.sub', :'carol', false);
set role authenticated;
do $$ declare ok boolean := false; begin
  begin insert into public.posts (author_id, type, species_id) values (auth.uid(), 'catch', 'merou'); exception when others then ok := true; end;
  assert ok, 'verified protected species catch refused';
  ok := false;
  begin insert into public.posts (author_id, type, species_id, catch_size_cm) values (auth.uid(), 'catch', 'sar', 20); exception when others then ok := true; end;
  assert ok, 'below verified legal size refused';
  insert into public.posts (author_id, type, species_id, catch_size_cm) values (auth.uid(), 'catch', 'loup', 20); -- unverified size: allowed
  raise notice 'OK protected species / illegal size guard (verified rules only)';
end $$;
reset role;

-- ===== 10. Observations privacy =====
select set_config('request.jwt.claim.sub', :'carol', false);
set role authenticated;
insert into public.observations (id, author_id, region_id, location_visibility, sea_state, visibility_m, body)
values ('00000000-0000-0000-0000-0000000000d1', :'carol', 'atlantique_nord', 'none', 'slight', 4, 'Eau claire');
insert into public.observation_private_locations values ('00000000-0000-0000-0000-0000000000d1', 34.05, -6.83);
do $$ begin
  assert (select public_lat from public.observations where id = '00000000-0000-0000-0000-0000000000d1') is null, 'no position shared';
  raise notice 'OK observation with "no position" exposes nothing';
end $$;
reset role;

-- ===== 11. Export & delete my account =====
select set_config('request.jwt.claim.sub', :'alice', false);
set role authenticated;
do $$ declare j jsonb; begin
  j := public.export_my_data();
  assert jsonb_array_length(j->'catches') = 1 and jsonb_array_length(j->'spots') = 1 and jsonb_array_length(j->'post_locations') = 1, 'export contains personal data';
  raise notice 'OK data export';
end $$;
reset role;
grant delete on auth.users to authenticated; -- emulate Supabase (function owner has rights there)
select set_config('request.jwt.claim.sub', :'alice', false);
set role authenticated;
select public.delete_my_account();
reset role;
do $$ begin
  assert (select count(*) from public.profiles where username = 'alice') = 0, 'profile deleted';
  assert (select count(*) from public.catches) = 0 and (select count(*) from public.spots) = 0, 'personal data cascaded';
  assert (select count(*) from public.post_private_locations) = 0, 'locations deleted';
  raise notice 'OK account deletion removes personal data';
end $$;


-- ===== 12. Retention =====
insert into public.forecast_cache (key, lat, lon, payload, expires_at) values ('old', 0, 0, '{}', now() - interval '30 days'), ('fresh', 0, 0, '{}', now() + interval '1 hour');
insert into public.notifications (user_id, kind, title, body, read_at, created_at) values (:'bob', 'system', 'x', 'y', now() - interval '100 days', now() - interval '100 days'), (:'bob', 'system', 'x', 'y', null, now());
do $$ declare r jsonb; begin
  r := public.purge_expired_data();
  assert (r->>'forecast_cache')::int = 1 and (select count(*) from public.forecast_cache) = 1, 'expired cache purged';
  assert (r->>'notifications')::int = 1, 'old read notification purged';
  raise notice 'OK retention policy purge';
end $$;
select set_config('request.jwt.claim.sub', :'bob', false);
set role authenticated;
do $$ declare ok boolean := false; begin
  begin perform public.purge_expired_data(); exception when others then ok := true; end;
  assert ok, 'users cannot run purge';
end $$;
reset role;
\echo 'retention: ok'

-- ---------- accounts created by Google / Apple / phone ----------
insert into auth.users (email, raw_user_meta_data) values
 (null, '{"language":"ar"}'),                                              -- phone (SMS OTP), no e-mail
 ('youssef.b@gmail.com', '{"full_name":"Youssef B.","name":"Youssef B."}'), -- Google
 ('x9@privaterelay.appleid.com', '{}');                                     -- Apple, hidden e-mail, no name
do $$ declare p record; begin
  select * into p from public.profiles where language = 'ar' and username like 'pecheur%' limit 1;
  assert found, 'phone account gets a neutral username (never the phone number)';
  assert p.display_name = p.username, 'phone account display name = username';
  select * into p from public.profiles where username = 'youssef.b';
  assert found and p.display_name = 'Youssef B.' and p.language = 'fr', 'google account uses full_name';
  select * into p from public.profiles where username = 'x9';
  assert not found, 'too-short base is replaced';
  raise notice 'OK provider accounts (google/apple/phone)';
end $$;
\echo 'provider accounts: ok'

drop table public._t;
\echo 'rls_tests.sql: all assertions passed'
