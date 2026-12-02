import React, { useEffect, useMemo, useState } from 'react';
import { baseLang } from '@bhar/core';
import { router } from 'expo-router';
import { assessActivity, currentHourIndex, findWindows, formatLocalDateTime, guideById, PUBLIC_PLACES, TECHNIQUES, type CalendarEntry, type Species } from '@bhar/core';
import { Badge, Card, Chip, ChipRow, ErrorBox, Gap, H2, Loading, MoreInfo, Muted, Row, Screen, Section, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useForecast } from '@/lib/marine';
import { activityColor, C, R, riskColor, S } from '@/lib/theme';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function Fishing() {
  const { t, lang, place, technique, setTechnique, backend } = useApp();
  const { data, error, loading, reload } = useForecast(place.lat, place.lon);
  const [species, setSpecies] = useState<Species[]>([]);
  const [calendar, setCalendar] = useState<CalendarEntry[]>([]);
  const [target, setTarget] = useState<string | null>(null);
  useEffect(() => { backend.listSpecies().then(setSpecies).catch(() => {}); backend.listCalendar().then(setCalendar).catch(() => {}); }, [backend]);

  const res = useMemo(() => {
    if (!data) return null;
    const i = currentHourIndex(data.hours);
    const sp = species.find((s) => s.id === target);
    const month = new Date().getMonth() + 1;
    const cal = calendar.filter((c) => c.speciesId === target && c.region === place.region && c.kind === 'presence' && c.verification === 'verified');
    const ctx = {
      lat: place.lat, lon: place.lon, utcOffsetSeconds: data.utcOffsetSeconds,
      species: sp ? {
        id: sp.id,
        tempRange: sp.tempRangeC.verification === 'verified' ? sp.tempRangeC.value : null,
        seasonalPresence: cal.length ? cal.some((c) => c.months.includes(month)) : null,
      } : null,
    };
    return { a: assessActivity(data.hours, i, technique, ctx), w: findWindows(data.hours, technique, ctx, Date.now(), 2, 3) };
  }, [data, species, target, calendar, technique, place]);

  return (
    <Screen title={t('tab.fishing')} refreshing={loading} onRefresh={reload}>
      <Muted>{t('fish.technique')}</Muted>
      <ChipRow>{TECHNIQUES.map((x) => <Chip key={x} label={t('tech.' + x)} active={x === technique} onPress={() => setTechnique(x)} />)}</ChipRow>
      <Muted>{t('fish.target_species')}</Muted>
      <ChipRow>
        <Chip label={t('common.all')} active={!target} onPress={() => setTarget(null)} />
        {species.filter((s) => s.techniques.includes(technique)).map((s) => <Chip key={s.id} label={baseLang(lang) === 'ar' ? s.arName : s.frName} active={s.id === target} onPress={() => setTarget(s.id)} />)}
      </ChipRow>
      <Gap h={S.sm} />
      {loading && !data ? <Loading /> : null}
      {error && !data ? <ErrorBox message={error} onRetry={reload} /> : null}
      {res ? (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <H2>{place.name[baseLang(lang)]} · {t('tech.' + technique)}</H2>
          </Row>
          <Gap h={S.sm} />
          <Row style={{ gap: S.sm }}>
            <Badge big label={t('activity.' + res.a.level) + (res.a.score !== null ? ` · ${res.a.score}/100` : '')} {...activityColor(res.a.level)} />
            <Badge big label={`${t('home.risk_fishing')} : ${t('risk.' + res.a.safety.level)}`} {...riskColor(res.a.safety.level)} />
          </Row>
          <Gap h={S.sm} />
          <Txt style={{ fontWeight: '800', fontSize: 17, color: riskColor(res.a.safety.level).fg }}>{t('reco.' + res.a.recommendation)}</Txt>
          {/* next good time, one line */}
          <Row style={{ gap: S.sm, marginTop: S.sm, flexWrap: 'nowrap' }}>
            <Txt style={{ fontSize: 20 }}>⭐</Txt>
            <Txt style={{ flex: 1, fontWeight: '700', color: res.w.length ? C.ok : C.muted }}>
              {res.w.length ? `${formatLocalDateTime(res.w[0].startTime, lang)} → ${res.w[0].endTime.slice(11, 16)}` : t('fish.no_window_short')}
            </Txt>
          </Row>
          {/* details on demand */}
          <MoreInfo label={t('home.why')}>
            {res.a.factors.map((f, k) => (
              <Txt key={k} style={{ color: f.impact > 0 ? C.ok : f.impact < 0 ? C.danger : C.text }}>{f.impact > 0 ? '＋' : f.impact < 0 ? '－' : '•'} {t(f.messageKey, f.params)}</Txt>
            ))}
            {res.a.safety.factors.filter((f) => f.impact >= 1 || f.key.endsWith('missing')).map((f, k) => <Txt key={'s' + k} style={{ color: C.danger }}>⚠ {t(f.messageKey, f.params)}</Txt>)}
            {res.w.slice(1).map((w) => <Txt key={w.start}>⭐ {formatLocalDateTime(w.startTime, lang)} → {w.endTime.slice(11, 16)} ({w.avgScore}/100)</Txt>)}
            <Muted>{t('reco.safety_wins')}</Muted>
            <Muted style={{ fontSize: 12 }}>{t('activity.disclaimer')} {t('risk.computed_note')}</Muted>
          </MoreInfo>
        </Card>
      ) : null}
      <Section title={'📍 ' + t('fishtile.where')}>
        <View style={st.grid}>
          <FeatureTile icon="📍" title={t('fish.mesayed')} desc={t('fishtile.mesayed', { n: PUBLIC_PLACES.length })} onPress={() => router.push('/mesayed')} highlight />
          <FeatureTile icon="🗺️" title={t('tile.map')} desc={t('fishtile.map')} onPress={() => router.push('/map')} />
        </View>
      </Section>
      <Section title={'🌊 ' + t('fishtile.at_sea')}>
        <View style={st.grid}>
          <FeatureTile icon="🚤" title={t('fish.guide_boat')} desc={t('fishtile.boat', { n: guideById('boat')?.rigs.length ?? 0 })} onPress={() => router.push('/guide/boat')} highlight />
          <FeatureTile icon="🤿" title={t('fish.diving')} desc={t('fishtile.diving')} onPress={() => router.push('/diving')} />
        </View>
      </Section>
      <Section title={'📚 ' + t('fishtile.learn')}>
        <View style={st.grid}>
          <FeatureTile icon="🐟" title={t('fish.species_db')} desc={t('fishtile.species', { n: species.length || '—' })} onPress={() => router.push('/species')} />
          <FeatureTile icon="🪝" title={t('fish.guide_spinning')} desc={t('fishtile.guide', { n: guideById('spinning')?.rigs.length ?? 0 })} onPress={() => router.push('/guide/spinning')} />
          <FeatureTile icon="🏖️" title={t('fish.guide_surfcasting')} desc={t('fishtile.guide', { n: guideById('surfcasting')?.rigs.length ?? 0 })} onPress={() => router.push('/guide/surfcasting')} />
          <FeatureTile icon="⚖️" title={t('fish.regulation')} desc={t('fishtile.regulation')} onPress={() => router.push('/regulation')} />
          <FeatureTile icon="📅" title={t('fish.calendar')} desc={t('fishtile.calendar')} onPress={() => router.push('/calendar')} />
          {/* Fonction pas encore développée : annoncée comme telle, non cliquable. */}
          <SoonTile icon="🧠" title={t('fishtile.smart_guide_title')} desc={t('fishtile.smart_guide')} badge={t('common.soon')} />
        </View>
      </Section>
      <Section title={'🧰 ' + t('fishtile.tools')}>
        <View style={st.grid}>
          <FeatureTile icon="🌙" title={t('fish.solunar_cal')} desc={t('fishtile.solunar')} onPress={() => router.push('/solunar')} />
          <FeatureTile icon="📓" title={t('fish.logbook')} desc={t('fishtile.logbook')} onPress={() => router.push('/logbook')} />
          <FeatureTile icon="🔔" title={t('alerts.title')} desc={t('fishtile.alerts')} onPress={() => router.push('/alerts')} />
          <FeatureTile icon="💬" title={t('assistant.title')} desc={t('fishtile.assistant')} onPress={() => router.push('/assistant')} />
        </View>
      </Section>
    </Screen>
  );
}

/** Tile with icon, title and a short sentence saying what you get there. */
function FeatureTile({ icon, title, desc, onPress, highlight }: { icon: string; title: string; desc: string; onPress: () => void; highlight?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title + '. ' + desc}
      style={({ pressed }) => [st.tile, highlight && st.tileHi, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}>
      <Text style={{ fontSize: 34 }}>{icon}</Text>
      <Text style={[st.tileTitle, highlight && { color: C.white }]} numberOfLines={2}>{title}</Text>
      <Text style={[st.tileDesc, highlight && { color: '#E3F2FD' }]} numberOfLines={3}>{desc}</Text>
    </Pressable>
  );
}

/** Announced feature that does not exist yet: dashed, greyed, "soon" badge, not pressable. */
function SoonTile({ icon, title, desc, badge }: { icon: string; title: string; desc: string; badge: string }) {
  return (
    <View accessible accessibilityRole="text" accessibilityState={{ disabled: true }} accessibilityLabel={`${title}. ${badge}. ${desc}`} style={[st.tile, st.tileSoon]}>
      <View style={st.soonBadge}><Text style={st.soonText} numberOfLines={1}>{badge}</Text></View>
      <Text style={{ fontSize: 34, opacity: 0.6 }}>{icon}</Text>
      <Text style={[st.tileTitle, { color: C.muted }]} numberOfLines={2}>{title}</Text>
      <Text style={st.tileDesc} numberOfLines={3}>{desc}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  tileSoon: { borderStyle: 'dashed', borderColor: C.warn, backgroundColor: C.warnBg },
  soonBadge: { alignSelf: 'flex-start', backgroundColor: C.warn, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, marginBottom: 4 },
  soonText: { color: C.white, fontSize: 11, fontWeight: '900' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  tile: { flexBasis: '46%', flexGrow: 1, minHeight: 132, margin: 5, padding: S.md, borderRadius: R.md, backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
  tileHi: { backgroundColor: C.ocean, borderColor: C.ocean },
  tileTitle: { fontSize: 16, fontWeight: '900', color: C.deep, marginTop: 4 },
  tileDesc: { fontSize: 13, color: C.muted, marginTop: 2, lineHeight: 18 },
});
