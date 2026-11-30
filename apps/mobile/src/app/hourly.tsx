import React, { useState } from 'react';
import { baseLang, currentHourIndex } from '@bhar/core';
import { Card, Chip, ChipRow, ErrorBox, Gap, Loading, MoreInfo, Muted, Screen, SourceNote, Txt } from '@/components/ui';
import { ForecastTable, ScaleLegend } from '@/components/ForecastTable';
import { FeedingCard } from '@/components/Feeding';
import { useApp } from '@/lib/app-context';
import { useForecast } from '@/lib/marine';
import { C, S } from '@/lib/theme';

export default function Hourly() {
  const { t, lang, place, technique } = useApp();
  const { data, error, loading, reload } = useForecast(place.lat, place.lon, 16);
  const [step, setStep] = useState(3);
  if (loading && !data) return <Screen><Loading /></Screen>;
  if (!data) return <Screen><ErrorBox message={error ?? ''} onRetry={reload} /></Screen>;
  return (
    <Screen title={`📊 ${place.name[baseLang(lang)]}`} refreshing={loading} onRefresh={reload}>
      <Txt style={{ fontWeight: '700' }}>{t('tech.' + technique)}</Txt>
      <ChipRow>
        <Chip label={t('table.step3')} active={step === 3} onPress={() => setStep(3)} />
        <Chip label={t('table.step1')} active={step === 1} onPress={() => setStep(1)} />
      </ChipRow>
      <Gap h={S.sm} />
      <ForecastTable f={data} lat={place.lat} lon={place.lon} technique={technique} stepH={step} fromIndex={currentHourIndex(data.hours)} maxCols={step === 1 ? 72 : undefined} />
      <Muted style={{ marginTop: S.xs }}>{t('table.swipe')}</Muted>
      <Muted style={{ marginTop: S.xs, color: C.riskModerate }}>{t('table.days15_note')}</Muted>
      <Card style={{ marginTop: S.md }}>
        <MoreInfo text={t('table.help')}>
          <ScaleLegend />
          <Muted>{t('table.colors_note')}</Muted>
        </MoreInfo>
      </Card>
      <FeedingCard f={data} />
      <SourceNote provenance={data.provenance} />
    </Screen>
  );
}
