import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { installFakeSpeech, makeState } from '../test/utils';

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

async function openNativeEar() {
  const user = userEvent.setup();
  render(<App initialState={makeState()} />);
  const nav = screen.getByRole('navigation', { name: 'Secciones' });
  await user.click(within(nav).getByRole('button', { name: 'Oído Nativo' }));
  return user;
}

describe('Oído Nativo', () => {
  it('shows reduction and number drills and filters them', async () => {
    const user = await openNativeEar();
    expect(screen.getByRole('article', { name: 'going to → gonna' })).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'fifteen (15) ↔ fifty (50)' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Números' }));
    expect(screen.queryByRole('article', { name: 'going to → gonna' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(3);
  });

  it('plays the quiz audio without revealing the phrase, then gives feedback', async () => {
    const { spoken } = installFakeSpeech();
    const user = await openNativeEar();
    const card = screen.getByRole('article', { name: 'want to → wanna' });
    expect(within(card).queryByText('Wanna stop for lunch?')).not.toBeInTheDocument();

    await user.click(within(card).getByRole('button', { name: 'Escuchar lento' }));
    expect(spoken.at(-1)).toMatchObject({ text: 'Wanna stop for lunch?', rate: 0.7 });
    expect(within(card).queryByText('Wanna stop for lunch?')).not.toBeInTheDocument();

    await user.click(within(card).getByRole('button', { name: '¿Ya comió?' }));
    expect(within(card).getByRole('status')).toHaveTextContent('Casi. Dijo: “¿Quiere parar a comer?”');
    expect(within(card).getByText('Wanna stop for lunch?')).toBeInTheDocument();

    await user.click(within(card).getByRole('button', { name: 'Intentar de nuevo' }));
    await user.click(within(card).getByRole('button', { name: '¿Quiere parar a comer?' }));
    expect(within(card).getByRole('status')).toHaveTextContent('¡Correcto!');
  });

  it('lets the user reveal the full phrase without answering', async () => {
    const user = await openNativeEar();
    const card = screen.getByRole('article', { name: 'let me → lemme' });
    await user.click(within(card).getByRole('button', { name: 'Mostrar frase' }));
    expect(within(card).getByText('Lemme check my phone.')).toBeInTheDocument();
    expect(within(card).getByText('Let me check my phone.')).toBeInTheDocument();
  });
});
