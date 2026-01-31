import type { Profile, KeyCombo } from './profile';

export interface StorageSchema {
  profiles: Record<string, Profile>;
  selections: { selectedProfileIds: string[]; };
  defaultKeyCombo?: KeyCombo;
}

export const STORAGE_KEYS = {
  PROFILES: 'profiles',
  SELECTIONS: 'selections',
  DEFAULT_KEY_COMBO: 'defaultKeyCombo',
} as const;
