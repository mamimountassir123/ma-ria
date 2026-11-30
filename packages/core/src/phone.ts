/**
 * Phone number normalisation for SMS sign-in (E.164). Pure function, no dependency.
 * Countries offered in the app: North Africa (Morocco by default).
 * Returns null when the input is not a plausible MOBILE number — we never "guess" missing digits.
 */
export type PhoneCountryId = 'MA' | 'DZ' | 'TN' | 'LY' | 'EG' | 'MR';

export interface PhoneCountry {
  id: PhoneCountryId;
  dial: string;            // country calling code, without "+"
  flag: string;
  name: { fr: string; ar: string; en: string };
  example: string;         // national format, as people write it
  /** National significant number of a mobile line (what follows the country code). */
  mobile: RegExp;
}

// Mobile ranges from the national numbering plans (ITU-T E.164 assignments), kept deliberately broad.
export const PHONE_COUNTRIES: PhoneCountry[] = [
  { id: 'MA', dial: '212', flag: '🇲🇦', name: { fr: 'Maroc', ar: 'المغرب', en: 'Morocco' }, example: '06 12 34 56 78', mobile: /^[5-8]\d{8}$/ },
  { id: 'DZ', dial: '213', flag: '🇩🇿', name: { fr: 'Algérie', ar: 'الجزائر', en: 'Algeria' }, example: '05 51 23 45 67', mobile: /^[5-7]\d{8}$/ },
  { id: 'TN', dial: '216', flag: '🇹🇳', name: { fr: 'Tunisie', ar: 'تونس', en: 'Tunisia' }, example: '20 123 456', mobile: /^[2-9]\d{7}$/ },
  { id: 'LY', dial: '218', flag: '🇱🇾', name: { fr: 'Libye', ar: 'ليبيا', en: 'Libya' }, example: '091 234 5678', mobile: /^9[1-6]\d{7}$/ },
  { id: 'EG', dial: '20', flag: '🇪🇬', name: { fr: 'Égypte', ar: 'مصر', en: 'Egypt' }, example: '010 1234 5678', mobile: /^1[0125]\d{8}$/ },
  { id: 'MR', dial: '222', flag: '🇲🇷', name: { fr: 'Mauritanie', ar: 'موريتانيا', en: 'Mauritania' }, example: '22 12 34 56', mobile: /^[2-4]\d{7}$/ },
];

export const DEFAULT_COUNTRY_CODE = '212'; // Maroc

export const phoneCountryById = (id: string) => PHONE_COUNTRIES.find((c) => c.id === id) ?? null;

/** Country (among those offered) whose calling code starts this international number, if any. */
const countryOf = (digits: string) => PHONE_COUNTRIES.find((c) => digits.startsWith(c.dial)) ?? null;

export function normalizePhone(input: string, countryCode: string = DEFAULT_COUNTRY_CODE): string | null {
  const raw = (input ?? '').trim();
  if (!raw) return null;
  // Only digits, spaces, dots, dashes, parentheses and a leading + are accepted.
  if (!/^\+?[\d\s.\-()]+$/.test(raw)) return null;
  let digits = raw.replace(/\D/g, '');
  const home = PHONE_COUNTRIES.find((c) => c.dial === countryCode) ?? null;
  if (raw.startsWith('+')) {
    // already international
  } else if (digits.startsWith('00')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0')) {
    digits = countryCode + digits.slice(1); // national trunk prefix
  } else if (!(digits.startsWith(countryCode) && (!home || home.mobile.test(digits.slice(countryCode.length))))) {
    digits = countryCode + digits;
  }
  const c = countryOf(digits);
  if (c) return c.mobile.test(digits.slice(c.dial.length)) ? `+${digits}` : null;
  // Other countries: E.164 allows 8 to 15 digits, never starting with 0.
  return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
}

/** One-time SMS codes are 6 digits (Supabase default). */
export const isValidOtp = (code: string) => /^\d{6}$/.test((code ?? '').trim());

/** Codes sent by e-mail: 6 digits by default, up to 10 if the project is configured so. */
export const isValidEmailOtp = (code: string) => /^\d{6,10}$/.test((code ?? '').trim());

/** Plausible e-mail address (one @, a dot in the domain, no spaces). The server does the real check. */
export const isValidEmail = (input: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((input ?? '').trim());
