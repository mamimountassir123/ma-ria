import type { HourlyPoint, RiskLevel, SafetyAssessment } from './types.ts';
import { assessSafety } from './safety.ts';

/**
 * Conditions du moment pour l'apnée et la chasse sous-marine (guide « Apnée & chasse »).
 *
 * Règles :
 *  - le niveau vient UNIQUEMENT du moteur `safety.ts` (seuils inchangés : 'diving' pour l'apnée,
 *    'spearfishing' pour la chasse) ; ce module n'invente aucun seuil ;
 *  - plus strict que l'écran général : si la hauteur des vagues OU le vent manque, un niveau
 *    « faible » devient « inconnu » — un temps calme apparent ne suffit pas ;
 *  - le courant sous la surface n'est fourni par aucune source : toujours « indisponible » ;
 *  - la clarté de l'eau n'est pas calculée ici (indice estimé de `clarity.ts`, affiché à part,
 *    jamais en mètres, sans effet sur le niveau).
 */
export type ApneaMode = 'freediving' | 'spearfishing';
export type ApneaParam = 'waves' | 'period' | 'wind' | 'current_surface' | 'current_underwater' | 'water_temp' | 'weather';
/**
 * Statut d'une ligne : repris des facteurs du moteur de sécurité (0 → ok, 1 → attention, ≥ 2 → danger).
 * 'info' : valeur affichée sans seuil (température de l'eau) — jamais montrée comme « sûre ».
 */
export type RowStatus = 'ok' | 'caution' | 'danger' | 'unavailable' | 'info';

export interface ApneaRow {
  param: ApneaParam;
  value: number | null;
  /** Période (s) pour les vagues, direction (°, d'où vient) pour le vent. */
  extra: number | null;
  status: RowStatus;
}

export interface ApneaConditions {
  mode: ApneaMode;
  level: RiskLevel;
  safety: SafetyAssessment;
  rows: ApneaRow[];
  /** true si une donnée essentielle (vagues ou vent) manque. */
  missingEssential: boolean;
  /** Dégradation prévue dans les prochaines heures (facteur 'deterioration' du moteur), en heures. */
  deterioratesInHours: number | null;
}

const FACTOR_PARAM: Record<string, ApneaParam> = {
  wave_height: 'waves', long_swell: 'period', swell_power: 'period',
  wind: 'wind', gusts: 'wind', current: 'current_surface', thunderstorm: 'weather',
};

export function apneaConditions(hours: HourlyPoint[], i: number, mode: ApneaMode): ApneaConditions {
  const h = hours[i];
  const safety = assessSafety(hours, i, mode === 'spearfishing' ? 'spearfishing' : 'diving');
  const worst: Partial<Record<ApneaParam, number>> = {};
  for (const f of safety.factors) {
    const p = FACTOR_PARAM[f.key];
    if (p) worst[p] = Math.max(worst[p] ?? 0, f.impact);
  }
  const st = (p: ApneaParam, v: number | null): RowStatus => {
    if (v === null) return 'unavailable';
    const k = worst[p] ?? 0;
    return k >= 2 ? 'danger' : k === 1 ? 'caution' : 'ok';
  };
  const period = h ? h.swellPeriod ?? h.wavePeriod : null;
  const rows: ApneaRow[] = h ? [
    { param: 'waves', value: h.waveHeight, extra: period, status: st('waves', h.waveHeight) },
    { param: 'period', value: period, extra: null, status: st('period', period) },
    { param: 'wind', value: h.windSpeed, extra: h.windDirection, status: st('wind', h.windSpeed) },
    { param: 'current_surface', value: h.currentVelocity, extra: h.currentDirection, status: st('current_surface', h.currentVelocity) },
    { param: 'current_underwater', value: null, extra: null, status: 'unavailable' },
    // Température : information de confort / froid, sans seuil de sécurité inventé.
    { param: 'water_temp', value: h.seaTemp, extra: null, status: h.seaTemp === null ? 'unavailable' : 'info' },
    { param: 'weather', value: h.weatherCode, extra: h.airTemp, status: st('weather', h.weatherCode) },
  ] : [];
  const missingEssential = !h || h.waveHeight === null || h.windSpeed === null;
  // Donnée essentielle absente : jamais « faible » ; « prudence » et au-delà restent affichés tels quels.
  const level: RiskLevel = missingEssential && safety.level === 'low' ? 'unknown' : safety.level;
  const det = safety.factors.find((f) => f.key === 'deterioration');
  const deterioratesInHours = det && typeof det.params?.hours === 'number' ? det.params.hours : null;
  return { mode, level, safety, rows, missingEssential, deterioratesInHours };
}
