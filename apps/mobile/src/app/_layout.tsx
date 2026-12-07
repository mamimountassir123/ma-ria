import React, { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { Stack, router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from '@/lib/app-context';
import { registerForPush, evaluateRulesLocally } from '@/lib/notifications';
import { notificationHref } from '@/lib/notifRoute';
import { FloatingNav } from '@/components/FloatingNav';
import { DRAW_MS, HOLD_MS, StartupScreen } from '@/components/LogoLoader';
import { RouteRefresh } from '@/lib/routeRefresh';
import { C, IS_DARK, onThemeChange } from '@/lib/theme';
import { restorePosition, savePosition } from '@/lib/tabNav';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root() {
  const { ready, rtl, t, session, backend, lang } = useApp();
  // Démarrage (demande du propriétaire, 07/12/2026) : l'écran natif (logo fixe, même fond) laisse tout de suite
  // la place à l'écran animé (le logo se dessine), affiché au moins un dessin complet, puis l'app.
  useEffect(() => { SplashScreen.hideAsync().catch(() => {}); }, []);
  const [minShown, setMinShown] = useState(false);
  useEffect(() => { const id = setTimeout(() => setMinShown(true), DRAW_MS + HOLD_MS); return () => clearTimeout(id); }, []);
  useEffect(() => {
    if (!session) return;
    registerForPush(backend).catch(() => {});
    // Demo / no-server fallback: evaluate alert rules on-device (server job does it in production)
    if (backend.mode === 'demo') evaluateRulesLocally(backend, lang).catch(() => {});
  }, [session, backend, lang]);
  // Tapping a push notification opens the message, post, profile or group it is about.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const open = (data: Record<string, unknown> | undefined) => {
      const href = notificationHref(data);
      if (href) router.push(href);
    };
    const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification.request.content.data as Record<string, unknown>));
    Notifications.getLastNotificationResponseAsync().then((r) => { if (r) open(r.notification.request.content.data as Record<string, unknown>); }).catch(() => {});
    return () => sub.remove();
  }, []);
  if (!ready || !minShown) return <StartupScreen name={t('app.name')} slogan={t('app.slogan')} />;
  return <App rtl={rtl} t={t} />;
}

function App({ rtl, t }: { rtl: boolean; t: ReturnType<typeof useApp>['t'] }) {
  // Changement de mode clair / sombre sur place (sans recharger l'app) : on redessine toute
  // l'interface avec la nouvelle palette, puis on remet l'utilisateur sur la page où il était.
  const [themeVersion, setThemeVersion] = useState(0);
  const pos = useRef<ReturnType<typeof savePosition> | null>(null);
  useEffect(() => onThemeChange(() => { pos.current = savePosition(); setThemeVersion((v) => v + 1); }), []);
  useEffect(() => {
    const p = pos.current;
    if (!p) return;
    pos.current = null;
    const id = setTimeout(() => restorePosition(p), 0);
    return () => clearTimeout(id);
  }, [themeVersion]);
  return (
    // `direction` flips every flex row instantly (Android, iOS, Web) — full RTL without app restart
    <View key={themeVersion} style={{ flex: 1, direction: rtl ? 'rtl' : 'ltr', backgroundColor: C.bg }}>
      <StatusBar style={IS_DARK ? 'light' : 'dark'} />
      <Stack screenLayout={({ children }) => <RouteRefresh>{children}</RouteRefresh>} screenOptions={{ headerTintColor: C.deep, headerStyle: { backgroundColor: C.card }, headerTitleStyle: { fontWeight: '700' }, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Mouja' }} />
        <Stack.Screen name="auth" options={{ title: t('auth.sign_in') }} />
        <Stack.Screen name="species/index" options={{ title: t('fish.species_db') }} />
        <Stack.Screen name="species/[id]" options={{ title: t('fish.species_db') }} />
        <Stack.Screen name="calendar" options={{ title: t('fish.calendar') }} />
        <Stack.Screen name="baits" options={{ title: t('bait.title') }} />
        <Stack.Screen name="leisure" options={{ title: t('leisure.title') }} />
        <Stack.Screen name="regulation" options={{ title: t('fish.regulation') }} />
        <Stack.Screen name="solunar" options={{ title: t('fish.solunar_cal') }} />
        <Stack.Screen name="diving" options={{ title: t('dive.title') }} />
        <Stack.Screen name="logbook" options={{ title: t('logbook.title') }} />
        <Stack.Screen name="assistant" options={{ title: t('assistant.title') }} />
        <Stack.Screen name="alerts" options={{ title: t('alerts.title') }} />
        <Stack.Screen name="notifications" options={{ title: t('alerts.in_app') }} />
        <Stack.Screen name="post/new" options={{ title: t('community.new_post') }} />
        <Stack.Screen name="post/[id]" options={{ title: t('community.comments') }} />
        <Stack.Screen name="observation/new" options={{ title: t('community.new_observation') }} />
        <Stack.Screen name="group/[id]" options={{ title: t('community.groups') }} />
        <Stack.Screen name="group/new" options={{ title: t('community.create_group') }} />
        <Stack.Screen name="user/search" options={{ title: t('usersearch.title') }} />
        <Stack.Screen name="user/[id]" options={{ title: t('profile.title') }} />
        <Stack.Screen name="week" options={{ title: t('week.title') }} />
        <Stack.Screen name="sources" options={{ title: t('common.sources') }} />
        <Stack.Screen name="messages/index" options={{ title: t('community.messages') }} />
        <Stack.Screen name="messages/[id]" options={{ title: t('community.messages') }} />
        <Stack.Screen name="settings" options={{ title: t('profile.privacy') }} />
        <Stack.Screen name="admin" options={{ title: t('admin.title') }} />
        <Stack.Screen name="hourly" options={{ title: t('home.hourly') }} />
        <Stack.Screen name="weather" options={{ title: t('weather.title') }} />
        <Stack.Screen name="mesayed/index" options={{ title: t('spots.title') }} />
        <Stack.Screen name="mesayed/city/[id]" options={{ title: t('spots.title') }} />
        <Stack.Screen name="mesayed/[id]" options={{ title: t('spots.title') }} />
        <Stack.Screen name="mesayed/new" options={{ title: t('spots.add') }} />
        <Stack.Screen name="mesayed/season" options={{ title: t('season.title') }} />
        <Stack.Screen name="smart-guide" options={{ title: t('sg.title') }} />
        <Stack.Screen name="guide/[id]" options={{ title: t('fish.guides') }} />
        <Stack.Screen name="apnea/index" options={{ title: t('apg.title') }} />
        <Stack.Screen name="apnea/[id]" options={{ title: t('apg.title') }} />
      </Stack>
      <FloatingNav />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}
