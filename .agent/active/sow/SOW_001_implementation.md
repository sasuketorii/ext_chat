# SOW-001: Multi-Tab Chat Broadcaster 実装

## 1. 概要

Chrome拡張「Multi-Tab Chat Broadcaster」のMVP実装を行う。
Side Panelから1回の入力で、複数タブのチャット入力欄に同一テキストを反映・送信する拡張機能。

---

## 2. 前提条件

### 2.1 完了済み成果物
- **要件定義**: `/Users/sasuketorii/dev/ext_ chat/idea.md`
- **開発プラン（レビュー済・LGTM取得済）**: `/Users/sasuketorii/dev/ext_ chat/PLAN.md`

### 2.2 プロジェクトの現在状態
- `src/` ディレクトリは空（`.gitkeep` のみ）
- ビルド設定、依存パッケージ、ソースコードは一切未作成
- `package.json`, `tsconfig.json`, `vite.config.ts` いずれも未作成

### 2.3 技術スタック
- Chrome拡張 Manifest V3
- TypeScript
- Vite（マルチエントリビルド、HTML + JS ハイブリッド）
- `vite-plugin-static-copy`（manifest.json, assets コピー用）
- フレームワーク不使用（Vanilla TS）
- テスト: Vitest

---

## 3. スコープ（実装対象）

### 3.1 MVP必須（本SOWの対象）

| # | 機能 | PLAN.mdフェーズ |
|---|------|----------------|
| 1 | プロジェクト基盤（ビルド設定、型定義、定数） | Phase 1 |
| 2 | Background Service Worker（メッセージルーティング、ストレージ永続化） | Phase 2 |
| 3 | Side Panel UI（タブ一覧、チェック管理、入力欄、結果表示） | Phase 3 |
| 4 | 登録モード Content Script（オーバーレイ、ハイライト、セレクタ生成） | Phase 4 |
| 5 | 反映/送信 Content Script（値注入、Enter/ボタン送信）+ エラーハンドリング | Phase 5 |
| 6 | 品質改善・堅牢化（失敗分類、タブ動的解決、UIポリッシュ） | Phase 6 |

### 3.2 スコープ外
- Phase 7（SPA遅延対応、エクスポート/インポート等）
- Chrome Web Store 公開準備
- CI/CD 構築

---

## 4. 成果物一覧

### 4.1 ソースコード

```
src/
├── manifest.json
├── types/
│   ├── index.ts
│   ├── profile.ts
│   ├── message.ts
│   └── storage.ts
├── shared/
│   ├── constants.ts
│   ├── selector-generator.ts
│   └── utils.ts
├── background/
│   └── service-worker.ts
├── sidepanel/
│   ├── sidepanel.html
│   ├── sidepanel.ts
│   └── sidepanel.css
├── content/
│   ├── registration.ts
│   ├── registration.css
│   └── injector.ts
└── assets/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

### 4.2 ビルド設定

```
（プロジェクトルート）
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### 4.3 テスト

```
test/
├── shared/
│   ├── selector-generator.test.ts
│   └── utils.test.ts
└── background/
    └── service-worker.test.ts
```

### 4.4 ビルド出力

```
dist/
├── manifest.json
├── background/service-worker.js
├── sidepanel/sidepanel.html
├── sidepanel/sidepanel.js
├── sidepanel/sidepanel.css
├── content/registration.js
├── content/injector.js
└── assets/icon*.png
```

---

## 5. 受け入れ基準（Acceptance Criteria）

idea.md セクション11 の AC-1 〜 AC-6 を満たすこと:

| AC | 基準 | 検証方法 |
|----|------|----------|
| AC-1 | Side Panelを開くと現在ウィンドウのタブが一覧表示される | 手動テスト |
| AC-2 | タブ/プロファイルを複数選択でき、選択状態が保存される | 手動テスト + ブラウザ再起動確認 |
| AC-3 | 任意タブで登録モードを起動し、入力欄（＋送信ボタン）を登録できる | 手動テスト |
| AC-4 | テキスト入力→Enterで選択対象すべてに反映・送信が実行される | 手動テスト（複数タブ） |
| AC-5 | 送信後、成功/失敗が集計表示される | 手動テスト |
| AC-6 | タブ閉鎖/要素不明等で部分成功が許容される | 手動テスト（タブ閉鎖後送信） |

追加基準:
| 追加 | 基準 | 検証方法 |
|------|------|----------|
| AC-7 | 送信中の二重送信が防止される | 手動テスト |
| AC-8 | 空テキスト/0件選択で送信されない | 手動テスト |
| AC-9 | `npm run build` が成功し、dist/ がChromeに読み込める | ビルド実行 |
| AC-10 | ユニットテストが全てパスする | `npm test` |

---

## 6. 実装フェーズと詳細タスク

### Phase 1: プロジェクト基盤 + 型定義

**ゴール**: ビルドが通り、空のChrome拡張として読み込める

| ステップ | タスク | 成果物 |
|---------|--------|--------|
| 1-1 | `package.json` 作成 + `npm install` | package.json, node_modules |
| 1-2 | `tsconfig.json` 作成 | tsconfig.json |
| 1-3 | `vite.config.ts` 作成（HTMLエントリ + JSエントリ + static copy + format: iife） | vite.config.ts |
| 1-4 | `src/manifest.json` 作成（permissions, side_panel, background, icons） | manifest.json |
| 1-5 | `src/types/` 全ファイル作成（profile.ts, message.ts, storage.ts, index.ts） | types/*.ts |
| 1-6 | `src/shared/constants.ts` 作成（Actions, RegistrationState, SendState, CSS定数） | constants.ts |
| 1-7 | `src/shared/utils.ts` 作成（generateUUID, extractDomain, generateUrlPattern, generateLabel, matchesUrl） | utils.ts |
| 1-8 | `src/background/service-worker.ts` 空テンプレート（setPanelBehavior のみ） | service-worker.ts |
| 1-9 | `src/sidepanel/` 3ファイル作成（HTML + 空TS + 基本CSS） | sidepanel.html, .ts, .css |
| 1-10 | `src/assets/` にアイコン配置（仮アイコンでも可） | icon*.png |
| 1-11 | ビルド + Chrome読み込みテスト | dist/ |

**検証**: `npm run build` 成功、Chrome に dist/ を読み込み、アイコンクリックで Side Panel が開く

---

### Phase 2: Background Service Worker + ストレージ層

**ゴール**: ストレージ読み書き、タブ一覧取得が動作

| ステップ | タスク | 成果物 |
|---------|--------|--------|
| 2-1 | ストレージ操作関数実装（getProfiles, saveProfile, deleteProfile, getSelections, saveSelections） | service-worker.ts |
| 2-2 | タブ一覧取得実装（getCurrentWindowTabs） | service-worker.ts |
| 2-3 | メッセージハンドラ実装（GET_TABS, GET_PROFILES, GET_SELECTIONS, SAVE_SELECTIONS, DELETE_PROFILE） | service-worker.ts |

**検証**: DevTools コンソールから `chrome.runtime.sendMessage` でストレージ操作・タブ取得が動作

---

### Phase 3: Side Panel UI（タブ一覧 + 選択）

**ゴール**: Side Panel でタブ一覧が表示され、チェック状態が保存される

| ステップ | タスク | 成果物 |
|---------|--------|--------|
| 3-1 | `init()` + `refreshTabList()` 実装 | sidepanel.ts |
| 3-2 | `renderTabList()` 実装（タブタイトル、ドメイン、登録状態） | sidepanel.ts |
| 3-3 | チェックボックス変更 → SAVE_SELECTIONS 連携 | sidepanel.ts |
| 3-4 | URL マッチングで登録状態判定 | sidepanel.ts |
| 3-5 | 「更新」ボタン → refreshTabList() | sidepanel.ts |
| 3-6 | CSSレイアウト整備 | sidepanel.css |

**検証**: Side Panel 開く → タブ一覧表示 → チェック保存 → 閉じて再開で復元

---

### Phase 4: 登録モード Content Script

**ゴール**: タブ上で入力欄と送信ボタンを選択して登録できる

| ステップ | タスク | 成果物 |
|---------|--------|--------|
| 4-1 | `selector-generator.ts` 実装（generateSelector, tryStableAttributeSelector, generateCssPath, detectInputKind, verifySelector） | selector-generator.ts |
| 4-2 | `registration.css` 作成（オーバーレイ、ハイライト、ステータスバー） | registration.css |
| 4-3 | `registration.ts` IIFE 実装: 6状態の状態遷移（Idle→SelectingInput→SelectingSubmit→Confirmed/Cancelled/Error） | registration.ts |
| 4-4 | オーバーレイUI表示 + ステップ表示 + キャンセルボタン | registration.ts |
| 4-5 | mousemove ハイライト + click 確定 | registration.ts |
| 4-6 | セレクタ生成 → REGISTRATION_COMPLETE メッセージ送信 | registration.ts |
| 4-7 | Background: START_REGISTRATION ハンドラ（executeScript で注入） | service-worker.ts |
| 4-8 | Background: REGISTRATION_COMPLETE ハンドラ（Profile生成・保存） | service-worker.ts |
| 4-9 | Side Panel: 「登録」ボタン + startRegistration() | sidepanel.ts |

**検証**: 登録ボタン → オーバーレイ → 入力欄選択 → 送信ボタン選択/スキップ → 登録完了 → タブ一覧に反映

---

### Phase 5: 反映/送信 Content Script + エラーハンドリング

**ゴール**: 一括送信が動作し、基本エラーハンドリングが機能する

| ステップ | タスク | 成果物 |
|---------|--------|--------|
| 5-1 | `injector.ts` 実装: メッセージリスナー（INJECT_AND_SEND） | injector.ts |
| 5-2 | `injectText()` + `setNativeValue()` + `setContentEditableValue()` + `dispatchInputEvents()` | injector.ts |
| 5-3 | `submitByEnter()` + `submitByButton()` | injector.ts |
| 5-4 | 重複注入対策（__mtcb_injector_loaded フラグ） | injector.ts |
| 5-5 | Background: BROADCAST_SEND ハンドラ（sendToTab 並列実行 + Promise.all 集計） | service-worker.ts |
| 5-6 | Side Panel: handleSend() 実装（SendState状態管理 + 二重送信防止） | sidepanel.ts |
| 5-7 | Side Panel: 送信対象0件警告 + 空テキスト防止 | sidepanel.ts |
| 5-8 | Side Panel: 結果表示（成功/失敗件数） | sidepanel.ts |

**検証**: 複数タブにチェック → テキスト入力 → Enter → 各タブに反映・送信 → 結果表示

---

### Phase 6: 品質改善・堅牢化

**ゴール**: エッジケースへの対応とUX改善

| ステップ | タスク | 成果物 |
|---------|--------|--------|
| 6-1 | 閉じたタブへの送信 → 失敗ハンドリング | service-worker.ts, injector.ts |
| 6-2 | 権限外URL → 失敗ハンドリング | service-worker.ts |
| 6-3 | fallbackSelector の実装 | injector.ts |
| 6-4 | 送信結果の詳細表示（各タブの成功/失敗理由） | sidepanel.ts |
| 6-5 | tabId 動的解決（urlMatch ベース） | service-worker.ts |
| 6-6 | マッチなしプロファイルのグレーアウト表示 | sidepanel.ts, sidepanel.css |
| 6-7 | UIポリッシュ（ローディング、トランジション） | sidepanel.css |

---

### テスト実装（Phase 5 完了後に並行可）

| ステップ | タスク | 成果物 |
|---------|--------|--------|
| T-1 | `test/shared/selector-generator.test.ts` | テストファイル |
| T-2 | `test/shared/utils.test.ts` | テストファイル |
| T-3 | `test/background/service-worker.test.ts` | テストファイル |

---

## 7. 技術的な注意事項

PLAN.md セクション7 に詳細記載あり。特に重要な点:

1. **React/SPA対応**: `Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set` 経由でネイティブ setter を使用すること。`element.value = text` だけでは React の state が更新されない。
2. **Content Script world**: `ISOLATED` を使用。`MAIN` world では `chrome.runtime.sendMessage` が使えない。
3. **Rollup output format**: `iife` を使用。ES module は Content Script 注入時に制約がある。
4. **manifest.json に `"type": "module"` を指定しない**。IIFE 出力と矛盾するため。
5. **CSS はTypeScript import経由でインライン化**。`chrome.scripting.insertCSS` は使わない。
6. **injector.ts の重複注入対策**: `window.__mtcb_injector_loaded` グローバルフラグで防止。

---

## 8. 参照ドキュメント

| ドキュメント | パス | 用途 |
|-------------|------|------|
| 要件定義 | `/Users/sasuketorii/dev/ext_ chat/idea.md` | 全機能要件、受け入れ基準 |
| 開発プラン | `/Users/sasuketorii/dev/ext_ chat/PLAN.md` | 型定義、関数シグネチャ、メッセージング仕様、データフロー、コード例 |
| プロジェクトルール | `/Users/sasuketorii/dev/ext_ chat/CLAUDE.md` | オーケストレーターのルール |
