import React, { useMemo, useRef } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { usePathname } from 'expo-router';
import { Tabs, TabList, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/lib/app-context';
import { emitHomeTap } from '@/lib/homeRefresh';
import { activeTab, isHorizontalSwipe, swipeTarget, TABS } from '@/lib/navTabs';
import { goToTab } from '@/lib/tabNav';
import { tabSwipeLockedSince } from '@/lib/swipeLock';
import { C } from '@/lib/theme';

const NATIVE = Platform.OS !== 'web';

function TabButton({ isFocused, icon, label, onTap, ...props }: TabTriggerSlotProps & { icon: string; label: string; onTap?: () => void }) {
  const p = props as { onPress?: (e: unknown) => void };
  return (
  <Pressable {...(props as object)} onPress={(e) => { p.onPress?.(e); onTap?.(); }} accessibilityRole="tab" accessibilityState={{ selected: !!isFocused }} accessibilityLabel={label} style={s.tab}>
    <Text style={[s.icon, { opacity: isFocused ? 1 : 0.55 }]}>{icon}</Text>
    <Text style={[s.label, isFocused && { color: C.ocean, fontWeight: '800' }]} numberOfLines={1}>{label}</Text>
  </Pressable>
  );
}

export default function TabsLayout() {
  const { t } = useApp();
  const insets = useSafeAreaInsets();
  // Glisser à gauche / à droite pour changer d'onglet, comme Instagram : la page suit le doigt,
  // puis glisse dehors et le nouvel onglet arrive en douceur. Le geste n'est pris que s'il est
  // nettement horizontal et qu'il n'a PAS commencé sur une carte, le tableau ou une rangée de puces.
  const pathRef = useRef('/');
  pathRef.current = usePathname();
  const { width } = useWindowDimensions();
  const widthRef = useRef(width);
  widthRef.current = width;
  const x = useRef(new Animated.Value(0)).current;
  const pan = useMemo(() => {
    let startAt = 0;
    const settle = () => Animated.spring(x, { toValue: 0, useNativeDriver: NATIVE, damping: 22, stiffness: 220, mass: 0.8 }).start();
    return PanResponder.create({
      // Capture : on note seulement le début du geste, sans le prendre aux enfants.
      onStartShouldSetPanResponderCapture: () => { startAt = Date.now(); return false; },
      onMoveShouldSetPanResponder: (_, g) => isHorizontalSwipe(g.dx, g.dy) && !tabSwipeLockedSince(startAt),
      onPanResponderMove: (_, g) => {
        const here = activeTab(pathRef.current);
        const k = TABS.findIndex((tb) => tb.id === here);
        const edge = (g.dx > 0 && k <= 0) || (g.dx < 0 && k >= TABS.length - 1);
        x.setValue(edge ? g.dx * 0.25 : g.dx * 0.9); // résistance au bord (premier / dernier onglet)
      },
      onPanResponderRelease: (_, g) => {
        const target = swipeTarget(activeTab(pathRef.current), g.dx, g.vx);
        const tab = TABS.find((tb) => tb.id === target);
        if (!tab) { settle(); return; }
        const dir = g.dx < 0 || (g.dx === 0 && g.vx < 0) ? -1 : 1;
        const w = widthRef.current;
        Animated.timing(x, { toValue: dir * w, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }).start(() => {
          goToTab(tab.id); // rouvre la dernière page de cet onglet
          x.setValue(-dir * w * 0.35); // le nouvel onglet arrive depuis l'autre côté
          Animated.spring(x, { toValue: 0, useNativeDriver: NATIVE, damping: 24, stiffness: 200, mass: 0.9 }).start();
        });
      },
      onPanResponderTerminate: settle,
      onPanResponderTerminationRequest: () => false,
    });
  }, [x]);
  return (
    <Tabs>
      <View style={{ flex: 1, overflow: 'hidden' }} {...pan.panHandlers}>
        <Animated.View style={{ flex: 1, transform: [{ translateX: x }] }}>
          <TabSlot style={{ flex: 1 }} />
        </Animated.View>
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

const s = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 8, justifyContent: 'space-around' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 4, maxWidth: 140, minHeight: 56 },
  icon: { fontSize: 26 },
  label: { fontSize: 13, color: C.muted, marginTop: 2, fontWeight: '600' },
});
