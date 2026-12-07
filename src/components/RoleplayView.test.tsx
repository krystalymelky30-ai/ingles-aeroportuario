import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { STORAGE_KEY } from '../services/storage';
import { installFakeSpeech, makeState, setOnline } from '../test/utils';

beforeEach(() => {
  localStorage.clear();
  setOnline(true);
});
afterEach(() => {
  vi.unstubAllGlobals();
  setOnline(true);
});

async function openSimulator() {
  const user = userEvent.setup();
  render(<App initialState={makeState()} />);
  const nav = screen.getByRole('navigation', { name: 'Secciones' });
  await user.click(within(nav).getByRole('button', { name: 'Simulador' }));
  return user;
}

describe('Simulador', () => {
  it('lists the 5 scenarios', async () => {
    await openSimulator();
    const list = screen.getByRole('region', { name: 'Escenarios del simulador' });
    expect(within(list).getAllByRole('article')).toHaveLength(5);
  });

  it('plays the passenger line automatically when a scenario starts', async () => {
    const { spoken } = installFakeSpeech();
    const user = await openSimulator();
    await user.click(screen.getByRole('button', { name: 'Empezar: Llegada Cancún → Tulum con pareja' }));
    expect(spoken.at(-1)?.text).toBe("Hey! You our driver? We're the Carters.");
  });

  it('hides passenger text until revealed', async () => {
    const user = await openSimulator();
    await user.click(screen.getByRole('button', { name: 'Empezar: Llegada Cancún → Tulum con pareja' }));
    expect(screen.getByText("Hey! You our driver? We're the Carters.")).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ocultar texto del pasajero' }));
    expect(screen.queryByText("Hey! You our driver? We're the Carters.")).not.toBeInTheDocument();
    expect(screen.queryByText('Hola, ¿usted es nuestro chofer? Somos los Carter.')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mostrar texto' }));
    expect(screen.getByText("Hey! You our driver? We're the Carters.")).toBeInTheDocument();
  });

  it('plays through to the end, shows a summary, saves completion and allows replay', async () => {
    const user = await openSimulator();
    await user.click(screen.getByRole('button', { name: 'Empezar: Llegada Cancún → Tulum con pareja' }));

    for (let step = 0; step < 4; step++) {
      const choices = screen.getByRole('group', { name: 'Elige tu respuesta' });
      const buttons = within(choices).getAllByRole('button', { name: /^Responder:/ });
      await user.click(buttons[step % 2]);
    }

    const summary = screen.getByRole('region', { name: 'Resumen' });
    expect(within(summary).getByText('¡Servicio completado!')).toBeInTheDocument();
    expect(within(summary).getByText('Yes, welcome to Cancún. May I take your luggage?')).toBeInTheDocument();
    expect(within(summary).getByText('About an hour forty-five.')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).completedRoleplayIds).toContain('rp-couple-tulum');

    await user.click(within(summary).getByRole('button', { name: /Repetir escenario/ }));
    expect(screen.getByRole('group', { name: 'Elige tu respuesta' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Resumen' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Volver a escenarios' }));
    const card = screen.getByRole('article', { name: 'Llegada Cancún → Tulum con pareja' });
    expect(within(card).getByText('Completado')).toBeInTheDocument();
  });

  it('shows feedback for the chosen answer', async () => {
    const user = await openSimulator();
    await user.click(screen.getByRole('button', { name: 'Empezar: Parada en cajero u OXXO' }));
    await user.click(screen.getByRole('button', { name: "Responder: Sure, there's one at an OXXO up ahead." }));
    expect(screen.getByText('✓ "Up ahead" = "más adelante".')).toBeInTheDocument();
  });

  it('shows microphone practice only when online and supported', async () => {
    vi.stubGlobal('webkitSpeechRecognition', class {});
    const user = await openSimulator();
    await user.click(screen.getByRole('button', { name: 'Empezar: Llegada Cancún → Tulum con pareja' }));
    expect(screen.getByRole('button', { name: 'Practicar en voz alta' })).toBeInTheDocument();
    setOnline(false);
    expect(await screen.findByText('Offline listo')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Practicar en voz alta' })).not.toBeInTheDocument();
  });
});
