import type { PersistedState } from '../types/state';
import { validatePersistedState } from './storage';

export type BackupParseResult = { ok: true; state: PersistedState } | { ok: false; errorEs: string };

export function exportStateToJson(state: PersistedState): string {
  return JSON.stringify(state, null, 2);
}

export function getBackupFilename(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `transfer-english-respaldo-${yyyy}-${mm}-${dd}.json`;
}

export function parseBackupJson(raw: string): BackupParseResult {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, errorEs: 'El archivo no es un respaldo válido de TransferEnglish.' };
  }
  const result = validatePersistedState(data);
  if (result.ok) return result;
  if (result.reason === 'version') {
    return { ok: false, errorEs: 'Este respaldo es de otra versión de la app y no se puede importar.' };
  }
  return { ok: false, errorEs: 'El archivo está incompleto o dañado. Tus datos actuales no se modificaron.' };
}

/** Lee un archivo como texto (con respaldo para navegadores sin File.text()). */
export function readFileText(file: Blob): Promise<string> {
  if (typeof file.text === 'function') return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

/** Descarga el respaldo como archivo .json en el dispositivo. */
export function downloadBackup(state: PersistedState): void {
  const blob = new Blob([exportStateToJson(state)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = getBackupFilename();
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
