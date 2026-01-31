# 開発レポート: Multi-Tab Chat Broadcaster

**プロジェクト:** multi-tab-chat-broadcaster v1.0.0
**期間:** 2026-01-30 〜 2026-01-31
**ステータス:** 完了

---

## 1. エグゼクティブサマリー

Chrome拡張「Multi-Tab Chat Broadcaster」の全機能実装を完了した。
複数のチャットサービス（ChatGPT、Claude、Gemini、Kimi等）のタブに対し、
Side Panelから一括でテキスト反映・送信を行う拡張機能である。

**最終成果:**
- ソースコード 3,245 LoC（TypeScript 14ファイル）
- テストコード 1,104 LoC（74テスト、全パス）
- Codex xhigh（gpt-5.2-codex）による4観点レビューで全LGTM取得
- 6フェーズ + 追加機能の全実装完了

---

## 2. 実装サマリー

### 2.1 フェーズ別進捗

| フェーズ | 内容 | 状態 |
|---------|------|------|
| Phase 1 | プロジェクト基盤 + 型定義 | 完了 |
| Phase 2 | Background Service Worker | 完了 |
| Phase 3 | Side Panel UI | 完了 |
| Phase 4 | 登録モード Content Script | 完了 |
| Phase 5 | 反映/送信 + エラーハンドリング | 完了 |
| Phase 6 | 品質改善・堅牢化 | 完了 |
| 追加A | 送信コマンドカスタマイズ | 完了 |
| 追加B | 反映/送信2ステップUI | 完了 |
| 追加C | 一括クリア | 完了 |
| 追加D | UI品質改善（色・レイアウト・IME） | 完了 |

### 2.2 コードメトリクス

```
ソースコード内訳:
  Background      :   441 LoC  (13.6%)
  Content Scripts  :   947 LoC  (29.2%)  ← injector(499) + registration(358) + CSS(90)
  Side Panel       : 1,463 LoC  (45.1%)  ← TS(872) + CSS(537) + HTML(54)
  Types            :   159 LoC  ( 4.9%)
  Shared           :   235 LoC  ( 7.2%)
  ─────────────────────────────────────
  合計             : 3,245 LoC  (100%)

テストコード内訳:
  service-worker   :   472 LoC  (30テスト)
  selector-gen     :   254 LoC  (20テスト)
  utils            :   150 LoC  (16テスト)
  injector-submit  :   129 LoC  ( 4テスト)
  injector-paste   :    99 LoC  ( 4テスト)
  ─────────────────────────────────────
  合計             : 1,104 LoC  (74テスト)
```

---

## 3. 開発プロセス

### 3.1 役割分担

| 役割 | 担当 | ツール |
|------|------|-------|
| Orchestrator | Claude Code (Opus 4.5) | 統括・委譲・品質管理 |
| Coder | Claude Code Task (Opus) | 実装・修正 |
| Reviewer | Codex CLI (gpt-5.2-codex) | xhigh reasoning でレビュー |

### 3.2 レビューサイクル

計 **5ラウンド** の Coder→Reviewer サイクルを実施。

```
Round 1: 初期実装 → SOW/PLAN/バグ品質レビュー → 5件修正
Round 2: 修正適用 → 再レビュー → 3件修正
Round 3: 修正適用 → 再レビュー → 6件修正
Round 4: 修正適用 → 再レビュー → 3件修正（入力型拡張含む）
Round 5: 修正適用 → 最終レビュー → 全3観点 LGTM
```

追加で最終整合性レビュー（6観点）を実施し LGTM を取得。

### 3.3 レビュー観点

**標準3観点（毎ラウンド）:**
1. **SOW整合性**: 要件定義との乖離チェック
2. **PLAN整合性**: 設計仕様との乖離チェック
3. **バグ品質**: ランタイムバグ・リスク検出

**最終整合性（1回）:**
1. 型定義/ランタイム整合性
2. アクション定数網羅性
3. ストレージスキーマ整合性
4. UI状態一貫性
5. 二重注入防止
6. エラーハンドリング網羅性

---

## 4. 主要な技術的判断

### 4.1 INJECT_AND_SEND 統一

**問題:** 当初 `INJECT_AND_SEND`（テキスト注入+送信）と `SUBMIT_ONLY`（送信のみ）を分離していたが、`withSubmit` フラグとの二重管理が発生。

**判断:** `INJECT_AND_SEND` に統一し、`withSubmit` パラメータで送信有無を制御。`SUBMIT_ONLY` は完全削除。

### 4.2 適応型Auto送信

**問題:** チャットサービスごとに送信方法が異なる（Enter、ボタン、Cmd+Enter等）。

**判断:** `auto` モードで多段フォールバックを実装:
1. 登録済みボタンセレクタ → クリック
2. ボタン自動検出（form/dialog/main/section スコープ内） → クリック
3. Enterキー発火
4. デフォルト/プロファイル別 KeyCombo 発火

### 4.3 contenteditable 4段階フォールバック

**問題:** ProseMirror、Slate、TipTap等のリッチエディタでは `textContent` 直接書き込みが効かない。

**判断:** 以下の順序でフォールバック:
1. `beforeinput` イベント（InputEvent）
2. `document.execCommand('insertText')`
3. `paste` イベント（ClipboardEvent）
4. `textContent` 直接書き込み

### 4.4 キーキャプチャ排他制御

**問題:** デフォルトキーキャプチャとタブ別キーキャプチャが同時にアクティブになると競合。

**判断:** `Map<string, handler>` でタブ別ハンドラを管理し、デフォルト/タブ別の起動時に相互のキャプチャを解除。`renderTabList` 冒頭で全タブ別キャプチャをクリーンアップ。

### 4.5 resolveKeyCombo の適用範囲

**問題:** デフォルトキーコンボが `enter` や `button` モードのプロファイルにまで適用されていた。

**判断:** `auto` モードのプロファイルのみにデフォルトキーコンボを適用。`enter`、`button`、`key-combo` は明示設定なのでそのまま使用。

---

## 5. UI仕様

### 5.1 レイアウト構成

```
┌─────────────────────────────┐
│ Multi-Tab Chat Broadcaster  │  ← ヘッダー
│                    [更新]   │
├─────────────────────────────┤
│ 送信キー: (未設定)  [変更]  │  ← デフォルトキー設定
├─────────────────────────────┤
│ ☑ 全選択                    │
│ ┌─────────────────────────┐ │
│ │ ☑ ChatGPT    [registered]│ │  ← タブ行
│ │   chatgpt.com            │ │
│ │   Key: Ctrl+Enter [変更] │ │  ← キー設定サブ行
│ │         [リセット]       │ │
│ └─────────────────────────┘ │
│ ┌─────────────────────────┐ │
│ │ ☐ Google     [未登録]   │ │
│ │   google.com   [登録]   │ │
│ └─────────────────────────┘ │
├─────────────────────────────┤
│ ┌─────────────────────────┐ │
│ │ メッセージを入力...      │ │  ← テキスト入力
│ │                         │ │
│ └─────────────────────────┘ │
│ [クリア]  [反映]  [送信]    │  ← アクションボタン
├─────────────────────────────┤
│ 送信結果: 3/3 成功          │  ← ステータス
└─────────────────────────────┘
```

### 5.2 ボタンカラー

| ボタン | 背景色 | 文字色 |
|--------|--------|--------|
| クリア | white (hover: #ffebee) | #d32f2f |
| 反映 | #e0e0e0 (hover: #d0d0d0) | #333 |
| 送信 | #007FFF (hover: #0066CC) | #fff |

### 5.3 キーキャプチャUI（タブ別）

```
┌──────────────────────────────────┐
│  Key: (未設定)         [変更]    │  ← 通常表示
├──────────────────────────────────┤
│  [キーを押してください] [変更を確定]│ ← キャプチャモード
└──────────────────────────────────┘
```

---

## 6. テスト結果

```
Test Files  5 passed (5)
     Tests  74 passed (74)
  Start at  12:45:13
  Duration  650ms
```

### 6.1 テスト内訳

**service-worker.test.ts (30テスト):**
- ストレージ CRUD 操作（Profile/Selection）
- 登録完了ハンドラ（新規・上書き）
- ブロードキャスト送信（全成功・部分失敗・権限外URL・注入失敗）
- Side Panel 設定・メッセージハンドラ登録

**selector-generator.test.ts (20テスト):**
- 安定属性セレクタ（id/data-testid/aria-label/name）
- CSSパス生成（直接子・深いネスト・祖先idアンカー）
- セレクタ優先順位
- 入力種別検出（textarea/input/contenteditable/unknown）
- セレクタ検証（マッチ・不一致・複数マッチ・expectedElement）

**utils.test.ts (16テスト):**
- UUID v4 生成・形式検証
- ドメイン抽出
- URLパターン生成
- ラベル生成
- URLマッチング（prefix/glob）

**injector-submit.test.ts (4テスト):**
- 送信ボタン検出（form内有効ボタン）
- スコープ外ボタン除外
- disabledボタン除外
- aria-disabledボタン除外

**injector-paste.test.ts (4テスト):**
- preventDefault成功パス
- textContent変更成功パス
- 効果なしパス
- 例外パス

---

## 7. 発見されたバグと修正一覧

| # | 発見ラウンド | 重大度 | 概要 | 修正方法 |
|---|------------|--------|------|---------|
| 1 | Round 1 | High | sendToTab が withSubmit=true で text を無視 | INJECT_AND_SEND 統一 |
| 2 | Round 3 | High | キーキャプチャリスナーが残留しメモリリーク | Map管理+cleanupAll |
| 3 | Round 2 | Medium | resolveKeyCombo が enter モードも上書き | auto モードのみ適用 |
| 4 | Round 4 | Medium | registration sendMessage が非 await | async/await 化 |
| 5 | Round 2 | Medium | contenteditable 子要素のセレクタ保存 | ルート要素に解決 |
| 6 | Round 3 | Medium | refreshTabList でリスナーリーク | 冒頭で cleanup |
| 7 | UI修正 | Medium | 日本語 IME 二重入力 | isComposing チェック |
| 8 | Round 3 | Medium | handleBroadcast 送信中に再送信可能 | READY 状態ガード |
| 9 | Round 2 | Medium | updateSelectAllCheckbox 母数不正 | matchedIds のみ |
| 10 | Round 4 | Low | SUBMIT_ONLY 未使用残存 | 完全削除 |
| 11 | Round 1 | Low | verifySelector の target 引数不足 | 第2引数追加 |
| 12 | Round 2 | Low | テキスト空判定で trim 未使用 | trim() 追加（判定のみ） |

---

## 8. 対応チャットサービス（動作確認済み）

| サービス | URL | 入力方式 | 送信方式 | 備考 |
|---------|-----|---------|---------|------|
| ChatGPT | chatgpt.com | contenteditable (ProseMirror) | ボタン | auto検出可 |
| Claude | claude.ai | contenteditable | ボタン | auto検出可 |
| Gemini | gemini.google.com | contenteditable | ボタン | - |
| Kimi | kimi.com | contenteditable | ボタン | ペースト遅延対応 |
| Grok | x.com/i/grok | textarea | Enter | - |

※ 登録モードで任意のWebチャットサービスに対応可能

---

## 9. 今後の拡張候補

| 優先度 | 機能 | 概要 |
|--------|------|------|
| High | SPA遅延対応 | MutationObserverでDOM変更検出・セレクタ再解決 |
| Medium | プロファイルエクスポート/インポート | JSON形式で設定の共有・バックアップ |
| Medium | クロスウィンドウ対応 | 全ウィンドウのタブを対象に拡張 |
| Low | Shadow DOM対応 | open Shadow Root内の要素検出 |
| Low | Chrome Web Store公開 | メタデータ・スクリーンショット・説明文整備 |

---

## 10. 結論

全6フェーズ + 追加機能4件の実装を完了し、Codex xhigh（gpt-5.2-codex）による
4観点レビューで全LGTM を取得した。74件の自動テストが全パスし、
12件のバグを発見・修正した。

プロダクトは実用レベルに到達しており、主要なチャットサービス
（ChatGPT, Claude, Gemini, Kimi, Grok）での動作を確認済みである。
