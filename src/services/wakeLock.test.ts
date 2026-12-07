import { afterEach, describe, expect, it, vi } from 'vitest';
import { acquireWakeLock, isWakeLockSupported, releaseWakeLock } from './wakeLock';

const originalWakeLock = Object.getOwnPropertyDescriptor(navigator, 'wakeLock');

function setWakeLock(value: unknown) {
  Object.defineProperty(navigator, 'wakeLock', { value, configurable: true });
}

afterEach(() => {
  if (originalWakeLock) Object.defineProperty(navigator, 'wakeLock', originalWakeLock);
  else delete (navigator as unknown as Record<string, unknown>).wakeLock;
});

describe('wakeLock', () => {
  it('returns null safely when unsupported', async () => {
    delete (navigator as unknown as Record<string, unknown>).wakeLock;
    expect(isWakeLockSupported()).toBe(false);
    expect(await acquireWakeLock()).toBeNull();
  });

  it('requests a screen lock and releases it', async () => {
    const sentinel = { release: vi.fn().mockResolvedValue(undefined) };
    const request = vi.fn().mockResolvedValue(sentinel);
    setWakeLock({ request });
    expect(isWakeLockSupported()).toBe(true);
    const lock = await acquireWakeLock();
    expect(request).toHaveBeenCalledWith('screen');
    await releaseWakeLock(lock);
    expect(sentinel.release).toHaveBeenCalled();
  });

  it('returns null when the request is rejected', async () => {
    setWakeLock({ request: vi.fn().mockRejectedValue(new Error('denied')) });
    expect(await acquireWakeLock()).toBeNull();
  });
});
