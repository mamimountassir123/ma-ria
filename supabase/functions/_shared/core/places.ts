/**
 * Moroccan coastal reference points (initial market). Coordinates are APPROXIMATE
 * reference points near each town's coast, used to query sea-side model cells
 * (Open-Meteo `cell_selection=sea`). They are not fishing spots.
 * Extensible internationally: add entries with another `country`.
 */
export interface Place {
  id: string;
  name: { fr: string; ar: string };
  aliases: string[]; // lowercase, used by the assistant (fr / ar / darija spellings)
  lat: number;
  lon: number;
  region: RegionId;
  country: 'MA';
  timezone: string;
}

export type RegionId = 'mediterranee' | 'detroit' | 'atlantique_nord' | 'atlantique_centre' | 'atlantique_sud' | 'sahara';

export const REGIONS: { id: RegionId; fr: string; ar: string }[] = [
  { id: 'mediterranee', fr: 'Méditerranée', ar: 'البحر الأبيض المتوسط' },
  { id: 'detroit', fr: 'Détroit de Gibraltar', ar: 'مضيق جبل طارق' },
  { id: 'atlantique_nord', fr: 'Atlantique Nord (Larache → Casablanca)', ar: 'الأطلسي الشمالي' },
  { id: 'atlantique_centre', fr: 'Atlantique Centre (El Jadida → Essaouira)', ar: 'الأطلسي الأوسط' },
  { id: 'atlantique_sud', fr: 'Atlantique Sud (Agadir → Tan-Tan)', ar: 'الأطلسي الجنوبي' },
  { id: 'sahara', fr: 'Côte saharienne (Tarfaya → Dakhla)', ar: 'الساحل الصحراوي' },
];

const TZ = 'Africa/Casablanca';
const p = (id: string, fr: string, ar: string, lat: number, lon: number, region: RegionId, aliases: string[] = []): Place => ({
  id, name: { fr, ar }, lat, lon, region, country: 'MA', timezone: TZ,
  aliases: [fr.toLowerCase(), ar, id, ...aliases],
});

export const PLACES: Place[] = [
  p('saidia', 'Saïdia', 'السعيدية', 35.11, -2.3, 'mediterranee', ['saidia']),
  p('nador', 'Nador', 'الناظور', 35.28, -2.93, 'mediterranee'),
  p('al-hoceima', 'Al Hoceïma', 'الحسيمة', 35.25, -3.93, 'mediterranee', ['al hoceima', 'hoceima', 'alhoceima']),
  p('mdiq', "M'diq", 'المضيق', 35.69, -5.3, 'mediterranee', ['mdiq', 'tetouan', 'tétouan', 'تطوان']),
  p('tanger', 'Tanger', 'طنجة', 35.79, -5.8, 'detroit', ['tangier', 'tanja', 'tanja']),
  p('larache', 'Larache', 'العرائش', 35.2, -6.16, 'atlantique_nord', ['laraiche']),
  p('mehdia', 'Mehdia / Kénitra', 'المهدية / القنيطرة', 34.26, -6.68, 'atlantique_nord', ['kenitra', 'kénitra', 'mehdia', 'القنيطرة', 'المهدية']),
  p('sale', 'Salé', 'سلا', 34.05, -6.83, 'atlantique_nord', ['sale', 'sala', 'slaa']),
  p('rabat', 'Rabat', 'الرباط', 34.02, -6.86, 'atlantique_nord', ['rbat']),
  p('mohammedia', 'Mohammedia', 'المحمدية', 33.71, -7.4, 'atlantique_nord', ['mohamedia', 'fedala']),
  p('casablanca', 'Casablanca', 'الدار البيضاء', 33.61, -7.65, 'atlantique_nord', ['casa', 'dar beida', 'البيضاء']),
  p('el-jadida', 'El Jadida', 'الجديدة', 33.26, -8.52, 'atlantique_centre', ['el jadida', 'jadida']),
  p('oualidia', 'Oualidia', 'الوليدية', 32.73, -9.04, 'atlantique_centre', ['walidia']),
  p('safi', 'Safi', 'آسفي', 32.3, -9.25, 'atlantique_centre', ['asfi']),
  p('essaouira', 'Essaouira', 'الصويرة', 31.51, -9.78, 'atlantique_centre', ['souira', 'mogador']),
  p('agadir', 'Agadir', 'أكادير', 30.42, -9.63, 'atlantique_sud', ['agadir']),
  p('sidi-ifni', 'Sidi Ifni', 'سيدي إفني', 29.38, -10.18, 'atlantique_sud', ['ifni']),
  p('tan-tan', 'Tan-Tan Plage', 'طانطان الشاطئ', 28.5, -11.33, 'atlantique_sud', ['tantan', 'el ouatia']),
  p('tarfaya', 'Tarfaya', 'طرفاية', 27.94, -12.93, 'sahara'),
  p('laayoune', 'Laâyoune Plage', 'العيون الشاطئ', 27.1, -13.43, 'sahara', ['laayoune', 'layoune']),
  p('boujdour', 'Boujdour', 'بوجدور', 26.13, -14.49, 'sahara'),
  p('dakhla', 'Dakhla', 'الداخلة', 23.7, -15.95, 'sahara'),
];

export const placeById = (id: string) => PLACES.find((x) => x.id === id) ?? null;

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '');

/** Find places mentioned in free text (fr/ar). Returns in order of appearance. */
export function findPlacesInText(text: string): Place[] {
  const n = norm(text);
  const hits: { place: Place; pos: number }[] = [];
  for (const pl of PLACES) {
    let best = -1;
    for (const a of pl.aliases) {
      const an = norm(a);
      if (an.length < 3) continue;
      const re = new RegExp(`(^|[^\\p{L}])${an.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}])`, 'u');
      const m = re.exec(n);
      if (m && (best === -1 || m.index < best)) best = m.index;
    }
    if (best >= 0) hits.push({ place: pl, pos: best });
  }
  return hits.sort((a, b) => a.pos - b.pos).map((h) => h.place);
}

/** Coastal sampling grid for map layers (one point per place). */
export const MAP_GRID = PLACES.map((x) => ({ id: x.id, lat: x.lat, lon: x.lon }));
