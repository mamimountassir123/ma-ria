import { describe, expect, it } from 'vitest';
import { answer, detectIntent, targetDates } from '../src/assistant.ts';
import { synthForecast } from './fixtures.ts';

const now = Date.UTC(2026, 10, 17, 7); // Tue 17 Nov 2026 08:00 local
const calm = synthForecast({ hours: 168, start: '2026-11-17', wave: () => 0.5, wind: () => 10 });
const rough = synthForecast({ hours: 168, start: '2026-11-17', wave: () => 2.6, wind: () => 40, swellPeriod: () => 14 });
const deps = { now, getForecast: async (p: { id: string }) => (p.id === 'sale' ? calm : rough) };

describe('assistant', () => {
  it('detects intents in French and Arabic', () => {
    expect(detectIntent('Est-ce que la mer sera calme demain à Salé ?')).toBe('calm');
    expect(detectIntent('Quand sera la prochaine pleine mer ?')).toBe('tide');
    expect(detectIntent('Compare les conditions de Salé et Mohammedia')).toBe('compare');
    expect(detectIntent('Les conditions sont adaptées à la pêche depuis les rochers ?')).toBe('rock');
    expect(detectIntent('Quelle technique choisir ce week-end ?')).toBe('technique');
    expect(detectIntent('Quels poissons sont saisonniers ici ?')).toBe('species_season');
    expect(detectIntent('واش البحر غادي يكون هادئ غدا في سلا')).toBe('calm');
  });
  it('resolves tomorrow / weekend', () => {
    expect(targetDates('demain', now, 3600)).toEqual(['2026-11-18']);
    expect(targetDates('ce week-end', now, 3600)).toEqual(['2026-11-21', '2026-11-22']);
    expect(targetDates('', now, 3600)).toEqual(['2026-11-17']);
  });
  it('answers calm sea question from data, labelled as forecast + advice', async () => {
    const a = await answer('Est-ce que la mer sera calme demain à Salé ?', 'fr', deps);
    expect(a.parts[0].kind).toBe('forecast');
    expect(a.parts[0].text).toContain('0.5');
    expect(a.parts[1].text).toMatch(/calme/);
  });
  it('compares two places', async () => {
    const a = await answer('Compare Salé et Mohammedia demain', 'fr', deps);
    expect(a.places).toEqual(['sale', 'mohammedia']);
    expect(a.parts.at(-1)!.text).toContain('Salé');
  });
  it('rock fishing in rough sea → not recommended', async () => {
    const a = await answer('rock fishing demain à Mohammedia ?', 'fr', deps);
    expect(a.parts.some((p) => /Déconseillé/.test(p.text))).toBe(true);
  });
  it('next high tide', async () => {
    const a = await answer('prochaine pleine mer à Salé', 'fr', deps);
    expect(a.parts[0].kind).toBe('forecast');
    expect(a.parts[0].text).toMatch(/Pleine mer/);
  });
  it('never invents seasonal data', async () => {
    const a = await answer('Quels poissons sont saisonniers à Agadir ?', 'fr', deps);
    expect(a.parts[0].text).toMatch(/Aucune entrée/);
  });
  it('says it has no data instead of inventing when the source fails', async () => {
    const a = await answer('mer calme demain à Salé', 'ar', { now, getForecast: async () => { throw new Error('x'); } });
    expect(a.parts[0].text).toContain('لا أملك');
  });
  it('unknown place / question', async () => {
    expect((await answer('mer calme demain à Paris', 'fr', deps)).parts[0].text).toMatch(/Lieu non reconnu/);
    expect((await answer('bonjour', 'fr', deps)).intent).toBe('unknown');
  });
});
