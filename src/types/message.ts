import type { Profile, InputConfig, SubmitConfig } from './profile';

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
  payload: { text: string; targetProfileIds: string[]; };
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
  payload: { text: string; input: InputConfig; submit: SubmitConfig; };
}
export interface InjectAndSendResponse { ok: boolean; error?: string; }

export type MessageFromSidePanel =
  | GetTabsMessage | GetProfilesMessage | GetSelectionsMessage
  | SaveSelectionsMessage | StartRegistrationMessage
  | BroadcastSendMessage | DeleteProfileMessage;

export type MessageFromContentScript = RegistrationCompleteMessage;
export type MessageToContentScript = InjectAndSendMessage;
