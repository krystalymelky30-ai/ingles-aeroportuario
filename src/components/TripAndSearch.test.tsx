import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { STORAGE_KEY } from '../services/storage';
import { installFakeSpeech, makeState, setOnline } from '../test/utils';
import type { CustomPhrase } from '../types/content';

beforeEach(() => {
  localStorage.clear();
  setOnline(true);
});
afterEach(() => {
  vi.unstubAllGlobals();
  setOnline(true);
});

const aiPhrase: CustomPhrase = {
  id: 'ai-1',
  source: 'ai',
  spanish: '¿Quiere que ponga música?',
  situationEs: 'Ofrecer música',
  formal: { text: 'Would you like me to play some music?', phoneticEs: 'Ud yúu láik mi tu pléi sam miúsik?' },
  native: { text: 'Want some music?', phoneticEs: 'Uánt sam miúsik?' },
  createdAt: '2026-12-06T00:00:00.000Z',
};

describe('Trip guide', () => {
  it('switches between the 4 modes and filters by stage', async () => {
    const user = userEvent.setup();
    render(<App initialState={makeState()} />);
    const tabs = screen.getByRole('tablist', { name: 'Tipo de viaje' });
    for (const label of ['Llegada', 'Salida', 'Imprevistos', 'Números y dinero']) {
      await user.click(within(tabs).getByRole('tab', { name: label }));
      expect(within(tabs).getByRole('tab', { name: label })).toHaveAttribute('aria-selected', 'true');
    }

    await user.click(within(tabs).getByRole('tab', { name: 'Imprevistos' }));
    await user.click(screen.getByRole('button', { name: 'Paradas (baño, OXXO, cajero)' }));
    const articles = screen.getAllByRole('article');
    expect(articles).toHaveLength(2);
    expect(screen.getByRole('article', { name: 'Ofrecer parada para el baño' })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Avisar que hay tráfico' })).not.toBeInTheDocument();
  });

  it('expands passenger replies with driver follow-up', async () => {
    const user = userEvent.setup();
    render(<App initialState={makeState()} />);
    const card = screen.getByRole('article', { name: 'Preguntar por el aire acondicionado' });
    await user.click(within(card).getByRole('button', { name: /Posibles respuestas del pasajero/ }));
    expect(within(card).getByText('Tiene calor')).toBeInTheDocument();
    expect(within(card).getByText('Could you make it a little cooler, please?')).toBeInTheDocument();
    expect(within(card).getByText(/Tú respondes: Claro, lo pongo más frío/)).toBeInTheDocument();
  });

  it('plays normal and slow audio', async () => {
    const { spoken } = installFakeSpeech();
    const user = userEvent.setup();
    render(<App initialState={makeState()} />);
    const card = screen.getByRole('article', { name: 'Preguntar por el aire acondicionado' });
    await user.click(within(card).getByRole('button', { name: 'Escuchar formal lento' }));
    expect(spoken.at(-1)).toMatchObject({
      text: 'Is the air conditioning temperature comfortable for you?',
      rate: 0.7,
    });
    await user.click(within(card).getByRole('button', { name: 'Escuchar nativo normal' }));
    expect(spoken.at(-1)).toMatchObject({ text: 'Is the AC okay? Too cold?', rate: 1 });
  });

  it('marks favorites and persists them', async () => {
    const user = userEvent.setup();
    render(<App initialState={makeState()} />);
    const card = screen.getByRole('article', { name: 'Ofrecer agua' });
    await user.click(within(card).getByRole('button', { name: 'Marcar como favorita' }));
    expect(within(card).getByRole('button', { name: 'Quitar de favoritas' })).toHaveAttribute('aria-pressed', 'true');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).favoriteIds).toContain('arr-comfort-water');
  });
});

describe('¿Cómo se dice...?', () => {
  it('finds a card for "banio" and saves a custom phrase prefilled with the query', async () => {
    const user = userEvent.setup();
    render(<App initialState={makeState()} />);
    await user.click(screen.getByRole('button', { name: /¿Cómo se dice/ }));
    const dialog = screen.getByRole('dialog', { name: '¿Cómo se dice...?' });
    await user.type(within(dialog).getByRole('searchbox'), 'banio');
    const results = within(dialog).getByRole('list', { name: 'Resultados' });
    expect(within(results).getByText('Do you need to use the restroom? There is a gas station in ten minutes.')).toBeInTheDocument();
    expect(within(results).getByText("Anybody need a bathroom break? There's a gas station in ten.")).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /Guardar como frase propia/ }));
    const form = within(dialog).getByRole('form', { name: 'Nueva frase propia' });
    expect(within(form).getByLabelText(/En español/)).toHaveValue('banio');
    await user.clear(within(form).getByLabelText(/En español/));
    await user.type(within(form).getByLabelText(/En español/), '¿Dónde está el baño?');
    await user.type(within(form).getByLabelText(/En inglés \(formal\)/), 'Where is the restroom?');
    await user.click(within(form).getByRole('button', { name: 'Guardar frase' }));
    expect(within(dialog).getByText(/Frase guardada/)).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!).customPhrases;
    expect(saved[0]).toMatchObject({ source: 'custom', spanish: '¿Dónde está el baño?' });
  });

  it('requires Spanish and English in the custom phrase form', async () => {
    const user = userEvent.setup();
    render(<App initialState={makeState()} />);
    await user.click(screen.getByRole('button', { name: /¿Cómo se dice/ }));
    const dialog = screen.getByRole('dialog', { name: '¿Cómo se dice...?' });
    await user.type(within(dialog).getByRole('searchbox'), 'xyzxyz');
    expect(within(dialog).getByText('No encontré esa frase en la app.')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /Guardar como frase propia/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Guardar frase' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(/español y en inglés/);
  });

  it('shows the AI button only when online with a key', async () => {
    const user = userEvent.setup();
    render(<App initialState={makeState({ settings: { geminiApiKey: 'k' } })} />);
    await user.click(screen.getByRole('button', { name: /¿Cómo se dice/ }));
    const dialog = screen.getByRole('dialog', { name: '¿Cómo se dice...?' });
    await user.type(within(dialog).getByRole('searchbox'), 'musica');
    expect(within(dialog).getByRole('button', { name: /Consultar a la IA/ })).toBeInTheDocument();
  });

  it('hides dictation and AI when offline, even with a key', async () => {
    vi.stubGlobal('webkitSpeechRecognition', class {});
    setOnline(false);
    const user = userEvent.setup();
    render(<App initialState={makeState({ settings: { geminiApiKey: 'k' } })} />);
    expect(screen.getByText('Offline listo')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /¿Cómo se dice/ }));
    const dialog = screen.getByRole('dialog', { name: '¿Cómo se dice...?' });
    await user.type(within(dialog).getByRole('searchbox'), 'musica');
    expect(within(dialog).queryByRole('button', { name: /Consultar a la IA/ })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: /Dictar/ })).not.toBeInTheDocument();
  });

  it('shows dictation when online and supported', async () => {
    vi.stubGlobal('webkitSpeechRecognition', class {});
    const user = userEvent.setup();
    render(<App initialState={makeState()} />);
    await user.click(screen.getByRole('button', { name: /¿Cómo se dice/ }));
    expect(screen.getByRole('button', { name: 'Dictar en español' })).toBeInTheDocument();
  });

  it('labels AI phrases with "Generada por IA — verifica"', async () => {
    const user = userEvent.setup();
    render(<App initialState={makeState({ customPhrases: [aiPhrase] })} />);
    await user.click(screen.getByRole('button', { name: /¿Cómo se dice/ }));
    const dialog = screen.getByRole('dialog', { name: '¿Cómo se dice...?' });
    await user.type(within(dialog).getByRole('searchbox'), 'musica');
    expect(within(dialog).getByText('Generada por IA — verifica')).toBeInTheDocument();
  });
});
