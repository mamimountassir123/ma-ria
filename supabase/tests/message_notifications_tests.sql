-- Lmaria — tests des notifications de messages (migration 20261203000001_message_notifications.sql).
-- SQL pur, exécuté par run-pglite.mjs après team_tests.sql.
reset role;
create or replace function public._as(mail text) returns void language sql security definer as $$
  select set_config('request.jwt.claim.sub', coalesce((select id::text from auth.users where email = mail), ''), false)
$$;
grant execute on function public._as(text) to anon, authenticated;
create table public._mt (k text primary key, v uuid);
grant all on public._mt to anon, authenticated;
select set_config('request.jwt.claim.sub', '', false);
insert into auth.users (email, raw_user_meta_data) values
 ('msg.a@test.ma', '{"username":"msg_a"}'), ('msg.b@test.ma', '{"username":"msg_b"}');

-- Conversation A ↔ B (créée côté serveur pour le test)
do $$ declare c uuid; begin
  insert into public.conversations default values returning id into c;
  insert into public.conversation_members (conversation_id, user_id)
    select c, id from auth.users where email in ('msg.a@test.ma', 'msg.b@test.ma');
  insert into public._mt values ('conv', c);
end $$;

-- 1. A écrit à B → B reçoit une notification, A n'en reçoit pas
select public._as('msg.a@test.ma');
set role authenticated;
insert into public.messages (conversation_id, sender_id, body)
  values ((select v from public._mt where k = 'conv'), auth.uid(), 'Salam, la mer est bonne demain ?');
reset role;
do $$ declare a uuid := (select id from auth.users where email = 'msg.a@test.ma'); b uuid := (select id from auth.users where email = 'msg.b@test.ma'); n record; begin
  assert (select count(*) = 1 from public.notifications where user_id = b and kind = 'social'), 'recipient notified once';
  assert (select count(*) = 0 from public.notifications where user_id = a and kind = 'social'), 'sender not notified';
  select * into n from public.notifications where user_id = b and kind = 'social';
  assert n.title like '%msg_a%', 'title = sender name';
  assert n.body = 'Salam, la mer est bonne demain ?', 'body = message preview';
  assert n.data->>'type' = 'message' and (n.data->>'conversation_id')::uuid = (select v from public._mt where k = 'conv'), 'data points to the conversation';
  raise notice 'OK destinataire notifié, expéditeur non';
end $$;

-- 2. Le destinataire lit sa notification ; l'expéditeur ne peut pas la lire
select public._as('msg.b@test.ma');
set role authenticated;
do $$ begin
  assert (select count(*) = 1 from public.notifications where kind = 'social'), 'recipient reads own notification';
  raise notice 'OK notification lisible par le destinataire';
end $$;
select public._as('msg.a@test.ma');
do $$ begin
  assert (select count(*) = 0 from public.notifications where kind = 'social'), 'sender cannot read recipient notification';
  raise notice 'OK notification privée';
end $$;

-- 3. Un message trop long est coupé à 140 caractères dans la notification
insert into public.messages (conversation_id, sender_id, body)
  values ((select v from public._mt where k = 'conv'), auth.uid(), repeat('x', 500));
reset role;
do $$ begin
  assert (select max(char_length(body)) = 140 from public.notifications where kind = 'social'), 'preview truncated';
  raise notice 'OK aperçu limité à 140 caractères';
end $$;

-- 4. Les fonctions des déclencheurs ne sont pas appelables par les clients
do $$ begin
  assert not has_function_privilege('authenticated', 'public.notify_new_message()', 'execute'), 'trigger fn not callable';
  raise notice 'OK fonction non exposée';
end $$;

reset role;
drop table public._mt;
drop function public._as(text);
select 'message_notifications_tests.sql: all assertions passed' as result;
