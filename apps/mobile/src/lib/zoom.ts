/**
 * Calculs du visualiseur de photos (zoom « à la Facebook ») : pincer pour zoomer, double-tap pour
 * zoomer/dézoomer, glisser pour se déplacer dans la photo zoomée, glisser vers le bas pour fermer.
 * Pur (aucune dépendance React Native) : testé dans test/zoom.test.ts.
 */
export const MIN_SCALE = 1;
export const MAX_SCALE = 4;
export const DOUBLE_TAP_SCALE = 2.5;
export const DOUBLE_TAP_MS = 300;
export const DOUBLE_TAP_PX = 40;
export const TAP_MOVE_PX = 8;
export const CLOSE_SWIPE_PX = 120;

export const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number.isFinite(s) ? s : MIN_SCALE));

/** Nouvelle échelle pendant un pincement : proportionnelle à l'écart entre les deux doigts. */
export function pinchScale(startScale: number, startDist: number, dist: number): number {
  if (!(startDist > 0)) return clampScale(startScale);
  return clampScale(startScale * (dist / startDist));
}

export function touchDistance(a: { pageX: number; pageY: number }, b: { pageX: number; pageY: number }): number {
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
}

/** Décalage maximal (de chaque côté) pour que la photo zoomée ne quitte pas l'écran. */
export const maxOffset = (size: number, scale: number) => Math.max(0, (size * scale - size) / 2);

export function clampPan(x: number, y: number, scale: number, w: number, h: number): { x: number; y: number } {
  const mx = maxOffset(w, scale);
  const my = maxOffset(h, scale);
  return { x: Math.min(mx, Math.max(-mx, x)), y: Math.min(my, Math.max(-my, y)) };
}

/** Double-tap : zoome sur le point touché, ou revient à la taille normale si déjà zoomé. */
export function doubleTapZoom(scale: number, tapX: number, tapY: number, w: number, h: number): { scale: number; x: number; y: number } {
  if (scale > MIN_SCALE + 0.01) return { scale: MIN_SCALE, x: 0, y: 0 };
  const s = DOUBLE_TAP_SCALE;
  // le point touché reste sous le doigt : décalage = (centre − point) × (s − 1)
  const p = clampPan((w / 2 - tapX) * (s - 1), (h / 2 - tapY) * (s - 1), s, w, h);
  return { scale: s, ...p };
}

export function isDoubleTap(prev: { t: number; x: number; y: number } | null, now: { t: number; x: number; y: number }): boolean {
  if (!prev) return false;
  return now.t - prev.t <= DOUBLE_TAP_MS && Math.hypot(now.x - prev.x, now.y - prev.y) <= DOUBLE_TAP_PX;
}

export const isTap = (dx: number, dy: number) => Math.hypot(dx, dy) <= TAP_MOVE_PX;

/** Glisser vers le bas (photo non zoomée) ferme le visualiseur. */
export const shouldCloseOnSwipe = (scale: number, dy: number) => scale <= MIN_SCALE + 0.01 && Math.abs(dy) >= CLOSE_SWIPE_PX;
