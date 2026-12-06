import { activeTab, TABS, type TabId } from './navTabs';

/**
 * Mémoire de chaque onglet (choix du propriétaire, 06/12/2026) : quand on quitte Pêche sur
 * « Mesayed › Tanger » pour aller sur Carte ou Profil, puis qu'on revient sur Pêche, on retrouve
 * Tanger. Toucher l'icône de l'onglet où l'on est déjà ramène au début de cet onglet.
 *
 * Les pages de détail sont empilées au-dessus des onglets (pile racine) : changer d'onglet vide
 * cette pile. On garde donc, par onglet, la suite des pages ouvertes et on la rejoue au retour.
 */
export type TabHistory = Record<TabId, string[]>;

export const emptyHistory = (): TabHistory => ({ home: [], map: [], fishing: [], community: [], profile: [] });

export const rootOf = (tab: TabId) => String(TABS.find((x) => x.id === tab)?.href ?? '/');

/** Note une page affichée dans la mémoire de son onglet (fonction pure, testée). */
export function recordPath(h: TabHistory, path: string): TabHistory {
  const p = path.replace(/\/+$/, '') || '/';
  const tab = activeTab(p);
  if (!tab) return h;
  if (p === rootOf(tab)) return { ...h, [tab]: [] };
  const stack = h[tab];
  const k = stack.indexOf(p);
  // Page déjà dans la pile = retour arrière : on coupe après elle. Sinon : nouvelle page empilée.
  return { ...h, [tab]: k >= 0 ? stack.slice(0, k + 1) : [...stack, p] };
}

/** Ce qu'un appui sur l'onglet `tab` doit ouvrir, depuis la page `current` (fonction pure, testée). */
export function tabPressPlan(h: TabHistory, tab: TabId, current: string): { reset: boolean; pages: string[] } {
  // Déjà sur cet onglet : retour au début de l'onglet, mémoire effacée.
  if (activeTab(current) === tab) return { reset: true, pages: [] };
  return { reset: false, pages: h[tab] };
}
