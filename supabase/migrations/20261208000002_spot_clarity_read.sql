-- Correctif : les colonnes de l'indice de clarté (20261130000001) n'étaient pas lisibles.
-- fishing_spots est lue colonne par colonne (reviewed_by reste caché) : sans ce droit, la fiche d'un spot
-- échouait avec « permission denied for table fishing_spots ».
grant select (depth_m, shore_facing_deg, near_river) on public.fishing_spots to anon, authenticated;
