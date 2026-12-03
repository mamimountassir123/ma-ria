import { analyzeTide } from './tides.ts';
import { clarityIndex, type ClaritySpot } from './clarity.ts';
import { assessSafety, DEFAULT_THRESHOLDS, riskRank, type Band } from './safety.ts';
import { GUIDES, type GuideRig, type GuideText } from './guides.ts';
import type { Factor, MarineForecast, SafetyAssessment } from './types.ts';
import {
  ADVICE_RULES, DEPTH_SENSITIVE, EXTRA_RIGS, LOCATION_SEABED, RIG_RULES, TECHNIQUE_LOCATIONS, safetyActivityFor,
  type AdviceKind, type AdviceRule, type ClarityClass, type ConditionClass, type FishingLocation, type GuideTechnique,
  type RigId, type RigRule, type RuleWhen, type Seabed, type WindRelation,
} from './smart_guide_data.ts';
import { profileFor, type FishingProfile, type SpeciesGear, type SourcedText } from './fishing_profiles.ts';

/**
 * GUIDE MALIN V2 — moteur de recommandation (logique pure, testée ; données dans smart_guide_data.ts
 * et fishing_profiles.ts).
 *
 * Ordre de décision :
 *  1. Sécurité (safety.ts, seuils inchangés) : risque élevé → « non recommandé », aucun montage.
 *     Roches exposées + vagues au-delà du repère « modéré » de la pêche aux roches → non recommandé.
 *  2. Conditions de l'heure choisie (heure réelle de la prévision, jamais interpolée) classées
 *     calme / modérée / forte avec les seuils de sécurité de l'activité (« repère Lmaria »).
 *  3. Vent par rapport à la côte : seulement si l'orientation du rivage est connue.
 *  4. Montage : règle sourcée la plus spécifique ; préférence aux montages documentés pour l'espèce.
 *  5. Matériel : d'abord ce que les sources disent pour l'espèce, sinon les repères de la technique.
 *  6. Confiance : baisse avec chaque donnée manquante et quand rien n'est spécifique à l'espèce.
 */

export interface SmartGuideInput {
  speciesId: string;
  technique: GuideTechnique;
  location: FishingLocation;
  /** Index de l'heure choisie dans `forecast.hours` (heure réelle de la prévision). */
  hourIndex: number;
  /** Orientation du rivage : azimut vers le large (0 = nord, 90 = est). Inconnue → pas d'analyse du vent par rapport à la côte. */
  shoreFacingDeg?: number | null;
  depthM?: number | null;
  seabed?: Seabed | null;
  nearRiver?: boolean | null;
  experience?: 'beginner' | 'experienced' | null;
}

export interface Classified {
  value: number | null;
  cls: ConditionClass;
  /** Repère Lmaria utilisé (seuils de sécurité de l'activité), pour l'affichage. */
  band: Band | null;
}

export interface GuideConditions {
  ts: number;
  time: string;
  sea: Classified;
  wavePeriod: number | null;
  /** 'long' = houle longue (seuil `longSwellPeriod` de safety.ts), 'short' = mer de vent. */
  periodType: 'long' | 'short' | 'unknown';
  waveDirection: number | null;
  wind: Classified;
  windDirection: number | null;
  gusts: Classified;
  current: Classified;
  currentDirection: number | null;
  windRelation: WindRelation;
  clarity: ClarityClass;
  /** Raisons de l'estimation de clarté (clés i18n clarity.r.*), toujours affichées avec l'indice. */
  clarityReasons: Factor[];
  tide: 'rising' | 'falling' | 'unknown';
  seaTemp: number | null;
  depthM: number | null;
  seabed: Seabed | null;
}

export type EquipmentSlot = 'hook' | 'main_line' | 'leader' | 'sinker' | 'rod_reel' | 'bait' | 'lure' | 'presentation';

export interface EquipmentItem {
  text: GuideText;
  sources: string[];
  /** 'species' = documenté pour l'espèce ; 'technique' = repère général de la technique / des conditions. */
  origin: 'species' | 'technique';
  verification: 'verified' | 'to_verify';
}

export interface RecommendedRig {
  id: RigId;
  rig: GuideRig | null;
  why: GuideText;
  sources: string[];
  /** true si une source documente ce montage pour cette espèce. */
  speciesSpecific: boolean;
}

/** 'safety_unknown' : vagues ou vent indisponibles → le risque ne peut pas être évalué, aucun montage proposé. */
export type GuideStatus = 'ok' | 'not_recommended' | 'safety_unknown' | 'incompatible' | 'no_forecast' | 'no_rig';

export interface Recommendation {
  status: GuideStatus;
  input: SmartGuideInput;
  safety: SafetyAssessment | null;
  safetyActivity: string;
  conditions: GuideConditions | null;
  rig: RecommendedRig | null;
  alternatives: RigId[];
  equipment: Partial<Record<EquipmentSlot, EquipmentItem[]>>;
  /** Explications (clés i18n + paramètres) : pourquoi ce montage, effets du vent, etc. */
  reasons: Factor[];
  /** Conditions à éviter / avertissements (clés i18n). */
  avoid: Factor[];
  /** Conseils sourcés « à éviter » déclenchés par les conditions. */
  avoidNotes: EquipmentItem[];
  /** Astuces sourcées liées aux conditions (vent, eau trouble, marée…). */
  tips: EquipmentItem[];
  /** Données manquantes (clés i18n). */
  missing: string[];
  confidence: 'high' | 'medium' | 'low';
}

// ---------------------------------------------------------------------------------------------

export function classify(value: number | null | undefined, band: Band): ConditionClass {
  if (value == null || !Number.isFinite(value)) return 'unknown';
  return value >= band.high ? 'strong' : value >= band.moderate ? 'moderate' : 'low';
}

/** Écart angulaire 0–180°. */
export const angleDiff = (a: number, b: number) => { const d = Math.abs((((a - b) % 360) + 540) % 360 - 180); return d; };

/**
 * Vent par rapport à la côte. `windFromDeg` = direction d'où vient le vent ; `shoreFacingDeg` = direction
 * du large. Vent venant du large = vent de mer. Définition géométrique : ≤ 45° de mer, ≥ 135° de terre,
 * 70–110° parallèle à la côte, sinon de travers. Sans orientation : 'unknown' (on n'interprète pas).
 */
export function windRelation(windFromDeg: number | null | undefined, shoreFacingDeg: number | null | undefined): WindRelation {
  if (windFromDeg == null || shoreFacingDeg == null || !Number.isFinite(windFromDeg) || !Number.isFinite(shoreFacingDeg)) return 'unknown';
  const d = angleDiff(windFromDeg, shoreFacingDeg);
  if (d <= 45) return 'onshore';
  if (d >= 135) return 'offshore';
  if (d >= 70 && d <= 110) return 'parallel';
  return 'cross';
}

export function guideConditions(f: MarineForecast, input: SmartGuideInput, safety?: SafetyAssessment): GuideConditions | null {
  const h = f.hours[input.hourIndex];
  if (!h) return null;
  const activity = safetyActivityFor(input.technique, input.location);
  const th = DEFAULT_THRESHOLDS[activity];
  // Même période que le moteur de sécurité (houle, sinon vagues totales).
  const period = h.swellPeriod ?? h.wavePeriod ?? null;
  const spot: ClaritySpot = { depthM: input.depthM ?? null, shoreFacingDeg: input.shoreFacingDeg ?? null, nearRiver: input.nearRiver ?? null };
  const clar = clarityIndex(f.hours, spot, undefined, h.ts);
  const clarity = clar.level;
  const tide = analyzeTide(f.hours, h.ts, f.utcOffsetSeconds);
  // Classe de mer : hauteur ET puissance / houle longue, exactement comme safety.ts (seuils inchangés),
  // pour ne jamais afficher « vagues faibles » quand la sécurité signale une houle puissante.
  let seaCls = classify(h.waveHeight, th.waveHeight);
  if (seaCls !== 'unknown') {
    const swellImpact = Math.max(0, ...(safety ?? assessSafety(f.hours, input.hourIndex, activity)).factors
      .filter((x) => x.key === 'swell_power' || x.key === 'long_swell').map((x) => x.impact));
    const order: ConditionClass[] = ['low', 'moderate', 'strong'];
    seaCls = order[Math.max(order.indexOf(seaCls), Math.min(2, swellImpact))];
  }
  return {
    ts: h.ts, time: h.time,
    sea: { value: h.waveHeight, cls: seaCls, band: th.waveHeight },
    wavePeriod: period,
    periodType: period == null ? 'unknown' : period >= th.longSwellPeriod ? 'long' : 'short',
    waveDirection: h.waveDirection,
    wind: { value: h.windSpeed, cls: classify(h.windSpeed, th.wind), band: th.wind },
    windDirection: h.windDirection,
    gusts: { value: h.windGusts, cls: classify(h.windGusts, th.gusts), band: th.gusts },
    current: { value: h.currentVelocity, cls: classify(h.currentVelocity, th.current), band: th.current },
    currentDirection: h.currentDirection,
    windRelation: windRelation(h.windDirection, input.shoreFacingDeg),
    clarity,
    clarityReasons: clar.reasons,
    tide: tide.state,
    seaTemp: h.seaTemp,
    depthM: input.depthM ?? null,
    seabed: input.seabed ?? LOCATION_SEABED[input.location] ?? null,
  };
}

/** Nombre de conditions remplies, ou -1 si une condition n'est pas remplie (ou inconnue). */
export function matchWhen(when: RuleWhen, c: GuideConditions, location: FishingLocation): number {
  let n = 0;
  const test = <T>(list: T[] | undefined, v: T | null, unknown: T | null = null) => {
    if (!list) return true;
    if (v === null || v === unknown || !list.includes(v)) return false;
    n++; return true;
  };
  const ok = test(when.location, location)
    && test(when.sea, c.sea.cls, 'unknown')
    && test(when.wind, c.wind.cls, 'unknown')
    && test(when.current, c.current.cls, 'unknown')
    && test(when.windRelation, c.windRelation, 'unknown')
    && test(when.clarity, c.clarity, 'unavailable')
    && test(when.seabed, c.seabed);
  return ok ? n : -1;
}

function findGuideRig(rule: RigRule): GuideRig | null {
  if (rule.guide) return GUIDES.find((g) => g.id === rule.guide)?.rigs.find((r) => r.diagram === rule.rig) ?? null;
  return EXTRA_RIGS[rule.rig] ?? null;
}

/** Choisit le montage : règles applicables triées (montage documenté pour l'espèce, spécificité, rang). */
export function selectRig(technique: GuideTechnique, c: GuideConditions, location: FishingLocation, profile: FishingProfile | null) {
  const speciesRigs = new Set((profile?.rigs ?? []).filter((r) => r.technique === technique).map((r) => r.rig));
  const scored = RIG_RULES
    .filter((r) => r.technique === technique)
    .map((r) => ({ r, spec: matchWhen(r.when, c, location) }))
    .filter((x) => x.spec >= 0)
    .sort((a, b) =>
      b.spec - a.spec
      || Number(speciesRigs.has(b.r.rig)) - Number(speciesRigs.has(a.r.rig))
      || b.r.rank - a.r.rank);
  if (!scored.length) return { rig: null, alternatives: [] as RigId[] };
  const best = scored[0].r;
  const alternatives = Array.from(new Set(scored.slice(1).map((x) => x.r.rig))).filter((id) => id !== best.rig);
  return {
    rig: { id: best.rig, rig: findGuideRig(best), why: best.why, sources: best.sources, speciesSpecific: speciesRigs.has(best.rig) } as RecommendedRig,
    alternatives,
  };
}

const ADVICE_SLOT: Partial<Record<AdviceKind, EquipmentSlot>> = {
  sinker: 'sinker', hook: 'hook', main_line: 'main_line', leader: 'leader', rod_reel: 'rod_reel', lure: 'lure', bait: 'bait', presentation: 'presentation',
};
const GEAR_SLOT: Record<SpeciesGear['kind'], EquipmentSlot> = { hook: 'hook', main_line: 'main_line', leader: 'leader', sinker: 'sinker', rod: 'rod_reel', reel: 'rod_reel' };

const fromSourced = (s: SourcedText): EquipmentItem => ({ text: s.value, sources: s.sources, origin: 'species', verification: s.verification });

export function buildEquipment(technique: GuideTechnique, c: GuideConditions, location: FishingLocation, profile: FishingProfile | null, rig: RecommendedRig | null) {
  const eq: Partial<Record<EquipmentSlot, EquipmentItem[]>> = {};
  const add = (slot: EquipmentSlot, item: EquipmentItem) => { (eq[slot] ??= []).push(item); };
  // 1. Ce que les sources disent pour l'espèce (prioritaire)
  for (const g of profile?.gear ?? []) if (g.technique === null || g.technique === technique) add(GEAR_SLOT[g.kind], fromSourced(g));
  for (const b of profile?.baits ?? []) add('bait', fromSourced(b));
  for (const l of profile?.lures ?? []) add('lure', fromSourced(l));
  for (const p of profile?.presentation ?? []) add('presentation', fromSourced(p));
  // 2. Repères de la technique / des conditions (sourcés, « à valider »)
  const advice: AdviceRule[] = [];
  for (const a of ADVICE_RULES) {
    if (!a.techniques.includes(technique) || matchWhen(a.when, c, location) < 0) continue;
    advice.push(a);
    const slot = ADVICE_SLOT[a.kind];
    if (slot) add(slot, { text: a.text, sources: a.sources, origin: 'technique', verification: 'to_verify' });
  }
  const note = (a: AdviceRule): EquipmentItem => ({ text: a.text, sources: a.sources, origin: 'technique', verification: 'to_verify' });
  const tips = advice.filter((a) => a.kind === 'tip').map(note);
  const avoidNotes = advice.filter((a) => a.kind === 'avoid').map(note);
  // (Les composants du montage retenu sont affichés à part : rig.rig.parts.)
  void rig;
  return { equipment: eq, advice, tips, avoidNotes };
}

function windReasons(c: GuideConditions, technique: GuideTechnique, location: FishingLocation): { reasons: Factor[]; avoid: Factor[] } {
  const reasons: Factor[] = [];
  const avoid: Factor[] = [];
  const v = c.wind.value == null ? '—' : Math.round(c.wind.value);
  switch (c.windRelation) {
    case 'onshore': reasons.push({ key: 'wind_onshore', impact: -1, messageKey: 'sg.wind.onshore', params: { value: v } }); break;
    case 'offshore':
      reasons.push({ key: 'wind_offshore', impact: 0, messageKey: 'sg.wind.offshore', params: { value: v } });
      // Jamais présenté comme sûr ou favorable.
      // En bateau, l'avertissement sourcé (G24, G25) est dans ADVICE_RULES.
      if (technique === 'float' || technique === 'pelote') avoid.push({ key: 'offshore_drift', impact: 2, messageKey: 'sg.avoid.offshore_drift' });
      break;
    case 'cross': reasons.push({ key: 'wind_cross', impact: -1, messageKey: 'sg.wind.cross', params: { value: v } }); break;
    case 'parallel': reasons.push({ key: 'wind_parallel', impact: -1, messageKey: 'sg.wind.parallel', params: { value: v } }); break;
    default: if (location !== 'boat' && c.windDirection != null) reasons.push({ key: 'wind_rel_unknown', impact: 0, messageKey: 'sg.wind.no_orientation' });
  }
  return { reasons, avoid };
}

function confidenceFrom(missingEssential: number, speciesSpecific: boolean, hasSpeciesData: boolean): Recommendation['confidence'] {
  let score = 3 - Math.min(2, missingEssential);
  if (!speciesSpecific) score -= 1;
  if (!hasSpeciesData) score -= 1;
  return score >= 3 ? 'high' : score === 2 ? 'medium' : 'low';
}

export function recommend(f: MarineForecast | null, input: SmartGuideInput, profile: FishingProfile | null = profileFor(input.speciesId)): Recommendation {
  const activity = safetyActivityFor(input.technique, input.location);
  const base: Recommendation = {
    status: 'ok', input, safety: null, safetyActivity: activity, conditions: null, rig: null, alternatives: [],
    equipment: {}, reasons: [], avoid: [], avoidNotes: [], tips: [], missing: [], confidence: 'low',
  };
  if (!TECHNIQUE_LOCATIONS[input.technique].includes(input.location)) return { ...base, status: 'incompatible' };
  if (!f || !f.hours[input.hourIndex]) return { ...base, status: 'no_forecast', missing: ['sg.missing.forecast'] };

  const safety = assessSafety(f.hours, input.hourIndex, activity);
  const c = guideConditions(f, input, safety)!;
  const avoid: Factor[] = safety.factors.filter((x) => x.impact >= 2);
  const missing: string[] = [];
  if (c.sea.cls === 'unknown') missing.push('sg.missing.waves');
  if (c.wind.cls === 'unknown') missing.push('sg.missing.wind');
  if (c.current.cls === 'unknown') missing.push('sg.missing.current');
  if (input.location !== 'boat' && c.windRelation === 'unknown') missing.push('sg.missing.orientation');
  if (DEPTH_SENSITIVE.includes(input.technique) && c.depthM == null) missing.push('sg.missing.depth');
  if (c.seabed == null) missing.push('sg.missing.seabed');
  if (c.clarity === 'unavailable') missing.push('sg.missing.clarity');
  if (c.tide === 'unknown') missing.push('sg.missing.tide');
  missing.push('sg.missing.subsurface_current'); // aucune source gratuite ne le fournit aujourd'hui

  const essential = ['sg.missing.waves', 'sg.missing.wind', 'sg.missing.current', 'sg.missing.orientation', 'sg.missing.depth'];
  const missingEssential = missing.filter((m) => essential.includes(m)).length;

  // 1. Sécurité d'abord
  const exposedRough = input.location === 'exposed_rocks' && (c.sea.cls === 'moderate' || c.sea.cls === 'strong');
  if (exposedRough) avoid.push({ key: 'exposed_rocks', impact: 3, messageKey: 'sg.avoid.exposed_rocks', params: { value: c.sea.value ?? '—' } });
  // Risque impossible à évaluer (vagues/vent manquants) : on ne propose rien plutôt que de supposer la mer calme.
  if (safety.level === 'unknown' && !exposedRough) {
    return { ...base, status: 'safety_unknown', safety, conditions: c, avoid, missing, confidence: 'low' };
  }
  if (riskRank(safety.level) >= riskRank('high') || exposedRough) {
    return { ...base, status: 'not_recommended', safety, conditions: c, avoid, missing, confidence: confidenceFrom(missingEssential, false, !!profile) };
  }

  // 2–5. Montage et matériel
  const { rig, alternatives } = selectRig(input.technique, c, input.location, profile);
  const { equipment, tips, avoidNotes } = buildEquipment(input.technique, c, input.location, profile, rig);
  const wr = windReasons(c, input.technique, input.location);
  const reasons: Factor[] = [...wr.reasons];
  if (safety.level === 'moderate') reasons.unshift({ key: 'caution', impact: -1, messageKey: 'sg.reason.caution' });
  if (c.periodType === 'long') reasons.push({ key: 'long_swell', impact: -1, messageKey: 'sg.reason.long_swell', params: { period: Math.round(c.wavePeriod ?? 0) } });
  if (profile && profile.techniques.length && !profile.techniques.some((x) => x.technique === input.technique)) {
    reasons.push({ key: 'technique_undocumented', impact: -1, messageKey: 'sg.reason.technique_undocumented' });
  }
  if (rig && !rig.speciesSpecific) reasons.push({ key: 'generic_rig', impact: 0, messageKey: 'sg.reason.generic_rig' });
  avoid.push(...wr.avoid);

  return {
    ...base,
    status: rig ? 'ok' : 'no_rig',
    safety, conditions: c, rig, alternatives, equipment, reasons, avoid, avoidNotes, tips, missing,
    confidence: confidenceFrom(missingEssential, !!rig?.speciesSpecific, !!profile && (profile.gear.length + profile.baits.length + profile.rigs.length) > 0),
  };
}

/** Créneaux comparables : heures réelles de la prévision (pas d'interpolation), toutes les `stepHours`, à partir de `fromTs`. */
export function guideSlots(f: MarineForecast, fromTs: number, stepHours = 3, days = 7): number[] {
  const end = fromTs + days * 86400000;
  const out: number[] = [];
  let lastTs = -Infinity;
  f.hours.forEach((h, i) => {
    if (h.ts + 3600000 <= fromTs || h.ts > end) return;
    if (h.ts - lastTs >= stepHours * 3600000 - 1) { out.push(i); lastTs = h.ts; }
  });
  return out;
}

export interface SlotComparison { hourIndex: number; ts: number; time: string; status: GuideStatus; rig: RigId | null; safety: string; confidence: Recommendation['confidence'] }

export function compareSlots(f: MarineForecast, input: Omit<SmartGuideInput, 'hourIndex'>, indices: number[], profile: FishingProfile | null = profileFor(input.speciesId)): SlotComparison[] {
  return indices.map((i) => {
    const r = recommend(f, { ...input, hourIndex: i }, profile);
    const h = f.hours[i];
    return { hourIndex: i, ts: h.ts, time: h.time, status: r.status, rig: r.rig?.id ?? null, safety: r.safety?.level ?? 'unknown', confidence: r.confidence };
  });
}

/** Montage (nom, composants, sources) à partir de son id de schéma, tous guides confondus. */
export function rigById(id: RigId): GuideRig | null {
  for (const g of GUIDES) { const r = g.rigs.find((x) => x.diagram === id); if (r) return r; }
  return EXTRA_RIGS[id] ?? null;
}

/**
 * Section « Conditions idéales de pêche » d'une fiche espèce, pour une technique : repères Lmaria
 * (seuils de sécurité existants de l'activité correspondante) + ce que les sources disent du
 * changement de montage selon la mer. Aucun seuil universel : tout dépend de la technique et du lieu.
 */
export interface ConditionGuide {
  technique: GuideTechnique;
  location: FishingLocation;
  activity: string;
  waves: Band;
  wind: Band;
  current: Band;
  notes: { when: RuleWhen; text: GuideText; sources: string[] }[];
}

export function conditionGuide(technique: GuideTechnique, location: FishingLocation = TECHNIQUE_LOCATIONS[technique][0]): ConditionGuide {
  const activity = safetyActivityFor(technique, location);
  const th = DEFAULT_THRESHOLDS[activity];
  const condKeys: (keyof RuleWhen)[] = ['sea', 'wind', 'current', 'windRelation', 'clarity'];
  const conditional = (w: RuleWhen) => condKeys.some((k) => w[k]);
  const notes = [
    ...RIG_RULES.filter((r) => r.technique === technique && conditional(r.when)).map((r) => ({ when: r.when, text: r.why, sources: r.sources })),
    ...ADVICE_RULES.filter((a) => a.techniques.includes(technique) && conditional(a.when) && !(a.when.location && !a.when.location.includes(location)))
      .map((a) => ({ when: a.when, text: a.text, sources: a.sources })),
  ];
  return { technique, location, activity, waves: th.waveHeight, wind: th.wind, current: th.current, notes };
}
