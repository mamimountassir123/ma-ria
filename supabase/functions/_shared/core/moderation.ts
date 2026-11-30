import { SPECIES, type Species } from './species.ts';

/**
 * Client + server shared moderation heuristics (the database enforces rate limits & RLS;
 * these checks give immediate feedback and feed the moderation queue).
 */

export interface SpamCheck {
  score: number; // 0..1
  reasons: string[];
  block: boolean; // reject immediately
  review: boolean; // accept but queue for moderators
}

const URL_RE = /\bhttps?:\/\/\S+|www\.\S+/gi;
const PHONE_RE = /(\+?212|0)[\s.-]?[5-7](?:[\s.-]?\d){8}/g;

export function checkSpam(text: string, recentTexts: string[] = [], postsLastHour = 0): SpamCheck {
  const reasons: string[] = [];
  let score = 0;
  const links = text.match(URL_RE)?.length ?? 0;
  if (links >= 3) { score += 0.5; reasons.push('many_links'); } else if (links > 0) { score += 0.15; reasons.push('link'); }
  if ((text.match(PHONE_RE)?.length ?? 0) > 0) { score += 0.2; reasons.push('phone_number'); }
  const letters = text.replace(/[^\p{L}]/gu, '');
  const upper = letters.replace(/[^A-Z]/g, '').length;
  if (letters.length > 20 && upper / letters.length > 0.7) { score += 0.15; reasons.push('shouting'); }
  if (/(.)\1{9,}/u.test(text)) { score += 0.2; reasons.push('repeated_chars'); }
  const normalized = text.trim().toLowerCase();
  if (normalized.length > 10 && recentTexts.some((r) => r.trim().toLowerCase() === normalized)) {
    score += 0.5; reasons.push('duplicate');
  }
  if (postsLastHour >= 10) { score += 0.5; reasons.push('rate'); }
  if (/\b(vente|à vendre|promo|whatsapp|bitcoin|crypto|casino)\b/i.test(text)) { score += 0.2; reasons.push('commercial'); }
  score = Math.min(1, score);
  return { score, reasons, block: score >= 0.8, review: score >= 0.4 };
}

/**
 * Catch publication guard: refuses catches of species whose protection status is VERIFIED
 * as protected, and flags sizes below a VERIFIED legal minimum. Unverified data never blocks
 * (we cannot invent rules) but the post shows the regulation disclaimer.
 */
export function checkCatch(speciesId: string | null, sizeCm: number | null, list: Species[] = SPECIES):
  { allowed: boolean; reason?: 'protected' | 'below_legal_size'; warnUnverified: boolean } {
  if (!speciesId) return { allowed: true, warnUnverified: false };
  const s = list.find((x) => x.id === speciesId);
  if (!s) return { allowed: true, warnUnverified: true };
  const p = s.protectionStatus;
  if (p.verification === 'verified' && p.value && /prot[eé]g|interdit|protected|prohibited/i.test(p.value)) {
    return { allowed: false, reason: 'protected', warnUnverified: false };
  }
  const m = s.legalMinSize;
  if (m.verification === 'verified' && m.value && m.value.unit === 'cm' && sizeCm !== null && sizeCm < m.value.value) {
    return { allowed: false, reason: 'below_legal_size', warnUnverified: false };
  }
  return { allowed: true, warnUnverified: m.verification !== 'verified' };
}
