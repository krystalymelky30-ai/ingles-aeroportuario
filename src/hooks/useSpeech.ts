import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppState } from './useAppState';
import {
  getAvailableVoices,
  isSpeechRecognitionSupported,
  isTtsSupported,
  speakText,
  startSpeechRecognition,
  stopSpeaking,
  type SpeechLang,
} from '../services/speech';

export interface SpeakRequest {
  lang: SpeechLang;
  slow?: boolean;
  /** Identifica qué botón está sonando (para resaltarlo). */
  key?: string;
}

export function useSpeech() {
  const { state } = useAppState();
  const { normalRate, slowRate, voiceEn, voiceEs } = state.settings;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(getAvailableVoices);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const stopListeningRef = useRef<(() => void) | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const synth = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
    const refresh = () => setVoices(getAvailableVoices());
    synth?.addEventListener?.('voiceschanged', refresh);
    return () => {
      mounted.current = false;
      synth?.removeEventListener?.('voiceschanged', refresh);
      stopListeningRef.current?.();
      stopSpeaking();
    };
  }, []);

  const speak = useCallback(
    (text: string, req: SpeakRequest) => {
      // iOS a veces entrega las voces hasta el primer toque.
      if (!voices.length) setVoices(getAvailableVoices());
      const key = req.key ?? `${req.lang}:${text}`;
      setLastError(null);
      setSpeakingKey(key);
      speakText(text, {
        lang: req.lang,
        rate: req.slow ? slowRate : normalRate,
        preferredVoiceName: req.lang === 'en-US' ? voiceEn : voiceEs,
        onEnd: () => mounted.current && setSpeakingKey((k) => (k === key ? null : k)),
        onError: (reason) => {
          if (!mounted.current) return;
          setSpeakingKey((k) => (k === key ? null : k));
          setLastError(reason);
        },
      });
    },
    [voices.length, normalRate, slowRate, voiceEn, voiceEs],
  );

  const stop = useCallback(() => {
    stopSpeaking();
    setSpeakingKey(null);
  }, []);

  const startListening = useCallback(
    (lang: SpeechLang, onResult: (transcript: string) => void, onError: (msgEs: string) => void) => {
      stopListeningRef.current?.();
      setListening(true);
      stopListeningRef.current = startSpeechRecognition({
        lang,
        onResult,
        onError: (msg) => {
          if (!mounted.current) return;
          setListening(false);
          onError(msg);
        },
        onEnd: () => mounted.current && setListening(false),
      });
    },
    [],
  );

  const stopListening = useCallback(() => {
    stopListeningRef.current?.();
    stopListeningRef.current = null;
    setListening(false);
  }, []);

  return {
    ttsSupported: isTtsSupported(),
    sttSupported: isSpeechRecognitionSupported(),
    voices,
    isSpeaking: speakingKey !== null,
    speakingKey,
    lastError,
    listening,
    speak,
    stop,
    startListening,
    stopListening,
  };
}
