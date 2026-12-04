import type { ApneaSource, DisciplineProfile, LText, SpearStyleProfile } from './apnea_guide_types.ts';
import { APNEA_SOURCES, DISCIPLINES, SAFETY_RULES } from './apnea_guide_freediving.ts';
import { CONDITION_EXPLAINERS, MOROCCO_TEXTS_TO_VERIFY, SPEAR_SPECIES, SPEAR_STYLES, SPEAR_SOURCES } from './apnea_guide_spear.ts';

export * from './apnea_guide_types.ts';
export { DISCIPLINES, SAFETY_RULES, SPEAR_STYLES, SPEAR_SPECIES, CONDITION_EXPLAINERS, MOROCCO_TEXTS_TO_VERIFY };

/** Toutes les sources du guide « Apnée & chasse » (lues le 04/12/2026, statut « à vérifier »). */
export const APNEA_GUIDE_SOURCES: ApneaSource[] = [...APNEA_SOURCES, ...SPEAR_SOURCES];
export const APNEA_GUIDE_ACCESSED = '2026-12-04';

export const apneaSource = (id: string): ApneaSource | null => APNEA_GUIDE_SOURCES.find((s) => s.id === id) ?? null;
export const disciplineById = (id: string): DisciplineProfile | null => DISCIPLINES.find((d) => d.id === id) ?? null;
export const spearStyleById = (id: string): SpearStyleProfile | null => SPEAR_STYLES.find((d) => d.id === id) ?? null;
/** Styles de chasse liés à une espèce (pour la fiche espèce). */
export const spearStylesForSpecies = (speciesId: string): SpearStyleProfile[] => SPEAR_STYLES.filter((s) => s.species.some((x) => x.speciesId === speciesId));

/** Texte dans la langue de l'interface : darija → dar, arabe → ar, sinon français (l'anglais retombe sur le français). */
export function apneaText(t: LText, lang: string): string {
  if (lang === 'dar') return t.dar || t.ar;
  if (lang === 'ar') return t.ar;
  return t.fr;
}
