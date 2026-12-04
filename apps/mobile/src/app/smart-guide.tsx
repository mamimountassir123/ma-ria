import React, { useEffect, useMemo, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import {
  baseLang, compareSlots, compass, DEPTH_SENSITIVE, formatLocalDate, GUIDE_SOURCES, guideSlots, profileFor, recommend,
  rigById, RIG_SOURCES, sortByEditorialOrder, TECHNIQUE_LOCATIONS, GUIDE_TECHNIQUES,
  type Classified, type EquipmentItem, type EquipmentSlot, type FishingLocation, type GuideTechnique, type Recommendation,
  type Seabed, type Species,
} from '@bhar/core';
import { Badge, Button, Card, Chip, ChipRow, ErrorBox, Gap, H2, LIGHT, Loading, Muted, riskLight, Row, Screen, Txt } from '@/components/ui';
import { RigDiagram } from '@/components/RigDiagram';
import { useApp } from '@/lib/app-context';
import { useForecast } from '@/lib/marine';
import { speciesImage } from '@/lib/speciesImages';
import { C, R, S } from '@/lib/theme';

const TECH_ICON: Record<GuideTechnique, string> = {
  surfcasting: '🏖️', spinning: '🪝', shore_jigging: '⚡', lrf: '🪨', eging: '🦑', float: '🎈', pelote: '🐟',
  bottom_rocks: '⚓', boat_bottom: '🚤', boat_jigging: '⬇️', slow_jigging: '🍃', trolling: '〰️', popping: '💥',
};
const LOC_ICON: Record<FishingLocation, string> = {
  sandy_beach: '🏖️', rocky_shore: '🪨', exposed_rocks: '⛰️', breakwater: '🧱', harbor: '⚓', estuary: '🏞️', boat: '🚤',
};
const SEABEDS: Seabed[] = ['sand', 'rock', 'mixed', 'mud', 'seagrass'];
const DEPTHS = [5, 10, 20, 30, 50];
const FACINGS = [0, 45, 90, 135, 180, 225, 270, 315];
const SLOTS: EquipmentSlot[] = ['bait', 'lure', 'hook', 'main_line', 'leader', 'sinker', 'rod_reel', 'presentation'];
const TOTAL = 4;

export default function SmartGuide() {
  const { t, lang, backend, place } = useApp();
  const L = baseLang(lang);
  const params = useLocalSearchParams<{ species?: string }>();
  const [species, setSpecies] = useState<Species[]>([]);
  useEffect(() => { backend.listSpecies().then(setSpecies); }, [backend]);
  // 3 jours passés : l'estimation de clarté a besoin des 72 dernières heures de vagues
  const { data, error, loading, reload } = useForecast(place.lat, place.lon, 7, 3);
  const [now] = useState(() => Date.now());

  const [step, setStep] = useState(params.species ? 2 : 1);
  const [speciesId, setSpeciesId] = useState<string | null>(params.species ?? null);
  const [technique, setTechnique] = useState<GuideTechnique | null>(null);
  const [location, setLocation] = useState<FishingLocation | null>(null);
  const [facing, setFacing] = useState<number | null>(null);
  const [seabed, setSeabed] = useState<Seabed | null>(null);
  const [depth, setDepth] = useState<number | null>(null);
  const [hourIndex, setHourIndex] = useState<number | null>(null);

  const sp = species.find((s) => s.id === speciesId) ?? null;
  const profile = speciesId ? profileFor(speciesId) : null;
  const slots = useMemo(() => (data ? guideSlots(data, now, 3, 7) : []), [data, now]);
  const days = useMemo(() => Array.from(new Set(slots.map((i) => data!.hours[i].time.slice(0, 10)))), [slots, data]);
  const selIdx = hourIndex ?? slots[0] ?? null;
  const selDay = selIdx != null && data ? data.hours[selIdx].time.slice(0, 10) : days[0];

  const input = speciesId && technique && location && selIdx != null
    ? { speciesId, technique, location, hourIndex: selIdx, shoreFacingDeg: facing, depthM: depth, seabed }
    : null;
  const rec = useMemo(() => (input && data ? recommend(data, input, profile) : null), [JSON.stringify(input), data, profile]); // eslint-disable-line react-hooks/exhaustive-deps

  const name = (s: Species) => (L === 'ar' ? s.arName : s.frName);
  const documented = new Set((profile?.techniques ?? []).map((x) => x.technique));
  const techniques = [...GUIDE_TECHNIQUES].sort((a, b) => Number(documented.has(b)) - Number(documented.has(a)));

  const header = (title: string) => (
    <View style={{ marginBottom: S.sm }}>
      <View style={s.progress}><View style={[s.progressFill, { width: `${(Math.min(step, TOTAL) / TOTAL) * 100}%` }]} /></View>
      <Muted style={{ marginTop: 4 }}>{t('sg.step', { n: Math.min(step, TOTAL), total: TOTAL })}</Muted>
      <H2>{title}</H2>
    </View>
  );
  const nav = (canNext: boolean, next: () => void, label = t('sg.next')) => (
    <Row style={{ gap: S.sm, marginTop: S.md }}>
      {step > 1 ? <Button kind="ghost" label={t('sg.back')} onPress={() => setStep(step - 1)} /> : null}
      <View style={{ flex: 1 }}><Button label={label} disabled={!canNext} onPress={next} /></View>
    </Row>
  );

  // ---------- Étape 1 : poisson ----------
  if (step === 1) {
    const { fish, cephalopods } = sortByEditorialOrder(species);
    const grid = (list: Species[]) => (
      <View style={s.grid}>
        {list.map((x) => {
          const img = speciesImage(x.id, x.photoUrl);
          const on = x.id === speciesId;
          return (
            <Pressable key={x.id} onPress={() => { setSpeciesId(x.id); setTechnique(null); setStep(2); }} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.fish, on && s.on]}>
              {img ? <Image source={img} style={s.fishImg} resizeMode="cover" accessibilityLabel={x.frName} /> : <Text style={{ fontSize: 36, textAlign: 'center' }}>🐟</Text>}
              <Text style={s.fishName} numberOfLines={2}>{name(x)}</Text>
            </Pressable>
          );
        })}
      </View>
    );
    return (
      <Screen>
        <Card style={{ backgroundColor: C.deepBg }}>
          <Text style={{ color: C.white, fontSize: 22, fontWeight: '900' }}>🧠 {t('sg.title')}</Text>
          <Text style={{ color: '#E3F2FD', marginTop: 4, lineHeight: 20 }}>{t('sg.intro')}</Text>
        </Card>
        {header(t('sg.step.species'))}
        {!species.length ? <Loading /> : (
          <>
            <Muted style={{ fontWeight: '800', marginBottom: 4 }}>🐟 {t('sg.group.fish')}</Muted>
            {grid(fish)}
            <Muted style={{ fontWeight: '800', marginVertical: 4 }}>🦑 {t('sg.group.cephalopod')}</Muted>
            {grid(cephalopods)}
          </>
        )}
      </Screen>
    );
  }

  const summary = (
    <Card style={{ padding: S.md }}>
      <Row style={{ gap: S.sm, flexWrap: 'wrap' }}>
        {sp ? <Badge label={`🐟 ${name(sp)}`} fg={C.deep} bg={C.foam} /> : null}
        {technique && step > 2 ? <Badge label={`${TECH_ICON[technique]} ${t('sg.tech.' + technique)}`} fg={C.deep} bg={C.foam} /> : null}
        {location && step > 3 ? <Badge label={`${LOC_ICON[location]} ${t('sg.loc.' + location)}`} fg={C.deep} bg={C.foam} /> : null}
      </Row>
    </Card>
  );

  if (step >= 2 && species.length && speciesId && !sp) return <Screen><Muted>{t('sg.not_found')}</Muted><Button label={t('sg.restart')} onPress={() => { setSpeciesId(null); setStep(1); }} /></Screen>;

  // ---------- Étape 2 : technique ----------
  if (step === 2) {
    return (
      <Screen>
        {summary}
        {header(t('sg.step.technique'))}
        <View style={s.grid}>
          {techniques.map((x) => (
            <Pressable key={x} onPress={() => { setTechnique(x); setLocation(null); }} accessibilityRole="button" accessibilityState={{ selected: technique === x }} style={[s.opt, technique === x && s.on]}>
              <Text style={{ fontSize: 26 }}>{TECH_ICON[x]}</Text>
              <Text style={s.optTitle}>{t('sg.tech.' + x)}</Text>
              {documented.has(x) ? <Text style={s.optDoc}>✓ {t('sg.documented')}</Text> : null}
            </Pressable>
          ))}
        </View>
        {nav(!!technique, () => setStep(3))}
      </Screen>
    );
  }

  // ---------- Étape 3 : lieu ----------
  if (step === 3 && technique) {
    const locs = TECHNIQUE_LOCATIONS[technique];
    return (
      <Screen>
        {summary}
        {header(t('sg.step.location'))}
        <View style={s.grid}>
          {locs.map((x) => (
            <Pressable key={x} onPress={() => setLocation(x)} accessibilityRole="button" accessibilityState={{ selected: location === x }} style={[s.opt, location === x && s.on]}>
              <Text style={{ fontSize: 26 }}>{LOC_ICON[x]}</Text>
              <Text style={s.optTitle}>{t('sg.loc.' + x)}</Text>
            </Pressable>
          ))}
        </View>
        {location ? (
          <Card>
            <Txt style={{ fontWeight: '800' }}>🧭 {t(location === 'boat' ? 'sg.facing_boat' : 'sg.facing')}</Txt>
            <Muted style={{ fontSize: 12 }}>{t('sg.facing_help')}</Muted>
            <ChipRow>
              <Chip label={t('sg.unknown')} active={facing === null} onPress={() => setFacing(null)} />
              {FACINGS.map((d) => <Chip key={d} label={compass(d, lang)} active={facing === d} onPress={() => setFacing(d)} />)}
            </ChipRow>
          </Card>
        ) : null}
        {location ? (
          <Card>
            <Txt style={{ fontWeight: '800' }}>{t('sg.seabed')}</Txt>
            <ChipRow>
              <Chip label={t('sg.unknown')} active={seabed === null} onPress={() => setSeabed(null)} />
              {SEABEDS.map((b) => <Chip key={b} label={t('sg.bed.' + b)} active={seabed === b} onPress={() => setSeabed(b)} />)}
            </ChipRow>
            {DEPTH_SENSITIVE.includes(technique) ? (
              <>
                <Txt style={{ fontWeight: '800', marginTop: S.sm }}>{t('sg.depth')}</Txt>
                <ChipRow>
                  <Chip label={t('sg.unknown')} active={depth === null} onPress={() => setDepth(null)} />
                  {DEPTHS.map((d) => <Chip key={d} label={`${d} m`} active={depth === d} onPress={() => setDepth(d)} />)}
                </ChipRow>
              </>
            ) : null}
          </Card>
        ) : null}
        {nav(!!location, () => setStep(4))}
      </Screen>
    );
  }

  // ---------- Étape 4 : jour et heure ----------
  if (step === 4) {
    return (
      <Screen>
        {summary}
        {header(t('sg.step.when'))}
        <Muted>{t('sg.place', { place: L === 'ar' ? place.name.ar : place.name.fr })}</Muted>
        {loading && !data ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
          <>
            <ChipRow>{days.map((d) => (
              <Chip key={d} label={formatLocalDate(d, lang)} active={d === selDay} onPress={() => setHourIndex(slots.find((i) => data!.hours[i].time.startsWith(d)) ?? null)} />
            ))}</ChipRow>
            <ChipRow>{slots.filter((i) => data!.hours[i].time.startsWith(selDay ?? '')).map((i) => (
              <Chip key={i} label={data!.hours[i].time.slice(11, 16)} active={i === selIdx} onPress={() => setHourIndex(i)} />
            ))}</ChipRow>
          </>
        )}
        {nav(selIdx != null, () => setStep(6), t('sg.see_result'))}
      </Screen>
    );
  }

  // ---------- Résultat ----------
  if (species.length && speciesId && !sp) return <Screen><Muted>{t('sg.not_found')}</Muted><Button label={t('sg.restart')} onPress={() => { setSpeciesId(null); setStep(1); }} /></Screen>;
  if (!rec || !sp || !technique || !location || !data) return <Screen><Loading /></Screen>;
  return (
    <Screen>
      <Result rec={rec} sp={sp} name={name(sp)} />
      <Compare data={data} input={input!} slots={slots} sel={selIdx} onPick={setHourIndex} />
      <Row style={{ gap: S.sm }}>
        <Button kind="ghost" label={t('sg.change')} onPress={() => setStep(4)} />
        <View style={{ flex: 1 }}><Button kind="ghost" label={t('sg.restart')} onPress={() => { setStep(1); setTechnique(null); setLocation(null); setHourIndex(null); setFacing(null); setSeabed(null); setDepth(null); }} /></View>
      </Row>
    </Screen>
  );
}

function classLine(t: (k: string, p?: Record<string, string | number>) => string, kind: 'sea' | 'wind' | 'current', c: Classified, unit: string, digits = 1) {
  const v = c.value == null ? '' : ` · ${c.value.toFixed(digits)} ${unit}`;
  return t(`sg.cls.${kind}.${c.cls}`) + v;
}

function Result({ rec, sp, name }: { rec: Recommendation; sp: Species; name: string }) {
  const { t, lang } = useApp();
  const L = baseLang(lang);
  const c = rec.conditions;
  const img = speciesImage(sp.id, sp.photoUrl);
  const light = LIGHT[riskLight(rec.safety?.level ?? 'unknown')];
  const confColor = rec.confidence === 'high' ? { fg: C.ok, bg: C.okBg } : rec.confidence === 'medium' ? { fg: C.riskModerate, bg: C.riskModerateBg } : { fg: C.unknown, bg: C.unknownBg };
  const allSources = new Set<string>([...(rec.rig?.sources ?? []), ...Object.values(rec.equipment).flat().flatMap((e) => e!.sources), ...rec.tips.flatMap((n) => n.sources), ...rec.avoidNotes.flatMap((n) => n.sources)]);
  const srcInfo = (id: string) => GUIDE_SOURCES.find((x) => x.id === id) ?? RIG_SOURCES.find((x) => x.id === id) ?? null;

  return (
    <>
      <Card style={{ backgroundColor: C.deepBg }}>
        <Row style={{ gap: S.md, flexWrap: 'nowrap' }}>
          {img ? <Image source={img} style={{ width: 72, height: 72, borderRadius: 10 }} accessibilityLabel={sp.frName} /> : null}
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#B3E5FC', fontWeight: '800' }}>{t('sg.result_title')}</Text>
            <Text style={{ color: C.white, fontSize: 22, fontWeight: '900' }}>{name}</Text>
            <Text style={{ color: '#E3F2FD' }}>{TECH_ICON[rec.input.technique]} {t('sg.tech.' + rec.input.technique)} · {LOC_ICON[rec.input.location]} {t('sg.loc.' + rec.input.location)}</Text>
            {c ? <Text style={{ color: '#E3F2FD' }}>🕒 {formatLocalDate(c.time.slice(0, 10), lang)}, {c.time.slice(11, 16)}</Text> : null}
          </View>
        </Row>
      </Card>

      {rec.status !== 'ok' ? (
        <Card style={{ backgroundColor: rec.status === 'not_recommended' ? C.dangerBg : C.warnBg, borderColor: rec.status === 'not_recommended' ? C.danger : C.warn }}>
          <Txt style={{ fontWeight: '900', color: rec.status === 'not_recommended' ? C.danger : C.warn }}>
            {rec.status === 'not_recommended' ? '⛔ ' : 'ℹ️ '}{t('sg.status.' + rec.status)}
          </Txt>
        </Card>
      ) : null}

      {c ? (
        <Card>
          <H2>🌊 {t('sg.r.conditions')}</H2>
          <Row style={{ gap: 6, marginTop: 4 }}><View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: light.fg }} /><Txt style={{ fontWeight: '800' }}>{t('risk.' + (rec.safety?.level ?? 'unknown'))}</Txt></Row>
          <Txt>🌊 {classLine(t, 'sea', c.sea, 'm')}{c.wavePeriod != null ? ` · ${t(c.periodType === 'long' ? 'sg.period.long' : 'sg.period.short', { p: Math.round(c.wavePeriod) })}` : ''}{c.waveDirection != null ? ` · ${compass(c.waveDirection, lang)}` : ''}</Txt>
          <Txt>💨 {classLine(t, 'wind', c.wind, 'km/h', 0)}{c.windDirection != null ? ` · ${compass(c.windDirection, lang)}` : ''}{c.gusts.value != null ? ` · ${t('sg.r.gusts', { v: Math.round(c.gusts.value) })}` : ''}</Txt>
          <Txt>🌀 {classLine(t, 'current', c.current, 'km/h')}</Txt>
          {c.clarity !== 'unavailable' ? (
            <View>
              <Txt>💧 {t('sg.clarity.' + c.clarity)}</Txt>
              {c.clarityReasons.slice(0, 3).map((r, k) => <Muted key={k} style={{ fontSize: 12 }}>  · {t(r.messageKey, r.params)}</Muted>)}
            </View>
          ) : null}
          {c.tide !== 'unknown' ? <Txt>🌗 {t('sg.tide.' + c.tide)}</Txt> : null}
          {c.sea.band ? <Muted style={{ fontSize: 12, marginTop: 4 }}>{t('sg.benchmark', { m: `${c.sea.band.moderate} m`, h: `${c.sea.band.high} m` })} {t('sg.benchmark_note')}</Muted> : null}
        </Card>
      ) : null}

      {rec.rig ? (
        <Card>
          <H2>🎣 {t('sg.r.rig')} : {rec.rig.rig?.name[L] ?? rec.rig.id}</H2>
          <Row style={{ gap: 6, marginTop: 4 }}>
            <Badge label={rec.rig.speciesSpecific ? t('sg.origin.species') : t('sg.origin.technique')} fg={rec.rig.speciesSpecific ? C.ok : C.ocean} bg={rec.rig.speciesSpecific ? C.okBg : C.foam} />
            <Badge label={t('rigs.to_validate')} fg={C.riskModerate} bg={C.riskModerateBg} />
          </Row>
          <RigDiagram id={rec.rig.id} title={rec.rig.rig?.name[L] ?? ''} />
          <Txt style={{ marginTop: S.sm }}>{rec.rig.why[L]}</Txt>
          {rec.rig.rig?.parts ? (<><Txt style={{ fontWeight: '800', marginTop: S.sm }}>🧩 {t('sg.r.components')}</Txt><Txt>{rec.rig.rig.parts[L]}</Txt></>) : null}
        </Card>
      ) : null}

      {rec.status === 'ok' ? (
        <Card>
          {SLOTS.map((slot) => <EquipLine key={slot} slot={slot} items={rec.equipment[slot] ?? []} />)}
        </Card>
      ) : null}

      {rec.reasons.length ? (
        <Card>
          <H2>💡 {t('sg.r.why')}</H2>
          {rec.reasons.map((r, k) => <Txt key={k} style={{ marginTop: 4 }}>• {t(r.messageKey, r.params)}</Txt>)}
        </Card>
      ) : null}

      {rec.tips.length ? (
        <Card>
          <H2>🧭 {t('sg.r.tips')}</H2>
          {rec.tips.map((n, k) => <Note key={k} item={n} />)}
        </Card>
      ) : null}

      {rec.avoid.length || rec.avoidNotes.length ? (
        <Card style={{ borderColor: C.danger }}>
          <H2>⚠️ {t('sg.r.avoid')}</H2>
          {rec.avoid.map((r, k) => <Txt key={k} style={{ marginTop: 4 }}>• {t(r.messageKey, r.params)}</Txt>)}
          {rec.avoidNotes.map((n, k) => <Note key={'n' + k} item={n} />)}
        </Card>
      ) : null}

      <Card>
        {rec.status === 'ok' || rec.status === 'no_rig' ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <H2>📊 {t('sg.r.confidence')}</H2>
            <Badge label={t('sg.conf.' + rec.confidence)} fg={confColor.fg} bg={confColor.bg} big />
          </Row>
        ) : null}
        {rec.missing.length ? <Muted style={{ marginTop: 4 }}>{t('sg.r.missing')} : {rec.missing.map((m) => t(m)).join(' · ')}</Muted> : null}
        {rec.alternatives.length ? <Muted style={{ marginTop: 4 }}>{t('sg.r.alternatives')} : {rec.alternatives.map((id) => rigById(id)?.name[L] ?? id).join(' · ')}</Muted> : null}
        <Gap h={S.sm} />
        <Muted style={{ fontSize: 12 }}>{t('sg.disclaimer')}</Muted>
        {allSources.size ? <Txt style={{ fontWeight: '800', marginTop: S.sm }}>{t('sg.sources')}</Txt> : null}
        {[...allSources].map((id) => {
          const x = srcInfo(id);
          return x ? (
            <Pressable key={id} onPress={() => { Linking.openURL(x.url).catch(() => {}); }} accessibilityRole="link">
              <Muted style={{ fontSize: 11 }}>↗ [{id}] {x.title}{'geography' in x ? ` · ${geoLabel(String(x.geography), t)}` : ''} ({x.accessed})</Muted>
            </Pressable>
          ) : null;
        })}
      </Card>
    </>
  );
}

const GEO_KEY: Record<string, string> = { Maroc: 'sp.geo.morocco', France: 'sg.geo.france', 'Royaume-Uni': 'sg.geo.uk', 'Nouvelle-Zélande': 'sg.geo.nz' };
const geoLabel = (g: string, t: (k: string) => string) => (GEO_KEY[g] ? t(GEO_KEY[g]) : g);

function Note({ item }: { item: EquipmentItem }) {
  const { lang } = useApp();
  return (
    <View style={{ marginTop: 4 }}>
      <Txt>• {item.text[baseLang(lang)]}</Txt>
      <Muted style={{ fontSize: 11 }}>[{item.sources.join(', ')}]</Muted>
    </View>
  );
}

function EquipLine({ slot, items }: { slot: EquipmentSlot; items: EquipmentItem[] }) {
  const { t, lang } = useApp();
  const L = baseLang(lang);
  return (
    <View style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.border }}>
      <Txt style={{ fontWeight: '800' }}>{t('sg.r.' + slot)}</Txt>
      {items.length ? items.map((it, k) => (
        <View key={k} style={{ marginTop: 2 }}>
          <Txt>{it.text[L]}</Txt>
          <Muted style={{ fontSize: 11 }}>{it.origin === 'species' ? t('sg.origin.species') : t('sg.origin.technique')} · {it.verification === 'verified' ? t('species.verified') : t('rigs.to_validate')} · [{it.sources.join(', ')}]</Muted>
        </View>
      )) : <Muted>{t('sg.r.not_documented')}</Muted>}
    </View>
  );
}

function Compare({ data, input, slots, sel, onPick }: {
  data: NonNullable<ReturnType<typeof useForecast>['data']>;
  input: Parameters<typeof recommend>[1];
  slots: number[]; sel: number | null; onPick: (i: number) => void;
}) {
  const { t, lang } = useApp();
  const L = baseLang(lang);
  const start = Math.max(0, slots.indexOf(sel ?? -1));
  const pick = slots.slice(start, start + 8);
  const rows = useMemo(() => compareSlots(data, input, pick), [data, JSON.stringify(input), pick.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Card>
      <H2>🕒 {t('sg.compare')}</H2>
      <Muted>{t('sg.compare_help')}</Muted>
      {rows.map((r) => {
        const light = LIGHT[riskLight(r.safety)];
        return (
          <Pressable key={r.hourIndex} onPress={() => onPick(r.hourIndex)} accessibilityRole="button" style={[s.slot, r.hourIndex === sel && s.on]}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: light.fg }} />
            <Txt style={{ fontWeight: '800', width: 120 }}>{formatLocalDate(r.time.slice(0, 10), lang).split(' ').slice(0, 2).join(' ')} {r.time.slice(11, 16)}</Txt>
            <Txt style={{ flex: 1 }} numberOfLines={2}>{r.status === 'ok' ? (rigById(r.rig!)?.name[L] ?? r.rig) : t('sg.status.' + r.status).split(':')[0]}</Txt>
          </Pressable>
        );
      })}
    </Card>
  );
}

const s = StyleSheet.create({
  progress: { height: 6, borderRadius: 3, backgroundColor: C.border, overflow: 'hidden' },
  progressFill: { height: 6, backgroundColor: C.turquoise },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  fish: { width: '30%', flexGrow: 1, margin: 4, borderRadius: R.md, borderWidth: 1, borderColor: C.border, backgroundColor: C.card, overflow: 'hidden', paddingBottom: 6 },
  fishImg: { width: '100%', height: 72, backgroundColor: C.foam },
  fishName: { fontSize: 13, fontWeight: '800', color: C.deep, textAlign: 'center', marginTop: 4, paddingHorizontal: 4 },
  opt: { flexBasis: '46%', flexGrow: 1, margin: 4, padding: S.md, borderRadius: R.md, borderWidth: 1, borderColor: C.border, backgroundColor: C.card },
  optTitle: { fontSize: 15, fontWeight: '900', color: C.deep, marginTop: 4 },
  optDoc: { fontSize: 11, fontWeight: '800', color: C.ok, marginTop: 2 },
  on: { borderColor: C.turquoise, borderWidth: 2, backgroundColor: C.foam },
  slot: { flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingVertical: 8, paddingHorizontal: 6, borderRadius: R.sm, borderWidth: 1, borderColor: 'transparent', marginTop: 4 },
});
