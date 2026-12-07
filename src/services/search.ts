import type { CustomPhrase, LifelinePhrase, PhraseCard, SearchResult } from '../types/content';
import { SYNONYM_GROUPS } from '../data/synonyms';

export interface SearchCorpus {
  cards: PhraseCard[];
  lifelines: LifelinePhrase[];
  customPhrases: CustomPhrase[];
}

/** Minúsculas, sin acentos, sin signos y con espacios simples. "A/C" → "ac". */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[/'’]/g, '')
    .replace(/[¿?¡!.,;:\-—–"“”()[\]{}*…]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOPWORDS = new Set([
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'de', 'del', 'al', 'a', 'y', 'o', 'en', 'que', 'se',
  'me', 'mi', 'lo', 'le', 'les', 'su', 'sus', 'por', 'para', 'con', 'es', 'como', 'dice', 'decir', 'digo',
  'the', 'to', 'is', 'an', 'of', 'and', 'you', 'it', 'in', 'on', 'for', 'do',
]);

// Palabras de pregunta muy comunes: cuentan poco para que no le ganen al sustantivo buscado ("baño", "maleta"...).
const WEAK_WORDS = new Set([
  'donde', 'esta', 'estan', 'hay', 'cual', 'cuando', 'quien', 'tiene', 'tienen', 'puede', 'puedo',
  'where', 'what', 'how', 'are', 'can',
]);
const WEAK_WEIGHT = 0.4;

const queryTokens = (normalized: string) =>
  normalized.split(' ').filter((t) => t.length >= 2 && !STOPWORDS.has(t));

/** true si a y b difieren en como máximo una letra (cambio, falta o sobra). */
function withinOneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < la && j < lb) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (la > lb) i++;
    else if (lb > la) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (la - i) + (lb - j) <= 1;
}

interface IndexedField {
  weight: number;
  text: string;
  tokens: string[];
}

interface IndexedItem {
  kind: SearchResult['kind'];
  id: string;
  fields: IndexedField[];
}

const field = (weight: number, ...parts: (string | undefined)[]): IndexedField => {
  const text = normalizeText(parts.filter(Boolean).join(' '));
  return { weight, text, tokens: text.split(' ').filter((t) => t.length >= 2) };
};

function indexCorpus(corpus: SearchCorpus): IndexedItem[] {
  const cards = corpus.cards.map<IndexedItem>((c) => ({
    kind: 'card',
    id: c.id,
    fields: [
      field(3, c.spanish),
      field(3, c.situationEs),
      field(2.5, c.keywords.join(' ')),
      field(1.5, c.formal.text, c.native.text),
      field(1, ...c.passengerReplies.flatMap((r) => [r.intentEs, r.formal.text, r.native.text])),
    ],
  }));
  const lifelines = corpus.lifelines.map<IndexedItem>((l) => ({
    kind: 'lifeline',
    id: l.id,
    fields: [field(3, l.spanish), field(1.5, l.english.text), field(1, l.whenToUseEs)],
  }));
  const customs = corpus.customPhrases.map<IndexedItem>((p) => ({
    kind: 'custom',
    id: p.id,
    fields: [
      field(3, p.spanish),
      field(3, p.situationEs),
      field(1.5, p.formal.text, p.native?.text),
      field(1, p.notesEs),
    ],
  }));
  return [...cards, ...lifelines, ...customs];
}

// Caché simple: el catálogo casi no cambia entre búsquedas.
let cachedCorpus: SearchCorpus | null = null;
let cachedIndex: IndexedItem[] = [];

function getIndex(corpus: SearchCorpus): IndexedItem[] {
  if (
    !cachedCorpus ||
    cachedCorpus.cards !== corpus.cards ||
    cachedCorpus.lifelines !== corpus.lifelines ||
    cachedCorpus.customPhrases !== corpus.customPhrases
  ) {
    cachedCorpus = corpus;
    cachedIndex = indexCorpus(corpus);
  }
  return cachedIndex;
}

const NORMALIZED_GROUPS = SYNONYM_GROUPS.map((group) => group.map(normalizeText));

interface Term {
  value: string;
  weight: number;
}

function expandTerms(normalized: string, tokens: string[]): Term[] {
  const terms = new Map<string, number>();
  const add = (value: string, weight: number) => {
    if (!value || STOPWORDS.has(value)) return;
    terms.set(value, Math.max(terms.get(value) ?? 0, weight));
  };
  tokens.forEach((t) => add(t, WEAK_WORDS.has(t) ? WEAK_WEIGHT : 1));
  for (const group of NORMALIZED_GROUPS) {
    const hit = group.some((member) =>
      member.includes(' ')
        ? ` ${normalized} `.includes(` ${member} `)
        : tokens.some((t) => t === member || (t.length >= 4 && member.length >= 4 && withinOneEdit(t, member))),
    );
    if (hit) group.forEach((member) => add(member, 0.5));
  }
  return Array.from(terms, ([value, weight]) => ({ value, weight }));
}

function scoreTermInField(term: Term, f: IndexedField): number {
  if (term.value.includes(' ')) {
    return ` ${f.text} `.includes(` ${term.value} `) ? f.weight * term.weight : 0;
  }
  let best = 0;
  for (const token of f.tokens) {
    if (token === term.value) return f.weight * term.weight;
    if (term.value.length >= 3 && token.startsWith(term.value)) best = Math.max(best, 0.8);
    else if (term.value.length >= 4 && token.length >= 4 && withinOneEdit(token, term.value)) best = Math.max(best, 0.7);
  }
  return best * f.weight * term.weight;
}

export function searchPhrases(query: string, corpus: SearchCorpus): SearchResult[] {
  const normalized = normalizeText(query);
  if (!normalized) return [];
  const tokens = queryTokens(normalized);
  const terms = expandTerms(normalized, tokens.length ? tokens : [normalized]);
  if (!terms.length) return [];
  const strongCount = tokens.filter((t) => !WEAK_WORDS.has(t)).length;

  const results: SearchResult[] = [];
  for (const item of getIndex(corpus)) {
    let score = 0;
    let matchedDirect = 0;
    for (const term of terms) {
      let best = 0;
      for (const f of item.fields) best = Math.max(best, scoreTermInField(term, f));
      score += best;
      if (best > 0 && term.weight === 1) matchedDirect++;
    }
    if (score <= 0) continue;
    // Bonos: la frase completa aparece tal cual, y cubrir todas las palabras buscadas.
    if (normalized.length >= 4 && item.fields.some((f) => f.text.includes(normalized))) score += 5;
    if (strongCount > 1) score += (matchedDirect / strongCount) * 2;
    results.push({ kind: item.kind, id: item.id, score: Math.round(score * 100) / 100 });
  }
  return results.sort((a, b) => b.score - a.score);
}
