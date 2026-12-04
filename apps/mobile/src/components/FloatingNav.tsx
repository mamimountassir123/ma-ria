import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/lib/app-context';
import { emitHomeTap } from '@/lib/homeRefresh';
import { activeTab, TABS } from '@/lib/navTabs';
import { C } from '@/lib/theme';

/** Hauteur de la barre flottante + marge sous elle : les écrans réservent cet espace en bas. */
export const NAV_HEIGHT = 58;
export const NAV_GAP = 10;
export const NAV_SPACE = NAV_HEIGHT + NAV_GAP;

/**
 * Barre de navigation flottante (choix de la propriétaire, 04/12/2026) : posée au-dessus de TOUS les
 * écrans (onglets et pages ouvertes depuis eux), jamais cachée. Appui sur « Accueil » : retour à
 * l'accueil, prévisions rechargées et remontée en haut.
 */
export function FloatingNav() {
  const { t } = useApp();
  const insets = useSafeAreaInsets();
  const active = activeTab(usePathname());
  return (
    <View pointerEvents="box-none" style={[s.wrap, { bottom: Math.max(insets.bottom, 6) + NAV_GAP / 2 }]}>
      <View style={s.bar} accessibilityRole="tablist">
        {TABS.map((tab) => {
          const on = tab.id === active;
          return (
            <Pressable key={tab.id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t(tab.label)}
              onPress={() => { router.navigate(tab.href); if (tab.id === 'home') emitHomeTap(); }}
              style={({ pressed }) => [s.tab, pressed && { opacity: 0.7 }]}>
              <Text style={[s.icon, { opacity: on ? 1 : 0.45 }]}>{tab.icon}</Text>
              <View style={[s.dot, { backgroundColor: on ? C.ocean : 'transparent' }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  // Pilule : bouts entièrement arrondis, blanche, icônes seules (le nom reste lu par les lecteurs d'écran).
  wrap: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  bar: {
    flexDirection: 'row', width: '100%', maxWidth: 460, height: NAV_HEIGHT, borderRadius: NAV_HEIGHT / 2,
    backgroundColor: C.card, paddingHorizontal: 10, alignItems: 'center',
    ...Platform.select({
      web: { boxShadow: '0 8px 28px rgba(0, 40, 70, 0.22)' } as object,
      default: { shadowColor: '#002846', shadowOpacity: 0.22, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 12 },
    }),
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', height: '100%' },
  icon: { fontSize: 24 },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 4 },
});
