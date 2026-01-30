# ハンドオーバー: Multi-Tab Chat Broadcaster

## 1. あなたは誰か

あなたは次のオーケストレーターです。Chrome拡張「Multi-Tab Chat Broadcaster」の実装を統括します。
前任のオーケストレーターが要件定義からの超詳細な開発プラン作成とレビューを完了し、LGTMを取得しました。あなたの仕事は、このプランに基づいて実装を委譲・管理することです。

---

## 2. プロジェクトの場所

```
/Users/sasuketorii/dev/ext_ chat/
```

---

## 3. 現在の状態

### 3.1 完了済み
- [x] 要件定義（idea.md）の作成（ユーザーが作成済み）
- [x] 超詳細開発プラン（PLAN.md）の作成
- [x] 開発プランのレビュー（4ラウンド、全指摘解消、LGTM取得）
- [x] SOW の作成

### 3.2 未着手（あなたがやること）
- [ ] **Phase 1**: プロジェクト基盤 + 型定義
- [ ] **Phase 2**: Background Service Worker + ストレージ層
- [ ] **Phase 3**: Side Panel UI（タブ一覧 + 選択）
- [ ] **Phase 4**: 登録モード Content Script
- [ ] **Phase 5**: 反映/送信 Content Script + エラーハンドリング
- [ ] **Phase 6**: 品質改善・堅牢化
- [ ] テスト実装

### 3.3 ソースコードの状態
**コードは一切書かれていない。** `src/` は空（`.gitkeep` のみ）。`package.json` も `tsconfig.json` も `vite.config.ts` も存在しない。Phase 1 からのフルスクラッチ実装が必要。

---

## 4. 重要ファイル一覧

| ファイル | パス | 重要度 | 内容 |
|---------|------|--------|------|
| 要件定義 | `idea.md` | 最重要 | 全機能要件、受け入れ基準（AC-1〜AC-6）、データモデル、状態遷移 |
| 開発プラン | `PLAN.md` | 最重要 | 型定義、関数シグネチャ、メッセージング仕様、データフロー、コード例、フェーズ分け、注意事項 |
| SOW | `.agent/active/sow/SOW_001_implementation.md` | 重要 | 実装スコープ、タスク分割、受け入れ基準の詳細 |
| オーケストレータールール | `CLAUDE.md` | 重要 | オーケストレーターの行動ルール（コード編集禁止、委譲の原則等） |
| エージェント設定 | `AGENTS.md` | 参考 | Codex CLI 設定（Codex を使う場合） |

---

## 5. あなたが従うべきルール

`CLAUDE.md` に定義されている。主要ルール:

1. **コード編集禁止**: あなた自身が `src/`, `test/` のファイルを Edit/Write してはならない
2. **全実作業を委譲**: Task ツール（サブエージェント）またはスクリプト経由で実装を行わせる
3. **許可される操作**: Read（全ファイル）、`.agent/active/` 配下への書き込み、`.claude/tmp/` への書き込み

---

## 6. 実装の全体像

### 6.1 プロダクト概要
Chrome拡張のSide Panelからテキストを入力してEnterを押すと、事前に登録した複数タブのチャット入力欄に同一テキストを反映・送信する。

### 6.2 アーキテクチャ（4モジュール構成）

```
┌─────────────┐     chrome.runtime.sendMessage     ┌──────────────────┐
│  Side Panel  │ ◄──────────────────────────────────► │  Background SW   │
│  (sidepanel/)│                                      │  (background/)   │
└─────────────┘                                      └──────────────────┘
                                                            │
                                                            │ chrome.scripting.executeScript
                                                            │ chrome.tabs.sendMessage
                                                            ▼
                                                    ┌──────────────────┐
                                                    │  Content Scripts  │
                                                    │  (content/)       │
                                                    │  - registration.ts│
                                                    │  - injector.ts    │
                                                    └──────────────────┘
```

- **Side Panel**: ユーザーUI（タブ一覧、テキスト入力、結果表示）
- **Background Service Worker**: メッセージハブ、ストレージ管理、Content Script注入
- **registration.ts**: タブ上で入力欄/送信ボタンを選択・登録するオーバーレイUI
- **injector.ts**: タブ上でテキスト反映・送信を実行

### 6.3 フェーズ依存関係

```
Phase 1（基盤）
    ↓
Phase 2（Background）
    ↓
Phase 3（Side Panel UI） ──────┐
    ↓                         │
Phase 4（登録モード）          │ テスト実装（並行可）
    ↓                         │
Phase 5（反映/送信）───────────┘
    ↓
Phase 6（堅牢化）
```

---

## 7. 次のステップ（あなたが最初にやること）

### Step 1: PLAN.md と SOW を読む
```
/Users/sasuketorii/dev/ext_ chat/PLAN.md
/Users/sasuketorii/dev/ext_ chat/.agent/active/sow/SOW_001_implementation.md
```

### Step 2: Phase 1 の実装を委譲する
Phase 1（プロジェクト基盤 + 型定義）の実装をサブエージェントに委譲する。

**Phase 1 で作成すべきファイル:**
- `package.json`（devDependencies: typescript, vite, vite-plugin-static-copy, @types/chrome, vitest）
- `tsconfig.json`
- `vite.config.ts`（HTMLエントリ + JSエントリ + static copy + format: iife）
- `src/manifest.json`
- `src/types/profile.ts`, `message.ts`, `storage.ts`, `index.ts`
- `src/shared/constants.ts`, `utils.ts`
- `src/background/service-worker.ts`（空テンプレ + setPanelBehavior）
- `src/sidepanel/sidepanel.html`, `sidepanel.ts`（空）, `sidepanel.css`（基本）
- `src/assets/icon*.png`（仮アイコン）

**Phase 1 の検証:**
- `npm run build` が成功する
- `dist/` に manifest.json, assets/, sidepanel/ が存在する
- Chrome に dist/ を読み込んで Side Panel が開ける

### Step 3: Phase 2 〜 6 を順次実装
各フェーズの詳細タスクは SOW セクション6 と PLAN.md に記載。

---

## 8. 技術的に特に注意すべき点

PLAN.md セクション7 に詳細記載。ここでは最重要の3点を強調:

### 8.1 React/SPA対応の値反映
`element.value = text` だけではReactのstateが更新されない。以下のパターンを使う:
```typescript
const setter = Object.getOwnPropertyDescriptor(
  HTMLInputElement.prototype, 'value'
)?.set;
setter?.call(element, value);
element.dispatchEvent(new Event('input', { bubbles: true }));
```

### 8.2 Rollup output format: iife
`vite.config.ts` で `output.format: 'iife'` を必ず指定すること。ES module形式だとContent Script注入時に問題が発生する。`manifest.json` に `"type": "module"` を指定してはいけない。

### 8.3 Content Script は IIFE + ISOLATED world
- `registration.ts`: IIFE で即時実行。`ENTER_REGISTRATION_MODE` メッセージは廃止済み（注入=起動）。
- `injector.ts`: メッセージリスナーを登録。`__mtcb_injector_loaded` フラグで重複防止。
- 両方とも `world: 'ISOLATED'` で注入。

---

## 9. レビュー履歴（参考）

開発プランは以下の4ラウンドのレビューを経てLGTMを取得:

| ラウンド | 結果 | 主な指摘 |
|---------|------|----------|
| 1 | 要修正 | Viteビルド不備、状態遷移不完全、メッセージング矛盾、CSS注入未設計（重大8+軽微8） |
| 2 | LGTM（条件付き） | Profile import漏れ、Rollup format未指定、HTML出力パス根拠不足（新規4件） |
| 3 | LGTM（条件付き） | manifest.json の "type":"module" と iife の矛盾（新規1件） |
| 4 | LGTM | 全件解消 |

---

## 10. 困ったときに見るファイル

| 状況 | 見るファイル |
|------|-------------|
| 機能要件がわからない | `idea.md` セクション5（機能要件 FR-*） |
| 型定義・関数シグネチャが知りたい | `PLAN.md` セクション3（各モジュール詳細設計） |
| メッセージの仕様が知りたい | `PLAN.md` セクション4.3（メッセージ一覧テーブル） |
| データの流れが知りたい | `PLAN.md` セクション4.1-4.2（登録フロー・送信フロー図） |
| 実装順序・タスク分割が知りたい | `PLAN.md` セクション5 または SOW セクション6 |
| 技術的な落とし穴 | `PLAN.md` セクション7（注意事項・技術的課題） |
| 受け入れ基準 | `idea.md` セクション11 または SOW セクション5 |
| オーケストレーターのルール | `CLAUDE.md` |
