import { useMemo, useState } from 'react';
import { CURATED_PHRASES } from '../data/phrases';
import { TRIP_TYPES, getStagesByTripType } from '../data/stages';
import type { StageId, TripType } from '../types/content';
import { PhraseCard } from './PhraseCard';

export function TripGuideView() {
  const [tripType, setTripType] = useState<TripType>('arrival');
  const [stage, setStage] = useState<StageId | 'all'>('all');
  const stages = getStagesByTripType(tripType);
  const numbered = tripType === 'arrival' || tripType === 'departure';

  const cards = useMemo(
    () =>
      CURATED_PHRASES.filter((c) => c.tripType === tripType && (stage === 'all' || c.stage === stage)).sort(
        (a, b) => stages.findIndex((s) => s.id === a.stage) - stages.findIndex((s) => s.id === b.stage),
      ),
    [tripType, stage, stages],
  );

  return (
    <section aria-label="Guía rápida de viajes" className="flex flex-col gap-3">
      <div role="tablist" aria-label="Tipo de viaje" className="grid grid-cols-2 gap-2">
        {TRIP_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tripType === t.id}
            className="chip !rounded-xl !min-h-[48px]"
            onClick={() => {
              setTripType(t.id);
              setStage('all');
            }}
          >
            {t.labelEs}
          </button>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-3 px-3 pb-1" role="group" aria-label="Etapa">
        <button type="button" className="chip" aria-pressed={stage === 'all'} onClick={() => setStage('all')}>
          Todas
        </button>
        {stages.map((s) => (
          <button key={s.id} type="button" className="chip" aria-pressed={stage === s.id} onClick={() => setStage(s.id)}>
            {numbered ? `${s.order}. ` : ''}
            {s.labelEs}
          </button>
        ))}
      </div>

      {cards.length === 0 ? (
        <p className="surface p-4 text-center" style={{ color: 'var(--text-muted)' }}>
          Aún no hay frases para esta etapa.
        </p>
      ) : (
        cards.map((card) => <PhraseCard key={card.id} phrase={card} />)
      )}
    </section>
  );
}
