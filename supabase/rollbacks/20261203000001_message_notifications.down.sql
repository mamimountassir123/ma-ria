-- Annule 20261203000001_message_notifications.sql (les notifications déjà créées restent ; elles
-- sont purgées par purge_expired_data()).
drop trigger if exists messages_notify on public.messages;
drop function if exists public.notify_new_message();
drop trigger if exists notifications_push_social on public.notifications;
drop function if exists public.push_social_notification();
