type Sentinel = { release: () => Promise<void> };
type WakeLockApi = { request: (type: 'screen') => Promise<Sentinel> };

const api = (): WakeLockApi | undefined =>
  typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { wakeLock?: WakeLockApi }).wakeLock;

export function isWakeLockSupported(): boolean {
  return typeof api()?.request === 'function';
}

/** Mantiene la pantalla encendida. Devuelve null si no se puede. */
export async function acquireWakeLock(): Promise<Sentinel | null> {
  const wakeLock = api();
  if (!wakeLock) return null;
  try {
    return await wakeLock.request('screen');
  } catch {
    return null;
  }
}

export async function releaseWakeLock(sentinel: Sentinel | null): Promise<void> {
  if (!sentinel) return;
  try {
    await sentinel.release();
  } catch {
    /* ya liberado */
  }
}
