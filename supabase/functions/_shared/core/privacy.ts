import type { LocationVisibility } from './types.ts';

/**
 * Location privacy. Exact coordinates of private spots are never published automatically.
 * - exact: as given by the user (explicit choice)
 * - approximate: snapped to the centre of a ~5.5 km grid cell (0.05°) — deterministic, so
 *   repeated posts from the same spot cannot be averaged to recover it.
 * - region: no coordinates, only a region id
 * - none: nothing
 */
export const APPROX_GRID_DEG = 0.05;

export interface PublicLocation {
  lat: number | null;
  lon: number | null;
  regionId: string | null;
  precision: LocationVisibility;
}

export function snapToGrid(v: number, step = APPROX_GRID_DEG): number {
  return Math.round((Math.floor(v / step) * step + step / 2) * 1e4) / 1e4;
}

export function publicLocation(
  lat: number | null,
  lon: number | null,
  visibility: LocationVisibility,
  regionId: string | null,
): PublicLocation {
  if (visibility === 'none') return { lat: null, lon: null, regionId: null, precision: 'none' };
  if (visibility === 'region' || lat === null || lon === null) {
    return { lat: null, lon: null, regionId, precision: regionId ? 'region' : 'none' };
  }
  if (visibility === 'approximate') return { lat: snapToGrid(lat), lon: snapToGrid(lon), regionId, precision: 'approximate' };
  return { lat, lon, regionId, precision: 'exact' };
}

/** Delayed publishing: content becomes visible only after `publishAt`. */
export const isPublished = (publishAt: string | null | undefined, now: number = Date.now()) =>
  !publishAt || new Date(publishAt).getTime() <= now;
