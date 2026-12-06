import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

/**
 * « Glisser vers le bas pour actualiser » sur toutes les pages : une page qui n'a pas sa propre
 * actualisation est remontée entièrement (ses chargements repartent de zéro).
 * Fourni autour de chaque écran (pile racine et onglets) ; `Screen` l'utilise par défaut.
 */
type Refresh = { refreshing: boolean; refresh: () => void } | null;
const Ctx = createContext<Refresh>(null);
export const useRouteRefresh = () => useContext(Ctx);

export function RouteRefresh({ children }: { children: React.ReactNode }) {
  const [key, setKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refresh = useCallback(() => {
    setRefreshing(true);
    setKey((k) => k + 1);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setRefreshing(false), 600); // le temps que la page se recharge
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return <Ctx.Provider value={{ refreshing, refresh }}><React.Fragment key={key}>{children}</React.Fragment></Ctx.Provider>;
}
