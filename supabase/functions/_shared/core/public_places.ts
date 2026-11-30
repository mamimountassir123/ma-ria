import { PUBLIC_PLACES_DATA, PUBLIC_PLACES_FETCHED } from './public_places_data.ts';
import type { BBox } from './spots.ts';

/**
 * Publicly known coastal places (OpenStreetMap, ODbL): fishing spots tagged by the OSM community,
 * jetties, breakwaters, harbours/marinas and named beaches near each BHAR city.
 * They are NOT community Mesayed spots and carry NO fishing information (species, seasons, baits):
 * only what OSM says (name, type, position, access). Live sea conditions are computed on demand.
 */
export type PublicPlaceKind = 'fishing' | 'jetty' | 'breakwater' | 'port' | 'beach' | 'cape' | 'dive_site' | 'dive_centre';

/** Kinds useful to divers (shown first in the freediving mode and on the diving screen). */
export const DIVE_KINDS: PublicPlaceKind[] = ['dive_site', 'dive_centre'];

export interface PublicPlace {
  id: string; // OSM object, e.g. "way/123"
  cityId: string;
  kind: PublicPlaceKind;
  name: string | null;
  nameAr: string | null;
  lat: number;
  lon: number;
  access: 'yes' | 'public' | 'permissive' | 'private' | 'no' | null;
}

export const PUBLIC_PLACES: PublicPlace[] = PUBLIC_PLACES_DATA;
export const PUBLIC_PLACES_SOURCE = { name: 'OpenStreetMap', license: 'ODbL 1.0', fetched: PUBLIC_PLACES_FETCHED, url: 'https://www.openstreetmap.org/copyright' };

export const PUBLIC_PLACE_ICON: Record<PublicPlaceKind, string> = { fishing: '🎣', jetty: '🌉', breakwater: '🧱', port: '⚓', beach: '🏖️', cape: '🪨', dive_site: '🐠', dive_centre: '🤿' };

export const publicPlacesForCity = (cityId: string) => PUBLIC_PLACES.filter((p) => p.cityId === cityId);

export const publicPlacesInBBox = (b: BBox) =>
  PUBLIC_PLACES.filter((p) => p.lat >= b.minLat && p.lat <= b.maxLat && p.lon >= b.minLon && p.lon <= b.maxLon);

export const osmUrl = (p: PublicPlace) => `https://www.openstreetmap.org/${p.id}`;

/** Public places within `km` kilometres of a point, nearest first. */
export function publicPlacesNear(lat: number, lon: number, km: number, kinds?: PublicPlaceKind[]): (PublicPlace & { km: number })[] {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dist = (p: PublicPlace) => {
    const h = Math.sin(toRad(p.lat - lat) / 2) ** 2 + Math.cos(toRad(lat)) * Math.cos(toRad(p.lat)) * Math.sin(toRad(p.lon - lon) / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(h));
  };
  return PUBLIC_PLACES.filter((p) => !kinds || kinds.includes(p.kind))
    .map((p) => ({ ...p, km: Math.round(dist(p) * 10) / 10 }))
    .filter((p) => p.km <= km)
    .sort((a, b) => a.km - b.km);
}
