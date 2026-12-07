import type { CatchEntry } from './backend/types';
import { getPref, setPref } from './storage';

/**
 * Carnet de pêche hors ligne : en mer il n'y a souvent pas de réseau.
 *  - la dernière liste reçue est gardée sur le téléphone (lecture hors ligne) ;
 *  - une prise enregistrée sans réseau va dans une file d'attente locale, avec un id créé sur le
 *    téléphone, puis est envoyée dès que le réseau revient (envoi idempotent : même id → pas de doublon).
 * Tout est rangé par compte : un autre compte sur le même téléphone ne voit jamais ces prises.
 */
export interface PendingCatch extends CatchEntry { pending: true }

const cacheKey = (uid: string) => `catches:cache:${uid}`;
const queueKey = (uid: string) => `catches:queue:${uid}`;

/** Erreur de réseau (pas de connexion, délai dépassé) : la prise est gardée pour plus tard. */
export function isNetworkError(e: unknown): boolean {
  const m = (e instanceof Error ? e.message : String(e ?? '')).toLowerCase();
  return /network|failed to fetch|fetch failed|load failed|timeout|timed out|offline|internet|enotfound|econn|socket/.test(m);
}

/** Liste affichée : prises en attente d'abord, puis celles du serveur, sans doublon, récentes en haut. */
export function mergeCatches(server: CatchEntry[], queue: PendingCatch[]): (CatchEntry & { pending?: true })[] {
  const ids = new Set(server.map((c) => c.id));
  return [...queue.filter((q) => !ids.has(q.id)), ...server].sort((a, b) => b.caught_at.localeCompare(a.caught_at));
}

export const newLocalId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

export const readCache = (uid: string) => getPref<CatchEntry[]>(cacheKey(uid), []);
export const writeCache = (uid: string, list: CatchEntry[]) => setPref(cacheKey(uid), list);
export const readQueue = (uid: string) => getPref<PendingCatch[]>(queueKey(uid), []);
const writeQueue = (uid: string, q: PendingCatch[]) => setPref(queueKey(uid), q);

export async function enqueue(uid: string, c: CatchEntry): Promise<void> {
  const q = await readQueue(uid);
  await writeQueue(uid, [...q.filter((x) => x.id !== c.id), { ...c, pending: true }]);
}

export async function dropFromQueue(uid: string, id: string): Promise<void> {
  await writeQueue(uid, (await readQueue(uid)).filter((x) => x.id !== id));
}

/**
 * Envoie les prises en attente. S'arrête à la première erreur de réseau (on réessaiera plus tard).
 * Une autre erreur (refusée par le serveur) laisse la prise dans la file et est renvoyée à l'appelant.
 */
export async function flushQueue(uid: string, send: (c: Omit<CatchEntry, 'id'> & { id: string }) => Promise<void>): Promise<{ sent: number; error: Error | null }> {
  let sent = 0;
  for (const item of await readQueue(uid)) {
    const { pending: _p, ...c } = item;
    try {
      await send(c);
      await dropFromQueue(uid, c.id);
      sent++;
    } catch (e) {
      return { sent, error: isNetworkError(e) ? null : (e as Error) };
    }
  }
  return { sent, error: null };
}
