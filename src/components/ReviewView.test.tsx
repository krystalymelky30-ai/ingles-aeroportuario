import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../hooks/useAppState';
import { installFakeSpeech, makeState } from '../test/utils';
import type { CustomPhrase } from '../types/content';
import type { PersistedState } from '../types/state';
import { ReviewView } from './ReviewView';

const NO_PAUSES = { afterSpanish: 0, betweenEnglish: 0, betweenCards: 0 };

const aiPhrase: CustomPhrase = {
  id: 'ai-1',
  source: 'ai',
  spanish: '¿Quiere que ponga música?',
  formal: { text: 'Would you like some music?', phoneticEs: '' },
  createdAt: '2026-12-06T00:00:00.000Z',
};

const ownPhrase: CustomPhrase = {
  id: 'custom-1',
  source: 'custom',
  spanish: 'Abróchense el cinturón.',
  formal: { text: 'Please fasten your seatbelts.', phoneticEs: '' },
  createdAt: '2026-12-06T00:00:00.000Z',
};

function renderReview(state: PersistedState) {
  const user = userEvent.setup();
  render(
    <AppStateProvider initialState={state}>
      <ReviewView pauses={NO_PAUSES} />
    </AppStateProvider>,
  );
  return user;
}

const originalWakeLock = Object.getOwnPropertyDescriptor(navigator, 'wakeLock');
const originalHidden = Object.getOwnPropertyDescriptor(document, 'hidden');

function installWakeLock() {
  const sentinel = { release: vi.fn().mockResolvedValue(undefined) };
  const request = vi.fn().mockResolvedValue(sentinel);
  Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
  return { request, sentinel };
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.unstubAllGlobals();
  if (originalWakeLock) Object.defineProperty(navigator, 'wakeLock', originalWakeLock);
  else delete (navigator as unknown as Record<string, unknown>).wakeLock;
  if (originalHidden) Object.defineProperty(document, 'hidden', originalHidden);
  else delete (document as unknown as Record<string, unknown>).hidden;
});

describe('Repaso', () => {
  it('filters favorites, practice and own phrases (with AI badge)', async () => {
    const user = renderReview(
      makeState({ favoriteIds: ['arr-comfort-water'], practiceIds: ['emg-traffic'], customPhrases: [aiPhrase, ownPhrase] }),
    );
    expect(screen.getByRole('article', { name: 'Ofrecer agua' })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Avisar que hay tráfico' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Para repasar más' }));
    expect(screen.getByRole('article', { name: 'Avisar que hay tráfico' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mis frases propias' }));
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(screen.getByText('Generada por IA — verifica')).toBeInTheDocument();

    const own = screen.getByRole('article', { name: 'Abróchense el cinturón.' });
    await user.click(within(own).getByRole('button', { name: 'Borrar frase propia' }));
    expect(screen.queryByText('Please fasten your seatbelts.')).not.toBeInTheDocument();
  });

  it('adds an own phrase from the review tab', async () => {
    const user = renderReview(makeState());
    await user.click(screen.getByRole('button', { name: /Agregar frase propia/ }));
    const form = screen.getByRole('form', { name: 'Nueva frase propia' });
    await user.type(within(form).getByLabelText(/En español/), 'Ya casi llegamos.');
    await user.type(within(form).getByLabelText(/En inglés \(formal\)/), 'We are almost there.');
    await user.click(within(form).getByRole('button', { name: 'Guardar frase' }));
    expect(screen.getByRole('button', { name: 'Mis frases propias' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(screen.getByRole('article', { name: 'Ya casi llegamos.' })).getByText('We are almost there.')).toBeInTheDocument();
  });

  it('plays Spanish → formal → native in a loop and keeps the screen on', async () => {
    const { spoken } = installFakeSpeech();
    const { request } = installWakeLock();
    const user = renderReview(makeState({ favoriteIds: ['arr-comfort-water', 'emg-traffic'] }));
    const player = screen.getByRole('region', { name: 'Modo Escucha Continua' });

    await user.click(within(player).getByRole('button', { name: 'Reproducir' }));
    expect(request).toHaveBeenCalledWith('screen');
    await waitFor(() => expect(spoken).toHaveLength(1));
    expect(spoken[0]).toMatchObject({ text: '¿Gusta una botella de agua? Están frías.', lang: 'es-MX' });

    act(() => spoken[0].onend?.());
    await waitFor(() => expect(spoken).toHaveLength(2));
    expect(spoken[1]).toMatchObject({ text: 'Would you like a bottle of water? They are cold.', lang: 'en-US' });

    act(() => spoken[1].onend?.());
    await waitFor(() => expect(spoken).toHaveLength(3));
    expect(spoken[2].text).toBe("Want some water? There's cold ones in the cooler.");

    act(() => spoken[2].onend?.());
    await waitFor(() => expect(spoken).toHaveLength(4));
    expect(spoken[3].lang).toBe('es-MX');
    expect(within(player).getByText('Tarjeta 2 de 2')).toBeInTheDocument();
  });

  it('shows a notice when wake lock is not supported', () => {
    delete (navigator as unknown as Record<string, unknown>).wakeLock;
    renderReview(makeState({ favoriteIds: ['arr-comfort-water'] }));
    expect(screen.getByText('Mantén la pantalla encendida: si se bloquea, el audio se detiene.')).toBeInTheDocument();
  });

  it('pauses, stops speech and releases the wake lock when the page is hidden, keeping the position', async () => {
    const { spoken, synth } = installFakeSpeech();
    const { sentinel } = installWakeLock();
    const user = renderReview(makeState({ favoriteIds: ['arr-comfort-water', 'emg-traffic'] }));
    const player = screen.getByRole('region', { name: 'Modo Escucha Continua' });

    await user.click(within(player).getByRole('button', { name: 'Siguiente' }));
    expect(within(player).getByText('Tarjeta 2 de 2')).toBeInTheDocument();
    await user.click(within(player).getByRole('button', { name: 'Reproducir' }));
    await waitFor(() => expect(spoken).toHaveLength(1));
    const cancelsBefore = synth.cancel.mock.calls.length;

    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(synth.cancel.mock.calls.length).toBeGreaterThan(cancelsBefore);
    await waitFor(() => expect(sentinel.release).toHaveBeenCalled());
    expect(within(player).getByRole('button', { name: 'Reproducir' })).toBeInTheDocument();
    expect(within(player).getByText('Tarjeta 2 de 2')).toBeInTheDocument();
  });
});
