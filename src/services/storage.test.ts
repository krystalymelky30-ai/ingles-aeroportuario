import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_STATE, STORAGE_KEY, loadState, saveState } from './storage';
import type { PersistedState } from '../types/state';

const sample: PersistedState = {
  ...DEFAULT_STATE,
  favoriteIds: ['arr-comfort-ac'],
  practiceIds: ['emg-traffic'],
  completedRoleplayIds: ['rp-1'],
  customPhrases: [
    {
      id: 'custom-1',
      source: 'custom',
      spanish: '¿Quiere música?',
      formal: { text: 'Would you like some music?', phoneticEs: '' },
      createdAt: '2026-12-06T00:00:00.000Z',
    },
  ],
  settings: { ...DEFAULT_STATE.settings, theme: 'light', textScale: 'large' },
};

describe('storage', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('returns DEFAULT_STATE when storage is empty', () => {
    expect(loadState()).toEqual(DEFAULT_STATE);
  });

  it('round-trips saved state', () => {
    expect(saveState(sample)).toBe(true);
    expect(loadState()).toEqual(sample);
  });

  it('falls back to defaults on corrupt JSON', () => {
    localStorage.setItem(STORAGE_KEY, '{broken');
    expect(loadState()).toEqual(DEFAULT_STATE);
  });

  it('falls back to defaults on wrong version', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...sample, version: 99 }));
    expect(loadState()).toEqual(DEFAULT_STATE);
  });

  it('merges partial settings onto defaults', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...sample, settings: { theme: 'light' } }));
    const loaded = loadState();
    expect(loaded.settings.theme).toBe('light');
    expect(loaded.settings.geminiModel).toBe(DEFAULT_STATE.settings.geminiModel);
    expect(loaded.settings.slowRate).toBe(0.7);
  });

  it('drops malformed custom phrases but keeps valid ones', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...sample, customPhrases: [...sample.customPhrases, { id: 'bad' }] }),
    );
    expect(loadState().customPhrases).toEqual(sample.customPhrases);
  });

  it('returns false without throwing when setItem fails (quota)', () => {
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(saveState(sample)).toBe(false);
    vi.restoreAllMocks();
  });
});
