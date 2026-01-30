import { Actions, SendState, type SendStateType } from '../shared/constants';
import type { Profile } from '../types/profile';
import type { BroadcastSendResponse } from '../types/message';
import { matchesUrl, extractDomain } from '../shared/utils';
import { STORAGE_KEYS } from '../types/storage';

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

let sendState: SendStateType = SendState.READY;
let currentProfiles: Record<string, Profile> = {};
let currentSelections: string[] = [];
let currentTabs: chrome.tabs.Tab[] = [];

// ---------------------------------------------------------------------------
// Initialisation
// ---------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  init();
});

async function init(): Promise<void> {
  const refreshBtn = document.getElementById('btn-refresh');
  const reflectBtn = document.getElementById('btn-reflect');
  const sendBtn = document.getElementById('btn-send');

  const clearBtn = document.getElementById('btn-clear');

  refreshBtn?.addEventListener('click', () => refreshTabList());
  clearBtn?.addEventListener('click', () => handleClear());
  reflectBtn?.addEventListener('click', () => handleBroadcast(false));
  sendBtn?.addEventListener('click', () => handleBroadcast(true));

  await refreshTabList();

  // 登録完了後の自動更新: profiles が変更されたら自動リフレッシュ
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes[STORAGE_KEYS.PROFILES]) {
      refreshTabList();
    }
  });
}

// ---------------------------------------------------------------------------
// Data fetching
// ---------------------------------------------------------------------------

async function refreshTabList(): Promise<void> {
  try {
    const [tabsRes, profilesRes, selectionsRes] = await Promise.all([
      chrome.runtime.sendMessage({ action: Actions.GET_TABS }),
      chrome.runtime.sendMessage({ action: Actions.GET_PROFILES }),
      chrome.runtime.sendMessage({ action: Actions.GET_SELECTIONS }),
    ]);

    currentTabs = tabsRes.tabs;
    currentProfiles = profilesRes.profiles;
    currentSelections = selectionsRes.selectedProfileIds;

    renderTabList(tabsRes.tabs, currentProfiles, currentSelections);
  } catch (err) {
    console.error('refreshTabList error:', err);
    showStatus('タブ情報の取得に失敗しました', 'error');
    currentTabs = [];
    currentProfiles = {};
    currentSelections = [];
    renderTabList([], {}, []);
  }
}

// ---------------------------------------------------------------------------
// Tab ↔ Profile matching
// ---------------------------------------------------------------------------

function matchTabToProfile(
  tab: chrome.tabs.Tab,
  profiles: Record<string, Profile>,
): Profile | null {
  if (!tab.url) return null;
  const matches = Object.values(profiles).filter((p) =>
    matchesUrl(tab.url!, p.urlMatch),
  );
  if (matches.length === 0) return null;
  matches.sort((a, b) => b.updatedAt - a.updatedAt || a.profileId.localeCompare(b.profileId));
  return matches[0];
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

function renderTabList(
  tabs: chrome.tabs.Tab[],
  profiles: Record<string, Profile>,
  selections: string[],
): void {
  const container = document.getElementById('tab-list');
  if (!container) return;

  container.innerHTML = '';

  if (tabs.length === 0 && Object.keys(profiles).length === 0) {
    container.textContent = 'タブがありません';
    return;
  }

  const matchedProfileIds = new Set<string>();

  for (const tab of tabs) {
    const profile = matchTabToProfile(tab, profiles);
    const hasProfile = profile !== null;
    const isSelected = hasProfile && selections.includes(profile.profileId);

    if (hasProfile) {
      matchedProfileIds.add(profile.profileId);
    }

    const row = document.createElement('div');
    row.className = 'tab-row';

    // Checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'tab-checkbox';
    if (hasProfile) {
      checkbox.dataset.profileId = profile.profileId;
      checkbox.checked = isSelected;
      checkbox.addEventListener('change', () => {
        onSelectionChange(profile.profileId, checkbox.checked);
      });
    } else {
      checkbox.disabled = true;
    }
    row.appendChild(checkbox);

    // Tab info
    const info = document.createElement('div');
    info.className = 'tab-info';

    const title = document.createElement('span');
    title.className = 'tab-title';
    title.textContent = tab.title || '(無題)';
    info.appendChild(title);

    const domain = document.createElement('span');
    domain.className = 'tab-domain';
    domain.textContent = tab.url ? extractDomain(tab.url) : '';
    info.appendChild(domain);

    row.appendChild(info);

    // Status badge
    const status = document.createElement('span');
    if (hasProfile) {
      status.className = 'tab-status registered';
      status.textContent = '登録済';
    } else {
      status.className = 'tab-status unregistered';
      status.textContent = '未登録';
    }
    row.appendChild(status);

    // Register button
    const regBtn = document.createElement('button');
    regBtn.className = 'btn-register';
    regBtn.textContent = '登録';
    if (tab.id !== undefined) {
      regBtn.dataset.tabId = String(tab.id);
      regBtn.addEventListener('click', () => {
        startRegistration(tab.id!);
      });
    }
    row.appendChild(regBtn);

    container.appendChild(row);
  }

  // マッチしなかった孤立プロファイルをグレーアウト表示
  const orphanedProfiles = Object.values(profiles).filter(
    (p) => !matchedProfileIds.has(p.profileId),
  );
  for (const profile of orphanedProfiles) {
    const row = document.createElement('div');
    row.className = 'tab-row orphaned';

    // Checkbox (disabled)
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'tab-checkbox';
    checkbox.disabled = true;
    row.appendChild(checkbox);

    // Profile info
    const info = document.createElement('div');
    info.className = 'tab-info';

    const title = document.createElement('span');
    title.className = 'tab-title';
    title.textContent = profile.label || '(無題)';
    info.appendChild(title);

    const domain = document.createElement('span');
    domain.className = 'tab-domain';
    domain.textContent = profile.urlMatch.pattern;
    info.appendChild(domain);

    row.appendChild(info);

    // Status badge: タブなし
    const status = document.createElement('span');
    status.className = 'tab-status no-tab';
    status.textContent = 'タブなし';
    row.appendChild(status);

    // Delete button for orphaned profiles
    const delBtn = document.createElement('button');
    delBtn.className = 'btn-register';
    delBtn.textContent = '削除';
    delBtn.addEventListener('click', async () => {
      await chrome.runtime.sendMessage({
        action: Actions.DELETE_PROFILE,
        payload: { profileId: profile.profileId },
      });
      await refreshTabList();
    });
    row.appendChild(delBtn);

    container.appendChild(row);
  }
}

// ---------------------------------------------------------------------------
// Selection persistence
// ---------------------------------------------------------------------------

async function onSelectionChange(
  profileId: string,
  checked: boolean,
): Promise<void> {
  if (checked) {
    if (!currentSelections.includes(profileId)) {
      currentSelections.push(profileId);
    }
  } else {
    currentSelections = currentSelections.filter((id) => id !== profileId);
  }
  await chrome.runtime.sendMessage({
    action: Actions.SAVE_SELECTIONS,
    payload: { selectedProfileIds: currentSelections },
  });

  // 同じ profileId を持つ全チェックボックスを同期
  const checkboxes = document.querySelectorAll<HTMLInputElement>(
    `.tab-checkbox[data-profile-id="${profileId}"]`
  );
  checkboxes.forEach((cb) => {
    cb.checked = checked;
  });
}

// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------

async function startRegistration(tabId: number): Promise<void> {
  const response = await chrome.runtime.sendMessage({
    action: Actions.START_REGISTRATION,
    payload: { tabId },
  });
  if (!response.success) {
    showStatus(`登録エラー: ${response.error}`, 'error');
  }
}

// ---------------------------------------------------------------------------
// Send
// ---------------------------------------------------------------------------

async function handleClear(): Promise<void> {
  if (sendState === SendState.SENDING) return;

  if (currentSelections.length === 0) {
    showStatus('クリア対象が選択されていません', 'error');
    return;
  }

  sendState = SendState.SENDING;
  updateSendUI();

  try {
    const response: BroadcastSendResponse = await chrome.runtime.sendMessage({
      action: Actions.BROADCAST_CLEAR,
      payload: { targetProfileIds: currentSelections },
    });

    sendState = SendState.DONE;
    // サイドパネルの入力欄もクリア
    const input = document.getElementById('message-input') as HTMLInputElement;
    if (input) input.value = '';

    if (response.failure > 0) {
      showStatus(`クリア: 成功 ${response.success} / 失敗 ${response.failure}`, 'error');
    } else {
      showStatus(`クリア完了: ${response.success}件`, 'success');
    }
  } catch (err) {
    sendState = SendState.ERROR;
    showStatus(`クリアエラー: ${String(err)}`, 'error');
  }

  updateSendUI();

  setTimeout(() => {
    sendState = SendState.READY;
    updateSendUI();
  }, 3000);
}

async function handleBroadcast(withSubmit: boolean): Promise<void> {
  if (sendState === SendState.SENDING) return;

  const input = document.getElementById('message-input') as HTMLInputElement;
  const text = input.value.trim();
  if (!text) return;

  if (currentSelections.length === 0) {
    showStatus('送信先が選択されていません', 'error');
    return;
  }

  // 送信時のみ確認ダイアログを表示
  if (withSubmit) {
    const targetLabels = currentSelections
      .map((id) => currentProfiles[id]?.label || id)
      .join(', ');
    const confirmed = confirm(`以下の送信先に送信します:\n${targetLabels}\n\nよろしいですか？`);
    if (!confirmed) return;
  }

  sendState = SendState.SENDING;
  updateSendUI();

  try {
    const response: BroadcastSendResponse = await chrome.runtime.sendMessage({
      action: Actions.BROADCAST_SEND,
      payload: { text, targetProfileIds: currentSelections, withSubmit },
    });

    sendState = SendState.DONE;
    input.value = '';
    if (response.failure > 0) {
      const failedResults = response.results.filter((r: any) => !r.ok);
      const details = failedResults
        .map((r: any) => {
          const profile = currentProfiles[r.profileId];
          const label = profile?.label || r.profileId;
          const tab = currentTabs.find((t) => t.id === r.tabId);
          const tabInfo = tab?.title || (tab?.url ? extractDomain(tab.url) : `tab:${r.tabId}`);
          return `  ${label} (${tabInfo}): ${r.error || '不明なエラー'}`;
        })
        .join('\n');
      showStatus(
        `成功 ${response.success} / 失敗 ${response.failure}:\n${details}`,
        'error',
      );
    } else {
      const actionLabel = withSubmit ? '送信' : '反映';
      showStatus(
        `${actionLabel}完了: 成功 ${response.success}件`,
        'success',
      );
    }
  } catch (err) {
    sendState = SendState.ERROR;
    showStatus(`エラー: ${String(err)}`, 'error');
  }

  updateSendUI();

  setTimeout(() => {
    sendState = SendState.READY;
    updateSendUI();
  }, 3000);
}

// ---------------------------------------------------------------------------
// UI helpers
// ---------------------------------------------------------------------------

function showStatus(
  message: string,
  type: 'info' | 'success' | 'error',
): void {
  const statusEl = document.getElementById('status-message');
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.className = `status-${type}`;
}

function clearStatus(): void {
  const statusEl = document.getElementById('status-message');
  if (!statusEl) return;
  statusEl.textContent = '';
  statusEl.className = '';
}

function updateSendUI(): void {
  const input = document.getElementById('message-input') as HTMLInputElement;
  const reflectBtn = document.getElementById('btn-reflect') as HTMLButtonElement;
  const sendBtn = document.getElementById('btn-send') as HTMLButtonElement;

  const clearBtn = document.getElementById('btn-clear') as HTMLButtonElement;

  const isSending = sendState === SendState.SENDING;
  if (input) input.disabled = isSending || sendState === SendState.DONE || sendState === SendState.ERROR;
  if (clearBtn) clearBtn.disabled = isSending;
  if (reflectBtn) reflectBtn.disabled = isSending;
  if (sendBtn) sendBtn.disabled = isSending;

  if (sendState === SendState.SENDING) {
    showStatus('処理中...', 'info');
  } else if (sendState === SendState.READY) {
    clearStatus();
    if (input) input.disabled = false;
  }
}
