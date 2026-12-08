/**
 * Mesayed — spots de pêche communautaires. Logique partagée app ↔ serveur (aucune dépendance).
 * Les limites ci-dessous sont IDENTIQUES aux contraintes SQL de 20261120000001_mesayed.sql :
 * la validation client sert au confort de saisie, la validation serveur fait foi.
 */
import { PLACES, type Place } from './places.ts';

export type SpotPlaceType = 'beach' | 'rocks' | 'jetty' | 'port' | 'cliff' | 'estuary' | 'other';
export type SpotTechnique = 'rod' | 'surfcasting' | 'spinning' | 'ghtis' | 'other';
export type SpotStatus = 'pending' | 'published' | 'rejected';
export type FishingSeason = 'winter' | 'spring' | 'summer' | 'autumn';
export type SpotLocationVisibility = 'exact' | 'approximate';

export const SPOT_PLACE_TYPES: SpotPlaceType[] = ['beach', 'rocks', 'jetty', 'port', 'cliff', 'estuary', 'other'];
export const SPOT_TECHNIQUES: SpotTechnique[] = ['rod', 'surfcasting', 'spinning', 'ghtis', 'other'];
export const SEASONS: FishingSeason[] = ['winter', 'spring', 'summer', 'autumn'];

export const SPOT_LIMITS = {
  nameMin: 3, nameMax: 80, descriptionMax: 2000, accessMax: 1000, dangersMax: 1000, bestTimeMax: 500,
  techniquesMax: 5, speciesMax: 15, baitsMax: 200, baitNoteMax: 500, photosMax: 6, maxKmFromCity: 60,
  // côtes couvertes (Méditerranée → Dakhla), même cadre que la contrainte SQL
  // indice de clarté (20261130000001_spot_clarity_fields.sql)
  depthMin: 0.5, depthMax: 60,
  latMin: 20.5, latMax: 36.2, lonMin: -17.5, lonMax: -0.9,
} as const;

/** Saisons météorologiques (convention de calendrier, pas une donnée biologique). */
export const SEASON_MONTHS: Record<FishingSeason, number[]> = {
  winter: [12, 1, 2], spring: [3, 4, 5], summer: [6, 7, 8], autumn: [9, 10, 11],
};

export function seasonOfMonth(month: number): FishingSeason {
  return (SEASONS.find((s) => SEASON_MONTHS[s].includes(month)) ?? 'winter');
}

/** Saison en heure locale (Maroc : UTC+1 par défaut). */
export function currentSeason(date: Date = new Date(), utcOffsetSeconds = 3600): FishingSeason {
  return seasonOfMonth(new Date(date.getTime() + utcOffsetSeconds * 1000).getUTCMonth() + 1);
}

export function kmBetween(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

export const spotCities = (): Place[] => PLACES;
export const cityById = (id: string) => PLACES.find((p) => p.id === id) ?? null;
/** Villes des mesayed triées de la plus proche à la plus loin d'un point (position ou lieu choisi), avec la distance en km. */
export function citiesByDistance(lat: number, lon: number): (Place & { km: number })[] {
  return PLACES.map((p) => ({ ...p, km: Math.round(kmBetween(lat, lon, p.lat, p.lon)) })).sort((a, b) => a.km - b.km);
}

export interface SpotSpeciesInput { species_id: string; seasons: FishingSeason[]; baits?: string | null; bait_note?: string | null }

export interface SpotInput {
  name: string;
  city_id: string;
  place_type: SpotPlaceType | null;
  techniques: SpotTechnique[];
  description?: string | null;
  access_info?: string | null;
  dangers?: string | null;
  best_time?: string | null;
  location: { lat: number; lon: number } | null;
  location_visibility: SpotLocationVisibility;
  species: SpotSpeciesInput[];
  /** Profondeur typique (m), facultative. */
  depth_m?: number | null;
  /** Direction vers le large (°), facultative. */
  shore_facing_deg?: number | null;
  near_river?: boolean | null;
  photoCount?: number;
}

/** Renvoie les clés i18n des erreurs (liste vide = valide). */
export function validateSpot(s: SpotInput): string[] {
  const L = SPOT_LIMITS;
  const e: string[] = [];
  const name = s.name.trim();
  if (name.length < L.nameMin || name.length > L.nameMax) e.push('spots.err.name');
  const city = cityById(s.city_id);
  if (!city) e.push('spots.err.city');
  if (!s.place_type || !SPOT_PLACE_TYPES.includes(s.place_type)) e.push('spots.err.place_type');
  if (s.techniques.length < 1 || s.techniques.length > L.techniquesMax || s.techniques.some((x) => !SPOT_TECHNIQUES.includes(x))) e.push('spots.err.techniques');
  const long = (v: string | null | undefined, max: number) => (v ?? '').trim().length > max;
  if (long(s.description, L.descriptionMax) || long(s.access_info, L.accessMax) || long(s.dangers, L.dangersMax) || long(s.best_time, L.bestTimeMax)) e.push('spots.err.too_long');
  if (!s.location) e.push('spots.err.location');
  else {
    const { lat, lon } = s.location;
    if (!(lat >= L.latMin && lat <= L.latMax && lon >= L.lonMin && lon <= L.lonMax)) e.push('spots.err.outside');
    else if (city && kmBetween(lat, lon, city.lat, city.lon) > L.maxKmFromCity) e.push('spots.err.too_far');
  }
  if (s.species.length > L.speciesMax || s.species.some((x) => x.seasons.length < 1 || x.seasons.length > 4)) e.push('spots.err.species_seasons');
  if (s.species.some((x) => long(x.baits, L.baitsMax) || long(x.bait_note, L.baitNoteMax))) e.push('spots.err.too_long');
  if (s.depth_m != null && !(s.depth_m >= L.depthMin && s.depth_m <= L.depthMax)) e.push('spots.err.depth');
  if (s.shore_facing_deg != null && !(Number.isInteger(s.shore_facing_deg) && s.shore_facing_deg >= 0 && s.shore_facing_deg <= 359)) e.push('spots.err.shore_facing');
  if ((s.photoCount ?? 0) > L.photosMax) e.push('spots.err.photos');
  return Array.from(new Set(e));
}

export interface SpotFilters {
  city_id?: string | null;
  place_type?: SpotPlaceType | null;
  technique?: SpotTechnique | null;
  species_id?: string | null;
  season?: FishingSeason | null;
  /** Texte cherché dans le nom du spot (insensible à la casse ; même règle que search_fishing_spots). */
  q?: string | null;
}
export interface BBox { minLat: number; minLon: number; maxLat: number; maxLon: number }

/** Même sémantique que la RPC search_fishing_spots (utilisée par le mode démo). */
export function matchesSpot(
  s: { name?: string; city_id: string; place_type: SpotPlaceType; techniques: SpotTechnique[]; public_lat: number | null; public_lon: number | null; species: { species_id: string; seasons: FishingSeason[] }[] },
  f: SpotFilters, bbox?: BBox | null,
): boolean {
  if (f.city_id && s.city_id !== f.city_id) return false;
  const q = f.q?.trim().toLowerCase();
  if (q && !(s.name ?? '').toLowerCase().includes(q)) return false;
  if (f.place_type && s.place_type !== f.place_type) return false;
  if (f.technique && !s.techniques.includes(f.technique)) return false;
  if (f.species_id || f.season) {
    if (!s.species.some((x) => (!f.species_id || x.species_id === f.species_id) && (!f.season || x.seasons.includes(f.season)))) return false;
  }
  if (bbox) {
    if (s.public_lat === null || s.public_lon === null) return false;
    if (s.public_lat < bbox.minLat || s.public_lat > bbox.maxLat || s.public_lon < bbox.minLon || s.public_lon > bbox.maxLon) return false;
  }
  return true;
}

/** Lien d'itinéraire universel (ouvre Google Maps / l'app de cartes du téléphone). */
export function directionsUrl(lat: number, lon: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(5)},${lon.toFixed(5)}`;
}
