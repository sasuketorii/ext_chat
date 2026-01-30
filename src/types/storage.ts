import type { Profile } from './profile';

export interface StorageSchema {
  profiles: Record<string, Profile>;
  selections: { selectedProfileIds: string[]; };
}

export const STORAGE_KEYS = {
  PROFILES: 'profiles',
  SELECTIONS: 'selections',
} as const;
