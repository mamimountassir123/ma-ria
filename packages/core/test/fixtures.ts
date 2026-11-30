/**
 * TEST FIXTURES ONLY — synthetic responses shaped exactly like Open-Meteo JSON.
 * Never used by the application at runtime.
 */
import type { OpenMeteoRaw } from '../src/openMeteo.ts';
import { mergeForecast } from '../src/openMeteo.ts';
import type { MarineForecast } from '../src/types.ts';

export interface SynthOpts {
  start?: string; // local date YYYY-MM-DD
  hours?: number;
  offset?: number; // utc offset seconds
  wave?: (i: number) => number | null;
  swellPeriod?: (i: number) => number | null;
  wind?: (i: number) => number | null;
  gust?: (i: number) => number | null;
  seaLevel?: (i: number) => number | null;
  current?: (i: number) => number | null;
  code?: (i: number) => number | null;
  pressure?: (i: number) => number | null;
  sst?: (i: number) => number | null;
}

export function times(start: string, n: number): string[] {
  const [y, m, d] = start.split('-').map(Number);
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const t = new Date(Date.UTC(y, m - 1, d, i));
    out.push(t.toISOString().slice(0, 16));
  }
  return out;
}

export function synth(o: SynthOpts = {}): { marine: OpenMeteoRaw; weather: OpenMeteoRaw } {
  const n = o.hours ?? 168;
  const tt = times(o.start ?? '2026-11-17', n);
  const arr = (f?: (i: number) => number | null, def: number | null = null) => tt.map((_, i) => (f ? f(i) : def));
  const base = { latitude: 34.05, longitude: -6.83, utc_offset_seconds: o.offset ?? 3600, timezone: 'Africa/Casablanca' };
  return {
    marine: {
      ...base,
      hourly: {
        time: tt,
        wave_height: arr(o.wave, 0.6),
        wave_direction: arr(undefined, 300),
        wave_period: arr(o.swellPeriod, 9),
        swell_wave_height: arr(o.wave, 0.6),
        swell_wave_direction: arr(undefined, 300),
        swell_wave_period: arr(o.swellPeriod, 9),
        wind_wave_height: arr(undefined, 0.2),
        wind_wave_period: arr(undefined, 3),
        sea_level_height_msl: arr(o.seaLevel ?? ((i) => 1.2 * Math.sin((2 * Math.PI * i) / 12.42))),
        ocean_current_velocity: arr(o.current, 0.5),
        ocean_current_direction: arr(undefined, 200),
        sea_surface_temperature: arr(o.sst, 19),
      },
    },
    weather: {
      ...base,
      hourly: {
        time: tt,
        wind_speed_10m: arr(o.wind, 12),
        wind_direction_10m: arr(undefined, 330),
        wind_gusts_10m: arr(o.gust, 20),
        pressure_msl: arr(o.pressure, 1018),
        weather_code: arr(o.code, 1),
        temperature_2m: arr(undefined, 20),
        precipitation: arr(undefined, 0),
      },
    },
  };
}

export function synthForecast(o: SynthOpts = {}): MarineForecast {
  const { marine, weather } = synth(o);
  return mergeForecast(marine, weather, '2026-11-17T00:00:00Z');
}
