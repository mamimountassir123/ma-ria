-- Annule 20261204000001_social_notifications.sql (les notifications déjà créées restent ; elles
-- sont purgées par purge_expired_data()).
drop trigger if exists comments_notify on public.comments;
drop trigger if exists reactions_notify on public.reactions;
drop trigger if exists follows_notify on public.follows;
drop trigger if exists posts_notify_group on public.posts;
drop trigger if exists group_members_notify on public.group_members;
drop function if exists public.notify_new_comment();
drop function if exists public.notify_new_reaction();
drop function if exists public.notify_follow();
drop function if exists public.notify_group_post();
drop function if exists public.notify_group_request();
drop function if exists public.notify_social(uuid, uuid, text, text, text, text, jsonb, text);
drop function if exists public.notif_phrase(text, text);
