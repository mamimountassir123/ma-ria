import React, { useMemo, useRef } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { Tabs, TabList, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/lib/app-context';
import { emitHomeTap } from '@/lib/homeRefresh';
import { activeTab, isHorizontalSwipe, swipeTarget, TABS } from '@/lib/navTabs';
import { C } from '@/lib/theme';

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
  // Glisser à gauche / à droite pour changer d'onglet (comme Instagram). Le geste n'est pris que
  // s'il est nettement horizontal et qu'aucune liste horizontale (tableau, puces) ne l'a pris avant.
  const pathRef = useRef('/');
  pathRef.current = usePathname();
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => isHorizontalSwipe(g.dx, g.dy) && activeTab(pathRef.current) !== 'map',
    onPanResponderRelease: (_, g) => {
      const target = swipeTarget(activeTab(pathRef.current), g.dx, g.vx);
      const tab = TABS.find((x) => x.id === target);
      if (tab) router.navigate(tab.href);
    },
  }), []);
  return (
    <Tabs>
      <View style={{ flex: 1 }} {...pan.panHandlers}>
        <TabSlot style={{ flex: 1 }} />
      </View>
      {/* Routes des onglets seulement : la barre visible est FloatingNav (racine), présente sur tous les écrans. */}
      <TabList style={{ display: 'none' }}>
        <TabTrigger name="index" href="/" asChild><TabButton icon="🌊" label={t('tab.home')} onTap={emitHomeTap} /></TabTrigger>
        <TabTrigger name="map" href="/map" asChild><TabButton icon="🗺️" label={t('tab.map')} /></TabTrigger>
        <TabTrigger name="fishing" href="/fishing" asChild><TabButton icon="🎣" label={t('tab.fishing')} /></TabTrigger>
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
