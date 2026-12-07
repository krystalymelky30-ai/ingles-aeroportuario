import { useRef, useState, type ReactNode } from 'react';
import { Download, PlayCircle, RotateCcw, Smartphone, Upload } from 'lucide-react';
import { useAppState } from '../hooks/useAppState';
import { useSpeech } from '../hooks/useSpeech';
import { downloadBackup, parseBackupJson, readFileText } from '../services/backup';
import { testVoices, type VoiceTestResult } from '../services/speech';
import type { PersistedState, TextScale, ThemeMode } from '../types/state';
import { Modal } from './Modal';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  onOpenInstallGuide: () => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-5">
      <h3 className="text-sm font-bold uppercase tracking-wide mb-2" style={{ color: 'var(--text-muted)' }}>
        {title}
      </h3>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label}>
      <p className="text-sm font-semibold mb-1">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.value} type="button" className="chip" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SettingsModal({ open, onClose, onOpenInstallGuide }: SettingsModalProps) {
  const { state, updateSettings, importState, resetProgress, saveFailed } = useAppState();
  const { settings } = state;
  const { voices } = useSpeech();
  const [testing, setTesting] = useState(false);
  const [voiceResult, setVoiceResult] = useState<VoiceTestResult | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<PersistedState | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const esVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('es'));

  const runVoiceTest = async () => {
    setTesting(true);
    setVoiceResult(null);
    setVoiceResult(await testVoices({ voiceEn: settings.voiceEn, voiceEs: settings.voiceEs }));
    setTesting(false);
  };

  const onFileChosen = async (file: File | undefined) => {
    setImportError(null);
    setNotice(null);
    if (!file) return;
    const result = parseBackupJson(await readFileText(file));
    if (result.ok) setPendingImport(result.state);
    else setImportError(result.errorEs);
    if (fileInput.current) fileInput.current.value = '';
  };

  return (
    <Modal open={open} onClose={onClose} title="Ajustes">
      {saveFailed && (
        <p className="surface p-3 mb-4 text-sm" style={{ color: 'var(--warning)' }} role="alert">
          No se pudo guardar tu progreso en este teléfono (almacenamiento lleno o bloqueado). Exporta un respaldo.
        </p>
      )}

      <Section title="Apariencia">
        <Choice<ThemeMode>
          label="Tema"
          value={settings.theme}
          options={[
            { value: 'dark', label: 'Oscuro' },
            { value: 'light', label: 'Claro' },
          ]}
          onChange={(theme) => updateSettings({ theme })}
        />
        <Choice<TextScale>
          label="Tamaño de texto"
          value={settings.textScale}
          options={[
            { value: 'normal', label: 'Normal' },
            { value: 'large', label: 'Grande' },
            { value: 'xlarge', label: 'Muy grande' },
          ]}
          onChange={(textScale) => updateSettings({ textScale })}
        />
      </Section>

      <Section title="Voz">
        <Choice
          label="Velocidad normal"
          value={String(settings.normalRate)}
          options={['0.9', '1', '1.1'].map((v) => ({ value: v, label: `${v}x` }))}
          onChange={(v) => updateSettings({ normalRate: Number(v) })}
        />
        <Choice
          label="Velocidad lenta"
          value={String(settings.slowRate)}
          options={['0.6', '0.7', '0.8'].map((v) => ({ value: v, label: `${v}x` }))}
          onChange={(v) => updateSettings({ slowRate: Number(v) })}
        />
        <label className="text-sm font-semibold">
          Voz en inglés
          <select
            className="field mt-1"
            value={settings.voiceEn ?? ''}
            onChange={(e) => updateSettings({ voiceEn: e.target.value || undefined })}
          >
            <option value="">Automática (recomendada)</option>
            {enVoices.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name} ({v.lang}){v.localService ? ' · sin internet' : ' · requiere internet'}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Voz en español
          <select
            className="field mt-1"
            value={settings.voiceEs ?? ''}
            onChange={(e) => updateSettings({ voiceEs: e.target.value || undefined })}
          >
            <option value="">Automática (recomendada)</option>
            {esVoices.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name} ({v.lang}){v.localService ? ' · sin internet' : ' · requiere internet'}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn btn-primary" onClick={runVoiceTest} disabled={testing}>
          <PlayCircle size={20} aria-hidden />
          {testing ? 'Probando…' : 'Probar voces'}
        </button>
        {voiceResult && (
          <div className="surface p-3 text-sm" role="status">
            <p>{voiceResult.enOk ? '✅ La voz en inglés funciona.' : '❌ La voz en inglés no funcionó.'}</p>
            <p>{voiceResult.esOk ? '✅ La voz en español funciona.' : '❌ La voz en español no funcionó.'}</p>
            {(!voiceResult.hasLocalEn || !voiceResult.hasLocalEs) && (
              <p className="mt-1" style={{ color: 'var(--warning)' }}>
                Falta una voz instalada en el teléfono: sin internet podría no sonar. Sigue los pasos de abajo.
              </p>
            )}
          </div>
        )}
        <details className="surface p-3 text-sm">
          <summary className="font-semibold cursor-pointer">¿Cómo instalar voces para usarlas sin internet?</summary>
          <p className="mt-2 font-semibold">Android</p>
          <ol className="list-decimal ml-5">
            <li>Abre Ajustes del teléfono → busca “Texto a voz” (o “Salida de texto a voz”).</li>
            <li>Toca el engrane del motor de Google → “Instalar datos de voz”.</li>
            <li>Descarga “Inglés (Estados Unidos)” y “Español (México)”.</li>
          </ol>
          <p className="mt-2 font-semibold">iPhone</p>
          <ol className="list-decimal ml-5">
            <li>Ajustes → Accesibilidad → Contenido leído → Voces.</li>
            <li>Descarga una voz de Inglés (EE. UU.) y una de Español (México).</li>
          </ol>
          <p className="mt-2">Después activa el modo avión y toca “Probar voces”.</p>
        </details>
      </Section>

      <Section title="IA opcional (solo con internet)">
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Con una clave gratuita de Google Gemini puedes consultar frases que no están en la app. La clave se guarda
          solo en este teléfono.
        </p>
        <label className="text-sm font-semibold">
          Clave de Gemini
          <input
            className="field mt-1"
            type="password"
            autoComplete="off"
            value={settings.geminiApiKey ?? ''}
            placeholder="Pega aquí tu clave"
            onChange={(e) => updateSettings({ geminiApiKey: e.target.value.trim() || undefined })}
          />
        </label>
        <label className="text-sm font-semibold">
          Modelo de Gemini
          <input
            className="field mt-1"
            value={settings.geminiModel}
            onChange={(e) => updateSettings({ geminiModel: e.target.value })}
          />
        </label>
      </Section>

      <Section title="Progreso">
        <button
          type="button"
          className="btn"
          onClick={() => {
            downloadBackup(state);
            setNotice('Respaldo descargado. Guárdalo en un lugar seguro.');
          }}
        >
          <Download size={20} aria-hidden /> Exportar progreso
        </button>
        <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
          <Upload size={20} aria-hidden /> Importar progreso
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="Archivo de respaldo"
          onChange={(e) => void onFileChosen(e.target.files?.[0])}
        />
        {importError && (
          <p role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>
            {importError}
          </p>
        )}
        {pendingImport && (
          <div className="surface p-3 text-sm" role="alertdialog" aria-label="Confirmar importación">
            <p>¿Reemplazar tu progreso actual con este respaldo?</p>
            <div className="flex gap-2 mt-2">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  importState(pendingImport);
                  setPendingImport(null);
                  setNotice('Respaldo importado.');
                }}
              >
                Sí, importar
              </button>
              <button type="button" className="btn" onClick={() => setPendingImport(null)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
        {!confirmReset ? (
          <button type="button" className="btn btn-danger" onClick={() => setConfirmReset(true)}>
            <RotateCcw size={20} aria-hidden /> Reiniciar progreso
          </button>
        ) : (
          <div className="surface p-3 text-sm" role="alertdialog" aria-label="Confirmar reinicio">
            <p>Se borrarán favoritas, repasos, escenarios completados y frases propias. Tus ajustes se conservan.</p>
            <div className="flex gap-2 mt-2">
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  resetProgress();
                  setConfirmReset(false);
                  setNotice('Progreso reiniciado.');
                }}
              >
                Sí, borrar
              </button>
              <button type="button" className="btn" onClick={() => setConfirmReset(false)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
        {notice && (
          <p role="status" className="text-sm" style={{ color: 'var(--success)' }}>
            {notice}
          </p>
        )}
      </Section>

      <Section title="Instalación">
        <button type="button" className="btn" onClick={onOpenInstallGuide}>
          <Smartphone size={20} aria-hidden /> Ver guía de instalación
        </button>
      </Section>
    </Modal>
  );
}
