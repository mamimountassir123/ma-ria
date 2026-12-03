import type { ImageSourcePropType } from 'react-native';
import { speciesPhoto } from '@bhar/core';

/**
 * Species photos bundled in the app (assets/species, from Wikimedia Commons — credits in
 * core/species_photos.ts). Bundled so they show on Android (Wikimedia rejects generic
 * user agents) and offline at sea. Falls back to a remote URL only for species without one.
 */
const LOCAL: Record<string, ImageSourcePropType> = {
  'anchois': require('../../assets/species/anchois.jpg'),
  'chinchard': require('../../assets/species/chinchard.jpg'),
  'congre': require('../../assets/species/congre.jpg'),
  'dente': require('../../assets/species/dente.jpg'),
  'dorade-royale': require('../../assets/species/dorade-royale.jpg'),
  'loup': require('../../assets/species/loup.jpg'),
  'maquereau': require('../../assets/species/maquereau.jpg'),
  'merlu': require('../../assets/species/merlu.jpg'),
  'merou': require('../../assets/species/merou.jpg'),
  'pageot': require('../../assets/species/pageot.jpg'),
  'pagre': require('../../assets/species/pagre.jpg'),
  'rouget': require('../../assets/species/rouget.jpg'),
  'sar': require('../../assets/species/sar.jpg'),
  'sardine': require('../../assets/species/sardine.jpg'),
  'seriole': require('../../assets/species/seriole.jpg'),
  'sole': require('../../assets/species/sole.jpg'),
  'thon-rouge': require('../../assets/species/thon-rouge.jpg'),
  'poulpe': require('../../assets/species/poulpe.jpg'),
  'calamar': require('../../assets/species/calamar.jpg'),
  'seiche': require('../../assets/species/seiche.jpg'),
  'courbine': require('../../assets/species/courbine.jpg'),
  'ombrine': require('../../assets/species/ombrine.jpg'),
  'tassergal': require('../../assets/species/tassergal.jpg'),
  'marbre': require('../../assets/species/marbre.jpg'),
  'dorade-grise': require('../../assets/species/dorade-grise.jpg'),
  'mulet': require('../../assets/species/mulet.jpg'),
  'saupe': require('../../assets/species/saupe.jpg'),
  'bonite': require('../../assets/species/bonite.jpg'),
  'bogue': require('../../assets/species/bogue.jpg'),
  'barracuda': require('../../assets/species/barracuda.jpg'),
  'liche': require('../../assets/species/liche.jpg'),
};

export function speciesImage(id: string, fallbackUrl?: string | null): ImageSourcePropType | null {
  return LOCAL[id] ?? (fallbackUrl ? { uri: fallbackUrl } : null);
}

export const speciesCredit = (id: string) => speciesPhoto(id);
