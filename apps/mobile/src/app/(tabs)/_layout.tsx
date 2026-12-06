import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs, TabList, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { useApp } from '@/lib/app-context';
import { emitHomeTap } from '@/lib/homeRefresh';
import { activeTab, isHorizontalSwipe, swipeTarget, TABS } from '@/lib/navTabs';
import { goToTab } from '@/lib/tabNav';
import { RouteRefresh } from '@/lib/routeRefresh';
import { tabSwipeLockedSince } from '@/lib/swipeLock';
import { C, themed } from '@/lib/theme';

const NATIVE = Platform.OS !== 'web';
type RenderFn = NonNullable<React.ComponentProps<typeof TabSlot>['renderFn']>;

function TabButton({ isFocused, icon, label, onTap, ...props }: TabTriggerSlotProps & { icon: string; label: string; onTap?: () => void }) {
  const p = props as { onPress?: (e: unknown) => void };
  return (
  <Pressable {...(props as object)} onPress={(e) => { p.onPress?.(e); onTap?.(); }} accessibilityRole="tab" accessibilityState={{ selected: !!isFocused }} accessibilityLabel={label} style={s.tab}>
    <Text style={[s.icon, { opacity: isFocused ? 1 : 0.55 }]}>{icon}</Text>
    <Text style={[s.label, isFocused && { color: C.ocean, fontWeight: '800' }]} numberOfLines={1}>{label}</Text>
  </Pressable>
  );
}

/** Aperçu d'un onglet voisin jamais ouvert, visible pendant le glissement. */
function PagePlaceholder({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={[s.placeholder, { paddingTop: useSafeAreaInsets().top + 16 }]}>
      <Text style={s.phTitle}>{icon} {label}</Text>
      {[120, 90, 160, 90].map((h, i) => <View key={i} style={[s.phCard, { height: h }]} />)}
    </View>
  );
}

export default function TabsLayout() {
  const { t } = useApp();
  // Glisser entre onglets comme dans une galerie (Instagram, Facebook) : les pages sont posées côte à
  // côte, la page suit le doigt et la page voisine arrive en même temps, puis tout se cale en douceur.
  // Le geste n'est pris que s'il est nettement horizontal et qu'il n'a PAS commencé sur une carte,
  // le tableau ou une rangée de puces (swipeLock).
  const pathname = usePathname();
  const pathRef = useRef('/');
  pathRef.current = pathname;
  const { width } = useWindowDimensions();
  const widthRef = useRef(width);
  widthRef.current = width;
  const idx = Math.max(0, TABS.findIndex((tb) => tb.id === activeTab(pathname)));
  const idxRef = useRef(idx);
  idxRef.current = idx;
  /** Position du « rail » de pages, en px : onglet k affiché quand pos = k × largeur. */
  const pos = useRef(new Animated.Value(idx * width)).current;
  const swiping = useRef(false);
  /** Onglets déjà ouverts (leur page existe et peut être montrée pendant le glissement). */
  const [visited, setVisited] = useState<Set<string>>(() => new Set([TABS[idx].id]));
  useEffect(() => { setVisited((v) => (v.has(TABS[idx].id) ? v : new Set(v).add(TABS[idx].id))); }, [idx]);
  // Changement d'onglet sans glisser (barre du bas, lien) ou rotation : on recale le rail sans animation.
  useEffect(() => { if (!swiping.current) pos.setValue(idx * width); }, [idx, width, pos]);

  const pan = useMemo(() => {
    let startAt = 0;
    const springTo = (k: number, velocity = 0, done?: () => void) =>
      Animated.spring(pos, { toValue: k * widthRef.current, velocity, useNativeDriver: NATIVE, damping: 26, stiffness: 240, mass: 0.9, overshootClamping: true, restDisplacementThreshold: 0.5, restSpeedThreshold: 0.5 })
        .start(() => { swiping.current = false; done?.(); });
    return PanResponder.create({
      // Capture : on note seulement le début du geste, sans le prendre aux enfants.
      onStartShouldSetPanResponderCapture: () => { startAt = Date.now(); return false; },
      onMoveShouldSetPanResponder: (_, g) => isHorizontalSwipe(g.dx, g.dy) && !tabSwipeLockedSince(startAt),
      onPanResponderGrant: () => { swiping.current = true; pos.stopAnimation(); },
      onPanResponderMove: (_, g) => {
        const k = idxRef.current;
        const edge = (g.dx > 0 && k <= 0) || (g.dx < 0 && k >= TABS.length - 1);
        pos.setValue(k * widthRef.current - (edge ? g.dx * 0.25 : g.dx)); // résistance au bord
      },
      onPanResponderRelease: (_, g) => {
        const target = swipeTarget(activeTab(pathRef.current), g.dx, g.vx);
        const k = TABS.findIndex((tb) => tb.id === target);
        if (k < 0) { springTo(idxRef.current, -g.vx * 1000); return; }
        springTo(k, -g.vx * 1000, () => goToTab(TABS[k].id)); // rouvre la dernière page de cet onglet
      },
      onPanResponderTerminate: () => springTo(idxRef.current),
      onPanResponderTerminationRequest: () => false,
    });
  }, [pos]);

  const railX = (k: number) => pos.interpolate({ inputRange: [0, 1], outputRange: [k * width, k * width - 1], extrapolate: 'extend' });
  // Chaque onglet déjà ouvert est posé à k × largeur sur le rail (le routeur ne crée une page qu'à sa
  // première visite) ; les onglets loin de l'onglet affiché restent cachés.
  const renderPage: RenderFn = (descriptor, { isFocused }) => {
    // Place sur le rail d'après le nom de la route (l'ordre interne du routeur n'est pas celui de la barre).
    const name = descriptor.route.name;
    const index = TABS.findIndex((tb) => (tb.id === 'home' ? name === 'index' : name === tb.id));
    if (index < 0) return null;
    const near = Math.abs(index - idx) <= 1;
    return (
      <Animated.View
        key={descriptor.route.key}
        style={[StyleSheet.absoluteFill, { transform: [{ translateX: railX(index) }], display: near || isFocused ? 'flex' : 'none' }]}
        pointerEvents={isFocused ? 'auto' : 'none'}
        importantForAccessibility={isFocused ? 'auto' : 'no-hide-descendants'}
        accessibilityElementsHidden={!isFocused}
      >
        <RouteRefresh>{descriptor.render()}</RouteRefresh>
      </Animated.View>
    );
  };

  return (
    <Tabs>
      <View style={{ flex: 1, overflow: 'hidden', backgroundColor: C.bg }} {...pan.panHandlers}>
        <TabSlot style={{ flex: 1 }} detachInactiveScreens={false} renderFn={renderPage} />
        {/* Aperçu des onglets voisins jamais ouverts (le routeur ne crée une page qu'à sa première visite). */}
        {[idx - 1, idx + 1].filter((k) => k >= 0 && k < TABS.length && !visited.has(TABS[k].id)).map((k) => (
          <Animated.View key={TABS[k].id} pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [{ translateX: railX(k) }] }]}>
            <PagePlaceholder icon={TABS[k].icon} label={t(TABS[k].label)} />
          </Animated.View>
        ))}
      </View>
      {/* Routes des onglets seulement : la barre visible est FloatingNav (racine), présente sur tous les écrans. */}
      <TabList style={{ display: 'none' }}>
        <TabTrigger name="index" href="/" asChild><TabButton icon="🌊" label={t('tab.home')} onTap={emitHomeTap} /></TabTrigger>
        <TabTrigger name="map" href="/map" asChild><TabButton icon="🗺️" label={t('tab.map')} /></TabTrigger>
        <TabTrigger name="fishing" href="/fishing" asChild><TabButton icon="🪝" label={t('tab.fishing')} /></TabTrigger>
        <TabTrigger name="community" href="/community" asChild><TabButton icon="👥" label={t('tab.community')} /></TabTrigger>
        <TabTrigger name="profile" href="/profile" asChild><TabButton icon="👤" label={t('tab.profile')} /></TabTrigger>
      </TabList>
    </Tabs>
  );
}

const s = themed(() => StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 8, justifyContent: 'space-around' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 4, maxWidth: 140, minHeight: 56 },
  icon: { fontSize: 26 },
  placeholder: { flex: 1, paddingHorizontal: 16, gap: 12, backgroundColor: C.bg },
  phTitle: { fontSize: 26, fontWeight: '900', color: C.deep, marginBottom: 4 },
  phCard: { borderRadius: 16, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, opacity: 0.7 },
  label: { fontSize: 13, color: C.muted, marginTop: 2, fontWeight: '600' },
}));
