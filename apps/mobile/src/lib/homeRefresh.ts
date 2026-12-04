/**
 * Appui sur l'onglet « Accueil » → l'accueil recharge les prévisions (sans cache) et remonte en haut.
 * Petit bus d'événements local, sans dépendance.
 */
type Listener = () => void;
const listeners = new Set<Listener>();

export function onHomeTap(fn: Listener): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function emitHomeTap(): void {
  listeners.forEach((fn) => fn());
}
