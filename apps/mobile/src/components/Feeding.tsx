import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { feedingForDay, formatHM, formatLocalDate, type MarineForecast } from '@bhar/core';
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
