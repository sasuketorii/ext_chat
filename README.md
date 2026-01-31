<div align="center">

<!-- ヒーローバナー -->
<img src="docs/assets/hero-banner.png" alt="Multi-Tab Chat Broadcaster — サイドパネルから複数のAIチャットタブに同時送信している様子" width="800" />

<br />
<br />

# 📡 Multi-Tab Chat Broadcaster

### **一度入力。全タブに送信。一瞬で。**

ブラウザを、AIチャットボットとメッセージングプラットフォームの放送局に変えるChrome拡張機能。

<br />

[![Chrome Extension](https://img.shields.io/badge/Chrome-Manifest_V3-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](#-はじめかた)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](#-ライセンス)
[![Zero Dependencies](https://img.shields.io/badge/Runtime_Deps-0-ff69b4?style=for-the-badge)]()

<br />

**すべてのAIに、同時に話しかけられるとしたら？**

<br />

[クイックデモ](#-クイックデモ) · [機能紹介](#-この拡張機能が違う理由) · [はじめかた](#-はじめかた) · [対応プラットフォーム](#-対応プラットフォーム) · [開発](#%EF%B8%8F-開発)

</div>

---

<!-- 目次 -->
<details>
<summary><strong>📑 目次</strong></summary>

<br />

- [🎬 クイックデモ](#-クイックデモ)
- [数字で見る](#-数字で見る)
- [😩 こんな経験ありませんか？](#-こんな経験ありませんか)
- [💡 ソリューション](#-ソリューション)
- [⚔️ AI バトルアリーナ](#%EF%B8%8F-ai-バトルアリーナ)
- [📢 コミュニティ一斉配信](#-コミュニティ一斉配信)
- [✨ この拡張機能が違う理由](#-この拡張機能が違う理由)
- [🌐 対応プラットフォーム](#-対応プラットフォーム)
- [📸 スクリーンショット](#-スクリーンショット)
- [🚀 はじめかた](#-はじめかた)
- [⌨️ キーボードショートカット](#%EF%B8%8F-キーボードショートカット)
- [🤖 AIが作り、AIがレビューし、人間が使う](#-aiが作りaiがレビューし人間が使う)
- [🛠️ 開発](#%EF%B8%8F-開発)
- [🗺️ ロードマップ](#%EF%B8%8F-ロードマップ)
- [❓ よくある質問](#-よくある質問)
- [👥 コントリビューター](#-コントリビューター)
- [📄 ライセンス](#-ライセンス)

</details>

---

## 🎬 クイックデモ

<div align="center">

<!-- デモGIFプレースホルダー -->
<img src="docs/assets/demo.gif" alt="デモ: サイドパネルにメッセージを入力し、ChatGPT・Claude・Geminiの3タブに同時送信。各AIが異なる回答を返す様子" width="720" />

<br />
<br />

> *サイドパネルでメッセージを入力 → 登録済みの全タブに一斉送信 → 各AIが同時に回答開始*

</div>

> [!TIP]
> **3ステップですぐ体験できます** — [はじめかた](#-はじめかた) からインストール。

---

## 📊 数字で見る

<br />

<table align="center">
<tr>
<td align="center" width="200">
<br />
<h1>7+</h1>
<b>AIプラットフォーム</b><br />
対応済み
<br /><br />
</td>
<td align="center" width="200">
<br />
<h1>0</h1>
<b>ランタイム依存</b><br />
Pure TypeScript
<br /><br />
</td>
<td align="center" width="200">
<br />
<h1>⚡</h1>
<b>並列同時送信</b><br />
Promise.all
<br /><br />
</td>
<td align="center" width="200">
<br />
<h1>3</h1>
<b>ステップ</b><br />
で使い始められる
<br /><br />
</td>
</tr>
</table>

<br />

---

## 😩 こんな経験ありませんか？

AIモデルを比較したい。ChatGPT、Claude、Gemini、Grok、Qwenをそれぞれ別タブで開く。そして同じプロンプトを入力する。5回。コピー。ペースト。タブ切り替え。ペースト。タブ切り替え。ペースト。

あるいは、Slack、Discord、LINEでコミュニティを運営している。同じお知らせを5つのプラットフォームに投稿。5回コピペ。そして*必ずどこか1つ投稿し忘れる*。

**これ、バカバカしくないですか？ 20個タブが開いてるブラウザを、もっと賢く使いましょう。**

<br />

<table align="center">
<tr>
<th width="400" align="center">😓 Before（コピペ地獄）</th>
<th width="80" align="center"></th>
<th width="400" align="center">🚀 After（ブロードキャスト）</th>
</tr>
<tr>
<td>

```
1. ChatGPTタブを開く
2. プロンプトを入力
3. Claudeタブに切り替え
4. コピーして貼り付け
5. Geminiタブに切り替え
6. コピーして貼り付け
7. Grokタブに切り替え
8. コピーして貼り付け
  ...永遠に続く 😵
```

</td>
<td align="center"><h2>→</h2></td>
<td>

```
1. サイドパネルに入力
2. 送信ボタンを押す
3.（以上）



   ✨ 全タブに同時送信完了 ✨



```

</td>
</tr>
</table>

<br />

> [!IMPORTANT]
> **時間の節約だけではありません。** 全く同じプロンプトを全AIに送ることで、公平な比較が可能になります。手動コピペでは微妙な差異が生まれがちです。

---

## 💡 ソリューション

<div align="center">

Multi-Tab Chat Broadcasterは、**サイドパネルで1つのメッセージを書いて、選択した全タブに同時発射する**Chrome拡張機能です。

**ワンクリック。全タブ。完了。**

</div>

<br />

```mermaid
flowchart LR
    A["✏️ サイドパネルで入力"] --> B{"📡 ブロードキャスト"}
    B --> C["ChatGPT"]
    B --> D["Claude"]
    B --> E["Gemini"]
    B --> F["Grok"]
    B --> G["Qwen"]
    B --> H["その他..."]

    style A fill:#4285F4,stroke:#333,color:#fff
    style B fill:#EA4335,stroke:#333,color:#fff
    style C fill:#10A37F,stroke:#333,color:#fff
    style D fill:#cc785c,stroke:#333,color:#fff
    style E fill:#8E75B2,stroke:#333,color:#fff
    style F fill:#1DA1F2,stroke:#333,color:#fff
    style G fill:#7C3AED,stroke:#333,color:#fff
    style H fill:#666,stroke:#333,color:#fff
```

---

## ⚔️ AI バトルアリーナ

最前線のAIモデルをリアルタイムで対決させよう。開いているすべてのAIチャットに全く同じプロンプトを送信して、回答を競わせる。

<div align="center">

```
╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║                       ⚔️  A I   B A T T L E   A R E N A  ⚔️                ║
║                                                                              ║
╠══════════════════════════════════════════════════════════════════════════════╣
║                                                                              ║
║    ┌──────────────────────────────────────────────────────┐                  ║
║    │              📝 SIDE PANEL（入力は1回だけ）          │                  ║
║    │                                                      │                  ║
║    │   「Rustでフィボナッチ数列を実装して。                │                  ║
║    │    メモ化も含めて。」                                 │                  ║
║    │                                                      │                  ║
║    │                  [ 🚀 全タブに送信 ]                  │                  ║
║    └────────────────────────┬─────────────────────────────┘                  ║
║                             │                                                ║
║              ┌──────────────┼──────────┬──────────┐                          ║
║              │              │          │          │                           ║
║              ▼              ▼          ▼          ▼                           ║
║    ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐          ║
║    │   ChatGPT   │ │    Claude   │ │   Gemini    │ │    Grok     │          ║
║    │             │ │             │ │             │ │             │          ║
║    │  「HashMap  │ │  「再帰と   │ │  「iterato  │ │  「match式  │          ║
║    │   を使った  │ │   クロージ  │ │   rパター   │ │   で分岐…」 │          ║
║    │   実装…」   │ │   ャで…」   │ │   ン…」     │ │             │          ║
║    └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘          ║
║                                                                              ║
║    📊 結果を横に並べて比較 → ベストな回答を選択                             ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝
```

</div>

**こんな人に最適：**

<table align="center">
<tr>
<td width="60" align="center">🔬</td>
<td><b>プロンプトエンジニア</b> — モデル横断のA/Bテストを一瞬で</td>
</tr>
<tr>
<td align="center">🏗️</td>
<td><b>開発者</b> — コード生成、デバッグ支援、アーキテクチャ相談をベンチマーク</td>
</tr>
<tr>
<td align="center">✍️</td>
<td><b>ライター</b> — どのAIが自分の文体・トーンに合うか見極める</td>
</tr>
<tr>
<td align="center">🎓</td>
<td><b>研究者</b> — 面倒なし、体系的なLLM評価</td>
</tr>
</table>

---

## 📢 コミュニティ一斉配信

1つのメッセージ。全プラットフォーム。「Discordに投稿し忘れた」はもう終わり。

```mermaid
flowchart LR
    M["📝 お知らせ作成"] --> B{"📡 一斉配信"}
    B --> S["💬 Slack"]
    B --> D["🎮 Discord"]
    B --> L["💚 LINE"]
    B --> T["📱 Telegram"]

    style M fill:#FBBC04,stroke:#333,color:#333
    style B fill:#EA4335,stroke:#333,color:#fff
    style S fill:#4A154B,stroke:#333,color:#fff
    style D fill:#5865F2,stroke:#333,color:#fff
    style L fill:#06C755,stroke:#333,color:#fff
    style T fill:#26A5E4,stroke:#333,color:#fff
```

**こんな人に最適：**

<table align="center">
<tr>
<td width="60" align="center">👥</td>
<td><b>コミュニティマネージャー</b> — Slack、Discord、LINE、Webチャットにワンクリックで配信</td>
</tr>
<tr>
<td align="center">📣</td>
<td><b>マーケター</b> — 複数チャネルへ漏れなくメッセージ配信</td>
</tr>
<tr>
<td align="center">🏢</td>
<td><b>チームリーダー</b> — 複数ワークスペースのお知らせを同期</td>
</tr>
<tr>
<td align="center">🎪</td>
<td><b>イベント主催者</b> — すべてのコミュニティプラットフォームを同時にコーディネート</td>
</tr>
</table>

---

## ✨ この拡張機能が違う理由

<table align="center">
<tr>
<td align="center" width="300">
<br />
<h3>🎯 ビジュアル登録</h3>
ページ上の入力欄をクリックするだけ。<br />
CSSセレクタの知識不要。<br />
ID → data-testid → aria-label →<br />
name → CSSパスの自動フォールバック。
<br /><br />
</td>
<td align="center" width="300">
<br />
<h3>🧠 全フレームワーク対応</h3>
React / Vue / Svelte / ProseMirror /<br />
Tiptap / Slate / Draft.js / 素のHTML。<br />
<b>全部動きます。</b><br />
ネイティブsetter + execCommand。
<br /><br />
</td>
<td align="center" width="300">
<br />
<h3>⌨️ 柔軟な送信方法</h3>
自動検出 / Enterキー /<br />
ボタンクリック / カスタムキーコンボ。<br />
Cmd+Enter、Ctrl+Shift+S…<br />
<b>サイトごとに設定可能。</b>
<br /><br />
</td>
</tr>
<tr>
<td align="center" width="300">
<br />
<h3>🌐 一度登録、ずっと有効</h3>
globベースのURLパターンマッチ。<br />
<code>chat.openai.com/*</code> を一度登録すれば<br />
すべてのChatGPT会話で有効。<br />
登録時のページだけではない。
<br /><br />
</td>
<td align="center" width="300">
<br />
<h3>⚡ 真の並列送信</h3>
<code>Promise.all</code> で全タブ同時発射。<br />
順次タブ切り替えなし。<br />
ウォーターフォール遅延なし。<br />
<b>ほぼ同じ瞬間に全到達。</b>
<br /><br />
</td>
<td align="center" width="300">
<br />
<h3>🏷️ 自分好みにカスタマイズ</h3>
登録済みタブの名前を自由に変更。<br />
インラインでラベル編集。<br />
クリックして、入力して、完了。<br />
<b>あなたのワークフローに合わせる。</b>
<br /><br />
</td>
</tr>
</table>

---

## 🌐 対応プラットフォーム

<details open>
<summary><strong>🤖 AIチャットボット</strong></summary>

| プラットフォーム | 入力方式 | 送信方式 | ステータス |
|:---|:---:|:---:|:---:|
| **ChatGPT** | `contenteditable` | Auto | ✅ 動作確認済 |
| **Claude** | `contenteditable` | Button | ✅ 動作確認済 |
| **Gemini** | `contenteditable` | Auto | ✅ 動作確認済 |
| **Grok** | `textarea` | Auto | ✅ 動作確認済 |
| **Qwen** | `textarea` | Auto | ✅ 動作確認済 |
| **DeepSeek** | `textarea` | Auto | ✅ 動作確認済 |
| **Perplexity** | `textarea` | Auto | ✅ 動作確認済 |

</details>

<details open>
<summary><strong>💬 メッセージング</strong></summary>

| プラットフォーム | 入力方式 | 送信方式 | ステータス |
|:---|:---:|:---:|:---:|
| **Slack** | `contenteditable` | Cmd+Enter | ✅ 動作確認済 |
| **Discord** | `contenteditable` | Enter | ✅ 動作確認済 |
| **LINE** (Web版) | `contenteditable` | Enter | ✅ 動作確認済 |
| **Telegram** (Web版) | `contenteditable` | Enter | ✅ 動作確認済 |
| **Microsoft Teams** (Web版) | `contenteditable` | Enter | ✅ 動作確認済 |

</details>

<details>
<summary><strong>🔧 その他</strong></summary>

| 対象 | 説明 |
|:---|:---|
| `<textarea>` 全般 | 標準的なテキストエリア |
| `<input>` 全般 | テキスト入力フィールド |
| `contenteditable` 全般 | リッチテキストエディタ |
| ProseMirror / Tiptap / Slate | モダンなリッチテキストフレームワーク |
| Draft.js | React ベースのエディタ |
| **任意のWebサイト** | 入力欄があるページなら手動登録可能 |

</details>

> [!NOTE]
> **Webページ上にテキスト入力欄があれば、動きます。** 上記以外のサービスでもビジュアル登録で対応可能です。

---

## 📸 スクリーンショット

<div align="center">

<table>
<tr>
<td align="center">
<strong>サイドパネル UI</strong><br /><br />
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshot-sidepanel-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/screenshot-sidepanel-light.png">
  <img src="docs/assets/screenshot-sidepanel-light.png" alt="サイドパネルUI" width="280" height="480" />
</picture>
<br /><br />
<em>常時表示のサイドパネルから<br />メッセージを入力・送信</em>
</td>
<td align="center">
<strong>登録モード</strong><br /><br />
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshot-registration-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/screenshot-registration-light.png">
  <img src="docs/assets/screenshot-registration-light.png" alt="登録モード" width="280" height="480" />
</picture>
<br /><br />
<em>入力欄をクリックして<br />ビジュアルに要素を選択</em>
</td>
<td align="center">
<strong>ブロードキャスト結果</strong><br /><br />
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshot-broadcast-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/screenshot-broadcast-light.png">
  <img src="docs/assets/screenshot-broadcast-light.png" alt="ブロードキャスト結果" width="280" height="480" />
</picture>
<br /><br />
<em>全タブに同時送信完了<br />成功/失敗を即座に確認</em>
</td>
</tr>
</table>

</div>

> [!NOTE]
> スクリーンショットは準備中です。`docs/assets/` に画像を追加してください。

---

## 🚀 はじめかた

<table align="center">
<tr>
<td align="center" width="280">
<br />
<h1>①</h1>
<h3>ビルドする</h3>

```bash
git clone https://github.com/nicekid1/multi-tab-chat-broadcaster.git
cd multi-tab-chat-broadcaster
npm install && npm run build
```

<br />
</td>
<td align="center" width="280">
<br />
<h1>②</h1>
<h3>Chrome に読み込む</h3>

`chrome://extensions` を開く<br />
↓<br />
**デベロッパーモード** ON<br />
↓<br />
**パッケージ化されていない<br />拡張機能を読み込む**<br />
↓<br />
`dist/` フォルダを選択

<br />
</td>
<td align="center" width="280">
<br />
<h1>③</h1>
<h3>ブロードキャスト開始</h3>

拡張機能アイコンをクリック<br />
↓<br />
**サイドパネル**が開く<br />
↓<br />
各タブで**登録**<br />
↓<br />
メッセージ入力 → **送信** 🚀

<br />
</td>
</tr>
</table>

<br />

> [!TIP]
> **ヒント:** サイドパネルで `Cmd+Enter`（Mac）または `Ctrl+Enter`（Win/Linux）を使うと素早く送信できます。

---

## ⌨️ キーボードショートカット

<table align="center">
<tr>
<th align="center" width="250">ショートカット</th>
<th align="center" width="300">動作</th>
<th align="center" width="150">場所</th>
</tr>
<tr>
<td align="center"><kbd>Cmd</kbd> / <kbd>Ctrl</kbd> + <kbd>Enter</kbd></td>
<td>メッセージをブロードキャスト送信</td>
<td align="center">サイドパネル</td>
</tr>
<tr>
<td align="center"><kbd>Escape</kbd></td>
<td>登録モードをキャンセル</td>
<td align="center">登録中</td>
</tr>
</table>

> [!TIP]
> ショートカットは `chrome://extensions/shortcuts` でカスタマイズ可能です。

---

## 🔧 対応環境

| 要件 | バージョン |
|:---|:---|
| Google Chrome | 116+ [^1] |
| Node.js | 18+ |
| npm | 9+ |
| OS | Windows / macOS / Linux |

[^1]: Chrome 116 以降で `Side Panel API` が安定版として利用可能。Chromiumベースのブラウザ（Edge, Brave, Arc 等）でも動作します。

---

## 🤖 AIが作り、AIがレビューし、人間が使う

この拡張機能は、異なるAIモデルを組み合わせた敵対的コードレビューパイプラインで構築されました。

<br />

<table align="center">
<tr>
<td align="center" width="300">
<br />
<h3>🧠 Claude Opus 4.5</h3>
<b>Anthropic — Coder</b><br /><br />
設計 / 実装 / テスト作成<br />
すべてのTypeScriptコードを記述
<br /><br />
</td>
<td align="center" width="100">
<h2>⇄</h2>
反復
</td>
<td align="center" width="300">
<br />
<h3>🔍 Codex gpt-5.2</h3>
<b>OpenAI — Reviewer</b><br /><br />
最高推論努力(xhigh)でレビュー<br />
安全性 / パフォーマンス / 一貫性
<br /><br />
</td>
</tr>
</table>

<br />

```mermaid
flowchart TD
    subgraph "🧠 Coder"
        A["Claude Opus 4.5"] -->|"TypeScript 実装"| B["ソースコード"]
    end

    subgraph "🔍 Reviewer"
        B -->|"コードレビュー依頼"| C["Codex gpt-5.2"]
        C -->|"安全性・パフォーマンス・一貫性"| D{"品質ゲート"}
    end

    D -->|"❌ 指摘あり"| E["修正プロンプト生成"]
    E -->|"フィードバック"| A

    D -->|"✅ 合格"| F["🎉 品質保証済みコード"]

    style A fill:#cc785c,stroke:#333,color:#fff
    style C fill:#412991,stroke:#333,color:#fff
    style D fill:#FBBC04,stroke:#333,color:#333
    style F fill:#34A853,stroke:#333,color:#fff
```

Claudeが実装 → Codexが最高レベルの厳格さでレビュー → Claudeが全指摘を修正 → Codexが再レビュー → 品質ゲートを通過するまで繰り返し。異なる学習データ、異なるバイアス、異なる盲点 — だからこそ、片方が見逃すバグを、もう片方が見つけます。

> **AIがAIをレビューする。コードはそれによって、より良くなる。**

---

## 🛠️ 開発

```bash
npm run dev     # ウォッチモード — ファイル変更時に自動再ビルド
npm run build   # 本番ビルド（dist/に出力）
npm run test    # テストスイート実行（Vitest）
```

**技術スタック:** TypeScript 5.4 · Vite 5.4 · Vitest 2.0 · Chrome Manifest V3 · ランタイム依存関係ゼロ

<details>
<summary><strong>📁 アーキテクチャ詳細</strong></summary>

<br />

```mermaid
graph TB
    subgraph "Chrome Extension（Manifest V3）"
        SP["🖥️ Side Panel<br/>sidepanel.ts"]
        SW["⚙️ Service Worker<br/>service-worker.ts"]
        CS["📄 Content Script<br/>injector.ts + registration.ts"]
    end

    SP <-->|"chrome.runtime<br/>.sendMessage"| SW
    SW <-->|"chrome.tabs<br/>.sendMessage"| CS
    CS <-->|"DOM 操作"| WEB["🌐 Web ページ"]

    style SP fill:#4285F4,stroke:#333,color:#fff
    style SW fill:#EA4335,stroke:#333,color:#fff
    style CS fill:#FBBC04,stroke:#333,color:#333
    style WEB fill:#34A853,stroke:#333,color:#fff
```

### プロジェクト構成

```
src/
├── manifest.json              # Chrome Extension Manifest V3
├── assets/                    # 拡張機能アイコン (16, 48, 128)
├── background/
│   └── service-worker.ts      # メッセージルーティング、ストレージ、スクリプト注入
├── content/
│   ├── injector.ts            # テキスト注入 + フォーム送信
│   └── registration.ts        # ビジュアルなクリック選択要素ピッカー
├── shared/
│   ├── constants.ts           # アクション型、状態列挙
│   ├── selector-generator.ts  # マルチ戦略CSSセレクタ生成
│   └── utils.ts               # URLパターンマッチング、ラベル生成
├── sidepanel/
│   ├── sidepanel.html         # サイドパネルのマークアップ
│   ├── sidepanel.css          # スタイル
│   └── sidepanel.ts           # UIロジック、メッセージ作成
└── types/
    ├── message.ts             # メッセージ型定義
    ├── profile.ts             # Profile, InputConfig, SubmitConfig, KeyCombo
    └── storage.ts             # ストレージキー定数
```

### 主要な技術的判断

| 課題 | 解決策 |
|:---|:---|
| Reactが`value`プロパティを上書き | `Object.getOwnPropertyDescriptor` で `HTMLInputElement.prototype.value` のネイティブsetterを使用 |
| ProseMirror/Tiptapの入力処理 | `beforeinput`イベント → `execCommand` → クリップボードペースト → 直接DOM操作 |
| SPAの遅延レンダリング | `MutationObserver` + タイムアウトで要素出現を待機 |
| セレクタの安定性 | 優先チェーン: `#id` > `[data-testid]` > `[aria-label]` > `[name]` > CSSパス |
| 送信ボタンが未有効化 | `disabled`/`aria-disabled`属性の `MutationObserver` 監視 |

### 権限

| 権限 | 必要な理由 |
|:---|:---|
| `sidePanel` | メインUIがChromeのサイドパネルに存在 |
| `tabs` | 開いているタブを取得し、登録済みプロファイルとマッチング |
| `storage` | プロファイル、選択状態、設定をローカルに永続化 |
| `scripting` | 対象タブにContent Scriptを動的注入 |
| `<all_urls>` | ユーザーが選んだ任意のWebサイトに登録・テキスト注入 |

</details>

---

## 🗺️ ロードマップ

- [x] サイドパネル UI の実装
- [x] Content Script によるテキスト注入
- [x] `contenteditable` 対応（Claude / Slack 等）
- [x] ビジュアル入力欄・送信ボタン登録
- [x] glob ベース URL パターンマッチング
- [x] `Promise.all` による並列送信
- [x] カスタムキーコンボ対応（Cmd+Enter 等）
- [x] インラインラベル編集
- [x] AI パイプライン（Claude + Codex）による品質保証
- [ ] プリセットプロファイル（AI比較 / コミュニティ配信）
- [ ] メッセージテンプレート機能
- [ ] 送信履歴・ログ機能
- [ ] プロファイルのエクスポート/インポート（JSON）
- [ ] Chrome Web Store 公開
- [ ] Firefox / Edge 対応
- [ ] メッセージの遅延送信・スケジューリング

---

## ❓ よくある質問

<details>
<summary><b>Q: どのブラウザに対応していますか？</b></summary>
<br />
Chrome および Chromium ベースのブラウザ（Edge, Brave, Arc 等）に対応しています。Manifest V3 を採用しているため、最新のChrome拡張機能仕様に準拠しています。
<br /><br />
</details>

<details>
<summary><b>Q: 送信先のタブ数に上限はありますか？</b></summary>
<br />
技術的な上限はありません。<code>Promise.all</code> による並列送信のため、タブが増えても送信時間はほぼ変わりません。
<br /><br />
</details>

<details>
<summary><b>Q: 送信内容はどこかのサーバーに送られますか？</b></summary>
<br />
いいえ。すべての処理はブラウザ内で完結します。外部サーバーへの通信は一切行いません。メッセージはChrome拡張機能のメッセージングAPIを通じて、タブ間で直接やり取りされます。<b>ゼロ通信・ゼロトラッキング。</b>
<br /><br />
</details>

<details>
<summary><b>Q: contenteditable な入力欄にも対応していますか？</b></summary>
<br />
はい。Claude、Slack、Discord など、<code>contenteditable</code> 属性を使った入力欄に対応しています。Reactのネイティブsetterバイパス、<code>beforeinput</code>イベント、<code>execCommand</code> 等を組み合わせて確実にテキストを注入します。
<br /><br />
</details>

<details>
<summary><b>Q: 登録した設定はどこに保存されますか？</b></summary>
<br />
Chrome の <code>chrome.storage.local</code> に保存されます。プロファイル単位で管理されるため、用途に応じた設定の切り替えが可能です。
<br /><br />
</details>

<details>
<summary><b>Q: 特定のサイトで動作しない場合は？</b></summary>
<br />
一部のサイトでは、CSP（Content Security Policy）やカスタムフレームワークの実装により動作しない場合があります。<a href="../../issues">Issue</a> にてサイトURLと症状をご報告ください。
<br /><br />
</details>

---

## 📄 ライセンス

[MIT](LICENSE) — 使う、フォークする、改造する、出荷する。制約なし。

---

<div align="center">

<br />

**このプロジェクトが役に立ったら ⭐ Star をお願いします！**

他の人がこのツールを見つける助けになります。

<br />

[![Star History Chart](https://api.star-history.com/svg?repos=nicekid1/multi-tab-chat-broadcaster&type=Date)](https://star-history.com/#nicekid1/multi-tab-chat-broadcaster&Date)

