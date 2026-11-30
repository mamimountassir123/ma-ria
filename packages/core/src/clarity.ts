import type { Factor, HourlyPoint } from './types.ts';
import type { SpotPlaceType } from './spots.ts';

/**
 * Indice de CLARTÉ DE L'EAU (estimation calculée par Lmaria) : Bonne / Moyenne / Trouble.
 *
 * Ce n'est PAS une visibilité en mètres : aucune source publiée ne permet de convertir vagues et vent
 * en mètres de visibilité. On estime seulement à quel point le fond est remué (remise en suspension
 * du sable / de la vase), à partir de la théorie linéaire des vagues :
 *
 *   u_fond = π·H / (T·sinh(k·h))      avec   ω² = g·k·tanh(k·h)   (ω = 2π/T)
 *
 * + mémoire des jours précédents (l'eau met 1 à 3 jours à redevenir claire), vent de mer / de terre,
 * pluie près d'un oued, type de fond. Tous les seuils sont des PARAMÈTRES réglables (valeurs de départ
 * prudentes) qui seront calibrés avec les observations des plongeurs. Le moteur de sécurité (safety.ts)
 * reste prioritaire : une eau claire ne rend jamais une sortie « recommandée ».
 */

export type ClarityLevel = 'good' | 'moderate' | 'turbid' | 'unavailable';
export type ClarityConfidence = 'low' | 'medium' | 'high';

export interface ClaritySpot {
  /** Profondeur renseignée pour le spot (m). */
  depthM?: number | null;
  /** Direction vers le large (azimut °, 0 = nord, 90 = est). */
  shoreFacingDeg?: number | null;
  /** Spot proche d'un oued / d'une embouchure. */
  nearRiver?: boolean | null;
  /** Type de lieu existant (sert à estimer le type de fond). */
  placeType?: SpotPlaceType | null;
}

export interface ClarityOptions {
  /** Profondeur de chasse type choisie par l'utilisateur, utilisée si le spot n'a pas de profondeur. */
  userDepthM?: number | null;
  /** Horodatage de calcul (tests). */
  now?: number;
}

export interface ClarityConfig {
  /** Profondeur utilisée si ni le spot ni l'utilisateur n'en donnent une (signalé, confiance réduite). */
  fallbackDepthM: number;
  /** u_fond (m/s) en dessous de laquelle le fond est considéré calme (score 100). */
  uClear: number;
  /** u_fond (m/s) au-dessus de laquelle le fond est considéré très remué (score 0). */
  uTurbid: number;
  /** Fenêtre d'historique prise en compte (h). */
  historyHours: number;
  /** Constante de décroissance du poids des heures passées (h) : poids = exp(-âge / τ). */
  decayHours: number;
  /** Multiplicateur de u_fond selon le fond : sable/vase se troublent vite, roche résiste mieux. */
  bottomFactor: { sand: number; rock: number };
  wind: {
    /** Composante de vent de mer moyenne (km/h) à partir de laquelle l'indice se dégrade. */
    onshoreMinKmh: number;
    onshorePenaltyBase: number;
    onshorePenaltyPerKmh: number;
    onshorePenaltyMax: number;
    /** Composante de vent de terre (km/h) à partir de laquelle l'indice s'améliore un peu. */
    offshoreMinKmh: number;
    offshoreBonus: number;
    /** Vent fort : vitesse moyenne ou rafales (km/h). */
    strongKmh: number;
    strongGustKmh: number;
    strongPenalty: number;
  };
  rain: {
    /** Cumul sur la fenêtre d'historique (mm) près d'un oued. */
    moderateMm: number;
    heavyMm: number;
    moderatePenalty: number;
    heavyPenalty: number;
  };
  /** Seuils de score : ≥ good → Bonne, ≥ moderate → Moyenne, sinon Trouble. */
  levels: { good: number; moderate: number };
}

export const DEFAULT_CLARITY_CONFIG: ClarityConfig = {
  fallbackDepthM: 10,
  uClear: 0.15,
  uTurbid: 0.7,
  historyHours: 72,
  decayHours: 48,
  bottomFactor: { sand: 1.2, rock: 0.85 },
  wind: {
    onshoreMinKmh: 10, onshorePenaltyBase: 5, onshorePenaltyPerKmh: 1, onshorePenaltyMax: 25,
    offshoreMinKmh: 8, offshoreBonus: 6,
    strongKmh: 30, strongGustKmh: 45, strongPenalty: 12,
  },
  rain: { moderateMm: 5, heavyMm: 20, moderatePenalty: 8, heavyPenalty: 20 },
  levels: { good: 65, moderate: 35 },
};

export interface ClarityResult {
  level: ClarityLevel;
  /** 0..100 (100 = eau la plus claire) ; null si indisponible. */
  score: number | null;
  confidence: ClarityConfidence;
  /** Facteurs qui expliquent le résultat, du plus influent au moins influent (clés i18n). */
  reasons: Factor[];
  /** Limites des données (profondeur / orientation inconnues, historique incomplet…). */
  notes: Factor[];
  /** Profondeur utilisée pour le calcul (m). */
  depthM: number;
  computedAt: string;
  /** Toujours une estimation calculée — jamais une mesure. */
  computed: true;
}

export interface ClarityDay extends ClarityResult { date: string }

const G = 9.81;

/** Nombre d'onde k (rad/m) : relation de dispersion ω² = g·k·tanh(k·h), approximation de Fenton puis Newton. */
export function waveNumber(T: number, h: number): number {
  if (!(T > 0) || !(h > 0)) return NaN;
  const w = (2 * Math.PI) / T;
  const k0 = (w * w) / G;
  let k = k0 / Math.pow(Math.tanh(Math.pow(k0 * h, 0.75)), 2 / 3);
  for (let n = 0; n < 20; n++) {
    const th = Math.tanh(k * h);
    const f = G * k * th - w * w;
    const df = G * th + G * k * h * (1 - th * th);
    const step = f / df;
    k -= step;
    if (Math.abs(step) < 1e-12 * k) break;
  }
  return k;
}

/** Vitesse orbitale de l'eau au fond (m/s) : u = π·H / (T·sinh(k·h)). */
export function bottomOrbitalVelocity(H: number, T: number, h: number): number {
  if (!(H >= 0) || !(T > 0) || !(h > 0)) return NaN;
  if (H === 0) return 0;
  const kh = waveNumber(T, h) * h;
  return (Math.PI * H) / (T * Math.sinh(kh));
}

interface HourAgitation { u: number; H: number; T: number }

/**
 * Agitation du fond pour une heure : houle + mer du vent combinées en énergie (√(u₁² + u₂²)),
 * sinon hauteur totale avec la période de pic (ou moyenne). null si hauteur ou période manquent.
 */
function hourAgitation(p: HourlyPoint, h: number): HourAgitation | null {
  const comp: HourAgitation[] = [];
  const add = (H: number | null | undefined, T: number | null | undefined) => {
    if (H == null || T == null || !(T > 0) || !(H >= 0)) return;
    comp.push({ u: bottomOrbitalVelocity(H, T, h), H, T });
  };
  add(p.swellHeight, p.swellPeriod ?? p.wavePeakPeriod);
  add(p.windWaveHeight, p.windWavePeriod);
  if (comp.length) {
    const u = Math.sqrt(comp.reduce((s, c) => s + c.u * c.u, 0));
    const main = comp.reduce((a, b) => (b.u > a.u ? b : a));
    return { u, H: main.H, T: main.T };
  }
  add(p.waveHeight, p.wavePeakPeriod ?? p.wavePeriod);
  return comp[0] ?? null;
}

type Bottom = 'sand' | 'rock' | null;
function bottomOf(t: SpotPlaceType | null | undefined): Bottom {
  if (t === 'beach' || t === 'estuary') return 'sand';
  if (t === 'rocks' || t === 'cliff') return 'rock';
  return null; // jetée, port, autre, inconnu → neutre
}

const r1 = (v: number) => Math.round(v * 10) / 10;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function compute(
  hours: HourlyPoint[], spot: ClaritySpot, cfg: ClarityConfig, opts: ClarityOptions,
  refTs: number, windowHours: HourlyPoint[],
): ClarityResult {
  const notes: Factor[] = [];
  const reasons: Factor[] = [];
  const computedAt = new Date(opts.now ?? Date.now()).toISOString();

  let depth = spot.depthM != null && spot.depthM > 0 ? spot.depthM : null;
  const depthKnown = depth !== null;
  if (depth === null) {
    depth = opts.userDepthM != null && opts.userDepthM > 0 ? opts.userDepthM : cfg.fallbackDepthM;
    notes.push({ key: 'depth_unknown', impact: 0, messageKey: 'clarity.note.depth_unknown', params: { depth } });
  }
  const orientationKnown = spot.shoreFacingDeg != null && Number.isFinite(spot.shoreFacingDeg);
  if (!orientationKnown) notes.push({ key: 'orientation_unknown', impact: 0, messageKey: 'clarity.note.orientation_unknown' });

  // 1. Agitation du fond, avec mémoire des heures passées (poids décroissant).
  const startTs = refTs - cfg.historyHours * 3600000;
  const endTs = Math.max(refTs, ...windowHours.map((p) => p.ts));
  let best: { eff: number; a: HourAgitation; age: number } | null = null;
  let firstTs = Infinity;
  for (const p of hours) {
    if (p.ts < startTs || p.ts > endTs) continue;
    const a = hourAgitation(p, depth);
    if (!a || !Number.isFinite(a.u)) continue;
    firstTs = Math.min(firstTs, p.ts);
    const age = Math.max(0, (refTs - p.ts) / 3600000);
    const eff = a.u * Math.exp(-age / cfg.decayHours);
    if (!best || eff > best.eff) best = { eff, a, age };
  }
  const windowHasWaves = windowHours.some((p) => hourAgitation(p, depth!) !== null);
  if (!best || !windowHasWaves) {
    return { level: 'unavailable', score: null, confidence: 'low', reasons: [], notes, depthM: depth, computedAt, computed: true };
  }
  const historyComplete = firstTs <= startTs + 3600000;
  if (!historyComplete) notes.push({ key: 'history_short', impact: 0, messageKey: 'clarity.note.history_short' });

  const bottom = bottomOf(spot.placeType);
  const u = best.eff * (bottom ? cfg.bottomFactor[bottom] : 1);
  const waveScore = 100 * clamp((cfg.uTurbid - u) / (cfg.uTurbid - cfg.uClear), 0, 1);
  const waveParams = { height: r1(best.a.H), period: Math.round(best.a.T), depth: r1(depth), hours: Math.round(best.age) };
  const waveImpact = waveScore < cfg.levels.moderate ? -2 : waveScore < cfg.levels.good ? -1 : 1;
  if (waveImpact > 0) reasons.push({ key: 'waves', impact: 1, messageKey: 'clarity.r.calm', params: waveParams });
  else reasons.push({ key: 'waves', impact: waveImpact, messageKey: best.age >= 18 ? 'clarity.r.swell_past' : 'clarity.r.swell_now', params: waveParams });
  if (bottom === 'sand') reasons.push({ key: 'bottom', impact: -1, messageKey: 'clarity.r.bottom_sand' });
  if (bottom === 'rock') reasons.push({ key: 'bottom', impact: 1, messageKey: 'clarity.r.bottom_rock' });

  let score = waveScore;

  // 2. Vent : mer / terre (si orientation connue) et vent fort.
  const W = cfg.wind;
  const wind = windowHours.filter((p) => p.windSpeed != null);
  if (wind.length) {
    const mean = wind.reduce((s, p) => s + p.windSpeed!, 0) / wind.length;
    const gust = Math.max(...wind.map((p) => p.windGusts ?? p.windSpeed!));
    if (orientationKnown) {
      const dir = wind.filter((p) => p.windDirection != null);
      if (dir.length) {
        // Vent « venant de » la direction du large = vent de mer (composante > 0).
        const onshore = dir.reduce((s, p) => s + p.windSpeed! * Math.cos(((p.windDirection! - spot.shoreFacingDeg!) * Math.PI) / 180), 0) / dir.length;
        if (onshore >= W.onshoreMinKmh) {
          const pen = Math.min(W.onshorePenaltyMax, W.onshorePenaltyBase + (onshore - W.onshoreMinKmh) * W.onshorePenaltyPerKmh);
          score -= pen;
          reasons.push({ key: 'wind_onshore', impact: pen >= 15 ? -2 : -1, messageKey: 'clarity.r.wind_onshore', params: { value: Math.round(onshore) } });
        } else if (-onshore >= W.offshoreMinKmh && mean < W.strongKmh) {
          score += W.offshoreBonus;
          reasons.push({ key: 'wind_offshore', impact: 1, messageKey: 'clarity.r.wind_offshore', params: { value: Math.round(-onshore) } });
        }
      }
    }
    if (mean >= W.strongKmh || gust >= W.strongGustKmh) {
      score -= W.strongPenalty;
      reasons.push({ key: 'wind_strong', impact: -1, messageKey: 'clarity.r.wind_strong', params: { value: Math.round(gust) } });
    }
  }

  // 3. Pluie près d'un oued / d'une embouchure.
  const nearRiver = spot.nearRiver === true || spot.placeType === 'estuary';
  if (nearRiver) {
    const rain = hours.filter((p) => p.ts >= startTs && p.ts <= endTs && p.precipitation != null).reduce((s, p) => s + p.precipitation!, 0);
    const R = cfg.rain;
    if (rain >= R.heavyMm) {
      score -= R.heavyPenalty;
      reasons.push({ key: 'rain', impact: -2, messageKey: 'clarity.r.rain_river', params: { value: Math.round(rain) } });
    } else if (rain >= R.moderateMm) {
      score -= R.moderatePenalty;
      reasons.push({ key: 'rain', impact: -1, messageKey: 'clarity.r.rain_river', params: { value: Math.round(rain) } });
    }
  }

  score = Math.round(clamp(score, 0, 100));
  const level: ClarityLevel = score >= cfg.levels.good ? 'good' : score >= cfg.levels.moderate ? 'moderate' : 'turbid';
  const known = Number(depthKnown) + Number(orientationKnown) + Number(historyComplete);
  const confidence: ClarityConfidence = known === 3 ? 'high' : known === 2 ? 'medium' : 'low';
  reasons.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));
  return { level, score, confidence, reasons, notes, depthM: depth, computedAt, computed: true };
}

/** Indice au moment `at` (vent pris sur ± 3 h autour). */
export function clarityIndex(
  hours: HourlyPoint[], spot: ClaritySpot = {}, config: ClarityConfig = DEFAULT_CLARITY_CONFIG,
  at: number = Date.now(), opts: ClarityOptions = {},
): ClarityResult {
  const win = hours.filter((p) => Math.abs(p.ts - at) <= 3 * 3600000);
  return compute(hours, spot, config, opts, at, win);
}

/**
 * Indice pour chaque jour de prévision à partir du jour de `fromTs` (référence : midi local ; vent sur
 * 07 h–19 h). Les jours au-delà de la prévision de vagues (indisponibles en fin de série) sont retirés.
 * Pour un historique complet le jour même, charger la prévision avec `pastDays ≥ 3`.
 */
export function clarityDays(
  hours: HourlyPoint[], spot: ClaritySpot = {}, config: ClarityConfig = DEFAULT_CLARITY_CONFIG,
  fromTs: number = Date.now(), opts: ClarityOptions = {},
): ClarityDay[] {
  const nowHour = hours.reduce<HourlyPoint | null>((b, p) => (p.ts <= fromTs && (!b || p.ts > b.ts) ? p : b), null);
  const firstDate = (nowHour ?? hours[0])?.time.slice(0, 10);
  if (!firstDate) return [];
  const dates = Array.from(new Set(hours.map((p) => p.time.slice(0, 10)))).filter((d) => d >= firstDate);
  const out = dates.map((date) => {
    const day = hours.filter((p) => p.time.startsWith(date));
    const noon = day.find((p) => p.time.slice(11, 13) === '12') ?? day[Math.floor(day.length / 2)];
    const win = day.filter((p) => { const hh = Number(p.time.slice(11, 13)); return hh >= 7 && hh <= 19; });
    return { date, ...compute(hours, spot, config, opts, noon.ts, win.length ? win : day) };
  });
  while (out.length && out[out.length - 1].level === 'unavailable') out.pop();
  return out;
}
