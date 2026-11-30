import { describe, expect, it, vi } from 'vitest';
import { buildMarineUrl, buildWeatherUrl, currentHourIndex, fetchForecast, localIsoToTs, mergeForecast, buildHistoricalUrls } from '../src/openMeteo.ts';
import { synth } from './fixtures.ts';

describe('Open-Meteo client', () => {
  it('builds marine & weather URLs with all required variables, 7 days, sea cells', () => {
    const u = new URL(buildMarineUrl([{ lat: 34.05, lon: -6.83 }]));
    expect(u.host).toBe('marine-api.open-meteo.com');
    expect(u.searchParams.get('forecast_days')).toBe('7');
    expect(u.searchParams.get('cell_selection')).toBe('sea');
    for (const v of ['wave_height', 'swell_wave_period', 'sea_level_height_msl', 'ocean_current_velocity', 'sea_surface_temperature']) {
      expect(u.searchParams.get('hourly')).toContain(v);
    }
    const w = new URL(buildWeatherUrl([{ lat: 1, lon: 2 }, { lat: 3, lon: 4 }]));
    expect(w.searchParams.get('latitude')).toBe('1.0000,3.0000');
    expect(w.searchParams.get('hourly')).toContain('wind_gusts_10m');
    expect(w.searchParams.get('timezone')).toBe('Africa/Casablanca');
  });

  it('uses customer hosts + apikey for commercial plans', () => {
    const u = new URL(buildMarineUrl([{ lat: 1, lon: 1 }], { apiKey: 'K' }));
    expect(u.host).toBe('customer-marine-api.open-meteo.com');
    expect(u.searchParams.get('apikey')).toBe('K');
    const h = buildHistoricalUrls({ lat: 1, lon: 1 }, '2026-10-01');
    expect(h.weather).toContain('historical-forecast-api.open-meteo.com');
    expect(h.marine).toContain('start_date=2026-10-01');
  });

  it('converts local time to UTC with the offset', () => {
    expect(new Date(localIsoToTs('2026-11-17T06:00', 3600)).toISOString()).toBe('2026-11-17T05:00:00.000Z');
  });

  it('keeps nulls (never fabricates) and reports missing variables', () => {
    const { marine, weather } = synth({ hours: 24, current: () => null });
    const f = mergeForecast(marine, weather);
    expect(f.hours).toHaveLength(24);
    expect(f.hours.every((h) => h.currentVelocity === null)).toBe(true);
    expect(f.missingVariables).toContain('currentVelocity');
    expect(f.missingVariables).toContain('visibility');
    expect(f.hours[0].visibility).toBeNull();
    expect(f.provenance.map((p) => p.sourceId)).toEqual(['open-meteo-marine', 'open-meteo-weather']);
  });

  it('works with only weather data (marine API down) and flags marine vars missing', () => {
    const { weather } = synth({ hours: 5 });
    const f = mergeForecast(null, weather);
    expect(f.hours[0].windSpeed).toBe(12);
    expect(f.hours[0].waveHeight).toBeNull();
    expect(f.missingVariables).toContain('waveHeight');
  });

  it('fetchForecast tolerates one API failing, throws when both fail', async () => {
    const { weather } = synth({ hours: 3 });
    const f1 = vi.fn(async (url: string) =>
      url.includes('marine') ? new Response(JSON.stringify({ error: true, reason: 'down' }), { status: 400 }) : new Response(JSON.stringify(weather)),
    );
    const r = await fetchForecast({ lat: 1, lon: 1 }, { fetchImpl: f1 as unknown as typeof fetch });
    expect(r.provenance).toHaveLength(1);
    const f2 = vi.fn(async () => new Response('x', { status: 500 }));
    await expect(fetchForecast({ lat: 1, lon: 1 }, { fetchImpl: f2 as unknown as typeof fetch })).rejects.toThrow();
  });

  it('finds the current hour index', () => {
    const { marine, weather } = synth({ hours: 24 });
    const f = mergeForecast(marine, weather);
    expect(currentHourIndex(f.hours, f.hours[5].ts + 1800000)).toBe(5);
    expect(currentHourIndex(f.hours, 0)).toBe(0);
  });
});
