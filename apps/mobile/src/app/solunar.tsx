import React, { useState } from 'react';
import { baseLang } from '@bhar/core';
import { formatHM, formatLocalDate, getAstroDay, tsToLocalIso } from '@bhar/core';
import { Badge, Card, Chip, ChipRow, Gap, H2, Muted, Row, Screen, Stat, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { C, S } from '@/lib/theme';

// Morocco uses UTC+1 most of the year and UTC+0 during Ramadan; the marine forecast gives the
// exact offset. For astronomy we read the device offset of the selected day.
const offsetFor = (ts: number) => -new Date(ts).getTimezoneOffset() * 60;

export default function Solunar() {
  const { t, lang, place } = useApp();
  const [d, setD] = useState(0);
  const base = Date.now() + d * 86400000;
  const off = offsetFor(base);
  const a = getAstroDay(base, place.lat, place.lon, off);
  const days = Array.from({ length: 7 }, (_, i) => i);
  return (
    <Screen title={`${t('fish.solunar_cal')} — ${place.name[baseLang(lang)]}`}>
      <ChipRow>{days.map((i) => <Chip key={i} label={formatLocalDate(tsToLocalIso(Date.now() + i * 86400000, off).slice(0, 10), lang)} active={i === d} onPress={() => setD(i)} />)}</ChipRow>
      <Card>
        <H2>☀️ / 🌙</H2>
        <Row>
          <Stat label={t('astro.sunrise')} value={formatHM(a.sun.sunrise, off)} />
          <Stat label={t('astro.sunset')} value={formatHM(a.sun.sunset, off)} />
          <Stat label={t('astro.moonrise')} value={formatHM(a.moon.rise, off)} />
          <Stat label={t('astro.moonset')} value={formatHM(a.moon.set, off)} />
          <Stat label={t('moon.' + a.moon.phaseName)} value={`${Math.round(a.moon.fraction * 100)} %`} sub={t('astro.illumination')} />
        </Row>
      </Card>
      <Card>
        <H2>{t('astro.solunar_title')}</H2>
        <Gap h={S.sm} />
        {a.solunar.length ? a.solunar.map((p) => (
          <Row key={p.start} style={{ gap: S.sm, paddingVertical: 4 }}>
            <Badge label={t(p.type === 'major' ? 'astro.major' : 'astro.minor')} fg={p.type === 'major' ? C.white : C.deep} bg={p.type === 'major' ? C.ocean : C.foam} />
            <Txt>{formatHM(p.start, off)} – {formatHM(p.end, off)}</Txt>
          </Row>
        )) : <Muted>—</Muted>}
        <Gap h={S.sm} />
        <Muted style={{ fontSize: 12 }}>{t('astro.solunar_note')}</Muted>
        <Muted style={{ fontSize: 11 }}>{t('astro.precision_note')}</Muted>
      </Card>
    </Screen>
  );
}
