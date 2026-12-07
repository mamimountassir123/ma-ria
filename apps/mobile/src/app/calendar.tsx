import React, { useEffect, useState } from 'react';
import { baseLang } from '@bhar/core';
import { View } from 'react-native';
import { CALENDAR_SEED, MONTHS_LONG, REGIONS, type CalendarEntry, type Species } from '@bhar/core';
import { Chip, ChipRow, Empty, Muted, Row, Screen, SourcesLink, Txt } from '@/components/ui';
import { FishBgCard, hasFishPhoto, ON_PHOTO } from '@/components/FishBgCard';
import { useApp } from '@/lib/app-context';
import { C, S, themed } from '@/lib/theme';

const KIND_COLOR: Record<CalendarEntry['kind'], string> = themed(() => ({ presence: C.turquoise, migration: C.ocean, spawning: '#7A3E9D', feeding: C.ok, restriction: C.danger }));
const KIND_KEY: Record<CalendarEntry['kind'], string> = { presence: 'cal.presence', migration: 'cal.migration', spawning: 'cal.spawning', feeding: 'cal.feeding', restriction: 'cal.restriction' };

export default function Calendar() {
  const { t, lang, backend, place } = useApp();
  const [region, setRegion] = useState<string>(place.region);
  const [entries, setEntries] = useState<CalendarEntry[]>([]);
  const [species, setSpecies] = useState<Species[]>([]);
  // Lignes de la base + lignes sourcées livrées avec l'app (sans doublon).
  useEffect(() => {
    backend.listCalendar().catch(() => [] as CalendarEntry[]).then((rows) => {
      const k = (e: CalendarEntry) => `${e.speciesId}|${e.region}|${e.kind}`;
      const have = new Set(rows.map(k));
      setEntries([...rows, ...CALENDAR_SEED.filter((e) => !have.has(k(e)))]);
    });
    backend.listSpecies().then(setSpecies);
  }, [backend]);
  const shown = entries.filter((e) => e.region === region && e.verification === 'verified');
  const bySpecies = Array.from(new Set(shown.map((e) => e.speciesId)));
  return (
    <Screen>
      <ChipRow>{REGIONS.map((r) => <Chip key={r.id} label={baseLang(lang) === 'ar' ? r.ar : r.fr} active={r.id === region} onPress={() => setRegion(r.id)} />)}</ChipRow>
      <Row style={{ gap: S.md, marginVertical: S.sm }}>
        {(Object.keys(KIND_KEY) as CalendarEntry['kind'][]).map((k) => (
          <Row key={k} style={{ gap: 4 }}><View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: KIND_COLOR[k] }} /><Muted>{t(KIND_KEY[k])}</Muted></Row>
        ))}
      </Row>
      {bySpecies.length === 0 ? <Empty text={t('cal.empty')} /> : bySpecies.map((sid) => {
        const sp = species.find((s) => s.id === sid);
        const ph = hasFishPhoto(sid);
        return (
          <FishBgCard key={sid} speciesId={sid}>
            <Txt style={{ fontWeight: '800', fontSize: 17, ...(ph ? { color: ON_PHOTO.text } : null) }}>{sp ? (baseLang(lang) === 'ar' ? sp.arName : sp.frName) : sid}</Txt>
            {shown.filter((e) => e.speciesId === sid).map((e, k) => (
              <View key={k} style={{ marginTop: S.sm }}>
                <Muted style={ph ? { color: ON_PHOTO.muted } : undefined}>{t(KIND_KEY[e.kind])}</Muted>
                <Row style={{ gap: 2 }}>
                  {MONTHS_LONG[lang].map((m, i) => (
                    <View key={m} style={{ flex: 1, minWidth: 18, height: 18, borderRadius: 3, backgroundColor: e.months.includes(i + 1) ? KIND_COLOR[e.kind] : ph ? ON_PHOTO.cellOff : C.unknownBg, alignItems: 'center' }}>
                      <Muted style={{ fontSize: 9, color: e.months.includes(i + 1) || ph ? '#fff' : C.muted, fontWeight: '700' }}>{m.slice(0, 1).toUpperCase()}</Muted>
                    </View>
                  ))}
                </Row>
                {e.noteI18n || e.note ? <Muted style={{ fontSize: 12, marginTop: 4, ...(ph ? { color: ON_PHOTO.muted } : null) }}>{e.noteI18n ? e.noteI18n[baseLang(lang) === 'ar' ? 'ar' : 'fr'] : e.note}</Muted> : null}
              </View>
            ))}
          </FishBgCard>
        );
      })}
      <SourcesLink items={shown.flatMap((e) => e.sources.map((s) => ({ title: s.title, url: s.url, detail: s.accessed })))} />
    </Screen>
  );
}
