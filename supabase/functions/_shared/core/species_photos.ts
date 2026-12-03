/**
 * Species photos — only freely licensed images from Wikimedia Commons, each with its author,
 * licence and source page (shown under the photo). A species without a verified entry has no photo.
 */
export interface SpeciesPhoto {
  url: string;
  author: string | null;
  license: string | null;
  licenseUrl: string | null;
  sourceUrl: string;
}

// Retrieved from Wikimedia Commons (image info API) on 2026-11-19.
export const SPECIES_PHOTOS: Record<string, SpeciesPhoto> = {
  loup: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Sealife%2C_Bray%2C_Ireland._%286985874908%29.jpg/960px-Sealife%2C_Bray%2C_Ireland._%286985874908%29.jpg",
    author: "Miguel Mendez from Malahide, Ireland",
    license: "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sealife,_Bray,_Ireland._(6985874908).jpg"
  },
  'dorade-royale': {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bb/Sparus_aurata%2C_Alpes-Maritimes%2C_Provence-Alpes-C%C3%B4te_d%27Azur%2C_FR_imported_from_iNaturalist_photo_207799710.jpg/960px-Sparus_aurata%2C_Alpes-Maritimes%2C_Provence-Alpes-C%C3%B4te_d%27Azur%2C_FR_imported_from_iNaturalist_photo_207799710.jpg",
    author: "Julien Renoult",
    license: "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sparus_aurata,_Alpes-Maritimes,_Provence-Alpes-C%C3%B4te_d%27Azur,_FR_imported_from_iNaturalist_photo_207799710.jpg"
  },
  pagre: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Pagrus_pagrus_579910017_%28cropped%29.jpg/960px-Pagrus_pagrus_579910017_%28cropped%29.jpg",
    author: "Julien Renoult",
    license: "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Pagrus_pagrus_579910017_(cropped).jpg"
  },
  maquereau: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Scomber_scombrus_217326414.jpg/960px-Scomber_scombrus_217326414.jpg",
    author: "Mikael Nyman",
    license: "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Scomber_scombrus_217326414.jpg"
  },
  chinchard: {
    url: "https://upload.wikimedia.org/wikipedia/commons/7/7d/Atlantic_Horse_Mackerel.jpg",
    author: "Kare Kare",
    license: "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Atlantic_Horse_Mackerel.jpg"
  },
  sardine: {
    url: "https://upload.wikimedia.org/wikipedia/commons/6/6a/Sardina_pilchardus_2011.jpg",
    author: "Citron",
    license: "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sardina_pilchardus_2011.jpg"
  },
  merlu: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/01/Merluccius_merluccius.002_-_Aquarium_Finisterrae.JPG/960px-Merluccius_merluccius.002_-_Aquarium_Finisterrae.JPG",
    author: "Fernando Losada Rodríguez",
    license: "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Merluccius_merluccius.002_-_Aquarium_Finisterrae.JPG"
  },
  rouget: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Mullus_surmuletus.jpg/960px-Mullus_surmuletus.jpg",
    author: "Hans Hillewaert",
    license: "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Mullus_surmuletus.jpg"
  },
  congre: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e5/European_conger.jpg/960px-European_conger.jpg",
    author: "West Brom 4ever",
    license: "Public domain",
    "licenseUrl": null,
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:European_conger.jpg"
  },
  dente: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/92/Dentex_dentex_Canary.jpg/960px-Dentex_dentex_Canary.jpg",
    author: "michael_bommerer",
    license: "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Dentex_dentex_Canary.jpg"
  },
  merou: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a9/Mero_%28Epinephelus_marginatus%29%2C_Cabo_de_Palos%2C_Espa%C3%B1a%2C_2022-07-15%2C_DD_34.jpg/960px-Mero_%28Epinephelus_marginatus%29%2C_Cabo_de_Palos%2C_Espa%C3%B1a%2C_2022-07-15%2C_DD_34.jpg",
    author: "Diego Delso",
    license: "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Mero_(Epinephelus_marginatus),_Cabo_de_Palos,_Espa%C3%B1a,_2022-07-15,_DD_34.jpg"
  },
  'thon-rouge': {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Bluefin-big.jpg/960px-Bluefin-big.jpg",
    author: null,
    license: "Public domain",
    "licenseUrl": null,
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Bluefin-big.jpg"
  },
  seriole: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/71/Pez_lim%C3%B3n_%28Seriola_dumerili%29%2C_Madeira%2C_Portugal%2C_2019-05-31%2C_DD_31.jpg/960px-Pez_lim%C3%B3n_%28Seriola_dumerili%29%2C_Madeira%2C_Portugal%2C_2019-05-31%2C_DD_31.jpg",
    author: "Diego Delso",
    license: "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Pez_lim%C3%B3n_(Seriola_dumerili),_Madeira,_Portugal,_2019-05-31,_DD_31.jpg"
  },
  sar: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2c/Sargo_com%C3%BAn_%28Diplodus_sargus%29%2C_Madeira%2C_Portugal%2C_2019-05-31%2C_DD_29.jpg/960px-Sargo_com%C3%BAn_%28Diplodus_sargus%29%2C_Madeira%2C_Portugal%2C_2019-05-31%2C_DD_29.jpg",
    author: "Diego Delso",
    license: "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sargo_com%C3%BAn_(Diplodus_sargus),_Madeira,_Portugal,_2019-05-31,_DD_29.jpg"
  },
  pageot: {
    url: "https://upload.wikimedia.org/wikipedia/commons/9/9c/Pagellus_erythrinus_RO.jpg",
    author: "riblje oko.hr",
    license: "CC BY-SA 3.0",
    "licenseUrl": "http://creativecommons.org/licenses/by-sa/3.0/",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Pagellus_erythrinus_RO.jpg"
  },
  sole: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Solea_solea_1.jpg/960px-Solea_solea_1.jpg",
    author: "Hans Hillewaert",
    license: "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Solea_solea_1.jpg"
  },
  anchois: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9f/Ansjovis.jpg/960px-Ansjovis.jpg",
    author: "Jschop",
    license: "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Ansjovis.jpg"
  },
  // Retrieved from Wikimedia Commons (image info API) on 2026-11-23.
  poulpe: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Octopus2.jpg/960px-Octopus2.jpg",
    author: "albert kok",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Octopus2.jpg"
  },
  calamar: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Loligo_vulgaris.jpg/960px-Loligo_vulgaris.jpg",
    author: "Hans Hillewaert",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Loligo_vulgaris.jpg"
  },
  seiche: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Sepia_com%C3%BAn_%28Sepia_officinalis%29%2C_Parque_natural_de_la_Arr%C3%A1bida%2C_Portugal%2C_2020-07-21%2C_DD_62.jpg/960px-Sepia_com%C3%BAn_%28Sepia_officinalis%29%2C_Parque_natural_de_la_Arr%C3%A1bida%2C_Portugal%2C_2020-07-21%2C_DD_62.jpg",
    author: "Diego Delso",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Sepia_com%C3%BAn_(Sepia_officinalis),_Parque_natural_de_la_Arr%C3%A1bida,_Portugal,_2020-07-21,_DD_62.jpg"
  },
  courbine: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/Lisbon%2C_Oceanarium%2C_Argyrosomus_regius.JPG/960px-Lisbon%2C_Oceanarium%2C_Argyrosomus_regius.JPG",
    author: "Dguendel",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Lisbon,_Oceanarium,_Argyrosomus_regius.JPG"
  },
  ombrine: {
    url: "https://upload.wikimedia.org/wikipedia/commons/b/b8/Umbrina_cirrosa_Acquario_di_Genova.jpg",
    author: "Roberto Pillon",
    license: "CC BY 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Umbrina_cirrosa_Acquario_di_Genova.jpg"
  },
  tassergal: {
    url: "https://upload.wikimedia.org/wikipedia/commons/d/de/Pomatomus_saltatrix.png",
    author: null,
    license: "Public domain",
    licenseUrl: null,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Pomatomus_saltatrix.png"
  },
  marbre: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/Mormora.jpg/960px-Mormora.jpg",
    author: "Marrabbio2",
    license: "CC BY 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Mormora.jpg"
  },
  'dorade-grise': {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Chopa_%28Spondyliosoma_cantharus%29%2C_Parque_natural_de_la_Arr%C3%A1bida%2C_Portugal%2C_2020-07-21%2C_DD_57.jpg/960px-Chopa_%28Spondyliosoma_cantharus%29%2C_Parque_natural_de_la_Arr%C3%A1bida%2C_Portugal%2C_2020-07-21%2C_DD_57.jpg",
    author: "Diego Delso",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Chopa_(Spondyliosoma_cantharus),_Parque_natural_de_la_Arr%C3%A1bida,_Portugal,_2020-07-21,_DD_57.jpg"
  },
  mulet: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/M%C3%BAjol_%28Mugil_cephalus%29%2C_Parque_natural_de_la_Arr%C3%A1bida%2C_Portugal%2C_2021-09-09%2C_DD_25.jpg/960px-M%C3%BAjol_%28Mugil_cephalus%29%2C_Parque_natural_de_la_Arr%C3%A1bida%2C_Portugal%2C_2021-09-09%2C_DD_25.jpg",
    author: "Diego Delso",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M%C3%BAjol_(Mugil_cephalus),_Parque_natural_de_la_Arr%C3%A1bida,_Portugal,_2021-09-09,_DD_25.jpg"
  },
  saupe: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1d/Salema_%28Sarpa_salpa%29%2C_Catania%2C_Sicilia%2C_Italia%2C_2025-04-04%2C_DD_90.jpg/960px-Salema_%28Sarpa_salpa%29%2C_Catania%2C_Sicilia%2C_Italia%2C_2025-04-04%2C_DD_90.jpg",
    author: "Diego Delso",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Salema_(Sarpa_salpa),_Catania,_Sicilia,_Italia,_2025-04-04,_DD_90.jpg"
  },
  bonite: {
    url: "https://upload.wikimedia.org/wikipedia/commons/b/bf/Sarda_sarda.jpg",
    author: "Sherman Foote Denton",
    license: "Public domain",
    licenseUrl: null,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Sarda_sarda.jpg"
  },
  // Récupérées sur Wikimedia Commons (API imageinfo) le 2026-12-03.
  bogue: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/Boops_boops_France.jpg/960px-Boops_boops_France.jpg",
    author: "jujurenoult",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Boops_boops_France.jpg"
  },
  barracuda: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6b/Sphyraena_sphyraena_%28Barracudas%29_%2822471310912%29.jpg/960px-Sphyraena_sphyraena_%28Barracudas%29_%2822471310912%29.jpg",
    author: "Lars Behnke",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Sphyraena_sphyraena_(Barracudas)_(22471310912).jpg"
  },
  liche: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f3/Lichia_amia_1.jpg/960px-Lichia_amia_1.jpg",
    author: "Brian Gratwicke",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Lichia_amia_1.jpg"
  }
};

export const speciesPhoto = (id: string): SpeciesPhoto | null => SPECIES_PHOTOS[id] ?? null;
