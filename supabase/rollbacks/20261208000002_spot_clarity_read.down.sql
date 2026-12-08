-- Annule 20261208000002_spot_clarity_read.
revoke select (depth_m, shore_facing_deg, near_river) on public.fishing_spots from anon, authenticated;
