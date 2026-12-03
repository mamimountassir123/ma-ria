-- Lmaria — notification quand un membre reçoit un message privé (03/12/2026).
-- Avant : aucun code ne créait de notification pour les messages (ni dans l'app, ni en push).
--
-- 1. Après chaque message : une notification « social » dans l'app pour chaque autre membre de la
--    conversation (sauf blocage), dédoublonnée par message.
-- 2. Avant l'insertion d'une notification « social » : envoi du push Expo aux téléphones du
--    destinataire via pg_net (asynchrone ; un échec du push n'empêche jamais l'envoi du message).
--    Seulement si l'extension pg_net existe (Supabase) ; ignoré ailleurs (tests PGlite).
-- Annulation : supabase/rollbacks/20261203000001_message_notifications.down.sql

create or replace function public.notify_new_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare sender_name text; r record;
begin
  if new.is_removed then return new; end if;
  select coalesce(nullif(trim(display_name), ''), username) into sender_name from public.profiles where id = new.sender_id;
  for r in
    select cm.user_id from public.conversation_members cm
    where cm.conversation_id = new.conversation_id and cm.user_id <> new.sender_id
  loop
    if public.is_blocked_between(r.user_id, new.sender_id) then continue; end if;
    insert into public.notifications (user_id, kind, title, body, data, dedup_key)
    values (
      r.user_id, 'social', '✉️ ' || coalesce(sender_name, '?'), left(new.body, 140),
      jsonb_build_object('type', 'message', 'conversation_id', new.conversation_id, 'message_id', new.id, 'sender_id', new.sender_id),
      'msg:' || new.id::text
    )
    on conflict (user_id, dedup_key) do nothing;
  end loop;
  return new;
end $$;

drop trigger if exists messages_notify on public.messages;
create trigger messages_notify after insert on public.messages
  for each row execute function public.notify_new_message();
revoke execute on function public.notify_new_message() from public, anon, authenticated;

do $do$ begin
  if exists (select 1 from pg_extension where extname = 'pg_net') then
    create or replace function public.push_social_notification() returns trigger
    language plpgsql security definer set search_path = public as $fn$
    declare msgs jsonb;
    begin
      if new.kind <> 'social' or new.push_sent_at is not null then return new; end if;
      select jsonb_agg(jsonb_build_object(
               'to', token, 'title', new.title, 'body', new.body, 'data', new.data,
               'sound', 'default', 'channelId', 'default', 'priority', 'high'))
        into msgs
        from public.push_tokens where user_id = new.user_id and platform <> 'web';
      if msgs is null then return new; end if;
      begin
        perform net.http_post(
          url := 'https://exp.host/--/api/v2/push/send',
          body := msgs,
          headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json'));
        new.push_sent_at := now();
      exception when others then
        -- the in-app notification is still created; the push is only lost
        raise warning 'push not queued: %', sqlerrm;
      end;
      return new;
    end $fn$;
    drop trigger if exists notifications_push_social on public.notifications;
    create trigger notifications_push_social before insert on public.notifications
      for each row execute function public.push_social_notification();
    revoke execute on function public.push_social_notification() from public, anon, authenticated;
  end if;
end $do$;
