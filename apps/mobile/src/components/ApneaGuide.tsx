import React, { useMemo, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  apneaConditions, apneaSource, apneaText, baseLang, compass, CONDITION_EXPLAINERS, fmt, SPECIES, weatherLabel,
  type ApneaMode, type Difficulty, type GuidePoint, type HourlyPoint, type RowStatus,
} from '@bhar/core';
import { Badge, Card, Chip, ChipRow, H2, LIGHT, MoreInfo, Muted, riskLight, Row, SafetyLight, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { speciesImage } from '@/lib/speciesImages';
import { C, R, S } from '@/lib/theme';

/** Difficulté sur 5 (repère Lmaria). */
export function DifficultyDots({ level }: { level: Difficulty }) {
  const { t } = useApp();
  return (
    <View accessible accessibilityLabel={`${t('apg.difficulty')} ${level}/5`} style={{ flexDirection: 'row', gap: 3 }}>
      {[1, 2, 3, 4, 5].map((k) => (
        <View key={k} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: k <= level ? (level >= 5 ? C.danger : level >= 4 ? C.warn : C.ocean) : C.border }} />
      ))}
    </View>
  );
}

/** Liste de points ; chaque point dit s'il est documenté (sources) ou un conseil général. */
export function PointList({ points, warn }: { points: GuidePoint[]; warn?: boolean }) {
  const { t, lang } = useApp();
  return (
    <View style={{ gap: S.sm }}>
      {points.map((p, k) => (
        <View key={k} style={[s.point, warn && { backgroundColor: C.warmBg }]}>
          <Txt>{warn ? '⚠️ ' : '• '}{apneaText(p.text, lang)}</Txt>
          <Basis basis={p.basis} sources={p.sources} />
        </View>
      ))}
    </View>
  );
}

export function Basis({ basis, sources }: { basis: GuidePoint['basis']; sources: string[] }) {
  const { t } = useApp();
  const src = sources.map((id) => apneaSource(id)).filter((x) => x !== null);
  return (
    <Row style={{ gap: 6, marginTop: 4, alignItems: 'center' }}>
      <Badge label={basis === 'documented' ? `📚 ${t('apg.documented')}` : `💡 ${t('apg.general')}`} fg={basis === 'documented' ? C.deep : C.muted} bg={basis === 'documented' ? C.foam : C.bg} />
      {src.map((x) => (
        <Pressable key={x.id} onPress={() => Linking.openURL(x.url).catch(() => {})} accessibilityRole="link" accessibilityLabel={x.title}>
          <Text style={{ fontSize: 12, color: C.ocean, textDecorationLine: 'underline' }}>
            {shortSource(x.id)}{x.scope === 'france' ? ` · ${t('apg.france')}` : ''}
          </Text>
        </Pressable>
      ))}
    </Row>
  );
}

/** Nom court d'une source pour le lien : DAN, AIDA, FFESSM, FishBase. */
const shortSource = (id: string) => (id.startsWith('DAN') ? `DAN ${id.slice(3)}` : id.startsWith('FF') ? `FFESSM N${id.slice(2)}` : id.startsWith('FB_') ? 'FishBase' : id);

const STATUS_LIGHT: Record<RowStatus, keyof typeof LIGHT> = { ok: 'green', caution: 'yellow', danger: 'red', unavailable: 'grey', info: 'grey' };

/** Conditions du moment, branchées sur les prévisions Lmaria ; le niveau vient de safety.ts. */
export function ApneaConditionsCard({ hours, index }: { hours: HourlyPoint[]; index: number }) {
  const { t, lang, place } = useApp();
  const [mode, setMode] = useState<ApneaMode>('spearfishing');
  const c = useMemo(() => apneaConditions(hours, index, mode), [hours, index, mode]);
  const na = t('apg.unavailable');
  const value = (p: string, v: number | null, extra: number | null): string => {
    if (v === null) return na;
    switch (p) {
      case 'waves': return fmt(v, 'm', lang);
      case 'period': return `${Math.round(v)} s`;
      case 'wind': return `${Math.round(v)} km/h ${extra !== null ? compass(extra, lang) : ''}`;
      case 'current_surface': return `${fmt(v, 'km/h', lang)}${extra !== null ? ' → ' + compass(extra, lang) : ''}`;
      case 'water_temp': return fmt(v, '°C', lang);
      case 'weather': return `${weatherLabel(v, lang)}${extra !== null ? ` · ${Math.round(extra)}°` : ''}`;
      default: return na;
    }
  };
  const reasons = c.safety.factors.filter((f) => f.impact >= 1 && f.key !== 'combination').map((f) => t(f.messageKey, f.params));
  return (
    <View>
      <ChipRow>
        {(['spearfishing', 'freediving'] as const).map((m) => <Chip key={m} label={t('apg.mode.' + m)} active={m === mode} onPress={() => setMode(m)} />)}
      </ChipRow>
      <SafetyLight light={riskLight(c.level)} title={`${t('apg.mode.' + mode)} — ${place.name[baseLang(lang)]}`} message={t('simple.risk.' + c.level)}>
        {reasons.slice(0, 3).map((r, k) => <Txt key={k} style={{ marginTop: 4 }}>• {r}</Txt>)}
        {c.deterioratesInHours !== null ? <Txt style={{ marginTop: S.sm, fontWeight: '800', color: C.riskHigh }}>⏱ {t('apg.deteriorates', { hours: c.deterioratesInHours })}</Txt> : null}
        {c.missingEssential ? <Txt style={{ marginTop: S.sm, fontWeight: '700' }}>{t('apg.missing')}</Txt> : null}
        <Txt style={{ marginTop: S.sm, fontWeight: '800' }}>👥 {t('apg.never_alone')}</Txt>
      </SafetyLight>
      <Card style={{ marginTop: S.sm }}>
        {c.rows.map((r) => (
          <Row key={r.param} style={s.condRow}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: LIGHT[STATUS_LIGHT[r.status]].fg }} />
            <Txt style={{ flex: 1 }}>{t('apg.row.' + r.param)}</Txt>
            <Txt style={{ fontWeight: '800' }}>{value(r.param, r.value, r.extra)}</Txt>
          </Row>
        ))}
        <Muted style={{ fontSize: 12, marginTop: S.sm }}>{t('apg.level_note')}</Muted>
      </Card>
      <Card style={{ marginTop: S.sm }}>
        <MoreInfo label={t('apg.how_conditions')}>
          {CONDITION_EXPLAINERS.map((x) => (
            <View key={x.param} style={{ marginBottom: S.sm }}>
              <Txt>{x.icon} {apneaText(x.text, lang)}</Txt>
              <Basis basis={x.basis} sources={x.sources} />
            </View>
          ))}
        </MoreInfo>
      </Card>
    </View>
  );
}

/** Carte espèce (photo, noms) qui ouvre la fiche espèce existante. */
export function SpeciesMini({ id, sub }: { id: string; sub?: string }) {
  const { lang, rtl } = useApp();
  const sp = SPECIES.find((x) => x.id === id);
  if (!sp) return null;
  const photo = speciesImage(sp.id, sp.photoUrl);
  const ar = baseLang(lang) === 'ar';
  return (
    <Pressable onPress={() => router.push(`/species/${sp.id}`)} accessibilityRole="button" accessibilityLabel={ar ? sp.arName : sp.frName} style={({ pressed }) => [s.sp, pressed && { opacity: 0.85 }]}>
      {photo ? <Image source={photo} style={s.spPhoto} resizeMode="cover" /> : <View style={[s.spPhoto, { alignItems: 'center', justifyContent: 'center' }]}><Text style={{ fontSize: 30 }}>🐟</Text></View>}
      <View style={{ flex: 1, padding: S.sm }}>
        <Text style={s.spName} numberOfLines={1}>{ar ? sp.arName : sp.frName}</Text>
        <Text style={s.spSci} numberOfLines={1}>{sp.scientificName}</Text>
        {sub ? <Txt style={{ fontSize: 14, marginTop: 2 }}>{sub}</Txt> : null}
      </View>
      <Text style={{ color: C.muted, fontSize: 20, paddingEnd: S.sm }}>{rtl ? '‹' : '›'}</Text>
    </Pressable>
  );
}

export function GuideHeaderCard({ icon, title, children }: { icon: string; title: string; children?: React.ReactNode }) {
  return (
    <View style={s.hero}>
      <Text style={{ fontSize: 44 }}>{icon}</Text>
      <View style={{ flex: 1 }}>
        <H2 style={{ color: '#FFFFFF' }}>{title}</H2>
        {children}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  point: { padding: S.sm, borderRadius: R.md, backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
  condRow: { gap: S.sm, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.border, flexWrap: 'nowrap', alignItems: 'center' },
  sp: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border, overflow: 'hidden', marginBottom: S.sm },
  spPhoto: { width: 86, height: 72, backgroundColor: C.foam },
  spName: { fontSize: 16, fontWeight: '900', color: C.deep },
  spSci: { fontSize: 13, color: C.muted, fontStyle: 'italic' },
  hero: { flexDirection: 'row', gap: S.md, alignItems: 'center', padding: S.md, borderRadius: R.md, backgroundColor: '#0B4F6C', marginBottom: S.md },
});
