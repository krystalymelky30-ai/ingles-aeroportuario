import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Plus, Search, Sparkles } from 'lucide-react';
import { CURATED_PHRASES } from '../data/phrases';
import { LIFELINE_PHRASES } from '../data/lifelines';
import { useAppState } from '../hooks/useAppState';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useSpeech } from '../hooks/useSpeech';
import { AiLookupError, lookupPhraseWithAI } from '../services/aiLookup';
import { searchPhrases } from '../services/search';
import type { CustomPhrase, SearchResult } from '../types/content';
import { CustomPhraseForm } from './CustomPhraseForm';
import { Modal } from './Modal';
import { AiBadge, PhraseCard, VariantBlock } from './PhraseCard';

const MAX_RESULTS = 8;

interface AskHowToSayModalProps {
  open: boolean;
  onClose: () => void;
  initialQuery?: string;
}

export function AskHowToSayModal({ open, onClose, initialQuery = '' }: AskHowToSayModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="¿Cómo se dice...?" fullScreen>
      {open && <SearchPanel initialQuery={initialQuery} />}
    </Modal>
  );
}

function SearchPanel({ initialQuery }: { initialQuery: string }) {
  const { state, addCustomPhrase } = useAppState();
  const online = useOnlineStatus();
  const { sttSupported, listening, startListening, stopListening } = useSpeech();
  const [query, setQuery] = useState(initialQuery);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<CustomPhrase | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const corpus = useMemo(
    () => ({ cards: CURATED_PHRASES, lifelines: LIFELINE_PHRASES, customPhrases: state.customPhrases }),
    [state.customPhrases],
  );
  const results = useMemo(() => searchPhrases(query, corpus).slice(0, MAX_RESULTS), [query, corpus]);
  const hasQuery = query.trim().length > 0;
  const canAskAi = online && !!state.settings.geminiApiKey;

  const onQueryChange = (value: string) => {
    setQuery(value);
    setShowForm(false);
    setSavedMessage(null);
    setAiResult(null);
    setAiError(null);
  };

  const askAi = async () => {
    setAiLoading(true);
    setAiError(null);
    setAiResult(null);
    try {
      setAiResult(
        await lookupPhraseWithAI(query, {
          apiKey: state.settings.geminiApiKey ?? '',
          model: state.settings.geminiModel,
        }),
      );
    } catch (error) {
      setAiError(error instanceof AiLookupError ? error.message : 'No se pudo consultar a la IA.');
    } finally {
      setAiLoading(false);
    }
  };

  const toggleDictation = () => {
    setMicError(null);
    if (listening) {
      stopListening();
      return;
    }
    startListening('es-MX', (text) => onQueryChange(text), setMicError);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <label className="relative flex-1">
          <span className="sr-only">Escribe en español lo que quieres decir</span>
          <Search
            size={20}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
            aria-hidden
          />
          <input
            ref={inputRef}
            type="search"
            className="field !pl-10"
            placeholder="Ej. ¿cuánto falta?, baño, propina…"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            enterKeyHint="search"
          />
        </label>
        {online && sttSupported && (
          <button
            type="button"
            className="btn"
            aria-label={listening ? 'Detener dictado' : 'Dictar en español'}
            aria-pressed={listening}
            onClick={toggleDictation}
          >
            {listening ? <MicOff size={20} /> : <Mic size={20} />}
          </button>
        )}
      </div>
      {micError && (
        <p role="alert" className="text-sm" style={{ color: 'var(--warning)' }}>
          {micError}
        </p>
      )}

      {!hasQuery && (
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Escribe en español lo que quieres decir. Funciona sin internet, aunque no pongas acentos.
        </p>
      )}

      {hasQuery && results.length === 0 && (
        <p className="surface p-3" role="status">
          No encontré esa frase en la app.
        </p>
      )}

      <ul className="flex flex-col gap-3" aria-label="Resultados">
        {results.map((r) => (
          <ResultItem
            key={`${r.kind}:${r.id}`}
            result={r}
            customPhrases={state.customPhrases}
            expanded={expandedId === r.id}
            onToggle={() => setExpandedId((id) => (id === r.id ? null : r.id))}
          />
        ))}
      </ul>

      {hasQuery && (
        <div className="flex flex-col gap-2 mt-2">
          {!showForm && (
            <button type="button" className="btn" onClick={() => setShowForm(true)}>
              <Plus size={20} aria-hidden /> Guardar como frase propia
            </button>
          )}
          {showForm && (
            <div className="surface p-3">
              <CustomPhraseForm
                initialSpanish={query.trim()}
                onCancel={() => setShowForm(false)}
                onSaved={() => {
                  setShowForm(false);
                  setSavedMessage('Frase guardada. La encuentras en Repaso → Mis frases propias.');
                }}
              />
            </div>
          )}
          {canAskAi && (
            <button type="button" className="btn btn-primary" onClick={() => void askAi()} disabled={aiLoading}>
              <Sparkles size={20} aria-hidden />
              {aiLoading ? 'Consultando…' : 'Consultar a la IA (Formal vs. Nativo)'}
            </button>
          )}
          {aiError && (
            <p role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>
              {aiError}
            </p>
          )}
          {aiResult && (
            <div className="flex flex-col gap-2">
              <PhrasePreview phrase={aiResult} />
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  addCustomPhrase(aiResult);
                  setAiResult(null);
                  setSavedMessage('Guardada para usar sin internet. La encuentras en Repaso → Mis frases propias.');
                }}
              >
                Guardar para usar sin internet
              </button>
            </div>
          )}
          {savedMessage && (
            <p role="status" className="text-sm" style={{ color: 'var(--success)' }}>
              {savedMessage}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function PhrasePreview({ phrase }: { phrase: CustomPhrase }) {
  return (
    <div className="surface p-3 flex flex-col gap-2">
      <AiBadge />
      <p style={{ color: 'var(--text-secondary)' }}>“{phrase.spanish}”</p>
      <VariantBlock kind="formal" variant={phrase.formal} />
      {phrase.native && <VariantBlock kind="native" variant={phrase.native} />}
      {phrase.notesEs && <p className="text-sm">{phrase.notesEs}</p>}
      {phrase.passengerReplies?.length ? (
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Incluye {phrase.passengerReplies.length} posibles respuestas del pasajero.
        </p>
      ) : null}
    </div>
  );
}

function ResultItem({
  result,
  customPhrases,
  expanded,
  onToggle,
}: {
  result: SearchResult;
  customPhrases: CustomPhrase[];
  expanded: boolean;
  onToggle: () => void;
}) {
  if (result.kind === 'lifeline') {
    const item = LIFELINE_PHRASES.find((l) => l.id === result.id);
    if (!item) return null;
    return (
      <li className="surface p-3 flex flex-col gap-2">
        <p className="font-bold">🆘 {item.spanish}</p>
        <VariantBlock kind="formal" variant={item.english} label="Frase salvavidas" />
      </li>
    );
  }

  const phrase =
    result.kind === 'card'
      ? CURATED_PHRASES.find((c) => c.id === result.id)
      : customPhrases.find((c) => c.id === result.id);
  if (!phrase) return null;

  if (expanded) {
    return (
      <li className="flex flex-col gap-2">
        <PhraseCard phrase={phrase} />
        <button type="button" className="btn btn-ghost" onClick={onToggle}>
          Ver menos
        </button>
      </li>
    );
  }

  return (
    <li className="surface p-3 flex flex-col gap-2">
      <p className="font-bold">{phrase.situationEs || 'Frase propia'}</p>
      {'source' in phrase && phrase.source === 'ai' && <AiBadge />}
      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
        “{phrase.spanish}”
      </p>
      <VariantBlock kind="formal" variant={phrase.formal} />
      {phrase.native && <VariantBlock kind="native" variant={phrase.native} />}
      <button type="button" className="btn" onClick={onToggle}>
        Ver tarjeta completa
      </button>
    </li>
  );
}
