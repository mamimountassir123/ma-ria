import { router, type Href } from 'expo-router';
import type { TabId } from '@/lib/navTabs';
import { emptyHistory, recordPath, rootOf, tabPressPlan } from '@/lib/tabHistory';

/** État de la mémoire des onglets (voir tabHistory.ts) et navigation vers un onglet. */
let history = emptyHistory();
let current = '/';

/** Appelé à chaque changement de page (FloatingNav, montée sur tous les écrans). */
export function trackPath(path: string) {
  current = path;
  history = recordPath(history, path);
}

/** Aller sur un onglet : rouvre la dernière page de cet onglet, ou son début si on y est déjà. */
export function goToTab(tab: TabId) {
  const plan = tabPressPlan(history, tab, current);
  if (plan.reset) history = { ...history, [tab]: [] };
  router.navigate(rootOf(tab) as Href);
  for (const p of plan.pages) router.push(p as Href);
}
