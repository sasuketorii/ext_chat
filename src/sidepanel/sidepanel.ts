import { Actions, SendState, type SendStateType } from '../shared/constants';
import type { Profile, KeyCombo } from '../types/profile';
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
let defaultKeyCombo: KeyCombo | null = null;
let capturedKeyCombo: KeyCombo | null = null;
let defaultKeyCaptureHandler: ((e: KeyboardEvent) => void) | null = null;
const tabKeyCaptureHandlers = new Map<string, (e: KeyboardEvent) => void>();

// ---------------------------------------------------------------------------
// Key capture cleanup
// ---------------------------------------------------------------------------

function cleanupAllTabKeyCaptures(): void {
  for (const [, handler] of tabKeyCaptureHandlers) {
    document.removeEventListener('keydown', handler, true);
  }
  tabKeyCaptureHandlers.clear();
}

// ---------------------------------------------------------------------------
// Key combo utilities
// ---------------------------------------------------------------------------

function formatKeyCombo(kc: KeyCombo): string {
  const parts: string[] = [];
  if (kc.ctrlKey) parts.push('Ctrl');
  if (kc.metaKey) parts.push('Cmd');
  if (kc.shiftKey) parts.push('Shift');
  if (kc.altKey) parts.push('Alt');
  parts.push(kc.key);
  return parts.join(' + ');
}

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
  const messageInput = document.getElementById('message-input') as HTMLTextAreaElement;

  const clearBtn = document.getElementById('btn-clear');

  const selectAllCheckbox = document.getElementById('select-all-checkbox') as HTMLInputElement;

  refreshBtn?.addEventListener('click', () => refreshTabList());
  clearBtn?.addEventListener('click', () => handleClear());
  selectAllCheckbox?.addEventListener('change', () => handleSelectAll(selectAllCheckbox.checked));
  reflectBtn?.addEventListener('click', () => handleBroadcast(false));
  sendBtn?.addEventListener('click', () => handleBroadcast(true));

  // Cmd+Enter (Mac) or Ctrl+Enter (Windows/Linux) で送信
  messageInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.isComposing) {
      e.preventDefault();
      handleBroadcast(true);
    }
  });

  // デフォルトキー設定UIのイベントリスナー
  const changeDefaultKeyBtn = document.getElementById('btn-change-default-key');
  const saveDefaultKeyBtn = document.getElementById('btn-save-default-key');
  const cancelDefaultKeyBtn = document.getElementById('btn-cancel-default-key');

  changeDefaultKeyBtn?.addEventListener('click', () => startDefaultKeyCapture());
  saveDefaultKeyBtn?.addEventListener('click', () => saveDefaultKey());
  cancelDefaultKeyBtn?.addEventListener('click', () => cancelDefaultKeyCapture());

  await loadDefaultKeyCombo();
  await refreshTabList();

  // 登録完了後の自動更新: profiles が変更されたら自動リフレッシュ
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && (changes[STORAGE_KEYS.PROFILES] || changes[STORAGE_KEYS.SELECTIONS])) {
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

  cleanupAllTabKeyCaptures();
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
    // 登録済みならプロファイルラベルを表示、クリックで編集可能
    if (hasProfile) {
      title.textContent = profile.label || tab.title || '(無題)';
      title.classList.add('editable');
      title.title = 'クリックして名前を変更';
      title.addEventListener('click', () => {
        startLabelEdit(title, profile.profileId, profile.label);
      });
    } else {
      title.textContent = tab.title || '(無題)';
    }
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

    // 登録済みプロファイルの削除ボタン
    if (hasProfile) {
      const delBtn = document.createElement('button');
      delBtn.className = 'btn-delete';
      delBtn.textContent = '削除';
      delBtn.addEventListener('click', async () => {
        await chrome.runtime.sendMessage({
          action: Actions.DELETE_PROFILE,
          payload: { profileId: profile.profileId },
        });
        await refreshTabList();
      });
      row.appendChild(delBtn);
    }

    // キー設定サブ行
    if (hasProfile) {
      const keyRow = document.createElement('div');
      keyRow.className = 'tab-key-row';

      // 上段: ラベル + ボタン
      const keyHeader = document.createElement('div');
      keyHeader.className = 'tab-key-header';

      const keyLabel = document.createElement('span');
      keyLabel.className = 'tab-key-label';
      keyLabel.textContent = profile.submit.keyCombo
        ? `送信キー: ${formatKeyCombo(profile.submit.keyCombo)}`
        : '送信キー: デフォルト';
      keyHeader.appendChild(keyLabel);

      if (profile.submit.keyCombo) {
        // ラベルクリックでキャプチャ開始
        keyLabel.style.cursor = 'pointer';
        keyLabel.title = 'クリックしてキーを変更';
        keyLabel.addEventListener('click', () => {
          startTabKeyCapture(profile.profileId, keyRow);
        });

        // リセットボタン（赤、丸角）
        const resetBtn = document.createElement('button');
        resetBtn.className = 'btn-key-reset';
        resetBtn.textContent = '送信キーをリセット';
        resetBtn.addEventListener('click', async () => {
          await chrome.runtime.sendMessage({
            action: Actions.RESET_PROFILE_KEY_COMBO,
            payload: { profileId: profile.profileId },
          });
          await refreshTabList();
          showStatus('送信キーをデフォルトにリセットしました', 'success');
        });
        keyHeader.appendChild(resetBtn);
      } else {
        // 変更ボタン
        const changeBtn = document.createElement('button');
        changeBtn.className = 'btn-key-change';
        changeBtn.textContent = '変更';
        changeBtn.addEventListener('click', () => {
          startTabKeyCapture(profile.profileId, keyRow);
        });
        keyHeader.appendChild(changeBtn);
      }

      keyRow.appendChild(keyHeader);
      row.appendChild(keyRow);
    }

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

  updateSelectAllCheckbox();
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
  try {
    await chrome.runtime.sendMessage({
      action: Actions.SAVE_SELECTIONS,
      payload: { selectedProfileIds: currentSelections },
    });
  } catch (err) {
    console.error('選択状態の保存に失敗:', err);
    showStatus('選択状態の保存に失敗しました', 'error');
  }

  // 同じ profileId を持つ全チェックボックスを同期
  const checkboxes = document.querySelectorAll<HTMLInputElement>(
    `.tab-checkbox[data-profile-id="${profileId}"]`
  );
  checkboxes.forEach((cb) => {
    cb.checked = checked;
  });
  updateSelectAllCheckbox();
}

// ---------------------------------------------------------------------------
// Select all
// ---------------------------------------------------------------------------

async function handleSelectAll(checked: boolean): Promise<void> {
  // タブにマッチするプロファイルのみを対象（孤立プロファイルは除外）
  const matchedIds = Object.values(currentProfiles)
    .filter((p) => currentTabs.some((t) => t.url && matchesUrl(t.url, p.urlMatch)))
    .map((p) => p.profileId);
  if (checked) {
    currentSelections = [...matchedIds];
  } else {
    currentSelections = [];
  }
  try {
    await chrome.runtime.sendMessage({
      action: Actions.SAVE_SELECTIONS,
      payload: { selectedProfileIds: currentSelections },
    });
  } catch (err) {
    console.error('選択状態の保存に失敗:', err);
    showStatus('選択状態の保存に失敗しました', 'error');
  }
  // チェックボックスを全同期
  const checkboxes = document.querySelectorAll<HTMLInputElement>('.tab-checkbox');
  checkboxes.forEach((cb) => {
    if (cb.dataset.profileId) {
      cb.checked = checked;
    }
  });
  updateSelectAllCheckbox();
}

function updateSelectAllCheckbox(): void {
  const selectAllCb = document.getElementById('select-all-checkbox') as HTMLInputElement;
  if (!selectAllCb) return;
  // タブにマッチするプロファイルのみを母数にする（handleSelectAll と整合）
  const matchedIds = Object.values(currentProfiles)
    .filter((p) => currentTabs.some((t) => t.url && matchesUrl(t.url, p.urlMatch)))
    .map((p) => p.profileId);
  if (matchedIds.length === 0) {
    selectAllCb.checked = false;
    selectAllCb.indeterminate = false;
    return;
  }
  const selectedCount = matchedIds.filter((id) => currentSelections.includes(id)).length;
  selectAllCb.checked = selectedCount === matchedIds.length;
  selectAllCb.indeterminate = selectedCount > 0 && selectedCount < matchedIds.length;
}

// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------

async function startRegistration(tabId: number): Promise<void> {
  try {
    const response = await chrome.runtime.sendMessage({
      action: Actions.START_REGISTRATION,
      payload: { tabId },
    });
    if (!response.success) {
      showStatus(`登録エラー: ${response.error}`, 'error');
    }
  } catch (err) {
    console.error('登録開始に失敗:', err);
    showStatus('登録の開始に失敗しました', 'error');
  }
}

// ---------------------------------------------------------------------------
// Send
// ---------------------------------------------------------------------------

async function handleClear(): Promise<void> {
  if (sendState !== SendState.READY) return;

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
    const input = document.getElementById('message-input') as HTMLTextAreaElement;
    if (input) input.value = '';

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
        `クリア: 成功 ${response.success} / 失敗 ${response.failure}:\n${details}`,
        'error',
      );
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
  if (sendState !== SendState.READY) return;

  const input = document.getElementById('message-input') as HTMLTextAreaElement;
  const text = input.value;
  if (!text.trim()) {
    showStatus('メッセージを入力してください', 'error');
    return;
  }

  if (currentSelections.length === 0) {
    showStatus('送信先が選択されていません', 'error');
    return;
  }

  sendState = SendState.SENDING;
  updateSendUI();

  try {
    const response: BroadcastSendResponse = await chrome.runtime.sendMessage({
      action: Actions.BROADCAST_SEND,
      payload: { text, targetProfileIds: currentSelections, withSubmit },
    });

    sendState = SendState.DONE;
    if (withSubmit) {
      input.value = ''; // 送信後はクリア
    }
    // 反映時は input.value を維持（ユーザーが確認・修正できるように）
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
      if (withSubmit) {
        showStatus(
          `成功 ${response.success} / 失敗 ${response.failure}:\n${details}\n\n送信に失敗した場合は送信ボタンを再登録してください`,
          'error',
        );
      } else {
        showStatus(
          `成功 ${response.success} / 失敗 ${response.failure}:\n${details}`,
          'error',
        );
      }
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
  const input = document.getElementById('message-input') as HTMLTextAreaElement;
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

// ---------------------------------------------------------------------------
// Label editing
// ---------------------------------------------------------------------------

function startLabelEdit(titleEl: HTMLElement, profileId: string, currentLabel: string): void {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'tab-title-input';
  input.value = currentLabel;

  const save = async () => {
    const newLabel = input.value.trim();
    if (newLabel && newLabel !== currentLabel) {
      await chrome.runtime.sendMessage({
        action: Actions.UPDATE_PROFILE_LABEL,
        payload: { profileId, label: newLabel },
      });
    }
    await refreshTabList();
  };

  input.addEventListener('blur', save);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      input.blur();
    }
    if (e.key === 'Escape') {
      input.value = currentLabel;
      input.blur();
    }
  });

  titleEl.replaceWith(input);
  input.focus();
  input.select();
}

// ---------------------------------------------------------------------------
// Default key combo management
// ---------------------------------------------------------------------------

async function loadDefaultKeyCombo(): Promise<void> {
  try {
    const response = await chrome.runtime.sendMessage({ action: Actions.GET_DEFAULT_KEY_COMBO });
    defaultKeyCombo = response.keyCombo || null;
    updateDefaultKeyDisplay();
  } catch (err) {
    console.error('loadDefaultKeyCombo error:', err);
  }
}

function updateDefaultKeyDisplay(): void {
  const label = document.getElementById('default-key-label');
  if (!label) return;
  if (defaultKeyCombo) {
    label.textContent = formatKeyCombo(defaultKeyCombo);
  } else {
    label.textContent = '未設定（autoモード）';
  }
}

function startDefaultKeyCapture(): void {
  // 既存キャプチャがあれば解除（二重リスナー防止）
  if (defaultKeyCaptureHandler) {
    document.removeEventListener('keydown', defaultKeyCaptureHandler, true);
    defaultKeyCaptureHandler = null;
  }

  // 排他制御: タブ別キーキャプチャを全て解除
  cleanupAllTabKeyCaptures();
  document.querySelectorAll('.tab-key-capture').forEach((el) => el.remove());

  capturedKeyCombo = null;
  const display = document.getElementById('default-key-capture');
  const keyDisplay = document.getElementById('default-key-display');
  const capturedDisplay = document.getElementById('default-key-captured');
  const saveBtn = document.getElementById('btn-save-default-key') as HTMLButtonElement;

  if (display) display.style.display = 'block';
  if (keyDisplay) keyDisplay.style.display = 'none';
  if (capturedDisplay) capturedDisplay.textContent = '';
  if (saveBtn) saveBtn.disabled = true;

  const handler = (e: KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Ignore modifier-only keys
    if (['Control', 'Meta', 'Shift', 'Alt'].includes(e.key)) return;

    // Escapeでキャンセル
    if (e.key === 'Escape') {
      document.removeEventListener('keydown', handler, true);
      defaultKeyCaptureHandler = null;
      cancelDefaultKeyCapture();
      return;
    }

    capturedKeyCombo = {
      key: e.key,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
    };
    if (capturedDisplay) capturedDisplay.textContent = formatKeyCombo(capturedKeyCombo);
    if (saveBtn) saveBtn.disabled = false;
    document.removeEventListener('keydown', handler, true);
    defaultKeyCaptureHandler = null;
  };
  defaultKeyCaptureHandler = handler;
  document.addEventListener('keydown', handler, true);
}

async function saveDefaultKey(): Promise<void> {
  if (!capturedKeyCombo) return;
  try {
    await chrome.runtime.sendMessage({
      action: Actions.SAVE_DEFAULT_KEY_COMBO,
      payload: { keyCombo: capturedKeyCombo },
    });
    defaultKeyCombo = capturedKeyCombo;
    capturedKeyCombo = null;
    updateDefaultKeyDisplay();
    cancelDefaultKeyCapture();
    showStatus('デフォルト送信キーを保存しました', 'success');
  } catch (err) {
    showStatus(`保存エラー: ${String(err)}`, 'error');
  }
}

function cancelDefaultKeyCapture(): void {
  if (defaultKeyCaptureHandler) {
    document.removeEventListener('keydown', defaultKeyCaptureHandler, true);
    defaultKeyCaptureHandler = null;
  }
  capturedKeyCombo = null;
  const display = document.getElementById('default-key-capture');
  const keyDisplay = document.getElementById('default-key-display');
  if (display) display.style.display = 'none';
  if (keyDisplay) keyDisplay.style.display = 'flex';
}

// ---------------------------------------------------------------------------
// Per-tab key combo capture
// ---------------------------------------------------------------------------

function startTabKeyCapture(profileId: string, keyRow: HTMLElement): void {
  // トグル動作: 同じプロファイルで既にキャプチャUIがあれば閉じる
  const existingCapture = keyRow.querySelector('.tab-key-capture');
  if (existingCapture) {
    const existingHandler = tabKeyCaptureHandlers.get(profileId);
    if (existingHandler) {
      document.removeEventListener('keydown', existingHandler, true);
      tabKeyCaptureHandlers.delete(profileId);
    }
    existingCapture.remove();
    return;
  }

  // 排他制御: デフォルトキーキャプチャを解除
  cancelDefaultKeyCapture();

  // 他のプロファイルのキャプチャを全て閉じる（排他制御）
  cleanupAllTabKeyCaptures();
  // UIも全削除
  document.querySelectorAll('.tab-key-capture').forEach((el) => el.remove());

  const captureDiv = document.createElement('div');
  captureDiv.className = 'tab-key-capture';

  // 左: キー表示/プロンプトエリア
  const capturePrompt = document.createElement('div');
  capturePrompt.className = 'tab-key-capture-prompt';
  capturePrompt.textContent = 'キーを押してください';
  captureDiv.appendChild(capturePrompt);

  // 右: 確定ボタン（初期は無効）
  const confirmBtn = document.createElement('button');
  confirmBtn.className = 'tab-key-capture-confirm';
  confirmBtn.textContent = '変更を確定';
  confirmBtn.disabled = true;
  captureDiv.appendChild(confirmBtn);

  let capturedCombo: KeyCombo | null = null;

  const handler = (e: KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // 修飾キー単体は無視
    if (['Control', 'Meta', 'Shift', 'Alt'].includes(e.key)) return;

    // Escでキャンセル
    if (e.key === 'Escape') {
      document.removeEventListener('keydown', handler, true);
      tabKeyCaptureHandlers.delete(profileId);
      captureDiv.remove();
      return;
    }

    capturedCombo = {
      key: e.key,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
    };

    capturePrompt.textContent = formatKeyCombo(capturedCombo);
    confirmBtn.disabled = false;
    document.removeEventListener('keydown', handler, true);
    tabKeyCaptureHandlers.delete(profileId);
  };

  confirmBtn.addEventListener('click', () => {
    if (!capturedCombo) return;
    chrome.runtime.sendMessage({
      action: Actions.UPDATE_PROFILE_KEY_COMBO,
      payload: { profileId, keyCombo: capturedCombo },
    }).then(() => {
      captureDiv.remove();
      refreshTabList();
      showStatus(`送信キーを更新しました: ${formatKeyCombo(capturedCombo!)}`, 'success');
    }).catch((err) => {
      captureDiv.remove();
      showStatus(`キー更新エラー: ${String(err)}`, 'error');
    });
  });

  tabKeyCaptureHandlers.set(profileId, handler);
  document.addEventListener('keydown', handler, true);
  keyRow.appendChild(captureDiv);
}
