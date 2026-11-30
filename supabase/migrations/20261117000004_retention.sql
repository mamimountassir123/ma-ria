-- BHAR — data retention policy (personal data minimisation)
-- forecast_cache: entries expired for more than 7 days
-- notifications: read notifications older than 90 days, any notification older than 180 days
-- push_tokens: tokens not seen for 180 days
-- moderation: closed reports older than 2 years (audit trail in moderation_actions is kept)
create or replace function public.purge_expired_data() returns jsonb
language plpgsql security definer set search_path = public as $$
declare a int; b int; c int; d int;
begin
  delete from public.forecast_cache where expires_at < now() - interval '7 days'; get diagnostics a = row_count;
  delete from public.notifications where (read_at is not null and created_at < now() - interval '90 days') or created_at < now() - interval '180 days'; get diagnostics b = row_count;
  delete from public.push_tokens where last_seen_at < now() - interval '180 days'; get diagnostics c = row_count;
  delete from public.reports where status <> 'open' and created_at < now() - interval '2 years'; get diagnostics d = row_count;
  return jsonb_build_object('forecast_cache', a, 'notifications', b, 'push_tokens', c, 'reports', d, 'at', now());
end $$;
revoke execute on function public.purge_expired_data() from public, anon, authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('bhar-retention-daily', '23 3 * * *', 'select public.purge_expired_data()');
  end if;
end $$;
