import { useEffect, useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { stopSpeaking } from '../services/speech';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Ocupa toda la pantalla (buscador). */
  fullScreen?: boolean;
}

export function Modal({ open, onClose, title, children, fullScreen }: ModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      // Cerrar un modal nunca deja audio sonando.
      stopSpeaking();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      style={{ backgroundColor: 'rgba(2, 6, 23, 0.7)' }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={
          fullScreen
            ? 'flex flex-col w-full h-dvh sm:h-[92dvh] sm:max-w-xl sm:rounded-2xl overflow-hidden'
            : 'flex flex-col w-full sm:max-w-xl max-h-[92dvh] rounded-t-2xl sm:rounded-2xl overflow-hidden'
        }
        style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
      >
        <div
          className="flex items-center justify-between gap-2 px-4 py-2 safe-top"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <h2 id={titleId} className="text-lg font-bold">
            {title}
          </h2>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onClose}>
            <X size={24} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3 safe-bottom">{children}</div>
      </div>
    </div>
  );
}
