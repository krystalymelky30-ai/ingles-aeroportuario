import type { CustomPhrase } from './content';

export type ThemeMode = 'light' | 'dark';
export type TextScale = 'normal' | 'large' | 'xlarge';

export interface Settings {
  theme: ThemeMode;
  textScale: TextScale;
  normalRate: number;
  slowRate: number;
  voiceEn?: string;
  voiceEs?: string;
  geminiApiKey?: string;
  geminiModel: string;
  installGuideDismissed: boolean;
}

export interface PersistedState {
  version: 1;
  favoriteIds: string[];
  practiceIds: string[];
  completedRoleplayIds: string[];
  customPhrases: CustomPhrase[];
  settings: Settings;
}
