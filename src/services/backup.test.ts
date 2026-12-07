import { describe, expect, it } from 'vitest';
import { exportStateToJson, getBackupFilename, parseBackupJson } from './backup';
import { DEFAULT_STATE } from './storage';
import type { PersistedState } from '../types/state';

const state: PersistedState = {
  ...DEFAULT_STATE,
  favoriteIds: ['a', 'b'],
  settings: { ...DEFAULT_STATE.settings, textScale: 'xlarge' },
};

describe('backup', () => {
  it('builds a dated filename', () => {
    expect(getBackupFilename(new Date(2026, 11, 6))).toBe('transfer-english-respaldo-2026-12-06.json');
  });

  it('round-trips export and import', () => {
    const result = parseBackupJson(exportStateToJson(state));
    expect(result).toEqual({ ok: true, state });
  });

  it('rejects invalid JSON with a Spanish message', () => {
    const result = parseBackupJson('not json');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errorEs).toMatch(/archivo/i);
  });

  it('rejects missing fields', () => {
    const result = parseBackupJson(JSON.stringify({ version: 1 }));
    expect(result.ok).toBe(false);
  });

  it('rejects another version', () => {
    const result = parseBackupJson(JSON.stringify({ ...state, version: 2 }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errorEs).toMatch(/versi/i);
  });
});
