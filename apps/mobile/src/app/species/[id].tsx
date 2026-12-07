import React, { useEffect, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { baitsForSpecies,
  baseLang, conditionGuide, emptyProfile, GUIDE_SOURCES, guidesForSpeciesTechniques, isDisplayableFact, MONTHS_LONG, profileFor, profileSource, rigById,
  RIG_RULES, RIG_SOURCES, speciesPhoto, type FishingProfile,
  type Band, type CoastCalendar, type MonthMark, type RuleWhen, type Species, type SourcedText, type VerifiedField,
} from '@bhar/core';
import { Badge, Button, Card, H2, Loading, MoreInfo, Muted, Row, Screen, SourcesLink, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { speciesImage } from '@/lib/speciesImages';
import { RigsSection } from '@/components/Rigs';
import { BaitIcon } from '@/components/BaitIcon';
import { C, R, S, themed } from '@/lib/theme';

/**
 * Fiche espèce = petit manuel de pêche marocain. Information d'abord (A identification · B habitat ·
 * F calendrier · réglementation repliable), conseils ensuite (C conditions · D appâts · E montage et matériel).
 * Tout vient de species.ts (noms, réglementation vérifiée) et de fishing_profiles (faits sourcés).
 * Une rubrique sans source affiche « Information non vérifiée pour cette région ».
 */

const MARK_COLOR: Record<Exclude<MonthMark, null>, string> = themed(() => ({ favorable: C.ok, possible: C.ocean, biological: '#E07A1F' }));
const ROWS = ['presence', 'feeding', 'spawning', 'rod_season'] as const;

export default function SpeciesDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang, backend } = useApp();
  const L = baseLang(lang);
  const [s, setS] = useState<Species | null | undefined>(undefined);
  useEffect(() => { backend.listSpecies().then((l) => setS(l.find((x) => x.id === id) ?? null)); }, [backend, id]);
  if (s === undefined) return <Screen><Loading /></Screen>;
  if (!s) return <Screen><Muted>{t('species.no_data')}</Muted></Screen>;
  const p = profileFor(s.id) ?? emptyProfile(s.id);
  const img = speciesImage(s.id, s.photoUrl);
  const photo = speciesPhoto(s.id);
  const usedSources = collectSources(p);

  /** Liste de faits sourcés ; vide → « non vérifié pour cette région ». Fonction pure (pas un composant). */
  const facts = (items: SourcedText[], fallback?: VerifiedField<{ fr: string; ar: string }>) => {
    if (!items.length && fallback?.value) {
      return <Fact text={fallback.value[L]} meta={t('sp.to_verify')} />;
    }
    if (!items.length) return <Muted style={s2.grey}>{t('sp.unverified_region')}</Muted>;
    return <>{items.map((x, k) => <Fact key={k} text={x.value[L]} meta={meta(x)} />)}</>;
  };
  // Sources : seulement sur la page « 📚 Sources » (lien en bas). Ici, juste le statut de vérification.
  const meta = (x: SourcedText) => (x.verification === 'verified' ? '' : t('sp.to_verify'));

  const techniques = p.techniques.map((x) => x.technique);

  return (
    <Screen>
      {/* A. Identification */}
      <Card>
        {img ? (
          <>
            <Image source={img} style={{ width: '100%', height: 220, borderRadius: 10, backgroundColor: C.foam }} resizeMode="cover" accessibilityLabel={s.frName} />
            {photo ? (
              <Pressable onPress={() => { Linking.openURL(photo.sourceUrl).catch(() => {}); }} accessibilityRole="link">
                <Muted style={{ fontSize: 12, marginTop: 2 }}>📷 {photo.author ?? '—'} · {photo.license ?? ''} · Wikimedia Commons ↗</Muted>
              </Pressable>
            ) : null}
          </>
        ) : null}
        <Txt style={{ fontSize: 26, fontWeight: '900', color: C.deep, marginTop: S.sm }}>{L === 'ar' ? s.arName : s.frName}</Txt>
        <Line label={t('species.fr')} value={s.frName} />
        <Line label={t('species.scientific')} value={`${s.scientificName}${s.altScientificNames?.length ? ` (${s.altScientificNames.join(', ')})` : ''}`} italic />
        <Line label={t('sp.arabic')} value={s.arName} />
        <Sub title={`🗣 ${t('species.darija')}`} />
        {s.darija.length ? s.darija.map((d) => (
          <View key={d.name} style={s2.chipLine}>
            <Txt style={{ fontWeight: '800' }}>{d.name}{d.arabic ? ` — ${d.arabic}` : ''}{d.region ? ` (${d.region})` : ''}</Txt>
            <Muted style={{ fontSize: 11 }}>{t('species.unverified')}{d.note ? ` · ${d.note}` : ''}</Muted>
          </View>
        )) : <Muted style={s2.grey}>{t('sp.unverified_region')}</Muted>}
        {p.localNames.length ? (
          <>
            <Sub title={`📍 ${t('sp.local_names')}`} />
            <Muted style={{ fontSize: 12 }}>{t('sp.local_names_note')}</Muted>
            {facts(p.localNames)}
          </>
        ) : null}
      </Card>

      {/* B. Habitat et comportement */}
      <Card>
        <H2>🌊 {t('sp.b_title')}</H2>
        <Sub title={t('sp.habitat')} />{facts(p.habitat, s.habitat)}
        <Sub title={t('sp.seabed')} />{facts(p.seabed)}
        <Sub title={t('sp.depth')} />{facts(p.depth)}
        <Sub title={t('sp.behavior')} />{facts([...p.behavior, ...p.seasonNotes])}
      </Card>

      {/* F. Calendrier */}
      <Card>
        <H2>📅 {t('sp.f_title')}</H2>
        <Legend />
        {(['atlantic', 'mediterranean'] as const).map((coast) => {
          const cal = p.calendars.find((c) => c.coast === coast) ?? null;
          return <CoastCal key={coast} coast={coast} cal={cal} />;
        })}
        <Muted style={{ fontSize: 12, marginTop: S.sm }}>⚠️ {t('sp.f_spawn_note')}</Muted>
      </Card>

      {/* Réglementation et conservation (repliable, vérifié seulement) */}
      <Card>
        <H2>⚖️ {t('sp.reg_title')}</H2>
        <MoreInfo label={t('sp.reg_title')}>
          {[s.legalMinSize, s.protectionStatus, s.closures].some(isDisplayableFact) ? (
            <>
              <Verified label={t('species.legal_size')} f={s.legalMinSize} render={(v: { value: number; unit: string }) => `${v.value} ${v.unit}`} />
              <Verified label={t('species.protection')} f={s.protectionStatus} render={(v: string) => v} />
              <Verified label={t('species.closures')} f={s.closures} render={(v: string) => v} />
            </>
          ) : <Txt>{t('sp.reg_none')}</Txt>}
          {p.regulationNotes.length ? <Muted style={{ marginTop: 4 }}>{t('sp.reg_pending', { n: p.regulationNotes.length })}</Muted> : null}
          <Muted style={{ fontSize: 11, marginTop: 4 }}>{t('reg.disclaimer')}</Muted>
        </MoreInfo>
      </Card>

      {/* Conseils ensuite (préférence du propriétaire : l’information d’abord) */}
      {/* C. Conditions idéales de pêche */}
      <Card>
        <H2>🌤️ {t('sp.c_title')}</H2>
        <Muted style={{ marginTop: 2 }}>{t('sp.c_intro')}</Muted>
        {techniques.length ? techniques.map((tech) => {
          const g = conditionGuide(tech);
          return (
            <View key={tech} style={s2.block}>
              <Txt style={{ fontWeight: '900', color: C.deep }}>{t('sg.tech.' + tech)} · {t('sg.loc.' + g.location)}</Txt>
              <BandRow label={`🌊 ${t('sp.c_waves')}`} band={g.waves} unit="m" />
              <BandRow label={`💨 ${t('sp.c_wind')}`} band={g.wind} unit="km/h" />
              <BandRow label={`🌀 ${t('sp.c_current')}`} band={g.current} unit="km/h" />
              <Muted style={{ fontSize: 11, marginTop: 2 }}>{t('sp.c_band_note')}</Muted>
              {g.notes.length ? (
                <MoreInfo label={t('sp.c_rules')}>
                  {g.notes.map((n, k) => <Fact key={k} text={`${whenLabel(n.when, t)} : ${n.text[L]}`} meta={t('sp.to_verify')} />)}
                </MoreInfo>
              ) : null}
            </View>
          );
        }) : <Muted style={s2.grey}>{t('sp.c_no_tech')}</Muted>}
        <Muted style={{ fontSize: 12, marginTop: S.sm }}>{t('sp.c_other')} {t('sg.benchmark_note')}</Muted>
        <View style={{ marginTop: S.sm }}><Button label={`🧠 ${t('sp.c_open_guide')}`} onPress={() => router.push(`/smart-guide?species=${s.id}`)} /></View>
      </Card>

      {/* D. Alimentation et appâts */}
      <Card>
        <H2>🦐 {t('sp.d_title')}</H2>
        <Sub title={t('sp.d_diet')} />{facts(p.diet, s.feeding)}
        <Sub title={t('sp.d_baits')} />{facts(p.baits)}
        {baitsForSpecies(s.id).length ? (
          <Pressable onPress={() => router.push('/baits')} accessibilityRole="link" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.sm, marginTop: S.sm }}>
            {baitsForSpecies(s.id).map((b) => (
              <View key={b.id} style={{ alignItems: 'center', width: 76 }}>
                <BaitIcon id={b.icon} kind={b.kind} size={56} />
                <Text style={{ fontSize: 12, textAlign: 'center', color: C.muted }} numberOfLines={2}>{baseLang(lang) === 'ar' ? b.name.ar ?? b.name.fr : b.name.fr}</Text>
              </View>
            ))}
          </Pressable>
        ) : null}
        <Sub title={t('sp.d_lures')} />{facts(p.lures)}
        <Muted style={{ fontSize: 12, marginTop: S.sm }}>{t('sp.d_note')}</Muted>
      </Card>

      {/* E. Montage et matériel */}
      <Card>
        <H2>🎣 {t('sp.e_title')}</H2>
        <Sub title={t('sp.e_techniques')} />
        {techniques.length ? (
          <Row style={{ gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
            {p.techniques.map((x) => <Badge key={x.technique} label={t('sg.tech.' + x.technique)} fg={C.ocean} bg={C.foam} />)}
          </Row>
        ) : <Muted style={s2.grey}>{t('sp.unverified_region')}</Muted>}
        {techniques.length ? (
          <>
            <Sub title={t('sp.e_rigs')} />
            {techniques.map((tech) => {
              const base = RIG_RULES.filter((r) => r.technique === tech && Object.keys(r.when).length === 0)[0];
              const rig = base ? rigById(base.rig) : null;
              const own = p.rigs.find((r) => r.technique === tech);
              const shown = own ? rigById(own.rig) : rig;
              return (
                <View key={tech} style={{ marginTop: 2 }}>
                  <Txt>• {t('sg.tech.' + tech)} : {shown ? shown.name[L] : t('sg.r.not_documented')}</Txt>
                  {shown && !own ? <Muted style={{ fontSize: 11 }}>{t('sp.e_general')}</Muted> : null}
                </View>
              );
            })}
          </>
        ) : null}
        <Sub title={t('sp.e_notes')} />{facts([...p.techniqueNotes, ...p.rigNotes])}
        {p.gear.length ? (<><Sub title={t('sp.e_gear')} />{facts(p.gear)}</>) : <Muted style={{ fontSize: 12, marginTop: S.sm }}>{t('sp.e_gear_none')}</Muted>}
        {p.presentation.length ? (<><Sub title={t('sg.r.presentation')} />{facts(p.presentation)}</>) : null}
        <RigsSection guides={guidesForSpeciesTechniques(s.techniques)} note={t('rigs.species_note')} />
      </Card>

      {/* Sources : petit lien vers la page des sources (pas affichées sur la fiche) */}
      <SourcesLink items={[
        ...[...usedSources].sort((a, b) => a[0].localeCompare(b[0]) || Number(a.slice(1)) - Number(b.slice(1))).flatMap((sid) => {
          const x = resolveSource(sid);
          return x ? [{ title: x.title, url: x.url, detail: [x.publisher, x.published, x.geo ? (/^s[pg]./.test(x.geo) ? t(x.geo) : x.geo) : null, x.accessed].filter(Boolean).join(' · ') }] : [];
        }),
        ...s.darija.flatMap((d) => d.sources.map((x) => ({ title: x.title, url: x.url, detail: `${t('species.darija')} · ${x.accessed}` }))),
        { title: 'FishBase', url: s.fishbaseUrl },
      ]} />
    </Screen>
  );
}

function whenLabel(w: RuleWhen, t: (k: string) => string): string {
  const parts: string[] = [];
  if (w.sea) parts.push(w.sea.map((c) => t('sg.cls.sea.' + c)).join(' / '));
  if (w.current) parts.push(w.current.map((c) => t('sg.cls.current.' + c)).join(' / '));
  if (w.wind) parts.push(w.wind.map((c) => t('sg.cls.wind.' + c)).join(' / '));
  if (w.windRelation) parts.push(w.windRelation.map((c) => t('sg.wind_rel.' + c)).join(' / '));
  if (w.clarity) parts.push(w.clarity.map((c) => t('sg.clarity.' + c)).join(' / '));
  return parts.join(' + ');
}

function BandRow({ label, band, unit }: { label: string; band: Band; unit: string }) {
  const { t } = useApp();
  const v = (x: number) => `${x} ${unit}`;
  return (
    <View style={s2.bandRow}>
      <Txt style={{ fontWeight: '700', width: 92 }}>{label}</Txt>
      <View style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
        <Seg color={C.ok} bg={C.okBg} title={t('sp.c_ok')} sub={t('sp.c_below', { v: v(band.moderate) })} />
        <Seg color={C.riskModerate} bg={C.riskModerateBg} title={t('sp.c_care')} sub={t('sp.c_between', { a: v(band.moderate), b: v(band.high) })} />
        <Seg color={C.danger} bg={C.dangerBg} title={t('sp.c_no')} sub={t('sp.c_from', { v: v(band.high) })} />
      </View>
    </View>
  );
}
const Seg = ({ color, bg, title, sub }: { color: string; bg: string; title: string; sub: string }) => (
  <View style={{ flex: 1, backgroundColor: bg, borderRadius: 6, padding: 4 }}>
    <Text style={{ color, fontWeight: '800', fontSize: 11 }} numberOfLines={2}>{title}</Text>
    <Text style={{ color: C.text, fontSize: 11 }}>{sub}</Text>
  </View>
);

function Legend() {
  const { t } = useApp();
  const items: [string, string][] = [[C.ok, 'favorable'], [C.ocean, 'possible'], ['#E07A1F', 'biological'], [C.unknownBg, 'none']];
  return (
    <Row style={{ gap: S.sm, flexWrap: 'wrap', marginVertical: S.sm }}>
      {items.map(([c, k]) => <Row key={k} style={{ gap: 4 }}><View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: c, borderWidth: 1, borderColor: C.border }} /><Muted style={{ fontSize: 12 }}>{t('sp.f_leg.' + k)}</Muted></Row>)}
    </Row>
  );
}

function CoastCal({ coast, cal }: { coast: 'atlantic' | 'mediterranean'; cal: CoastCalendar | null }) {
  const { t, lang } = useApp();
  const L = baseLang(lang);
  const months = Array.from({ length: 12 });
  return (
    <View style={s2.block}>
      <Txt style={{ fontWeight: '900', color: C.deep }}>{t('sp.f_' + coast)}</Txt>
      {!cal ? <Muted style={s2.grey}>{t('sp.f_none')}</Muted> : null}
      <Row style={{ gap: 2, marginTop: 4, flexWrap: 'nowrap' }}>
        <View style={{ width: 98 }} />
        {months.map((_, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 10, color: C.muted }}>{L === 'ar' ? i + 1 : MONTHS_LONG[lang][i].slice(0, 1).toUpperCase()}</Text>)}
      </Row>
      {ROWS.map((row) => {
        const lines = cal?.lines.filter((l) => l.row === row) ?? [];
        const show = lines.length ? lines : [null];
        return show.map((l, k) => (
          <View key={row + k} style={{ marginTop: 3 }}>
            <Row style={{ gap: 2, flexWrap: 'nowrap', alignItems: 'center' }}>
              <Text style={{ width: 98, fontSize: 11, fontWeight: '700', color: C.text }} numberOfLines={2}>{t('sp.f_row.' + row)}</Text>
              {Array.from({ length: 12 }, (_, i) => {
                const m = l?.months[i] ?? null;
                return <View key={i} style={{ flex: 1, height: 16, borderRadius: 3, backgroundColor: m ? MARK_COLOR[m] : C.unknownBg, opacity: m && l?.indicative ? 0.55 : 1 }} />;
              })}
            </Row>
            {l ? (
              <View style={{ marginStart: 100 }}>
                {l.note ? <Txt style={{ fontSize: 12 }}>{l.note[L]}</Txt> : null}
                <Muted style={{ fontSize: 10 }}>{t('sp.geo.' + l.geography)} · {t('sg.conf.' + l.confidence)}{l.indicative ? ` · ${t('sp.f_indicative')}` : ''}</Muted>
              </View>
            ) : null}
          </View>
        ));
      })}
    </View>
  );
}

const Line = ({ label, value, italic }: { label: string; value: string; italic?: boolean }) => (
  <Row style={{ gap: 6, marginTop: 2, flexWrap: 'wrap' }}>
    <Txt style={{ fontWeight: '700' }}>{label} :</Txt>
    <Txt style={italic ? { fontStyle: 'italic' } : undefined}>{value}</Txt>
  </Row>
);
const Sub = ({ title }: { title: string }) => <Txt style={{ fontWeight: '900', color: C.deep, marginTop: S.md }}>{title}</Txt>;
const Fact = ({ text, meta }: { text: string; meta: string }) => (
  <View style={s2.fact}>
    <Txt>{text}</Txt>
    {meta ? <Muted style={{ fontSize: 11 }}>{meta}</Muted> : null}
  </View>
);
function Verified<T>({ label, f, render }: { label: string; f: VerifiedField<T>; render: (v: never) => string }) {
  const { t } = useApp();
  if (!isDisplayableFact(f)) return null;
  return (
    <Row style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.border, justifyContent: 'space-between' }}>
      <Txt style={{ fontWeight: '600', flex: 1 }}>{label}</Txt>
      <Txt style={{ flex: 1.4 }}>{render(f.value as never)} ({t('species.verified')}{f.verifiedAt ? ' ' + f.verifiedAt : ''})</Txt>
    </Row>
  );
}

const s2 = themed(() => StyleSheet.create({
  grey: { backgroundColor: C.unknownBg, padding: 6, borderRadius: R.sm, marginTop: 4, overflow: 'hidden' },
  chipLine: { backgroundColor: C.foam, padding: S.sm, borderRadius: R.sm, marginTop: 4 },
  fact: { marginTop: 4, paddingStart: 8, borderStartWidth: 3, borderStartColor: C.turquoise },
  block: { marginTop: S.md, paddingTop: S.sm, borderTopWidth: 1, borderTopColor: C.border },
  bandRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
}));

/** Toutes les sources citées par la fiche (faits, techniques, règles de conditions, calendriers). */
function collectSources(p: FishingProfile): Set<string> {
  const out = new Set<string>();
  const add = (ids: string[]) => ids.forEach((id) => out.add(id));
  [...p.localNames, ...p.habitat, ...p.seabed, ...p.depth, ...p.behavior, ...p.seasonNotes, ...p.diet, ...p.baits, ...p.lures,
    ...p.presentation, ...p.gear, ...p.techniqueNotes, ...p.rigNotes, ...p.techniques, ...p.rigs].forEach((x) => add(x.sources));
  p.calendars.forEach((c) => c.lines.forEach((l) => add(l.sources)));
  p.techniques.forEach((x) => conditionGuide(x.technique).notes.forEach((n) => add(n.sources)));
  return out;
}

const RIG_GEO: Record<string, string> = { Maroc: 'sp.geo.morocco', France: 'sg.geo.france', 'Royaume-Uni': 'sg.geo.uk', 'Nouvelle-Zélande': 'sg.geo.nz' };
/** Résout un id de source quel que soit son catalogue (fiches P*, guides S*, montages G*). */
function resolveSource(id: string): { title: string; url: string; accessed: string; publisher?: string | null; published?: string | null; geo: string | null } | null {
  const p = profileSource(id);
  if (p) return { ...p, geo: 'sp.geo.' + p.geography };
  const g = GUIDE_SOURCES.find((x) => x.id === id);
  if (g) return { ...g, geo: null };
  const r = RIG_SOURCES.find((x) => x.id === id);
  if (r) return { ...r, geo: RIG_GEO[r.geography] ?? r.geography };
  return null;
}
