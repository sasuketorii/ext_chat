import { Actions } from '../shared/constants';
import type {
  Profile,
  InputConfig,
  SubmitConfig,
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

      case Actions.REGISTRATION_COMPLETE:
        handleRegistrationComplete(_sender.tab!.id!, message.payload)
          .then(() => sendResponse({ success: true }))
          .catch((e: Error) => sendResponse({ success: false, error: String(e) }));
        return true;

      case Actions.BROADCAST_SEND:
        broadcastSend(message.payload.text, message.payload.targetProfileIds)
          .then((result) => sendResponse(result))
          .catch((e) => {
            console.error('broadcastSend error:', e);
            sendResponse({ total: 0, success: 0, failure: 0, results: [] });
          });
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

/** 登録完了メッセージを受け取り Profile を保存する */
async function handleRegistrationComplete(
  tabId: number,
  payload: { url: string; input: InputConfig; submit: SubmitConfig; label: string },
): Promise<void> {
  const profile: Profile = {
    profileId: generateUUID(),
    label: payload.label,
    urlMatch: {
      type: 'glob',
      pattern: generateUrlPattern(payload.url),
    },
    input: payload.input,
    submit: payload.submit,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    lastKnownTabId: tabId,
  };
  await saveProfile(profile);
}

// ---------------------------------------------------------------------------
// Broadcast send (Phase 5)
// ---------------------------------------------------------------------------

/** 選択されたプロファイルに対応するタブへテキストを並列送信する */
async function broadcastSend(
  text: string,
  targetProfileIds: string[],
): Promise<BroadcastSendResponse> {
  const profiles = await getProfiles();
  const tabs = await getCurrentWindowTabs();

  const tasks = targetProfileIds.map(async (profileId) => {
    const profile = profiles[profileId];
    if (!profile) {
      return { profileId, tabId: -1, ok: false, error: 'プロファイル不明' };
    }

    const tab = tabs.find((t) => t.url && matchesUrl(t.url, profile.urlMatch));
    if (!tab || !tab.id) {
      return { profileId, tabId: -1, ok: false, error: 'タブが見つからない' };
    }

    // 権限外URLチェック（chrome://, chrome-extension://, about:// 等）
    if (
      tab.url &&
      (tab.url.startsWith('chrome://') ||
        tab.url.startsWith('chrome-extension://') ||
        tab.url.startsWith('about:'))
    ) {
      return { profileId, tabId: tab.id, ok: false, error: '権限外のURL' };
    }

    try {
      const result = await sendToTab(tab.id, profile, text);
      return { profileId, tabId: tab.id, ...result };
    } catch (e) {
      return { profileId, tabId: tab.id, ok: false, error: String(e) };
    }
  });

  const results = await Promise.all(tasks);
  const success = results.filter((r) => r.ok).length;
  const failure = results.filter((r) => !r.ok).length;

  return { total: results.length, success, failure, results };
}

/** 指定タブに injector を注入し、テキスト入力 + 送信を実行する */
async function sendToTab(
  tabId: number,
  profile: Profile,
  text: string,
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

  // Send the injection command
  try {
    const response = await chrome.tabs.sendMessage(tabId, {
      action: Actions.INJECT_AND_SEND,
      payload: {
        text,
        input: profile.input,
        submit: profile.submit,
      },
    });
    return response;
  } catch (e) {
    return { ok: false, error: `メッセージ送信失敗: ${String(e)}` };
  }
}
