import type { PublicPlaceKind } from './public_places.ts';

/**
 * Photos d'illustration pour les cartes « Spots près de vous », par TYPE de lieu (pas la photo du lieu
 * affiché) : Wikimedia Commons, licences libres, crédit affiché sur chaque carte. Relevé du 07/12/2026.
 */
export interface PlacePhoto { file: 'port' | 'beach' | 'cape' | 'rocks' | 'harbour'; title: string; artist: string; license: string; url: string }

const P = {
  port: { file: 'port', title: 'Fishing boats in the port of Essaouira, 2008', artist: 'DimiTalen', license: 'CC0', url: 'https://commons.wikimedia.org/wiki/File:Fishing_boats_in_the_port_of_Essaouira,_2008.jpg' },
  beach: { file: 'beach', title: 'Taghazout beach sunset', artist: 'Elyassini yassine', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Taghazout_beach_sunset.jpg' },
  cape: { file: 'cape', title: 'Cap Spartel 4', artist: 'Ideophagous', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Cap_Spartel_4.jpg' },
  rocks: { file: 'rocks', title: 'Plage des Nations', artist: 'Laffitte Jean-Claude', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Plage_des_Nations.JPG' },
  harbour: { file: 'harbour', title: 'Photo du Port de Tanger Ville 072', artist: 'Jobt1962', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Photo_du_Port_de_Tanger_Ville_072.jpg' },
} as const satisfies Record<string, PlacePhoto>;

const BY_KIND: Partial<Record<PublicPlaceKind, PlacePhoto>> = {
  port: P.port, beach: P.beach, cape: P.cape, fishing: P.rocks, jetty: P.harbour, breakwater: P.harbour,
};

export const placePhoto = (kind: PublicPlaceKind): PlacePhoto | null => BY_KIND[kind] ?? null;
export const PLACE_PHOTOS: PlacePhoto[] = Object.values(P);
