import React from 'react';
import {
  Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { router } from 'expo-router';
import { setPendingSources, type SourceItem } from '@/lib/sources';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LANGS, type DataProvenance } from '@bhar/core';
import { C, MAX_W, R, S, themed } from '@/lib/theme';
import { useApp } from '@/lib/app-context';
import { NAV_SPACE } from '@/components/FloatingNav';
import { GestureIsland } from '@/components/GestureIsland';
import { useRouteRefresh } from '@/lib/routeRefresh';
import { PageScrollLock } from '@/lib/swipeLock';
import { lineHeightFor } from '@/lib/textMetrics';
import { LogoLoader } from '@/components/LogoLoader';

export function DemoBanner() {
  const { backend, t } = useApp();
  if (backend.mode !== 'demo') return null;
  return (
    <View style={st.demo} accessibilityRole="alert">
      <Text style={st.demoText}>{t('common.demo_mode')}</Text>
    </View>
  );
}

export function Screen({ children, refreshing, onRefresh, noRefresh, scroll = true, title, right, onEndReached }: {
  children: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; scroll?: boolean; title?: string; right?: React.ReactNode;
  /** Appelé quand on approche du bas de la page (chargement progressif, comme un fil de réseau social). */
  onEndReached?: () => void;
  /** Pas de « glisser vers le bas pour actualiser » (formulaires : on ne veut pas effacer la saisie). */
  noRefresh?: boolean;
}) {
  const insets = useSafeAreaInsets();
  // Sans actualisation propre à la page, glisser vers le bas recharge toute la page.
  const route = useRouteRefresh();
  if (!onRefresh && !noRefresh && route) { onRefresh = route.refresh; refreshing = route.refreshing; }
  if (noRefresh) onRefresh = undefined;
  const header = title ? (
    <View style={st.header}>
      <Text style={st.h1} accessibilityRole="header">{title}</Text>
      {right}
    </View>
  ) : null;
  // Doigt posé sur une carte → la page arrête de défiler (la carte garde le geste).
  const [pageLocked, setPageLocked] = React.useState(false);
  if (!scroll) {
    return (
      <View style={[st.screen, { paddingTop: insets.top }]}>
        <DemoBanner />
        {header}
        <View style={[st.inner, { flex: 1, paddingBottom: NAV_SPACE + Math.max(insets.bottom, 6) + 8 }]}>{children}</View>
      </View>
    );
  }
  return (
    <View style={[st.screen, { paddingTop: insets.top }]}>
      <DemoBanner />
      <PageScrollLock.Provider value={setPageLocked}>
        <ScrollView
          scrollEnabled={!pageLocked}
          showsVerticalScrollIndicator={false}
          decelerationRate="normal"
          scrollEventThrottle={16}
          onScroll={onEndReached ? (e) => {
            const { layoutMeasurement: l, contentOffset: o, contentSize: c } = e.nativeEvent;
            if (l.height + o.y >= c.height - l.height * 1.5) onEndReached();
          } : undefined}
          contentContainerStyle={[st.inner, { paddingBottom: NAV_SPACE + Math.max(insets.bottom, 6) + 24 }]}
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
          keyboardShouldPersistTaps="handled">
          {header}
          {children}
        </ScrollView>
      </PageScrollLock.Provider>
    </View>
  );
}

export function Card({ children, style, onPress, accessibilityLabel }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={({ pressed }) => [st.card, style, pressed && { opacity: 0.85 }]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[st.card, style]}>{children}</View>;
}

export const H2 = ({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) => <Text style={[st.h2, style]} accessibilityRole="header">{children}</Text>;
/** Une taille de police changée sans hauteur de ligne → hauteur adaptée (sinon un grand titre arabe est coupé en haut). */
const fitLine = (style?: StyleProp<TextStyle>): StyleProp<TextStyle> => {
  const f = StyleSheet.flatten(style);
  return f?.fontSize && f.lineHeight === undefined ? [style, { lineHeight: lineHeightFor(f.fontSize) }] : style;
};
export const Txt = ({ children, style, numberOfLines, accessibilityLabel }: { children: React.ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number; accessibilityLabel?: string }) => <Text style={[st.txt, fitLine(style)]} numberOfLines={numberOfLines} accessibilityLabel={accessibilityLabel}>{children}</Text>;
export const Muted = ({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) => <Text style={[st.muted, fitLine(style)]}>{children}</Text>;
export const Row = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[st.row, style]}>{children}</View>;
export const Gap = ({ h = S.md }: { h?: number }) => <View style={{ height: h }} />;

export function Badge({ label, fg, bg, big }: { label: string; fg: string; bg: string; big?: boolean }) {
  return (
    <View style={[st.badge, { backgroundColor: bg }, big && { paddingVertical: 6, paddingHorizontal: 12 }]}>
      <Text style={[st.badgeText, { color: fg }, big && { fontSize: 15 }]}>{label}</Text>
    </View>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled, small, icon }: {
  label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'danger' | 'ghost'; disabled?: boolean; small?: boolean; icon?: string;
}) {
  const bg = kind === 'primary' ? C.ocean : kind === 'danger' ? C.danger : kind === 'secondary' ? C.foam : 'transparent';
  const fg = kind === 'primary' || kind === 'danger' ? C.white : C.ocean;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [st.btn, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, small && st.btnSmall, kind === 'ghost' && { borderWidth: 1, borderColor: C.border }]}>
      <Text style={[st.btnText, { color: fg }, small && { fontSize: 13 }]}>{icon ? `${icon} ` : ''}{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!active }} style={[st.chip, active && st.chipActive]}>
      <Text style={[st.chipText, active && { color: C.white }]}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <GestureIsland style={{ flexGrow: 0, flexShrink: 0 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.sm, paddingVertical: S.xs, alignItems: 'center' }}>
        {children}
      </ScrollView>
    </GestureIsland>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ marginBottom: S.md }}>
      <Text style={st.label}>{label}</Text>
      <TextInput placeholderTextColor={C.muted} {...props} style={[st.input, props.multiline && { minHeight: 90, textAlignVertical: 'top' }, props.style]} accessibilityLabel={label} />
    </View>
  );
}

export function Switch({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }} style={[st.row, { paddingVertical: S.sm, gap: S.md }]}>
      <View style={[st.switch, value && { backgroundColor: C.turquoise, borderColor: C.turquoise }]}>
        <View style={[st.knob, value && { alignSelf: 'flex-end' }]} />
      </View>
      <Text style={[st.txt, { flex: 1 }]}>{label}</Text>
    </Pressable>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={st.stat}>
      <Text style={st.statLabel}>{label}</Text>
      <Text style={st.statValue}>{value}</Text>
      {sub ? <Text style={st.statSub}>{sub}</Text> : null}
    </View>
  );
}

export function Loading() {
  const { t } = useApp();
  // Chargement : le logo Mouja qui se dessine (même animation qu'au démarrage).
  return <View style={{ padding: S.xl, alignItems: 'center' }}><LogoLoader size={64} color={C.ocean} label={t('common.loading')} /></View>;
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useApp();
  return (
    <Card style={{ backgroundColor: C.dangerBg }}>
      <Txt style={{ color: C.danger, fontWeight: '600' }}>{t('common.offline_data')}</Txt>
      <Muted>{message}</Muted>
      {onRetry ? <><Gap h={S.sm} /><Button small kind="secondary" label={t('common.retry')} onPress={onRetry} /></> : null}
    </Card>
  );
}

export function Empty({ text }: { text: string }) {
  return <View style={{ padding: S.xl, alignItems: 'center' }}><Muted style={{ textAlign: 'center' }}>{text}</Muted></View>;
}

/** Source, update time and known limits — shown under every dataset. */
/** Petit lien « 📚 Sources » : les sources ne s'affichent plus sur l'écran, seulement à la demande. */
export function SourcesLink({ items }: { items: SourceItem[] }) {
  const { t } = useApp();
  if (!items.length) return null;
  return (
    <Pressable onPress={() => { setPendingSources(items); router.push('/sources'); }} accessibilityRole="link" hitSlop={8}
      style={({ pressed }) => [{ marginTop: S.sm, alignSelf: 'flex-start' }, pressed && { opacity: 0.6 }]}>
      <Text style={{ fontSize: 12, color: C.ocean, textDecorationLine: 'underline' }}>📚 {t('common.sources')}</Text>
    </Pressable>
  );
}

/** Données marines : fournisseur, heure de mise à jour et limites, derrière le lien « Sources ». */
export function SourceNote({ provenance }: { provenance: DataProvenance[] }) {
  const { t } = useApp();
  if (!provenance.length) return null;
  const at = new Date(provenance[0].fetchedAt).toLocaleString();
  const limits = Array.from(new Set(provenance.flatMap((p) => p.limitations))).map((l) => t(l));
  return <SourcesLink items={provenance.map((p) => ({ title: p.sourceName, detail: [`${t('common.updated')} ${at}`, ...limits].join(' · ') }))} />;
}

export function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ marginTop: S.lg }}>
      <Row style={{ justifyContent: 'space-between', marginBottom: S.sm }}>
        <H2>{title}</H2>
        {right}
      </Row>
      {children}
    </View>
  );
}

export function LinkRow({ label, icon, onPress, sub }: { label: string; icon?: string; onPress: () => void; sub?: string }) {
  const { rtl } = useApp();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [st.linkRow, pressed && { backgroundColor: C.foam }]}>
      <Text style={{ fontSize: 20, width: 32 }}>{icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={st.txt}>{label}</Text>
        {sub ? <Muted style={{ fontSize: 12 }}>{sub}</Muted> : null}
      </View>
      <Text style={{ color: C.muted, fontSize: 18 }}>{rtl ? '‹' : '›'}</Text>
    </Pressable>
  );
}

/** The four interface languages, written in their own script so anyone can find theirs. */
/** Language choice as a drop-down list: the current language, then the list opens on tap. */
export function LanguagePicker() {
  const { lang, setLang, t } = useApp();
  const [open, setOpen] = React.useState(false);
  const current = LANGS.find((l) => l.id === lang) ?? LANGS[0];
  return (
    <View accessibilityLabel={t('lang.title')}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="combobox"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${t('lang.title')} : ${current.label}`}
        style={st.langSelect}>
        <Text style={{ fontSize: 18 }}>🌐</Text>
        <Text style={[st.langText, { flex: 1 }]}>{current.label}</Text>
        <Text style={st.langCaret}>{open ? '▴' : '▾'}</Text>
      </Pressable>
      {open ? (
        <View style={st.langList} accessibilityRole="menu">
          {LANGS.map((l, k) => (
            <Pressable
              key={l.id}
              onPress={() => { setLang(l.id); setOpen(false); }}
              accessibilityRole="menuitem"
              accessibilityState={{ selected: lang === l.id }}
              style={({ pressed }) => [st.langItem, k > 0 && st.langItemSep, lang === l.id && st.langItemActive, pressed && { backgroundColor: C.foam }]}>
              <Text style={[st.langText, { flex: 1 }, lang === l.id && { color: C.ocean }]}>{l.label}</Text>
              {lang === l.id ? <Text style={[st.langText, { color: C.ocean }]}>✓</Text> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** "ℹ️ More info" — short text by default, the full simple explanation on demand. */
export function MoreInfo({ text, children, label }: { text?: string; children?: React.ReactNode; label?: string }) {
  const { t } = useApp();
  const [open, setOpen] = React.useState(false);
  return (
    <View style={{ marginTop: S.sm }}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        hitSlop={8}
        style={({ pressed }) => [st.infoBtn, pressed && { opacity: 0.7 }]}>
        <Text style={st.infoBtnText}>{open ? '▲' : 'ℹ️'} {open ? t('common.less_info') : label ?? t('common.more_info')}</Text>
      </Pressable>
      {open ? (
        <View style={st.infoBox}>
          {text ? <Text style={st.txt}>{text}</Text> : null}
          {children}
        </View>
      ) : null}
    </View>
  );
}

/**
 * Conseils repliés (choix de la propriétaire, 04/12/2026) : l'écran montre d'abord l'information ;
 * les conseils sont en bas, fermés, sur une seule ligne de titre. Ouvrir pour lire.
 */
/**
 * Rappels en bas d'écran (choix du propriétaire, 06/12/2026) : pas de bloc de conseils, seulement
 * quelques petites lignes discrètes, propres au cas affiché. Une ligne vide est ignorée.
 */
export function Reminders({ lines }: { lines: (string | null | false | undefined)[] }) {
  const shown = lines.filter((x): x is string => !!x);
  if (!shown.length) return null;
  return (
    <View style={{ marginTop: S.lg, paddingTop: S.sm, borderTopWidth: 1, borderTopColor: C.border, gap: 4 }} accessibilityRole="summary">
      {shown.map((x, k) => <Text key={k} style={{ fontSize: 12, lineHeight: 17, color: C.muted }}>💡 {x}</Text>)}
    </View>
  );
}

export function AdviceBox({ title, children }: { title?: string; children: React.ReactNode }) {
  const { t } = useApp();
  const [open, setOpen] = React.useState(false);
  return (
    <View style={{ marginTop: S.lg, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.card, overflow: 'hidden' }}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }}
        style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: S.sm, padding: S.md }, pressed && { opacity: 0.7 }]}>
        <Text style={{ fontSize: 20 }}>💡</Text>
        <Text style={{ flex: 1, fontSize: 16, fontWeight: '800', color: C.deep }}>{title ?? t('advice.title')}</Text>
        <Text style={{ fontSize: 16, color: C.muted }}>{open ? '▲' : '▼'}</Text>
      </Pressable>
      {open ? <View style={{ paddingHorizontal: S.md, paddingBottom: S.md, gap: S.sm }}>{children}</View> : null}
    </View>
  );
}

export type Light = 'green' | 'yellow' | 'orange' | 'red' | 'grey';
export const LIGHT = themed(() => ({
  green: { emoji: '🟢', fg: C.ok, bg: C.okBg },
  yellow: { emoji: '🟡', fg: C.riskModerate, bg: C.riskModerateBg },
  orange: { emoji: '🟠', fg: C.riskHigh, bg: C.riskHighBg },
  red: { emoji: '🔴', fg: C.danger, bg: C.dangerBg },
  grey: { emoji: '⚪', fg: C.unknown, bg: C.unknownBg },
} as const));

/** Risk level → light: low 🟢, moderate 🟡, high 🟠, very high 🔴, unknown ⚪. */
export const riskLight = (r: string): Light =>
  r === 'low' ? 'green' : r === 'moderate' ? 'yellow' : r === 'high' ? 'orange' : r === 'very_high' ? 'red' : 'grey';

/** Big traffic-light answer: colour + icon + one short sentence. */
export function SafetyLight({ light, title, message, sub, children }: { light: Light; title: string; message: string; sub?: string; children?: React.ReactNode }) {
  const c = LIGHT[light];
  return (
    <View style={[st.light, { backgroundColor: c.bg, borderColor: c.fg }]} accessibilityRole="summary">
      <Text style={[st.lightTitle, { color: c.fg }]}>{title}</Text>
      <Row style={{ gap: S.md, flexWrap: 'nowrap', marginTop: S.sm }}>
        <View style={[st.lightDot, { backgroundColor: c.fg }]} accessibilityElementsHidden importantForAccessibility="no" />
        <Text style={[st.lightMsg, { color: c.fg, flex: 1 }]}>{message}</Text>
      </Row>
      {sub ? <Text style={[st.txt, { marginTop: S.sm, fontWeight: '600' }]}>{sub}</Text> : null}
      {children}
    </View>
  );
}

/** Big picture value: icon, short label, value. */
export function ValueTile({ icon, label, value, sub }: { icon: string; label: string; value: string; sub?: string }) {
  return (
    <View style={st.valueTile} accessible accessibilityLabel={`${label}: ${value}${sub ? ', ' + sub : ''}`}>
      <Text style={{ fontSize: 30 }}>{icon}</Text>
      <Text style={st.valueLabel}>{label}</Text>
      <Text style={st.valueText}>{value}</Text>
      {sub ? <Text style={st.statSub}>{sub}</Text> : null}
    </View>
  );
}

/** Compact icon + value tile: the label is read by screen readers, not shown (less text on screen). */
export function IconTile({ icon, label, value, sub }: { icon: string; label: string; value: string; sub?: string }) {
  return (
    <View style={st.iconTile} accessible accessibilityLabel={`${label}: ${value}${sub ? ', ' + sub : ''}`}>
      <Text style={{ fontSize: 26 }}>{icon}</Text>
      <Text style={st.iconTileValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {sub ? <Text style={st.statSub} numberOfLines={1}>{sub}</Text> : null}
    </View>
  );
}

/** Big picture button for the main actions. */
export function ActionTile({ icon, label, onPress, color = C.ocean }: { icon: string; label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [st.actionTile, pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }]}>
      <View style={[st.actionIcon, { backgroundColor: color + '1A' }]}><Text style={{ fontSize: 32 }}>{icon}</Text></View>
      <Text style={st.actionLabel} numberOfLines={2}>{label}</Text>
    </Pressable>
  );
}

export const st = themed(() => StyleSheet.create({
  langSelect: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingHorizontal: S.md, borderRadius: R.sm, borderWidth: 2, borderColor: C.border, backgroundColor: C.card },
  langCaret: { fontSize: 16, fontWeight: '900', color: C.muted },
  langList: { marginTop: 4, borderRadius: R.sm, borderWidth: 1, borderColor: C.border, backgroundColor: C.card, overflow: 'hidden' },
  langItem: { minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: S.md },
  langItemSep: { borderTopWidth: 1, borderTopColor: C.border },
  langItemActive: { backgroundColor: C.nowBg },
  langText: { fontSize: 16, fontWeight: '700', color: C.text },
  infoBtn: { alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center', paddingHorizontal: S.md, borderRadius: 999, backgroundColor: C.foam },
  infoBtnText: { fontSize: 15, fontWeight: '700', color: C.ocean },
  infoBox: { marginTop: S.sm, padding: S.md, borderRadius: R.sm, backgroundColor: C.sand, gap: S.xs },
  light: { borderRadius: R.lg, borderWidth: 3, padding: S.lg, marginBottom: S.md },
  lightTitle: { fontSize: 20, fontWeight: '800' },
  lightDot: { width: 56, height: 56, borderRadius: 28 },
  lightMsg: { fontSize: 21, fontWeight: '800', lineHeight: 28 },
  valueTile: { flexGrow: 1, flexBasis: '45%', minWidth: 140, padding: S.md, backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border, alignItems: 'center', margin: 4 },
  iconTile: { flex: 1, minWidth: 72, paddingVertical: S.sm, paddingHorizontal: 4, backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border, alignItems: 'center', margin: 3 },
  iconTileValue: { fontSize: 18, fontWeight: '900', color: C.deep, marginTop: 2 },
  valueLabel: { fontSize: 15, color: C.muted, fontWeight: '600', marginTop: 2 },
  valueText: { fontSize: 24, fontWeight: '900', color: C.deep, marginTop: 2 },
  actionTile: { flexGrow: 1, flexBasis: '30%', minWidth: 100, minHeight: 112, padding: S.md, backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center', margin: 4, gap: S.sm },
  actionIcon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: 15, fontWeight: '700', color: C.deep, textAlign: 'center' },
  screen: { flex: 1, backgroundColor: C.bg },
  inner: { padding: S.lg, width: '100%', maxWidth: MAX_W, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: S.md, paddingHorizontal: 0 },
  h1: { fontSize: 28, fontWeight: '800', color: C.deep },
  h2: { fontSize: 20, fontWeight: '700', color: C.deep },
  txt: { fontSize: 16, color: C.text, lineHeight: 23 },
  muted: { fontSize: 14, color: C.muted, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  card: { backgroundColor: C.card, borderRadius: R.md, padding: S.lg, marginBottom: S.md, borderWidth: 1, borderColor: C.border },
  badge: { borderRadius: 999, paddingVertical: 3, paddingHorizontal: 10, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, fontWeight: '700' },
  btn: { minHeight: 48, borderRadius: R.sm, paddingVertical: 12, paddingHorizontal: S.lg, alignItems: 'center', justifyContent: 'center' },
  btnSmall: { paddingVertical: 7, paddingHorizontal: S.md },
  btnText: { fontSize: 16, fontWeight: '700' },
  chip: { minHeight: 40, justifyContent: 'center', borderRadius: 999, paddingVertical: 8, paddingHorizontal: 16, backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
  chipActive: { backgroundColor: C.ocean, borderColor: C.ocean },
  chipText: { fontSize: 15, color: C.text, fontWeight: '600' },
  label: { fontSize: 13, color: C.muted, marginBottom: 4, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: C.border, borderRadius: R.sm, padding: S.md, fontSize: 15, backgroundColor: C.card, color: C.text },
  switch: { width: 44, height: 26, borderRadius: 13, borderWidth: 1, borderColor: C.border, backgroundColor: C.unknownBg, padding: 2, justifyContent: 'center' },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: C.white, alignSelf: 'flex-start' },
  stat: { flexGrow: 1, flexBasis: '30%', minWidth: 100, padding: S.md, backgroundColor: C.foam, borderRadius: R.sm, margin: 3 },
  statLabel: { fontSize: 13, color: C.muted },
  statValue: { fontSize: 18, fontWeight: '800', color: C.deep, marginTop: 2 },
  statSub: { fontSize: 11, color: C.muted, marginTop: 2 },
  demo: { backgroundColor: C.demo, paddingVertical: 6, paddingHorizontal: S.md },
  demoText: { color: C.white, fontSize: 12, textAlign: 'center' },
  linkRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: S.md, paddingHorizontal: S.sm, borderBottomWidth: 1, borderBottomColor: C.border, gap: S.sm },
}));
