import { describe, expect, it } from 'vitest';
import { normalizeText, searchPhrases } from './search';
import { CURATED_PHRASES } from '../data/phrases';
import { LIFELINE_PHRASES } from '../data/lifelines';
import type { CustomPhrase } from '../types/content';

const custom: CustomPhrase = {
  id: 'custom-musica',
  source: 'custom',
  spanish: '¿Quiere que ponga música de mariachi?',
  formal: { text: 'Would you like some mariachi music?', phoneticEs: '' },
  createdAt: '2026-12-06T00:00:00.000Z',
};

const corpus = { cards: CURATED_PHRASES, lifelines: LIFELINE_PHRASES, customPhrases: [custom] };
const ids = (query: string) => searchPhrases(query, corpus).map((r) => r.id);

describe('normalizeText', () => {
  it('removes accents, case, punctuation and extra spaces', () => {
    expect(normalizeText('  ¿Dónde   está el BAÑO?? ')).toBe('donde esta el bano');
    expect(normalizeText('A/C')).toBe('ac');
  });
});

describe('searchPhrases', () => {
  it('returns [] for empty queries', () => {
    expect(searchPhrases('', corpus)).toEqual([]);
    expect(searchPhrases('   ', corpus)).toEqual([]);
  });

  it('matches accent-less, misspelled Spanish with punctuation', () => {
    expect(ids('¿Donde esta el banio??')[0]).toBe('emg-stops-bathroom');
  });

  it('expands Spanish synonyms', () => {
    expect(ids('clima')[0]).toBe('arr-comfort-ac');
    expect(ids('A/C')[0]).toBe('arr-comfort-ac');
    expect(ids('propina')).toContain('arr-hotel-arrival');
  });

  it('tolerates one-letter typos', () => {
    expect(ids('trafco')[0]).toBe('emg-traffic');
    expect(ids('eqipaje')[0]).toBe('arr-luggage-help');
  });

  it('finds lifelines and custom phrases', () => {
    const lifeline = searchPhrases('repetir despacio', corpus)[0];
    expect(lifeline).toMatchObject({ kind: 'lifeline', id: 'll-repeat-slowly' });
    const own = searchPhrases('mariachi', corpus)[0];
    expect(own).toMatchObject({ kind: 'custom', id: 'custom-musica' });
  });

  it('finds by English text too', () => {
    expect(ids('seaweed')[0]).toBe('dep-vacation-chat');
  });

  it('sorts by descending score', () => {
    const scores = searchPhrases('cuanto falta', corpus).map((r) => r.score);
    expect(scores.length).toBeGreaterThan(0);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
  });

  it('runs fast', () => {
    const start = performance.now();
    for (let i = 0; i < 20; i++) searchPhrases('cuanto falta para tulum', corpus);
    expect((performance.now() - start) / 20).toBeLessThan(10);
  });
});
