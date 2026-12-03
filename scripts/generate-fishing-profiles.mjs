// Génère packages/core/src/fishing_profiles_data.ts à partir des relevés sourcés (research_p1.json, research_p23.json).
// Usage : node scripts/generate-fishing-profiles.mjs docs/sources/guide-malin packages/core/src/fishing_profiles_data.ts
// (npm run profiles:generate). Les relevés JSON gardent pour chaque fait la citation mot pour mot et la source.
import fs from 'node:fs';
const [, , SP, OUT] = process.argv;
const files = ['research_p1.json', 'research_p23.json'].map((f) => JSON.parse(fs.readFileSync(`${SP}/${f}`, 'utf8')));
const VERIFIED_AT = '2026-12-03';

const geo = (g = '') => {
  if (g === 'Maroc') return 'morocco';
  if (g === 'Maroc Atlantique') return 'ma_atlantic';
  if (g === 'Maroc Méditerranée') return 'ma_mediterranean';
  if (g === 'Atlantique NE') return 'ne_atlantic';
  if (g === 'Méditerranée') return 'mediterranean';
  if (/mondial|cosmopolite/i.test(g)) return 'global';
  return 'other';
};
const MOROCCAN = new Set(['morocco', 'ma_atlantic', 'ma_mediterranean']);
const KINDS = new Set(['official', 'scientific', 'reference_db', 'local_usage', 'secondary']);

// --- sources unifiées (dédoublonnées par URL) ---
const sources = [];
const byUrl = new Map();
const idMap = files.map(() => new Map());
files.forEach((f, fi) => {
  for (const s of f.sources) {
    let u = byUrl.get(s.url);
    if (!u) {
      u = { id: `P${sources.length + 1}`, title: s.title, url: s.url, publisher: s.publisher ?? null, published: s.published ?? null, accessed: s.accessed ?? VERIFIED_AT, kind: KINDS.has(s.kind) ? s.kind : 'secondary', geography: geo(s.geography) };
      sources.push(u); byUrl.set(s.url, u);
    }
    idMap[fi].set(s.id, u);
  }
});

// --- faits ---
const EDITORIAL = ['dorade-royale', 'sar', 'loup', 'marbre', 'bogue', 'mulet', 'pageot', 'rouget', 'tassergal', 'bonite', 'barracuda', 'seriole', 'liche', 'dente', 'congre', 'courbine', 'ombrine', 'pagre', 'merou', 'chinchard'];
const CEPHALOPODS = ['calamar', 'seiche'];
const profiles = new Map();
const get = (id) => {
  if (!profiles.has(id)) {
    const rank = EDITORIAL.indexOf(id);
    profiles.set(id, {
      speciesId: id, group: CEPHALOPODS.includes(id) ? 'cephalopod' : 'fish',
      editorialRank: rank >= 0 ? rank + 1 : null, tier: rank < 0 ? null : rank < 8 ? 1 : rank < 14 ? 2 : 3,
      localNames: [], habitat: [], seabed: [], depth: [], behavior: [], seasonNotes: [], diet: [], baits: [], lures: [], presentation: [],
      techniques: [], techniqueNotes: [], rigNotes: [], rigs: [], gear: [], conditions: [], calendars: [], regulationNotes: [], _cal: [],
    });
  }
  return profiles.get(id);
};

const TECH = [
  ['surfcasting', /surf-?casting/],
  ['shore_jigging', /shore[- ]?jigging/],
  ['slow_jigging', /slow[- ]?jig/],
  ['boat_jigging', /(jigging|jig).*(bateau|embarcation)|(bateau|embarcation).*(jigging|jig)|boat jigging/],
  ['lrf', /\blrf\b|rockfishing|rock fishing/],
  ['eging', /eging|turlutte|\begi\b/],
  ['pelote', /pelote|pâte de sardine/],
  ['float', /flotteur|bouchon/],
  ['trolling', /traîne|traine|trolling/],
  ['popping', /popping|popper|stickbait/],
  ['spinning', /spinning|lancer[- ]ramener|pêche aux leurres/],
  ['bottom_rocks', /(fond|posé).*(roche|rocher|digue)/],
  ['boat_bottom', /(pêche de fond|au fond).*(bateau|embarcation)/],
];
const mapLog = [];

files.forEach((f, fi) => {
  for (const x of f.facts) {
    const src = idMap[fi].get(x.source);
    if (!src) throw new Error(`source inconnue ${x.source}`);
    const p = get(x.species);
    const g = MOROCCAN.has(src.geography)
      ? (x.coast === 'atlantic' ? 'ma_atlantic' : x.coast === 'mediterranean' ? 'ma_mediterranean' : src.geography)
      : src.geography;
    // --- Corrections après relecture (bhar-reviewer, 03/12/2026) ---
    const isFaoGuide = /Guide.*(FAO|identification)/i.test(src.title);
    let ar = x.value_ar;
    let fr = x.value_fr;
    let geoFinal = g;
    // Noms locaux : la source ne donne qu'une transcription latine → aucune graphie arabe ajoutée.
    if (x.field === 'darija_name' && !/[؀-ۿ]/.test(x.quote) && /Vocabulario pesquero/i.test(src.title)) {
      ar = ar.replace(/([A-Za-zÀ-ÿħṣṭġčšžḍʼ’'-]+) \([؀-ۿ]+\)/g, '$1');
    }
    // Guide FAO/INRH : noms relevés dans des villes des deux côtes (Tanger…) → « Maroc », pas « Atlantique ».
    if (x.field === 'darija_name' && isFaoGuide) geoFinal = 'morocco';
    // Ne pas suggérer une règle non vérifiée.
    fr = fr.replace(/ ?(l'article dit aussi qu'ils le pêchent hors période légale ; règle non vérifiée ici)/, '');
    ar = ar.replace(/ ?(المقال يذكر أيضا الصيد خارج الفترة القانونية؛ القاعدة غير متحقق منها)/, '');
    // Méthodes de pêche professionnelle ou sous-marine : pas du « comportement », pas de la pêche à la canne.
    if (x.field === 'other' && /méthodes de capture|pêche sous-marine|pêche professionnelle/i.test(fr)) { mapLog.push(`EXCLU (pas canne) ${x.species}: ${fr.slice(0, 70)}`); continue; }
    const item = { value: { fr, ar }, sources: [src.id], geography: geoFinal, confidence: x.confidence, verifiedAt: VERIFIED_AT, verification: 'to_verify', quote: x.quote };
    const isFaoCommercial = fi >= 0 && /Guide.*(FAO|identification)/i.test(src.title) && x.field === 'techniques';
    switch (x.field) {
      case 'habitat': p.habitat.push(item); break;
      case 'seabed': p.seabed.push(item); break;
      case 'depth_m': p.depth.push(item); break;
      case 'diet': p.diet.push(item); break;
      case 'angler_baits': p.baits.push(item); break;
      case 'lures': p.lures.push(item); break;
      case 'rigs': case 'line': case 'hook': case 'leader': p.rigNotes.push(item); break;
      case 'darija_name': p.localNames.push(item); break;
      case 'protection': p.regulationNotes.push(item); break;
      case 'other': p.behavior.push(item); break;
      case 'techniques': {
        if (isFaoCommercial) { mapLog.push(`EXCLU (méthodes commerciales FAO) ${x.species}: ${x.value_fr.slice(0, 80)}`); break; }
        p.techniqueNotes.push(item);
        const low = x.value_fr.toLowerCase();
        for (const [tech, re] of TECH) {
          if (re.test(low) && !p.techniques.some((t) => t.technique === tech && t.sources.includes(src.id))) {
            const ex = p.techniques.find((t) => t.technique === tech);
            if (ex) { if (!ex.sources.includes(src.id)) ex.sources.push(src.id); }
            else p.techniques.push({ technique: tech, sources: [src.id], geography: g, confidence: x.confidence, verifiedAt: VERIFIED_AT });
            mapLog.push(`${x.species} → ${tech} [${src.id}] « ${x.value_fr.slice(0, 90)} »`);
          }
        }
        break;
      }
      case 'presence_months': case 'fishing_months': case 'spawning_months': {
        if (!Array.isArray(x.months) || !x.months.length) { p.seasonNotes.push(item); break; }
        let row = x.field === 'presence_months' ? 'presence' : x.field === 'fishing_months' ? 'rod_season' : 'spawning';
        let months = x.months;
        let confidence = x.confidence;
        // « Présent toute l'année » : tous les mois en « présence » (l'abondance reste dans la note).
        if (row === 'presence' && /toute l'année|toutes saisons/i.test(fr)) months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        // Pêche artisanale / professionnelle : ce n'est pas une saison de pêche à la canne → note seulement.
        if (row === 'rod_season' && /artisanale|professionnelle/i.test(fr)) { p.seasonNotes.push(item); break; }
        // Source secondaire ou confiance faible/moyenne de presse : « possible », jamais « favorable ».
        const weak = src.kind === 'secondary' || src.kind === 'local_usage' || confidence === 'low';
        if (row === 'rod_season' && src.kind === 'secondary') confidence = 'low';
        const mark = row === 'presence' ? 'possible' : row === 'rod_season' ? (weak ? 'possible' : 'favorable') : 'biological';
        p._cal.push({ row, mark, months, coast: x.coast, src, g: geoFinal, confidence, note: { fr, ar } });
        p.seasonNotes.push(item);
        break;
      }
      default: throw new Error(`champ inconnu ${x.field}`);
    }
  }
});

// --- calendriers par côte ---
for (const p of profiles.values()) {
  for (const coast of ['atlantic', 'mediterranean']) {
    const lines = p._cal
      .filter((c) => {
        if (c.coast === coast || c.coast === 'both') return true;
        if (c.coast !== 'unspecified') return false;
        // Côte non précisée : seulement la côte couverte par la source (ex. étude d'Agadir → Atlantique).
        if (c.src.geography === 'ma_atlantic') return coast === 'atlantic';
        if (c.src.geography === 'ma_mediterranean') return coast === 'mediterranean';
        return true; // source générale : les deux côtes, marquées « indicatif »
      })
      .map((c) => {
        const months = Array.from({ length: 12 }, (_, i) => (c.months.includes(i + 1) ? c.mark : null));
        const regional = MOROCCAN.has(c.src.geography) && c.coast !== 'unspecified';
        return { row: c.row, indicative: !regional, geography: c.g, months, sources: [c.src.id], confidence: c.confidence, verifiedAt: VERIFIED_AT, note: c.note };
      });
    if (lines.length) p.calendars.push({ coast, lines, indicative: lines.every((l) => l.indicative) });
  }
  delete p._cal;
}

const order = [...EDITORIAL, ...CEPHALOPODS];
const list = [...profiles.values()].sort((a, b) => order.indexOf(a.speciesId) - order.indexOf(b.speciesId));
const ts = `// GÉNÉRÉ — ne pas modifier à la main. Source : relevés sourcés du 03/12/2026 (scripts/generate-fishing-profiles.mjs, relevés dans docs/sources/guide-malin).
// Chaque élément cite sa source (PROFILE_SOURCES), sa zone, sa confiance et sa date de vérification.
// Statut : 'to_verify' partout (relecture par un éditeur Lmaria nécessaire avant de passer en 'verified').
import type { FishingProfile, ProfileSource } from './fishing_profiles.ts';

export const PROFILE_SOURCES: ProfileSource[] = ${JSON.stringify(sources, null, 1)};

export const FISHING_PROFILES: FishingProfile[] = ${JSON.stringify(list, null, 1)};
`;
fs.writeFileSync(OUT, ts);
fs.writeFileSync(`${SP}/gen_profiles.log`, mapLog.join('\n'));
console.log('sources', sources.length, 'profils', list.length, 'mappings', mapLog.length);
for (const p of list) console.log(p.speciesId, 'tech', p.techniques.map((t) => t.technique).join(','), '| cal', p.calendars.map((c) => c.coast + ':' + c.lines.length).join(' '));
