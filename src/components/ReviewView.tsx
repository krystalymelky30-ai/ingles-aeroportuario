import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Plus, SkipForward, Snail } from 'lucide-react';
import { CURATED_PHRASES } from '../data/phrases';
import { useAppState } from '../hooks/useAppState';
import { speakAsync, stopSpeaking } from '../services/speech';
import { acquireWakeLock, isWakeLockSupported, releaseWakeLock } from '../services/wakeLock';
import type { CustomPhrase, EnglishVariant, PhraseCard as PhraseCardData } from '../types/content';
import { CustomPhraseForm } from './CustomPhraseForm';
import { PhraseCard } from './PhraseCard';

type Filter = 'favorites' | 'practice' | 'custom';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'favorites', label: 'Favoritas' },
  { id: 'practice', label: 'Para repasar más' },
  { id: 'custom', label: 'Mis frases propias' },
];

const EMPTY_TEXT: Record<Filter, string> = {
  favorites: 'Aún no tienes favoritas. Toca la ★ en cualquier tarjeta.',
  practice: 'Aún no marcas frases para repasar. Toca ↻ en cualquier tarjeta.',
  custom: 'Aún no tienes frases propias. Agrega las que aprendas en el trabajo.',
};

export interface ListeningPauses {
  afterSpanish: number;
  betweenEnglish: number;
  betweenCards: number;
}

const DEFAULT_PAUSES: ListeningPauses = { afterSpanish: 1500, betweenEnglish: 1000, betweenCards: 1000 };

interface ListenItem {
  id: string;
  spanish: string;
  formal: EnglishVariant;
  native?: EnglishVariant;
}

type AnyPhrase = PhraseCardData | CustomPhrase;

export function ReviewView({ pauses = DEFAULT_PAUSES }: { pauses?: ListeningPauses }) {
  const { state, deleteCustomPhrase } = useAppState();
  const [filter, setFilter] = useState<Filter>('favorites');
  const [showForm, setShowForm] = useState(false);

  const phrases = useMemo<AnyPhrase[]>(() => {
    const all: AnyPhrase[] = [...CURATED_PHRASES, ...state.customPhrases];
    if (filter === 'custom') return state.customPhrases;
    const ids = filter === 'favorites' ? state.favoriteIds : state.practiceIds;
    return ids.map((id) => all.find((p) => p.id === id)).filter((p): p is AnyPhrase => !!p);
  }, [filter, state.customPhrases, state.favoriteIds, state.practiceIds]);

  const listenItems = useMemo<ListenItem[]>(
    () => phrases.map((p) => ({ id: p.id, spanish: p.spanish, formal: p.formal, native: p.native })),
    [phrases],
  );

  return (
    <section aria-label="Repaso" className="flex flex-col gap-3">
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-3 px-3" role="group" aria-label="Filtro de repaso">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" className="chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>

      <ListeningPlayer key={filter} items={listenItems} pauses={pauses} />

      {!showForm ? (
        <button type="button" className="btn" onClick={() => setShowForm(true)}>
          <Plus size={20} aria-hidden /> Agregar frase propia
        </button>
      ) : (
        <div className="surface p-3">
          <CustomPhraseForm
            onCancel={() => setShowForm(false)}
            onSaved={() => {
              setShowForm(false);
              setFilter('custom');
            }}
          />
        </div>
      )}

      {phrases.length === 0 ? (
        <p className="surface p-4 text-center" style={{ color: 'var(--text-muted)' }}>
          {EMPTY_TEXT[filter]}
        </p>
      ) : (
        phrases.map((p) => (
          <PhraseCard key={p.id} phrase={p} onDelete={'source' in p ? deleteCustomPhrase : undefined} />
        ))
      )}
    </section>
  );
}

function ListeningPlayer({ items, pauses }: { items: ListenItem[]; pauses: ListeningPauses }) {
  const { state } = useAppState();
  const { normalRate, slowRate, voiceEn, voiceEs } = state.settings;
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tokenRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const lockRef = useRef<Awaited<ReturnType<typeof acquireWakeLock>>>(null);
  const wakeLockSupported = isWakeLockSupported();

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  const wait = (ms: number) =>
    new Promise<void>((resolve) => {
      timersRef.current.push(window.setTimeout(resolve, ms));
    });

  const halt = useCallback(() => {
    tokenRef.current++;
    clearTimers();
    stopSpeaking();
    const lock = lockRef.current;
    lockRef.current = null;
    void releaseWakeLock(lock);
  }, []);

  const run = async (start: number) => {
    const token = ++tokenRef.current;
    const alive = () => tokenRef.current === token;
    const rate = slow ? slowRate : normalRate;
    let i = start;
    while (alive() && items.length) {
      const item = items[i % items.length];
      setIndex(i % items.length);
      try {
        await speakAsync(item.spanish, { lang: 'es-MX', rate, preferredVoiceName: voiceEs });
        if (!alive()) return;
        await wait(pauses.afterSpanish);
        if (!alive()) return;
        await speakAsync(item.formal.text, { lang: 'en-US', rate, preferredVoiceName: voiceEn });
        if (!alive()) return;
        if (item.native) {
          await wait(pauses.betweenEnglish);
          if (!alive()) return;
          await speakAsync(item.native.text, { lang: 'en-US', rate, preferredVoiceName: voiceEn });
          if (!alive()) return;
        }
        await wait(pauses.betweenCards);
      } catch {
        if (!alive()) return;
        halt();
        setPlaying(false);
        setError('No se pudo reproducir el audio. Revisa “Probar voces” en Ajustes.');
        return;
      }
      i++;
    }
  };

  const play = async (from = index) => {
    if (!items.length) return;
    setError(null);
    setPlaying(true);
    if (!lockRef.current) lockRef.current = await acquireWakeLock();
    void run(from);
  };

  const pause = () => {
    halt();
    setPlaying(false);
  };

  const next = () => {
    const nextIndex = (index + 1) % Math.max(items.length, 1);
    if (playing) {
      tokenRef.current++;
      clearTimers();
      stopSpeaking();
      setIndex(nextIndex);
      void run(nextIndex);
    } else {
      setIndex(nextIndex);
    }
  };

  // Si la pantalla se apaga o la app pasa a segundo plano, se pausa y conserva la tarjeta.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && tokenRef.current && playing) {
        halt();
        setPlaying(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [playing, halt]);

  useEffect(() => () => halt(), [halt]);

  const current = items[index];

  return (
    <div className="surface p-3 flex flex-col gap-3" role="region" aria-label="Modo Escucha Continua">
      <div>
        <p className="font-bold">🎧 Modo Escucha Continua</p>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Español → inglés formal → inglés nativo, en ciclo. Ideal con audífonos.
        </p>
      </div>
      {items.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Agrega frases a esta lista para escucharlas.
        </p>
      ) : (
        <>
          {current && (
            <div aria-live="polite">
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Tarjeta {index + 1} de {items.length}
              </p>
              <p className="font-semibold">{current.spanish}</p>
              <p lang="en" style={{ color: 'var(--text-secondary)' }}>
                {current.formal.text}
              </p>
            </div>
          )}
          <div className="grid grid-cols-3 gap-2">
            {playing ? (
              <button type="button" className="btn btn-primary !min-h-[56px]" aria-label="Pausar" onClick={pause}>
                <Pause size={26} />
              </button>
            ) : (
              <button type="button" className="btn btn-primary !min-h-[56px]" aria-label="Reproducir" onClick={() => void play()}>
                <Play size={26} />
              </button>
            )}
            <button type="button" className="btn !min-h-[56px]" aria-label="Siguiente" onClick={next}>
              <SkipForward size={26} />
            </button>
            <button
              type="button"
              className="btn !min-h-[56px]"
              aria-pressed={slow}
              aria-label="Velocidad lenta"
              onClick={() => {
                setSlow((s) => !s);
                if (playing) pause();
              }}
            >
              <Snail size={26} /> {slow ? '0.7x' : '1x'}
            </button>
          </div>
          {!wakeLockSupported && (
            <p className="text-sm" style={{ color: 'var(--warning)' }}>
              Mantén la pantalla encendida: si se bloquea, el audio se detiene.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>
              {error}
            </p>
          )}
        </>
      )}
    </div>
  );
}
