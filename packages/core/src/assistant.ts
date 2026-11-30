import type { Lang, MarineForecast, Technique } from './types.ts';
import { TECHNIQUES } from './types.ts';
import { findPlacesInText, PLACES, type Place } from './places.ts';
import { analyzeTide } from './tides.ts';
import { assessActivity } from './fishing.ts';
import { assessSafety, riskRank } from './safety.ts';
import { baseLang, formatLocalDate, formatLocalDateTime, t } from './i18n.ts';
import { tsToLocalIso } from './tides.ts';
import type { CalendarEntry } from './species.ts';
import { SPECIES } from './species.ts';

/**
 * Rule-based BHAR assistant (no paid LLM required). Every answer is built ONLY from data
 * available in BHAR and every part is labelled: fact / forecast / observation / advice.
 */

export type AnswerKind = 'fact' | 'forecast' | 'observation' | 'advice';
export interface AnswerPart { kind: AnswerKind; text: string }
export interface AssistantAnswer {
  intent: Intent;
  places: string[];
  parts: AnswerPart[];
}

export type Intent = 'calm' | 'tide' | 'rock' | 'technique' | 'species_season' | 'compare' | 'unknown';

export interface AssistantDeps {
  getForecast: (place: Place) => Promise<MarineForecast>;
  calendar?: CalendarEntry[];
  recentObservations?: (place: Place) => Promise<{ author: string; createdAt: string; text: string }[]>;
  now?: number;
  defaultPlaceId?: string;
}

const has = (q: string, words: string[]) => words.some((w) => q.includes(w));

export function detectIntent(raw: string): Intent {
  const q = raw.toLowerCase();
  const places = findPlacesInText(raw);
  if (has(q, ['compar', 'قارن', 'مقارنة', ' vs ']) && places.length >= 2) return 'compare';
  if (has(q, ['pleine mer', 'basse mer', 'marée', 'maree', 'المد', 'الجزر', 'lmed', 'tide'])) return 'tide';
  if (has(q, ['rocher', 'rock', 'الصخور', 'الصخر', 'جرف'])) return 'rock';
  if (has(q, ['technique', 'تقنية', 'quelle pêche', 'comment pêcher'])) return 'technique';
  if (has(q, ['saison', 'saisonnier', 'quels poissons', 'موسم', 'الأسماك', 'الحوت'])) return 'species_season';
  if (has(q, ['calme', 'mer ', 'vagues', 'houle', 'هادئ', 'هادئة', 'البحر', 'الموج', 'vent', 'الريح'])) return 'calm';
  return 'unknown';
}

/** Resolve the target local date (YYYY-MM-DD) from the question. */
export function targetDates(raw: string, now: number, utcOffsetSeconds: number): string[] {
  const q = raw.toLowerCase();
  const today = tsToLocalIso(now, utcOffsetSeconds).slice(0, 10);
  const plusDays = (n: number) => tsToLocalIso(now + n * 86400000, utcOffsetSeconds).slice(0, 10);
  if (has(q, ['après-demain', 'apres-demain', 'apres demain', 'بعد غد'])) return [plusDays(2)];
  if (has(q, ['demain', 'غدا', 'غداً', 'غدًا', 'ghedda'])) return [plusDays(1)];
  if (has(q, ['week-end', 'weekend', 'week end', 'الويكاند', 'نهاية الأسبوع', 'عطلة'])) {
    const dow = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10))).getUTCDay();
    const toSat = (6 - dow + 7) % 7;
    return toSat === 0 ? [today, plusDays(1)] : dow === 0 ? [today] : [plusDays(toSat), plusDays(toSat + 1)];
  }
  return [today];
}

function daySummary(f: MarineForecast, date: string) {
  const hrs = f.hours.filter((h) => h.time.startsWith(date) && +h.time.slice(11, 13) >= 6 && +h.time.slice(11, 13) <= 20);
  const vals = (k: 'waveHeight' | 'windSpeed' | 'windGusts' | 'swellPeriod') => hrs.map((h) => h[k]).filter((x): x is number => x !== null);
  const max = (a: number[]) => (a.length ? Math.max(...a) : null);
  const min = (a: number[]) => (a.length ? Math.min(...a) : null);
  return {
    hours: hrs,
    waveMin: min(vals('waveHeight')), waveMax: max(vals('waveHeight')),
    windMax: max(vals('windSpeed')), gustMax: max(vals('windGusts')), periodMax: max(vals('swellPeriod')),
  };
}

const r1 = (x: number | null) => (x === null ? '—' : x.toFixed(1));
const r0 = (x: number | null) => (x === null ? '—' : String(Math.round(x)));

function calmText(lang: Lang, place: Place, date: string, s: ReturnType<typeof daySummary>): AnswerPart[] {
  if (s.waveMax === null) return [{ kind: 'fact', text: t(lang, 'assistant.no_data') }];
  const calm = s.waveMax < 1 && (s.windMax ?? 0) < 20;
  const rough = s.waveMax >= 2 || (s.windMax ?? 0) >= 38;
  const day = formatLocalDate(date, lang);
  const name = place.name[baseLang(lang)];
  const parts: AnswerPart[] = [];
  if (baseLang(lang) === 'ar') {
    parts.push({ kind: 'forecast', text: `${name}، ${day} (6:00–20:00): أمواج بين ${r1(s.waveMin)} و${r1(s.waveMax)} م، ريح حتى ${r0(s.windMax)} كم/س، هبات حتى ${r0(s.gustMax)} كم/س.` });
    parts.push({ kind: 'advice', text: calm ? 'البحر يُتوقع أن يكون هادئاً نسبياً.' : rough ? 'البحر يُتوقع أن يكون مضطرباً: الحذر واجب.' : 'بحر متوسط: تتبع التطور ساعة بساعة.' });
  } else {
    parts.push({ kind: 'forecast', text: `${name}, ${day} (6 h–20 h) : vagues entre ${r1(s.waveMin)} et ${r1(s.waveMax)} m, vent jusqu'à ${r0(s.windMax)} km/h, rafales jusqu'à ${r0(s.gustMax)} km/h.` });
    parts.push({ kind: 'advice', text: calm ? 'La mer devrait être plutôt calme.' : rough ? 'La mer devrait être agitée : prudence.' : 'Mer moyenne : suivez l\'évolution heure par heure.' });
  }
  return parts;
}

export async function answer(question: string, lang: Lang, deps: AssistantDeps): Promise<AssistantAnswer> {
  const now = deps.now ?? Date.now();
  const intent = detectIntent(question);
  let places = findPlacesInText(question);
  if (!places.length && deps.defaultPlaceId) {
    const d = PLACES.find((p) => p.id === deps.defaultPlaceId);
    if (d) places = [d];
  }
  const out: AssistantAnswer = { intent, places: places.map((p) => p.id), parts: [] };
  if (intent === 'unknown') {
    out.parts.push({ kind: 'advice', text: t(lang, 'assistant.unknown') });
    return out;
  }
  if (!places.length && intent !== 'species_season') {
    out.parts.push({ kind: 'fact', text: t(lang, 'assistant.unknown_place', { list: PLACES.map((p) => p.name[baseLang(lang)]).join(', ') }) });
    return out;
  }

  try {
    if (intent === 'species_season') {
      const month = new Date(now).getUTCMonth() + 1;
      const region = places[0]?.region;
      const entries = (deps.calendar ?? []).filter((e) => e.verification === 'verified' && e.kind === 'presence' && e.months.includes(month) && (!region || e.region === region));
      if (!entries.length) {
        out.parts.push({ kind: 'fact', text: t(lang, 'cal.empty') });
      } else {
        const names = entries.map((e) => SPECIES.find((s) => s.id === e.speciesId)).filter(Boolean).map((s) => (baseLang(lang) === 'ar' ? s!.arName : s!.frName));
        out.parts.push({ kind: 'fact', text: (baseLang(lang) === 'ar' ? 'أنواع موثقة كحاضرة هذا الشهر: ' : 'Espèces documentées comme présentes ce mois-ci : ') + names.join(', ') });
      }
      return out;
    }

    const forecasts = await Promise.all(places.slice(0, 2).map((p) => deps.getForecast(p)));
    const f0 = forecasts[0];
    const dates = targetDates(question, now, f0.utcOffsetSeconds);

    if (intent === 'tide') {
      const tide = analyzeTide(f0.hours, now, f0.utcOffsetSeconds);
      const wantLow = has(question.toLowerCase(), ['basse', 'الجزر', 'low']);
      const ev = tide.events.find((e) => e.ts > now && e.type === (wantLow ? 'low' : 'high'));
      if (!ev) out.parts.push({ kind: 'fact', text: t(lang, 'assistant.no_data') });
      else {
        const label = t(lang, ev.type === 'high' ? 'tide.high' : 'tide.low');
        out.parts.push({ kind: 'forecast', text: `${label} — ${places[0].name[baseLang(lang)]} : ${formatLocalDateTime(ev.time, lang)} (${ev.height.toFixed(2)} m / NMM).` });
        out.parts.push({ kind: 'fact', text: t(lang, 'tide.computed') });
      }
      return out;
    }

    if (intent === 'compare') {
      for (let k = 0; k < forecasts.length; k++) {
        for (const d of dates.slice(0, 1)) out.parts.push(...calmText(lang, places[k], d, daySummary(forecasts[k], d)).filter((p) => p.kind === 'forecast'));
      }
      const s = forecasts.map((f) => daySummary(f, dates[0]));
      if (s.every((x) => x.waveMax !== null)) {
        const better = s[0].waveMax! + (s[0].windMax ?? 0) / 20 <= s[1].waveMax! + (s[1].windMax ?? 0) / 20 ? 0 : 1;
        out.parts.push({ kind: 'advice', text: baseLang(lang) === 'ar' ? `الظروف تبدو أهدأ في ${places[better].name.ar}.` : `Conditions a priori plus calmes à ${places[better].name.fr}.` });
      }
      return out;
    }

    if (intent === 'calm') {
      for (const d of dates) out.parts.push(...calmText(lang, places[0], d, daySummary(f0, d)));
      return out;
    }

    // rock / technique: evaluate techniques over the target day(s)
    const techs: Technique[] = intent === 'rock' ? ['rock_fishing'] : TECHNIQUES;
    const ctx = { lat: places[0].lat, lon: places[0].lon, utcOffsetSeconds: f0.utcOffsetSeconds };
    const results = techs.map((tech) => {
      let best: { score: number; time: string; risk: string } | null = null;
      let worstRisk = -1;
      f0.hours.forEach((h, i) => {
        if (!dates.some((d) => h.time.startsWith(d))) return;
        const a = assessActivity(f0.hours, i, tech, ctx);
        worstRisk = Math.max(worstRisk, riskRank(a.safety.level));
        if (a.score !== null && riskRank(a.safety.level) <= 0 && a.safety.level !== 'unknown' && (!best || a.score > best.score)) {
          best = { score: a.score, time: h.time, risk: a.safety.level };
        }
      });
      return { tech, best: best as { score: number; time: string; risk: string } | null, worstRisk };
    });
    if (intent === 'rock') {
      const r = results[0];
      const safetyNow = f0.hours.findIndex((h) => dates.some((d) => h.time.startsWith(d)));
      const sa = safetyNow >= 0 ? assessSafety(f0.hours, safetyNow, 'rock_fishing') : null;
      if (!r.best) {
        out.parts.push({ kind: 'forecast', text: baseLang(lang) === 'ar' ? 'لا توجد فترة آمنة (خطر ضعيف) للصيد من الصخور في التوقعات لهذا اليوم.' : 'Aucune période à risque faible pour la pêche depuis les rochers dans les prévisions de ce jour.' });
      } else {
        out.parts.push({ kind: 'forecast', text: baseLang(lang) === 'ar' ? `أفضل فترة محسوبة: ${formatLocalDateTime(r.best.time, lang)} (مؤشر ${r.best.score}/100، خطر ${t(lang, 'risk.' + r.best.risk)}).` : `Meilleure période calculée : ${formatLocalDateTime(r.best.time, lang)} (indice ${r.best.score}/100, risque ${t(lang, 'risk.' + r.best.risk).toLowerCase()}).` });
      }
      if (r.worstRisk >= 2) out.parts.push({ kind: 'advice', text: t(lang, 'reco.not_recommended') + ' — ' + t(lang, 'reco.safety_wins') });
      if (sa) out.parts.push(...sa.factors.filter((f) => f.impact >= 1).slice(0, 3).map((f) => ({ kind: 'forecast' as const, text: t(lang, f.messageKey, f.params) })));
      out.parts.push({ kind: 'advice', text: t(lang, 'activity.disclaimer') });
      return out;
    }
    const ranked = results.filter((r) => r.best).sort((a, b) => b.best!.score - a.best!.score);
    if (!ranked.length) out.parts.push({ kind: 'forecast', text: t(lang, 'home.no_window') });
    else {
      out.parts.push({
        kind: 'advice',
        text: (baseLang(lang) === 'ar' ? 'حسب التوقعات، التقنيات الأنسب: ' : 'D\'après les prévisions, techniques les mieux adaptées : ') +
          ranked.slice(0, 3).map((r) => `${t(lang, 'tech.' + r.tech)} (${r.best!.score}/100, ${formatLocalDateTime(r.best!.time, lang)})`).join(' ; '),
      });
    }
    out.parts.push({ kind: 'advice', text: t(lang, 'activity.disclaimer') });
    if (deps.recentObservations) {
      const obs = await deps.recentObservations(places[0]);
      for (const o of obs.slice(0, 2)) out.parts.push({ kind: 'observation', text: `${o.author} (${o.createdAt.slice(0, 16).replace('T', ' ')}) : ${o.text}` });
    }
    return out;
  } catch {
    out.parts = [{ kind: 'fact', text: t(lang, 'assistant.no_data') }];
    return out;
  }
}
