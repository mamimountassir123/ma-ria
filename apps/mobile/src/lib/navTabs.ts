import type { Href } from 'expo-router';

/** Onglets de la barre flottante et onglet actif selon la route (logique pure, testée). */
export type TabId = 'home' | 'map' | 'fishing' | 'community' | 'profile';
export const TABS: { id: TabId; href: Href; icon: string; label: string }[] = [
  { id: 'home', href: '/', icon: '🌊', label: 'tab.home' },
  { id: 'map', href: '/map', icon: '🗺️', label: 'tab.map' },
  { id: 'fishing', href: '/fishing', icon: '🪝', label: 'tab.fishing' },
  { id: 'community', href: '/community', icon: '👥', label: 'tab.community' },
  { id: 'profile', href: '/profile', icon: '👤', label: 'tab.profile' },
];

/** Onglet mis en évidence, aussi sur les écrans « enfants » (fiche espèce → Pêche, message → Communauté…). */
export function activeTab(path: string): TabId | null {
  const p = path.replace(/\/+$/, '') || '/';
  if (p === '/' || /^\/(diving|leisure|week|hourly|weather)\b/.test(p)) return 'home';
  if (/^\/map\b/.test(p)) return 'map';
  if (/^\/(fishing|species|smart-guide|apnea|guide|calendar|solunar|regulation|logbook|mesayed)\b/.test(p)) return 'fishing';
  if (/^\/(community|messages|post|group|user|observation)\b/.test(p)) return 'community';
  if (/^\/(profile|settings|alerts|notifications|auth|admin|assistant)\b/.test(p)) return 'profile';
  return null;
}

/** Glissement horizontal à partir duquel on change d'onglet (px) ou vitesse suffisante (px/ms). */
export const SWIPE_MIN_DX = 70;
export const SWIPE_MIN_VX = 0.5;

/**
 * Onglet visé par un glissement (comme Instagram) : vers la gauche → onglet suivant (à droite),
 * vers la droite → onglet précédent. L'ordre est fixe (Accueil … Profil), même en arabe.
 * Aussi depuis l'onglet Carte : un geste commencé SUR la carte est ignoré en amont (swipeLock),
 * seul un geste commencé à côté (titre, légende) change d'onglet.
 */
export function swipeTarget(current: TabId | null, dx: number, vx: number): TabId | null {
  if (!current) return null;
  const next = dx <= -SWIPE_MIN_DX || vx <= -SWIPE_MIN_VX ? 1 : dx >= SWIPE_MIN_DX || vx >= SWIPE_MIN_VX ? -1 : 0;
  if (next === 0) return null;
  const k = TABS.findIndex((t) => t.id === current) + next;
  return k >= 0 && k < TABS.length ? TABS[k].id : null;
}

/** Le geste est-il horizontal (et pas un défilement vertical) ? */
export const isHorizontalSwipe = (dx: number, dy: number) => Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy) * 2;
