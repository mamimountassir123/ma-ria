-- BHAR — tests des comptes « équipe Lmaria » (migration 20261125000001_team_profiles.sql).
-- SQL pur, exécuté par run-pglite.mjs après mesayed_tests.sql.
reset role;
create or replace function public._as(mail text) returns void language sql security definer as $$
  select set_config('request.jwt.claim.sub', coalesce((select id::text from auth.users where email = mail), ''), false)
$$;
grant execute on function public._as(text) to anon, authenticated;
create table public._mt (k text primary key, v uuid);
grant all on public._mt to anon, authenticated;
select set_config('request.jwt.claim.sub', '', false);
insert into auth.users (email, raw_user_meta_data) values
 ('team@test.ma', '{"username":"lmaria.test"}'), ('user@test.ma', '{"username":"simple_user"}');

-- 1. Un utilisateur ne peut pas se donner le badge équipe
select public._as('user@test.ma');
set role authenticated;
do $$ begin
  update public.profiles set is_team = true, display_name = 'Faux' where id = auth.uid();
  assert (select not is_team from public.profiles where id = auth.uid()), 'user cannot set is_team';
  assert (select display_name = 'Faux' from public.profiles where id = auth.uid()), 'other fields still editable';
  raise notice 'OK is_team non modifiable par un utilisateur';
end $$;

-- 2. Appel serveur (clé service, auth.uid() nul) : badge + publication dans un groupe
reset role;
select set_config('request.jwt.claim.sub', '', false);
do $$ declare tid uuid := (select id from auth.users where email = 'team@test.ma'); gid uuid; begin
  update public.profiles set is_team = true where id = tid;
  assert (select is_team from public.profiles where id = tid), 'server can set is_team';
  insert into public.groups (slug, name, kind, technique, created_by) values ('test-equipe', 'Groupe test', 'technique', 'surfcasting', tid) returning id into gid;
  insert into public.posts (author_id, body, group_id, species_id) values (tid, 'نهار زوين', gid, 'sar');
  assert (select count(*) = 1 from public.posts where group_id = gid), 'server post in group';
  insert into public._mt values ('team_group', gid);
  raise notice 'OK compte équipe et publication serveur dans un groupe';
end $$;

-- 3. Un utilisateur connecté non membre ne peut toujours pas publier dans le groupe
select public._as('user@test.ma');
set role authenticated;
do $$ declare ok boolean := false; begin
  begin
    insert into public.posts (author_id, body, group_id) values (auth.uid(), 'x', (select v from public._mt where k = 'team_group'));
  exception when others then ok := true; end;
  assert ok, 'non-member still blocked';
  raise notice 'OK non-membre toujours refusé';
end $$;
reset role;
drop table public._mt;
drop function public._as(text);
select 'team_tests.sql: all assertions passed' as result;
