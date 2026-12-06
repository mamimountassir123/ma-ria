import { router, type Href } from 'expo-router';
import { activeTab, type TabId } from '@/lib/navTabs';
import { emptyHistory, recordPath, rootOf, tabPressPlan } from '@/lib/tabHistory';

/** État de la mémoire des onglets (voir tabHistory.ts) et navigation vers un onglet. */
let history = emptyHistory();
let current = '/';

/** Appelé à chaque changement de page (FloatingNav, montée sur tous les écrans). */
export function trackPath(path: string) {
  current = path;
  history = recordPath(history, path);
}

/** Page affichée en ce moment. */
export const currentPath = () => current;

/** Photo de la position (page + mémoire des onglets), prise avant de redessiner l'app. */
export const savePosition = () => ({ path: current, history });

/**
 * Remet l'utilisateur sur la page où il était (après un changement de mode clair / sombre), avec
 * la même pile de retour : début de l'onglet, puis les pages ouvertes dans cet onglet.
 */
export function restorePosition(pos: { path: string; history: typeof history }) {
  if (current === pos.path) return; // déjà sur place
  history = pos.history;
  const tab = activeTab(pos.path);
  if (!tab) { router.push(pos.path as Href); return; }
  const pages = history[tab];
  router.navigate(rootOf(tab) as Href);
  for (const p of pages) router.push(p as Href);
  if (pos.path !== rootOf(tab) && pages[pages.length - 1] !== pos.path) router.push(pos.path as Href);
}

/** Aller sur un onglet : rouvre la dernière page de cet onglet, ou son début si on y est déjà. */
export function goToTab(tab: TabId) {
  const plan = tabPressPlan(history, tab, current);
  if (plan.reset) history = { ...history, [tab]: [] };
  router.navigate(rootOf(tab) as Href);
  for (const p of plan.pages) router.push(p as Href);
}
