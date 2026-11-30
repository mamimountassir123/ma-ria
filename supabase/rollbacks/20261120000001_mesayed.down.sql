-- Annule les migrations 20261120000001_mesayed.sql et 20261120000002_mesayed_storage.sql.
-- Restaure à l'identique les définitions de 20261117000001_core.sql modifiées par Mesayed.
-- ATTENTION : supprime tous les spots, les références de leurs photos et les appâts de référence.
-- Les FICHIERS photo (bucket « media », chemins « <user_id>/spots/... ») ne sont pas supprimés par ce script :
-- listez-les AVANT l'annulation avec  select path from public.fishing_spot_media;
-- puis supprimez-les via l'API Storage (supabase.storage.from('media').remove(paths)) ou le tableau de bord.
-- Usage : psql "$DATABASE_URL" -f supabase/rollbacks/20261120000001_mesayed.down.sql
--         puis supprimer les deux fichiers de migration (ou marquer leur version comme annulée :
--         supabase migration repair --status reverted 20261120000001 20261120000002).
begin;

-- storage (si présent)
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    execute 'drop policy if exists "media read if spot visible" on storage.objects';
  end if;
end $$;

drop function if exists public.season_species_reports(fishing_season, text);
drop function if exists public.fishing_spot_city_counts();
drop function if exists public.search_fishing_spots(text, spot_place_type, spot_technique, text, fishing_season, double precision, double precision, double precision, double precision, timestamptz, uuid, int, boolean, spot_status);
drop function if exists public.review_fishing_spot(uuid, text, text, timestamptz);

-- signalements / modération : retour aux définitions d'origine
delete from public.reports where target_type = 'fishing_spot';
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('post','comment','user','group','message','observation'));

delete from public.moderation_actions where action in ('approve','reject');
alter table public.moderation_actions drop constraint if exists moderation_actions_action_check;
alter table public.moderation_actions add constraint moderation_actions_action_check
  check (action in ('remove','restore','suspend','unsuspend','dismiss_report','warn','role_grant','role_revoke'));

create or replace function public.reports_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  select count(*) into n from public.reports where target_type = new.target_type and target_id = new.target_id and status = 'open';
  if n >= 3 then
    perform set_config('bhar.system', 'on', true);
    if new.target_type = 'post' then update public.posts set needs_review = true, is_removed = true, removed_reason = 'auto_hidden_reports' where id = new.target_id;
    elsif new.target_type = 'comment' then update public.comments set is_removed = true where id = new.target_id;
    elsif new.target_type = 'observation' then update public.observations set is_removed = true where id = new.target_id;
    end if;
    perform set_config('bhar.system', 'off', true);
  end if;
  return new;
end $$;

create or replace function public.moderate(target_type text, target_id uuid, action text, note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  if action in ('remove','restore') then
    if target_type = 'post' then update public.posts set is_removed = (action = 'remove'), removed_reason = note, needs_review = false where id = target_id;
    elsif target_type = 'comment' then update public.comments set is_removed = (action = 'remove') where id = target_id;
    elsif target_type = 'observation' then update public.observations set is_removed = (action = 'remove') where id = target_id;
    elsif target_type = 'message' then update public.messages set is_removed = (action = 'remove') where id = target_id;
    else raise exception 'unsupported target' using errcode = '22023'; end if;
  elsif action in ('suspend','unsuspend') then
    update public.profiles set is_suspended = (action = 'suspend') where id = target_id;
  elsif action <> 'dismiss_report' and action <> 'warn' then
    raise exception 'unsupported action' using errcode = '22023';
  end if;
  update public.reports set status = case when action = 'dismiss_report' then 'dismissed'::report_status else 'resolved'::report_status end,
         resolved_by = auth.uid(), resolved_at = now()
   where reports.target_id = moderate.target_id and status = 'open';
  insert into public.moderation_actions (actor_id, target_type, target_id, action, note) values (auth.uid(), target_type, target_id, action, note);
end $$;

create or replace function public.export_my_data() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'profile', (select to_jsonb(p) from public.profiles p where id = auth.uid()),
    'posts', (select coalesce(jsonb_agg(to_jsonb(p)), '[]') from public.posts p where author_id = auth.uid()),
    'post_locations', (select coalesce(jsonb_agg(to_jsonb(l)), '[]') from public.post_private_locations l join public.posts p on p.id = l.post_id where p.author_id = auth.uid()),
    'comments', (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from public.comments c where author_id = auth.uid()),
    'catches', (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from public.catches c where user_id = auth.uid()),
    'spots', (select coalesce(jsonb_agg(to_jsonb(s)), '[]') from public.spots s where owner_id = auth.uid()),
    'observations', (select coalesce(jsonb_agg(to_jsonb(o)), '[]') from public.observations o where author_id = auth.uid()),
    'alert_rules', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.alert_rules a where user_id = auth.uid()),
    'follows', (select coalesce(jsonb_agg(to_jsonb(f)), '[]') from public.follows f where follower_id = auth.uid() or followee_id = auth.uid()),
    'messages', (select coalesce(jsonb_agg(to_jsonb(m)), '[]') from public.messages m where sender_id = auth.uid()),
    'exported_at', now())
$$;

-- tables (les triggers et politiques partent avec elles)
drop table if exists public.species_baits;
drop table if exists public.fishing_spot_species;
drop table if exists public.fishing_spot_media;
drop table if exists public.fishing_spot_locations;
drop table if exists public.fishing_spots;
drop table if exists public.cities;

drop function if exists public.fishing_spot_children_guard();
drop function if exists public.fishing_spot_location_sync();
drop function if exists public.fishing_spot_locations_guard();
drop function if exists public.fishing_spots_guard();
drop function if exists public.fishing_spot_back_to_review(uuid);
drop function if exists public.is_fishing_spot_author(uuid);
drop function if exists public.can_view_fishing_spot(uuid);
drop function if exists public.km_between(double precision, double precision, double precision, double precision);

drop type if exists fishing_season;
drop type if exists spot_status;
drop type if exists spot_technique;
drop type if exists spot_place_type;

commit;
