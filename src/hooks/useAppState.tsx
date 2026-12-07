import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CustomPhrase } from '../types/content';
import type { PersistedState, Settings } from '../types/state';
import { DEFAULT_STATE, loadState, requestPersistentStorage, saveState } from '../services/storage';

export interface AppStateApi {
  state: PersistedState;
  /** true si el último guardado falló (almacenamiento lleno o bloqueado). */
  saveFailed: boolean;
  toggleFavorite: (id: string) => void;
  togglePractice: (id: string) => void;
  markRoleplayCompleted: (id: string) => void;
  addCustomPhrase: (phrase: CustomPhrase) => void;
  deleteCustomPhrase: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  importState: (state: PersistedState) => void;
  resetProgress: () => void;
}

const AppStateContext = createContext<AppStateApi | null>(null);

const toggleId = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export function AppStateProvider({ children, initialState }: { children: ReactNode; initialState?: PersistedState }) {
  const [state, setState] = useState<PersistedState>(() => initialState ?? loadState());
  const [saveFailed, setSaveFailed] = useState(false);
  const isFirstRender = useRef(true);

  useEffect(() => {
    void requestPersistentStorage();
  }, []);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setSaveFailed(!saveState(state));
  }, [state]);

  const toggleFavorite = useCallback((id: string) => {
    setState((s) => ({ ...s, favoriteIds: toggleId(s.favoriteIds, id) }));
  }, []);

  const togglePractice = useCallback((id: string) => {
    setState((s) => ({ ...s, practiceIds: toggleId(s.practiceIds, id) }));
  }, []);

  const markRoleplayCompleted = useCallback((id: string) => {
    setState((s) =>
      s.completedRoleplayIds.includes(id) ? s : { ...s, completedRoleplayIds: [...s.completedRoleplayIds, id] },
    );
  }, []);

  const addCustomPhrase = useCallback((phrase: CustomPhrase) => {
    setState((s) => ({ ...s, customPhrases: [phrase, ...s.customPhrases.filter((p) => p.id !== phrase.id)] }));
  }, []);

  const deleteCustomPhrase = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      customPhrases: s.customPhrases.filter((p) => p.id !== id),
      favoriteIds: s.favoriteIds.filter((x) => x !== id),
      practiceIds: s.practiceIds.filter((x) => x !== id),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const importState = useCallback((next: PersistedState) => setState(next), []);

  const resetProgress = useCallback(() => {
    // Conserva los ajustes (tema, voces, clave) y borra solo el progreso.
    setState((s) => ({ ...DEFAULT_STATE, settings: s.settings }));
  }, []);

  const api = useMemo<AppStateApi>(
    () => ({
      state,
      saveFailed,
      toggleFavorite,
      togglePractice,
      markRoleplayCompleted,
      addCustomPhrase,
      deleteCustomPhrase,
      updateSettings,
      importState,
      resetProgress,
    }),
    [state, saveFailed, toggleFavorite, togglePractice, markRoleplayCompleted, addCustomPhrase, deleteCustomPhrase, updateSettings, importState, resetProgress],
  );

  return <AppStateContext.Provider value={api}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateApi {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState debe usarse dentro de <AppStateProvider>');
  return ctx;
}
