import { LifeBuoy, Moon, Search, Settings, Sun, Wifi, WifiOff } from 'lucide-react';
import type { ThemeMode } from '../types/state';

interface HeaderProps {
  online: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onOpenSearch: () => void;
  onOpenLifelines: () => void;
}

export function Header({ online, theme, onToggleTheme, onOpenSettings, onOpenSearch, onOpenLifelines }: HeaderProps) {
  return (
    <header
      className="sticky top-0 z-30 safe-top px-3 pb-2"
      style={{ backgroundColor: 'var(--bg-page)', borderBottom: '1px solid var(--border-subtle)' }}
    >
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-extrabold tracking-tight">TransferEnglish</h1>
        <span
          className="badge"
          role="status"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            color: online ? 'var(--text-secondary)' : 'var(--success)',
          }}
        >
          {online ? <Wifi size={12} aria-hidden /> : <WifiOff size={12} aria-hidden />}
          {online ? 'En línea' : 'Offline listo'}
        </span>
        <div className="ml-auto flex items-center">
          <button
            type="button"
            className="icon-btn"
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            onClick={onToggleTheme}
          >
            {theme === 'dark' ? <Sun size={22} /> : <Moon size={22} />}
          </button>
          <button type="button" className="icon-btn" aria-label="Ajustes" onClick={onOpenSettings}>
            <Settings size={22} />
          </button>
        </div>
      </div>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          className="btn flex-1 justify-start"
          style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
          onClick={onOpenSearch}
        >
          <Search size={20} aria-hidden />
          ¿Cómo se dice...?
        </button>
        <button
          type="button"
          className="btn"
          style={{ backgroundColor: 'var(--danger)', borderColor: 'var(--danger)', color: '#fff' }}
          onClick={onOpenLifelines}
          aria-label="🆘 Salvavidas"
        >
          <LifeBuoy size={20} aria-hidden />
          Salvavidas
        </button>
      </div>
    </header>
  );
}
