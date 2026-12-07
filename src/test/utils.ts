import { vi } from 'vitest';
import { DEFAULT_STATE } from '../services/storage';
import type { PersistedState, Settings } from '../types/state';

export function makeState(partial: Partial<Omit<PersistedState, 'settings'>> & { settings?: Partial<Settings> } = {}): PersistedState {
  return {
    ...DEFAULT_STATE,
    ...partial,
    settings: { ...DEFAULT_STATE.settings, installGuideDismissed: true, ...partial.settings },
  };
}

export interface FakeUtteranceLike {
  text: string;
  lang: string;
  rate: number;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}

/** Instala un speechSynthesis falso. `spoken` guarda cada frase enviada. */
export function installFakeSpeech() {
  const spoken: FakeUtteranceLike[] = [];
  class FakeUtterance implements FakeUtteranceLike {
    text: string;
    lang = '';
    rate = 1;
    voice: unknown = null;
    onend: (() => void) | null = null;
    onstart: (() => void) | null = null;
    onerror: ((e: { error: string }) => void) | null = null;
    constructor(text: string) {
      this.text = text;
    }
  }
  const synth = {
    cancel: vi.fn(),
    speak: vi.fn((u: FakeUtteranceLike) => spoken.push(u)),
    getVoices: () =>
      [
        { name: 'Samantha', lang: 'en-US', localService: true },
        { name: 'Paulina', lang: 'es-MX', localService: true },
      ] as SpeechSynthesisVoice[],
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  return { spoken, synth };
}

export function setOnline(value: boolean) {
  Object.defineProperty(navigator, 'onLine', { value, configurable: true });
  window.dispatchEvent(new Event(value ? 'online' : 'offline'));
}
