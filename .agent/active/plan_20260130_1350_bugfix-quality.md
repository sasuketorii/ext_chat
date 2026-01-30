# ExecPlan: Codex xhigh 調査指摘 全件修正

## 概要
Codex xhigh レビュー（SOW/PLAN/バグ品質の3観点）で発見された全指摘を修正する。

---

## 修正グループ（並列実行可能な3グループ）

### Group A: Coder-A — Core Bug Fixes（Critical + High + 関連Medium）
**対象ファイル:** `src/background/service-worker.ts`, `src/content/injector.ts`

#### A-1: [C-1] 同一URLパターン複数タブの送信先不整合
- **現状:** `broadcastSend()` (service-worker.ts:178) で `tabs.find()` を使い最初の1タブにのみ送信
- **修正:** URLパターンに一致する**全タブ**に送信する。`tabs.find()` → `tabs.filter()` に変更し、一致する全タブに対して `sendToTab()` を実行
- **結果型の調整:** `results` にタブごとの結果を含める。profileId + tabId の組み合わせで一意に

```typescript
// 修正イメージ
const matchingTabs = tabs.filter((t) => t.url && matchesUrl(t.url, profile.urlMatch));
if (matchingTabs.length === 0) {
  return [{ profileId, tabId: -1, ok: false, error: 'タブが見つからない' }];
}
// 各タブに送信
const tabResults = await Promise.all(matchingTabs.map(async (tab) => { ... }));
```

#### A-2: [H-1] contenteditable InputEvent + execCommand フォールバック
- **現状:** `setContentEditableValue()` (injector.ts:124) が `element.textContent = text` のみ
- **修正:** 以下のフォールバック戦略を実装:
  1. まず `document.execCommand('insertText', false, text)` を試行
  2. 失敗時は `textContent` 設定 + `InputEvent('input', { inputType: 'insertText', data: text })` を発火

```typescript
function setContentEditableValue(element: Element, text: string): void {
  // Clear existing content
  const htmlEl = element as HTMLElement;
  htmlEl.focus();

  // Select all content first
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(htmlEl);
  selection?.removeAllRanges();
  selection?.addRange(range);

  // Try execCommand first (works with most frameworks)
  const success = document.execCommand('insertText', false, text);
  if (!success) {
    // Fallback: direct textContent + InputEvent
    htmlEl.textContent = text;
    htmlEl.dispatchEvent(new InputEvent('input', {
      bubbles: true,
      cancelable: true,
      inputType: 'insertText',
      data: text,
    }));
  }
}
```

#### A-3: [M-9 関連] broadcastSend 失敗時ゼロカウント返却
- **現状:** catch で `{ total: 0, success: 0, failure: 0, results: [] }` を返す
- **修正:** `{ total: 0, success: 0, failure: 1, results: [], error: String(e) }` を返す

#### A-4: 権限外URL判定の拡張
- **現状:** `chrome://`, `chrome-extension://`, `about:` のみ
- **修正:** `edge://`, `devtools://`, `view-source:`, `chrome-untrusted://` も追加。ヘルパー関数 `isRestrictedUrl(url: string): boolean` に抽出

#### A-5: プロフィール削除後の選択状態クリーンアップ
- **現状:** `deleteProfile()` でプロファイル削除後も selections に残る
- **修正:** `deleteProfile()` 内で selections からも該当 profileId を除去

---

### Group B: Coder-B — Registration & Selector Improvements
**対象ファイル:** `src/content/registration.ts`, `src/shared/selector-generator.ts`, `src/background/service-worker.ts`

#### B-1: [M-1] fallbackSelector 生成・保存
- **現状:** `confirmInput()` (registration.ts:176) で `primarySelector` のみ保存
- **修正:** `generateSelector()` で安定属性セレクタが取れた場合、`generateCssPath()` を fallback として追加。逆に CSS path が primary の場合は fallback なし

```typescript
function confirmInput(target: Element): void {
  const selector = generateSelector(target);
  const kind = detectInputKind(target);
  const verified = verifySelector(selector);
  if (!verified) { transitionTo(RegistrationState.ERROR); return; }

  // Generate fallback (CSS path) if primary is attribute-based
  let fallbackSelector: string | undefined;
  const stableAttr = tryStableAttributeSelector(target);
  if (stableAttr) {
    const cssPath = generateCssPath(target);
    if (verifySelector(cssPath)) {
      fallbackSelector = cssPath;
    }
  }

  selectedInput = { primarySelector: selector, fallbackSelector, kind };
  ...
}
```
- **注意:** `tryStableAttributeSelector` と `generateCssPath` を registration.ts から import 可能にする（既に export 済み）

#### B-2: [M-5] セレクタ安定属性に `role` を追加
- **現状:** `tryStableAttributeSelector()` は id → data-testid → aria-label → name
- **修正:** `name` の後に `role` を追加。 `[role="..."]` のセレクタを生成

```typescript
// 5. role attribute
const role = element.getAttribute('role');
if (role) {
  const tag = element.tagName.toLowerCase();
  return `${tag}[role="${CSS.escape(role)}"]`;
}
```

#### B-3: [M-6] 非input要素の登録拒否
- **現状:** 任意の要素を入力欄として登録可能
- **修正:** `confirmInput()` で `detectInputKind(target)` が `'unknown'` を返した場合、ステータスバーに警告を表示して登録を拒否（ERROR遷移ではなく、メッセージ表示して選択やり直し）

```typescript
function confirmInput(target: Element): void {
  const kind = detectInputKind(target);
  if (kind === 'unknown') {
    updateStatusText('入力欄として使用できない要素です。input / textarea / contenteditable を選択してください');
    return; // stay in SELECTING_INPUT
  }
  // ... proceed
}
```

#### B-4: [M-4] 再登録時のプロファイル上書き
- **現状:** `handleRegistrationComplete()` (service-worker.ts:140) は常に新規 UUID で保存
- **修正:** 同じ `urlMatch.pattern` を持つ既存プロファイルがあれば、そのプロファイルを更新（profileId を維持、updatedAt のみ更新）

```typescript
async function handleRegistrationComplete(tabId, payload): Promise<void> {
  const existingProfiles = await getProfiles();
  const pattern = generateUrlPattern(payload.url);

  // 既存プロファイルを検索
  const existing = Object.values(existingProfiles).find(
    (p) => p.urlMatch.pattern === pattern
  );

  const profile: Profile = {
    profileId: existing?.profileId ?? generateUUID(),
    label: payload.label,
    urlMatch: { type: 'glob', pattern },
    input: payload.input,
    submit: payload.submit,
    createdAt: existing?.createdAt ?? Date.now(),
    updatedAt: Date.now(),
    lastKnownTabId: tabId,
  };
  await saveProfile(profile);
}
```

#### B-5: 登録モード多重起動ガード
- **現状:** registration.ts に多重起動防止なし
- **修正:** IIFE 冒頭で `window.__mtcb_registration_active` フラグをチェック

```typescript
(function registrationMode() {
  if ((window as any).__mtcb_registration_active) return;
  (window as any).__mtcb_registration_active = true;
  // ... existing code ...
  function cleanup(): void {
    (window as any).__mtcb_registration_active = false;
    // ... rest of cleanup
  }
})();
```

#### B-6: [L-5] 登録完了トースト表示
- **現状:** 登録完了後は即 cleanup（UIフィードバックなし）
- **修正:** `complete()` で cleanup の前にトースト要素を表示し、2秒後に自動削除

```typescript
function complete(): void {
  showToast('登録完了しました');
  cleanup();
}

function showToast(message: string): void {
  const toast = document.createElement('div');
  toast.id = TOAST_ID;
  toast.textContent = message;
  toast.style.cssText = 'position:fixed;top:60px;left:50%;transform:translateX(-50%);...';
  document.documentElement.appendChild(toast);
  setTimeout(() => toast.remove(), 2000);
}
```
- **CSS:** `registration.css` に `#__mtcb-toast` スタイルを追加

---

### Group C: Coder-C — Side Panel UX Improvements
**対象ファイル:** `src/sidepanel/sidepanel.ts`, `src/shared/utils.ts`, `src/shared/constants.ts`

#### C-1: [M-3] 登録完了後の自動更新
- **現状:** 登録完了後に手動更新が必要（sidepanel.ts:245 のコメント）
- **修正:** `chrome.storage.onChanged` リスナーで profiles の変更を検知し、自動で `refreshTabList()` を呼ぶ

```typescript
// init() 内に追加
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes[STORAGE_KEYS.PROFILES]) {
    refreshTabList();
  }
});
```
- **注意:** `STORAGE_KEYS` を sidepanel.ts に import

#### C-2: [M-2] 詳細結果表示（タブ/プロフィール単位）
- **現状:** 失敗理由を文字列連結で表示
- **修正:** 結果をプロフィールラベル付きでリスト表示

```typescript
if (response.failure > 0) {
  const failedResults = response.results.filter((r) => !r.ok);
  const details = failedResults.map((r) => {
    const profile = currentProfiles[r.profileId];
    const label = profile?.label || r.profileId;
    return `${label}: ${r.error || '不明なエラー'}`;
  });
  showStatus(
    `成功 ${response.success} / 失敗 ${response.failure}\n${details.join('\n')}`,
    'error',
  );
}
```

#### C-3: [M-7] refreshTabList の Promise.all エラーハンドリング
- **現状:** Promise.all の失敗がハンドルされない
- **修正:** try/catch で囲み、エラー時はステータス表示 + 空状態の描画

```typescript
async function refreshTabList(): Promise<void> {
  try {
    const [tabsRes, profilesRes, selectionsRes] = await Promise.all([...]);
    currentProfiles = profilesRes.profiles;
    currentSelections = selectionsRes.selectedProfileIds;
    renderTabList(tabsRes.tabs, currentProfiles, currentSelections);
  } catch (err) {
    console.error('refreshTabList error:', err);
    showStatus('タブ情報の取得に失敗しました', 'error');
    renderTabList([], {}, []);
  }
}
```

#### C-4: [M-8] IME 変換中の Enter 送信防止
- **現状:** `e.key === 'Enter'` のみチェック
- **修正:** `e.isComposing` チェックを追加

```typescript
messageInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) handleSend();
});
```

#### C-5: [L-2] generateLabel の重複ホスト対応
- **現状:** タイトルがあればタイトル、なければドメイン
- **修正:** タイトルが空またはドメインと同一の場合、パスの最初のセグメントを付与

```typescript
export function generateLabel(url: string, title?: string): string {
  if (title && title.trim()) {
    return title.trim().slice(0, 30);
  }
  try {
    const u = new URL(url);
    const pathSegment = u.pathname.split('/').filter(Boolean)[0];
    if (pathSegment) {
      return `${u.hostname}/${pathSegment}`.slice(0, 30);
    }
    return u.hostname;
  } catch {
    return extractDomain(url);
  }
}
```

#### C-6: ルートURL末尾 `/` マッチ問題
- **現状:** `generateUrlPattern` でルートURL（パスなし）の場合、末尾 `/` が固定
- **修正:** パスが空の場合は `origin + '/*'` を返す（サブパスも許容）

```typescript
export function generateUrlPattern(url: string): string {
  try {
    const u = new URL(url);
    const pathParts = u.pathname.split('/').filter(Boolean);
    if (pathParts.length > 0) {
      pathParts[pathParts.length - 1] = '*';
      return `${u.origin}/${pathParts.join('/')}`;
    }
    return `${u.origin}/*`;
  } catch {
    return url;
  }
}
```

---

## 対応しない項目（理由付き）

| 項目 | 理由 |
|-----|------|
| L-1: classifyError関数 | エラー分類は現状のエラーメッセージで十分。過度な抽象化を避ける |
| L-3: submitByButton シグネチャ差分 | boolean返却は拡張的改善であり、PLANからの逸脱ではなく改善 |
| L-4: ビルド構成のPLAN不一致 | 2-stage buildは技術的制約による正当な変更。PLANドキュメントの更新で対応 |
| M-9: CSS出力パス不一致 | 実動作に影響なし（HTMLが正しいパスを参照済み）。SOWドキュメントの更新で対応 |

---

## テスト方針

修正完了後:
1. 既存62テストが全パス（`npm test`）
2. 新規テスト追加:
   - `broadcastSend` の複数タブ送信テスト
   - `generateUrlPattern` ルートURL対応テスト
   - `generateLabel` パス付与テスト
   - `isRestrictedUrl` テスト
3. ビルド成功確認（`npm run build`）

---

## レビュー方針

修正完了後、Codex xhigh で以下3観点の再レビュー:
1. SOW成果物網羅性
2. PLAN準拠
3. バグ・品質

全件 LGTM を取得するまで修正サイクルを繰り返す。
