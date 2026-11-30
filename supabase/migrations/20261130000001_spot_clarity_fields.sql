-- BHAR — Indice de clarté de l'eau (estimation calculée, voir packages/core/src/clarity.ts).
-- Champs facultatifs des spots utilisés par le calcul. Absents → null : le calcul utilise une
-- profondeur par défaut / ignore le vent mer-terre ou la pluie, et réduit la confiance affichée.
-- Bornes IDENTIQUES à SPOT_LIMITS (packages/core/src/spots.ts).

alter table public.fishing_spots
  add column if not exists depth_m numeric(4,1)
    check (depth_m is null or depth_m between 0.5 and 60),
  -- Direction vers le large (azimut en degrés, 0 = nord, 90 = est).
  add column if not exists shore_facing_deg smallint
    check (shore_facing_deg is null or shore_facing_deg between 0 and 359),
  -- Spot proche d'un oued ou d'une embouchure (eau plus trouble après la pluie).
  add column if not exists near_river boolean;

comment on column public.fishing_spots.depth_m is 'Profondeur typique du spot (m), saisie par l''auteur. Sert à l''indice de clarté calculé.';
comment on column public.fishing_spots.shore_facing_deg is 'Orientation de la côte : direction vers le large (°). Sert à distinguer vent de mer / vent de terre.';
comment on column public.fishing_spots.near_river is 'Spot proche d''un oued / d''une embouchure.';
