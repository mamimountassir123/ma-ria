import { createContext, useContext } from 'react';

/**
 * « Îlots » de geste : une carte ou une liste horizontale (tableau, puces) garde le doigt pour elle.
 * - le glissement entre onglets est ignoré si le geste a commencé dans un îlot ;
 * - pour une carte, le défilement vertical de la page est coupé tant que le doigt est dessus.
 */
let lockedAt = 0;

/** Appelé quand un doigt se pose dans un îlot. */
export const lockTabSwipe = () => { lockedAt = Date.now(); };

/** Le geste commencé à `startAt` (ms) est-il parti d'un îlot ? (tolérance : ordre des événements). */
export const tabSwipeLockedSince = (startAt: number, lockAt: number = lockedAt) => lockAt >= startAt - 80;

/** Fourni par `Screen` : coupe / rétablit le défilement de la page. */
export const PageScrollLock = createContext<(locked: boolean) => void>(() => {});
export const usePageScrollLock = () => useContext(PageScrollLock);
