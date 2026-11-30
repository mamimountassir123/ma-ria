-- BHAR — Supabase Storage buckets & policies + scheduled alert dispatch.
-- (Supabase-only: uses storage.* and optionally pg_cron / pg_net.)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('media', 'media', false, 52428800, array['image/jpeg','image/png','image/webp','image/heic','video/mp4','video/quicktime']),
  ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Files are stored under "<user_id>/<file>". Only the owner can write/delete.
create policy "media owner write" on storage.objects for insert to authenticated
  with check (bucket_id in ('media','avatars') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media owner update" on storage.objects for update to authenticated
  using (bucket_id in ('media','avatars') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media owner delete" on storage.objects for delete to authenticated
  using (bucket_id in ('media','avatars') and (storage.foldername(name))[1] = auth.uid()::text);
-- Media of a post are readable by whoever can read the post (private bucket → signed URLs)
create policy "media read if post visible" on storage.objects for select to authenticated, anon
  using (
    bucket_id = 'media' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (select 1 from public.post_media m where m.path = storage.objects.name and public.can_view_post_id(m.post_id))
    ));
create policy "avatars public read" on storage.objects for select using (bucket_id = 'avatars');

-- Scheduled alert dispatch every hour (requires pg_cron + pg_net, available on Supabase).
-- Set the secrets first:  select vault.create_secret('<project-url>', 'project_url');
--                         select vault.create_secret('<service-role-or-cron-secret>', 'cron_secret');
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron')
     and exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_cron;
    create extension if not exists pg_net;
    perform cron.schedule('bhar-alerts-hourly', '7 * * * *', $cron$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/alerts-dispatch',
        headers := jsonb_build_object('Content-Type', 'application/json',
                     'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
        body := '{}'::jsonb)
    $cron$);
  end if;
end $$;
