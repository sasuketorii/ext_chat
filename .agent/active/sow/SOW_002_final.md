# SOW-002: Multi-Tab Chat Broadcaster — 最終成果物仕様書

**バージョン:** 2.0 (Final)
**作成日:** 2026-01-31
**ステータス:** 完了（全機能実装済・Codex xhigh LGTM取得済）

---

## 1. 概要

Chrome拡張「**Multi-Tab Chat Broadcaster**」の全機能実装を完了した。
Side Panelから1回の入力で、複数タブのチャット入力欄に同一テキストを一括反映・送信する拡張機能。

### 1.1 SOW-001 からの差分

SOW-001（初期MVP）に加え、以下の機能を追加実装した：

| # | 追加機能 | 概要 |
|---|---------|------|
| 1 | 送信コマンドカスタマイズ | デフォルトキーコンボ設定、プロファイル別上書き・リセット |
| 2 | 反映/送信の2ステップUI | 「反映」（テキスト注入のみ）と「送信」（注入+送信）の分離 |
| 3 | 一括クリア機能 | 選択プロファイルの入力欄を一括クリア |
| 4 | プロファイルラベル編集 | クリックで直接ラベルをインライン編集 |
| 5 | 適応型Auto送信 | Enter/Button/KeyComboの多段フォールバック |
| 6 | contenteditable完全対応 | beforeinput/execCommand/paste/textContentの4段階フォールバック |
| 7 | IME対応 | 日本語入力確定時の二重入力防止 |

---

## 2. 技術スタック

| カテゴリ | 技術 |
|---------|------|
| ランタイム | Chrome Extension Manifest V3 |
| 言語 | TypeScript 5.4+ |
| ビルド | Vite 5.4 (2-stage: HTML + IIFE scripts) |
| テスト | Vitest 2.0 + jsdom |
| フレームワーク | なし（Vanilla TypeScript） |
| UI | Side Panel API + Content Scripts |

---

## 3. アーキテクチャ

```
┌─────────────────────────────────────────────────┐
│                  Side Panel                      │
│              (sidepanel.ts/html/css)              │
│  ┌─────────┐ ┌──────────┐ ┌─────────────────┐   │
│  │タブ一覧  │ │テキスト入力│ │キー設定セクション│   │
│  │+チェック │ │+反映/送信 │ │+キャプチャUI    │   │
│  └────┬────┘ └────┬─────┘ └────────┬────────┘   │
│       │           │                │             │
└───────┼───────────┼────────────────┼─────────────┘
        │           │                │
        ▼           ▼                ▼
┌─────────────────────────────────────────────────┐
│           Background Service Worker              │
│              (service-worker.ts)                  │
│                                                   │
│  ・メッセージルーティング（17アクション）            │
│  ・ストレージ永続化（Profiles/Selections/KeyCombo） │
│  ・broadcastSend / broadcastClear 並列実行         │
│  ・resolveKeyCombo（プロファイル→デフォルト→null）    │
│  ・Content Script 動的注入                          │
└───────┬───────────┬─────────────────────────────┘
        │           │
        ▼           ▼
┌───────────┐ ┌─────────────┐
│ injector  │ │registration │
│   .ts     │ │    .ts      │
│           │ │             │
│テキスト注入│ │登録モード    │
│+送信実行  │ │(オーバーレイ │
│+クリア    │ │ +セレクタ   │
│           │ │  生成)      │
└───────────┘ └─────────────┘
```

---

## 4. 成果物一覧

### 4.1 ソースコード

| ファイル | LoC | 役割 |
|---------|-----|------|
| `src/background/service-worker.ts` | 441 | バックグラウンドサービスワーカー |
| `src/content/injector.ts` | 499 | テキスト注入・送信コンテンツスクリプト |
| `src/content/registration.ts` | 358 | 登録モードコンテンツスクリプト |
| `src/content/registration.css` | 90 | 登録UI用CSS |
| `src/shared/constants.ts` | 45 | アクション定数・列挙 |
| `src/shared/selector-generator.ts` | 134 | CSSセレクタ生成・検証 |
| `src/shared/utils.ts` | 56 | UUID生成・URLマッチング・ユーティリティ |
| `src/sidepanel/sidepanel.ts` | 872 | サイドパネルUI |
| `src/sidepanel/sidepanel.css` | 537 | サイドパネルCSS |
| `src/sidepanel/sidepanel.html` | 54 | サイドパネルHTML |
| `src/types/profile.ts` | 40 | Profile/KeyCombo/InputConfig型 |
| `src/types/message.ts` | 103 | メッセージ型定義 |
| `src/types/storage.ts` | 13 | ストレージキー定数 |
| `src/types/index.ts` | 3 | 型エクスポート |
| **合計** | **3,245** | |

### 4.2 テストコード

| ファイル | LoC | テスト数 | カバー範囲 |
|---------|-----|---------|-----------|
| `test/background/service-worker.test.ts` | 472 | 30 | ストレージ操作・ブロードキャスト・メッセージハンドラ |
| `test/shared/selector-generator.test.ts` | 254 | 20 | セレクタ生成・検証・入力種別検出 |
| `test/shared/utils.test.ts` | 150 | 16 | UUID・ドメイン抽出・URLパターン・マッチング |
| `test/content/injector-submit.test.ts` | 129 | 4 | 送信ボタン検出・スコープ・disabled |
| `test/content/injector-paste.test.ts` | 99 | 4 | ペースト注入の分岐ロジック |
| **合計** | **1,104** | **74** | |

### 4.3 メトリクス

| 指標 | 値 |
|------|-----|
| ソースコード合計 | 3,245 LoC |
| テストコード合計 | 1,104 LoC |
| テスト比率 | 34.0% |
| テスト数 | 74件 |
| テスト合格率 | 100% (74/74) |
| TypeScriptファイル数 | 14 (src) + 5 (test) = 19 |

---

## 5. 機能仕様

### 5.1 タブ管理

- 現在ウィンドウのタブ一覧表示
- プロファイルとURLパターンマッチングによる登録状態表示
- 全選択/全解除チェックボックス（マッチ済みプロファイルのみ母数）
- 選択状態の永続化（chrome.storage.local）
- 孤立プロファイル（タブなし）のグレーアウト表示

### 5.2 登録モード

- Content Script注入によるオーバーレイUI
- 入力欄のホバーハイライト + クリック確定
- 送信ボタンの選択（スキップ可能）
- セレクタ自動生成（id → data-testid → aria-label → name → CSSパス）
- contenteditable要素のルート解決（ProseMirror等対応）
- 同一URLパターンの上書き更新

### 5.3 テキスト注入

| 入力種別 | 注入方法 |
|---------|---------|
| textarea / input | Native setter + input/change イベント |
| contenteditable | beforeinput → execCommand → paste → textContent の4段階フォールバック |

### 5.4 送信方法

| モード | 動作 |
|-------|------|
| `enter` | Enterキーイベント発火 |
| `button` | 登録済みボタンセレクタでクリック |
| `auto` | ボタン自動検出 → Enter → KeyCombo のフォールバック |
| `key-combo` | 任意のキーコンビネーション発火 |

### 5.5 送信コマンドカスタマイズ

- **デフォルトキーコンボ**: 全`auto`モードプロファイルに適用
- **プロファイル別キーコンボ**: 個別上書き（`key-combo`モードに変更）
- **リセット**: `auto`モードに戻す
- **優先順位**: プロファイル固有 → デフォルト → null
- **キーキャプチャUI**: 排他制御付き（デフォルト/タブ別の相互排他）

### 5.6 一括操作

- **反映**: テキスト注入のみ（withSubmit=false）
- **送信**: テキスト注入 + 送信実行（withSubmit=true）
- **クリア**: 選択プロファイルの入力欄を空にする
- **二重送信防止**: SendState（READY→SENDING→READY）による排他制御

---

## 6. データモデル

### 6.1 Profile

```typescript
interface Profile {
  profileId: string;          // UUID v4
  label: string;              // 表示ラベル（編集可能）
  urlMatch: UrlMatch;         // URLマッチングパターン
  input: InputConfig;         // 入力欄設定
  submit: SubmitConfig;       // 送信設定
  createdAt: number;          // 作成日時
  updatedAt: number;          // 更新日時
  lastKnownTabId?: number;    // 最後に使用したタブID
}
```

### 6.2 KeyCombo

```typescript
interface KeyCombo {
  key: string;                // キー名（例: "Enter"）
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}
```

### 6.3 ストレージスキーマ

| キー | 型 | 用途 |
|------|-----|------|
| `profiles` | `Record<string, Profile>` | 全プロファイル |
| `selections` | `{ selectedProfileIds: string[] }` | 選択状態 |
| `defaultKeyCombo` | `KeyCombo \| null` | デフォルト送信キー |

---

## 7. メッセージング仕様

### 7.1 Side Panel → Background（17アクション）

| アクション | ペイロード | レスポンス |
|-----------|----------|-----------|
| GET_TABS | - | `{ tabs }` |
| GET_PROFILES | - | `{ profiles }` |
| GET_SELECTIONS | - | `{ selectedProfileIds }` |
| SAVE_SELECTIONS | `{ selectedProfileIds }` | `{ success }` |
| DELETE_PROFILE | `{ profileId }` | `{ success }` |
| START_REGISTRATION | `{ tabId }` | `{ success }` |
| BROADCAST_SEND | `{ text, targetProfileIds, withSubmit }` | `BroadcastSendResponse` |
| BROADCAST_CLEAR | `{ targetProfileIds }` | `BroadcastSendResponse` |
| GET_DEFAULT_KEY_COMBO | - | `{ keyCombo }` |
| SAVE_DEFAULT_KEY_COMBO | `{ keyCombo }` | `{ success }` |
| UPDATE_PROFILE_KEY_COMBO | `{ profileId, keyCombo }` | `{ success }` |
| RESET_PROFILE_KEY_COMBO | `{ profileId }` | `{ success }` |
| UPDATE_PROFILE_LABEL | `{ profileId, label }` | `{ success }` |

### 7.2 Background → Content Script

| アクション | ペイロード |
|-----------|----------|
| INJECT_AND_SEND | `{ text, input, submit, withSubmit }` |
| CLEAR_INPUT | `{ input }` |

### 7.3 Content Script → Background

| アクション | ペイロード |
|-----------|----------|
| REGISTRATION_COMPLETE | `{ url, input, submit, label }` |

---

## 8. 受け入れ基準

| AC | 基準 | 状態 |
|----|------|------|
| AC-1 | Side Panelでタブ一覧表示 | **完了** |
| AC-2 | 複数選択 + 保存 + 復元 | **完了** |
| AC-3 | 登録モードで入力欄・送信ボタン登録 | **完了** |
| AC-4 | 一括反映・送信実行 | **完了** |
| AC-5 | 成功/失敗の集計表示 | **完了** |
| AC-6 | 部分成功の許容 | **完了** |
| AC-7 | 二重送信防止 | **完了** |
| AC-8 | 空テキスト/0件選択で送信不可 | **完了** |
| AC-9 | ビルド成功 + Chrome読み込み | **完了** |
| AC-10 | 全テストパス | **完了** (74/74) |
| AC-11 | 送信コマンドカスタマイズ | **完了** |
| AC-12 | 反映/送信の2ステップ操作 | **完了** |
| AC-13 | 一括クリア | **完了** |
| AC-14 | プロファイルラベル編集 | **完了** |
| AC-15 | IME対応（二重入力防止） | **完了** |

---

## 9. 品質保証

### 9.1 Codex xhigh レビュー（gpt-5.2-codex, reasoning effort: xhigh）

| レビュー観点 | 最終結果 | ラウンド数 |
|-------------|---------|-----------|
| SOW整合性 | **LGTM** | 5 |
| PLAN整合性 | **LGTM** | 5 |
| バグ品質 | **LGTM** | 5 |
| 最終整合性（型/ランタイム/UI） | **LGTM** | 1 |

### 9.2 修正された主要バグ

| # | バグ | 重大度 | 修正内容 |
|---|------|--------|---------|
| 1 | sendToTab withSubmit無視 | High | INJECT_AND_SEND統一 |
| 2 | キーキャプチャリスナー残留 | High | Map管理+cleanup |
| 3 | resolveKeyCombo enterモード上書き | Medium | autoモードのみに限定 |
| 4 | registration sendMessage非await | Medium | async/await+success確認 |
| 5 | contenteditable子要素セレクタ | Medium | ルート要素解決 |
| 6 | refreshTabListリスナーリーク | Medium | 冒頭でcleanup |
| 7 | IME二重入力 | Medium | isComposingチェック |
| 8 | SUBMIT_ONLY未使用残存 | Low | 完全削除 |
| 9 | handleBroadcast再送信可能 | Low | READY状態ガード |

---

## 10. 既知の制限

1. **SPA遅延対応なし**: ページ遷移後のDOM変更に対する自動再検出は未実装
2. **エクスポート/インポートなし**: プロファイルの外部保存機能は未実装
3. **Chrome Web Store未対応**: 公開用メタデータ未整備
4. **クロスウィンドウ非対応**: 現在ウィンドウのタブのみ対象
5. **Shadow DOM非対応**: Shadow Root内の要素は登録・注入不可
