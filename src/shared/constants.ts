export const Actions = {
  GET_TABS: 'GET_TABS',
  GET_PROFILES: 'GET_PROFILES',
  GET_SELECTIONS: 'GET_SELECTIONS',
  SAVE_SELECTIONS: 'SAVE_SELECTIONS',
  START_REGISTRATION: 'START_REGISTRATION',
  BROADCAST_SEND: 'BROADCAST_SEND',
  DELETE_PROFILE: 'DELETE_PROFILE',
  REGISTRATION_COMPLETE: 'REGISTRATION_COMPLETE',
  INJECT_AND_SEND: 'INJECT_AND_SEND',
  BROADCAST_CLEAR: 'BROADCAST_CLEAR',
  CLEAR_INPUT: 'CLEAR_INPUT',
  GET_DEFAULT_KEY_COMBO: 'GET_DEFAULT_KEY_COMBO',
  SAVE_DEFAULT_KEY_COMBO: 'SAVE_DEFAULT_KEY_COMBO',
  UPDATE_PROFILE_KEY_COMBO: 'UPDATE_PROFILE_KEY_COMBO',
  RESET_PROFILE_KEY_COMBO: 'RESET_PROFILE_KEY_COMBO',
  UPDATE_PROFILE_LABEL: 'UPDATE_PROFILE_LABEL',
} as const;

export type ActionType = typeof Actions[keyof typeof Actions];

export const HIGHLIGHT_CLASS = '__mtcb-highlight';
export const OVERLAY_ID = '__mtcb-overlay';
export const TOAST_ID = '__mtcb-toast';
export const STATUS_BAR_ID = '__mtcb-status-bar';

export const RegistrationState = {
  IDLE: 'Idle',
  SELECTING_INPUT: 'SelectingInput',
  SELECTING_SUBMIT: 'SelectingSubmit',
  CONFIRMED: 'Confirmed',
  CANCELLED: 'Cancelled',
  ERROR: 'Error',
} as const;

export type RegistrationStateType = typeof RegistrationState[keyof typeof RegistrationState];

export const SendState = {
  READY: 'Ready',
  SENDING: 'Sending',
  DONE: 'Done',
  ERROR: 'Error',
} as const;

export type SendStateType = typeof SendState[keyof typeof SendState];
