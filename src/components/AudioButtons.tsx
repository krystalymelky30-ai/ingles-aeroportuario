import { Snail, Volume2 } from 'lucide-react';
import { useSpeech } from '../hooks/useSpeech';
import type { SpeechLang } from '../services/speech';
import { useUi } from './UiContext';

interface AudioButtonsProps {
  text: string;
  /** Para lectores de pantalla: "formal", "nativo", etc. */
  label: string;
  lang?: SpeechLang;
  /** Muestra solo el botón normal. */
  compact?: boolean;
}

const ERROR_TEXT: Record<string, string> = {
  'no-tts': 'Este navegador no puede reproducir voz.',
  'no-voice': 'No hay voz instalada para este idioma.',
};

export function AudioButtons({ text, label, lang = 'en-US', compact }: AudioButtonsProps) {
  const { speak, stop, speakingKey, lastError } = useSpeech();
  const { openSettings } = useUi();
  const normalKey = `${lang}:${text}:normal`;
  const slowKey = `${lang}:${text}:slow`;

  const play = (slow: boolean) => {
    const key = slow ? slowKey : normalKey;
    if (speakingKey === key) {
      stop();
      return;
    }
    speak(text, { lang, slow, key });
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="audio-btn"
          data-active={speakingKey === normalKey}
          aria-label={`Escuchar ${label} normal`}
          onClick={() => play(false)}
        >
          <Volume2 size={16} aria-hidden /> 1x
        </button>
        {!compact && (
          <button
            type="button"
            className="audio-btn"
            data-active={speakingKey === slowKey}
            aria-label={`Escuchar ${label} lento`}
            onClick={() => play(true)}
          >
            <Snail size={16} aria-hidden /> 0.7x
          </button>
        )}
      </div>
      {lastError && (
        <p className="text-xs" style={{ color: 'var(--warning)' }} role="status">
          {ERROR_TEXT[lastError] ?? 'No se pudo reproducir el audio.'}{' '}
          <button type="button" className="underline font-semibold" onClick={openSettings}>
            Probar voces
          </button>
        </p>
      )}
    </div>
  );
}
