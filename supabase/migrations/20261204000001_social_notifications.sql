-- Lmaria — notifications pour toute l'activité sociale (04/12/2026).
-- Avant : seuls les messages privés créaient une notification (20261203000001).
-- Maintenant, une notification « social » dans l'app (et donc un push Expo, via le déclencheur
-- notifications_push_social déjà en place) est créée quand :
--   • quelqu'un commente votre publication ;
--   • quelqu'un répond à votre commentaire ;
--   • quelqu'un réagit à votre publication (une seule fois par personne et par publication) ;
--   • quelqu'un vous suit, ou demande à vous suivre (compte privé) ;
--   • votre demande d'abonnement est acceptée ;
--   • un membre publie dans un groupe dont vous êtes membre actif ;
--   • quelqu'un demande à rejoindre un groupe que vous gérez (propriétaire / modérateur).
-- Jamais : à soi-même, entre membres bloqués, pour un contenu retiré ou une publication programmée.
-- Le texte est écrit dans la langue du destinataire (profiles.language : fr, ar, en, dar).
-- Annulation : supabase/rollbacks/20261204000001_social_notifications.down.sql

create or replace function public.notif_phrase(lang text, k text) returns text
language sql immutable set search_path = public as $$
  select case coalesce(lang, 'fr')
    when 'ar' then case k
      when 'comment' then 'علّق على منشورك'
      when 'reply' then 'ردّ على تعليقك'
      when 'reaction' then 'تفاعل مع منشورك'
      when 'follow' then 'بدأ متابعتك'
      when 'follow_request' then 'يطلب متابعتك'
      when 'follow_accepted' then 'قبل طلب متابعتك'
      when 'group_post' then 'نشر في'
      when 'group_request' then 'يطلب الانضمام إلى' end
    when 'dar' then case k
      when 'comment' then 'علّق على البوست ديالك'
      when 'reply' then 'جاوب على التعليق ديالك'
      when 'reaction' then 'تفاعل مع البوست ديالك'
      when 'follow' then 'بدا كيتابعك'
      when 'follow_request' then 'بغا يتابعك'
      when 'follow_accepted' then 'قبل الطلب ديالك'
      when 'group_post' then 'نشر ف'
      when 'group_request' then 'بغا يدخل ل' end
    when 'en' then case k
      when 'comment' then 'commented on your post'
      when 'reply' then 'replied to your comment'
      when 'reaction' then 'reacted to your post'
      when 'follow' then 'started following you'
      when 'follow_request' then 'wants to follow you'
      when 'follow_accepted' then 'accepted your follow request'
      when 'group_post' then 'posted in'
      when 'group_request' then 'wants to join' end
    else case k
      when 'comment' then 'a commenté votre publication'
      when 'reply' then 'a répondu à votre commentaire'
      when 'reaction' then 'a réagi à votre publication'
      when 'follow' then 'vous suit'
      when 'follow_request' then 'demande à vous suivre'
      when 'follow_accepted' then 'a accepté votre demande'
      when 'group_post' then 'a publié dans'
      when 'group_request' then 'demande à rejoindre' end
  end
$$;

/** Crée une notification sociale pour `recipient` (sauf soi-même, blocage, ou destinataire absent). */
create or replace function public.notify_social(recipient uuid, actor uuid, k text, icon text, extra text, preview text, payload jsonb, dedup text)
returns void language plpgsql security definer set search_path = public as $$
declare actor_name text; lang text;
begin
  if recipient is null or actor is null or recipient = actor then return; end if;
  if public.is_blocked_between(recipient, actor) then return; end if;
  select language into lang from public.profiles where id = recipient;
  if not found then return; end if;
  select coalesce(nullif(trim(display_name), ''), username) into actor_name from public.profiles where id = actor;
  insert into public.notifications (user_id, kind, title, body, data, dedup_key)
  values (
    recipient, 'social',
    left(icon || ' ' || coalesce(actor_name, '?') || ' ' || public.notif_phrase(lang, k) || coalesce(' ' || nullif(extra, ''), ''), 200),
    coalesce(left(nullif(trim(preview), ''), 140), ''),
    payload || jsonb_build_object('type', k, 'actor_id', actor),
    dedup
  )
  on conflict (user_id, dedup_key) do nothing;
end $$;

-- 1. Commentaires et réponses
create or replace function public.notify_new_comment() returns trigger
language plpgsql security definer set search_path = public as $$
declare post_author uuid; parent_author uuid; d jsonb;
begin
  if new.is_removed then return new; end if;
  select author_id into post_author from public.posts where id = new.post_id;
  d := jsonb_build_object('postId', new.post_id, 'post_id', new.post_id, 'comment_id', new.id);
  perform public.notify_social(post_author, new.author_id, 'comment', '💬', null, new.body, d, 'comment:' || new.id::text);
  if new.parent_id is not null then
    select author_id into parent_author from public.comments where id = new.parent_id;
    if parent_author is distinct from post_author then
      perform public.notify_social(parent_author, new.author_id, 'reply', '↩️', null, new.body, d, 'reply:' || new.id::text);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists comments_notify on public.comments;
create trigger comments_notify after insert on public.comments for each row execute function public.notify_new_comment();

-- 2. Réactions (dédoublonné par personne et publication : retirer / remettre ne renvoie rien)
create or replace function public.notify_new_reaction() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record;
begin
  select author_id, body into p from public.posts where id = new.post_id;
  perform public.notify_social(p.author_id, new.user_id, 'reaction',
    case new.kind when 'fish' then '🐟' when 'useful' then '💡' when 'respect' then '🤝' else '👍' end,
    null, p.body, jsonb_build_object('postId', new.post_id, 'post_id', new.post_id),
    'react:' || new.post_id::text || ':' || new.user_id::text);
  return new;
end $$;
drop trigger if exists reactions_notify on public.reactions;
create trigger reactions_notify after insert on public.reactions for each row execute function public.notify_new_reaction();

-- 3. Abonnements : nouvel abonné / demande ; demande acceptée
create or replace function public.notify_follow() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.notify_social(new.followee_id, new.follower_id,
      case when new.status = 'pending' then 'follow_request' else 'follow' end, '👤', null, null,
      jsonb_build_object('user_id', new.follower_id), 'follow:' || new.follower_id::text);
  elsif old.status = 'pending' and new.status = 'accepted' then
    perform public.notify_social(new.follower_id, new.followee_id, 'follow_accepted', '✅', null, null,
      jsonb_build_object('user_id', new.followee_id), 'follow_ok:' || new.followee_id::text);
  end if;
  return new;
end $$;
drop trigger if exists follows_notify on public.follows;
create trigger follows_notify after insert or update of status on public.follows for each row execute function public.notify_follow();

-- 4. Nouvelle publication dans un groupe → membres actifs du groupe
create or replace function public.notify_group_post() returns trigger
language plpgsql security definer set search_path = public as $$
declare gname text; r record;
begin
  if new.group_id is null or new.is_removed or new.publish_at > now() then return new; end if;
  select name into gname from public.groups where id = new.group_id;
  for r in select user_id from public.group_members
           where group_id = new.group_id and status = 'active' and user_id <> new.author_id loop
    perform public.notify_social(r.user_id, new.author_id, 'group_post', '👥', gname, new.body,
      jsonb_build_object('postId', new.id, 'post_id', new.id, 'group_id', new.group_id), 'gpost:' || new.id::text);
  end loop;
  return new;
end $$;
drop trigger if exists posts_notify_group on public.posts;
create trigger posts_notify_group after insert on public.posts for each row execute function public.notify_group_post();

-- 5. Demande pour rejoindre un groupe privé → propriétaire et modérateurs
create or replace function public.notify_group_request() returns trigger
language plpgsql security definer set search_path = public as $$
declare gname text; r record;
begin
  if new.status <> 'pending' then return new; end if;
  select name into gname from public.groups where id = new.group_id;
  for r in select user_id from public.group_members
           where group_id = new.group_id and status = 'active' and role in ('owner', 'moderator') loop
    perform public.notify_social(r.user_id, new.user_id, 'group_request', '🙋', gname, null,
      jsonb_build_object('group_id', new.group_id), 'gjoin:' || new.group_id::text || ':' || new.user_id::text);
  end loop;
  return new;
end $$;
drop trigger if exists group_members_notify on public.group_members;
create trigger group_members_notify after insert on public.group_members for each row execute function public.notify_group_request();

revoke execute on function public.notify_social(uuid, uuid, text, text, text, text, jsonb, text) from public, anon, authenticated;
revoke execute on function public.notify_new_comment() from public, anon, authenticated;
revoke execute on function public.notify_new_reaction() from public, anon, authenticated;
revoke execute on function public.notify_follow() from public, anon, authenticated;
revoke execute on function public.notify_group_post() from public, anon, authenticated;
revoke execute on function public.notify_group_request() from public, anon, authenticated;
