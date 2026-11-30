import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { cityById, directionsUrl, PUBLIC_PLACE_ICON, publicPlacesForCity, publicPlacesInBBox, type BBox, type PublicPlace } from '@bhar/core';
import { Button, Chip, ChipRow, Empty, ErrorBox, Gap, H2, Loading, Muted, Row, Screen } from '@/components/ui';
import LeafletView, { type LeafletHandle } from '@/components/LeafletView';
import { buildMapHtml, mapCommand, type MapEvent } from '@/components/mapHtml';
import { cityName, NO_FILTERS, SpotCard, SpotFilterBar, type FilterState } from '@/components/spots';
import { PublicPlaceCard, PublicPlacesNote, publicPlaceName } from '@/components/PublicPlaces';
import { useApp } from '@/lib/app-context';
import type { FishingSpotSummary, SpotCursor, SpotQuery } from '@/lib/backend';
import { C, S } from '@/lib/theme';

const MAP_LIMIT = 200;

export default function CitySpots() {
  const { id, view: initialView, technique: initialTech } = useLocalSearchParams<{ id: string; view?: string; technique?: string }>();
  const { t, lang, rtl, backend, session } = useApp();
  const mine = id === 'mine';
  const city = mine ? null : cityById(id);
  const [view, setView] = useState<'list' | 'map'>(initialView === 'map' ? 'map' : 'list');
  const [filters, setFilters] = useState<FilterState>(initialTech === 'ghtis' ? { ...NO_FILTERS, technique: 'ghtis' } : NO_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [items, setItems] = useState<FishingSpotSummary[]>([]);
  const [next, setNext] = useState<SpotCursor | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const query: SpotQuery = useMemo(() => (mine ? { mine: true, ...filters } : { city_id: id, ...filters }), [mine, id, filters]);

  // ---- liste paginée ----
  const loadPage = useCallback(async (cursor: SpotCursor | null) => {
    setLoading(true); setErr(null);
    try {
      const page = await backend.searchFishingSpots(query, { cursor });
      setItems((prev) => (cursor ? [...prev, ...page.items] : page.items));
      setNext(page.next);
    } catch (e) { setErr((e as Error).message); }
    setLoading(false);
  }, [backend, query]);
  useEffect(() => { if (view === 'list') loadPage(null); }, [view, loadPage]);

  // ---- carte : marqueurs chargés selon la zone visible ----
  const map = useRef<LeafletHandle>(null);
  const bboxRef = useRef<BBox | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mapSpots, setMapSpots] = useState<FishingSpotSummary[]>([]);
  const [selected, setSelected] = useState<FishingSpotSummary | null>(null);
  const [selectedPublic, setSelectedPublic] = useState<PublicPlace | null>(null);
  const [mapPublic, setMapPublic] = useState<PublicPlace[]>([]);
  // freediving mode: dive sites and clubs first, then rocky points
  const publicHere = useMemo(() => {
    const all = city ? publicPlacesForCity(city.id) : [];
    if (filters.technique !== 'ghtis') return all;
    const rank = (k: string) => (k === 'dive_site' ? 0 : k === 'dive_centre' ? 1 : k === 'cape' ? 2 : 3);
    return [...all].sort((a, b) => rank(a.kind) - rank(b.kind));
  }, [city, filters.technique]);
  const center = city ?? { lat: 33.6, lon: -7.6 };
  const html = useMemo(() => buildMapHtml([], { lat: center.lat, lon: center.lon }, city ? 11 : 6, rtl, t('map.unavailable'), { interactive: true }),
    // la carte n'est construite qu'une fois : les marqueurs arrivent ensuite par message
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, rtl]);
  const loadBBox = useCallback(async () => {
    const bbox = bboxRef.current;
    if (!bbox) return;
    try {
      const { city_id: _c, ...rest } = query; // sur la carte : tous les spots de la zone visible
      const page = await backend.searchFishingSpots(mine ? query : rest, { bbox, limit: MAP_LIMIT });
      setMapSpots(page.items);
      const pub = mine ? [] : publicPlacesInBBox(bbox).slice(0, MAP_LIMIT);
      setMapPublic(pub);
      map.current?.post(mapCommand({
        type: 'items',
        items: [
          ...pub.map((p) => ({ id: 'osm:' + p.id, lat: p.lat, lon: p.lon, kind: 'marker' as const, color: C.turquoise, popup: PUBLIC_PLACE_ICON[p.kind] + ' ' + publicPlaceName(p, lang, t) })),
          ...page.items.filter((s) => s.public_lat !== null).map((s) => ({ id: s.id, lat: s.public_lat!, lon: s.public_lon!, kind: 'marker' as const, color: s.status === 'published' ? C.ocean : C.warn, popup: s.name })),
        ],
      }));
    } catch (e) { setErr((e as Error).message); }
  }, [backend, query, mine, lang, t]);
  useEffect(() => { if (view === 'map') loadBBox(); }, [view, loadBBox]);
  const onMapEvent = (e: MapEvent) => {
    if (e.type === 'bounds') {
      bboxRef.current = { minLat: e.minLat, minLon: e.minLon, maxLat: e.maxLat, maxLon: e.maxLon };
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(loadBBox, 350); // pas de requête à chaque pixel déplacé
    } else if (e.type === 'marker') {
      if (e.id.startsWith('osm:')) { setSelected(null); setSelectedPublic(mapPublic.find((p) => 'osm:' + p.id === e.id) ?? null); }
      else { setSelectedPublic(null); setSelected(mapSpots.find((s) => s.id === e.id) ?? null); }
    }
  };

  const title = mine ? t('spots.mine') : city ? cityName(city.id, lang) : t('spots.title');
  const activeFilters = Object.values(filters).filter(Boolean).length;

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      <Row style={{ justifyContent: 'space-between' }}>
        <ChipRow>
          <Chip label={`☰ ${t('spots.list')}`} active={view === 'list'} onPress={() => setView('list')} />
          <Chip label={`🗺️ ${t('spots.map')}`} active={view === 'map'} onPress={() => setView('map')} />
          <Chip label={`⚙️ ${t('spots.filters')}${activeFilters ? ` (${activeFilters})` : ''}`} active={showFilters} onPress={() => setShowFilters(!showFilters)} />
        </ChipRow>
      </Row>
      {showFilters ? <SpotFilterBar value={filters} onChange={setFilters} /> : null}
      {session ? <Button icon="📍" small label={t('spots.add')} onPress={() => router.push(city ? `/mesayed/new?city=${city.id}` : '/mesayed/new')} /> : null}
      <Gap h={S.sm} />
      {err ? <ErrorBox message={err} onRetry={() => (view === 'list' ? loadPage(null) : loadBBox())} /> : null}

      {view === 'list' ? (
        <View>
          {items.map((s) => <SpotCard key={s.id} s={s} showStatus={mine} />)}
          {loading ? <Loading /> : null}
          {!loading && !items.length ? <Empty text={t('spots.none_city')} /> : null}
          {next && !loading ? <Button kind="secondary" label={t('spots.load_more')} onPress={() => loadPage(next)} /> : null}
          {publicHere.length ? (
            <View style={{ marginTop: S.lg }}>
              <H2>📍 {t('pub.title')} ({publicHere.length})</H2>
              <Gap h={S.sm} />
              {publicHere.map((p) => <PublicPlaceCard key={p.id} p={p} />)}
              <PublicPlacesNote />
            </View>
          ) : null}
        </View>
      ) : (
        <View>
          <Muted style={{ fontSize: 13 }}>{mapSpots.length >= MAP_LIMIT ? t('spots.map_limit', { n: MAP_LIMIT }) : t('spots.map_hint')}</Muted>
          <View style={{ height: 460, borderRadius: 14, overflow: 'hidden', marginTop: S.xs }}>
            <LeafletView ref={map} html={html} onEvent={onMapEvent} />
          </View>
          {selectedPublic ? <View style={{ marginTop: S.sm }}><PublicPlaceCard p={selectedPublic} /></View> : null}
          {selected ? (
            <View style={{ marginTop: S.sm }}>
              <SpotCard s={selected} showStatus={mine} />
              {selected.public_lat !== null ? (
                <Button kind="secondary" icon="🧭" label={t('spots.directions')} onPress={() => { Linking.openURL(directionsUrl(selected.public_lat!, selected.public_lon!)).catch(() => {}); }} />
              ) : null}
            </View>
          ) : null}
        </View>
      )}
      <Muted style={{ fontSize: 13, marginTop: S.md }}>{t('spots.community_note')}</Muted>
    </Screen>
  );
}
