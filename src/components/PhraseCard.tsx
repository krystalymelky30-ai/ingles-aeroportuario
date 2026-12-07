import { useState } from 'react';
import { ChevronDown, ChevronUp, Lightbulb, Repeat, Sparkles, Star, Trash2, User } from 'lucide-react';
import type { CustomPhrase, EnglishVariant, PassengerReply, PhraseCard as PhraseCardData } from '../types/content';
import { useAppState } from '../hooks/useAppState';
import { AudioButtons } from './AudioButtons';

type AnyPhrase = PhraseCardData | CustomPhrase;

const isCustom = (p: AnyPhrase): p is CustomPhrase => 'source' in p;

export function AiBadge() {
  return (
    <span className="badge" style={{ backgroundColor: 'rgba(245, 158, 11, 0.18)', color: 'var(--warning)' }}>
      <Sparkles size={12} aria-hidden /> Generada por IA — verifica
    </span>
  );
}

export function VariantBlock({
  kind,
  variant,
  label,
}: {
  kind: 'formal' | 'native';
  variant: EnglishVariant;
  label?: string;
}) {
  const title = label ?? (kind === 'formal' ? 'Estudiado / Formal' : 'Nativo / Natural');
  return (
    <div className={`${kind === 'formal' ? 'variant-formal' : 'variant-native'} p-3`}>
      <p
        className="text-xs font-bold uppercase tracking-wide"
        style={{ color: kind === 'formal' ? 'var(--accent)' : 'var(--success)' }}
      >
        {title}
      </p>
      <p lang="en" className="text-lg font-semibold leading-snug mt-1">
        {variant.text}
      </p>
      {variant.phoneticEs && (
        <p className="italic mt-1" style={{ color: 'var(--text-secondary)' }}>
          🗣 {variant.phoneticEs}
        </p>
      )}
      <div className="mt-2">
        <AudioButtons text={variant.text} label={kind === 'formal' ? 'formal' : 'nativo'} />
      </div>
    </div>
  );
}

function ReplyItem({ reply }: { reply: PassengerReply }) {
  return (
    <li className="surface p-3 flex flex-col gap-2">
      <p className="font-bold flex items-center gap-1">
        <User size={16} aria-hidden /> {reply.intentEs}
      </p>
      <VariantBlock kind="formal" variant={reply.formal} label="Pasajero · formal" />
      <VariantBlock kind="native" variant={reply.native} label="Pasajero · rápido / nativo" />
      <p className="font-semibold mt-1">Tú respondes: {reply.driverFollowUpEs}</p>
      <VariantBlock kind="formal" variant={reply.driverFollowUpFormal} label="Tú · formal" />
      <VariantBlock kind="native" variant={reply.driverFollowUpNative} label="Tú · nativo" />
    </li>
  );
}

interface PhraseCardProps {
  phrase: AnyPhrase;
  onDelete?: (id: string) => void;
}

export function PhraseCard({ phrase, onDelete }: PhraseCardProps) {
  const { state, toggleFavorite, togglePractice } = useAppState();
  const [showReplies, setShowReplies] = useState(false);
  const custom = isCustom(phrase);
  const favorite = state.favoriteIds.includes(phrase.id);
  const practice = state.practiceIds.includes(phrase.id);
  const replies = phrase.passengerReplies ?? [];
  const tip = custom ? phrase.notesEs : phrase.culturalTipEs;
  const title = phrase.situationEs || (custom ? 'Frase propia' : '');

  return (
    <article className="surface p-3 flex flex-col gap-3" aria-label={phrase.situationEs || phrase.spanish}>
      <header className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="font-bold leading-tight">{title}</h3>
          {custom && (
            <div className="flex flex-wrap gap-1 mt-1">
              {phrase.source === 'ai' ? (
                <AiBadge />
              ) : (
                <span className="badge" style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}>
                  Frase propia
                </span>
              )}
            </div>
          )}
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-pressed={favorite}
          aria-label={favorite ? 'Quitar de favoritas' : 'Marcar como favorita'}
          onClick={() => toggleFavorite(phrase.id)}
        >
          <Star size={22} fill={favorite ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-pressed={practice}
          aria-label={practice ? 'Quitar de repasar más' : 'Repasar más'}
          onClick={() => togglePractice(phrase.id)}
        >
          <Repeat size={22} />
        </button>
        {onDelete && (
          <button type="button" className="icon-btn" aria-label="Borrar frase propia" onClick={() => onDelete(phrase.id)}>
            <Trash2 size={22} />
          </button>
        )}
      </header>

      <p className="text-base" style={{ color: 'var(--text-secondary)' }}>
        “{phrase.spanish}”
      </p>

      <VariantBlock kind="formal" variant={phrase.formal} />
      {phrase.native && <VariantBlock kind="native" variant={phrase.native} />}

      {tip && (
        <p className="text-sm flex gap-2" style={{ color: 'var(--text-secondary)' }}>
          <Lightbulb size={18} className="shrink-0" style={{ color: 'var(--warning)' }} aria-hidden />
          <span>
            <strong>Tip rápido:</strong> {tip}
          </span>
        </p>
      )}

      {replies.length > 0 && (
        <div>
          <button
            type="button"
            className="btn w-full justify-between"
            aria-expanded={showReplies}
            onClick={() => setShowReplies((v) => !v)}
          >
            Posibles respuestas del pasajero ({replies.length})
            {showReplies ? <ChevronUp size={20} aria-hidden /> : <ChevronDown size={20} aria-hidden />}
          </button>
          {showReplies && (
            <ul className="flex flex-col gap-3 mt-3">
              {replies.map((reply) => (
                <ReplyItem key={reply.id} reply={reply} />
              ))}
            </ul>
          )}
        </div>
      )}
    </article>
  );
}
