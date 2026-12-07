import { normalizeText } from './search';

export type SpeechLang = 'en-US' | 'es-MX';

export interface SpeakOptions {
  lang: SpeechLang;
  rate: number;
  preferredVoiceName?: string;
  onStart?: () => void;
  onEnd?: () => void;
  /** Motivo: 'no-tts', 'no-voice' o el código de error del navegador. */
  onError?: (reason: string) => void;
}

const synth = (): SpeechSynthesis | undefined =>
  (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis ?? undefined;

export function isTtsSupported(): boolean {
  return !!synth() && typeof (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance === 'function';
}

export function getAvailableVoices(): SpeechSynthesisVoice[] {
  try {
    return synth()?.getVoices() ?? [];
  } catch {
    return [];
  }
}

const normLang = (lang: string) => lang.replace('_', '-').toLowerCase();

// Prioridad: voz elegida en Ajustes → en-US/es-MX local → cualquier en/es local
// → en-US/es-MX en red → cualquier en/es.
export function selectBestVoice(
  voices: SpeechSynthesisVoice[],
  langPrefix: 'en' | 'es',
  preferredName?: string,
): SpeechSynthesisVoice | undefined {
  if (!voices.length) return undefined;
  if (preferredName) {
    const chosen = voices.find((v) => v.name === preferredName);
    if (chosen) return chosen;
  }
  const primary = langPrefix === 'en' ? 'en-us' : 'es-mx';
  const sameFamily = voices.filter((v) => normLang(v.lang).startsWith(langPrefix));
  return (
    sameFamily.find((v) => normLang(v.lang) === primary && v.localService) ??
    sameFamily.find((v) => v.localService) ??
    sameFamily.find((v) => normLang(v.lang) === primary) ??
    sameFamily[0]
  );
}

const INTENTIONAL_ERRORS = new Set(['interrupted', 'canceled']);

export function speakText(text: string, opts: SpeakOptions): void {
  const s = synth();
  if (!s || !isTtsSupported()) {
    opts.onError?.('no-tts');
    return;
  }
  const langPrefix = opts.lang.startsWith('en') ? 'en' : 'es';
  const voices = getAvailableVoices();
  const firstVoice = selectBestVoice(voices, langPrefix, opts.preferredVoiceName);

  const attempt = (voice: SpeechSynthesisVoice | undefined, isRetry: boolean) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = opts.lang;
    utterance.rate = opts.rate;
    if (voice) utterance.voice = voice;
    utterance.onstart = () => opts.onStart?.();
    utterance.onend = () => opts.onEnd?.();
    utterance.onerror = (event: { error: string }) => {
      if (INTENTIONAL_ERRORS.has(event.error)) return;
      if (!isRetry) {
        // Algunas voces de red fallan sin internet: probamos otra voz local del mismo idioma.
        const alternate = voices.find(
          (v) => v !== voice && v.localService && normLang(v.lang).startsWith(langPrefix),
        );
        if (alternate) {
          attempt(alternate, true);
          return;
        }
      }
      opts.onError?.(voices.length && !voice ? 'no-voice' : event.error);
    };
    s.speak(utterance);
  };

  s.cancel();
  attempt(firstVoice, false);
}

/** Igual que speakText pero como promesa (útil para el Modo Escucha). */
export function speakAsync(text: string, opts: Omit<SpeakOptions, 'onEnd' | 'onError'>): Promise<void> {
  return new Promise((resolve, reject) => {
    speakText(text, { ...opts, onEnd: resolve, onError: (reason) => reject(new Error(reason)) });
  });
}

export function stopSpeaking(): void {
  try {
    synth()?.cancel();
  } catch {
    /* sin soporte: nada que detener */
  }
}

export function hasVoiceFor(langPrefix: 'en' | 'es'): boolean {
  return getAvailableVoices().some((v) => normLang(v.lang).startsWith(langPrefix));
}

export interface VoiceTestResult {
  enOk: boolean;
  esOk: boolean;
  hasLocalEn: boolean;
  hasLocalEs: boolean;
}

function testOne(text: string, lang: SpeechLang, voiceName?: string, timeoutMs = 6000): Promise<boolean> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    speakText(text, {
      lang,
      rate: 1,
      preferredVoiceName: voiceName,
      onStart: () => setTimeout(() => finish(true), 1500),
      onEnd: () => finish(true),
      onError: () => finish(false),
    });
  });
}

/** Reproduce una frase en inglés y otra en español y reporta si funcionaron. */
export async function testVoices(opts: { voiceEn?: string; voiceEs?: string } = {}): Promise<VoiceTestResult> {
  const voices = getAvailableVoices();
  const hasLocalEn = voices.some((v) => v.localService && normLang(v.lang).startsWith('en'));
  const hasLocalEs = voices.some((v) => v.localService && normLang(v.lang).startsWith('es'));
  if (!isTtsSupported()) return { enOk: false, esOk: false, hasLocalEn, hasLocalEs };
  const enOk = await testOne('Hello! This is your English voice.', 'en-US', opts.voiceEn);
  const esOk = await testOne('Hola, esta es tu voz en español.', 'es-MX', opts.voiceEs);
  return { enOk, esOk, hasLocalEn, hasLocalEs };
}

// ───────────── Reconocimiento de voz (solo con internet) ─────────────

interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type RecognitionCtor = new () => RecognitionLike;

const recognitionCtor = (): RecognitionCtor | undefined => {
  const g = globalThis as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return g.SpeechRecognition ?? g.webkitSpeechRecognition;
};

export function isSpeechRecognitionSupported(): boolean {
  return typeof recognitionCtor() === 'function';
}

const RECOGNITION_ERRORS: Record<string, string> = {
  'not-allowed': 'No hay permiso para usar el micrófono.',
  'service-not-allowed': 'No hay permiso para usar el micrófono.',
  network: 'Se necesita internet para reconocer tu voz.',
  'no-speech': 'No escuché nada. Intenta de nuevo.',
  'audio-capture': 'No se encontró el micrófono.',
};

export function startSpeechRecognition(opts: {
  lang: SpeechLang;
  onResult: (transcript: string) => void;
  onError: (msgEs: string) => void;
  onEnd?: () => void;
}): () => void {
  const Ctor = recognitionCtor();
  if (!Ctor) {
    opts.onError('Tu navegador no permite reconocer voz.');
    return () => {};
  }
  stopSpeaking();
  const recognition = new Ctor();
  recognition.lang = opts.lang;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;
  recognition.onresult = (event) => {
    const transcript = event.results[0]?.[0]?.transcript ?? '';
    opts.onResult(transcript);
  };
  recognition.onerror = (event) => {
    if (event.error === 'aborted') return;
    opts.onError(RECOGNITION_ERRORS[event.error] ?? 'No se pudo reconocer la voz.');
  };
  recognition.onend = () => opts.onEnd?.();
  try {
    recognition.start();
  } catch {
    opts.onError('No se pudo iniciar el micrófono.');
  }
  return () => {
    try {
      recognition.abort();
    } catch {
      /* ya terminó */
    }
  };
}

export function scoreSpokenMatch(
  expectedEnglish: string,
  spokenTranscript: string,
): { ratio: number; matchedWords: string[]; missingWords: string[] } {
  const expected = Array.from(new Set(normalizeText(expectedEnglish).split(' ').filter(Boolean)));
  const spoken = new Set(normalizeText(spokenTranscript).split(' ').filter(Boolean));
  const matchedWords = expected.filter((w) => spoken.has(w));
  const missingWords = expected.filter((w) => !spoken.has(w));
  return { ratio: expected.length ? matchedWords.length / expected.length : 0, matchedWords, missingWords };
}
