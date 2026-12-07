import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Mic, MicOff, Play, RotateCcw, User } from 'lucide-react';
import { ROLEPLAY_SCENARIOS } from '../data/roleplays';
import { useAppState } from '../hooks/useAppState';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useSpeech } from '../hooks/useSpeech';
import { scoreSpokenMatch } from '../services/speech';
import type { RoleplayNode, RoleplayOption, RoleplayScenario } from '../types/content';
import { AudioButtons } from './AudioButtons';

const TRIP_LABEL: Record<RoleplayScenario['tripType'], string> = {
  arrival: 'Llegada',
  departure: 'Salida',
  emergency: 'Imprevisto',
};

interface Turn {
  nodeId: string;
  option?: RoleplayOption;
}

export function RoleplayView() {
  const [scenarioId, setScenarioId] = useState<string | null>(null);
  const scenario = ROLEPLAY_SCENARIOS.find((s) => s.id === scenarioId);
  if (scenario) return <ScenarioPlayer key={scenario.id} scenario={scenario} onExit={() => setScenarioId(null)} />;
  return <ScenarioList onStart={setScenarioId} />;
}

function ScenarioList({ onStart }: { onStart: (id: string) => void }) {
  const { state } = useAppState();
  return (
    <section aria-label="Escenarios del simulador" className="flex flex-col gap-3">
      <p style={{ color: 'var(--text-secondary)' }}>
        Practica conversaciones completas. El pasajero habla y tú eliges qué contestar.
      </p>
      {ROLEPLAY_SCENARIOS.map((s) => {
        const done = state.completedRoleplayIds.includes(s.id);
        return (
          <article key={s.id} className="surface p-3 flex flex-col gap-2" aria-label={s.titleEs}>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="badge" style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}>
                {TRIP_LABEL[s.tripType]}
              </span>
              {done && (
                <span className="badge" style={{ backgroundColor: 'rgba(16,185,129,0.15)', color: 'var(--success)' }}>
                  <CheckCircle2 size={12} aria-hidden /> Completado
                </span>
              )}
            </div>
            <h3 className="font-bold text-lg leading-tight">{s.titleEs}</h3>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {s.summaryEs}
            </p>
            <button type="button" className="btn btn-primary" onClick={() => onStart(s.id)} aria-label={`Empezar: ${s.titleEs}`}>
              <Play size={18} aria-hidden /> {done ? 'Repetir' : 'Empezar'}
            </button>
          </article>
        );
      })}
    </section>
  );
}

function ScenarioPlayer({ scenario, onExit }: { scenario: RoleplayScenario; onExit: () => void }) {
  const { markRoleplayCompleted } = useAppState();
  const online = useOnlineStatus();
  const { speak, sttSupported, listening, startListening, stopListening } = useSpeech();
  const [turns, setTurns] = useState<Turn[]>([{ nodeId: scenario.startNodeId }]);
  const [hideText, setHideText] = useState(false);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [micResult, setMicResult] = useState<{ transcript: string; best?: RoleplayOption; ratio: number } | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  const current = turns[turns.length - 1];
  const node = scenario.nodes[current.nodeId];
  const finished = !!node.isEnding;
  const practiced = useMemo(() => turns.flatMap((t) => (t.option ? [t.option] : [])), [turns]);

  // El pasajero "habla" al aparecer cada mensaje (versión nativa, velocidad normal).
  useEffect(() => {
    speak(node.passengerNative.text, { lang: 'en-US', key: `rp:${node.id}` });
  }, [node.id]);

  useEffect(() => {
    if (finished) markRoleplayCompleted(scenario.id);
  }, [finished, markRoleplayCompleted, scenario.id]);

  const choose = (option: RoleplayOption) => {
    stopListening();
    setMicResult(null);
    setMicError(null);
    setTurns((prev) => {
      const copy = prev.slice(0, -1);
      return [...copy, { ...prev[prev.length - 1], option }, { nodeId: option.nextNodeId }];
    });
  };

  const restart = () => {
    setTurns([{ nodeId: scenario.startNodeId }]);
    setRevealed(new Set());
    setMicResult(null);
  };

  const practiceWithMic = () => {
    setMicError(null);
    setMicResult(null);
    if (listening) {
      stopListening();
      return;
    }
    startListening(
      'en-US',
      (transcript) => {
        let best: RoleplayOption | undefined;
        let bestRatio = 0;
        for (const o of node.options) {
          const { ratio } = scoreSpokenMatch(o.english.text, transcript);
          if (ratio > bestRatio) {
            bestRatio = ratio;
            best = o;
          }
        }
        setMicResult({ transcript, best, ratio: bestRatio });
      },
      setMicError,
    );
  };

  return (
    <section aria-label={scenario.titleEs} className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <button type="button" className="icon-btn" aria-label="Volver a escenarios" onClick={onExit}>
          <ArrowLeft size={22} />
        </button>
        <h2 className="font-bold text-lg leading-tight flex-1">{scenario.titleEs}</h2>
      </div>
      <button
        type="button"
        className="btn justify-start"
        aria-pressed={hideText}
        onClick={() => setHideText((v) => !v)}
      >
        {hideText ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
        Ocultar texto del pasajero
      </button>

      <ol className="flex flex-col gap-3" aria-label="Conversación">
        {turns.map((turn, index) => {
          const n = scenario.nodes[turn.nodeId];
          const isCurrent = index === turns.length - 1;
          return (
            <li key={`${turn.nodeId}-${index}`} className="flex flex-col gap-2">
              <PassengerBubble
                node={n}
                hidden={hideText && isCurrent && !revealed.has(`${index}`)}
                onReveal={() => setRevealed((prev) => new Set(prev).add(`${index}`))}
              />
              {turn.option && (
                <div className="self-end max-w-[90%] variant-formal p-3" aria-label="Tu respuesta">
                  <p className="text-xs font-bold uppercase" style={{ color: 'var(--accent)' }}>
                    Tú · {turn.option.register === 'formal' ? 'Formal' : 'Nativa'}
                  </p>
                  <p lang="en" className="font-semibold">
                    {turn.option.english.text}
                  </p>
                  <p className="text-sm mt-1" style={{ color: 'var(--success)' }}>
                    ✓ {turn.option.feedbackEs}
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {!finished && (
        <div className="flex flex-col gap-2" role="group" aria-label="Elige tu respuesta">
          <p className="font-semibold">¿Qué le contestas?</p>
          {node.options.map((o) => (
            <div key={o.id} className="surface p-3 flex flex-col gap-2">
              <span
                className="badge self-start"
                style={{
                  backgroundColor: o.register === 'formal' ? 'var(--bg-formal)' : 'var(--bg-native)',
                  color: o.register === 'formal' ? 'var(--accent)' : 'var(--success)',
                }}
              >
                {o.register === 'formal' ? 'Formal' : 'Nativa'}
              </span>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                {o.spanish}
              </p>
              <p lang="en" className="font-semibold text-lg leading-snug">
                {o.english.text}
              </p>
              <p className="italic" style={{ color: 'var(--text-secondary)' }}>
                🗣 {o.english.phoneticEs}
              </p>
              <div className="flex flex-wrap gap-2 items-start">
                <AudioButtons text={o.english.text} label={`opción ${o.register === 'formal' ? 'formal' : 'nativa'}`} />
                <button
                  type="button"
                  className="btn btn-primary ml-auto"
                  onClick={() => choose(o)}
                  aria-label={`Responder: ${o.english.text}`}
                >
                  Responder
                </button>
              </div>
            </div>
          ))}
          {online && sttSupported && (
            <button type="button" className="btn" aria-pressed={listening} onClick={practiceWithMic}>
              {listening ? <MicOff size={18} aria-hidden /> : <Mic size={18} aria-hidden />}
              {listening ? 'Escuchando… toca para parar' : 'Practicar en voz alta'}
            </button>
          )}
          {micError && (
            <p role="alert" className="text-sm" style={{ color: 'var(--warning)' }}>
              {micError}
            </p>
          )}
          {micResult && (
            <div className="surface p-3 text-sm" role="status">
              <p>
                Dijiste: <span lang="en">“{micResult.transcript}”</span>
              </p>
              {micResult.best ? (
                <p className="mt-1">
                  Coincidencia: <strong>{Math.round(micResult.ratio * 100)}%</strong> con la opción{' '}
                  {micResult.best.register === 'formal' ? 'formal' : 'nativa'}.
                  {micResult.ratio >= 0.7 ? ' ¡Muy bien!' : ' Escucha el audio lento y vuelve a intentar.'}
                </p>
              ) : (
                <p className="mt-1">No reconocí palabras de las opciones. Intenta de nuevo, más despacio.</p>
              )}
            </div>
          )}
        </div>
      )}

      {finished && (
        <div className="surface p-4 flex flex-col gap-3" role="region" aria-label="Resumen">
          <p className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--success)' }}>
            <CheckCircle2 size={22} aria-hidden /> ¡Servicio completado!
          </p>
          <p className="font-semibold">Frases que practicaste:</p>
          <ul className="flex flex-col gap-2">
            {practiced.map((o, i) => (
              <li key={`${o.id}-${i}`} className="text-sm">
                <span lang="en" className="font-semibold">
                  {o.english.text}
                </span>
                <br />
                <span style={{ color: 'var(--text-muted)' }}>{o.spanish}</span>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary flex-1" onClick={restart}>
              <RotateCcw size={18} aria-hidden /> Repetir escenario
            </button>
            <button type="button" className="btn flex-1" onClick={onExit}>
              Otro escenario
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function PassengerBubble({ node, hidden, onReveal }: { node: RoleplayNode; hidden: boolean; onReveal: () => void }) {
  return (
    <div className="surface p-3 max-w-[90%] flex flex-col gap-2" aria-label="Pasajero">
      <p className="text-xs font-bold uppercase flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
        <User size={14} aria-hidden /> Pasajero
      </p>
      {node.speakerHintEs && !hidden && (
        <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>
          {node.speakerHintEs}
        </p>
      )}
      {hidden ? (
        <div className="flex flex-col gap-2">
          <p style={{ color: 'var(--text-secondary)' }}>🎧 Escucha y trata de entender antes de leer.</p>
          <button type="button" className="btn self-start" onClick={onReveal}>
            Mostrar texto
          </button>
        </div>
      ) : (
        <>
          <p lang="en" className="text-lg font-semibold leading-snug">
            {node.passengerNative.text}
          </p>
          <p className="italic text-sm" style={{ color: 'var(--text-secondary)' }}>
            🗣 {node.passengerNative.phoneticEs}
          </p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Más formal: <span lang="en">{node.passengerFormal.text}</span>
          </p>
          <p className="text-sm">{node.passengerSpanish}</p>
        </>
      )}
      <AudioButtons text={node.passengerNative.text} label="pasajero" />
    </div>
  );
}
