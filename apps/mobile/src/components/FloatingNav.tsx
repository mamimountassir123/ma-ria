import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NavIcon } from '@/components/NavIcons';
import { useApp } from '@/lib/app-context';
import { emitHomeTap } from '@/lib/homeRefresh';
import { activeTab, TABS } from '@/lib/navTabs';

/** Hauteur de la barre flottante + marge sous elle : les écrans réservent cet espace en bas. */
export const NAV_HEIGHT = 68;
export const NAV_GAP = 10;
export const NAV_SPACE = NAV_HEIGHT + NAV_GAP;

const BAR_BG = 'rgba(24, 28, 34, 0.94)';
const ON_BG = '#3A3F47';
const ICON = '#FFFFFF';

/**
 * Barre de navigation flottante (choix de la propriétaire, 04/12/2026), façon Instagram : pilule
 * sombre aux bouts arrondis, icônes contour (pleines quand actives), onglet actif dans une capsule
 * claire. Montée à la racine : visible sur TOUS les écrans, jamais cachée. Ordre fixe, même en
 * arabe / darija : Accueil à gauche … Profil à droite. Appui sur Accueil : retour, rechargement.
 */
export function FloatingNav() {
  const { t, rtl } = useApp();
  const insets = useSafeAreaInsets();
  const active = activeTab(usePathname());
  return (
    <View pointerEvents="box-none" style={[s.wrap, { bottom: Math.max(insets.bottom, 6) + NAV_GAP / 2 }]}>
      {/* Ordre fixe Accueil → Profil de gauche à droite : en arabe / darija la ligne est inversée par la mise en page RTL, on la ré-inverse. */}
      <View style={[s.bar, { flexDirection: rtl ? 'row-reverse' : 'row' }]} accessibilityRole="tablist">
        {TABS.map((tab) => {
          const on = tab.id === active;
          return (
            <Pressable key={tab.id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t(tab.label)}
              onPress={() => { router.navigate(tab.href); if (tab.id === 'home') emitHomeTap(); }}
              style={({ pressed }) => [s.tab, pressed && { opacity: 0.7 }]}>
              <View style={[s.capsule, on && { backgroundColor: ON_BG }]}>
                <NavIcon id={tab.id} active={on} color={ICON} bg={on ? ON_BG : BAR_BG} />
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 14, right: 14, alignItems: 'center' },
  bar: {
    width: '100%', maxWidth: 520, height: NAV_HEIGHT, borderRadius: NAV_HEIGHT / 2,
    backgroundColor: BAR_BG, paddingHorizontal: 8, alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)',
    ...Platform.select({
      web: { boxShadow: '0 10px 30px rgba(0, 0, 0, 0.35)', backdropFilter: 'blur(12px)' } as object,
      default: { shadowColor: '#000000', shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 10 }, elevation: 14 },
    }),
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', height: '100%' },
  capsule: { width: 74, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
});
