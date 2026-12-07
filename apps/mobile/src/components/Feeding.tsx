import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { feedingForDay, feedingNow, formatHM, formatLocalDate, type MarineForecast } from '@bhar/core';
import { Card, Chip, ChipRow, H2, MoreInfo, Muted, Row, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { C, S } from '@/lib/theme';

/** "When do fish eat?" — solunar feeding windows for each forecast day (traditional, indicative). */
export function FeedingCard({ f, compact }: { f: MarineForecast; compact?: boolean }) {
  const { t, lang, place } = useApp();
  const dates = useMemo(() => Array.from(new Set(f.hours.map((h) => h.time.slice(0, 10)))).slice(0, 7), [f]);
  const [sel, setSel] = useState(0);
  const date = dates[Math.min(sel, dates.length - 1)];
  const day = useMemo(() => feedingForDay(date, place.lat, place.lon, f.utcOffsetSeconds), [date, place, f.utcOffsetSeconds]);
  const off = f.utcOffsetSeconds;
  return (
    <Card style={{ marginTop: S.md, borderColor: C.feedBorder }}>
      <H2>🐟 {t('feed.title')}</H2>
      {!compact ? (
        <ChipRow>{dates.map((d, k) => <Chip key={d} label={formatLocalDate(d, lang)} active={k === sel} onPress={() => setSel(k)} />)}</ChipRow>
      ) : <Muted>{formatLocalDate(date, lang)}</Muted>}
      <View style={{ marginTop: S.sm, gap: S.sm }}>
        {day.periods.length ? day.periods.map((p) => (
          <Row key={p.start} style={{ gap: S.md, flexWrap: 'nowrap', padding: S.sm, borderRadius: 10, backgroundColor: p.type === 'major' ? C.feedMajor : C.feedMinor }}>
            <Text style={{ fontSize: 22, width: 76, textAlign: 'center' }} numberOfLines={1}>{p.type === 'major' ? '🐟🐟' : '🐟'}</Text>
            <View style={{ flex: 1 }}>
              <Txt style={{ fontSize: 20, fontWeight: '900', color: C.deep }}>{formatHM(p.start, off)} – {formatHM(p.end, off)}</Txt>
              <Muted>{t(p.type === 'major' ? 'feed.major' : 'feed.minor')}</Muted>
            </View>
          </Row>
        )) : <Txt>{t('feed.none')}</Txt>}
      </View>
      <Row style={{ gap: S.lg, marginTop: S.sm }}>
        <Txt>🌅 {formatHM(day.sunrise, off)}</Txt>
        <Txt>🌇 {formatHM(day.sunset, off)}</Txt>
      </Row>
      <MoreInfo text={t('feed.help')}>
        <Muted>{t('astro.solunar_note')}</Muted>
      </MoreInfo>
    </Card>
  );
}

const ORANGE = '#F07A1A';
const AMBER = '#F2B233';
const durationLabel = (ms: number, lang: string) => {
  const m = Math.max(1, Math.round(ms / 60000));
  const h = Math.floor(m / 60), mm = m % 60;
  const u = lang === 'fr' || lang === 'en' ? ['h', 'min'] : ['س', 'د'];
  return h ? `${h} ${u[0]}${mm ? ` ${String(mm).padStart(2, '0')}` : ''}` : `${mm} ${u[1]}`;
};

/**
 * « Meilleur moment pour pêcher » : version simple des heures de nourrissage (méthode solunaire,
 * traditionnelle et indicative). Une grande info (maintenant / prochaine période), puis les heures
 * qui restent en grosses tuiles, et 3 jours au choix. Aucune note ni pourcentage inventés.
 */
export function BestTimeCard({ f }: { f: MarineForecast }) {
  const { t, lang, place } = useApp();
  const dates = useMemo(() => Array.from(new Set(f.hours.map((h) => h.time.slice(0, 10)))).slice(0, 3), [f]);
  const [sel, setSel] = useState(0);
  const off = f.utcOffsetSeconds;
  const days = useMemo(() => dates.map((d) => feedingForDay(d, place.lat, place.lon, off)), [dates, place, off]);
  const day = days[Math.min(sel, days.length - 1)];
  const now = Date.now();
  if (!day) return null;
  const isToday = sel === 0;
  const { current, next, upcoming } = feedingNow(day.periods, isToday ? now : day.dayStart);
  const tiles = (isToday ? upcoming : day.periods).slice(0, 4);
  const firstMajor = (d: typeof day) => d.periods.find((p) => p.type === 'major') ?? d.periods[0];
  const shortDay = (d: string, k: number) => (k === 0 ? t('feed.today') : formatLocalDate(d, lang).split(' ')[0]);
  const heroP = isToday ? current ?? next : firstMajor(day);
  return (
    <Card style={{ marginTop: S.md }}>
      <Txt style={{ fontSize: 18, fontWeight: '900', color: C.deep }}>⏰ {t('feed.best_title')}</Txt>
      <Row style={{ gap: S.sm, marginTop: S.sm, flexWrap: 'nowrap' }}>
        {days.map((d, k) => {
          const on = k === sel;
          const left = k === 0 ? d.periods.filter((p) => p.end > now) : d.periods;
          const fm = left.find((p) => p.type === 'major') ?? left[0];
          return (
            <Pressable key={d.date} onPress={() => setSel(k)} accessibilityRole="button" accessibilityState={{ selected: on }}
              style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 14, backgroundColor: on ? C.deep : C.foam }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: on ? C.card : C.muted }}>{shortDay(d.date, k)}</Text>
              <Text style={{ fontSize: 17, fontWeight: '900', color: on ? C.card : C.deep }}>{fm ? formatHM(fm.start, off) : '—'}</Text>
              <View style={{ width: 22, height: 3, borderRadius: 2, marginTop: 3, backgroundColor: fm?.type === 'major' ? ORANGE : AMBER }} />
            </Pressable>
          );
        })}
      </Row>
      {/* La grande info */}
      <Row style={{ marginTop: S.md, gap: S.md, flexWrap: 'nowrap', alignItems: 'center' }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, borderWidth: 7, borderColor: heroP ? (heroP.type === 'major' ? ORANGE : AMBER) : C.border, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 26 }}>{heroP ? (heroP.type === 'major' ? '🐟🐟' : '🐟') : '🌙'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          {isToday && current ? (
            <>
              <Muted>{t(current.type === 'major' ? 'feed.strong' : 'feed.medium')}</Muted>
              <Txt style={{ fontSize: 22, fontWeight: '900', color: C.deep }}>{t('feed.now')}</Txt>
              <Muted>{t('feed.until', { t: formatHM(current.end, off) })}</Muted>
            </>
          ) : heroP ? (
            <>
              <Muted>{isToday ? t('feed.next') : t('feed.best_of_day')}</Muted>
              <Txt style={{ fontSize: 30, fontWeight: '900', color: C.deep }}>{formatHM(heroP.start, off)} – {formatHM(heroP.end, off)}</Txt>
              <Muted>{isToday ? t('feed.in', { d: durationLabel(heroP.start - now, lang) }) : t(heroP.type === 'major' ? 'feed.strong' : 'feed.medium')}</Muted>
            </>
          ) : <Txt style={{ fontSize: 18, fontWeight: '800', color: C.deep }}>{isToday ? t('feed.done') : t('feed.none')}</Txt>}
        </View>
      </Row>
      {tiles.length ? (
        <>
          <Muted style={{ marginTop: S.md, fontWeight: '700' }}>{isToday ? t('feed.left_today') : t('feed.title')}</Muted>
          <Row style={{ gap: S.sm, marginTop: 4, flexWrap: 'nowrap' }}>
            {tiles.map((p) => (
              <View key={p.start} style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14, backgroundColor: p.type === 'major' ? 'rgba(240,122,26,0.16)' : 'rgba(242,178,51,0.16)' }}>
                <Text style={{ fontSize: 19, fontWeight: '900', color: C.deep }}>{formatHM(p.start, off)}</Text>
                <Row style={{ gap: 4, alignItems: 'center' }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.type === 'major' ? ORANGE : AMBER }} />
                  <Text style={{ fontSize: 12, color: C.muted, fontWeight: '700' }}>{t(p.type === 'major' ? 'feed.strong' : 'feed.medium')}</Text>
                </Row>
              </View>
            ))}
          </Row>
        </>
      ) : null}
      <Row style={{ gap: S.lg, marginTop: S.sm }}>
        <Muted>🌅 {formatHM(day.sunrise, off)}</Muted>
        <Muted>🌇 {formatHM(day.sunset, off)}</Muted>
      </Row>
      <MoreInfo text={t('feed.help')}>
        <Muted>{t('astro.solunar_note')}</Muted>
      </MoreInfo>
    </Card>
  );
}
