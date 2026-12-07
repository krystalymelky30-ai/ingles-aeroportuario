# TransferEnglish PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **TransferEnglish**, an installable offline-first PWA in Spanish for Cancún ↔ Tulum tourist transfer drivers to master Formal vs. Native English, understand passenger replies, use instant "¿Cómo se dice...?" lookup and "🆘 Salvavidas", practice with a branching Roleplay simulator and Native Ear drills, and review via Continuous Listening Mode.

**Architecture:** Client-only React 19 + TypeScript + Tailwind CSS v4 + Vite PWA (`vite-plugin-pwa`/Workbox) with zero required backend or user accounts. Curated content lives in typed `src/data/` modules and merges with versioned `localStorage` state (`transfer-english:v1`) via `useAppState`. Browser Web Speech API powers slow (`0.7x`) and normal (`1.0x`) English/Spanish TTS and online-only STT; Screen Wake Lock keeps the screen awake in Continuous Listening Mode; an optional client-side Gemini REST adapter supports ad-hoc AI lookups only when online with a user-supplied API key.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS v4, `lucide-react`, `vite-plugin-pwa`, Vitest, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, GitHub Actions (GitHub Pages deploy).

**Spec:** `docs/superpowers/specs/2026-12-06-transfer-english-pwa-design.md`

## Global Constraints

- **Offline-first core:** Catalog, search, lifelines, roleplay (selection), Native Ear, Continuous Listening, and persisted progress work offline once installed; mic practice, search dictation, and AI lookup are strictly online-only and hidden when `navigator.onLine === false`.
- **Zero mandatory accounts/cost:** No backend server, no hardcoded API keys; optional Gemini API key and `geminiModel` live only in `localStorage`.
- **UI language & accessibility:** All UI copy is in natural Mexican/Latin American Spanish; mobile-first one-hand layout with dark/light theme and 3 text scales (`normal`, `large`, `xlarge`).
- **Phonetic conventions (§2.7):** Every curated `phoneticEs` must follow the exact spec conventions (stressed syllable tilde, `j` for English `h`, doubled long vowels, `d`/`t` for `th`, joined reductions like `góna`/`uána`, `a` for schwa, `u` for initial `w`, `r` for intervocalic flap `t`).
- **AI transparency:** Every phrase with `source: 'ai'` displays `"Generada por IA — verifica"` in all views.
- **Persistence version:** `localStorage` key `'transfer-english:v1'`; `PersistedState.version === 1`.
- **Deployment safety:** Vite `base` configurable via `VITE_BASE_PATH` (default `'/'`), PWA manifest uses relative `start_url: '.'` and `scope: '.'` for GitHub Pages subpath compatibility.

## Review Focus

1. **Accent/punctuation/typo Spanish queries in "¿Cómo se dice...?"** (e.g. `"¿Donde esta el banio??"`, `"clima"`, `"A/C"`) — must normalize and return relevant cards/lifelines rather than empty results (pinned in Task 4: `search.test.ts`).
2. **Empty initial `getVoices()` and failing cloud-only voices on iOS/Android** — `speech.ts` must prefer `localService: true` voices, gracefully handle empty voice lists without throwing, and retry once with an alternate local voice on utterance error (pinned in Task 5: `speech.test.ts`).
3. **Corrupt `localStorage` or invalid/wrong-version `.json` backup import** — must fall back safely to defaults on corrupt storage and reject invalid backups with a Spanish error without altering current state (pinned in Task 3: `storage.test.ts` and `backup.test.ts`).
4. **Offline state (`navigator.onLine === false`)** — mic practice, search dictation, and AI lookup controls must not render or fire network requests when offline (pinned in Task 6: `aiLookup.test.ts`, Task 8: `TripAndSearch.test.tsx`, Task 9: `RoleplayView.test.tsx`).
5. **Tab switching / backgrounding (`visibilitychange`) during Continuous Listening Mode or TTS** — must cancel active speech synthesis, preserve playback index, release Screen Wake Lock, and show fallback notice when `navigator.wakeLock` is unavailable (pinned in Task 5: `wakeLock.test.ts`, Task 11: `ReviewView.test.tsx`).

## Ajustes acordados (2026-12-06, después de revisar el plan)

1. **Íconos PNG:** iPhone no acepta SVG como ícono de pantalla de inicio. Se usan `apple-touch-icon.png` (180), `icon-192.png` y `icon-512.png` (este último también como `maskable`), con fondo cuadrado completo.
2. **Publicación (paso manual del usuario):** crear el repositorio en GitHub, conectarlo como `origin`, subir la rama `main` y en *Settings → Pages* elegir **Source: GitHub Actions**. Sin esto la app no llega al teléfono.
3. **Prueba en teléfono real:** después de publicar, instalar en Android y iPhone, activar **modo avión** y comprobar catálogo, buscador, Salvavidas, simulador, audio en inglés y español ("Probar voces") y que el progreso se conserva.
4. **Revisión de contenido a mitad del camino:** al terminar la Fase 1 (Tareas 1–8), el usuario revisa una muestra de tarjetas y pronunciaciones antes de escribir escenarios, Oído Nativo y ampliar a 48 tarjetas.
5. **Orden:** la Tarea 6 (IA) se mantuvo en su lugar porque todo se ejecuta seguido; no retrasa la Fase 1.
6. **Contenido inicial:** cada tarjeta lleva 2 respuestas del pasajero (el diseño pide 2–4), y la prueba de integridad lo exige.
7. **Estado global:** `useAppState` es un contexto de React (`src/hooks/useAppState.tsx`) para que todas las pantallas compartan el mismo progreso.

---

## File Structure Overview

- `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `public/icons/*`, `.github/workflows/deploy.yml` — project tooling, PWA manifest/SW, and GitHub Pages deploy.
- `src/types/content.ts`, `src/types/state.ts` — domain & persisted state TypeScript contracts.
- `src/data/stages.ts`, `src/data/lifelines.ts`, `src/data/phrases.ts`, `src/data/synonyms.ts`, `src/data/roleplays.ts`, `src/data/nativeEar.ts` — curated offline content.
- `src/services/storage.ts`, `src/services/backup.ts`, `src/services/search.ts`, `src/services/speech.ts`, `src/services/wakeLock.ts`, `src/services/aiLookup.ts` — isolated platform & domain services.
- `src/hooks/useAppState.ts`, `src/hooks/useSpeech.ts`, `src/hooks/useOnlineStatus.ts`, `src/hooks/useInstallPrompt.ts` — thin React state/browser hooks.
- `src/components/*` — focused mobile-first UI views and modals.

---

### Task 1: Project Scaffold, Tooling, PWA & Deploy Workflow (Fase 0)

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `public/icons/icon-192.svg`, `public/icons/icon-512.svg`, `public/icons/apple-touch-icon.svg`
- Create: `src/index.css`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/test/setup.ts`
- Create: `src/App.test.tsx`
- Create: `.github/workflows/deploy.yml`
- Create: `.gitignore`

**Interfaces:**
- Produces: runnable `npm run dev`, `npm run test`, `npm run build` (outputs `dist/sw.js` and `dist/manifest.webmanifest`); CSS theme variables via `data-theme="light|dark"` and text scale variables via `data-text-scale="normal|large|xlarge"` on `<html>`.

- [ ] **Step 1: Initialize project dependencies and scripts**

Create `package.json` with React 19, React DOM 19, `lucide-react`, TypeScript, Vite, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `vite-plugin-pwa`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `@types/react`, `@types/react-dom`.
Scripts: `"dev": "vite"`, `"build": "tsc -b && vite build"`, `"preview": "vite preview"`, `"test": "vitest run"`, `"test:watch": "vitest"`.
Add `.gitignore` ignoring `node_modules`, `dist`, `.DS_Store`, `coverage`.
Run `npm install`.

- [ ] **Step 2: Configure Vite, Tailwind CSS v4, Vitest, PWA & GitHub Pages workflow**

Configure `vite.config.ts`:
- `base: process.env.VITE_BASE_PATH || '/'`
- Plugins: `react()`, `tailwindcss()`, `VitePWA({ registerType: 'autoUpdate', manifest: { name: 'TransferEnglish', short_name: 'TransferEN', lang: 'es', display: 'standalone', start_url: '.', scope: '.', theme_color: '#0f172a', background_color: '#0f172a', icons: [...] }, workbox: { globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'] } })`.
- Vitest config (`environment: 'jsdom'`, `setupFiles: './src/test/setup.ts'`).
Create clean SVG PWA icons in `public/icons/` and `index.html` with `lang="es"`, viewport meta, apple-mobile-web-app metas, and title `TransferEnglish`.
Create `.github/workflows/deploy.yml` to run `npm ci`, `npm run test`, `VITE_BASE_PATH=/${{ github.event.repository.name }}/ npm run build`, and publish `dist/` to GitHub Pages on push to `main`.

- [ ] **Step 3: Write the failing smoke test**

```tsx
// src/App.test.tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App smoke test', () => {
  it('renders TransferEnglish header', () => {
    render(<App />);
    expect(screen.getByText(/TransferEnglish/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npm run test`
Expected: FAIL (missing `src/App.tsx`).

- [ ] **Step 5: Implement minimal `src/index.css`, `src/App.tsx`, and `src/main.tsx`**

Define high-contrast light/dark CSS tokens and `data-text-scale` root font-size rules (`normal: 16px`, `large: 18px`, `xlarge: 20px`) in `src/index.css`, export `App` rendering `TransferEnglish`, and mount in `src/main.tsx`.

- [ ] **Step 6: Verify tests and production PWA build**

Run: `npm run test && npm run build`
Expected: PASS; `dist/sw.js` and `dist/manifest.webmanifest` exist.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite React TS Tailwind PWA project and CI deploy"
```

---

### Task 2: Domain Types, Fixed Stages, Lifelines, Synonyms & Initial Curated Catalog (Fase 1a)

**Files:**
- Create: `src/types/content.ts`
- Create: `src/types/state.ts`
- Create: `src/data/stages.ts`
- Create: `src/data/lifelines.ts`
- Create: `src/data/phrases.ts`
- Create: `src/data/synonyms.ts`
- Test: `src/data/contentIntegrity.test.ts`

**Interfaces:**
- Produces:
  - `src/types/content.ts`: `EnglishVariant`, `TripType`, `StageId`, `StageDefinition`, `PassengerReply`, `PhraseCard`, `LifelinePhrase`, `CustomPhrase`, `SearchResult`, `RoleplayScenario`, `RoleplayNode`, `RoleplayOption`, `NativeEarDrill`.
  - `src/types/state.ts`: `ThemeMode`, `TextScale`, `Settings`, `PersistedState`.
  - `src/data/stages.ts`: `STAGES: StageDefinition[]`, `STAGE_MAP: Record<StageId, StageDefinition>`, `getStagesByTripType(tripType: TripType): StageDefinition[]`.
  - `src/data/lifelines.ts`: `LIFELINE_PHRASES: LifelinePhrase[]` (10 items).
  - `src/data/phrases.ts`: `CURATED_PHRASES: PhraseCard[]` (initial 24+ cards covering every `StageId` across `arrival`, `departure`, `emergency`, `numbers`).
  - `src/data/synonyms.ts`: `SYNONYM_GROUPS: string[][]`.

- [ ] **Step 1: Write `src/types/content.ts` and `src/types/state.ts`**

Match every interface and field name from Spec §3 verbatim:
- `TripType = 'arrival' | 'departure' | 'emergency' | 'numbers'`
- `StageId` covering all 21 fixed stages:
  - Arrival (6): `'arrival.greeting'`, `'arrival.luggage'`, `'arrival.comfort'`, `'arrival.highway_chat'`, `'arrival.local_tips'`, `'arrival.hotel_dropoff'`
  - Departure (5): `'departure.pickup'`, `'departure.flight_terminal'`, `'departure.vacation_chat'`, `'departure.airport_drive'`, `'departure.dropoff_farewell'`
  - Emergency (6): `'emergency.traffic'`, `'emergency.stops'`, `'emergency.flight_terminal'`, `'emergency.lost_items'`, `'emergency.health_comfort'`, `'emergency.missing_passenger'`
  - Numbers (4): `'numbers.time_distance'`, `'numbers.prices_payments'`, `'numbers.terminals_flights'`, `'numbers.schedules'`
- `Settings` with `theme`, `textScale`, `normalRate`, `slowRate`, `voiceEn?`, `voiceEs?`, `geminiApiKey?`, `geminiModel`, `installGuideDismissed`.
- `PersistedState` with `version: 1`, `favoriteIds`, `practiceIds`, `completedRoleplayIds`, `customPhrases`, `settings`.

- [ ] **Step 2: Write the failing content integrity test**

```ts
// src/data/contentIntegrity.test.ts
import { describe, expect, it } from 'vitest';
import { STAGES, STAGE_MAP } from './stages';
import { CURATED_PHRASES } from './phrases';
import { LIFELINE_PHRASES } from './lifelines';

describe('content integrity', () => {
  it('ensures unique IDs across curated phrases and lifelines', () => {
    const ids = [...CURATED_PHRASES.map((p) => p.id), ...LIFELINE_PHRASES.map((l) => l.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('validates every curated phrase has formal, native, phoneticEs, valid stage, and >=1 reply', () => {
    for (const card of CURATED_PHRASES) {
      expect(STAGE_MAP[card.stage]).toBeDefined();
      expect(STAGE_MAP[card.stage].tripType).toBe(card.tripType);
      expect(card.situationEs.trim().length).toBeGreaterThan(0);
      expect(card.spanish.trim().length).toBeGreaterThan(0);
      expect(card.formal.text.trim().length).toBeGreaterThan(0);
      expect(card.formal.phoneticEs.trim().length).toBeGreaterThan(0);
      expect(card.native.text.trim().length).toBeGreaterThan(0);
      expect(card.native.phoneticEs.trim().length).toBeGreaterThan(0);
      expect(card.passengerReplies.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('covers every defined stage with at least one curated card', () => {
    for (const stage of STAGES) {
      const count = CURATED_PHRASES.filter((p) => p.stage === stage.id).length;
      expect(count, `missing card for stage ${stage.id}`).toBeGreaterThanOrEqual(1);
    }
  });

  it('validates 8-12 lifeline phrases with English text and phoneticEs', () => {
    expect(LIFELINE_PHRASES.length).toBeGreaterThanOrEqual(8);
    expect(LIFELINE_PHRASES.length).toBeLessThanOrEqual(12);
    for (const item of LIFELINE_PHRASES) {
      expect(item.english.text.trim().length).toBeGreaterThan(0);
      expect(item.english.phoneticEs.trim().length).toBeGreaterThan(0);
      expect(item.whenToUseEs.trim().length).toBeGreaterThan(0);
    }
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm run test -- src/data/contentIntegrity.test.ts`
Expected: FAIL (data files do not exist yet).

- [ ] **Step 4: Implement `stages.ts`, `lifelines.ts`, `phrases.ts`, and `synonyms.ts`**

- `stages.ts`: all 21 stages with Spanish labels and order.
- `lifelines.ts`: 10 authentic driver survival phrases from §2.5 with §2.7 phonetics.
- `phrases.ts`: 24 high-value curated cards covering every single one of the 21 stages (Cancún ↔ Tulum greeting/sign/reservation check, luggage, A/C/water/Wi-Fi, long drive chat, cenotes/restaurants/tips, hotel drop-off, departure pickup, flight/terminal check, vacation chat, ETA to airport, terminal drop-off, traffic, OXXO/bathroom/ATM stop, flight delay/wrong terminal, forgotten items, motion sickness, missing passenger, times/distances, pesos/USD/tips, Terminals 2/3/4, pickup times). Every `phoneticEs` follows §2.7.
- `synonyms.ts`: groups such as `['bano', 'banio', 'sanitario', 'restroom', 'bathroom']`, `['aire', 'clima', 'ac', 'frio', 'calor', 'temperatura']`, `['trafico', 'transito', 'retraso', 'demora', 'tarde']`, `['dinero', 'efectivo', 'pesos', 'dolares', 'cajero', 'atm', 'propina', 'tip']`, `['maleta', 'equipaje', 'valija', 'bolsa', 'mochila']`, `['vuelo', 'avion', 'terminal', 'aerolinea']`, `['parada', 'oxxo', 'tienda', 'detener', 'parar']`.

- [ ] **Step 5: Run test to verify it passes**

Run: `npm run test -- src/data/contentIntegrity.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/types src/data
git commit -m "feat: add domain types, fixed stages, lifelines, synonyms, and initial catalog"
```

---

### Task 3: Persistence (`storage.ts`), Backup (`backup.ts`) & Core Hooks (Fase 1b)

**Files:**
- Create: `src/services/storage.ts`
- Create: `src/services/backup.ts`
- Create: `src/hooks/useAppState.ts`
- Create: `src/hooks/useOnlineStatus.ts`
- Create: `src/hooks/useInstallPrompt.ts`
- Test: `src/services/storage.test.ts`
- Test: `src/services/backup.test.ts`

**Interfaces:**
- Consumes: `PersistedState`, `Settings`, `CustomPhrase` from `src/types/state.ts` & `src/types/content.ts`.
- Produces:
  - `storage.ts`: `STORAGE_KEY = 'transfer-english:v1'`, `DEFAULT_SETTINGS: Settings` (with `geminiModel: 'gemini-2.5-flash'`, `normalRate: 1.0`, `slowRate: 0.7`, `theme: 'dark'`, `textScale: 'normal'`, `installGuideDismissed: false`), `DEFAULT_STATE: PersistedState`, `loadState(): PersistedState`, `saveState(state: PersistedState): boolean`, `requestPersistentStorage(): Promise<boolean>`.
  - `backup.ts`: `exportStateToJson(state: PersistedState): string`, `getBackupFilename(date?: Date): string` (`transfer-english-respaldo-AAAA-MM-DD.json`), `parseBackupJson(raw: string): { ok: true; state: PersistedState } | { ok: false; errorEs: string }`.
  - `useAppState()`: returns `{ state, toggleFavorite, togglePractice, markRoleplayCompleted, addCustomPhrase, deleteCustomPhrase, updateSettings, importState, resetProgress }`.
  - `useOnlineStatus()`: returns `boolean`.
  - `useInstallPrompt()`: returns `{ isStandalone, canPromptInstall, promptInstall }`.

- [ ] **Step 1: Write failing tests `src/services/storage.test.ts` and `src/services/backup.test.ts`**

Test cases to include (covers Review Focus #3):
- `storage.test.ts`:
  - Returns `DEFAULT_STATE` when `localStorage` is empty.
  - Round-trips saved favorites, practiceIds, customPhrases, and settings.
  - Falls back safely to `DEFAULT_STATE` when stored JSON is corrupt (`"{broken"`) or wrong version (`version: 99`).
  - Handles `localStorage.setItem` throwing `QuotaExceededError` by returning `false` without throwing.
- `backup.test.ts`:
  - `getBackupFilename(new Date(2026, 11, 6))` returns `'transfer-english-respaldo-2026-12-06.json'`.
  - `exportStateToJson` + `parseBackupJson` round-trips an identical `PersistedState`.
  - Rejects invalid JSON, missing fields, or `version: 2` with `{ ok: false, errorEs }` in Spanish.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -- src/services/storage.test.ts src/services/backup.test.ts`
Expected: FAIL (modules missing).

- [ ] **Step 3: Implement `storage.ts`, `backup.ts`, and hooks**

Implement strict runtime validation helper shared by `storage.ts` and `backup.ts` (validates `version === 1`, array fields, `customPhrases` shape, and merges partial `settings` onto `DEFAULT_SETTINGS`). Implement `useAppState.ts` calling `requestPersistentStorage()` once on mount and persisting changes via `saveState`. Implement `useOnlineStatus.ts` listening to `online`/`offline` window events, and `useInstallPrompt.ts` listening to `beforeinstallprompt` and checking `matchMedia('(display-mode: standalone)')` / `navigator.standalone`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm run test -- src/services/storage.test.ts src/services/backup.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/services/storage.ts src/services/backup.ts src/services/storage.test.ts src/services/backup.test.ts src/hooks
git commit -m "feat: add localStorage persistence, validated JSON backup, and core state hooks"
```

---

### Task 4: Offline Fuzzy & Synonym Search Engine (`search.ts`) (Fase 1c)

**Files:**
- Create: `src/services/search.ts`
- Test: `src/services/search.test.ts`

**Interfaces:**
- Consumes: `PhraseCard`, `LifelinePhrase`, `CustomPhrase`, `SearchResult` from `src/types/content.ts`; `SYNONYM_GROUPS` from `src/data/synonyms.ts`.
- Produces:
  - `normalizeText(input: string): string` (lowercase, NFD diacritic strip, strip `¿?¡!.,;:/-`, collapse whitespace).
  - `searchPhrases(query: string, corpus: { cards: PhraseCard[]; lifelines: LifelinePhrase[]; customPhrases: CustomPhrase[] }): SearchResult[]`.

- [ ] **Step 1: Write failing test `src/services/search.test.ts`**

Test cases (covers Review Focus #1):
- Empty/whitespace query returns `[]`.
- Matches Spanish without accents or with punctuation: `"¿Donde esta el banio??"` matches bathroom/restroom card.
- Expands synonyms: `"clima"` matches A/C card; `"propina"` matches tipping card.
- Tolerates 1-character typo on tokens ≥4 chars (e.g. `"trafco"` matches tráfico card, `"eqipaje"` matches equipaje card).
- Searches across all 3 kinds (`card`, `lifeline`, `custom`), returning custom phrases and lifelines alongside curated cards, sorted descending by `score`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/services/search.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/services/search.ts`**

Tokenize normalized query, expand each token with its synonym group (weighting direct token hits higher than synonym hits), score exact substring match + token matches + edit-distance ≤ 1 matches across `spanish`, `situationEs`, `keywords`, `formal.text`, `native.text` (and `english.text` / `whenToUseEs` for lifelines), filter `score > 0`, and sort descending by `score`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- src/services/search.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/services/search.ts src/services/search.test.ts
git commit -m "feat: add offline accent-tolerant synonym search engine"
```

---

### Task 5: Web Speech Adapter (`speech.ts`), Screen Wake Lock (`wakeLock.ts`) & `useSpeech` (Fase 1d)

**Files:**
- Create: `src/services/speech.ts`
- Create: `src/services/wakeLock.ts`
- Create: `src/hooks/useSpeech.ts`
- Test: `src/services/speech.test.ts`
- Test: `src/services/wakeLock.test.ts`

**Interfaces:**
- Produces:
  - `speech.ts`:
    - `isTtsSupported(): boolean`
    - `getAvailableVoices(): SpeechSynthesisVoice[]`
    - `selectBestVoice(voices: SpeechSynthesisVoice[], langPrefix: 'en' | 'es', preferredName?: string): SpeechSynthesisVoice | undefined` (priority: exact `preferredName` → `en-US`/`es-MX` with `localService: true` → any `langPrefix-*` with `localService: true` → `en-US`/`es-MX` → any `langPrefix-*`).
    - `speakText(text: string, opts: { lang: 'en-US' | 'es-MX'; rate: number; preferredVoiceName?: string; onEnd?: () => void; onError?: (reason: string) => void }): void` (cancels ongoing speech first; on utterance error retries once with an alternate `localService: true` voice of the same language).
    - `stopSpeaking(): void`
    - `testVoices(opts?: { voiceEn?: string; voiceEs?: string }): Promise<{ enOk: boolean; esOk: boolean; hasLocalEn: boolean; hasLocalEs: boolean }>`
    - `isSpeechRecognitionSupported(): boolean`
    - `startSpeechRecognition(opts: { lang: 'en-US' | 'es-MX'; onResult: (transcript: string) => void; onError: (msgEs: string) => void; onEnd?: () => void }): () => void`
    - `scoreSpokenMatch(expectedEnglish: string, spokenTranscript: string): { ratio: number; matchedWords: string[]; missingWords: string[] }`
  - `wakeLock.ts`:
    - `isWakeLockSupported(): boolean`
    - `acquireWakeLock(): Promise<WakeLockSentinel | null>`
    - `releaseWakeLock(sentinel: WakeLockSentinel | null): Promise<void>`
  - `useSpeech.ts`: reactive hook exposing `{ ttsSupported, sttSupported, voices, isSpeaking, speak, stop, startListening, stopListening }`, automatically calling `stopSpeaking()` on unmount.

- [ ] **Step 1: Write failing tests `src/services/speech.test.ts` and `src/services/wakeLock.test.ts`**

Test cases (covers Review Focus #2 & #5):
- `speech.test.ts`:
  - `selectBestVoice` prioritizes explicit `preferredName`, then `en-US` with `localService: true` over network `en-US` voices, then any local `en-*`, and returns `undefined` safely when `voices` is `[]`.
  - `speakText` calls `speechSynthesis.cancel()` before `speechSynthesis.speak()`, sets `utterance.rate` (`0.7` / `1.0`) and `utterance.lang`.
  - When utterance triggers `onerror`, retries once with a different local voice; does not loop infinitely if retry also fails.
  - Safely reports `isTtsSupported() === false` and calls `onError` when `window.speechSynthesis` is missing.
  - `scoreSpokenMatch("Could you turn up the A/C?", "could you turn up the ac")` returns `ratio >= 0.8`.
- `wakeLock.test.ts`:
  - Returns `null` safely when `navigator.wakeLock` is absent.
  - Requests `'screen'` wake lock when present and calls `sentinel.release()` on release.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -- src/services/speech.test.ts src/services/wakeLock.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `speech.ts`, `wakeLock.ts`, and `useSpeech.ts`**

Implement according to interfaces above. Listen to `speechSynthesis.addEventListener('voiceschanged', ...)` inside `useSpeech` with cleanup, plus refresh voices on first user speak invocation for iOS Safari compatibility.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm run test -- src/services/speech.test.ts src/services/wakeLock.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/services/speech.ts src/services/wakeLock.ts src/services/speech.test.ts src/services/wakeLock.test.ts src/hooks/useSpeech.ts
git commit -m "feat: add Web Speech adapter with local voice priority and Screen Wake Lock"
```

---

### Task 6: Optional Gemini AI Lookup Service (`aiLookup.ts`) (Fase 3a)

**Files:**
- Create: `src/services/aiLookup.ts`
- Test: `src/services/aiLookup.test.ts`

**Interfaces:**
- Consumes: `CustomPhrase` from `src/types/content.ts`.
- Produces:
  - `lookupPhraseWithAI(spanishQuery: string, opts: { apiKey: string; model: string; fetchImpl?: typeof fetch; timeoutMs?: number }): Promise<CustomPhrase>`.
  - `AiLookupError` (with clear Spanish `.message` for offline, missing key, HTTP 401/403, HTTP 404 model unavailable, HTTP 429 quota, timeout, malformed JSON).

- [ ] **Step 1: Write failing test `src/services/aiLookup.test.ts`**

Test cases (covers Review Focus #4):
- Rejects immediately with clear Spanish message when `apiKey` is empty or `navigator.onLine === false`.
- Sends request to `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent` with `model` from options (not hardcoded), parses valid JSON response into a `CustomPhrase` with `source: 'ai'`, `formal`, `native`, `notesEs`, and `passengerReplies`.
- Rejects malformed JSON or missing required `formal.text` with clear Spanish `AiLookupError`.
- Maps HTTP `401`/`403`, `404`, `429`, and timeout/AbortError to distinct Spanish error messages.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/services/aiLookup.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/services/aiLookup.ts`**

Prompt Gemini for strict JSON (`responseMimeType: 'application/json'`) tailored to Cancún–Tulum transfer drivers (using §2.7 phonetic conventions), apply `AbortController` timeout defaulting to `12000` ms, validate all fields, and assign `source: 'ai'`, `id: 'ai-' + crypto.randomUUID()` (fallback timestamp), and `createdAt: new Date().toISOString()`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- src/services/aiLookup.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/services/aiLookup.ts src/services/aiLookup.test.ts
git commit -m "feat: add optional Gemini AI lookup service with strict JSON validation"
```

---

### Task 7: App Shell, LifelineSheet, SettingsModal & InstallGuide (Fase 1e)

**Files:**
- Create: `src/components/Header.tsx`
- Create: `src/components/BottomNav.tsx`
- Create: `src/components/LifelineSheet.tsx`
- Create: `src/components/SettingsModal.tsx`
- Create: `src/components/InstallGuide.tsx`
- Modify: `src/App.tsx`
- Test: `src/components/AppShell.test.tsx`

**Interfaces:**
- Consumes: `useAppState`, `useSpeech`, `useOnlineStatus`, `useInstallPrompt`, `LIFELINE_PHRASES`, `exportStateToJson`, `parseBackupJson`, `getBackupFilename`, `testVoices`.
- Produces:
  - `ActiveTab = 'trips' | 'roleplay' | 'nativeEar' | 'review'`.
  - Complete mobile shell with fixed Header (`¿Cómo se dice...?`, `🆘 Salvavidas`, `Offline listo`/`En línea` badge, theme button, Settings button) and fixed 4-tab BottomNav.
  - Switching tabs or closing any sheet/modal calls `stopSpeaking()`.

- [ ] **Step 1: Write failing test `src/components/AppShell.test.tsx`**

Test cases:
- Renders the 4 bottom navigation tabs (`Viajes`, `Simulador`, `Oído Nativo`, `Repaso`).
- Clicking `🆘 Salvavidas` from any tab opens `LifelineSheet` showing survival phrases and triggers TTS on tap.
- Toggling theme updates `document.documentElement.dataset.theme`; changing text scale in Settings updates `document.documentElement.dataset.textScale`.
- Settings includes `"Probar voces"` button, offline voice installation instructions for Android & iPhone, Gemini API key + model inputs, and Export/Import backup controls (rejecting invalid JSON import with visible Spanish error).
- First open shows `InstallGuide` when `installGuideDismissed === false` and not standalone; dismissing persists `installGuideDismissed: true`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/components/AppShell.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `Header.tsx`, `BottomNav.tsx`, `LifelineSheet.tsx`, `SettingsModal.tsx`, `InstallGuide.tsx`, and wire into `App.tsx`**

Ensure large touch targets (≥44px), accessible `aria-label`s, clean backdrop/Escape closing, and `stopSpeaking()` on tab or modal transitions. Apply `data-theme` and `data-text-scale` to `document.documentElement` via `useEffect` in `App.tsx`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- src/components/AppShell.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/Header.tsx src/components/BottomNav.tsx src/components/LifelineSheet.tsx src/components/SettingsModal.tsx src/components/InstallGuide.tsx src/App.tsx src/components/AppShell.test.tsx
git commit -m "feat: add mobile app shell, lifeline sheet, settings modal, and install guide"
```

---

### Task 8: TripGuideView, PhraseCard, CustomPhraseForm & AskHowToSayModal (Fase 1f)

**Files:**
- Create: `src/components/PhraseCard.tsx`
- Create: `src/components/TripGuideView.tsx`
- Create: `src/components/CustomPhraseForm.tsx`
- Create: `src/components/AskHowToSayModal.tsx`
- Modify: `src/App.tsx`
- Test: `src/components/TripAndSearch.test.tsx`

**Interfaces:**
- Consumes: `CURATED_PHRASES`, `LIFELINE_PHRASES`, `getStagesByTripType`, `searchPhrases`, `lookupPhraseWithAI`, `useAppState`, `useSpeech`, `useOnlineStatus`.
- Produces:
  - `PhraseCard`: displays `situationEs`, `spanish`, favorite (★) & practice (↻) toggles, Formal & Native blocks with `phoneticEs` and `1x`/`0.7x` audio buttons, collapsible `Posibles respuestas del pasajero` (formal + native + audio + driver follow-up), `culturalTipEs`, and `"Generada por IA — verifica"` badge whenever `source === 'ai'`.
  - `TripGuideView`: 4-mode selector (`Llegada`, `Salida`, `Imprevistos`, `Números`), stage filter chips, filtered cards.
  - `CustomPhraseForm`: creates `CustomPhrase` with `source: 'custom'` (only `spanish` and `formal.text` required; `native`, `phoneticEs`, `notesEs` optional; supports `initialSpanish`).
  - `AskHowToSayModal`: instant offline search, online-only dictation button, direct Formal vs. Native preview cards with audio & expand-to-full-card, `"+ Guardar como frase propia"` prefilled with query, and online + API-key-only `"Consultar a la IA (Formal vs. Nativo)"` with 1-tap save offline.

- [ ] **Step 1: Write failing test `src/components/TripAndSearch.test.tsx`**

Test cases (covers Review Focus #4):
- Switches between all 4 modes (`Llegada`, `Salida`, `Imprevistos`, `Números`) and filters by stage chips.
- Expands `"Posibles respuestas del pasajero"` on a card and shows passenger formal/native reply + driver follow-up.
- Opens `"¿Cómo se dice...?"`, types `"banio"`, sees matching card with Formal & Native versions, and opens `+ Guardar como frase propia` with `"banio"` prefilled to save a custom phrase.
- When `navigator.onLine` is `false`, hides dictation button and hides `"Consultar a la IA"` button even if a Gemini API key is configured.
- Displays `"Generada por IA — verifica"` badge on any custom phrase with `source: 'ai'`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/components/TripAndSearch.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `PhraseCard.tsx`, `TripGuideView.tsx`, `CustomPhraseForm.tsx`, `AskHowToSayModal.tsx` and connect in `App.tsx`**

When audio has no voice available for the requested language, show a helpful inline status hint linking directly to `"Probar voces"` in Settings (§2.6).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- src/components/TripAndSearch.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/PhraseCard.tsx src/components/TripGuideView.tsx src/components/CustomPhraseForm.tsx src/components/AskHowToSayModal.tsx src/App.tsx src/components/TripAndSearch.test.tsx
git commit -m "feat: add trip guide, phrase cards, custom phrase form, and instant search modal"
```

---

### Task 9: Branching Roleplay Scenarios & RoleplayView (Fase 2a)

**Files:**
- Create: `src/data/roleplays.ts`
- Create: `src/components/RoleplayView.tsx`
- Modify: `src/data/contentIntegrity.test.ts`
- Modify: `src/App.tsx`
- Test: `src/components/RoleplayView.test.tsx`

**Interfaces:**
- Consumes: `RoleplayScenario`, `RoleplayNode`, `RoleplayOption`, `useSpeech`, `useOnlineStatus`, `scoreSpokenMatch`.
- Produces:
  - `ROLEPLAY_SCENARIOS: RoleplayScenario[]` (5 complete branching scenarios from §2.3: Cancún→Tulum couple arrival, tired family with luggage, long highway chat on Tulum/cenotes, rushed departure to Terminal 3, passenger asking for OXXO/ATM stop).
  - `RoleplayView`: scenario picker with completion badge, interactive chat timeline, passenger Formal/Native audio (`1x`/`0.7x`), `"Ocultar texto del pasajero"` toggle, Formal/Native response buttons with phonetics and feedback, online-only microphone practice button comparing spoken words via `scoreSpokenMatch`, and completion summary with replay button.

- [ ] **Step 1: Extend `contentIntegrity.test.ts` and write failing `src/components/RoleplayView.test.tsx`**

In `contentIntegrity.test.ts`: assert `ROLEPLAY_SCENARIOS.length === 5`, every `startNodeId` and `option.nextNodeId` exists in `scenario.nodes`, every scenario reaches at least one `isEnding: true` node via BFS from `startNodeId`, and ending nodes have `options: []`.
In `RoleplayView.test.tsx` (covers Review Focus #4):
- Lists all 5 scenarios, starts one, toggles `"Ocultar texto del pasajero"` (hides English/Spanish passenger text until revealed).
- Plays through to the ending node, displays completion summary, marks scenario completed in state, and allows replaying.
- Hides microphone practice button when `navigator.onLine` is `false`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -- src/data/contentIntegrity.test.ts src/components/RoleplayView.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `src/data/roleplays.ts`, `src/components/RoleplayView.tsx`, and wire into `App.tsx`**

Write rich, natural 3–4 turn branching Cancún ↔ Tulum dialogues with §2.7 phonetics and helpful Spanish feedback on each driver choice.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm run test -- src/data/contentIntegrity.test.ts src/components/RoleplayView.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/data/roleplays.ts src/data/contentIntegrity.test.ts src/components/RoleplayView.tsx src/App.tsx src/components/RoleplayView.test.tsx
git commit -m "feat: add 5 branching airport transfer roleplay scenarios and simulator view"
```

---

### Task 10: Native Ear Drills & NativeEarView (Fase 2b)

**Files:**
- Create: `src/data/nativeEar.ts`
- Create: `src/components/NativeEarView.tsx`
- Modify: `src/data/contentIntegrity.test.ts`
- Modify: `src/App.tsx`
- Test: `src/components/NativeEarView.test.tsx`

**Interfaces:**
- Consumes: `NativeEarDrill`, `useSpeech`.
- Produces:
  - `NATIVE_EAR_DRILLS: NativeEarDrill[]` (16 drills: North American reductions/linking like `going to → gonna`, `want to → wanna`, `could you → cudja`, `how long is it → how long's it`, `kind of → kinda`, `let me → lemme`, `a lot of → alotta`, `give me → gimme`, `got to → gotta`, `did you → didja`, `what are you → whatcha`, `out of → outta`, plus `th` tongue-between-teeth note per §2.7, and 3 confusing-number ear drills: `fifteen vs. fifty`, `thirteen vs. thirty`, `"two-thirty"` as time).
  - `NativeEarView`: category filter (`Todos`, `Reducciones`, `Números`), drill cards comparing Formal/Written vs. Fast Native with Spanish explanation + slow/normal audio, and audio-only mini-quiz with instant feedback.

- [ ] **Step 1: Extend `contentIntegrity.test.ts` and write failing `src/components/NativeEarView.test.tsx`**

In `contentIntegrity.test.ts`: assert `NATIVE_EAR_DRILLS.length >= 15`, unique IDs, non-empty `phoneticEs`, and `correctQuizIndex >= 0 && correctQuizIndex < drill.quizOptionsEs.length`.
In `NativeEarView.test.tsx`:
- Renders reductions and confusing-number drills.
- Mini-quiz plays audio without revealing the answer text, shows correct/incorrect Spanish feedback when user picks an option, and lets user reveal the full phrase.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -- src/data/contentIntegrity.test.ts src/components/NativeEarView.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `src/data/nativeEar.ts`, `src/components/NativeEarView.tsx`, and wire into `App.tsx`**

Follow §2.7 phonetics strictly across all drills and include the `th` pronunciation note.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm run test -- src/data/contentIntegrity.test.ts src/components/NativeEarView.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/data/nativeEar.ts src/data/contentIntegrity.test.ts src/components/NativeEarView.tsx src/App.tsx src/components/NativeEarView.test.tsx
git commit -m "feat: add 16 Native Ear drills including confusing numbers and listening quiz"
```

---

### Task 11: ReviewView & Continuous Listening Mode with Wake Lock (Fase 3b)

**Files:**
- Create: `src/components/ReviewView.tsx`
- Modify: `src/App.tsx`
- Test: `src/components/ReviewView.test.tsx`

**Interfaces:**
- Consumes: `useAppState`, `useSpeech`, `CURATED_PHRASES`, `PhraseCard`, `CustomPhraseForm`, `acquireWakeLock`, `releaseWakeLock`, `isWakeLockSupported`.
- Produces:
  - `ReviewView`: sub-filters (`Favoritas`, `Para repasar más`, `Mis frases propias`), `"+ Agregar frase propia"` action, delete button on custom phrases, and **Modo Escucha Continua** player (cycle: `Español → 1.5s pause → Inglés Formal → 1s pause → Inglés Nativo (if present) → next card`; large Play/Pause/Next/Speed controls; acquires wake lock while active; displays `"Mantén la pantalla encendida: si se bloquea, el audio se detiene."` when wake lock unsupported; saves current index and pauses + releases wake lock on `visibilitychange` hidden or unmount).

- [ ] **Step 1: Write failing test `src/components/ReviewView.test.tsx`**

Test cases (covers Review Focus #5):
- Filters correctly between `Favoritas`, `Para repasar más`, and `Mis frases propias` (including `"Generada por IA — verifica"` badge on AI custom phrases).
- Starting Continuous Listening Mode calls `acquireWakeLock()`, sequences `es-MX` → pause → `en-US` formal → pause → `en-US` native, and advances to next card.
- When `isWakeLockSupported()` is `false`, displays `"Mantén la pantalla encendida: si se bloquea, el audio se detiene."`.
- Dispatching `visibilitychange` with `document.hidden === true` pauses playback, cancels TTS, releases wake lock, and preserves current card index for resume.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/components/ReviewView.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `src/components/ReviewView.tsx` and wire into `App.tsx`**

Use refs/abort token inside the async playback loop so pause, next-card, visibility hide, or unmount immediately cancels pending timers and speech cleanly with zero race conditions.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- src/components/ReviewView.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/ReviewView.tsx src/App.tsx src/components/ReviewView.test.tsx
git commit -m "feat: add ReviewView with Continuous Listening Mode and wake lock handling"
```

---

### Task 12: Content Expansion to 48+ Cards, Phonetics Audit & Final Verification (Fase 4)

**Files:**
- Modify: `src/data/phrases.ts`
- Modify: `src/data/synonyms.ts`
- Modify: `src/data/contentIntegrity.test.ts`

**Interfaces:**
- Produces: Complete production catalog of ≥45 (target 48) richly detailed Cancún ↔ Tulum transfer cards covering every stage of Llegada, Salida, Imprevistos, and Números y dinero, verified for §2.7 phonetic consistency and local accuracy (Cancún Airport Terminals 2, 3, and 4; ~1h45–2h Cancún–Tulum drive; pesos/USD/tipping norms; cenotes, Zona Hotelera vs. Tulum Centro, beach clubs, sargazo/weather, OXXO/ATM stops).

- [ ] **Step 1: Add the 45+ card floor assertion to `src/data/contentIntegrity.test.ts`**

Add `expect(CURATED_PHRASES.length).toBeGreaterThanOrEqual(45);` and verify every `passengerReply` also has non-empty `formal.text`, `formal.phoneticEs`, `native.text`, `native.phoneticEs`, `driverFollowUpFormal.text`, and `driverFollowUpNative.text`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- src/data/contentIntegrity.test.ts`
Expected: FAIL (`CURATED_PHRASES.length` is < 45).

- [ ] **Step 3: Expand `src/data/phrases.ts` to 48 cards and enrich `src/data/synonyms.ts`**

Expand across all 4 modes:
- **Llegada (16 cards):** greeting with sign, confirming name/reservation, counting passengers & bags, waiting for missing party member, loading luggage & fragile items, offering A/C adjustment, cold water/beer, Wi-Fi/charger, seatbelts/safety, Cancún–Tulum ETA & traffic chat, weather/sargazo/beach chat, cenotes & Mayan ruins recommendations, Tulum restaurants/Zona Hotelera vs. Pueblo, exchanging money/ATMs/safety tips, arriving at hotel lobby/security gate, unloading & friendly farewell.
- **Salida (12 cards):** arriving at hotel lobby & confirming guest, confirming airline & Terminal (2/3/4), checking flight time & passport/ID reminder, loading bags & checking nothing left behind, asking how their trip/hotel was, asking favorite food/cenote/activity, traffic & estimated arrival at Cancún Airport, explaining terminal drop-off lanes, unloading luggage safely, helping find airline check-in doors, thanking for tip/review, warm goodbye & safe flight.
- **Imprevistos (11 cards):** heavy traffic / construction on Highway 307, bathroom stop request, OXXO / convenience store stop, ATM / cash stop, flight delayed / early arrival, passenger at wrong terminal (T2/T3/T4 transfer), forgotten phone/wallet/bag in hotel or van, motion sickness / feeling unwell, rain / sudden tropical storm, passenger not found at pickup point, vehicle issue / calling dispatch calmly.
- **Números y dinero (9 cards):** travel times & distances (30 min, 1h15, 1h45, 2h), quoting prices in pesos vs. USD, card vs. cash / change, tipping etiquette & thanking politely, Terminal 2 / 3 / 4 & domestic vs. international airlines, reading flight numbers clearly, pickup times (`AM`/`PM`, `"quarter past"`, `"half past"`, `"two-thirty"`), counting passengers & suitcases, highway tolls / extra stop fee.

Audit every `phoneticEs` against §2.7 conventions.

- [ ] **Step 4: Run full test suite and production PWA build**

Run: `npm run test && npm run build`
Expected: All test suites PASS; `tsc -b` clean; `dist/sw.js` and `dist/manifest.webmanifest` generated cleanly.

- [ ] **Step 5: Verify rendered app in production preview**

Start `npm run preview`, inspect mobile viewport (`390x844`) across all 4 tabs, `¿Cómo se dice...?`, `🆘 Salvavidas`, `Ajustes`, and dark/light + text scale modes, verifying zero console errors and Service Worker registration.

- [ ] **Step 6: Commit**

```bash
git add src/data/phrases.ts src/data/synonyms.ts src/data/contentIntegrity.test.ts
git commit -m "feat: expand catalog to 48 curated Cancun-Tulum transfer cards and audit phonetics"
```
