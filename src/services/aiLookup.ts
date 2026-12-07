import type { CustomPhrase, EnglishVariant, PassengerReply } from '../types/content';

export type AiErrorCode = 'no-key' | 'offline' | 'auth' | 'model' | 'quota' | 'timeout' | 'malformed' | 'network' | 'http';

export class AiLookupError extends Error {
  code: AiErrorCode;
  constructor(code: AiErrorCode, message: string) {
    super(message);
    this.name = 'AiLookupError';
    this.code = code;
  }
}

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

const PROMPT = (spanishQuery: string) => `Eres un maestro de inglés para un chofer mexicano de traslados turísticos (Aeropuerto de Cancún ↔ Tulum y hoteles) con nivel básico.
El chofer quiere decir en inglés: "${spanishQuery.replace(/"/g, "'")}".

Responde SOLO con JSON con esta forma exacta:
{
  "situationEs": "título corto de la situación en español",
  "spanish": "la frase completa en español, corregida",
  "formal": { "text": "versión en inglés estudiado, cortés y profesional", "phoneticEs": "pronunciación aproximada escrita para hispanohablantes" },
  "native": { "text": "cómo lo diría un nativo estadounidense, natural y rápido", "phoneticEs": "pronunciación aproximada" },
  "notesEs": "explicación breve en español de la diferencia entre formal y nativo",
  "passengerReplies": [
    {
      "intentEs": "qué quiere decir el pasajero, en español",
      "formal": { "text": "...", "phoneticEs": "..." },
      "native": { "text": "...", "phoneticEs": "..." },
      "driverFollowUpEs": "qué contesta el chofer, en español",
      "driverFollowUpFormal": { "text": "...", "phoneticEs": "..." },
      "driverFollowUpNative": { "text": "...", "phoneticEs": "..." }
    }
  ]
}
Incluye exactamente 2 respuestas posibles del pasajero.
Reglas de pronunciación (phoneticEs): tilde en la sílaba fuerte; "j" para la h inglesa (hotel → jotél); vocales largas dobles (see → síi); "th" sonora → "d" (the → da) y sorda → "t" (thank you → ténkiu); palabras que se pegan van juntas (going to → góna); vocal relajada → "a" (about → abáut); "w" inicial → "u" (water → uórer); t suave entre vocales → "r" (water → uórer); "-ture" → "-cher" (temperature → témpracher); "-ble" → "-bol" (comfortable → cámfterbol); sonido /k/ con "c" antes de a/o/u y "k" antes de e/i (correct → carékt, keep → kíip).`;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

function variant(v: unknown, required: boolean): EnglishVariant | undefined {
  if (!isObj(v) || !str(v.text)) {
    if (required) throw new AiLookupError('malformed', 'La respuesta de la IA llegó incompleta. Intenta de nuevo.');
    return undefined;
  }
  return { text: str(v.text), phoneticEs: str(v.phoneticEs) };
}

const newId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function toCustomPhrase(data: unknown, spanishQuery: string): CustomPhrase {
  if (!isObj(data)) throw new AiLookupError('malformed', 'La respuesta de la IA llegó incompleta. Intenta de nuevo.');
  const id = `ai-${newId()}`;
  const replies: PassengerReply[] = [];
  if (Array.isArray(data.passengerReplies)) {
    data.passengerReplies.forEach((r, index) => {
      if (!isObj(r)) return;
      const formal = variant(r.formal, false);
      const native = variant(r.native, false);
      const fuFormal = variant(r.driverFollowUpFormal, false);
      const fuNative = variant(r.driverFollowUpNative, false);
      if (!formal || !native || !fuFormal || !fuNative) return;
      replies.push({
        id: `${id}-r${index + 1}`,
        intentEs: str(r.intentEs) || 'Respuesta del pasajero',
        formal,
        native,
        driverFollowUpEs: str(r.driverFollowUpEs),
        driverFollowUpFormal: fuFormal,
        driverFollowUpNative: fuNative,
      });
    });
  }
  return {
    id,
    source: 'ai',
    spanish: str(data.spanish) || spanishQuery.trim(),
    situationEs: str(data.situationEs) || undefined,
    formal: variant(data.formal, true)!,
    native: variant(data.native, false),
    notesEs: str(data.notesEs) || undefined,
    passengerReplies: replies.length ? replies : undefined,
    createdAt: new Date().toISOString(),
  };
}

function httpError(status: number): AiLookupError {
  if (status === 401 || status === 403 || status === 400) {
    return new AiLookupError('auth', 'La clave de Gemini no es válida. Revísala en Ajustes.');
  }
  if (status === 404) return new AiLookupError('model', 'Ese modelo de Gemini no está disponible. Cámbialo en Ajustes.');
  if (status === 429) return new AiLookupError('quota', 'Llegaste al límite de consultas gratis (cuota). Intenta más tarde.');
  return new AiLookupError('http', `Gemini respondió con un error (${status}). Intenta más tarde.`);
}

export async function lookupPhraseWithAI(
  spanishQuery: string,
  opts: { apiKey: string; model: string; fetchImpl?: typeof fetch; timeoutMs?: number },
): Promise<CustomPhrase> {
  if (!opts.apiKey.trim()) throw new AiLookupError('no-key', 'Primero agrega tu clave de Gemini en Ajustes.');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new AiLookupError('offline', 'Necesitas internet para consultar a la IA.');
  }
  const fetchImpl = opts.fetchImpl ?? fetch.bind(globalThis);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 12000);

  let response: Response;
  try {
    response = (await fetchImpl(`${ENDPOINT}/${encodeURIComponent(opts.model.trim())}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': opts.apiKey.trim() },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: PROMPT(spanishQuery) }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
      }),
      signal: controller.signal,
    })) as Response;
  } catch (error) {
    if ((error as Error)?.name === 'AbortError') {
      throw new AiLookupError('timeout', 'La IA tardó demasiado en responder. Intenta de nuevo.');
    }
    throw new AiLookupError('network', 'No se pudo conectar con la IA. Revisa tu internet.');
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) throw httpError(response.status);

  let text = '';
  try {
    const body = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  } catch {
    throw new AiLookupError('malformed', 'La respuesta de la IA llegó incompleta. Intenta de nuevo.');
  }

  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ''));
  } catch {
    throw new AiLookupError('malformed', 'La respuesta de la IA llegó incompleta. Intenta de nuevo.');
  }
  return toCustomPhrase(data, spanishQuery);
}
