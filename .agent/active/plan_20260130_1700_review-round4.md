# ExecPlan: Codex xhigh レビュー Round 4 全件修正

## 概要
Codex xhigh 3観点レビュー + Enter送信最適解調査の結果を修正する。

---

## 修正グループ（2グループ並列）

### Group A: Coder-A — 送信ロジック改善 (案E: 適応型Auto)
**対象ファイル:** `src/types/profile.ts`, `src/content/registration.ts`, `src/content/injector.ts`, `src/background/service-worker.ts`, `src/types/message.ts`

#### A-1: SubmitMode 拡張
- **現状:** `SubmitMode = 'enter' | 'button'`
- **修正:** `SubmitMode = 'enter' | 'button' | 'auto'` に拡張
- **ファイル:** `src/types/profile.ts:2`

#### A-2: 登録時 Enter スキップで `mode: 'auto'` を保存
- **現状:** `registration.ts:160` で `{ mode: 'enter' }` を保存
- **修正:** `{ mode: 'auto' }` に変更
- **ファイル:** `src/content/registration.ts:160`

#### A-3: 適応型Auto送信ロジック（injector.ts コア変更）
- **現状:** `submitOnly()` は `mode === 'enter'` で Enter キーのみ試行
- **修正:** `mode === 'auto'` 分岐を追加し、以下の順序でフォールバック:
  1. `form.requestSubmit()`
  2. 送信ボタン自動検出 `findSendButtonCandidate()` → click
  3. Enter キーシミュレーション
  - 各ステップ後に入力クリア検知で成功判定（50ms待機後にテキスト残存チェック）

```typescript
// 送信ボタン自動検出ヘルパー
function findSendButtonCandidate(root: Element): HTMLElement | null {
  // 優先度順に検索
  const selectors = [
    'button[type="submit"]',
    'button[data-testid*="send"]',
    'button[aria-label*="送信"]',
    'button[aria-label*="Send"]',
    'button[aria-label*="send"]',
  ];
  for (const sel of selectors) {
    const el = root.querySelector(sel) as HTMLElement | null;
    if (el && !el.hidden && el.offsetParent !== null) return el;
  }
  return null;
}

// mode === 'auto' の送信フォールバック
async function submitAuto(targetElement: Element): Promise<void> {
  // 1. form.requestSubmit()
  const form = targetElement.closest('form');
  if (form) {
    try { form.requestSubmit(); return; } catch { /* next */ }
  }

  // 2. 送信ボタン自動検出
  const root = targetElement.closest('form') || document.body;
  const btn = findSendButtonCandidate(root);
  if (btn) {
    btn.click();
    return;
  }

  // 3. Enter fallback
  submitByEnter(targetElement);
}
```

- **ファイル:** `src/content/injector.ts`

#### A-4: submitOnly / injectAndSend に auto 対応を追加
- **修正:** 両関数の `if (payload.submit.mode === 'enter')` ブロックに `'auto'` 分岐を追加
- **ファイル:** `src/content/injector.ts`

#### A-5: contenteditable フォールバック挿入検知
- **現状:** `tryPasteInsert()` は `dispatchEvent` の成功だけで `true` 返却
- **修正:** paste dispatch 後に `element.textContent` の変化を確認。変化なければ `false` を返す

```typescript
function tryPasteInsert(element: HTMLElement, text: string): boolean {
  try {
    const before = element.textContent || '';
    const dt = new DataTransfer();
    dt.setData('text/plain', text);
    const pasteEvent = new ClipboardEvent('paste', {
      bubbles: true, cancelable: true, clipboardData: dt,
    });
    element.dispatchEvent(pasteEvent);
    // 挿入成功の検証: textContent が変化したか
    return element.textContent !== before;
  } catch { return false; }
}
```

- **ファイル:** `src/content/injector.ts:288`

#### A-6: InjectAndSendResponse に usedSubmitMethod を追加（学習用）
- **修正:** レスポンス型に `usedSubmitMethod?: string` を追加。auto 成功時に使用した方法を返す
- **ファイル:** `src/types/message.ts:51`

---

### Group B: Coder-B — UI・品質改善 6件
**対象ファイル:** `src/content/registration.ts`, `src/shared/selector-generator.ts`, `src/sidepanel/sidepanel.ts`

#### B-1: [High] セレクタ検証の要素一致確認
- **現状:** `verifySelector()` は `querySelector` で要素が見つかるかだけ確認
- **修正:** `verifySelector` に第2引数 `expectedElement` を追加。見つかった要素が期待要素と一致するか、かつ `querySelectorAll` で1件のみかを確認
- **registration.ts 側:** `confirmInput()` と `confirmSubmitButton()` で `verifySelector(selector, target)` に変更

```typescript
// selector-generator.ts
export function verifySelector(selector: string, expectedElement?: Element): Element | null {
  try {
    const found = document.querySelector(selector);
    if (!found) return null;
    // 要素一致チェック
    if (expectedElement && found !== expectedElement) return null;
    return found;
  } catch { return null; }
}
```

- **ファイル:** `src/shared/selector-generator.ts:122`, `src/content/registration.ts:193,226`

#### B-2: [Medium] storage.onChanged で selections も監視
- **現状:** `STORAGE_KEYS.PROFILES` のみ監視
- **修正:** `STORAGE_KEYS.SELECTIONS` も監視対象に追加

```typescript
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && (changes[STORAGE_KEYS.PROFILES] || changes[STORAGE_KEYS.SELECTIONS])) {
    refreshTabList();
  }
});
```

- **ファイル:** `src/sidepanel/sidepanel.ts:48-52`

#### B-3: [Medium] クリア失敗時の詳細表示
- **現状:** `handleClear()` で失敗時に件数のみ表示
- **修正:** `handleBroadcast()` と同様にプロファイルラベル+タブ情報付きの詳細表示

```typescript
if (response.failure > 0) {
  const failedResults = response.results.filter((r: any) => !r.ok);
  const details = failedResults.map((r: any) => {
    const profile = currentProfiles[r.profileId];
    const label = profile?.label || r.profileId;
    const tab = currentTabs.find((t) => t.id === r.tabId);
    const tabInfo = tab?.title || (tab?.url ? extractDomain(tab.url) : `tab:${r.tabId}`);
    return `  ${label} (${tabInfo}): ${r.error || '不明なエラー'}`;
  }).join('\n');
  showStatus(`クリア: 成功 ${response.success} / 失敗 ${response.failure}:\n${details}`, 'error');
}
```

- **ファイル:** `src/sidepanel/sidepanel.ts:312`

#### B-4: [Medium] 登録済みプロファイルにも削除ボタン追加
- **現状:** 孤立プロファイル（タブなし）のみ削除ボタンあり
- **修正:** 登録済みタブ行にも削除ボタンを追加。ただし登録ボタンと並列表示

```typescript
// 登録済み行に削除ボタンを追加（登録ボタンの後に配置）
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
```

- **ファイル:** `src/sidepanel/sidepanel.ts:174-186`, `src/sidepanel/sidepanel.css`（btn-delete スタイル追加）

#### B-5: [Low] 空文字送信時のフィードバック
- **現状:** `handleBroadcast()` で `text` が空の場合、黙って `return`
- **修正:** ステータスメッセージを表示

```typescript
if (!text) {
  showStatus('メッセージを入力してください', 'error');
  return;
}
```

- **ファイル:** `src/sidepanel/sidepanel.ts:335`

#### B-6: 送信失敗時の再登録ガイド
- **修正:** 送信失敗時のエラーメッセージに「送信ボタンを再登録してください」の案内を追加

```typescript
// handleBroadcast の失敗表示末尾に追加
if (withSubmit && response.failure > 0) {
  details += '\n送信に失敗した場合は送信ボタンを再登録してください';
}
```

- **ファイル:** `src/sidepanel/sidepanel.ts:356-370`

---

## 対応しない項目（理由付き）

| 項目 | 理由 |
|-----|------|
| Critical: 送信がテキスト注入しない | ユーザー要望「反映と送信は別」に基づく正当な設計。3レビュアー共通指摘だが対応不要 |
| 学習（成功方法の自動保存） | 案Eの学習機能は複雑度が高く、初回は auto フォールバックのみで十分。将来拡張 |

---

## テスト方針

修正完了後:
1. 既存63テストが全パス（`npm test`）
2. 新規テスト追加:
   - `findSendButtonCandidate` のDOM検索テスト
   - `verifySelector` の要素一致チェックテスト
   - `tryPasteInsert` の挿入検知テスト
3. ビルド成功確認（`npm run build`）

---

## レビュー方針

修正完了後、Codex xhigh で3観点の再レビュー。全件 LGTM を取得するまで修正サイクルを繰り返す。
