# PLAN.md - Multi-Tab Chat Broadcaster 超詳細開発プラン

## 1. プロジェクト構成

### 1.1 ディレクトリ構成

```
src/
├── manifest.json                          # Manifest V3 設定
├── tsconfig.json                          # TypeScript 設定
├── vite.config.sidepanel.ts                # Side Panel 用 Vite ビルド設定（ES モジュール）
├── build-scripts.ts                       # Content Script / Service Worker 用ビルド（IIFE）
├── package.json                           # 依存パッケージ
│
├── types/
│   ├── index.ts                           # 全型定義の re-export
│   ├── profile.ts                         # Profile / InputConfig / SubmitConfig 型
│   ├── message.ts                         # メッセージング型（Action, Payload, Response）
│   └── storage.ts                         # Storage スキーマ型
│
├── shared/
│   ├── constants.ts                       # 定数（アクション名、ストレージキー、CSS クラス名等）
│   ├── selector-generator.ts              # セレクタ生成ロジック
│   └── utils.ts                           # 共通ユーティリティ
│
├── background/
│   └── service-worker.ts                  # Background Service Worker
│
├── sidepanel/
│   ├── sidepanel.html                     # Side Panel HTML（Vite エントリポイント）
│   ├── sidepanel.ts                       # Side Panel メインロジック
│   └── sidepanel.css                      # Side Panel スタイル
│
├── content/
│   ├── registration.ts                    # 登録モード Content Script（Task B）
│   ├── registration.css                   # 登録モード用スタイル（TypeScript から import）
│   └── injector.ts                        # 反映/送信 Content Script（Task D）
│
└── assets/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

ビルド後の出力:

```
dist/
├── manifest.json                          # vite-plugin-static-copy でコピー
├── background/service-worker.js
├── sidepanel/sidepanel.html               # Vite HTML エントリポイントから生成
├── sidepanel/sidepanel.js                 # sidepanel.html が参照する JS
├── sidepanel/sidepanel.css                # sidepanel.html が参照する CSS
├── content/registration.js                # CSS は JS に埋め込み済み
├── content/injector.js
└── assets/icon*.png                       # vite-plugin-static-copy でコピー
```

### 1.2 ビルドツール選定

**2段ビルド構成**を採用する。Side Panel は `vite.config.sidepanel.ts` で ES モジュール形式としてビルドし、Content Script / Service Worker は `build-scripts.ts` で IIFE 形式としてビルドする。

理由:
- Side Panel は HTML エントリポイント方式で、`<script>` / `<link>` パスを Vite が自動解決する
- Content Script / Service Worker は IIFE 形式が必要（ES module の制約回避）
- 単一の `vite.config.ts` で ES モジュールと IIFE を混在させると Rollup の `output.format` が競合するため、ビルドを分離する
- HMR は Chrome 拡張では不要だが、開発時の watch rebuild が高速
- esbuild よりも設定の柔軟性が高い（CSS の分離、HTML テンプレートなど）

`@crxjs/vite-plugin` は Manifest V3 + Side Panel 対応が不安定な場合があるため、manifest.json は手動管理する方針とする。

**ビルドコマンド:**
```bash
vite build --config vite.config.sidepanel.ts && node build-scripts.ts
```

**`vite.config.sidepanel.ts`（Side Panel 用 ES モジュールビルド）:**
Side Panel の HTML エントリポイントをビルドする。`sidepanel.html` 内の `<script>` / `<link>` パスが Vite によって自動解決される。

**`build-scripts.ts`（Content Script / Service Worker 用 IIFE ビルド）:**
Background Service Worker と Content Script（registration.ts, injector.ts）を IIFE 形式でバンドルする。`chrome.scripting.executeScript` での注入に対応するため、全ての `import` をビルド時に解決し、単一の自己完結した JS ファイルとして出力する。

**ビルド構成の設計判断:**

- `sidepanel.html` は Vite の HTML エントリポイントとして扱う。これにより `<script src="./sidepanel.ts">` や `<link href="./sidepanel.css">` のパスが Vite によってビルド後のパスに自動変換される。手動で `.js` パスを書く必要がなくなる。
- `manifest.json` と `assets/` は静的コピーでビルド出力に含める。manifest.json は Vite のビルドパイプラインの対象外のため、静的コピーが最も単純で確実。
- Content Script の CSS（`registration.css`）は TypeScript から `import './registration.css'` で読み込み、ビルド時に JS バンドルにインライン化する。`chrome.scripting.insertCSS` は使わない。理由: 単一ファイル注入で完結でき、Background 側の注入ロジックが簡素化されるため。
- **Content Script / Service Worker の出力形式は `iife`（即時実行関数）を明示的に指定する。** 理由: Content Script は `chrome.scripting.executeScript` で注入されるが、ES module 形式にはトップレベル `import` が実行時に解決不能になる等の制約がある。IIFE 形式ならばビルド時に全ての `import` を解決・バンドルし、単一の自己完結した JS ファイルとして出力される。`registration.ts` の IIFE パターンとも整合する。
- `sidepanel.html` の出力パスは Vite がソースファイルの `src/` からの相対パスを維持するため、`dist/sidepanel/sidepanel.html` に出力される。`manifest.json` の `"default_path": "sidepanel/sidepanel.html"` と整合する。Phase 1 の確認ポイントで実ビルドによる検証を行う。

### 1.3 依存パッケージ一覧

```json
{
  "devDependencies": {
    "typescript": "^5.4.0",
    "vite": "^5.4.0",
    "vite-plugin-static-copy": "^1.0.0",
    "@types/chrome": "^0.0.280",
    "vitest": "^2.0.0"
  }
}
```

最小構成を徹底する。React やフレームワークは使用しない（Side Panel は素の HTML + TypeScript で十分）。

---

## 2. Manifest V3 設定

```json
{
  "manifest_version": 3,
  "name": "Multi-Tab Chat Broadcaster",
  "version": "1.0.0",
  "description": "Side Panelから1回の入力で、複数タブのチャット入力欄に同一テキストを反映・送信",

  "permissions": [
    "sidePanel",
    "tabs",
    "storage",
    "scripting"
  ],

  "host_permissions": [
    "<all_urls>"
  ],

  "background": {
    "service_worker": "background/service-worker.js"
  },

  "side_panel": {
    "default_path": "sidepanel/sidepanel.html"
  },

  "content_scripts": [],

  "action": {
    "default_title": "Multi-Tab Chat Broadcaster"
  },

  "icons": {
    "16": "assets/icon16.png",
    "48": "assets/icon48.png",
    "128": "assets/icon128.png"
  }
}
```

**設計判断:**

- `content_scripts` は manifest に静的登録しない。`chrome.scripting.executeScript` で動的に注入する方式を採用する。理由: 登録モード（registration.ts）は特定タブにのみ注入すればよく、全ページに常駐させる必要がない。injector.ts も送信時のみ注入する。
- `host_permissions: ["<all_urls>"]` はあらゆるサイトのチャット入力欄を操作するために必要。`chrome.scripting.executeScript` および `chrome.tabs.sendMessage` が任意の URL のタブに対して動作する前提条件である。
- **`activeTab` は permissions に含めない。** 判断根拠: `host_permissions: ["<all_urls>"]` が既にすべてのタブへの操作権限を付与しており、`activeTab` の提供する権限は `<all_urls>` の厳密な部分集合である。両方を指定すると冗長であり、`activeTab` はユーザーアクション起点でのみ一時権限を付与する仕組みのため、Background から任意タイミングでスクリプトを注入する本拡張のユースケースには `host_permissions` のみが適切。
- `scripting` 権限は `chrome.scripting.executeScript` に必要。
- **Background Service Worker に `"type": "module"` は指定しない。** 判断根拠: Rollup の出力形式を `iife` に統一しているため、出力される `service-worker.js` は ES module 構文（`import`/`export`）を含まない自己完結ファイルとなる。`"type": "module"` を指定する技術的理由がなく、設計意図（IIFE 統一）との一貫性を保つために省略する。

---

## 3. 各モジュールの詳細設計

### 3.1 型定義 (`src/types/`)

#### `src/types/profile.ts`

```typescript
/** 入力欄の種別 */
export type InputKind = 'textarea' | 'input_text' | 'contenteditable' | 'unknown';

/** 送信方式 */
export type SubmitMode = 'enter' | 'button' | 'auto';

/** 入力欄の特定情報 */
export interface InputConfig {
  primarySelector: string;
  fallbackSelector?: string;
  kind: InputKind;
}

/** 送信の特定情報 */
export interface SubmitConfig {
  mode: SubmitMode;
  buttonSelector?: string;
}

/**
 * URL マッチ設定
 *
 * 設計判断: `regex` タイプは意図的に除外する。
 * - idea.md では `'prefix' | 'glob' | 'regex'` が定義されているが、
 *   MVP では `prefix` と `glob` で実用上十分な URL パターンをカバーできる。
 * - `regex` はユーザーが手動入力する場面でエラーを起こしやすく、
 *   バリデーションとエスケープ処理の実装コストが高い。
 * - 将来必要になった場合に `UrlMatchType` に `'regex'` を追加するだけで
 *   後方互換を保ったまま拡張可能。
 */
export type UrlMatchType = 'prefix' | 'glob';

export interface UrlMatch {
  type: UrlMatchType;
  pattern: string;
}

/** プロファイル（登録情報の単位） */
export interface Profile {
  profileId: string;
  label: string;
  urlMatch: UrlMatch;
  input: InputConfig;
  submit: SubmitConfig;
  createdAt: number;
  updatedAt: number;
  lastKnownTabId?: number;
}
```

**`Profile.label` の自動生成ルール:**

登録完了時に Content Script 側で `label` を自動生成し、Background に送信する。ユーザーが手動入力する UI は MVP では提供しない。

自動生成の優先順位:
1. `document.title` が空でなければ、先頭 30 文字を使用（例: `"ChatGPT - チャット"`）
2. `document.title` が空の場合、URL のホスト名を使用（例: `"chat.openai.com"`）
3. 同一ホストで複数プロファイルが存在する場合、URL のパス名を末尾に付与（例: `"chat.openai.com/c/abc123"`）

#### `src/types/message.ts`

```typescript
import type { Profile, InputConfig, SubmitConfig } from './profile';

// --- メッセージ型定義 ---

// --- Side Panel -> Background メッセージ ---
export interface GetTabsMessage {
  action: 'GET_TABS';
}

export interface GetTabsResponse {
  tabs: chrome.tabs.Tab[];
}

export interface GetProfilesMessage {
  action: 'GET_PROFILES';
}

export interface GetProfilesResponse {
  profiles: Record<string, Profile>;
}

export interface GetSelectionsMessage {
  action: 'GET_SELECTIONS';
}

export interface GetSelectionsResponse {
  selectedProfileIds: string[];
}

export interface SaveSelectionsMessage {
  action: 'SAVE_SELECTIONS';
  payload: { selectedProfileIds: string[] };
}

export interface SaveSelectionsResponse {
  success: boolean;
}

export interface StartRegistrationMessage {
  action: 'START_REGISTRATION';
  payload: { tabId: number };
}

export interface StartRegistrationResponse {
  success: boolean;
  error?: string;
}

export interface BroadcastSendMessage {
  action: 'BROADCAST_SEND';
  payload: {
    text: string;
    targetProfileIds: string[];
  };
}

export interface BroadcastSendResponse {
  total: number;
  success: number;
  failure: number;
  results: Array<{
    profileId: string;
    tabId: number;
    ok: boolean;
    error?: string;
  }>;
}

export interface DeleteProfileMessage {
  action: 'DELETE_PROFILE';
  payload: { profileId: string };
}

export interface DeleteProfileResponse {
  success: boolean;
}

// --- Content Script (registration) -> Background ---
export interface RegistrationCompleteMessage {
  action: 'REGISTRATION_COMPLETE';
  payload: {
    url: string;
    input: InputConfig;
    submit: SubmitConfig;
    label: string;
  };
}

// --- Background -> Content Script (injector) ---
export interface InjectAndSendMessage {
  action: 'INJECT_AND_SEND';
  payload: {
    text: string;
    input: InputConfig;
    submit: SubmitConfig;
  };
}

export interface InjectAndSendResponse {
  ok: boolean;
  error?: string;
}

// --- Union Types ---
export type MessageFromSidePanel =
  | GetTabsMessage
  | GetProfilesMessage
  | GetSelectionsMessage
  | SaveSelectionsMessage
  | StartRegistrationMessage
  | BroadcastSendMessage
  | DeleteProfileMessage;

export type MessageFromContentScript =
  | RegistrationCompleteMessage;

export type MessageToContentScript =
  | InjectAndSendMessage;
```

**設計判断: `ENTER_REGISTRATION_MODE` メッセージの廃止**

旧設計では Background が `chrome.scripting.executeScript` で `registration.js` を注入した後、さらに `ENTER_REGISTRATION_MODE` メッセージを送信して登録モードを起動する二段階方式だった。これは以下の問題がある:
- IIFE で即時実行されるスクリプトと、メッセージ受信で起動するスクリプトの二重起動メカニズムが矛盾する
- Content Script 注入とメッセージ送信の間にレースコンディションが発生しうる
- メッセージリスナーの登録が不要になり、Content Script が単純化される

新設計では `chrome.scripting.executeScript` の `args` パラメータを活用し、IIFE 即時実行のみで完結させる。これにより `ENTER_REGISTRATION_MODE` メッセージ、および `REGISTRATION_CANCELLED` メッセージは廃止する。登録キャンセル時は Content Script がオーバーレイを除去して自己完結し、Background への通知は不要とする（Background はプロファイル保存を受け取らなければキャンセルと見なす）。

#### `src/types/storage.ts`

```typescript
import type { Profile } from './profile';

/** chrome.storage.local に保存するデータスキーマ */
export interface StorageSchema {
  profiles: Record<string, Profile>;
  selections: {
    selectedProfileIds: string[];
  };
}

export const STORAGE_KEYS = {
  PROFILES: 'profiles',
  SELECTIONS: 'selections',
} as const;
```

#### `src/types/index.ts`

```typescript
export * from './profile';
export * from './message';
export * from './storage';
```

---

### 3.2 共通モジュール (`src/shared/`)

#### `src/shared/constants.ts`

```typescript
// --- アクション名定数 ---
// メッセージングで使用するアクション名を一元管理する。
// 型定義（message.ts）のリテラル型と整合を保つこと。
export const Actions = {
  // Side Panel -> Background
  GET_TABS: 'GET_TABS',
  GET_PROFILES: 'GET_PROFILES',
  GET_SELECTIONS: 'GET_SELECTIONS',
  SAVE_SELECTIONS: 'SAVE_SELECTIONS',
  START_REGISTRATION: 'START_REGISTRATION',
  BROADCAST_SEND: 'BROADCAST_SEND',
  DELETE_PROFILE: 'DELETE_PROFILE',

  // Content Script (registration) -> Background
  REGISTRATION_COMPLETE: 'REGISTRATION_COMPLETE',

  // Background -> Content Script (injector)
  INJECT_AND_SEND: 'INJECT_AND_SEND',
  SUBMIT_ONLY: 'SUBMIT_ONLY',
  BROADCAST_CLEAR: 'BROADCAST_CLEAR',
  CLEAR_INPUT: 'CLEAR_INPUT',
} as const;

export type ActionType = typeof Actions[keyof typeof Actions];

// --- CSS クラス名 / DOM ID 定数 ---
export const HIGHLIGHT_CLASS = '__mtcb-highlight';
export const OVERLAY_ID = '__mtcb-overlay';
export const TOAST_ID = '__mtcb-toast';
export const STATUS_BAR_ID = '__mtcb-status-bar';

// --- 登録モードの状態定数 ---
export const RegistrationState = {
  IDLE: 'Idle',
  SELECTING_INPUT: 'SelectingInput',
  SELECTING_SUBMIT: 'SelectingSubmit',
  CONFIRMED: 'Confirmed',
  CANCELLED: 'Cancelled',
  ERROR: 'Error',
} as const;

export type RegistrationStateType = typeof RegistrationState[keyof typeof RegistrationState];

// --- 送信状態定数（Side Panel） ---
export const SendState = {
  READY: 'Ready',
  SENDING: 'Sending',
  DONE: 'Done',
  ERROR: 'Error',
} as const;

export type SendStateType = typeof SendState[keyof typeof SendState];
```

#### `src/shared/selector-generator.ts`

責務: DOM 要素からできるだけ安定したCSSセレクタを生成する。

```typescript
/**
 * 要素から安定したCSSセレクタを生成する
 * 優先順位: id > data-testid > aria-label > name > CSSパス
 */
export function generateSelector(element: Element): string;

/**
 * 安定属性ベースのセレクタ生成を試みる
 * 見つからない場合は null を返す
 */
export function tryStableAttributeSelector(element: Element): string | null;

/**
 * CSSパス（祖先からの nth-child 連結）でセレクタを生成
 */
export function generateCssPath(element: Element): string;

/**
 * 要素の入力種別を判定する
 */
export function detectInputKind(element: Element): InputKind;

/**
 * セレクタで要素を検索し、見つかるか検証する
 */
export function verifySelector(selector: string): Element | null;
```

**セレクタ生成の優先順位ロジック:**

1. `element.id` が存在 -> `#<id>`
2. `data-testid` 属性 -> `[data-testid="<value>"]`
3. `aria-label` 属性 -> `[aria-label="<value>"]`
4. `name` 属性 -> `<tag>[name="<value>"]`
5. 上記すべて不在 -> `generateCssPath()` でフルパス生成

`generateCssPath` の実装方針:
- ルートから対象要素まで各ノードの `tagName` + `:nth-child(n)` を連結
- ただし、途中に `id` を持つ祖先があれば、そこを起点に短縮する

#### `src/shared/utils.ts`

```typescript
/**
 * UUID v4 を生成する
 */
export function generateUUID(): string;

/**
 * URL からドメインを抽出する
 */
export function extractDomain(url: string): string;

/**
 * URL からプレフィックスマッチ用パターンを生成する
 * 例: "https://example.com/chat/room1" -> "https://example.com/chat/*"
 */
export function generateUrlPattern(url: string): string;

/**
 * URL からラベルを自動生成する
 * 優先順位:
 * 1. title が非空なら先頭 30 文字
 * 2. URL のホスト名
 * 3. 同一ホストの重複時はパス名を付与
 */
export function generateLabel(url: string, title?: string): string;

/**
 * URL が UrlMatch にマッチするか判定する
 * - type='prefix': URL が pattern で始まるかを判定
 * - type='glob': pattern 内の `*` を任意文字列としてマッチ
 */
export function matchesUrl(url: string, urlMatch: UrlMatch): boolean;
```

---

### 3.3 Background Service Worker (`src/background/service-worker.ts`)

**責務:**
- Side Panel / Content Script からのメッセージを受信し、ルーティングする
- `chrome.storage.local` を介して profiles / selections を永続化する
- 一括送信時に各タブへ Content Script を注入し、結果を集計する
- Side Panel クリックで Side Panel を開く設定（`setPanelBehavior`）

**初期化処理:**

```typescript
// 拡張アイコンクリックで Side Panel を開く
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
```

**主要関数:**

```typescript
// --- ストレージ操作 ---

/** 全プロファイルを取得 */
async function getProfiles(): Promise<Record<string, Profile>>;

/** プロファイルを保存（追加 or 更新） */
async function saveProfile(profile: Profile): Promise<void>;

/** プロファイルを削除 */
async function deleteProfile(profileId: string): Promise<void>;

/** 選択状態を取得 */
async function getSelections(): Promise<string[]>;

/** 選択状態を保存 */
async function saveSelections(selectedProfileIds: string[]): Promise<void>;


// --- タブ操作 ---

/** 現在ウィンドウのタブ一覧を取得 */
async function getCurrentWindowTabs(): Promise<chrome.tabs.Tab[]>;


// --- 登録フロー ---

/**
 * 登録モードを開始（対象タブに registration.ts を IIFE 注入）
 *
 * chrome.scripting.executeScript の func + args 方式で注入する。
 * メッセージ送信（ENTER_REGISTRATION_MODE）は行わない。
 * Content Script は注入と同時に IIFE で即時実行される。
 */
async function startRegistration(tabId: number): Promise<void>;

/** 登録完了時の処理（プロファイル生成・保存） */
async function handleRegistrationComplete(
  tabId: number,
  payload: RegistrationCompleteMessage['payload']
): Promise<void>;


// --- 送信フロー ---

/** 一括送信を実行し、結果を集計して返す */
async function broadcastSend(
  text: string,
  targetProfileIds: string[]
): Promise<BroadcastSendResponse>;

/** 単一タブへの送信を実行 */
async function sendToTab(
  tabId: number,
  profile: Profile,
  text: string
): Promise<{ ok: boolean; error?: string }>;


// --- メッセージハンドラ ---

/** chrome.runtime.onMessage のメインハンドラ */
function handleMessage(
  message: MessageFromSidePanel | MessageFromContentScript,
  sender: chrome.runtime.MessageSender,
  sendResponse: (response: unknown) => void
): boolean;  // true を返して非同期応答を示す
```

**メッセージハンドラのルーティング:**

```typescript
// Side Panel クリックで Side Panel を開く
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case Actions.GET_TABS:
      getCurrentWindowTabs().then(tabs => sendResponse({ tabs }));
      return true;

    case Actions.GET_PROFILES:
      getProfiles().then(profiles => sendResponse({ profiles }));
      return true;

    case Actions.GET_SELECTIONS:
      getSelections().then(ids => sendResponse({ selectedProfileIds: ids }));
      return true;

    case Actions.SAVE_SELECTIONS:
      saveSelections(message.payload.selectedProfileIds)
        .then(() => sendResponse({ success: true }));
      return true;

    case Actions.START_REGISTRATION:
      startRegistration(message.payload.tabId)
        .then(() => sendResponse({ success: true }))
        .catch(e => sendResponse({ success: false, error: e.message }));
      return true;

    case Actions.BROADCAST_SEND:
      broadcastSend(message.payload.text, message.payload.targetProfileIds)
        .then(result => sendResponse(result));
      return true;

    case Actions.REGISTRATION_COMPLETE:
      handleRegistrationComplete(sender.tab!.id!, message.payload)
        .then(() => sendResponse({ success: true }));
      return true;

    case Actions.DELETE_PROFILE:
      deleteProfile(message.payload.profileId)
        .then(() => sendResponse({ success: true }));
      return true;
  }
});
```

**`startRegistration` の実装方針（IIFE + args）:**

```typescript
async function startRegistration(tabId: number): Promise<void> {
  // registration.ts をビルドした JS ファイルを注入
  // IIFE として即時実行されるため、追加のメッセージ送信は不要
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['content/registration.js'],
    world: 'ISOLATED',  // Content Script の world 選定については後述
  });
}
```

**状態管理の方針:**
- Background は自前の状態を持たない（ステートレス）
- 全てのデータは `chrome.storage.local` に永続化し、必要時に読み出す
- 送信中の一時状態（進行中フラグ等）のみ、関数ローカルで管理

---

### 3.4 Side Panel (`src/sidepanel/`)

#### `src/sidepanel/sidepanel.html`

```html
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Multi-Tab Chat Broadcaster</title>
  <!-- Vite HTML エントリポイントのため、ビルド時にパスが自動解決される -->
  <link rel="stylesheet" href="./sidepanel.css">
</head>
<body>
  <div id="app">
    <header>
      <h1>Chat Broadcaster</h1>
      <button id="btn-refresh" title="タブ一覧を更新">&#x21BB; 更新</button>
    </header>

    <section id="tab-list-section">
      <h2>送信対象</h2>
      <div id="tab-list">
        <!-- 動的に生成 -->
      </div>
    </section>

    <section id="input-section">
      <input
        type="text"
        id="message-input"
        placeholder="メッセージを入力してEnterで送信..."
        autocomplete="off"
      />
    </section>

    <section id="status-section">
      <div id="status-message"></div>
    </section>
  </div>
  <!-- Vite HTML エントリポイントのため .ts を直接参照。ビルド時に .js に変換される -->
  <script type="module" src="./sidepanel.ts"></script>
</body>
</html>
```

#### `src/sidepanel/sidepanel.ts`

**責務:**
- タブ一覧の取得・表示
- チェック状態の管理と永続化
- テキスト入力と Enter 送信
- 送信中状態の管理（二重送信防止）
- 登録モード起動ボタン
- 結果表示

**送信状態管理:**

```typescript
import { SendState, type SendStateType } from '../shared/constants';

// --- 送信状態 ---
let sendState: SendStateType = SendState.READY;

/**
 * 送信状態を遷移させる。
 * 状態遷移: Ready -> Sending -> Done -> Ready
 *                             -> Error -> Ready
 */
function setSendState(newState: SendStateType): void {
  sendState = newState;
  updateSendUI(newState);
}

/**
 * 送信状態に応じた UI 更新
 * - READY: 入力欄が有効、ステータスクリア
 * - SENDING: 入力欄を無効化、「送信中...」表示
 * - DONE: 結果表示、一定時間後に READY へ遷移
 * - ERROR: エラー表示、一定時間後に READY へ遷移
 */
function updateSendUI(state: SendStateType): void;
```

**主要関数:**

```typescript
// --- 初期化 ---

/** Side Panel の初期化（DOM Ready 後に呼び出し） */
async function init(): Promise<void>;

// --- タブ一覧 ---

/** タブ一覧を Background から取得し、プロファイルとマージして表示 */
async function refreshTabList(): Promise<void>;

/** タブ一覧の DOM を構築する */
function renderTabList(
  tabs: chrome.tabs.Tab[],
  profiles: Record<string, Profile>,
  selectedProfileIds: string[]
): void;

/** 単一タブ行の DOM 要素を生成 */
function createTabRow(
  tab: chrome.tabs.Tab,
  profile: Profile | null,
  isSelected: boolean
): HTMLElement;

// --- 選択状態 ---

/** チェック変更時に選択状態を保存 */
async function onSelectionChange(profileId: string, checked: boolean): Promise<void>;

// --- 登録 ---

/** アクティブタブで登録モードを起動 */
async function startRegistration(tabId: number): Promise<void>;

// --- 送信 ---

/**
 * Enter キー押下時の送信処理
 *
 * ガード処理:
 * - sendState が SENDING の場合は即 return（二重送信防止）
 * - 送信対象が 0 件の場合は警告表示して return
 * - テキストが空（trim 後）の場合は送信しない
 */
async function handleSend(): Promise<void> {
  // 送信中ガード（Sending 状態での追加 Enter 押下を抑止）
  if (sendState === SendState.SENDING) {
    return;
  }

  const text = messageInput.value.trim();
  if (!text) return;

  const selectedIds = getSelectedProfileIds();
  if (selectedIds.length === 0) {
    showStatus('送信対象を選択してください', 'error');
    return;
  }

  setSendState(SendState.SENDING);

  try {
    const result = await chrome.runtime.sendMessage({
      action: Actions.BROADCAST_SEND,
      payload: { text, targetProfileIds: selectedIds },
    });

    showStatus(`成功 ${result.success} / 失敗 ${result.failure}`,
      result.failure > 0 ? 'error' : 'success');
    setSendState(SendState.DONE);
    messageInput.value = '';
  } catch (e) {
    showStatus(`送信エラー: ${String(e)}`, 'error');
    setSendState(SendState.ERROR);
  }

  // 一定時間後に READY に戻す
  setTimeout(() => setSendState(SendState.READY), 3000);
}

// --- ステータス ---

/** ステータスメッセージを表示 */
function showStatus(message: string, type: 'info' | 'success' | 'error'): void;

/** ステータスをクリア */
function clearStatus(): void;
```

**UI更新フロー:**

1. `init()` で `refreshTabList()` を呼び出し
2. `refreshTabList()` は `GET_TABS`, `GET_PROFILES`, `GET_SELECTIONS` を Background に送信
3. 取得結果を `renderTabList()` で描画
4. 各タブ行に: チェックボックス + タブタイトル + ドメイン + 登録状態 + 登録ボタン

**Side Panel -> Background 通信パターン:**

全て `chrome.runtime.sendMessage` を使用する。Side Panel は Background と同一 Extension コンテキストにあるため、`sendMessage` で直接通信可能。

```typescript
// 例: タブ一覧取得
const response = await chrome.runtime.sendMessage({ action: Actions.GET_TABS });
const tabs = response.tabs;
```

---

### 3.5 登録モード Content Script (`src/content/registration.ts`)

**責務:**
- タブページ上にオーバーレイ UI を表示
- hover でハイライト、click で要素確定
- セレクタ生成
- Background へ登録完了を通知

**注入方式:** `chrome.scripting.executeScript` で動的注入。IIFE で即時実行する。メッセージ起動（`ENTER_REGISTRATION_MODE`）は行わない。

**Content Script の `world` 選定方針:**

`ISOLATED`（デフォルト）を使用する。理由:
- ページ側の JavaScript グローバルスコープと衝突しない
- `chrome.runtime.sendMessage` が使用可能（`MAIN` world では Chrome API にアクセスできない）
- 登録モードでは DOM の読み取り（セレクタ生成）とオーバーレイ表示のみが必要であり、ページ側の JS オブジェクトにアクセスする必要がない
- `injector.ts` も同様に `ISOLATED` world で動作する。ただし React の `nativeValueSetter` へのアクセスは `HTMLInputElement.prototype` 経由で `ISOLATED` world からも可能

**CSS 注入方式:**

`registration.css` は TypeScript ファイル内で `import './registration.css'` として読み込む。Vite がビルド時に CSS を JS バンドルにインライン化し、実行時に `<style>` タグとして注入する。これにより `chrome.scripting.insertCSS` を別途呼び出す必要がなく、単一ファイル注入で完結する。

```typescript
// --- CSS の読み込み ---
import './registration.css';

// --- エントリポイント: IIFE で即時実行 ---
(function registrationMode() {
  // --- 状態 ---
  // idea.md の6状態を反映した状態遷移モデル
  type RegistrationStep =
    | 'Idle'
    | 'SelectingInput'
    | 'SelectingSubmit'
    | 'Confirmed'
    | 'Cancelled'
    | 'Error';

  let currentStep: RegistrationStep = 'Idle';
  let selectedInput: InputConfig | null = null;
  let hoveredElement: Element | null = null;

  // 即座に SelectingInput へ遷移（IIFE 実行 = 登録モード開始）
  transitionTo('SelectingInput');

  // --- 状態遷移関数 ---
  function transitionTo(newStep: RegistrationStep): void {
    currentStep = newStep;
    switch (newStep) {
      case 'SelectingInput':
        showOverlay();
        updateStepDisplay('入力欄をクリックして選択してください');
        attachEventListeners();
        break;
      case 'SelectingSubmit':
        updateStepDisplay('送信ボタンをクリック（Enter送信ならスキップ/Enterキー）');
        break;
      case 'Confirmed':
        complete();
        break;
      case 'Cancelled':
        cleanup();
        break;
      case 'Error':
        showErrorToast('登録中にエラーが発生しました');
        cleanup();
        break;
    }
  }

  // --- オーバーレイ表示 ---
  function showOverlay(): void;
  function updateStepDisplay(message: string): void;
  function showErrorToast(message: string): void;
  function hideOverlay(): void;

  // --- ハイライト ---
  function onMouseMove(e: MouseEvent): void;
  function highlightElement(el: Element): void;
  function clearHighlight(): void;

  // --- クリック確定 ---
  function onClick(e: MouseEvent): void {
    e.preventDefault();
    e.stopPropagation();
    const target = e.target as Element;

    try {
      if (currentStep === 'SelectingInput') {
        confirmInput(target);
      } else if (currentStep === 'SelectingSubmit') {
        confirmSubmitButton(target);
      }
    } catch (error) {
      transitionTo('Error');
    }
  }

  function confirmInput(el: Element): void;
  function confirmSubmitButton(el: Element): void;

  // --- 完了/キャンセル ---
  function complete(): void;
  function cleanup(): void;
  function attachEventListeners(): void;
  function detachEventListeners(): void;

  // --- キーボード ---
  function onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      transitionTo('Cancelled');
    } else if (e.key === 'Enter' && currentStep === 'SelectingSubmit') {
      // Enter でスキップ（mode='enter' として確定）
      transitionTo('Confirmed');
    }
  }
})();
```

**状態遷移図:**

```
Idle
  │
  └──(IIFE 実行)──> SelectingInput
                      │
                      ├── click ──> confirmInput()
                      │               │
                      │               └──> SelectingSubmit
                      │                      │
                      │                      ├── click ──> confirmSubmitButton() ──> Confirmed
                      │                      │
                      │                      ├── Enter ──> Confirmed (mode='enter')
                      │                      │
                      │                      └── Esc ──> Cancelled
                      │
                      ├── Esc ──> Cancelled
                      │
                      └── 例外発生 ──> Error

Confirmed ──> complete() ──> REGISTRATION_COMPLETE メッセージ送信 ──> cleanup()
Cancelled ──> cleanup()（Background への通知なし）
Error ──> エラー表示 ──> cleanup()
```

**オーバーレイ UI の構成:**

- `position: fixed; top: 0; left: 0; width: 100%; height: 100%;` のフルスクリーン半透明要素
- z-index は `2147483647`（最大値）
- `pointer-events: none` を基本とし、ステータスバーとキャンセルボタンのみ `pointer-events: auto`
- ステータスバー: 上部固定で現在のステップを表示
- ハイライト: `pointer-events: none` のまま、`document.elementFromPoint` でhover対象を検出

**重要な実装ポイント:**

オーバーレイが `pointer-events: none` なので、ページ要素への hover/click は通常通り機能する。ただし、click イベントを `document` レベルで capture フェーズで捕捉し、`preventDefault()` + `stopPropagation()` でページ側の動作を抑止する必要がある。

```typescript
document.addEventListener('click', onClick, { capture: true });
document.addEventListener('mousemove', onMouseMove, { capture: true });

function onClick(e: MouseEvent): void {
  e.preventDefault();
  e.stopPropagation();
  const target = e.target as Element;
  // ... 確定処理
}
```

---

### 3.6 反映/送信 Content Script (`src/content/injector.ts`)

**責務:**
- プロファイルの入力欄セレクタで要素を取得
- テキストを反映（React/Vue 等のフレームワーク対応）
- 送信を実行（Enter or ボタンクリック）
- 結果を Background に返す

**注入方式:** `chrome.scripting.executeScript` で動的注入（`world: 'ISOLATED'`）

Background から以下のように注入する:

```typescript
// Background 側
async function sendToTab(tabId: number, profile: Profile, text: string) {
  // injector.ts を注入
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['content/injector.js'],
    world: 'ISOLATED',
  });

  // メッセージで指示を送る
  const response = await chrome.tabs.sendMessage(tabId, {
    action: Actions.INJECT_AND_SEND,
    payload: {
      text,
      input: profile.input,
      submit: profile.submit,
    },
  });

  return response;
}
```

**injector.ts の主要関数:**

```typescript
// メッセージリスナー
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === Actions.INJECT_AND_SEND) {
    injectAndSend(message.payload)
      .then(result => sendResponse(result));
    return true;
  }
});

/** メインの反映・送信処理 */
async function injectAndSend(payload: {
  text: string;
  input: InputConfig;
  submit: SubmitConfig;
}): Promise<InjectAndSendResponse>;

/** 入力欄に値を反映する */
function injectText(element: Element, text: string, kind: InputKind): void;

/** ネイティブ input に値をセットする（React 対応） */
function setNativeValue(element: HTMLInputElement | HTMLTextAreaElement, value: string): void;

/** contenteditable 要素に値をセットする */
function setContentEditableValue(element: Element, text: string): void;

/** 入力イベントを発火する */
function dispatchInputEvents(element: Element): void;

/** Enter キーイベントで送信する */
function submitByEnter(element: Element): void;

/** ボタンクリックで送信する */
function submitByButton(buttonSelector: string): void;

/** 失敗理由を分類する */
function classifyError(error: unknown, context: string): string;
```

**React/Vue 等 SPA フレームワークへの値反映方法:**

これが本拡張で最も技術的に難しい部分である。以下のアプローチを組み合わせる:

```typescript
function setNativeValue(
  element: HTMLInputElement | HTMLTextAreaElement,
  value: string
): void {
  // 1. React の内部プロパティを更新するため、
  //    ネイティブの value setter を使用
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype, 'value'
  )?.set;
  const nativeTextAreaValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLTextAreaElement.prototype, 'value'
  )?.set;

  const setter = element instanceof HTMLTextAreaElement
    ? nativeTextAreaValueSetter
    : nativeInputValueSetter;

  if (setter) {
    setter.call(element, value);
  } else {
    element.value = value;
  }

  // 2. React が変更を検知するイベントを発火
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

function setContentEditableValue(element: Element, text: string): void {
  // contenteditable の場合は textContent を設定
  element.focus();
  element.textContent = text;

  // Input イベントを発火
  element.dispatchEvent(new InputEvent('input', {
    bubbles: true,
    cancelable: true,
    inputType: 'insertText',
    data: text,
  }));
}
```

**送信方法:**

```typescript
function submitByEnter(element: Element): void {
  const keydownEvent = new KeyboardEvent('keydown', {
    key: 'Enter',
    code: 'Enter',
    keyCode: 13,
    which: 13,
    bubbles: true,
    cancelable: true,
  });
  const keypressEvent = new KeyboardEvent('keypress', {
    key: 'Enter',
    code: 'Enter',
    keyCode: 13,
    which: 13,
    bubbles: true,
    cancelable: true,
  });
  const keyupEvent = new KeyboardEvent('keyup', {
    key: 'Enter',
    code: 'Enter',
    keyCode: 13,
    which: 13,
    bubbles: true,
    cancelable: true,
  });

  element.dispatchEvent(keydownEvent);
  element.dispatchEvent(keypressEvent);
  element.dispatchEvent(keyupEvent);
}
```

---

## 4. データフロー

### 4.1 登録フロー

```
[Side Panel]                [Background]              [Content Script (registration)]
    |                            |                              |
    | START_REGISTRATION         |                              |
    |  {tabId: 123}              |                              |
    | ──────────────────────────>|                              |
    |                            | chrome.scripting             |
    |                            |   .executeScript             |
    |                            |   (IIFE 即時実行)            |
    |                            | ─────────────────────────────>
    |                            |                              |
    |                            |              (ユーザー操作)   |
    |                            |              hover/click      |
    |                            |                              |
    |                            |                (キャンセル時)  |
    |                            |                cleanup()のみ  |
    |                            |                通知なし       |
    |                            |                              |
    |                            | REGISTRATION_COMPLETE         |
    |                            |  {url, input, submit, label}  |
    |                            | <─────────────────────────────
    |                            |                              |
    |                            | generateUUID()               |
    |                            | Profile作成                   |
    |                            | chrome.storage.local.set()   |
    |                            |                              |
    | {success: true}            |                              |
    | <──────────────────────────|                              |
    |                            |                              |
    | refreshTabList()           |                              |
```

### 4.2 送信フロー

```
[Side Panel]                [Background]              [Content Script (injector)]
    |                            |                              |
    | (sendState ガード確認)      |                              |
    | sendState = SENDING        |                              |
    | 入力欄を無効化             |                              |
    |                            |                              |
    | BROADCAST_SEND             |                              |
    |  {text, profileIds}        |                              |
    | ──────────────────────────>|                              |
    |                            |                              |
    |                            | (各プロファイルについて並列)    |
    |                            |                              |
    |                            | chrome.scripting             |
    |                            |   .executeScript(tabId_1)    |
    |                            | ─────────────────────────────> [Tab 1]
    |                            | INJECT_AND_SEND              |
    |                            |  {text, input, submit}       |
    |                            | ─────────────────────────────> [Tab 1]
    |                            |                              |
    |                            | chrome.scripting             |
    |                            |   .executeScript(tabId_2)    |
    |                            | ─────────────────────────────> [Tab 2]
    |                            | INJECT_AND_SEND              |
    |                            |  {text, input, submit}       |
    |                            | ─────────────────────────────> [Tab 2]
    |                            |                              |
    |                            | {ok: true}                   |
    |                            | <───────────────────────────── [Tab 1]
    |                            | {ok: false, error: "..."}    |
    |                            | <───────────────────────────── [Tab 2]
    |                            |                              |
    |                            | 集計: success=1, failure=1   |
    |                            |                              |
    | BroadcastSendResponse      |                              |
    |  {total:2, success:1, ...} |                              |
    | <──────────────────────────|                              |
    |                            |                              |
    | sendState = DONE or ERROR  |                              |
    | 結果表示                    |                              |
    | 3秒後 sendState = READY    |                              |
```

### 4.2.1 2段階送信ワークフロー（反映→確認→送信）

基本の送信フロー（4.2）に加え、「反映→確認→送信」の2段階ワークフローをサポートする。

**ワークフロー:**
1. **反映フェーズ（BROADCAST_SEND）**: テキストを各タブの入力欄に反映する（送信はしない）
2. **確認フェーズ**: ユーザーが各タブの入力欄を目視で確認する
3. **送信フェーズ（SUBMIT_ONLY）**: 確認後、反映済みのテキストを送信する

**追加アクション:**
- `SUBMIT_ONLY`: 反映済みテキストの送信のみを実行する（テキスト反映はスキップ）
- `BROADCAST_CLEAR`: 全対象タブの入力欄をクリアする（反映取り消し用）
- `CLEAR_INPUT`: 単一タブの入力欄をクリアする

**SubmitMode `'auto'` の動作:**
`SubmitMode` に `'auto'` が追加されている。`auto` モードでは、登録時に検出された送信方法（Enter またはボタン）を自動判定して送信する。明示的に `'enter'` / `'button'` を指定した場合はその方法で送信する。

### 4.3 メッセージ一覧

| アクション名 | 送信元 | 送信先 | ペイロード | レスポンス |
|---|---|---|---|---|
| `GET_TABS` | Side Panel | Background | なし | `{ tabs: Tab[] }` |
| `GET_PROFILES` | Side Panel | Background | なし | `{ profiles: Record<string, Profile> }` |
| `GET_SELECTIONS` | Side Panel | Background | なし | `{ selectedProfileIds: string[] }` |
| `SAVE_SELECTIONS` | Side Panel | Background | `{ selectedProfileIds: string[] }` | `{ success: boolean }` |
| `START_REGISTRATION` | Side Panel | Background | `{ tabId: number }` | `{ success: boolean, error?: string }` |
| `BROADCAST_SEND` | Side Panel | Background | `{ text: string, targetProfileIds: string[] }` | `BroadcastSendResponse` |
| `DELETE_PROFILE` | Side Panel | Background | `{ profileId: string }` | `{ success: boolean }` |
| `REGISTRATION_COMPLETE` | Content Script (reg) | Background | `{ url, input, submit, label }` | `{ success: boolean }` |
| `INJECT_AND_SEND` | Background | Content Script (inj) | `{ text, input, submit }` | `{ ok: boolean, error?: string }` |
| `SUBMIT_ONLY` | Background | Content Script (inj) | `{ input, submit }` | `{ ok: boolean, error?: string }` |
| `BROADCAST_CLEAR` | Side Panel | Background | `{ targetProfileIds: string[] }` | `BroadcastSendResponse` |
| `CLEAR_INPUT` | Background | Content Script (inj) | `{ input }` | `{ ok: boolean, error?: string }` |

**廃止されたメッセージ:**
- ~~`ENTER_REGISTRATION_MODE`~~: IIFE 即時実行方式への変更に伴い廃止。Content Script は注入と同時に実行されるため、別途の起動メッセージは不要。
- ~~`REGISTRATION_CANCELLED`~~: キャンセル時は Content Script が自己完結（cleanup のみ）。Background はプロファイル保存メッセージを受け取らなければキャンセルと判断する。

---

## 5. 実装順序（フェーズ分け）

### Phase 1: プロジェクト基盤 + 型定義

**成果物:** ビルドが通り、空の Chrome 拡張として読み込める状態

**ステップ:**
1. `package.json` を作成し、依存パッケージをインストール（`vite-plugin-static-copy` を含む）
2. `tsconfig.json` を作成
3. `vite.config.sidepanel.ts` + `build-scripts.ts` を作成（2段ビルド構成）
4. `src/manifest.json` を作成
5. `src/types/` 以下の全型定義ファイルを作成
6. `src/shared/constants.ts` を作成（`Actions` 定数、`RegistrationState`、`SendState` を含む）
7. `src/shared/utils.ts` を作成
8. `src/background/service-worker.ts` の空テンプレートを作成（`setPanelBehavior` を含む）
9. `src/sidepanel/sidepanel.html` + 空の `sidepanel.ts` + 基本 CSS を作成
10. ビルドスクリプト（`npm run build` / `npm run dev`）を設定
11. `dist/` にビルドし、Chrome に読み込んで拡張アイコンが表示されることを確認
12. `dist/manifest.json` と `dist/assets/` が正しくコピーされていることを確認

**確認ポイント:**
- `npm run build` が成功する
- `dist/` に `manifest.json`、`assets/icon*.png`、`sidepanel/sidepanel.html` が存在する
- Chrome 拡張として `dist/` を読み込める
- Side Panel が開ける（空の状態）
- 拡張アイコンクリックで Side Panel が開く（`setPanelBehavior`）

---

### Phase 2: Background Service Worker + ストレージ層

**成果物:** ストレージの読み書き、タブ一覧取得が動作する

**ステップ:**
1. `src/background/service-worker.ts` にメッセージリスナーを実装
2. ストレージ操作関数を実装（`getProfiles`, `saveProfile`, `deleteProfile`, `getSelections`, `saveSelections`）
3. `GET_TABS` ハンドラを実装（`chrome.tabs.query` で現在ウィンドウのタブ取得）
4. `GET_PROFILES`, `GET_SELECTIONS`, `SAVE_SELECTIONS` ハンドラを実装

**確認ポイント:**
- Chrome DevTools の Service Worker コンソールでエラーがないこと
- `chrome.storage.local` への読み書きが正常に動作すること（DevTools で確認）

---

### Phase 3: Side Panel UI（タブ一覧 + 選択）

**成果物:** Side Panel でタブ一覧が表示され、チェック状態が保存される

**ステップ:**
1. `sidepanel.ts` に `init()` と `refreshTabList()` を実装
2. `renderTabList()` を実装（タブタイトル、ドメイン、登録状態表示）
3. チェックボックスの変更イベントで `SAVE_SELECTIONS` を送信
4. `GET_PROFILES` から各タブの登録状態を判定するロジック（URL マッチング）
5. 「更新」ボタンで `refreshTabList()` を再実行
6. CSS でレイアウトを整える

**確認ポイント:**
- Side Panel を開くとタブ一覧が表示される
- チェック状態が保存され、Side Panel を閉じて再度開いても復元される
- 登録済/未登録のステータスが正しく表示される（この時点では全て未登録）

---

### Phase 4: 登録モード Content Script（Task B）

**成果物:** タブ上で入力欄と送信ボタンをクリックして登録できる

**ステップ:**
1. `src/shared/selector-generator.ts` を実装
2. `src/content/registration.ts` を実装:
   a. CSS を TypeScript から import（`import './registration.css'`）
   b. IIFE エントリポイント（`ENTER_REGISTRATION_MODE` メッセージは使用しない）
   c. 6状態の状態遷移（`Idle` -> `SelectingInput` -> `SelectingSubmit` -> `Confirmed` / `Cancelled` / `Error`）
   d. オーバーレイ UI の表示（ステータスバー、キャンセルボタン）
   e. `mousemove` でのハイライト
   f. `click` での要素確定（入力欄）
   g. 送信ボタン選択のプロンプト表示
   h. セレクタ生成と `REGISTRATION_COMPLETE` メッセージ送信
   i. Esc でキャンセル（Background への通知なし、cleanup のみ）
   j. 例外発生時の `Error` 状態遷移とエラー表示
3. `src/content/registration.css` でオーバーレイとハイライトのスタイル
4. Background に `START_REGISTRATION` ハンドラを実装（`chrome.scripting.executeScript` で IIFE 注入、`world: 'ISOLATED'`）
5. Background に `REGISTRATION_COMPLETE` ハンドラを実装（Profile 生成 + 保存、`label` の自動生成ロジック適用）
6. Side Panel に「登録」ボタンを追加し、`startRegistration()` を実装

**確認ポイント:**
- Side Panel の「登録」ボタンを押すとタブ上にオーバーレイが出る
- hover で要素がハイライトされる
- click で入力欄が確定され、送信ボタン選択に進む
- 登録完了後、Side Panel のタブ一覧に「登録済」が表示される
- Esc でキャンセルできる（Background への通知なし）
- 再登録（上書き）ができる
- 登録中の例外で Error 状態に遷移し、エラー表示後にクリーンアップされる

---

### Phase 5: 反映/送信 Content Script（Task D）+ エラーハンドリング

**成果物:** Side Panel からテキスト入力 + Enter で複数タブに一括送信できる。基本的なエラーハンドリングを含む。

**ステップ:**
1. `src/content/injector.ts` を実装:
   a. メッセージリスナー（`INJECT_AND_SEND`）
   b. `injectText()` - セレクタで要素取得 + 値セット
   c. `setNativeValue()` - React 対応の値セット
   d. `setContentEditableValue()` - contenteditable 対応
   e. `dispatchInputEvents()` - input/change イベント発火
   f. `submitByEnter()` - Enter キーイベント送信
   g. `submitByButton()` - ボタンクリック送信
   h. エラーハンドリングと失敗分類
2. Background に `BROADCAST_SEND` ハンドラを実装:
   a. プロファイルの解決（profileId -> Profile + tabId）
   b. 各タブへの並列送信（`Promise.all`、個別の try/catch でエラーをキャッチ）
   c. 結果の集計
3. Side Panel に送信機能を実装:
   a. 入力欄の Enter キーハンドラ
   b. **送信中ロック機構**（`sendState` による二重送信防止、Sending 中の Enter 押下を抑止）
   c. 結果表示（成功/失敗件数）
   d. **送信対象 0 件時の警告表示**（`FR-SEND-1-3`）
   e. **空テキスト送信の防止**（`FR-SEND-1-4`）

**確認ポイント:**
- 登録済みタブにチェックを入れ、テキストを入力して Enter
- 各タブの入力欄にテキストが反映される
- 各タブで送信が実行される
- 成功/失敗件数が Side Panel に表示される
- 複数タブで同時に動作する
- **送信中に Enter を押しても二重送信されない**
- **送信対象 0 件で警告が表示される**
- **空テキストで送信されない**

---

### Phase 6: 品質改善 + 堅牢化

**成果物:** 堅牢なエラー処理と UX 改善

**ステップ:**
1. 閉じたタブへの送信時の失敗ハンドリング
2. 権限外 URL での失敗ハンドリング
3. 入力欄が見つからない場合のフォールバック（fallbackSelector）
4. 送信結果の詳細表示（各タブの成功/失敗理由）
5. `tabId` の動的解決: プロファイルの `urlMatch` を使い、現在開いているタブの URL と照合して tabId を動的に特定するロジック
6. `FR-SEL-1-2` の実装: `urlMatch` にマッチするタブが存在しない場合、Side Panel のタブ一覧で当該プロファイルを「タブなし」としてグレーアウト表示し、チェックボックスを無効化する。送信時に選択されていても自動スキップし、失敗としてカウントする。
7. Side Panel の UI ポリッシュ（ローディング、トランジション等）

---

### Phase 7（オプション）: 高度な機能

**ステップ:**
1. SPA 遅延読み込み対応（MutationObserver で要素出現を待機）
2. プロファイルの編集 UI（セレクタの確認・変更）
3. プロファイルのエクスポート/インポート
4. 自動マッチング（urlMatch ベースで新しいタブにも自動適用）

---

## 6. テスト戦略

### 6.1 ユニットテスト対象

Vitest を使用する。Chrome API のモックが必要な部分はモック化する。

| テスト対象 | ファイル | テスト内容 |
|---|---|---|
| `selector-generator.ts` | `test/shared/selector-generator.test.ts` | - `generateSelector` が id 優先でセレクタを返す / data-testid が次に優先される / CSS パスフォールバック / `detectInputKind` が正しく種別を返す |
| `utils.ts` | `test/shared/utils.test.ts` | - `generateUUID` のフォーマット / `extractDomain` の各パターン / `generateUrlPattern` の変換 / `matchesUrl` のマッチ/非マッチ / `generateLabel` の自動生成ロジック |
| `service-worker.ts` (ロジック部) | `test/background/service-worker.test.ts` | - ストレージ操作（`getProfiles` / `saveProfile` / `deleteProfile`）の正常系・異常系 / メッセージルーティング / `broadcastSend` の集計ロジック / 同一 URL パターンに対する複数プロファイルのマッチ優先順位 |
| 型定義 | (コンパイル時に検証) | TypeScript コンパイルが通ること |

**モック戦略:**
- `chrome.storage.local` -> `vitest` のモックで `get`/`set` をスタブ化
- `chrome.tabs.query` -> モックで固定タブ配列を返す
- `chrome.scripting.executeScript` -> モックで成功を返す
- `chrome.sidePanel.setPanelBehavior` -> モックでスタブ化

### 6.2 手動テストシナリオ

#### シナリオ 1: 基本フロー（正常系）
1. Chrome で 3 つのタブを開く（例: ChatGPT, Claude, Gemini）
2. 拡張の Side Panel を開く
3. 各タブに対して登録モードを起動し、入力欄を選択・登録
4. Side Panel で 3 タブ全てにチェック
5. テキストを入力して Enter
6. **期待結果:** 3 タブ全てにテキストが反映され送信される。Side Panel に「成功 3 / 失敗 0」

#### シナリオ 2: 部分失敗
1. 2 タブを登録済みの状態にする
2. 1 つのタブを閉じる
3. Side Panel で 2 タブにチェックして送信
4. **期待結果:** 1 成功 / 1 失敗。失敗理由が表示される

#### シナリオ 3: 再登録
1. タブを登録済みの状態にする
2. サイト側で DOM が変わったと仮定し、登録を再実行
3. **期待結果:** プロファイルが上書きされ、新しいセレクタで送信できる

#### シナリオ 4: 永続化
1. プロファイルを登録し、チェック状態を設定
2. Chrome を完全に閉じて再起動
3. Side Panel を開く
4. **期待結果:** プロファイルとチェック状態が復元されている

#### シナリオ 5: キャンセル
1. 登録モードを起動
2. Esc キーを押す
3. **期待結果:** オーバーレイが消え、登録されない。Background への通知なし。

#### シナリオ 6: 空テキスト / 0 件選択
1. 何もチェックせず Enter -> **期待結果:** 「送信対象を選択してください」
2. チェックして空テキストで Enter -> **期待結果:** 送信されない

#### シナリオ 7: 二重送信防止
1. 登録済みタブにチェック
2. テキストを入力して Enter
3. 送信中（ステータスが「送信中...」の間）に再度 Enter を押す
4. **期待結果:** 二重送信されない。最初の送信結果のみが表示される

#### シナリオ 8: 登録中のエラー
1. 登録モードを起動
2. 何らかの例外が発生する状況を再現（例: 拡張を無効化）
3. **期待結果:** エラー表示後にオーバーレイがクリーンアップされる

---

## 7. 注意事項・技術的課題

### 7.1 React 等の SPA での値反映方法

React は内部的に `_valueTracker` というプロパティで input の値を追跡している。単純に `element.value = "text"` としても React の state は更新されず、送信時に空のメッセージが送られる可能性がある。

**対策:**
1. `Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set` を使ってネイティブ setter 経由で値をセット
2. その後 `new Event('input', { bubbles: true })` を発火
3. これにより React の onChange ハンドラが発火し、内部 state が更新される

**contenteditable の場合:**
- `element.textContent = text` でテキストをセット
- `new InputEvent('input', { inputType: 'insertText', data: text, bubbles: true })` を発火
- 一部サイトでは `execCommand('insertText', false, text)` が必要な場合もある（deprecated だが動作する）

**フォールバック戦略:**
```
1. nativeValueSetter + input event
2. element.value = text + input event
3. execCommand('insertText') (contenteditable)
4. focus + dispatchEvent(KeyboardEvent) で1文字ずつ入力（最終手段）
```

**`ISOLATED` world からのアクセス可否:**
`ISOLATED` world では `window` は拡張独自のサンドボックスだが、`HTMLInputElement.prototype` 等の Web API プロトタイプはページと共有されている。したがって `Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')` は `ISOLATED` world からも正常に動作する。

### 7.2 Content Script のライフサイクル

- `chrome.scripting.executeScript` で動的注入する Content Script は、注入時に1回だけ実行される
- ページ遷移やリロードで消失する（再注入が必要）
- registration.ts は IIFE で即時実行され、登録完了/キャンセル/エラー後にクリーンアップする（イベントリスナー除去、DOM 除去）
- injector.ts はメッセージリスナーを登録するが、同一タブに複数回注入された場合にリスナーが重複する問題がある

**injector.ts の重複注入対策:**
```typescript
// グローバルフラグで多重登録を防ぐ
if (!(window as any).__mtcb_injector_loaded) {
  (window as any).__mtcb_injector_loaded = true;
  chrome.runtime.onMessage.addListener(handleMessage);
}
```

### 7.3 Side Panel と Background の通信パターン

- Side Panel から Background: `chrome.runtime.sendMessage` (同期的な request-response)
- Background から Side Panel への push 通知が必要な場合: `chrome.runtime.sendMessage` をブロードキャストし、Side Panel 側で `chrome.runtime.onMessage` をリスン（ただし MVP では不要。Side Panel が結果を polling するか、`BROADCAST_SEND` の response で結果を受け取れば十分）
- Background から Content Script: `chrome.tabs.sendMessage(tabId, message)`
- Content Script から Background: `chrome.runtime.sendMessage`

**注意:** `chrome.runtime.sendMessage` は非同期だが、レスポンスを受け取るにはリスナー側で `return true` を返す必要がある。

### 7.4 セレクタ生成の信頼性

**課題:**
- 動的に生成される class 名（例: `css-1a2b3c`）は不安定
- React/Next.js のハイドレーション後に DOM 構造が変わる場合がある
- Shadow DOM 内の要素はセレクタで到達できない

**対策:**
1. 安定属性を最優先（id, data-testid, aria-label, name, role）
2. CSS パスは id を持つ最近の祖先から開始し、パスを短くする
3. 生成したセレクタで即座に `querySelector` して検証する（確認できなければ警告）
4. `fallbackSelector` として複数のセレクタを保存可能にしておく

### 7.5 tabId の揮発性

`tabId` はタブが閉じられると無効になる。ブラウザ再起動後も異なる tabId が割り振られる。

**対策:**
- プロファイルは `urlMatch` を主キーとして永続化する
- `lastKnownTabId` は参考情報として保持するが、送信時には現在開いているタブの URL と `urlMatch` を照合して tabId を動的に解決する
- Side Panel の `refreshTabList` で毎回タブ一覧を取得し、プロファイルとマッチングする

**同一URLパターンに複数プロファイルがマッチする場合のルール:**

1つのタブ URL に対して複数のプロファイルの `urlMatch` がマッチする可能性がある。この場合、以下の優先順位で1つを選択する:

1. `updatedAt` が最新のプロファイルを優先する（最後に登録/更新されたプロファイルが最も正確なセレクタを持つと推定）
2. 同一 `updatedAt` の場合は `profileId` の辞書順で決定論的に選択する

```typescript
// タブとプロファイルのマッチング（最新プロファイル優先）
function matchTabToProfile(
  tab: chrome.tabs.Tab,
  profiles: Record<string, Profile>
): Profile | null {
  if (!tab.url) return null;

  const matches = Object.values(profiles)
    .filter(p => matchesUrl(tab.url!, p.urlMatch));

  if (matches.length === 0) return null;

  // updatedAt が最新のものを優先
  matches.sort((a, b) => b.updatedAt - a.updatedAt);
  return matches[0];
}
```

### 7.6 並列送信時の考慮

各タブへの送信を並列実行する。個別の try/catch でエラーをキャッチしているため、`Promise.all` を使用する（`Promise.allSettled` は不要）。

```typescript
async function broadcastSend(text: string, targetProfileIds: string[]) {
  const profiles = await getProfiles();
  const tabs = await getCurrentWindowTabs();

  const tasks = targetProfileIds.map(async (profileId) => {
    const profile = profiles[profileId];
    if (!profile) return { profileId, tabId: -1, ok: false, error: 'プロファイル不明' };

    const tab = tabs.find(t => t.url && matchesUrl(t.url, profile.urlMatch));
    if (!tab || !tab.id) return { profileId, tabId: -1, ok: false, error: 'タブが見つからない' };

    try {
      const result = await sendToTab(tab.id, profile, text);
      return { profileId, tabId: tab.id, ...result };
    } catch (e) {
      return { profileId, tabId: tab.id!, ok: false, error: String(e) };
    }
  });

  // 各 task は内部で try/catch しているため Promise.all で十分
  // Promise.allSettled は不要（reject されるケースがない）
  const results = await Promise.all(tasks);

  const success = results.filter(r => r.ok).length;
  const failure = results.filter(r => !r.ok).length;

  return {
    total: results.length,
    success,
    failure,
    results,
  };
}
```

### 7.7 Chrome Side Panel API の制約

- Side Panel は Chrome 114 以降で使用可能
- `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })` を Background の初期化時に呼び出し、拡張アイコンクリックで Side Panel を開けるようにする
- `chrome.sidePanel.setOptions` で特定タブに対して Side Panel を有効化する必要がある場合がある
- Side Panel のページは拡張のバックグラウンドコンテキストとは別プロセスだが、`chrome.runtime.sendMessage` で通信可能
