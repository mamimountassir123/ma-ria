import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, PanResponder, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { usePathname } from 'expo-router';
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

/** Écran d'attente d'un onglet voisin jamais ouvert (la carte n'est chargée qu'à la première visite). */
function PagePlaceholder({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={s.placeholder}>
      <Text style={{ fontSize: 40, opacity: 0.5 }}>{icon}</Text>
      <Text style={[s.label, { fontSize: 15 }]}>{label}</Text>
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

  // Chaque onglet est posé à k × largeur sur le rail ; les voisins de l'onglet affiché sont montés
  // d'avance pour être visibles pendant le geste (sauf la carte, lourde : écran d'attente tant
  // qu'elle n'a jamais été ouverte). Les onglets plus loin restent cachés.
  const renderPage: RenderFn = (descriptor, { index, isFocused, loaded }) => {
    const near = Math.abs(index - idx) <= 1;
    const tab = TABS[index];
    const mount = isFocused || loaded || (near && tab?.id !== 'map');
    const translateX = pos.interpolate({ inputRange: [0, 1], outputRange: [index * width, index * width - 1], extrapolate: 'extend' });
    return (
      <Animated.View
        key={descriptor.route.key}
        style={[StyleSheet.absoluteFill, { transform: [{ translateX }], display: near || isFocused ? 'flex' : 'none' }]}
        pointerEvents={isFocused ? 'auto' : 'none'}
        importantForAccessibility={isFocused ? 'auto' : 'no-hide-descendants'}
        accessibilityElementsHidden={!isFocused}
      >
        {mount ? <RouteRefresh>{descriptor.render()}</RouteRefresh> : tab ? <PagePlaceholder icon={tab.icon} label={t(tab.label)} /> : null}
      </Animated.View>
    );
  };

  return (
    <Tabs>
      <View style={{ flex: 1, overflow: 'hidden', backgroundColor: C.bg }} {...pan.panHandlers}>
        <TabSlot style={{ flex: 1 }} detachInactiveScreens={false} renderFn={renderPage} />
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
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.bg },
  label: { fontSize: 13, color: C.muted, marginTop: 2, fontWeight: '600' },
}));
