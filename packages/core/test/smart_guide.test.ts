import { describe, expect, it } from 'vitest';
import {
  angleDiff, classify, compareSlots, conditionGuide, guideConditions, guideSlots, matchWhen, recommend, windRelation, type SmartGuideInput,
} from '../src/smart_guide.ts';
import {
  ADVICE_RULES, EXTRA_RIGS, GUIDE_TECHNIQUES, RIG_RULES, RIG_SOURCES, TECHNIQUE_LOCATIONS, safetyActivityFor,
} from '../src/smart_guide_data.ts';
import { emptyProfile, FISHING_PROFILES, PROFILE_SOURCES, profileCoasts, sortByEditorialOrder, type FishingProfile } from '../src/fishing_profiles.ts';
import { DEFAULT_THRESHOLDS } from '../src/safety.ts';
import { GUIDE_SOURCES, GUIDES } from '../src/guides.ts';
import { SPECIES } from '../src/species.ts';
import { synthForecast, type SynthOpts } from './fixtures.ts';
import type { MarineForecast } from '../src/types.ts';

/** TEST FIXTURES ONLY — prévisions synthétiques. Période courte (5 s) pour isoler l'effet de la hauteur des vagues. */
const fc = (o: SynthOpts = {}, patch?: (f: MarineForecast) => void) => {
  const f = synthForecast({ swellPeriod: () => 5, ...o });
  patch?.(f);
  return f;
};
const input = (o: Partial<SmartGuideInput> = {}): SmartGuideInput => ({
  speciesId: 'dorade-royale', technique: 'surfcasting', location: 'sandy_beach', hourIndex: 12, shoreFacingDeg: 270, ...o,
});
const none = emptyProfile('dorade-royale');

describe('classes de conditions (repère MOUJA = seuils de sécurité existants)', () => {
  it('utilise la grille de sécurité de l\'activité, sans la modifier', () => {
    const band = DEFAULT_THRESHOLDS.surfcasting.waveHeight;
    expect(band).toEqual({ moderate: 1.8, high: 2.5, veryHigh: 3.5 });
    expect(classify(1.0, band)).toBe('low');
    expect(classify(2.0, band)).toBe('moderate');
    expect(classify(2.6, band)).toBe('strong');
    expect(classify(null, band)).toBe('unknown');
  });
  it('choisit la grille selon le lieu : roches → pêche aux roches, bateau → bateau', () => {
    expect(safetyActivityFor('spinning', 'rocky_shore')).toBe('rock_fishing');
    expect(safetyActivityFor('spinning', 'exposed_rocks')).toBe('rock_fishing');
    expect(safetyActivityFor('surfcasting', 'sandy_beach')).toBe('surfcasting');
    expect(safetyActivityFor('spinning', 'sandy_beach')).toBe('shore');
    expect(safetyActivityFor('eging', 'boat')).toBe('boat');
  });
  it('houle longue et puissante : la classe suit le moteur de sécurité (jamais « faible » si la houle est signalée)', () => {
    const short = guideConditions(fc({ wave: () => 1.5, swellPeriod: () => 5 }), input())!;
    const long = guideConditions(fc({ wave: () => 1.5, swellPeriod: () => 14 }), input())!;
    expect(short.sea.cls).toBe('low');
    expect(long.sea.cls).not.toBe('low');
    expect(long.periodType).toBe('long');
    expect(long.wavePeriod).toBe(14);
  });
  it('même hauteur de vagues : « calme » pour le surfcasting, « modérée » pour la pêche aux roches', () => {
    const f = fc({ wave: () => 1.2 });
    expect(guideConditions(f, input())!.sea.cls).toBe('low');
    expect(guideConditions(f, input({ technique: 'spinning', location: 'rocky_shore' }))!.sea.cls).toBe('moderate');
  });
});

describe('vent par rapport à la côte', () => {
  it('angle entre deux directions (0–180°)', () => {
    expect(angleDiff(350, 10)).toBe(20);
    expect(angleDiff(90, 270)).toBe(180);
  });
  it('côte tournée vers l\'ouest (270°)', () => {
    expect(windRelation(270, 270)).toBe('onshore');
    expect(windRelation(225, 270)).toBe('onshore');
    expect(windRelation(90, 270)).toBe('offshore');
    expect(windRelation(0, 270)).toBe('parallel');
    expect(windRelation(200, 270)).toBe('parallel');
    expect(windRelation(210, 270)).toBe('cross');
  });
  it('sans orientation du rivage, la direction n\'est pas interprétée', () => {
    expect(windRelation(270, null)).toBe('unknown');
    expect(windRelation(null, 270)).toBe('unknown');
    const r = recommend(fc(), input({ shoreFacingDeg: null }), none);
    expect(r.conditions!.windRelation).toBe('unknown');
    expect(r.missing).toContain('sg.missing.orientation');
    expect(r.reasons.map((x) => x.key)).toContain('wind_rel_unknown');
  });
  it('vent de terre : jamais présenté comme favorable ; dérive signalée en bateau', () => {
    const f = fc({}, (x) => x.hours.forEach((h) => { h.windDirection = 90; }));
    const r = recommend(f, input({ technique: 'spinning', location: 'boat' }), none);
    expect(r.conditions!.windRelation).toBe('offshore');
    expect(r.reasons.find((x) => x.key === 'wind_offshore')!.impact).toBeLessThanOrEqual(0);
    expect(r.avoidNotes.some((n) => n.sources.includes('G24'))).toBe(true);
  });
});

describe('recommandations dynamiques : même espèce, conditions différentes', () => {
  it('dorade, plage calme → montage coulissant discret', () => {
    const r = recommend(fc({ wave: () => 0.8 }), input(), none);
    expect(r.status).toBe('ok');
    expect(r.rig!.id).toBe('sliding');
    expect(r.equipment.leader!.some((e) => e.text.fr.includes('1 à 1,5 m'))).toBe(true);
  });
  it('dorade, plage plus agitée → empile haute, plomb grappin, empiles raccourcies', () => {
    const r = recommend(fc({ wave: () => 2.0 }), input(), none);
    expect(r.status).toBe('ok');
    expect(r.conditions!.sea.cls).toBe('moderate');
    expect(r.rig!.id).toBe('high_snood');
    expect((r.equipment.leader ?? []).some((e) => e.text.fr.includes('1 à 1,5 m'))).toBe(false);
    expect(r.equipment.sinker!.some((e) => e.text.fr.includes('grappin'))).toBe(true);
    expect(r.avoidNotes.length).toBeGreaterThan(0);
  });
  it('mer forte → l\'information est quand même donnée (montage), le risque élevé reste signalé', () => {
    const r = recommend(fc({ wave: () => 2.7 }), input(), none);
    expect(r.status).toBe('ok');
    expect(r.rig).not.toBeNull();
    expect(['high', 'very_high']).toContain(r.safety!.level);
  });
  it('même poisson depuis les roches → montage anti-accroche (texan)', () => {
    const beach = recommend(fc({ wave: () => 0.6 }), input({ technique: 'spinning' }), none);
    const rocks = recommend(fc({ wave: () => 0.6 }), input({ technique: 'spinning', location: 'rocky_shore' }), none);
    expect(rocks.rig!.id).toBe('texas');
    expect(beach.rig!.id).not.toBe(rocks.rig!.id);
  });
  it('courant marqué en spinning → leurre métallique et tête plus lourde', () => {
    const r = recommend(fc({ wave: () => 0.6, current: () => 2.5 }), input({ technique: 'spinning', location: 'sandy_beach' }), none);
    expect(r.conditions!.current.cls).toBe('moderate');
    expect(r.rig!.id).toBe('metal_jig');
    expect(r.equipment.sinker!.length).toBeGreaterThan(0);
  });
});

describe('nouveaux montages sourcés', () => {
  it('fond rocheux en surfcasting → montage poulie', () => {
    const r = recommend(fc({ wave: () => 0.8 }), input({ seabed: 'rock' }), none);
    expect(r.rig!.id).toBe('pulley');
    expect(r.rig!.rig!.name.fr).toContain('poulie');
  });
  it('eging au port : turlutte, conseils de taille et de bas de ligne', () => {
    const r = recommend(fc(), input({ speciesId: 'seiche', technique: 'eging', location: 'harbor' }), none);
    expect(r.rig!.id).toBe('egi');
    expect(r.equipment.leader!.some((e) => e.sources.includes('G20'))).toBe(true);
  });
  it('flotteur : plus léger par mer calme, plus porteur par mer agitée', () => {
    const calm = recommend(fc({ wave: () => 0.4 }), input({ technique: 'float', location: 'rocky_shore' }), none);
    const rough = recommend(fc({ wave: () => 1.2 }), input({ technique: 'float', location: 'rocky_shore' }), none);
    expect(calm.equipment.sinker!.some((e) => e.text.fr.includes('2 à 5 g'))).toBe(true);
    expect(rough.equipment.sinker!.some((e) => e.text.fr.includes('8 à 25 g'))).toBe(true);
  });
  it('vent de face fort en surfcasting → astuce accroche-appât', () => {
    const f = fc({ wind: () => 32 }, (x) => x.hours.forEach((h) => { h.windDirection = 270; h.windGusts = 38; }));
    const r = recommend(f, input(), none);
    expect(r.conditions!.windRelation).toBe('onshore');
    expect(r.tips.some((n) => n.sources.includes('G4'))).toBe(true);
  });
});

describe('sécurité d\'abord', () => {
  it('roches exposées + vagues au-delà du repère « modéré » → informations données, danger signalé dans « à éviter »', () => {
    const r = recommend(fc({ wave: () => 1.2 }), input({ technique: 'spinning', location: 'exposed_rocks' }), none);
    expect(r.status).toBe('ok');
    expect(r.rig).not.toBeNull();
    expect(r.avoid.map((x) => x.key)).toContain('exposed_rocks');
  });
  it('mêmes vagues sur une côte rocheuse non exposée → possible avec prudence', () => {
    const r = recommend(fc({ wave: () => 1.2 }), input({ technique: 'spinning', location: 'rocky_shore' }), none);
    expect(r.status).toBe('ok');
    expect(r.reasons[0].key).toBe('caution');
  });
  it('orage → informations données, risque élevé signalé', () => {
    const r = recommend(fc({ code: () => 95, wave: () => 0.5 }), input({ technique: 'spinning', location: 'boat' }), none);
    expect(r.status).toBe('ok');
    expect(['high', 'very_high']).toContain(r.safety!.level);
  });
});

describe('données manquantes', () => {
  it('vagues absentes : signalé, confiance basse, aucune règle « mer calme » appliquée', () => {
    const r = recommend(fc({ wave: () => null }), input(), none);
    expect(r.missing).toContain('sg.missing.waves');
    expect(r.confidence).toBe('low');
    expect(r.rig?.id).not.toBe('sliding');
  });
  it('profondeur absente pour le jigging : signalée', () => {
    const r = recommend(fc(), input({ technique: 'boat_jigging', location: 'boat' }), none);
    expect(r.missing).toContain('sg.missing.depth');
  });
  it('le courant en profondeur est toujours indiqué comme indisponible', () => {
    expect(recommend(fc(), input(), none).missing).toContain('sg.missing.subsurface_current');
  });
  it('pas de prévision pour l\'heure choisie → no_forecast (rien d\'inventé)', () => {
    const r = recommend(fc({ hours: 24 }), input({ hourIndex: 500 }), none);
    expect(r.status).toBe('no_forecast');
    expect(r.rig).toBeNull();
  });
  it('technique impossible à cet endroit → incompatible', () => {
    expect(recommend(fc(), input({ technique: 'boat_jigging', location: 'sandy_beach' }), none).status).toBe('incompatible');
  });
  it('technique sans montage sourcé → no_rig (pas de montage inventé)', () => {
    const r = recommend(fc(), input({ technique: 'boat_bottom', location: 'boat' }), none);
    expect(r.status).toBe('no_rig');
    expect(r.rig).toBeNull();
  });
});

describe('fiche espèce prioritaire sur les repères généraux', () => {
  const profile: FishingProfile = {
    ...emptyProfile('test-fish'),
    techniques: [{ technique: 'surfcasting', sources: ['X'], geography: 'morocco', confidence: 'medium', verifiedAt: '2026-12-03' }],
    rigs: [{ technique: 'surfcasting', rig: 'clipots', sources: ['X'], geography: 'morocco', confidence: 'medium', verifiedAt: '2026-12-03' }],
    gear: [{ kind: 'hook', technique: 'surfcasting', value: { fr: 'Hameçon test', ar: 'صنارة اختبار' }, sources: ['X'], geography: 'morocco', confidence: 'medium', verifiedAt: '2026-12-03', verification: 'to_verify' }],
  };
  it('le montage documenté pour l\'espèce passe devant, et il est marqué comme tel', () => {
    const r = recommend(fc({ wave: () => 0.8 }), input({ speciesId: 'test-fish' }), profile);
    expect(r.rig!.id).toBe('clipots');
    expect(r.rig!.speciesSpecific).toBe(true);
    expect(r.equipment.hook![0].origin).toBe('species');
    expect(r.reasons.map((x) => x.key)).not.toContain('generic_rig');
  });
  it('technique non documentée pour l\'espèce : avertissement', () => {
    const r = recommend(fc(), input({ speciesId: 'test-fish', technique: 'spinning' }), profile);
    expect(r.reasons.map((x) => x.key)).toContain('technique_undocumented');
  });
});

describe('créneaux de la semaine', () => {
  const f = fc({ wave: (i) => (i < 24 ? 0.8 : 2.0) });
  it('heures réelles de la prévision, sans interpolation', () => {
    const idx = guideSlots(f, f.hours[0].ts, 3, 7);
    expect(idx.length).toBeGreaterThan(10);
    idx.forEach((i) => expect(f.hours[i]).toBeDefined());
    expect(f.hours[idx[1]].ts - f.hours[idx[0]].ts).toBe(3 * 3600000);
  });
  it('le montage change quand la mer change', () => {
    const cmp = compareSlots(f, { speciesId: 'x', technique: 'surfcasting', location: 'sandy_beach', shoreFacingDeg: 270 }, [12, 36], none);
    expect(cmp[0].rig).toBe('sliding');
    expect(cmp[1].rig).toBe('high_snood');
  });
});

describe('intégrité des données (aucune règle sans source)', () => {
  const known = new Set([...GUIDE_SOURCES.map((s) => s.id), ...RIG_SOURCES.map((s) => s.id)]);
  it('chaque règle de montage cite des sources connues et pointe vers un montage existant', () => {
    for (const r of RIG_RULES) {
      expect(r.sources.length, r.id).toBeGreaterThan(0);
      r.sources.forEach((s) => expect(known.has(s), `${r.id}: ${s}`).toBe(true));
      expect(r.guide ? GUIDES.find((g) => g.id === r.guide)?.rigs.some((x) => x.diagram === r.rig) : !!EXTRA_RIGS[r.rig], r.id).toBe(true);
      if (r.when.location) r.when.location.forEach((l) => expect(TECHNIQUE_LOCATIONS[r.technique]).toContain(l));
      expect(r.why.fr && r.why.ar).toBeTruthy();
    }
  });
  it('chaque conseil cite des sources connues, en fr et ar', () => {
    for (const a of ADVICE_RULES) {
      expect(a.sources.length, a.id).toBeGreaterThan(0);
      a.sources.forEach((s) => expect(known.has(s), `${a.id}: ${s}`).toBe(true));
      expect(a.text.fr && a.text.ar, a.id).toBeTruthy();
    }
  });
  it('chaque technique a au moins un lieu', () => {
    GUIDE_TECHNIQUES.forEach((t) => expect(TECHNIQUE_LOCATIONS[t].length).toBeGreaterThan(0));
  });
  it('fiches espèces : espèce existante, sources connues, calendriers de 12 mois', () => {
    const ids = new Set(PROFILE_SOURCES.map((s) => s.id));
    for (const p of FISHING_PROFILES) {
      expect(SPECIES.some((s) => s.id === p.speciesId), p.speciesId).toBe(true);
      const all = [
        ...p.baits, ...p.lures, ...p.presentation, ...p.gear, ...p.conditions, ...p.localNames, ...p.habitat, ...p.seabed, ...p.depth,
        ...p.behavior, ...p.seasonNotes, ...p.diet, ...p.techniqueNotes, ...p.rigNotes, ...p.regulationNotes,
        ...p.techniques, ...p.rigs, ...p.calendars.flatMap((c) => c.lines),
      ];
      for (const x of all) {
        expect(x.sources.length, p.speciesId).toBeGreaterThan(0);
        x.sources.forEach((s: string) => expect(ids.has(s), `${p.speciesId}: ${s}`).toBe(true));
      }
      p.calendars.forEach((c) => c.lines.forEach((l) => expect(l.months).toHaveLength(12)));
    }
  });
  it('règle « à condition inconnue » : une valeur inconnue ne remplit jamais une condition', () => {
    const c = guideConditions(fc({ wave: () => null }), input())!;
    expect(matchWhen({ sea: ['low', 'moderate', 'strong'] }, c, 'sandy_beach')).toBe(-1);
    expect(matchWhen({}, c, 'sandy_beach')).toBe(0);
  });
});

describe('corrections après relecture', () => {
  it('risque inconnu (vagues absentes) → informations données, confiance basse, vagues signalées manquantes', () => {
    const r = recommend(fc({ wave: () => null }), input({ technique: 'spinning', location: 'exposed_rocks' }), none);
    expect(r.safety!.level).toBe('unknown');
    expect(r.status === 'ok' || r.status === 'no_rig').toBe(true);
    expect(r.confidence).toBe('low');
    expect(r.missing).toContain('sg.missing.waves');
  });
  it('bateau sans orientation : avertissement général G25 seulement ; avec orientation et vent de terre : G24 aussi', () => {
    const f = fc({}, (x) => x.hours.forEach((h) => { h.windDirection = 90; }));
    const noOri = recommend(f, input({ technique: 'spinning', location: 'boat', shoreFacingDeg: null }), none);
    expect(noOri.avoidNotes.flatMap((n) => n.sources)).toContain('G25');
    expect(noOri.avoidNotes.flatMap((n) => n.sources)).not.toContain('G24');
    const withOri = recommend(f, input({ technique: 'spinning', location: 'boat', shoreFacingDeg: 270 }), none);
    expect(withOri.avoidNotes.flatMap((n) => n.sources)).toContain('G24');
  });
  it('flotteur par vent de terre → dérive signalée, jamais comme favorable', () => {
    const f = fc({ wave: () => 0.4 }, (x) => x.hours.forEach((h) => { h.windDirection = 90; }));
    const r = recommend(f, input({ technique: 'float', location: 'rocky_shore' }), none);
    expect(r.avoid.map((a) => a.key)).toContain('offshore_drift');
  });
  it('clarté : indice + raisons, jamais en mètres', () => {
    const c = guideConditions(fc(), input())!;
    expect(['good', 'moderate', 'turbid', 'unavailable']).toContain(c.clarity);
    expect(Array.isArray(c.clarityReasons)).toBe(true);
  });
  it('conditionGuide : repères = seuils de sécurité existants de l\'activité, notes sourcées', () => {
    const g = conditionGuide('surfcasting');
    expect(g.waves).toEqual(DEFAULT_THRESHOLDS.surfcasting.waveHeight);
    expect(g.notes.length).toBeGreaterThan(0);
    g.notes.forEach((n) => expect(n.sources.length).toBeGreaterThan(0));
  });
  it('ordre éditorial : P1 d\'abord, céphalopodes à part', () => {
    const { fish, cephalopods } = sortByEditorialOrder(SPECIES);
    expect(fish[0].id).toBe('dorade-royale');
    expect(fish.slice(0, 8).map((s) => s.id)).toEqual(['dorade-royale', 'sar', 'loup', 'marbre', 'bogue', 'mulet', 'pageot', 'rouget']);
    expect(cephalopods.map((s) => s.id)).toEqual(expect.arrayContaining(['calamar', 'seiche']));
    expect(fish.some((s) => s.id === 'calamar')).toBe(false);
  });
  it('fiches : rien n\'est marqué vérifié ; « favorable » jamais tiré d\'une source secondaire', () => {
    for (const p of FISHING_PROFILES) {
      for (const x of [...p.baits, ...p.lures, ...p.diet, ...p.habitat, ...p.localNames, ...p.regulationNotes]) expect(x.verification).toBe('to_verify');
      for (const c of p.calendars) for (const l of c.lines) {
        if (l.months.includes('favorable')) {
          const src = PROFILE_SOURCES.find((s) => s.id === l.sources[0])!;
          expect(['secondary', 'local_usage']).not.toContain(src.kind);
        }
      }
    }
  });
  it('côtes d\'une fiche : seulement à partir d\'informations marocaines sourcées', () => {
    expect(profileCoasts(null)).toEqual([]);
    expect(profileCoasts(FISHING_PROFILES.find((p) => p.speciesId === 'bonite')!)).toContain('atlantic');
  });
});
