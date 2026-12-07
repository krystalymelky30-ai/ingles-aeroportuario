import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isTtsSupported, scoreSpokenMatch, selectBestVoice, speakText } from './speech';

const voice = (name: string, lang: string, localService: boolean) =>
  ({ name, lang, localService, default: false, voiceURI: name }) as SpeechSynthesisVoice;

const networkUS = voice('Google US English', 'en-US', false);
const localUS = voice('Samantha', 'en-US', true);
const localUS2 = voice('Alex', 'en-US', true);
const localGB = voice('Daniel', 'en-GB', true);
const localMX = voice('Paulina', 'es-MX', true);

class FakeUtterance {
  text: string;
  lang = '';
  rate = 1;
  voice: SpeechSynthesisVoice | null = null;
  onend: (() => void) | null = null;
  onstart: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}

let spoken: FakeUtterance[];
let synth: { cancel: ReturnType<typeof vi.fn>; speak: ReturnType<typeof vi.fn>; getVoices: () => SpeechSynthesisVoice[] };

function installSynth(voices: SpeechSynthesisVoice[]) {
  spoken = [];
  synth = {
    cancel: vi.fn(),
    speak: vi.fn((u: FakeUtterance) => spoken.push(u)),
    getVoices: () => voices,
  };
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
}

describe('selectBestVoice', () => {
  it('prefers the explicitly chosen voice', () => {
    expect(selectBestVoice([networkUS, localUS, localUS2], 'en', 'Alex')).toBe(localUS2);
  });

  it('prefers local en-US over network en-US', () => {
    expect(selectBestVoice([networkUS, localUS], 'en')).toBe(localUS);
  });

  it('falls back to any local en-* voice before network en-US', () => {
    expect(selectBestVoice([networkUS, localGB], 'en')).toBe(localGB);
  });

  it('handles Android style lang codes and Spanish', () => {
    const androidMx = voice('es-mx-x-local', 'es_MX', true);
    expect(selectBestVoice([localUS, androidMx], 'es')).toBe(androidMx);
    expect(selectBestVoice([localUS, localMX], 'es')).toBe(localMX);
  });

  it('returns undefined for an empty list', () => {
    expect(selectBestVoice([], 'en')).toBeUndefined();
  });
});

describe('speakText', () => {
  beforeEach(() => installSynth([networkUS, localUS, localUS2, localMX]));
  afterEach(() => vi.unstubAllGlobals());

  it('cancels current speech before speaking and applies rate and lang', () => {
    speakText('Hello', { lang: 'en-US', rate: 0.7 });
    expect(synth.cancel).toHaveBeenCalled();
    expect(synth.cancel.mock.invocationCallOrder[0]).toBeLessThan(synth.speak.mock.invocationCallOrder[0]);
    expect(spoken[0]).toMatchObject({ text: 'Hello', lang: 'en-US', rate: 0.7 });
    expect(spoken[0].voice).toBe(localUS);
  });

  it('calls onEnd when finished', () => {
    const onEnd = vi.fn();
    speakText('Hello', { lang: 'en-US', rate: 1, onEnd });
    spoken[0].onend?.();
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it('retries once with another local voice, then reports the error', () => {
    const onError = vi.fn();
    speakText('Hello', { lang: 'en-US', rate: 1, onError });
    spoken[0].onerror?.({ error: 'synthesis-failed' });
    expect(spoken).toHaveLength(2);
    expect(spoken[1].voice).toBe(localUS2);
    spoken[1].onerror?.({ error: 'synthesis-failed' });
    expect(spoken).toHaveLength(2);
    expect(onError).toHaveBeenCalledOnce();
  });

  it('ignores intentional interruptions', () => {
    const onError = vi.fn();
    speakText('Hello', { lang: 'en-US', rate: 1, onError });
    spoken[0].onerror?.({ error: 'interrupted' });
    expect(onError).not.toHaveBeenCalled();
    expect(spoken).toHaveLength(1);
  });
});

describe('without speech APIs', () => {
  beforeEach(() => {
    vi.stubGlobal('speechSynthesis', undefined);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('reports unsupported and calls onError instead of throwing', () => {
    expect(isTtsSupported()).toBe(false);
    const onError = vi.fn();
    expect(() => speakText('Hello', { lang: 'en-US', rate: 1, onError })).not.toThrow();
    expect(onError).toHaveBeenCalledWith('no-tts');
  });
});

describe('scoreSpokenMatch', () => {
  it('scores matching words ignoring case and punctuation', () => {
    const result = scoreSpokenMatch('Could you turn up the A/C?', 'could you turn up the ac');
    expect(result.ratio).toBeGreaterThanOrEqual(0.8);
    expect(result.missingWords).toEqual([]);
  });

  it('lists missing words', () => {
    const result = scoreSpokenMatch('Welcome to Cancún', 'welcome');
    expect(result.matchedWords).toEqual(['welcome']);
    expect(result.missingWords).toEqual(['to', 'cancun']);
    expect(result.ratio).toBeCloseTo(1 / 3);
  });
});
