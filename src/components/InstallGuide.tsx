import { Download } from 'lucide-react';
import { detectPlatform, useInstallPrompt } from '../hooks/useInstallPrompt';
import { Modal } from './Modal';

export function InstallGuide({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { canPromptInstall, promptInstall, isStandalone } = useInstallPrompt();
  const platform = detectPlatform();

  const ios = (
    <div className="surface p-3" key="ios">
      <p className="font-bold">iPhone (Safari)</p>
      <ol className="list-decimal ml-5 text-sm mt-1">
        <li>Abre esta página en Safari.</li>
        <li>Toca el botón Compartir (cuadro con flecha hacia arriba).</li>
        <li>Elige “Agregar a pantalla de inicio”.</li>
      </ol>
      <p className="text-sm mt-2" style={{ color: 'var(--warning)' }}>
        Importante: si no la instalas, iPhone puede borrar tu progreso después de unos días sin usarla.
      </p>
    </div>
  );

  const android = (
    <div className="surface p-3" key="android">
      <p className="font-bold">Android (Chrome)</p>
      <ol className="list-decimal ml-5 text-sm mt-1">
        <li>Toca “Instalar app” aquí abajo, si aparece.</li>
        <li>Si no aparece: menú ⋮ → “Instalar aplicación” o “Agregar a la pantalla principal”.</li>
      </ol>
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} title="Instala TransferEnglish">
      {isStandalone ? (
        <p className="mb-3">✅ La app ya está instalada en este teléfono.</p>
      ) : (
        <p className="mb-3">
          Instálala en tu pantalla de inicio para usarla <strong>sin internet</strong>, como una app normal.
        </p>
      )}
      <div className="flex flex-col gap-3">{platform === 'android' ? [android, ios] : [ios, android]}</div>
      {canPromptInstall && (
        <button type="button" className="btn btn-primary w-full mt-4" onClick={() => void promptInstall()}>
          <Download size={20} aria-hidden /> Instalar app
        </button>
      )}
      <button type="button" className="btn w-full mt-3" onClick={onClose}>
        Entendido
      </button>
    </Modal>
  );
}
