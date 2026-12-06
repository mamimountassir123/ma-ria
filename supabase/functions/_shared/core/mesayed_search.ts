import { PUBLIC_PLACES, type PublicPlace } from './public_places.ts';
import { spotCities } from './spots.ts';
import type { Place } from './places.ts';

/**
 * Recherche Mesayed (choix du propriétaire, 06/12/2026) : on tape une ville ou une plage / un port,
 * en français, en arabe ou en darija. Insensible aux majuscules, aux accents (é → e) et aux
 * variantes de l'alif (أ إ آ → ا), de la ta marbouta (ة → ه) et du alif maqsura (ى → ي).
 */
export function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    // Variantes arabes AVANT la décomposition (sinon أ devient ا + hamza séparée).
    .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .normalize('NFD').replace(/[̀-ͯ]/g, '') // accents latins
    .replace(/[ً-ٕـ]/g, '') // harakat, hamza suscrite et tatweel
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export interface CityMatch {
  city: Place;
  /** Plages, ports, digues… de cette ville dont le nom correspond (vide si c'est la ville qui correspond). */
  places: PublicPlace[];
}

/** Villes correspondant à la recherche, par leur nom ou par le nom d'un de leurs lieux publics. */
export function searchSpotCities(query: string): CityMatch[] {
  const q = normalizeSearch(query);
  if (!q) return spotCities().map((city) => ({ city, places: [] }));
  const hit = (s: string | null | undefined) => !!s && normalizeSearch(s).includes(q);
  return spotCities().flatMap((city) => {
    const byName = hit(city.name.fr) || hit(city.name.ar) || city.aliases.some(hit);
    const places = PUBLIC_PLACES.filter((p) => p.cityId === city.id && (hit(p.name) || hit(p.nameAr)));
    return byName || places.length ? [{ city, places: byName ? [] : places }] : [];
  });
}
