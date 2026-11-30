/**
 * Sun & Moon ephemerides (algorithms adapted from SunCalc by Vladimir Agafonkin, BSD-2,
 * based on "Astronomy Answers" formulas). Accuracy ≈ 1–2 minutes — sufficient for
 * planning, not for navigation. Solunar periods are a TRADITIONAL indicative method
 * (major = lunar transits ±1 h, minor = moonrise/moonset ±30 min), not a scientific guarantee.
 */

const PI = Math.PI;
const rad = PI / 180;
const dayMs = 86400000;
const J1970 = 2440588;
const J2000 = 2451545;
const e = rad * 23.4397;

const toJulian = (date: number) => date / dayMs - 0.5 + J1970;
const fromJulian = (j: number) => (j + 0.5 - J1970) * dayMs;
const toDays = (date: number) => toJulian(date) - J2000;

const rightAscension = (l: number, b: number) => Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
const declination = (l: number, b: number) => Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
const azimuth = (H: number, phi: number, dec: number) => Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
const altitude = (H: number, phi: number, dec: number) => Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
const siderealTime = (d: number, lw: number) => rad * (280.16 + 360.9856235 * d) - lw;
const astroRefraction = (h: number) => {
  if (h < 0) h = 0;
  return 0.0002967 / Math.tan(h + 0.00312536 / (h + 0.08901179));
};
const solarMeanAnomaly = (d: number) => rad * (357.5291 + 0.98560028 * d);
const eclipticLongitude = (M: number) => {
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const P = rad * 102.9372;
  return M + C + P + PI;
};
const sunCoords = (d: number) => {
  const M = solarMeanAnomaly(d);
  const L = eclipticLongitude(M);
  return { dec: declination(L, 0), ra: rightAscension(L, 0) };
};

const J0 = 0.0009;
const julianCycle = (d: number, lw: number) => Math.round(d - J0 - lw / (2 * PI));
const approxTransit = (Ht: number, lw: number, n: number) => J0 + (Ht + lw) / (2 * PI) + n;
const solarTransitJ = (ds: number, M: number, L: number) => J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
const hourAngle = (h: number, phi: number, d: number) => Math.acos((Math.sin(h) - Math.sin(phi) * Math.sin(d)) / (Math.cos(phi) * Math.cos(d)));
const observerAngle = (height: number) => (-2.076 * Math.sqrt(height)) / 60;

export interface SunTimes {
  sunrise: number | null;
  sunset: number | null;
  solarNoon: number;
  dawn: number | null; // civil
  dusk: number | null;
}

/** `date` = any instant within the wanted day (use local noon for stable results). */
export function getSunTimes(date: number, lat: number, lng: number): SunTimes {
  const lw = rad * -lng;
  const phi = rad * lat;
  const dh = observerAngle(0);
  const d = toDays(date);
  const n = julianCycle(d, lw);
  const ds = approxTransit(0, lw, n);
  const M = solarMeanAnomaly(ds);
  const L = eclipticLongitude(M);
  const dec = declination(L, 0);
  const Jnoon = solarTransitJ(ds, M, L);
  const getSetJ = (h: number) => {
    const w = hourAngle(h, phi, dec);
    if (Number.isNaN(w)) return null;
    const a = approxTransit(w, lw, n);
    return solarTransitJ(a, M, L);
  };
  const calc = (angleDeg: number) => {
    const h0 = (angleDeg + dh) * rad;
    const Jset = getSetJ(h0);
    if (Jset === null) return { rise: null, set: null };
    const Jrise = Jnoon - (Jset - Jnoon);
    return { rise: fromJulian(Jrise), set: fromJulian(Jset) };
  };
  const s = calc(-0.833);
  const c = calc(-6);
  return { sunrise: s.rise, sunset: s.set, solarNoon: fromJulian(Jnoon), dawn: c.rise, dusk: c.set };
}

function moonCoords(d: number) {
  const L = rad * (218.316 + 13.176396 * d);
  const M = rad * (134.963 + 13.064993 * d);
  const F = rad * (93.272 + 13.22935 * d);
  const l = L + rad * 6.289 * Math.sin(M);
  const b = rad * 5.128 * Math.sin(F);
  const dt = 385001 - 20905 * Math.cos(M);
  return { ra: rightAscension(l, b), dec: declination(l, b), dist: dt };
}

export function getMoonPosition(date: number, lat: number, lng: number) {
  const lw = rad * -lng;
  const phi = rad * lat;
  const d = toDays(date);
  const c = moonCoords(d);
  const H = siderealTime(d, lw) - c.ra;
  let h = altitude(H, phi, c.dec);
  h = h + astroRefraction(h);
  return { azimuth: azimuth(H, phi, c.dec), altitude: h, distance: c.dist };
}

export interface MoonIllumination {
  fraction: number; // 0..1
  phase: number; // 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter
  phaseName: 'new' | 'waxing_crescent' | 'first_quarter' | 'waxing_gibbous' | 'full' | 'waning_gibbous' | 'last_quarter' | 'waning_crescent';
}

export function getMoonIllumination(date: number): MoonIllumination {
  const d = toDays(date);
  const s = sunCoords(d);
  const m = moonCoords(d);
  const sdist = 149598000;
  const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
  const inc = Math.atan2(sdist * Math.sin(phi), m.dist - sdist * Math.cos(phi));
  const angle = Math.atan2(
    Math.cos(s.dec) * Math.sin(s.ra - m.ra),
    Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra),
  );
  const fraction = (1 + Math.cos(inc)) / 2;
  const phase = 0.5 + (0.5 * inc * (angle < 0 ? -1 : 1)) / PI;
  return { fraction, phase, phaseName: phaseName(phase) };
}

export function phaseName(p: number): MoonIllumination['phaseName'] {
  if (p < 0.03 || p >= 0.97) return 'new';
  if (p < 0.22) return 'waxing_crescent';
  if (p < 0.28) return 'first_quarter';
  if (p < 0.47) return 'waxing_gibbous';
  if (p < 0.53) return 'full';
  if (p < 0.72) return 'waning_gibbous';
  if (p < 0.78) return 'last_quarter';
  return 'waning_crescent';
}

/** Moon rise/set within [dayStart, dayStart+24h) — dayStart = local midnight as epoch ms. */
export function getMoonTimes(dayStart: number, lat: number, lng: number): { rise: number | null; set: number | null } {
  const hoursLater = (h: number) => dayStart + h * 3600000;
  const hc = 0.133 * rad;
  let h0 = getMoonPosition(dayStart, lat, lng).altitude - hc;
  let rise: number | null = null;
  let set: number | null = null;
  for (let i = 1; i <= 24; i += 2) {
    const h1 = getMoonPosition(hoursLater(i), lat, lng).altitude - hc;
    const h2 = getMoonPosition(hoursLater(i + 1), lat, lng).altitude - hc;
    const a = (h0 + h2) / 2 - h1;
    const b = (h2 - h0) / 2;
    const xe = -b / (2 * a);
    const ye = (a * xe + b) * xe + h1;
    const d = b * b - 4 * a * h1;
    let roots = 0;
    let x1 = 0;
    let x2 = 0;
    if (d >= 0) {
      const dx = Math.sqrt(d) / (Math.abs(a) * 2);
      x1 = xe - dx;
      x2 = xe + dx;
      if (Math.abs(x1) <= 1) roots++;
      if (Math.abs(x2) <= 1) roots++;
      if (x1 < -1) x1 = x2;
    }
    if (roots === 1) {
      if (h0 < 0) rise = i + x1;
      else set = i + x1;
    } else if (roots === 2) {
      rise = i + (ye < 0 ? x2 : x1);
      set = i + (ye < 0 ? x1 : x2);
    }
    if (rise !== null && set !== null) break;
    h0 = h2;
  }
  return {
    rise: rise !== null ? hoursLater(rise) : null,
    set: set !== null ? hoursLater(set) : null,
  };
}

/** Upper & lower lunar transits within the day (max / min altitude), 5-min sampling. */
export function getMoonTransits(dayStart: number, lat: number, lng: number): { upper: number | null; lower: number | null } {
  const step = 5 * 60000;
  let maxAlt = -Infinity;
  let minAlt = Infinity;
  let upper: number | null = null;
  let lower: number | null = null;
  const samples: { t: number; a: number }[] = [];
  for (let t = dayStart - step; t <= dayStart + dayMs + step; t += step) {
    samples.push({ t, a: getMoonPosition(t, lat, lng).altitude });
  }
  for (let i = 1; i < samples.length - 1; i++) {
    const { t, a } = samples[i];
    if (t < dayStart || t >= dayStart + dayMs) continue;
    if (a > samples[i - 1].a && a >= samples[i + 1].a && a > maxAlt) {
      maxAlt = a;
      upper = t;
    }
    if (a < samples[i - 1].a && a <= samples[i + 1].a && a < minAlt) {
      minAlt = a;
      lower = t;
    }
  }
  return { upper, lower };
}

export interface SolunarPeriod {
  type: 'major' | 'minor';
  start: number;
  end: number;
  center: number;
  cause: 'moon_upper_transit' | 'moon_lower_transit' | 'moonrise' | 'moonset';
}

export function getSolunarPeriods(dayStart: number, lat: number, lng: number): SolunarPeriod[] {
  const out: SolunarPeriod[] = [];
  const { upper, lower } = getMoonTransits(dayStart, lat, lng);
  const { rise, set } = getMoonTimes(dayStart, lat, lng);
  const H = 3600000;
  if (upper !== null) out.push({ type: 'major', center: upper, start: upper - H, end: upper + H, cause: 'moon_upper_transit' });
  if (lower !== null) out.push({ type: 'major', center: lower, start: lower - H, end: lower + H, cause: 'moon_lower_transit' });
  if (rise !== null) out.push({ type: 'minor', center: rise, start: rise - H / 2, end: rise + H / 2, cause: 'moonrise' });
  if (set !== null) out.push({ type: 'minor', center: set, start: set - H / 2, end: set + H / 2, cause: 'moonset' });
  return out.sort((a, b) => a.start - b.start);
}

/** Local midnight (epoch ms) of the day containing `ts`, for a fixed UTC offset. */
export function localDayStart(ts: number, utcOffsetSeconds: number): number {
  const local = ts + utcOffsetSeconds * 1000;
  return local - (((local % dayMs) + dayMs) % dayMs) - utcOffsetSeconds * 1000;
}

export interface AstroDay {
  dayStart: number;
  sun: SunTimes;
  moon: { rise: number | null; set: number | null } & MoonIllumination;
  solunar: SolunarPeriod[];
}

export function getAstroDay(ts: number, lat: number, lng: number, utcOffsetSeconds: number): AstroDay {
  const dayStart = localDayStart(ts, utcOffsetSeconds);
  const noon = dayStart + 12 * 3600000;
  return {
    dayStart,
    sun: getSunTimes(noon, lat, lng),
    moon: { ...getMoonTimes(dayStart, lat, lng), ...getMoonIllumination(noon) },
    solunar: getSolunarPeriods(dayStart, lat, lng),
  };
}
