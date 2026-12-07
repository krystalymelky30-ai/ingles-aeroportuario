import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { STORAGE_KEY } from '../services/storage';
import { installFakeSpeech, makeState } from '../test/utils';

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('App shell', () => {
  it('renders the 4 bottom tabs and switches between them', async () => {
    const user = userEvent.setup();
    render(<App initialState={makeState()} />);
    const nav = screen.getByRole('navigation', { name: 'Secciones' });
    for (const label of ['Viajes', 'Simulador', 'Oído Nativo', 'Repaso']) {
      expect(within(nav).getByRole('button', { name: label })).toBeInTheDocument();
    }
    await user.click(within(nav).getByRole('button', { name: 'Repaso' }));
    expect(within(nav).getByRole('button', { name: 'Repaso' })).toHaveAttribute('aria-current', 'page');
  });

  it('opens the lifeline sheet and speaks a phrase on tap', async () => {
    const { spoken } = installFakeSpeech();
    const user = userEvent.setup();
    render(<App initialState={makeState()} />);
    await user.click(screen.getByRole('button', { name: '🆘 Salvavidas' }));
    const dialog = screen.getByRole('dialog', { name: '🆘 Salvavidas' });
    await user.click(within(dialog).getByRole('button', { name: /Decir: Sorry, could you say that again/ }));
    expect(spoken.at(-1)?.text).toBe('Sorry, could you say that again, slowly?');
    expect(spoken.at(-1)?.lang).toBe('en-US');
  });

  it('toggles theme and text scale on <html>', async () => {
    const user = userEvent.setup();
    render(<App initialState={makeState()} />);
    expect(document.documentElement.dataset.theme).toBe('dark');
    await user.click(screen.getByRole('button', { name: 'Cambiar a modo claro' }));
    expect(document.documentElement.dataset.theme).toBe('light');

    await user.click(screen.getByRole('button', { name: 'Ajustes' }));
    const settings = screen.getByRole('dialog', { name: 'Ajustes' });
    await user.click(within(settings).getByRole('button', { name: 'Muy grande' }));
    expect(document.documentElement.dataset.textScale).toBe('xlarge');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).settings.textScale).toBe('xlarge');
  });

  it('shows voice test, voice install help, Gemini fields and backup controls in settings', async () => {
    const user = userEvent.setup();
    render(<App initialState={makeState()} />);
    await user.click(screen.getByRole('button', { name: 'Ajustes' }));
    const settings = screen.getByRole('dialog', { name: 'Ajustes' });
    expect(within(settings).getByRole('button', { name: /Probar voces/ })).toBeInTheDocument();
    expect(within(settings).getByText(/Instalar datos de voz/)).toBeInTheDocument();
    expect(within(settings).getByText(/Contenido leído/)).toBeInTheDocument();
    expect(within(settings).getByLabelText('Clave de Gemini')).toBeInTheDocument();
    expect(within(settings).getByLabelText('Modelo de Gemini')).toHaveValue('gemini-2.5-flash');
    expect(within(settings).getByRole('button', { name: /Exportar progreso/ })).toBeInTheDocument();

    const file = new File(['not json'], 'respaldo.json', { type: 'application/json' });
    await user.upload(within(settings).getByLabelText('Archivo de respaldo'), file);
    expect(await within(settings).findByRole('alert')).toHaveTextContent(/no es un respaldo válido/);
  });

  it('imports a valid backup after confirming', async () => {
    const user = userEvent.setup();
    render(<App initialState={makeState()} />);
    await user.click(screen.getByRole('button', { name: 'Ajustes' }));
    const settings = screen.getByRole('dialog', { name: 'Ajustes' });
    const backup = makeState({ favoriteIds: ['arr-comfort-ac'], settings: { theme: 'light' } });
    await user.upload(
      within(settings).getByLabelText('Archivo de respaldo'),
      new File([JSON.stringify(backup)], 'respaldo.json', { type: 'application/json' }),
    );
    await user.click(await within(settings).findByRole('button', { name: 'Sí, importar' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).favoriteIds).toEqual(['arr-comfort-ac']);
  });

  it('shows the install guide on first open and remembers dismissal', async () => {
    const user = userEvent.setup();
    render(<App initialState={makeState({ settings: { installGuideDismissed: false } })} />);
    const guide = screen.getByRole('dialog', { name: 'Instala TransferEnglish' });
    expect(within(guide).getByText(/Agregar a pantalla de inicio/)).toBeInTheDocument();
    await user.click(within(guide).getByRole('button', { name: 'Entendido' }));
    expect(screen.queryByRole('dialog', { name: 'Instala TransferEnglish' })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).settings.installGuideDismissed).toBe(true);
  });
});
