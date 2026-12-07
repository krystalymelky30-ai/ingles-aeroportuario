import { Volume2 } from 'lucide-react';
import { LIFELINE_PHRASES } from '../data/lifelines';
import { useSpeech } from '../hooks/useSpeech';
import { AudioButtons } from './AudioButtons';
import { Modal } from './Modal';

export function LifelineSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="🆘 Salvavidas">
      <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
        Toca una frase y la app la dice en inglés al instante.
      </p>
      <ul className="flex flex-col gap-3">
        {LIFELINE_PHRASES.map((item) => (
          <LifelineItem key={item.id} id={item.id} />
        ))}
      </ul>
    </Modal>
  );
}

function LifelineItem({ id }: { id: string }) {
  const item = LIFELINE_PHRASES.find((l) => l.id === id)!;
  const { speak } = useSpeech();
  return (
    <li className="surface p-3">
      <button
        type="button"
        className="w-full text-left"
        aria-label={`Decir: ${item.english.text}`}
        onClick={() => speak(item.english.text, { lang: 'en-US', key: `${item.id}:tap` })}
      >
        <span className="block text-sm" style={{ color: 'var(--text-muted)' }}>
          {item.spanish}
        </span>
        <span className="flex items-start gap-2 mt-1">
          <Volume2 size={22} className="shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} aria-hidden />
          <span lang="en" className="text-lg font-bold leading-snug">
            {item.english.text}
          </span>
        </span>
        <span className="block italic mt-1" style={{ color: 'var(--text-secondary)' }}>
          🗣 {item.english.phoneticEs}
        </span>
      </button>
      <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
        {item.whenToUseEs}
      </p>
      <div className="mt-2">
        <AudioButtons text={item.english.text} label={item.spanish} />
      </div>
    </li>
  );
}
