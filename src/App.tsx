import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppStateProvider, useAppState } from './hooks/useAppState';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useInstallPrompt } from './hooks/useInstallPrompt';
import { stopSpeaking } from './services/speech';
import type { PersistedState } from './types/state';
import { AskHowToSayModal } from './components/AskHowToSayModal';
import { BottomNav, type ActiveTab } from './components/BottomNav';
import { Header } from './components/Header';
import { InstallGuide } from './components/InstallGuide';
import { LifelineSheet } from './components/LifelineSheet';
import { NativeEarView } from './components/NativeEarView';
import { RoleplayView } from './components/RoleplayView';
import { SettingsModal } from './components/SettingsModal';
import { TripGuideView } from './components/TripGuideView';
import { UiContext, type UiApi } from './components/UiContext';

function ComingSoon({ title }: { title: string }) {
  return (
    <div className="surface p-6 text-center">
      <p className="text-lg font-bold">{title}</p>
      <p className="mt-1" style={{ color: 'var(--text-muted)' }}>
        Próximamente.
      </p>
    </div>
  );
}

function AppShell() {
  const { state, updateSettings } = useAppState();
  const { settings } = state;
  const online = useOnlineStatus();
  const { isStandalone } = useInstallPrompt();
  const [tab, setTab] = useState<ActiveTab>('trips');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [lifelinesOpen, setLifelinesOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchSeed, setSearchSeed] = useState('');
  const [installOpen, setInstallOpen] = useState(() => !settings.installGuideDismissed && !isStandalone);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.textScale = settings.textScale;
  }, [settings.theme, settings.textScale]);

  const changeTab = (next: ActiveTab) => {
    stopSpeaking();
    setTab(next);
    document.documentElement.scrollTop = 0;
  };

  const closeInstall = useCallback(() => {
    setInstallOpen(false);
    if (!settings.installGuideDismissed) updateSettings({ installGuideDismissed: true });
  }, [settings.installGuideDismissed, updateSettings]);

  const ui = useMemo<UiApi>(
    () => ({
      openSettings: () => setSettingsOpen(true),
      openSearch: (initial?: string) => {
        setSearchSeed(initial ?? '');
        setSearchOpen(true);
      },
    }),
    [],
  );

  const views: Record<ActiveTab, ReactNode> = {
    trips: <TripGuideView />,
    roleplay: <RoleplayView />,
    nativeEar: <NativeEarView />,
    review: <ComingSoon title="Repaso" />,
  };

  return (
    <UiContext.Provider value={ui}>
      <div className="min-h-dvh flex flex-col max-w-xl mx-auto">
        <Header
          online={online}
          theme={settings.theme}
          onToggleTheme={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenSearch={() => ui.openSearch()}
          onOpenLifelines={() => setLifelinesOpen(true)}
        />
        <main className="flex-1 px-3 pt-3 pb-28">{views[tab]}</main>
        <BottomNav active={tab} onChange={changeTab} />
      </div>
      <LifelineSheet open={lifelinesOpen} onClose={() => setLifelinesOpen(false)} />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenInstallGuide={() => {
          setSettingsOpen(false);
          setInstallOpen(true);
        }}
      />
      <InstallGuide open={installOpen} onClose={closeInstall} />
      <AskHowToSayModal open={searchOpen} onClose={() => setSearchOpen(false)} initialQuery={searchSeed} />
    </UiContext.Provider>
  );
}

export function App({ initialState }: { initialState?: PersistedState }) {
  return (
    <AppStateProvider initialState={initialState}>
      <AppShell />
    </AppStateProvider>
  );
}

export default App;
