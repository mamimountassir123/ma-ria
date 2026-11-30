import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { analyzeTide, assessSafety, baseLang, currentHourIndex, MAP_GRID, PLACES, riskRank, type MarineForecast, type RiskLevel } from '@bhar/core';
import { Chip, ChipRow, ErrorBox, Loading, Muted, Screen } from '@/components/ui';
import LeafletView from '@/components/LeafletView';
import { buildMapHtml, type MapItem } from '@/components/mapHtml';
import { useApp } from '@/lib/app-context';
import { loadGrid } from '@/lib/marine';
import type { Observation, Spot } from '@/lib/backend';
import { C, riskColor, S } from '@/lib/theme';

/** One main value per place (single choice) + overlays that can be combined. */
type Main = 'waves' | 'wind' | 'swell' | 'currents' | 'tides' | 'sea_temp';
type Overlay = 'alerts' | 'observations' | 'my_spots';
const MAINS: Main[] = ['waves', 'wind', 'swell', 'currents', 'tides', 'sea_temp'];
const OVERLAYS: Overlay[] = ['alerts', 'observations', 'my_spots'];
const OFFSETS = [0, 3, 6, 12, 24];

export default function MapScreen() {
  const { t, lang, rtl, place, technique, backend, session } = useApp();
  const [grid, setGrid] = useState<MarineForecast[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [main, setMain] = useState<Main>('waves');
  const [overlays, setOverlays] = useState<Set<Overlay>>(new Set(['alerts']));
  const [offset, setOffset] = useState(0);
  const [obs, setObs] = useState<Observation[]>([]);
  const [spots, setSpots] = useState<Spot[]>([]);

  useEffect(() => {
    loadGrid(MAP_GRID).then(setGrid).catch((e) => setErr(String(e.message ?? e)));
    backend.listObservations().then(setObs).catch(() => {});
    if (session) backend.listSpots().then(setSpots).catch(() => {});
  }, [backend, session]);

  const toggle = (l: Overlay) => setOverlays((s) => { const n = new Set(s); if (n.has(l)) n.delete(l); else n.add(l); return n; });

  const html = useMemo(() => {
    const placeItems: { item: MapItem; rank: number }[] = [];
    if (grid) {
      grid.forEach((f, k) => {
        const p = PLACES[k];
        const i0 = currentHourIndex(f.hours);
        const i = Math.min(f.hours.length - 1, i0 + offset);
        const h = f.hours[i];
        if (!h) return;
        const name = p.name[baseLang(lang)];
        let item: MapItem | null = null;
        if (main === 'waves' && h.waveHeight !== null) item = { lat: p.lat, lon: p.lon, kind: 'arrow', deg: h.waveDirection !== null ? h.waveDirection + 180 : 0, label: `${h.waveHeight.toFixed(1)} m`, color: C.ocean, popup: `${name}: ${t('m.wave_height')} ${h.waveHeight.toFixed(1)} m` };
        if (main === 'swell' && h.swellHeight !== null) item = { lat: p.lat, lon: p.lon, kind: 'arrow', deg: h.swellDirection !== null ? h.swellDirection + 180 : 0, label: `${h.swellHeight.toFixed(1)} m · ${h.swellPeriod?.toFixed(0) ?? '—'} s`, color: C.deep, popup: `${name}: ${t('m.swell')} ${h.swellHeight.toFixed(1)} m` };
        if (main === 'wind' && h.windSpeed !== null) item = { lat: p.lat, lon: p.lon, kind: 'arrow', deg: h.windDirection !== null ? h.windDirection + 180 : 0, label: `${Math.round(h.windSpeed)} km/h`, color: C.turquoise, popup: `${name}: ${t('short.wind')} ${Math.round(h.windSpeed)} km/h` };
        if (main === 'currents' && h.currentVelocity !== null) item = { lat: p.lat, lon: p.lon, kind: 'arrow', deg: h.currentDirection ?? 0, label: `${h.currentVelocity.toFixed(1)} km/h`, color: '#7A3E9D', popup: `${name}: ${t('m.current')} ${h.currentVelocity.toFixed(1)} km/h` };
        if (main === 'sea_temp' && h.seaTemp !== null) item = { lat: p.lat, lon: p.lon, kind: 'value', label: `${h.seaTemp.toFixed(1)}°C`, color: C.ocean, popup: `${name}: ${t('short.water')} ${h.seaTemp.toFixed(1)}°C` };
        if (main === 'tides') {
          const td = analyzeTide(f.hours, h.ts, f.utcOffsetSeconds);
          if (td.next) item = { lat: p.lat, lon: p.lon, kind: 'value', label: `${td.state === 'rising' ? '↑' : '↓'} ${td.next.time.slice(11, 16)}`, color: C.deep, popup: `${name}: ${t('tide.next')} ${t(td.next.type === 'high' ? 'tide.high' : 'tide.low')} ${td.next.time.slice(11, 16)}` };
        }
        // Risk shown as the pill's border colour (no extra label that piles up on the map).
        let level: RiskLevel = 'unknown';
        if (overlays.has('alerts')) {
          const s = assessSafety(f.hours, i, technique);
          level = s.level;
          if (riskRank(s.level) >= 1) {
            const why = s.factors.filter((x) => x.impact >= 1).map((x) => t(x.messageKey, x.params)).join(' ');
            item = item
              ? { ...item, ring: riskColor(s.level).fg, popup: `${item.popup ?? name}\n⚠ ${t('risk.' + s.level)} — ${why}` }
              : { lat: p.lat, lon: p.lon, kind: 'value', label: '⚠', color: riskColor(s.level).fg, ring: riskColor(s.level).fg, popup: `${name}: ⚠ ${t('risk.' + s.level)} — ${why}` };
          }
        }
        if (item) placeItems.push({ item, rank: riskRank(level) });
      });
    }
    // Riskiest places first: when labels overlap, the map keeps those visible.
    const items = placeItems.sort((a, b) => b.rank - a.rank).map((x) => x.item);
    if (overlays.has('observations')) obs.filter((o) => o.public_lat !== null).forEach((o) => items.push({ lat: o.public_lat!, lon: o.public_lon!, kind: 'marker', color: C.warn, popup: `@${o.username} · ${o.observed_at.slice(0, 16).replace('T', ' ')} — ${o.sea_state ?? ''} ${o.body ?? ''} (${t('community.observation_note')})` }));
    if (overlays.has('my_spots')) spots.forEach((s) => items.push({ lat: s.lat, lon: s.lon, kind: 'marker', color: C.ok, popup: s.name }));
    return buildMapHtml(items, { lat: place.lat, lon: place.lon }, 6, rtl, t('map.unavailable'));
  }, [grid, main, overlays, offset, obs, spots, lang, rtl, place, technique, t]);

  return (
    <Screen scroll={false} title={t('tab.map')}>
      <ChipRow>{MAINS.map((l) => <Chip key={l} label={t('map.' + l)} active={main === l} onPress={() => setMain(l)} />)}</ChipRow>
      <ChipRow>
        {OFFSETS.map((o) => <Chip key={o} label={o === 0 ? t('common.today') : `+${o} h`} active={o === offset} onPress={() => setOffset(o)} />)}
        <View style={{ width: 1, alignSelf: 'stretch', marginVertical: 6, backgroundColor: C.border }} />
        {OVERLAYS.map((l) => <Chip key={l} label={t('map.' + l)} active={overlays.has(l)} onPress={() => toggle(l)} />)}
      </ChipRow>
      {err && !grid ? <ErrorBox message={err} /> : null}
      {!grid && !err ? <Loading /> : null}
      <View style={{ flex: 1, minHeight: 360, borderRadius: 14, overflow: 'hidden', marginTop: S.xs, marginBottom: S.sm }}>
        <LeafletView html={html} />
      </View>
      {overlays.has('alerts') ? <Muted style={{ fontSize: 12 }}>{t('map.ring_legend')}</Muted> : null}
      <Muted style={{ fontSize: 11, marginBottom: 80 }}>{t('map.zoom_hint')} {t('map.disclaimer')}</Muted>
    </Screen>
  );
}
