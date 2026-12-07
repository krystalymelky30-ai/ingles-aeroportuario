import { afterEach, describe, expect, it, vi } from 'vitest';
import { AiLookupError, lookupPhraseWithAI } from './aiLookup';

const validPayload = {
  situationEs: 'Ofrecer música',
  spanish: '¿Quiere que ponga música?',
  formal: { text: 'Would you like me to play some music?', phoneticEs: 'Ud yúu láik mi tu pléi sam miúsik?' },
  native: { text: 'Want some music?', phoneticEs: 'Uánt sam miúsik?' },
  notesEs: 'La versión nativa es más casual.',
  passengerReplies: [
    {
      intentEs: 'Sí',
      formal: { text: 'Yes, please.', phoneticEs: 'Yes, plíis.' },
      native: { text: 'Sure!', phoneticEs: 'Shur!' },
      driverFollowUpEs: '¿Qué música le gusta?',
      driverFollowUpFormal: { text: 'What kind of music do you like?', phoneticEs: 'Uát káind av miúsik du yúu láik?' },
      driverFollowUpNative: { text: 'What do you like?', phoneticEs: 'Uárayu láik?' },
    },
  ],
};

const geminiResponse = (text: string) => ({
  ok: true,
  status: 200,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
});

const setOnline = (value: boolean) => Object.defineProperty(navigator, 'onLine', { value, configurable: true });

afterEach(() => setOnline(true));

describe('lookupPhraseWithAI', () => {
  it('rejects without an API key', async () => {
    const fetchImpl = vi.fn();
    await expect(lookupPhraseWithAI('hola', { apiKey: '', model: 'm', fetchImpl })).rejects.toThrow(/clave/i);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('rejects when offline without calling the network', async () => {
    setOnline(false);
    const fetchImpl = vi.fn();
    await expect(lookupPhraseWithAI('hola', { apiKey: 'k', model: 'm', fetchImpl })).rejects.toThrow(/internet/i);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('calls the configured model and parses a valid answer', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(geminiResponse(JSON.stringify(validPayload)));
    const phrase = await lookupPhraseWithAI('¿Quiere música?', { apiKey: 'secret', model: 'my-model', fetchImpl });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/my-model:generateContent');
    expect(url).not.toContain('secret');
    expect(init.headers['x-goog-api-key']).toBe('secret');
    expect(phrase.source).toBe('ai');
    expect(phrase.formal.text).toBe(validPayload.formal.text);
    expect(phrase.native?.text).toBe('Want some music?');
    expect(phrase.passengerReplies).toHaveLength(1);
    expect(phrase.passengerReplies?.[0].id).toBeTruthy();
    expect(phrase.id).toMatch(/^ai-/);
  });

  it('rejects malformed JSON', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(geminiResponse('not json'));
    await expect(lookupPhraseWithAI('x', { apiKey: 'k', model: 'm', fetchImpl })).rejects.toBeInstanceOf(AiLookupError);
  });

  it('rejects answers without formal text', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(geminiResponse(JSON.stringify({ ...validPayload, formal: {} })));
    await expect(lookupPhraseWithAI('x', { apiKey: 'k', model: 'm', fetchImpl })).rejects.toThrow(/respuesta/i);
  });

  it.each([
    [401, /clave/i],
    [403, /clave/i],
    [404, /modelo/i],
    [429, /límite|cuota/i],
  ])('maps HTTP %s to a Spanish message', async (status, pattern) => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status, json: async () => ({}) });
    await expect(lookupPhraseWithAI('x', { apiKey: 'k', model: 'm', fetchImpl })).rejects.toThrow(pattern);
  });

  it('times out', async () => {
    const fetchImpl = vi.fn(
      (_url: string, init: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        }),
    );
    await expect(
      lookupPhraseWithAI('x', { apiKey: 'k', model: 'm', fetchImpl: fetchImpl as unknown as typeof fetch, timeoutMs: 10 }),
    ).rejects.toThrow(/tard/i);
  });
});
