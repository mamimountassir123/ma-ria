import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { isCustomPlace, isRTL, nearestPlace, PLACES, t as tr, type Lang, type Place, type Technique } from '@bhar/core';
import { getBackend, type Backend, type Profile, type Role, type Session } from './backend';
import { getPref, setPref } from './storage';

interface Ctx {
  backend: Backend;
  lang: Lang;
  rtl: boolean;
  setLang: (l: Lang) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  session: Session | null;
  profile: Profile | null;
  roles: Role[];
  refreshProfile: () => Promise<void>;
  place: Place;
  setPlaceId: (id: string) => void;
  /** Choose a place found by search or GPS (kept on this device only). */
  setCustomPlace: (p: Place) => void;
  customPlace: Place | null;
  /** Built-in reference place id (the nearest one when a custom place is selected) — for forms and data keyed by reference places. */
  refPlaceId: string;
  technique: Technique;
  setTechnique: (t: Technique) => void;
  ready: boolean;
}

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const backend = getBackend();
  const [lang, setLangState] = useState<Lang>('fr');
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [placeId, setPlaceIdState] = useState('sale');
  const [customPlace, setCustomPlaceState] = useState<Place | null>(null);
  const [technique, setTechniqueState] = useState<Technique>('rock_fishing');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      setLangState(await getPref<Lang>('lang', 'fr'));
      setPlaceIdState(await getPref('place', 'sale'));
      setCustomPlaceState(await getPref<Place | null>('customPlace', null));
      setTechniqueState(await getPref<Technique>('technique', 'rock_fishing'));
      setSession(await backend.getSession());
      setReady(true);
    })();
    return backend.onAuthChange(setSession);
  }, [backend]);

  const refreshProfile = useCallback(async () => {
    if (!session) { setProfile(null); setRoles([]); return; }
    try {
      const p = await backend.getProfile(session.userId);
      setProfile(p);
      setRoles(await backend.myRoles());
      if (p?.language) setLangState(p.language);
    } catch { /* offline */ }
  }, [backend, session]);
  useEffect(() => { refreshProfile(); }, [refreshProfile]);

  const rtl = isRTL(lang);
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
      document.documentElement.lang = lang;
    }
  }, [rtl, lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    setPref('lang', l);
    if (session) backend.updateMyProfile({ language: l }).catch(() => {});
  }, [backend, session]);

  const value = useMemo<Ctx>(() => ({
    backend, lang, rtl, setLang,
    t: (k, p) => tr(lang, k, p),
    session, profile, roles, refreshProfile,
    place: (customPlace && customPlace.id === placeId ? customPlace : PLACES.find((p) => p.id === placeId)) ?? PLACES[0],
    customPlace,
    refPlaceId: isCustomPlace(placeId) && customPlace ? nearestPlace(customPlace.lat, customPlace.lon).id : placeId,
    setCustomPlace: (p) => { setCustomPlaceState(p); setPref('customPlace', p); setPlaceIdState(p.id); setPref('place', p.id); },
    setPlaceId: (id) => { setPlaceIdState(id); setPref('place', id); },
    technique,
    setTechnique: (x) => { setTechniqueState(x); setPref('technique', x); },
    ready,
  }), [backend, lang, rtl, setLang, session, profile, roles, refreshProfile, placeId, customPlace, technique, ready]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp outside provider');
  return c;
}
