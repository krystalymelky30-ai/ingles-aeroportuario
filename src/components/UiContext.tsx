import { createContext, useContext } from 'react';

export interface UiApi {
  openSettings: () => void;
  openSearch: (initialQuery?: string) => void;
}

export const UiContext = createContext<UiApi>({ openSettings: () => {}, openSearch: () => {} });

export const useUi = () => useContext(UiContext);
