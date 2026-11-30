import { describe, expect, it } from 'vitest';
import { buildLandWeatherUrl, fetchLandWeather, parseLandWeather, upcomingHours, weatherHints, type WeatherDay } from '../src/weather.ts';

// Réponse Open-Meteo réduite (fixture de test uniquement)
const RAW = {
  latitude: 33.6, longitude: -7.6, timezone: 'Africa/Casablanca', utc_offset_seconds: 3600,
  current: { time: '2026-11-25T10:00', temperature_2m: 19.4, apparent_temperature: 18.1, relative_humidity_2m: 71, precipitation: 0, weather_code: 2, wind_speed_10m: 14.2, wind_direction_10m: 315, wind_gusts_10m: 27.7, is_day: 1 },
  hourly: {
    time: ['2026-11-25T09:00', '2026-11-25T10:00', '2026-11-25T11:00'],
    temperature_2m: [18.5, 19.4, null],
    apparent_temperature: [17.0, 18.1, 19.0],
    relative_humidity_2m: [75, 71, 68],
    precipitation_probability: [10, 5, 0],
    precipitation: [0, 0, 0],
    weather_code: [3, 2, 1],
    wind_speed_10m: [12, 14.2, 15],
    wind_direction_10m: [310, 315, 320],
    wind_gusts_10m: [25, 27.7, 30],
    uv_index: [1.2, 2.5, 3.8],
    is_day: [1, 1, 1],
  },
  daily: {
    time: ['2026-11-25', '2026-11-26'],
    weather_code: [2, 95],
    temperature_2m_max: [21, 17],
    temperature_2m_min: [13, null],
    precipitation_sum: [0, 12.4],
    precipitation_probability_max: [10, 85],
    wind_speed_10m_max: [20, 45],
    wind_gusts_10m_max: [35, 72],
    wind_direction_10m_dominant: [315, 250],
    uv_index_max: [4.1, 2.0],
    sunrise: ['2026-11-25T07:36', '2026-11-26T07:37'],
    sunset: ['2026-11-25T17:16', null],
  },
};

describe('Météo générale (Open-Meteo Forecast)', () => {
  it('requests current, hourly and daily data in km/h for Casablanca time', () => {
    const u = new URL(buildLandWeatherUrl({ lat: 33.6, lon: -7.6 }));
    expect(u.host).toBe('api.open-meteo.com');
    expect(u.searchParams.get('current')).toContain('apparent_temperature');
    expect(u.searchParams.get('hourly')).toContain('uv_index');
    expect(u.searchParams.get('daily')).toContain('sunrise');
    expect(u.searchParams.get('wind_speed_unit')).toBe('kmh');
    expect(u.searchParams.get('timezone')).toBe('Africa/Casablanca');
  });

  it('parses values and keeps missing ones null (never invented)', () => {
    const w = parseLandWeather(RAW, '2026-11-25T09:05:00Z');
    expect(w.now?.temp).toBe(19.4);
    expect(w.now?.isDay).toBe(true);
    expect(w.hours).toHaveLength(3);
    expect(w.hours[2].temp).toBeNull();
    expect(w.hours[1].ts).toBe(Date.UTC(2026, 10, 25, 9, 0));
    expect(w.days[1].tempMin).toBeNull();
    expect(w.days[1].sunset).toBeNull();
    expect(w.days[0].sunrise).toBe('2026-11-25T07:36');
    expect(w.provenance[0].kind).toBe('model');
    expect(w.provenance[0].limitations).toContain('limitation.not_official_warning');
  });

  it('gives no hint when data is missing, and flags storm, gusts, rain, UV', () => {
    const empty: WeatherDay = { date: 'x', weatherCode: null, tempMax: null, tempMin: null, precipitationSum: null, rainChanceMax: null, windMax: null, gustMax: null, windDirection: null, uvMax: null, sunrise: null, sunset: null };
    expect(weatherHints(empty)).toEqual([]);
    const w = parseLandWeather(RAW);
    expect(weatherHints(w.days[0])).toEqual([]);
    expect(weatherHints(w.days[1])).toEqual(['storm', 'strong_gusts', 'rain_likely']);
    expect(weatherHints({ ...empty, uvMax: 9 })).toEqual(['uv_very_high']);
  });

  it('returns upcoming hours from the current hour', () => {
    const w = parseLandWeather(RAW);
    const at1030 = Date.UTC(2026, 10, 25, 9, 30); // 10:30 heure locale
    expect(upcomingHours(w, 24, at1030).map((h) => h.time)).toEqual(['2026-11-25T10:00', '2026-11-25T11:00']);
    expect(upcomingHours(w, 24, Date.UTC(2027, 0, 1))).toEqual([]);
  });

  it('surfaces HTTP errors instead of inventing data', async () => {
    const fail = (async () => new Response('x', { status: 503 })) as unknown as typeof fetch;
    await expect(fetchLandWeather({ lat: 33.6, lon: -7.6 }, { fetchImpl: fail })).rejects.toThrow('503');
    const ok = (async () => new Response(JSON.stringify(RAW), { status: 200 })) as unknown as typeof fetch;
    expect((await fetchLandWeather({ lat: 33.6, lon: -7.6 }, { fetchImpl: ok })).days).toHaveLength(2);
  });
});
