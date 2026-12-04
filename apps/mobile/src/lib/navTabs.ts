import type { Href } from 'expo-router';

/** Onglets de la barre flottante et onglet actif selon la route (logique pure, testée). */
export type TabId = 'home' | 'map' | 'fishing' | 'community' | 'profile';
export const TABS: { id: TabId; href: Href; icon: string; label: string }[] = [
  { id: 'home', href: '/', icon: '🌊', label: 'tab.home' },
  { id: 'map', href: '/map', icon: '🗺️', label: 'tab.map' },
  { id: 'fishing', href: '/fishing', icon: '🎣', label: 'tab.fishing' },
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
