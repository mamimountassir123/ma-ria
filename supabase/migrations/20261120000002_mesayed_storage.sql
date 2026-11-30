-- BHAR — Mesayed : lecture des photos de spots (Supabase uniquement : schéma storage).
-- Les photos sont rangées dans le bucket privé « media » sous "<user_id>/spots/<uuid>.<ext>" ;
-- l'écriture reste réservée au propriétaire du dossier (politique « media owner write » existante).
-- Réversible : supabase/rollbacks/20261120000001_mesayed.down.sql (section storage).
create policy "media read if spot visible" on storage.objects for select to authenticated, anon
  using (
    bucket_id = 'media'
    and exists (select 1 from public.fishing_spot_media m where m.path = storage.objects.name and public.can_view_fishing_spot(m.spot_id))
  );
