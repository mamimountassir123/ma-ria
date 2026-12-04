-- Lmaria — tests des notifications sociales (migration 20261204000001_social_notifications.sql).
-- SQL pur, exécuté par run-pglite.mjs après message_notifications_tests.sql.
reset role;
create or replace function public._as(mail text) returns void language sql security definer as $$
  select set_config('request.jwt.claim.sub', coalesce((select id::text from auth.users where email = mail), ''), false)
$$;
grant execute on function public._as(text) to anon, authenticated;
create or replace function public._uid(mail text) returns uuid language sql security definer as $$
  select id from auth.users where email = mail
$$;
grant execute on function public._uid(text) to anon, authenticated;
create or replace function public._n(mail text, typ text) returns int language sql security definer as $$
  select count(*)::int from public.notifications where user_id = public._uid(mail) and kind = 'social' and data->>'type' = typ
$$;
create table public._st (k text primary key, v uuid);
grant all on public._st to anon, authenticated;
select set_config('request.jwt.claim.sub', '', false);
insert into auth.users (email, raw_user_meta_data) values
 ('soc.a@test.ma', '{"username":"soc_a"}'), ('soc.b@test.ma', '{"username":"soc_b"}'),
 ('soc.c@test.ma', '{"username":"soc_c"}'), ('soc.p@test.ma', '{"username":"soc_p"}');
update public.profiles set language = 'ar' where id = public._uid('soc.b@test.ma');
update public.profiles set is_private = true where id = public._uid('soc.p@test.ma');

-- 1. A publie ; B commente → A notifié (pas B) ; C répond à B → B et A notifiés
select public._as('soc.a@test.ma');
set role authenticated;
do $$ declare p uuid; begin
  insert into public.posts (author_id, body) values (auth.uid(), 'Belle sortie à Salé') returning id into p;
  insert into public._st values ('post', p);
end $$;
select public._as('soc.b@test.ma');
do $$ declare c uuid; begin
  insert into public.comments (post_id, author_id, body) values ((select v from public._st where k = 'post'), auth.uid(), 'Bravo !') returning id into c;
  insert into public._st values ('comment', c);
end $$;
select public._as('soc.c@test.ma');
insert into public.comments (post_id, author_id, parent_id, body)
  values ((select v from public._st where k = 'post'), auth.uid(), (select v from public._st where k = 'comment'), 'Moi aussi');
reset role;
do $$ declare n record; begin
  assert public._n('soc.a@test.ma', 'comment') = 2, 'post author notified for each comment';
  assert public._n('soc.b@test.ma', 'comment') = 0, 'commenter not notified of own comment';
  assert public._n('soc.b@test.ma', 'reply') = 1, 'parent comment author notified of reply';
  select * into n from public.notifications where user_id = public._uid('soc.a@test.ma') and data->>'type' = 'comment' order by created_at limit 1;
  assert n.title like '%soc_b%a commenté votre publication%', 'french title with actor name: ' || n.title;
  assert n.body = 'Bravo !', 'body = comment preview';
  assert (n.data->>'postId')::uuid = (select v from public._st where k = 'post'), 'data points to the post';
  select * into n from public.notifications where user_id = public._uid('soc.b@test.ma') and data->>'type' = 'reply';
  assert n.title like '%ردّ على تعليقك%', 'arabic title for arabic recipient: ' || n.title;
  raise notice 'OK commentaires et réponses';
end $$;

-- 2. Réaction : A notifié une seule fois même si B retire puis remet sa réaction
select public._as('soc.b@test.ma');
set role authenticated;
insert into public.reactions (post_id, user_id, kind) values ((select v from public._st where k = 'post'), auth.uid(), 'fish');
delete from public.reactions where user_id = auth.uid();
insert into public.reactions (post_id, user_id, kind) values ((select v from public._st where k = 'post'), auth.uid(), 'like');
-- A réagit à son propre post → rien
select public._as('soc.a@test.ma');
insert into public.reactions (post_id, user_id) values ((select v from public._st where k = 'post'), auth.uid());
reset role;
do $$ begin
  assert public._n('soc.a@test.ma', 'reaction') = 1, 'one reaction notification per person and post';
  raise notice 'OK réactions dédoublonnées, pas de notification à soi-même';
end $$;

-- 3. Abonnements : public → « vous suit » ; privé → demande, puis acceptation → notifie le demandeur
select public._as('soc.c@test.ma');
set role authenticated;
insert into public.follows (follower_id, followee_id) values (auth.uid(), public._uid('soc.a@test.ma'));
insert into public.follows (follower_id, followee_id) values (auth.uid(), public._uid('soc.p@test.ma'));
select public._as('soc.p@test.ma');
update public.follows set status = 'accepted' where follower_id = public._uid('soc.c@test.ma') and followee_id = auth.uid();
reset role;
do $$ begin
  assert public._n('soc.a@test.ma', 'follow') = 1, 'new follower notified';
  assert public._n('soc.p@test.ma', 'follow_request') = 1, 'private account gets a follow request';
  assert public._n('soc.c@test.ma', 'follow_accepted') = 1, 'requester told the request was accepted';
  raise notice 'OK abonnements';
end $$;

-- 4. Groupe : publication → membres actifs (pas l'auteur) ; groupe privé → demande aux gérants
select public._as('soc.a@test.ma');
set role authenticated;
do $$ declare g uuid; begin
  insert into public.groups (slug, name, kind, created_by) values ('soc-test-groupe', 'Surfcasting Salé', 'city', auth.uid()) returning id into g;
  insert into public._st values ('group', g);
end $$;
-- groupe privé créé côté serveur (RETURNING d'un groupe privé n'est pas lisible avant l'ajout du propriétaire)
reset role;
do $$ declare g uuid; begin
  insert into public.groups (slug, name, kind, created_by, is_private) values ('soc-test-prive', 'Groupe privé', 'city', public._uid('soc.a@test.ma'), true) returning id into g;
  insert into public._st values ('pgroup', g);
end $$;
set role authenticated;
select public._as('soc.b@test.ma');
insert into public.group_members (group_id, user_id) values ((select v from public._st where k = 'group'), auth.uid());
insert into public.group_members (group_id, user_id) values ((select v from public._st where k = 'pgroup'), auth.uid());
insert into public.posts (author_id, body, group_id) values (auth.uid(), 'Sortie samedi ?', (select v from public._st where k = 'group'));
reset role;
do $$ begin
  assert public._n('soc.a@test.ma', 'group_post') = 1, 'group member (owner) notified of new post';
  assert public._n('soc.b@test.ma', 'group_post') = 0, 'author not notified';
  assert public._n('soc.a@test.ma', 'group_request') = 1, 'owner notified of join request to private group';
  assert (select title like '%Groupe privé%' from public.notifications where user_id = public._uid('soc.a@test.ma') and data->>'type' = 'group_request'), 'group name in title';
  raise notice 'OK groupes';
end $$;

-- 5. Blocage : aucune notification entre membres bloqués
insert into public.blocks (blocker_id, blocked_id) values (public._uid('soc.a@test.ma'), public._uid('soc.c@test.ma'));
do $$ declare before int := public._n('soc.a@test.ma', 'comment'); begin
  perform public.notify_social(public._uid('soc.a@test.ma'), public._uid('soc.c@test.ma'), 'comment', '💬', null, 'x', '{}', 'blocked-test');
  assert public._n('soc.a@test.ma', 'comment') = before, 'no notification between blocked members';
  raise notice 'OK blocage respecté';
end $$;

-- 6. Les fonctions ne sont pas appelables par les clients
do $$ begin
  assert not has_function_privilege('authenticated', 'public.notify_social(uuid, uuid, text, text, text, text, jsonb, text)', 'execute'), 'notify_social not callable';
  assert not has_function_privilege('authenticated', 'public.notify_new_comment()', 'execute'), 'trigger fn not callable';
  raise notice 'OK fonctions non exposées';
end $$;

reset role;
drop table public._st;
drop function public._n(text, text);
drop function public._uid(text);
drop function public._as(text);
select 'social_notifications_tests.sql: all assertions passed' as result;
