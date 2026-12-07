import { useState } from 'react';
import { Headphones } from 'lucide-react';
import { NATIVE_EAR_DRILLS } from '../data/nativeEar';
import { useSpeech } from '../hooks/useSpeech';
import type { NativeEarDrill } from '../types/content';
import { VariantBlock } from './PhraseCard';

type Filter = 'all' | NativeEarDrill['category'];

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'reduction', label: 'Reducciones' },
  { id: 'numbers', label: 'Números' },
];

export function NativeEarView() {
  const [filter, setFilter] = useState<Filter>('all');
  const drills = NATIVE_EAR_DRILLS.filter((d) => filter === 'all' || d.category === filter);
  return (
    <section aria-label="Oído Nativo" className="flex flex-col gap-3">
      <p style={{ color: 'var(--text-secondary)' }}>
        Así suenan los turistas cuando hablan rápido. Escucha, adivina y luego mira cómo se escribe.
      </p>
      <div className="flex gap-2" role="group" aria-label="Tipo de lección">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" className="chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
      {drills.map((d) => (
        <DrillCard key={d.id} drill={d} />
      ))}
    </section>
  );
}

function DrillCard({ drill }: { drill: NativeEarDrill }) {
  const { speak } = useSpeech();
  const [answer, setAnswer] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const showExamples = revealed || answer !== null;
  const correct = answer === drill.correctQuizIndex;

  const playQuiz = (slow: boolean) =>
    speak(drill.exampleNative.text, { lang: 'en-US', slow, key: `quiz:${drill.id}:${slow ? 'slow' : 'normal'}` });

  return (
    <article className="surface p-3 flex flex-col gap-3" aria-label={drill.pattern}>
      <h3 className="font-bold text-lg">{drill.pattern}</h3>
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="variant-formal p-2">
          <p className="text-xs font-bold uppercase" style={{ color: 'var(--accent)' }}>
            Escrito / Formal
          </p>
          <p lang="en" className="font-semibold">
            {drill.formalChunk}
          </p>
        </div>
        <div className="variant-native p-2">
          <p className="text-xs font-bold uppercase" style={{ color: 'var(--success)' }}>
            Cómo suena rápido
          </p>
          <p lang="en" className="font-semibold">
            {drill.nativeChunk}
          </p>
          <p className="italic text-sm" style={{ color: 'var(--text-secondary)' }}>
            🗣 {drill.phoneticEs}
          </p>
        </div>
      </div>
      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
        {drill.explanationEs}
      </p>

      <div className="surface p-3 flex flex-col gap-2" role="group" aria-label="Prueba de oído">
        <p className="font-semibold flex items-center gap-2">
          <Headphones size={18} aria-hidden /> Prueba de oído: ¿qué dijo el pasajero?
        </p>
        <div className="flex gap-2">
          <button type="button" className="btn btn-primary" onClick={() => playQuiz(false)}>
            Escuchar
          </button>
          <button type="button" className="btn" onClick={() => playQuiz(true)}>
            Escuchar lento
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {drill.quizOptionsEs.map((option, index) => {
            const chosen = answer === index;
            const isRight = index === drill.correctQuizIndex;
            const color =
              answer === null ? undefined : isRight ? 'var(--success)' : chosen ? 'var(--danger)' : undefined;
            return (
              <button
                key={option}
                type="button"
                className="btn justify-start text-left"
                style={color ? { borderColor: color, color } : undefined}
                aria-pressed={chosen}
                disabled={answer !== null}
                onClick={() => setAnswer(index)}
              >
                {option}
              </button>
            );
          })}
        </div>
        {answer !== null && (
          <p role="status" className="font-semibold" style={{ color: correct ? 'var(--success)' : 'var(--warning)' }}>
            {correct ? '¡Correcto! Tienes buen oído.' : `Casi. Dijo: “${drill.quizOptionsEs[drill.correctQuizIndex]}”`}
          </p>
        )}
        {answer !== null && (
          <button
            type="button"
            className="btn btn-ghost self-start"
            onClick={() => {
              setAnswer(null);
              setRevealed(false);
            }}
          >
            Intentar de nuevo
          </button>
        )}
        {!showExamples && (
          <button type="button" className="btn btn-ghost self-start" onClick={() => setRevealed(true)}>
            Mostrar frase
          </button>
        )}
      </div>

      {showExamples && (
        <div className="flex flex-col gap-2" aria-label="Ejemplos">
          <VariantBlock kind="formal" variant={drill.exampleFormal} label="Escrito / Formal" />
          <VariantBlock kind="native" variant={drill.exampleNative} label="Cómo suena rápido" />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {drill.exampleSpanish}
          </p>
        </div>
      )}
    </article>
  );
}
