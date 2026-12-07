import { useState, type FormEvent } from 'react';
import { useAppState } from '../hooks/useAppState';
import type { CustomPhrase } from '../types/content';

const newId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

interface CustomPhraseFormProps {
  initialSpanish?: string;
  onSaved?: (phrase: CustomPhrase) => void;
  onCancel?: () => void;
}

export function CustomPhraseForm({ initialSpanish = '', onSaved, onCancel }: CustomPhraseFormProps) {
  const { addCustomPhrase } = useAppState();
  const [spanish, setSpanish] = useState(initialSpanish);
  const [formal, setFormal] = useState('');
  const [formalPhonetic, setFormalPhonetic] = useState('');
  const [native, setNative] = useState('');
  const [nativePhonetic, setNativePhonetic] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!spanish.trim() || !formal.trim()) {
      setError('Escribe al menos la frase en español y en inglés.');
      return;
    }
    const phrase: CustomPhrase = {
      id: `custom-${newId()}`,
      source: 'custom',
      spanish: spanish.trim(),
      formal: { text: formal.trim(), phoneticEs: formalPhonetic.trim() },
      native: native.trim() ? { text: native.trim(), phoneticEs: nativePhonetic.trim() } : undefined,
      notesEs: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    addCustomPhrase(phrase);
    onSaved?.(phrase);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" aria-label="Nueva frase propia">
      <label className="text-sm font-semibold">
        En español *
        <input className="field mt-1" value={spanish} onChange={(e) => setSpanish(e.target.value)} />
      </label>
      <label className="text-sm font-semibold">
        En inglés (formal) *
        <input className="field mt-1" lang="en" value={formal} onChange={(e) => setFormal(e.target.value)} />
      </label>
      <label className="text-sm font-semibold">
        Pronunciación formal (opcional)
        <input className="field mt-1" value={formalPhonetic} onChange={(e) => setFormalPhonetic(e.target.value)} />
      </label>
      <label className="text-sm font-semibold">
        En inglés nativo (opcional)
        <input className="field mt-1" lang="en" value={native} onChange={(e) => setNative(e.target.value)} />
      </label>
      {native.trim() && (
        <label className="text-sm font-semibold">
          Pronunciación nativa (opcional)
          <input className="field mt-1" value={nativePhonetic} onChange={(e) => setNativePhonetic(e.target.value)} />
        </label>
      )}
      <label className="text-sm font-semibold">
        Notas (opcional)
        <input className="field mt-1" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      {error && (
        <p role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary flex-1">
          Guardar frase
        </button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
