import type { Profile, InputConfig, SubmitConfig, KeyCombo } from './profile';

export interface GetTabsMessage { action: 'GET_TABS'; }
export interface GetTabsResponse { tabs: chrome.tabs.Tab[]; }

export interface GetProfilesMessage { action: 'GET_PROFILES'; }
export interface GetProfilesResponse { profiles: Record<string, Profile>; }

export interface GetSelectionsMessage { action: 'GET_SELECTIONS'; }
export interface GetSelectionsResponse { selectedProfileIds: string[]; }

export interface SaveSelectionsMessage {
  action: 'SAVE_SELECTIONS';
  payload: { selectedProfileIds: string[] };
}
export interface SaveSelectionsResponse { success: boolean; }

export interface StartRegistrationMessage {
  action: 'START_REGISTRATION';
  payload: { tabId: number };
}
export interface StartRegistrationResponse { success: boolean; error?: string; }

export interface BroadcastSendMessage {
  action: 'BROADCAST_SEND';
  payload: { text: string; targetProfileIds: string[]; withSubmit?: boolean; };
}
export interface BroadcastSendResponse {
  total: number;
  success: number;
  failure: number;
  results: Array<{ profileId: string; tabId: number; ok: boolean; error?: string; }>;
  error?: string;
}

export interface DeleteProfileMessage {
  action: 'DELETE_PROFILE';
  payload: { profileId: string };
}
export interface DeleteProfileResponse { success: boolean; }

export interface RegistrationCompleteMessage {
  action: 'REGISTRATION_COMPLETE';
  payload: { url: string; input: InputConfig; submit: SubmitConfig; label: string; };
}

export interface InjectAndSendMessage {
  action: 'INJECT_AND_SEND';
  payload: { text: string; input: InputConfig; submit: SubmitConfig; withSubmit?: boolean; };
}
export interface InjectAndSendResponse { ok: boolean; error?: string; usedSubmitMethod?: string; }

export interface BroadcastClearMessage {
  action: 'BROADCAST_CLEAR';
  payload: { targetProfileIds: string[] };
}

export interface ClearInputMessage {
  action: 'CLEAR_INPUT';
  payload: { input: InputConfig };
}

export interface ClearInputResponse {
  ok: boolean;
  error?: string;
}

export interface GetDefaultKeyComboMessage { action: 'GET_DEFAULT_KEY_COMBO'; }
export interface GetDefaultKeyComboResponse { keyCombo: KeyCombo | null; }

export interface SaveDefaultKeyComboMessage {
  action: 'SAVE_DEFAULT_KEY_COMBO';
  payload: { keyCombo: KeyCombo };
}
export interface SaveDefaultKeyComboResponse { success: boolean; }

export interface UpdateProfileKeyComboMessage {
  action: 'UPDATE_PROFILE_KEY_COMBO';
  payload: { profileId: string; keyCombo: KeyCombo };
}
export interface UpdateProfileKeyComboResponse { success: boolean; }

export interface ResetProfileKeyComboMessage {
  action: 'RESET_PROFILE_KEY_COMBO';
  payload: { profileId: string };
}
export interface ResetProfileKeyComboResponse { success: boolean; }

export interface UpdateProfileLabelMessage {
  action: 'UPDATE_PROFILE_LABEL';
  payload: { profileId: string; label: string };
}
export interface UpdateProfileLabelResponse { success: boolean; }

export type MessageFromSidePanel =
  | GetTabsMessage | GetProfilesMessage | GetSelectionsMessage
  | SaveSelectionsMessage | StartRegistrationMessage
  | BroadcastSendMessage | DeleteProfileMessage | BroadcastClearMessage
  | GetDefaultKeyComboMessage | SaveDefaultKeyComboMessage | UpdateProfileKeyComboMessage
  | ResetProfileKeyComboMessage | UpdateProfileLabelMessage;

export type MessageFromContentScript = RegistrationCompleteMessage;
export type MessageToContentScript = InjectAndSendMessage | ClearInputMessage;
