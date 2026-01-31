import { Actions } from '../shared/constants';
import type {
  Profile,
  InputConfig,
  SubmitConfig,
  SubmitMode,
  KeyCombo,
  MessageFromSidePanel,
  MessageFromContentScript,
  BroadcastSendResponse,
} from '../types';
import { STORAGE_KEYS } from '../types';
import { generateUUID, generateUrlPattern, matchesUrl } from '../shared/utils';

// ---------------------------------------------------------------------------
// Storage operations
// ---------------------------------------------------------------------------

/** 全プロファイルを取得 */
async function getProfiles(): Promise<Record<string, Profile>> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.PROFILES);
  return result[STORAGE_KEYS.PROFILES] || {};
}

/** プロファイルを保存（追加 or 更新） */
async function saveProfile(profile: Profile): Promise<void> {
  const profiles = await getProfiles();
  profiles[profile.profileId] = profile;
  await chrome.storage.local.set({ [STORAGE_KEYS.PROFILES]: profiles });
}

/** プロファイルを削除 */
async function deleteProfile(profileId: string): Promise<void> {
  const profiles = await getProfiles();
  delete profiles[profileId];
  await chrome.storage.local.set({ [STORAGE_KEYS.PROFILES]: profiles });

  // 選択状態からも除去
  const selections = await getSelections();
  const filtered = selections.filter((id) => id !== profileId);
  if (filtered.length !== selections.length) {
    await saveSelections(filtered);
  }
}

/** 選択状態を取得 */
async function getSelections(): Promise<string[]> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.SELECTIONS);
  return result[STORAGE_KEYS.SELECTIONS]?.selectedProfileIds || [];
}

/** 選択状態を保存 */
async function saveSelections(selectedProfileIds: string[]): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEYS.SELECTIONS]: { selectedProfileIds },
  });
}

/** デフォルトキーコンボを取得 */
async function getDefaultKeyCombo(): Promise<KeyCombo | null> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.DEFAULT_KEY_COMBO);
  return result[STORAGE_KEYS.DEFAULT_KEY_COMBO] || null;
}

/** デフォルトキーコンボを保存 */
async function saveDefaultKeyCombo(keyCombo: KeyCombo): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.DEFAULT_KEY_COMBO]: keyCombo });
}

/** プロファイルのキーコンボを更新（mode を 'key-combo' に変更） */
async function updateProfileKeyCombo(profileId: string, keyCombo: KeyCombo): Promise<void> {
  const profiles = await getProfiles();
  const profile = profiles[profileId];
  if (!profile) return;
  profile.submit = {
    ...profile.submit,
    mode: 'key-combo' as SubmitMode,
    keyCombo,
  };
  profile.updatedAt = Date.now();
  await saveProfile(profile);
}

/** プロファイルのラベルを更新 */
async function updateProfileLabel(profileId: string, label: string): Promise<void> {
  const profiles = await getProfiles();
  const profile = profiles[profileId];
  if (!profile) return;
  profile.label = label;
  profile.updatedAt = Date.now();
  await saveProfile(profile);
}

/** プロファイルのキーコンボをリセット（autoモードに戻す） */
async function resetProfileKeyCombo(profileId: string): Promise<void> {
  const profiles = await getProfiles();
  const profile = profiles[profileId];
  if (!profile) return;
  const { keyCombo: _, ...restSubmit } = profile.submit;
  profile.submit = { ...restSubmit, mode: 'auto' as SubmitMode };
  profile.updatedAt = Date.now();
  await saveProfile(profile);
}

/** キーコンボを解決: プロファイル固有 → デフォルト → null */
async function resolveKeyCombo(profile: Profile): Promise<KeyCombo | null> {
  if (profile.submit.keyCombo) {
    return profile.submit.keyCombo;
  }
  return getDefaultKeyCombo();
}

// ---------------------------------------------------------------------------
// Tab operations
// ---------------------------------------------------------------------------

/** 現在ウィンドウのタブ一覧を取得 */
async function getCurrentWindowTabs(): Promise<chrome.tabs.Tab[]> {
  return chrome.tabs.query({ currentWindow: true });
}

// ---------------------------------------------------------------------------
// Side panel behaviour
// ---------------------------------------------------------------------------

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

// ---------------------------------------------------------------------------
// Message handler
// ---------------------------------------------------------------------------

chrome.runtime.onMessage.addListener(
  (
    message: MessageFromSidePanel | MessageFromContentScript,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response?: unknown) => void,
  ) => {
    switch (message.action) {
      case Actions.GET_TABS:
        getCurrentWindowTabs().then((tabs) => sendResponse({ tabs }));
        return true;

      case Actions.GET_PROFILES:
        getProfiles().then((profiles) => sendResponse({ profiles }));
        return true;

      case Actions.GET_SELECTIONS:
        getSelections().then((ids) =>
          sendResponse({ selectedProfileIds: ids }),
        );
        return true;

      case Actions.SAVE_SELECTIONS:
        saveSelections(message.payload.selectedProfileIds).then(() =>
          sendResponse({ success: true }),
        );
        return true;

      case Actions.DELETE_PROFILE:
        deleteProfile(message.payload.profileId).then(() =>
          sendResponse({ success: true }),
        );
        return true;

      case Actions.START_REGISTRATION:
        startRegistration(message.payload.tabId)
          .then(() => sendResponse({ success: true }))
          .catch((e: Error) => sendResponse({ success: false, error: e.message }));
        return true;

      case Actions.REGISTRATION_COMPLETE: {
        const tabId = _sender.tab?.id;
        if (tabId === undefined) {
          sendResponse({ success: false, error: 'タブ情報が取得できません' });
          return true;
        }
        handleRegistrationComplete(tabId, message.payload)
          .then(() => sendResponse({ success: true }))
          .catch((e: Error) => sendResponse({ success: false, error: String(e) }));
        return true;
      }

      case Actions.BROADCAST_SEND:
        broadcastSend(message.payload.text, message.payload.targetProfileIds, message.payload.withSubmit ?? true)
          .then((result) => sendResponse(result))
          .catch((e) => {
            console.error('broadcastSend error:', e);
            sendResponse({ total: 0, success: 0, failure: 1, results: [], error: String(e) });
          });
        return true;

      case Actions.BROADCAST_CLEAR:
        broadcastClear(message.payload.targetProfileIds)
          .then((result) => sendResponse(result))
          .catch((e) => {
            console.error('broadcastClear error:', e);
            sendResponse({ total: 0, success: 0, failure: 1, results: [], error: String(e) });
          });
        return true;

      case Actions.GET_DEFAULT_KEY_COMBO:
        getDefaultKeyCombo().then((keyCombo) => sendResponse({ keyCombo }));
        return true;

      case Actions.SAVE_DEFAULT_KEY_COMBO:
        saveDefaultKeyCombo(message.payload.keyCombo).then(() =>
          sendResponse({ success: true }),
        );
        return true;

      case Actions.UPDATE_PROFILE_KEY_COMBO:
        updateProfileKeyCombo(message.payload.profileId, message.payload.keyCombo).then(() =>
          sendResponse({ success: true }),
        );
        return true;

      case Actions.RESET_PROFILE_KEY_COMBO:
        resetProfileKeyCombo(message.payload.profileId).then(() =>
          sendResponse({ success: true }),
        );
        return true;

      case Actions.UPDATE_PROFILE_LABEL:
        updateProfileLabel(message.payload.profileId, message.payload.label).then(() =>
          sendResponse({ success: true }),
        );
        return true;
    }
  },
);

// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------

/** 登録モードの Content Script を対象タブに注入する */
async function startRegistration(tabId: number): Promise<void> {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['content/registration.js'],
    world: 'ISOLATED' as chrome.scripting.ExecutionWorld,
  });
}

/** 登録完了メッセージを受け取り Profile を保存する（同一URLパターンがあれば上書き） */
async function handleRegistrationComplete(
  tabId: number,
  payload: { url: string; input: InputConfig; submit: SubmitConfig; label: string },
): Promise<void> {
  const existingProfiles = await getProfiles();
  const pattern = generateUrlPattern(payload.url);

  // 既存プロファイルを検索（同一URLパターン）
  const existing = Object.values(existingProfiles).find(
    (p) => p.urlMatch.pattern === pattern,
  );

  const profile: Profile = {
    profileId: existing?.profileId ?? generateUUID(),
    label: payload.label,
    urlMatch: {
      type: 'glob',
      pattern,
    },
    input: payload.input,
    submit: payload.submit,
    createdAt: existing?.createdAt ?? Date.now(),
    updatedAt: Date.now(),
    lastKnownTabId: tabId,
  };
  await saveProfile(profile);
}

// ---------------------------------------------------------------------------
// Broadcast send (Phase 5)
// ---------------------------------------------------------------------------

/** 権限外URLを判定 */
function isRestrictedUrl(url: string | undefined): boolean {
  if (!url) return true;
  const restricted = ['chrome://', 'chrome-extension://', 'chrome-untrusted://', 'about:', 'edge://', 'devtools://', 'view-source:'];
  return restricted.some((prefix) => url.startsWith(prefix));
}

/** 選択されたプロファイルに対応するタブへテキストを並列送信する */
async function broadcastSend(
  text: string,
  targetProfileIds: string[],
  withSubmit: boolean,
): Promise<BroadcastSendResponse> {
  const profiles = await getProfiles();
  const tabs = await getCurrentWindowTabs();

  const tasks = targetProfileIds.flatMap((profileId) => {
    const profile = profiles[profileId];
    if (!profile) {
      return [Promise.resolve({ profileId, tabId: -1, ok: false, error: 'プロファイル不明' })];
    }

    const matchingTabs = tabs.filter((t) => t.url && matchesUrl(t.url, profile.urlMatch));
    if (matchingTabs.length === 0) {
      return [Promise.resolve({ profileId, tabId: -1, ok: false, error: 'タブが見つからない' })];
    }

    return matchingTabs
      .filter((tab) => tab.id !== undefined)
      .map(async (tab) => {
        if (isRestrictedUrl(tab.url)) {
          return { profileId, tabId: tab.id!, ok: false, error: '権限外のURL' };
        }
        try {
          const result = await sendToTab(tab.id!, profile, text, withSubmit);
          return { profileId, tabId: tab.id!, ...result };
        } catch (e) {
          return { profileId, tabId: tab.id!, ok: false, error: String(e) };
        }
      });
  });

  const results = await Promise.all(tasks);
  const success = results.filter((r) => r.ok).length;
  const failure = results.filter((r) => !r.ok).length;

  return { total: results.length, success, failure, results };
}

// ---------------------------------------------------------------------------
// Broadcast clear (一括クリア)
// ---------------------------------------------------------------------------

/** 選択されたプロファイルに対応するタブの入力欄を一括クリアする */
async function broadcastClear(
  targetProfileIds: string[],
): Promise<BroadcastSendResponse> {
  const profiles = await getProfiles();
  const tabs = await getCurrentWindowTabs();

  const tasks = targetProfileIds.flatMap((profileId) => {
    const profile = profiles[profileId];
    if (!profile) {
      return [Promise.resolve({ profileId, tabId: -1, ok: false, error: 'プロファイル不明' })];
    }

    const matchingTabs = tabs.filter((t) => t.url && matchesUrl(t.url, profile.urlMatch));
    if (matchingTabs.length === 0) {
      return [Promise.resolve({ profileId, tabId: -1, ok: false, error: 'タブが見つからない' })];
    }

    return matchingTabs
      .filter((tab) => tab.id !== undefined)
      .map(async (tab) => {
        if (isRestrictedUrl(tab.url)) {
          return { profileId, tabId: tab.id!, ok: false, error: '権限外のURL' };
        }
        try {
          const result = await clearTab(tab.id!, profile);
          return { profileId, tabId: tab.id!, ...result };
        } catch (e) {
          return { profileId, tabId: tab.id!, ok: false, error: String(e) };
        }
      });
  });

  const results = await Promise.all(tasks);
  const success = results.filter((r) => r.ok).length;
  const failure = results.filter((r) => !r.ok).length;

  return { total: results.length, success, failure, results };
}

/** 指定タブの入力欄をクリアする */
async function clearTab(
  tabId: number,
  profile: Profile,
): Promise<{ ok: boolean; error?: string }> {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content/injector.js'],
      world: 'ISOLATED' as chrome.scripting.ExecutionWorld,
    });
  } catch (e) {
    return { ok: false, error: `スクリプト注入失敗: ${String(e)}` };
  }

  try {
    const response = await chrome.tabs.sendMessage(tabId, {
      action: Actions.CLEAR_INPUT,
      payload: { input: profile.input },
    });
    return response;
  } catch (e) {
    return { ok: false, error: `メッセージ送信失敗: ${String(e)}` };
  }
}

/** 指定タブに injector を注入し、テキスト入力 + 送信を実行する */
async function sendToTab(
  tabId: number,
  profile: Profile,
  text: string,
  withSubmit: boolean,
): Promise<{ ok: boolean; error?: string }> {
  // Inject the injector content script
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content/injector.js'],
      world: 'ISOLATED' as chrome.scripting.ExecutionWorld,
    });
  } catch (e) {
    return { ok: false, error: `スクリプト注入失敗: ${String(e)}` };
  }

  // Resolve key combo and override submit config if needed
  // auto モードのみデフォルトキーコンボを適用する
  // enter / button / key-combo モードは明示設定なのでそのまま使う
  let submitConfig = profile.submit;
  if (submitConfig.mode === 'auto') {
    const keyCombo = await resolveKeyCombo(profile);
    if (keyCombo) {
      submitConfig = { ...submitConfig, mode: 'key-combo' as SubmitMode, keyCombo };
    }
  }

  // Send the appropriate command
  try {
    const response = await chrome.tabs.sendMessage(tabId, {
      action: Actions.INJECT_AND_SEND,
      payload: {
        text,
        input: profile.input,
        submit: submitConfig,
        withSubmit,
      },
    });
    return response;
  } catch (e) {
    return { ok: false, error: `メッセージ送信失敗: ${String(e)}` };
  }
}
