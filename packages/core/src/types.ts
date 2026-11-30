/**
 * Shared BHAR domain types. Every measured / forecast value is `number | null`:
 * null means "the source did not provide it" — it is NEVER replaced by a fabricated value.
 */

/** Interface language. 'dar' = Moroccan Darija (Arabic script). */
export type Lang = 'fr' | 'ar' | 'en' | 'dar';
/** Language of reference data (place, region, species names): only fr and ar exist. */
export type BaseLang = 'fr' | 'ar';

export type Technique =
  | 'rock_fishing'
  | 'shore'
  | 'surfcasting'
  | 'boat'
  | 'spearfishing'
  | 'general';

export const TECHNIQUES: Technique[] = ['rock_fishing', 'shore', 'surfcasting', 'boat', 'spearfishing', 'general'];

export type Activity = Technique | 'diving';

/** Provenance attached to every dataset shown to users. */
export interface DataProvenance {
  sourceId: string; // e.g. 'open-meteo-marine'
  sourceName: string;
  url: string;
  fetchedAt: string; // ISO UTC
  /** Model / product, e.g. "MeteoFrance MFWAM", "SMOC". */
  model?: string;
  /** Approximate spatial resolution in km, if known. */
  resolutionKm?: number;
  /** Known limitations, displayed to the user. */
  limitations: string[];
  /** 'model' = numerical forecast; 'measured' = in-situ; 'computed' = derived by BHAR from model data. */
  kind: 'model' | 'measured' | 'computed' | 'community' | 'official';
}

export interface HourlyPoint {
  /** ISO local time string as returned by the source (with timezone = Africa/Casablanca by default). */
  time: string;
  /** epoch ms (UTC) */
  ts: number;
  waveHeight: number | null; // m — significant wave height
  waveDirection: number | null; // ° (from)
  wavePeriod: number | null; // s (mean)
  /** Peak period of the total sea (s). Optional: older cached payloads do not have it. */
  wavePeakPeriod?: number | null;
  swellHeight: number | null; // m
  swellDirection: number | null; // °
  swellPeriod: number | null; // s
  windWaveHeight: number | null; // m
  windWavePeriod: number | null; // s
  seaLevel: number | null; // m relative to MSL (includes tides, model)
  currentVelocity: number | null; // km/h
  currentDirection: number | null; // ° (towards)
  seaTemp: number | null; // °C
  windSpeed: number | null; // km/h at 10 m
  windDirection: number | null; // ° (from)
  windGusts: number | null; // km/h
  pressure: number | null; // hPa MSL
  weatherCode: number | null; // WMO code
  airTemp: number | null; // °C
  precipitation: number | null; // mm
  /** Underwater visibility in metres — only set when a reliable source provides it (none of the free APIs do today). */
  visibility: number | null;
}

export interface MarineForecast {
  latitude: number;
  longitude: number;
  timezone: string;
  utcOffsetSeconds: number;
  hours: HourlyPoint[];
  provenance: DataProvenance[];
  /** Variables the source returned entirely empty for this location. */
  missingVariables: (keyof HourlyPoint)[];
}

export type RiskLevel = 'low' | 'moderate' | 'high' | 'very_high' | 'unknown';
export type ActivityLevel = 'low' | 'moderate' | 'favorable' | 'insufficient_data';

export interface Factor {
  key: string;
  /** -2 (very unfavourable) .. +2 (very favourable). For safety factors: 0 ok .. 3 very dangerous. */
  impact: number;
  /** i18n key + params for the explanation. */
  messageKey: string;
  params?: Record<string, string | number>;
}

export interface SafetyAssessment {
  level: RiskLevel;
  factors: Factor[];
  /** True if computed from the BHAR model rather than an official warning. */
  computed: true;
}

export interface ActivityAssessment {
  technique: Technique;
  level: ActivityLevel;
  /** 0..100, informative only; null when insufficient data. */
  score: number | null;
  factors: Factor[];
  safety: SafetyAssessment;
  /** Final recommendation: safety always wins over fish activity. */
  recommendation: 'go_possible' | 'caution' | 'not_recommended' | 'unknown';
}

export interface TideEvent {
  type: 'high' | 'low';
  ts: number;
  time: string;
  height: number; // m vs MSL
}

export interface TideInfo {
  events: TideEvent[];
  /** Current trend at reference time. */
  state: 'rising' | 'falling' | 'unknown';
  next: TideEvent | null;
  /** Amplitude between the last two opposite events (m). */
  range: number | null;
  verticalDatum: 'MSL';
  provenance: DataProvenance | null;
}

export interface Coordinates {
  lat: number;
  lon: number;
}

export type LocationVisibility = 'exact' | 'approximate' | 'region' | 'none';
