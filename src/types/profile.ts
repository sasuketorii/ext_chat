export type InputKind = 'textarea' | 'input_text' | 'contenteditable' | 'unknown';
export type SubmitMode = 'enter' | 'button' | 'auto' | 'key-combo';

export interface KeyCombo {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}

export interface InputConfig {
  primarySelector: string;
  fallbackSelector?: string;
  kind: InputKind;
}

export interface SubmitConfig {
  mode: SubmitMode;
  buttonSelector?: string;
  keyCombo?: KeyCombo;
}

export type UrlMatchType = 'prefix' | 'glob';

export interface UrlMatch {
  type: UrlMatchType;
  pattern: string;
}

export interface Profile {
  profileId: string;
  label: string;
  urlMatch: UrlMatch;
  input: InputConfig;
  submit: SubmitConfig;
  createdAt: number;
  updatedAt: number;
  lastKnownTabId?: number;
}
