import type { CustomPhrase, EnglishVariant, PassengerReply } from '../types/content';
import type { PersistedState, Settings } from '../types/state';

export const STORAGE_KEY = 'transfer-english:v1';

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  textScale: 'normal',
  normalRate: 1.0,
  slowRate: 0.7,
  geminiModel: 'gemini-2.5-flash',
  installGuideDismissed: false,
};

export const DEFAULT_STATE: PersistedState = {
  version: 1,
  favoriteIds: [],
  practiceIds: [],
  completedRoleplayIds: [],
  customPhrases: [],
  settings: DEFAULT_SETTINGS,
};

type ValidationResult = { ok: true; state: PersistedState } | { ok: false; reason: 'shape' | 'version' };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const isVariant = (value: unknown): value is EnglishVariant =>
  isObject(value) && typeof value.text === 'string' && typeof value.phoneticEs === 'string';

const isReply = (value: unknown): value is PassengerReply =>
  isObject(value) &&
  typeof value.id === 'string' &&
  typeof value.intentEs === 'string' &&
  isVariant(value.formal) &&
  isVariant(value.native) &&
  typeof value.driverFollowUpEs === 'string' &&
  isVariant(value.driverFollowUpFormal) &&
  isVariant(value.driverFollowUpNative);

export function isCustomPhrase(value: unknown): value is CustomPhrase {
  if (!isObject(value)) return false;
  if (typeof value.id !== 'string' || typeof value.spanish !== 'string') return false;
  if (value.source !== 'custom' && value.source !== 'ai') return false;
  if (!isVariant(value.formal) || typeof value.createdAt !== 'string') return false;
  if (value.native !== undefined && !isVariant(value.native)) return false;
  if (value.situationEs !== undefined && typeof value.situationEs !== 'string') return false;
  if (value.notesEs !== undefined && typeof value.notesEs !== 'string') return false;
  if (value.passengerReplies !== undefined) {
    if (!Array.isArray(value.passengerReplies) || !value.passengerReplies.every(isReply)) return false;
  }
  return true;
}

function sanitizeSettings(raw: unknown): Settings {
  const input = isObject(raw) ? raw : {};
  const settings: Settings = { ...DEFAULT_SETTINGS };
  if (input.theme === 'light' || input.theme === 'dark') settings.theme = input.theme;
  if (input.textScale === 'normal' || input.textScale === 'large' || input.textScale === 'xlarge') {
    settings.textScale = input.textScale;
  }
  if (typeof input.normalRate === 'number' && input.normalRate >= 0.3 && input.normalRate <= 2) {
    settings.normalRate = input.normalRate;
  }
  if (typeof input.slowRate === 'number' && input.slowRate >= 0.3 && input.slowRate <= 2) {
    settings.slowRate = input.slowRate;
  }
  if (typeof input.voiceEn === 'string' && input.voiceEn) settings.voiceEn = input.voiceEn;
  if (typeof input.voiceEs === 'string' && input.voiceEs) settings.voiceEs = input.voiceEs;
  if (typeof input.geminiApiKey === 'string' && input.geminiApiKey) settings.geminiApiKey = input.geminiApiKey;
  if (typeof input.geminiModel === 'string' && input.geminiModel.trim()) settings.geminiModel = input.geminiModel.trim();
  if (typeof input.installGuideDismissed === 'boolean') settings.installGuideDismissed = input.installGuideDismissed;
  return settings;
}

/** Valida datos desconocidos (localStorage o archivo de respaldo) y devuelve un estado seguro. */
export function validatePersistedState(raw: unknown): ValidationResult {
  if (!isObject(raw)) return { ok: false, reason: 'shape' };
  if (raw.version !== 1) return { ok: false, reason: 'version' };
  if (
    !isStringArray(raw.favoriteIds) ||
    !isStringArray(raw.practiceIds) ||
    !isStringArray(raw.completedRoleplayIds) ||
    !Array.isArray(raw.customPhrases)
  ) {
    return { ok: false, reason: 'shape' };
  }
  return {
    ok: true,
    state: {
      version: 1,
      favoriteIds: [...raw.favoriteIds],
      practiceIds: [...raw.practiceIds],
      completedRoleplayIds: [...raw.completedRoleplayIds],
      customPhrases: raw.customPhrases.filter(isCustomPhrase),
      settings: sanitizeSettings(raw.settings),
    },
  };
}

export function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const result = validatePersistedState(JSON.parse(raw));
    return result.ok ? result.state : DEFAULT_STATE;
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveState(state: PersistedState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/** Pide al navegador que no borre los datos (sobre todo en iPhone). */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.persist) return false;
    if (navigator.storage.persisted && (await navigator.storage.persisted())) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
