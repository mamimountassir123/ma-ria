import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { clarityDays, DEFAULT_CLARITY_CONFIG, formatLocalDate, type ClarityLevel, type ClaritySpot, type HourlyPoint } from '@bhar/core';
import { useTimeAgo } from '@/components/PostCard';
import { useApp } from '@/lib/app-context';
import { getBackend, type Observation } from '@/lib/backend';
import { C, S } from '@/lib/theme';
import { Badge, Button, Card, Chip, ChipRow, H2, LIGHT, MoreInfo, Muted, Row, Txt } from './ui';

const LEVEL_LIGHT: Record<ClarityLevel, keyof typeof LIGHT> = { good: 'green', moderate: 'yellow', turbid: 'orange', unavailable: 'grey' };
const DEPTHS = [5, 10, 15];

/**
 * Bloc « Clarté de l'eau (estimation) » : indice CALCULÉ (Bonne / Moyenne / Trouble), jamais des mètres.
 * Les observations des plongeurs restent affichées à côté, séparément (seule vraie mesure terrain).
 * Il n'influence jamais le feu de sécurité (safety.ts prime).
 * `hours` doit contenir l'historique (useForecast(..., 7, 3)) pour une confiance complète.
 */
export function ClarityCard({ hours, spot, region }: { hours: HourlyPoint[]; spot?: ClaritySpot; region?: string | null }) {
  const { t, lang, session } = useApp();
  const ago = useTimeAgo();
  const [userDepth, setUserDepth] = useState(10);
  const [sel, setSel] = useState(0);
  const [obs, setObs] = useState<Observation[]>([]);
  useEffect(() => {
    getBackend().listObservations(region ?? null).then((l) => setObs(l.filter((o) => o.visibility_m !== null).slice(0, 5))).catch(() => {});
  }, [region]);
  const days = useMemo(() => clarityDays(hours, spot ?? {}, DEFAULT_CLARITY_CONFIG, Date.now(), { userDepthM: userDepth }), [hours, spot, userDepth]);
  const day = days[Math.min(sel, Math.max(0, days.length - 1))];
  const depthKnown = spot?.depthM != null;
  const dayLabel = (date: string, k: number) => (k === 0 ? t('common.today') : k === 1 ? t('common.tomorrow') : formatLocalDate(date, lang));

  return (
    <View>
      <Card>
        <H2>💧 {t('clarity.title')}</H2>
        {!day || day.level === 'unavailable' ? (
          <Txt style={{ marginTop: S.sm }}>{t('clarity.unavailable')}</Txt>
        ) : (
          <>
            {days.length > 1 ? (
              <ChipRow>
                {days.map((d, k) => <Chip key={d.date} label={`${LIGHT[LEVEL_LIGHT[d.level]].emoji} ${dayLabel(d.date, k)}`} active={k === sel} onPress={() => setSel(k)} />)}
              </ChipRow>
            ) : null}
            <Row style={{ gap: S.sm, marginTop: S.sm, alignItems: 'center' }}>
              <Badge big label={`${LIGHT[LEVEL_LIGHT[day.level]].emoji} ${t('clarity.level.' + day.level)}`} fg={LIGHT[LEVEL_LIGHT[day.level]].fg} bg={LIGHT[LEVEL_LIGHT[day.level]].bg} />
              <Muted>{t('clarity.confidence.' + day.confidence)}</Muted>
            </Row>
            {day.reasons.slice(0, 3).map((r) => <Txt key={r.key} style={{ marginTop: 4 }}>• {t(r.messageKey, r.params)}</Txt>)}
            {day.notes.map((n) => <Muted key={n.key} style={{ fontSize: 13, marginTop: 2 }}>ℹ️ {t(n.messageKey, n.params)}</Muted>)}
          </>
        )}
        {!depthKnown ? (
          <View style={{ marginTop: S.sm }}>
            <Muted>{t('clarity.depth_choice')}</Muted>
            <ChipRow>{DEPTHS.map((m) => <Chip key={m} label={`${m} m`} active={userDepth === m} onPress={() => setUserDepth(m)} />)}</ChipRow>
          </View>
        ) : null}
        <Muted style={{ fontSize: 13, marginTop: S.sm }}>{t('clarity.disclaimer')}</Muted>
        <MoreInfo text={t('clarity.help')} />
      </Card>

      <Card style={{ backgroundColor: C.warnBg }}>
        <Txt style={{ fontWeight: '800' }}>👁 {t('clarity.observations')}</Txt>
        {obs.length ? obs.map((o) => (
          <Txt key={o.id} style={{ marginBottom: 4 }}>
            <Text style={{ fontWeight: '900' }}>{o.visibility_m} m</Text> · @{o.username} · {ago(o.observed_at)}
          </Txt>
        )) : <Txt>{t('dive.visibility_unknown')}</Txt>}
        <Muted style={{ fontSize: 12 }}>{t('community.observation_note')}</Muted>
        <View style={{ height: S.sm }} />
        <Button small icon="👁" label={t('clarity.report')} onPress={() => router.push(session ? '/observation/new' : '/auth')} />
      </Card>
    </View>
  );
}
