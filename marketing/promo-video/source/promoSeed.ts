// TEMPORAIRE — jeu de données ILLUSTRATIF pour la vidéo promo uniquement. Ne pas committer.
import { publicLocation, type FishingSeason } from '@bhar/core';

const ago = (h: number) => new Date(Date.now() - h * 3600000).toISOString();
const A: FishingSeason[] = ['autumn'];
const AW: FishingSeason[] = ['autumn', 'winter'];
const SA: FishingSeason[] = ['spring', 'autumn'];

type Sp = { species_id: string; seasons: FishingSeason[]; baits: string | null; bait_note: string | null };
const sp = (species_id: string, seasons: FishingSeason[], baits: string | null = null, bait_note: string | null = null): Sp => ({ species_id, seasons, baits, bait_note });

export const PROMO_AUTHOR = 'promo-yassine';
const authors = ['promo-yassine', 'promo-karim', 'promo-said'];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function promoSpots(): any[] {
  let n = 0;
  const mk = (city_id: string, name: string, place_type: string, techniques: string[], lat: number, lon: number, species: Sp[], extra: Record<string, unknown> = {}) => {
    n += 1;
    const vis = (extra.location_visibility as 'exact' | 'approximate') ?? 'approximate';
    const loc = publicLocation(lat, lon, vis, null);
    return {
      id: `promo-${n}`, author_id: authors[n % 3], city_id, name, place_type, techniques,
      description: null, access_info: null, dangers: null, best_time: null,
      location_visibility: vis, public_lat: loc.lat, public_lon: loc.lon, exactLat: lat, exactLon: lon,
      status: 'published', rejection_reason: null, is_removed: false, created_at: ago(n * 7), updated_at: ago(n * 7),
      species, photos: [], ...extra,
    };
  };
  const photos = [1, 2, 3].map((i) => ({ path: `promo/spot${i}.jpg`, url: `/promo/spot${i}.jpg`, kind: 'image' }));
  return [
    mk('mohammedia', 'الصخور الكبار', 'rocks', ['rod', 'spinning', 'surfcasting'], 33.7205, -7.372, [
      sp('loup', AW, 'سردين، كروفيت', 'كيتشد مزيان ملي كيكون البحر شوية مقلّب.'),
      sp('dorade-royale', A, 'بوزروك، كروفيت'),
      sp('sar', SA, 'دود، كروفيت'),
    ], {
      author_id: 'promo-yassine', created_at: ago(2), updated_at: ago(2), location_visibility: 'exact', photos,
      description: 'بلاصة زوينة للصيد بالقصبة: حجر ورملة. مزيانة فالصباح بكري.',
      access_info: 'الطريق قريبة، 5 دقايق على رجليك.',
      dangers: 'الحجر كيزلق ملي كيطلع البحر. ما تمشيش بوحدك.',
      best_time: 'الصباح بكري ومع الطلوع ديال البحر.',
    }),
    mk('mohammedia', 'شاطئ الرملة الكحلة', 'beach', ['surfcasting'], 33.708, -7.395, [sp('loup', AW, 'سردين'), sp('sole', A)]),
    mk('mohammedia', 'الحاجز ديال المرسى', 'jetty', ['rod', 'spinning'], 33.735, -7.33, [sp('maquereau', A, 'ريشة'), sp('sar', SA)]),
    mk('mohammedia', 'صخور الغابة', 'rocks', ['rod'], 33.69, -7.43, [sp('sar', SA, 'دود'), sp('pageot', A)]),
    mk('casablanca', 'صخور عين الذياب', 'rocks', ['rod', 'spinning'], 33.5925, -7.705, [sp('loup', AW), sp('sar', SA)]),
    mk('casablanca', 'الكورنيش الغربي', 'rocks', ['rod'], 33.608, -7.656, [sp('dorade-royale', A), sp('pageot', A)]),
    mk('casablanca', 'شاطئ دار بوعزة', 'beach', ['surfcasting'], 33.53, -7.82, [sp('loup', AW), sp('sole', A)]),
    mk('rabat', 'صخور الأوداية', 'rocks', ['rod'], 34.033, -6.84, [sp('sar', SA), sp('loup', AW)]),
    mk('rabat', 'شاطئ الهرهورة', 'beach', ['surfcasting'], 33.95, -6.94, [sp('loup', AW)]),
    mk('sale', 'صخور سيدي موسى', 'rocks', ['rod', 'spinning'], 34.06, -6.81, [sp('sar', SA), sp('dorade-royale', A)]),
    mk('sale', 'شاطئ الأمم', 'beach', ['surfcasting'], 34.11, -6.75, [sp('loup', AW)]),
    mk('el-jadida', 'الحاجز ديال الجديدة', 'jetty', ['rod'], 33.256, -8.51, [sp('maquereau', A), sp('sar', SA)]),
    mk('el-jadida', 'صخور سيدي بوزيد', 'rocks', ['rod', 'ghtis'], 33.23, -8.56, [sp('dorade-royale', A), sp('loup', AW)]),
    mk('oualidia', 'شاطئ الوليدية', 'beach', ['surfcasting'], 32.74, -9.04, [sp('loup', AW)]),
    mk('safi', 'جرف آسفي', 'cliff', ['rod'], 32.31, -9.25, [sp('sar', SA), sp('pageot', A)]),
    mk('essaouira', 'صخور الصويرة', 'rocks', ['rod', 'spinning'], 31.51, -9.775, [sp('loup', AW), sp('maquereau', A)]),
    mk('essaouira', 'شاطئ سيدي كاوكي', 'beach', ['surfcasting'], 31.35, -9.8, [sp('loup', AW)]),
    mk('agadir', 'صخور أنزا', 'rocks', ['rod'], 30.45, -9.65, [sp('sar', SA), sp('pageot', A)]),
    mk('agadir', 'شاطئ تغازوت', 'beach', ['surfcasting', 'spinning'], 30.54, -9.71, [sp('loup', AW)]),
    mk('tanger', 'صخور أشقار', 'rocks', ['rod', 'spinning'], 35.76, -5.93, [sp('dorade-royale', A), sp('sar', SA)]),
    mk('tanger', 'الحاجز ديال طنجة', 'jetty', ['rod'], 35.79, -5.82, [sp('maquereau', A)]),
    mk('al-hoceima', 'صخور الحسيمة', 'rocks', ['rod', 'ghtis'], 35.25, -3.92, [sp('sar', SA)]),
    mk('mdiq', 'الحاجز ديال المضيق', 'jetty', ['rod'], 35.69, -5.31, [sp('dorade-royale', A)]),
    mk('dakhla', 'شاطئ الداخلة', 'beach', ['surfcasting'], 23.71, -15.93, [sp('loup', AW), sp('dorade-royale', A)]),
    mk('larache', 'صخور العرائش', 'rocks', ['rod'], 35.2, -6.16, [sp('loup', AW)]),
  ];
}
