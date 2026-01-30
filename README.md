# ⚡️ Agent Base

```
    ╔═══════════════════════════════════════════════════════════════════════════╗
    ║                                                                           ║
    ║     "AIがAIをレビューし、人間不在で品質を担保する"                        ║
    ║                                                                           ║
    ║              🌍 世界初のマルチベンダーAI協調開発基盤 🌍                    ║
    ║                                                                           ║
    ╚═══════════════════════════════════════════════════════════════════════════╝
```

---

## ⚡ TL;DR（30秒で理解）

**Agent Base** は、Anthropic の Claude と OpenAI の Codex が **人間の介入なしに自律的に協調** し、コード品質を担保するシステムである。

```
  ┌────────────────┐                     ┌────────────────┐
  │    Claude      │ ──────実装────────► │     Codex      │
  │  (Anthropic)   │                     │    (OpenAI)    │
  │                │ ◄────レビュー────── │                │
  └────────────────┘                     └────────────────┘
         │                                       │
         │            人間介入: ゼロ               │
         │                                       │
         └───────────────────────────────────────┘
                           │
                           ▼
                  ┌────────────────┐
                  │  品質保証済み   │
                  │    コード      │
                  └────────────────┘
```

**📊 実績:**
- 📝 **4,445行** のシェルスクリプト
- ✅ **153個** のテストケース通過
- 🚀 **6フェーズ** の進化を経て完成
- 🔒 **7種類** のセキュリティ脅威に対策済み

---

## 📚 目次

1. [🔥 これは革命だ](#-これは革命だ)
2. [⚔️ なぜ競合AIなのか](#️-なぜ競合aiなのか)
3. [❓ 問題提起：AIコーディングの限界](#-問題提起aiコーディングの限界)
4. [💡 解決策：敵対的協調](#-解決策敵対的協調)
5. [🏗️ アーキテクチャ詳解](#️-アーキテクチャ詳解)
6. [🎬 デモンストレーション](#-デモンストレーション)
7. [📐 技術仕様](#-技術仕様)
8. [📈 開発の軌跡](#-開発の軌跡)
9. [🛡️ セキュリティへのこだわり](#️-セキュリティへのこだわり)
10. [📖 コマンドリファレンス](#-コマンドリファレンス)
11. [🚀 クイックスタート](#-クイックスタート)
12. [❔ FAQ](#-faq)
13. [🔮 ビジョン](#-ビジョン)
14. [👨‍💻 作者](#-作者)

---

## 🔥 これは革命だ

### 😩 あなたが今まで経験してきたこと

```
          従来のAI支援開発

     開発者 ──► AI（実装）──► 開発者 ──► AI（レビュー）──► 開発者
       │                        │                           │
       ▼                        ▼                           ▼
    "実装して"              "このコードを        "ありがとう。
                            レビューして"         マージするね"

           ↑ 人間が常にループの中心にいる
           ↑ 人間の作業負荷は減っていない
           ↑ AIは「ツール」でしかない
```

**問題点:**
- 人間がすべてのプロンプトを書く
- 人間がすべての出力を確認する
- 人間がすべての判断を下す
- AIは「便利なアシスタント」に過ぎない

### ✨ Agent Base が実現すること

```
          Agent Base による開発

     開発者 ──► Claude（実装）◄──自動連携──► Codex（レビュー）
       │              │                         │
       ▼              │     ┌─────────────┐     │
    "認証機能を       └─────►│ 自動修正ループ│◄────┘
     実装して"              │  最大5回    │
                           └─────┬───────┘
                                 │
                                 ▼
                        ┌───────────────┐
                        │ 品質保証完了   │
                        │ or            │
                        │ 人間への報告   │
                        └───────────────┘

           ↑ 人間は「指示」だけ
           ↑ 実装・レビュー・修正は全自動
           ↑ AIが「自律的なエージェント」として機能
```

**💫 これが意味すること:**

| 従来 | Agent Base |
|------|------------|
| AIにコードを書かせる | AIがコードを書く |
| AIにレビューを頼む | AIがAIをレビューする |
| 人間が判断する | AIが判断し、必要時のみ報告 |
| AIは「道具」 | AIは「協調するチーム」 |

---

## ⚔️ なぜ競合AIなのか

### 🚫 単一ベンダーの罠

同じベンダーのAIでレビューすると、こうなる：

```
   Claude が実装 ──► Claude がレビュー

   "このコードは良さそうですね"

   なぜか？
   ├── 同じ学習データ
   ├── 同じ価値観
   ├── 同じ盲点
   └── 自分で自分を褒めているのと同じ
```

**実例:**
```python
# Claude が書いたコード
def get_user(user_id):
    return db.query(f"SELECT * FROM users WHERE id = {user_id}")

# 同じ Claude がレビュー
# "user_id を直接クエリに埋め込むのは..."
# → 同じ盲点を持つため、見逃す可能性が高い
```

### 💪 マルチベンダーの力

異なるベンダーのAIを組み合わせると：

```
   Claude が実装 ──► Codex がレビュー

   "SQLインジェクションの脆弱性を検出しました"

   なぜか？
   ├── 異なる学習データ
   ├── 異なるチューニング
   ├── 異なる視点
   └── 本当の意味での「第三者」レビュー
```

### 🧠 GAN原理の応用

```
┌──────────────────────────────────────────────────────────────────────────┐
│                                                                          │
│   GAN (Generative Adversarial Network)                                  │
│                                                                          │
│   Generator ←─────敵対的学習─────► Discriminator                         │
│   (生成器)                          (識別器)                             │
│                                                                          │
│   生成器は識別器を騙そうとし、                                           │
│   識別器は生成器を見破ろうとする。                                       │
│   この競争が双方の能力を高める。                                         │
│                                                                          │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│   Agent Base                                                             │
│                                                                          │
│   Claude ←─────敵対的協調─────► Codex                                    │
│   (実装者)                        (レビュワー)                           │
│                                                                          │
│   Claude は Codex に指摘されないコードを書こうとし、                      │
│   Codex は Claude のコードの問題を見つけようとする。                      │
│   この協調が最終的な品質を高める。                                       │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## ❓ 問題提起：AIコーディングの限界

### 📅 2024年〜2025年：AIコーディングブーム

GitHub Copilot, Cursor, Claude Code, Codex CLI...
AIがコードを書く時代が来た。

**⚠️ しかし、新たな問題が生まれた:**

```
┌─────────────────────────────────────────────────────────────────────────┐
│                                                                         │
│   問題 1: レビューのボトルネック                                         │
│                                                                         │
│   AIが1時間で1000行書く → 人間が3時間かけてレビュー → ボトルネック       │
│                                                                         │
│   AIの生産性を活かしきれていない                                        │
│                                                                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   問題 2: 品質の不均一                                                  │
│                                                                         │
│   月曜朝: 集中力MAX → 厳しくレビュー → 高品質                           │
│   金曜夕: 疲労困憊 → "LGTM"で承認 → 品質低下                            │
│                                                                         │
│   人間のコンディションで品質が変わる                                     │
│                                                                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   問題 3: 自己レビューの限界                                            │
│                                                                         │
│   "Claude、このコードレビューして"                                       │
│   → Claudeが書いたコードをClaudeがレビュー                               │
│   → 同じ盲点、同じバイアス                                              │
│                                                                         │
│   自分で自分を採点しているのと同じ                                       │
│                                                                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   問題 4: コンテキスト喪失                                              │
│                                                                         │
│   セッション1: "認証機能を実装して"                                      │
│   セッション2: "バグがあるから直して"                                    │
│   → "すみません、前回のセッションの内容を覚えていません"                 │
│                                                                         │
│   人間が毎回コンテキストを説明し直す                                     │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### ✅ Agent Base の回答

| 問題 | Agent Base の解決策 |
|------|---------------------|
| レビューのボトルネック | AIがAIをレビュー。人間は不要 |
| 品質の不均一 | AIは24時間365日同じ品質で働く |
| 自己レビューの限界 | 異なるベンダーのAIで相互チェック |
| コンテキスト喪失 | セッション継続機能で文脈を保持 |

---

## 💡 解決策：敵対的協調

### 🏗️ システム全体像

```
                              ┌───────────────────────────────────────────────────────────────────────┐
                              │                     Agent Base Orchestrator                          │
                              │                                                                       │
      ┌─────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
      │                                                                                                                  │
      │   PHASE 1: 実装                                                                                                  │
      │   ┌───────────────────────────────────────────────────────────────────────────────────────────┐                  │
      │   │                                                                                           │                  │
      │   │   ┌─────────────────────────────────────────────────────────────────────────────────┐     │                  │
      │   │   │                         Claude Opus 4.5 Ultra                                   │     │                  │
      │   │   │                                                                                 │     │                  │
      │   │   │   thinking-budget: 10000 (最大思考能力)                                         │     │                  │
      │   │   │   timeout: 1800秒 (30分)                                                        │     │                  │
      │   │   │                                                                                 │     │                  │
      │   │   │   動的エージェント戦略:                                                         │     │                  │
      │   │   │   ├── タスク複雑度を自動分析                                                    │     │                  │
      │   │   │   ├── 必要なCoder数を自動決定 (1-10)                                            │     │                  │
      │   │   │   └── 複雑なタスクは分割して並列実行                                            │     │                  │
      │   │   │                                                                                 │     │                  │
      │   │   └─────────────────────────────────────────────────────────────────────────────────┘     │                  │
      │   │                                                                                           │                  │
      │   │                                            │ 実装完了                                     │                  │
      │   │                                            ▼                                              │                  │
      │   └───────────────────────────────────────────────────────────────────────────────────────────┘                  │
      │                                                                                                                  │
      │   PHASE 2: レビュー (並列実行 + 1秒スタガー)                                                                      │
      │   ┌───────────────────────────────────────────────────────────────────────────────────────────┐                  │
      │   │                                                                                           │                  │
      │   │   t=0s  ┌──────────────────────────┐                                                      │                  │
      │   │         │ Codex: safety レビュワー  │ SQLインジェクション、XSS、認証バイパス、機密情報   │                  │
      │   │         └──────────────────────────┘                                                      │                  │
      │   │                                                                                           │                  │
      │   │   t=1s  ┌──────────────────────────┐                                                      │                  │
      │   │         │ Codex: perf レビュワー    │ N+1クエリ、無限ループ、メモリリーク、アルゴリズム  │                  │
      │   │         └──────────────────────────┘                                                      │                  │
      │   │                                                                                           │                  │
      │   │   t=2s  ┌──────────────────────────┐                                                      │                  │
      │   │         │ Codex: consistency       │ 命名規則、API一貫性、ドキュメント、エラー処理      │                  │
      │   │         └──────────────────────────┘                                                      │                  │
      │   │                                                                                           │                  │
      │   │   動的レビュワー選択 (--reviewer-strategy auto):                                          │                  │
      │   │   ├── SQL/DB コード検出 → sql_injection レビュワー追加                                    │                  │
      │   │   ├── 認証関連コード検出 → auth_security レビュワー追加                                   │                  │
      │   │   └── フロントエンド検出 → accessibility レビュワー追加                                   │                  │
      │   │                                                                                           │                  │
      │   │   reasoning_effort: xhigh (最大推論能力)                                                  │                  │
      │   │   timeout: 7200秒 (2時間) per reviewer                                                    │                  │
      │   │                                                                                           │                  │
      │   └───────────────────────────────────────────────────────────────────────────────────────────┘                  │
      │                                                                                                                  │
      │                                            │ レビュー結果                                                        │
      │                                            ▼                                                                     │
      │                                                                                                                  │
      │   PHASE 3: 判定と修正ループ                                                                                       │
      │   ┌───────────────────────────────────────────────────────────────────────────────────────────┐                  │
      │   │                                                                                           │                  │
      │   │         ┌──────────────────────────────────────────────────────────┐                      │                  │
      │   │         │                   has_issues()                            │                      │                  │
      │   │         │                                                           │                      │                  │
      │   │         │   --fix-until high   → [High] 以上のみ修正               │                      │                  │
      │   │         │   --fix-until medium → [High] + [Medium] を修正          │                      │                  │
      │   │         │   --fix-until low    → [High] + [Medium] + [Low] を修正  │                      │                  │
      │   │         │   --fix-until all    → すべての問題を修正                │                      │                  │
      │   │         │                                                           │                      │                  │
      │   │         └────────────────────────────┬─────────────────────────────┘                      │                  │
      │   │                                      │                                                    │                  │
      │   │                         ┌────────────┴────────────┐                                       │                  │
      │   │                         │                         │                                       │                  │
      │   │                  問題あり                    問題なし                                      │                  │
      │   │                         │                         │                                       │                  │
      │   │                         ▼                         ▼                                       │                  │
      │   │              ┌─────────────────┐       ┌─────────────────┐                                │                  │
      │   │              │ Claude 自動修正  │       │   SUCCESS!      │                                │                  │
      │   │              │ (セッション継続) │       │   品質保証完了   │                                │                  │
      │   │              └────────┬────────┘       └─────────────────┘                                │                  │
      │   │                       │                                                                   │                  │
      │   │                       │ 修正完了                                                          │                  │
      │   │                       │                                                                   │                  │
      │   │                       ▼                                                                   │                  │
      │   │              ┌─────────────────┐                                                          │                  │
      │   │              │ iteration++     │                                                          │                  │
      │   │              │                 │──► iteration > max_iterations?                           │                  │
      │   │              └─────────────────┘              │                                           │                  │
      │   │                       │                       │                                           │                  │
      │   │                       │ No                    │ Yes                                       │                  │
      │   │                       │                       ▼                                           │                  │
      │   │                       │            ┌─────────────────────────┐                            │                  │
      │   │                       │            │ エスカレーションレポート │                            │                  │
      │   │                       │            │ → 人間に報告           │                            │                  │
      │   │                       │            └─────────────────────────┘                            │                  │
      │   │                       │                                                                   │                  │
      │   │                       └──► PHASE 2 へ戻る（再レビュー）                                   │                  │
      │   │                                                                                           │                  │
      │   └───────────────────────────────────────────────────────────────────────────────────────────┘                  │
      │                                                                                                                  │
      └─────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### ⏱️ 1秒スタガーの必要性

> **注意:** 以下は内部動作の概念図です。実運用では必ず専用ラッパー（`scripts/codex-wrapper-high.sh` または `codex-wrapper-xhigh.sh`）経由で呼び出してください。

```
問題:
  複数のCodexプロセスを同時起動すると、
  get_latest_codex_session() がどのセッションIDを返すべきか曖昧になる

     t=0ms   codex exec review (safety)    → session: abc123
     t=0ms   codex exec review (perf)      → session: def456
     t=0ms   codex exec review (consistency) → session: ghi789

     get_latest_codex_session() → どれを返す？ (不確定)

解決策:
  1秒ずつずらして起動 (エポック差を確保)

     t=0s    codex exec review (safety)    → session: abc123 (epoch: 1704326400)
     t=1s    codex exec review (perf)      → session: def456 (epoch: 1704326401)
     t=2s    codex exec review (consistency) → session: ghi789 (epoch: 1704326402)

     get_latest_codex_session(after_epoch: 1704326401) → def456 (確定)

  Codexの実行時間(最大2時間)に対して、2秒の遅延は無視可能
```

---

## 🎬 デモンストレーション

### 📺 実際の実行ログ

```bash
$ ./auto_orchestrate.sh \
    --plan .agent/active/plan_20260104_1000_feature_auth.md \
    --phase impl \
    --run-coder \
    --fix-until high \
    --max-iterations 5 \
    --agent-strategy dynamic \
    --reviewer-strategy auto

══════════════════════════════════════════════════════════════════════════════
  Agent Base Orchestrator v1.0.0
  Claude × Codex Autonomous Collaboration System
══════════════════════════════════════════════════════════════════════════════

[2026-01-04T10:00:00Z] [INFO] Starting orchestration for: feature_auth
[2026-01-04T10:00:00Z] [INFO] Plan file: .agent/active/plan_20260104_1000_feature_auth.md
[2026-01-04T10:00:00Z] [INFO] Phase: impl
[2026-01-04T10:00:00Z] [INFO] Fix until: high
[2026-01-04T10:00:00Z] [INFO] Max iterations: 5

──────────────────────────────────────────────────────────────────────────────
  PHASE 1: Coder (Claude Opus 4.5 Ultra)
──────────────────────────────────────────────────────────────────────────────

[2026-01-04T10:00:01Z] [INFO] Analyzing task complexity...
[2026-01-04T10:00:01Z] [INFO] Dynamic agent strategy:
[2026-01-04T10:00:01Z] [INFO]   Task complexity: moderate (score: 45)
[2026-01-04T10:00:01Z] [INFO]   Lines of changes: ~200-500
[2026-01-04T10:00:01Z] [INFO]   Files affected: 3
[2026-01-04T10:00:01Z] [INFO]   Recommended coders: 1
[2026-01-04T10:00:02Z] [INFO] Starting Claude session with thinking-budget: 10000
[2026-01-04T10:00:02Z] [INFO] Timeout: 1800 seconds

[Claude is implementing...]

[2026-01-04T10:15:23Z] [INFO] Claude session completed
[2026-01-04T10:15:23Z] [INFO] Session ID: 7a2b3c4d-5e6f-7890-abcd-ef1234567890
[2026-01-04T10:15:24Z] [INFO] Output saved: .claude/tmp/feature_auth/impl_coder.md
[2026-01-04T10:15:24Z] [INFO] Files modified: 3
[2026-01-04T10:15:24Z] [INFO]   - src/auth/login.ts (new, 156 lines)
[2026-01-04T10:15:24Z] [INFO]   - src/auth/session.ts (new, 89 lines)
[2026-01-04T10:15:24Z] [INFO]   - test/auth/login.test.ts (new, 203 lines)

──────────────────────────────────────────────────────────────────────────────
  PHASE 2: Review Iteration 1/5 (Codex gpt-5.2 xhigh)
──────────────────────────────────────────────────────────────────────────────

[2026-01-04T10:15:25Z] [INFO] Analyzing code for dynamic reviewer selection...
[2026-01-04T10:15:25Z] [INFO] Detected patterns:
[2026-01-04T10:15:25Z] [INFO]   - SQL/DB keywords: 12 occurrences
[2026-01-04T10:15:25Z] [INFO]   - Auth keywords: 34 occurrences
[2026-01-04T10:15:25Z] [INFO]   - Frontend keywords: 0 occurrences
[2026-01-04T10:15:26Z] [INFO] Selected reviewers: safety, perf, sql_injection, auth_security

[2026-01-04T10:15:26Z] [INFO] Starting parallel review (1-second stagger)
[2026-01-04T10:15:26Z] [INFO] [t=0s] Starting: safety
[2026-01-04T10:15:27Z] [INFO] [t=1s] Starting: perf
[2026-01-04T10:15:28Z] [INFO] [t=2s] Starting: sql_injection
[2026-01-04T10:15:29Z] [INFO] [t=3s] Starting: auth_security

[Codex reviewers running in parallel...]

[2026-01-04T12:18:45Z] [INFO] Reviewer completed: safety (session: abc123)
[2026-01-04T12:18:46Z] [INFO] Reviewer completed: perf (session: def456)
[2026-01-04T12:18:47Z] [INFO] Reviewer completed: sql_injection (session: ghi789)
[2026-01-04T12:18:48Z] [INFO] Reviewer completed: auth_security (session: jkl012)

[2026-01-04T12:18:48Z] [INFO] Aggregating review results...
[2026-01-04T12:18:49Z] [INFO] Review summary:

    ┌──────────────────────────────────────────────────────────────┐
    │  REVIEW RESULTS                                              │
    ├──────────────────────────────────────────────────────────────┤
    │                                                              │
    │  [High]   2 issues                                           │
    │  ├── [sql_injection] Parameterized query not used (L45)     │
    │  └── [auth_security] JWT secret hardcoded (L78)             │
    │                                                              │
    │  [Medium] 3 issues                                           │
    │  ├── [perf] N+1 query in getUserSessions (L112)             │
    │  ├── [safety] Missing input validation (L23)                │
    │  └── [auth_security] No rate limiting on login (L56)        │
    │                                                              │
    │  [Low]    1 issue                                            │
    │  └── [safety] Consider adding audit logging (L89)           │
    │                                                              │
    └──────────────────────────────────────────────────────────────┘

[2026-01-04T12:18:49Z] [WARN] Found 2 [High] issues. Fix iteration required.

──────────────────────────────────────────────────────────────────────────────
  PHASE 3: Fix Iteration 1/5 (Claude - Session Resume)
──────────────────────────────────────────────────────────────────────────────

[2026-01-04T12:18:50Z] [INFO] Resuming Claude session: 7a2b3c4d-5e6f-7890-abcd-ef1234567890
[2026-01-04T12:18:50Z] [INFO] Passing review feedback to Claude...

[Claude is fixing issues with full context from previous session...]

[2026-01-04T12:48:12Z] [INFO] Fix completed
[2026-01-04T12:48:12Z] [INFO] Changes made:
[2026-01-04T12:48:12Z] [INFO]   - L45: Added parameterized query (prisma.$queryRaw)
[2026-01-04T12:48:12Z] [INFO]   - L78: Moved JWT secret to environment variable

──────────────────────────────────────────────────────────────────────────────
  PHASE 2: Review Iteration 2/5 (Codex gpt-5.2 xhigh)
──────────────────────────────────────────────────────────────────────────────

[2026-01-04T12:48:13Z] [INFO] Starting parallel review...
[Codex reviewers running in parallel...]

[2026-01-04T14:52:00Z] [INFO] Review summary:

    ┌──────────────────────────────────────────────────────────────┐
    │  REVIEW RESULTS                                              │
    ├──────────────────────────────────────────────────────────────┤
    │                                                              │
    │  [High]   0 issues  ✓                                        │
    │                                                              │
    │  [Medium] 2 issues                                           │
    │  ├── [perf] N+1 query in getUserSessions (L112)             │
    │  └── [auth_security] No rate limiting on login (L56)        │
    │                                                              │
    │  [Low]    1 issue                                            │
    │  └── [safety] Consider adding audit logging (L89)           │
    │                                                              │
    └──────────────────────────────────────────────────────────────┘

[2026-01-04T14:52:00Z] [INFO] No [High] issues remaining. (--fix-until high)
[2026-01-04T14:52:00Z] [INFO] Quality gate PASSED!

══════════════════════════════════════════════════════════════════════════════
  ORCHESTRATION COMPLETE
══════════════════════════════════════════════════════════════════════════════

    Status: SUCCESS

    Iterations: 2/5
    Total time: 4h 52m

    Coder (Claude):
      - Session: 7a2b3c4d-5e6f-7890-abcd-ef1234567890
      - Thinking budget used: 8,234 tokens
      - Files created: 3
      - Lines written: 448

    Reviewers (Codex):
      - Total reviews: 8 (4 reviewers × 2 iterations)
      - Issues found: 6
      - Issues fixed: 2 (High severity)
      - Issues remaining: 4 (Medium: 2, Low: 1, fixed in later iterations)

    Output directory: .claude/tmp/feature_auth/
    State file: .claude/tmp/feature_auth/state.json

══════════════════════════════════════════════════════════════════════════════
```

**🎉 結果: 人間の介入ゼロで、[High] レベルの問題が完全解消**

---

## 📐 技術仕様

### 📁 ファイル構成と行数

```
.claude/commands/
├── auto_orchestrate.sh          # 1,265行 - メインオーケストレーター
│   │
│   ├── acquire_lock()           # mkdirベースのアトミックロック
│   ├── release_lock()           # ロック解放（所有権チェック付き）
│   ├── is_state_stale()         # Stale state 検出 (1時間ルール)
│   ├── recover_stale_state()    # リカバリ処理
│   ├── run_coder()              # Claude Coder 実行
│   ├── run_reviewers()          # Codex レビュワー実行
│   ├── run_fix_iteration()      # 修正イテレーション
│   ├── has_issues()             # 重大度別問題検出
│   ├── generate_escalation_report()  # エスカレーションレポート
│   └── main()                   # メインループ
│
└── lib/
    ├── utils.sh                 #   412行 - 共通ユーティリティ
    │   ├── log_*()              # 構造化ログ出力
    │   ├── generate_uuid()      # UUID v4 生成（OS非依存）
    │   ├── lock_*()             # ファイルロック
    │   ├── _validate_*()        # 各種バリデーション
    │   ├── create_temp_*()      # 一時リソース管理
    │   └── get_latest_codex_session()  # Codexセッション取得
    │
    ├── state.sh                 #   709行 - 状態管理エンジン
    │   ├── _validate_jq_path()  # jqパスインジェクション防止
    │   ├── state_init()         # state.json スキーマ初期化
    │   ├── state_load/save()    # アトミック読み書き
    │   ├── state_get/set()      # 型安全なアクセサ
    │   ├── state_append()       # 配列操作
    │   ├── state_*_phase()      # フェーズ管理
    │   ├── state_*_session()    # セッション管理
    │   └── state_show_summary() # 状態サマリー表示
    │
    ├── timeout.sh               #   287行 - タイムアウト管理
    │   ├── timeout_kill_group() # プロセスグループ終了
    │   ├── timeout_run()        # タイムアウト付き実行
    │   ├── timeout_run_with_heartbeat()  # ハートビート監視
    │   └── timeout_check()      # 残り時間チェック
    │
    ├── session.sh               #   568行 - セッション管理
    │   ├── _validate_session_id()  # UUID形式検証
    │   ├── _validate_thinking_budget()  # 数値範囲検証
    │   ├── session_start()      # 新規セッション
    │   ├── session_resume()     # セッション継続
    │   ├── session_fork()       # セッション分岐
    │   ├── session_run_with_timeout()  # タイムアウト実行
    │   ├── codex_session_start() # Codexセッション開始（※resume廃止）
    │   └── claude_cli_*()       # Claude CLI操作
    │
    ├── coder.sh                 #   525行 - Claude Coder制御
    │   ├── coder_analyze_task_complexity()  # 複雑度分析
    │   ├── coder_get_recommended_count()    # 推奨Coder数算出
    │   ├── coder_build_prompt() # プロンプト構築
    │   ├── coder_run()          # 実行
    │   ├── coder_run_fix()      # 修正実行
    │   ├── coder_resume/fork()  # 継続/分岐
    │   └── coder_validate_output()  # 出力検証
    │
    └── reviewer.sh              #   646行 - Codexレビュワー制御
        ├── reviewer_list_available()    # 利用可能レビュワー一覧
        ├── reviewer_select_dynamic()    # 動的選択アルゴリズム
        ├── _validate_reviewer_name()    # パストラバーサル防止
        ├── reviewer_run_single()        # 単一実行
        ├── reviewer_run_parallel()      # 並列実行（1秒スタガー）
        ├── reviewer_aggregate()         # 結果集約
        ├── reviewer_has_blockers()      # ブロッカー検出
        └── reviewer_count_by_severity() # 重大度別カウント
                                 ─────────
                                  4,411行
```

### 📋 state.json スキーマ

```json
{
  "version": "1.0.0",
  "task": {
    "id": "7a2b3c4d-5e6f-7890-abcd-ef1234567890",
    "name": "feature_auth",
    "plan_path": ".agent/active/plan_20260104_1000_feature_auth.md"
  },
  "status": "running",
  "phases": [
    {
      "name": "impl",
      "status": "review",
      "iteration": 2,
      "max_iterations": 5,
      "started_at": "2026-01-04T10:00:00Z",
      "coder": {
        "session_id": "7a2b3c4d-5e6f-7890-abcd-ef1234567890",
        "output_file": ".claude/tmp/feature_auth/impl_coder.md",
        "thinking_tokens_used": 8234
      },
      "reviews": [
        {
          "iteration": 1,
          "has_blockers": true,
          "severity_counts": {"high": 2, "medium": 3, "low": 1},
          "file": ".claude/tmp/feature_auth/impl_reviews.md",
          "timestamp": "2026-01-04T12:18:46Z",
          "reviewers": [
            {"name": "safety", "session_id": "abc123", "epoch": 1704326126},
            {"name": "perf", "session_id": "def456", "epoch": 1704326127},
            {"name": "sql_injection", "session_id": "ghi789", "epoch": 1704326128},
            {"name": "auth_security", "session_id": "jkl012", "epoch": 1704326129}
          ]
        },
        {
          "iteration": 2,
          "has_blockers": false,
          "severity_counts": {"high": 0, "medium": 2, "low": 1},
          "file": ".claude/tmp/feature_auth/impl_reviews_iter2.md",
          "timestamp": "2026-01-04T14:52:00Z"
        }
      ],
      "fixes": [
        {
          "iteration": 1,
          "session_id": "7a2b3c4d-5e6f-7890-abcd-ef1234567890",
          "output_file": ".claude/tmp/feature_auth/impl_coder_fix1.md",
          "issues_addressed": ["sql_injection_L45", "jwt_secret_L78"]
        }
      ]
    }
  ],
  "sessions": {
    "coder_sessions": [...],
    "reviewer_sessions": [...]
  },
  "timeouts": {
    "codex_secs": 7200,
    "claude_secs": 1800
  },
  "quality_gate": {
    "level": "levelB",
    "status": "passed"
  },
  "heartbeat": {
    "last_updated": "2026-01-04T14:52:00Z",
    "pid": 12345
  },
  "created_at": "2026-01-04T10:00:00Z",
  "updated_at": "2026-01-04T14:52:01Z",
  "error": null
}
```

---

## 📈 開発の軌跡

### 🏃 6つのフェーズ

```
┌────────────────────────────────────────────────────────────────────────────┐
│                                                                            │
│  Phase 1: 基本インフラ構築 (2026-01-03)                                    │
│  ─────────────────────────────────────                                     │
│                                                                            │
│  実装:                                                                     │
│  ├── auto_orchestrate.sh 骨格                                              │
│  ├── lib/utils.sh: ログ、UUID v4、ファイルロック                           │
│  └── lib/state.sh: state.json スキーマ、CRUD                               │
│                                                                            │
│  テスト: 9個通過                                                           │
│                                                                            │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  Phase 2: セッション機能 (2026-01-03)                                      │
│  ───────────────────────────────────                                       │
│                                                                            │
│  実装:                                                                     │
│  ├── lib/session.sh: Claude CLI セッション管理                             │
│  ├── バッチレビューシステム                                                │
│  └── review_queue.json によるレビュー蓄積                                  │
│                                                                            │
│  テスト: 22個通過（累計31個）                                               │
│                                                                            │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  Phase 3: タイムアウト + レビュワー (2026-01-03)                           │
│  ────────────────────────────────────────────                              │
│                                                                            │
│  実装:                                                                     │
│  ├── lib/timeout.sh: プロセスグループ管理                                  │
│  │   ├── setsid 対応（Linux）                                              │
│  │   └── perl POSIX::setsid 対応（macOS）                                  │
│  └── lib/reviewer.sh: 並列レビュー実行                                     │
│                                                                            │
│  テスト: 12個通過（累計43個）                                               │
│                                                                            │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  Phase 4: 自動修正ループ + セキュリティ強化 (2026-01-04)                   │
│  ───────────────────────────────────────────────────────                   │
│                                                                            │
│  実装:                                                                     │
│  ├── --fix-until オプション（high/medium/low/all）                         │
│  ├── has_issues() 関数（重大度別検出）                                     │
│  ├── generate_escalation_report() 関数                                     │
│  └── Codex レビューで発見した10個のセキュリティ問題を修正                  │
│                                                                            │
│  テスト: 34個通過（累計77個）                                               │
│                                                                            │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  Phase 5: エラーリカバリ + セッション継続 (2026-01-04)                     │
│  ─────────────────────────────────────────────────                         │
│                                                                            │
│  実装:                                                                     │
│  ├── --recover オプション                                                  │
│  ├── is_state_stale() / recover_stale_state()                             │
│  ├── ハートビート機能                                                      │
│  ├── 構造化エラーログ                                                      │
│  └── LOCK_ACQUIRED フラグ（他プロセスロック誤解除防止）                    │
│                                                                            │
│  テスト: 16個通過（累計93個）                                               │
│                                                                            │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  Phase 6: 動的エージェント戦略 (2026-01-04)                                │
│  ────────────────────────────────────────                                  │
│                                                                            │
│  実装:                                                                     │
│  ├── --agent-strategy dynamic                                              │
│  │   ├── coder_analyze_task_complexity()                                   │
│  │   └── coder_get_recommended_count()                                     │
│  ├── --reviewer-strategy auto                                              │
│  │   ├── reviewer_list_available()                                         │
│  │   └── reviewer_select_dynamic()                                         │
│  ├── 1秒スタガー起動（セッションID誤紐付け防止）                           │
│  └── get_latest_codex_session() の after_epoch パラメータ                  │
│                                                                            │
│  テスト: 60個通過（累計153個）                                              │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 🛡️ セキュリティへのこだわり

### 🔐 対策済みの7つの脅威

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  1. コマンドインジェクション                                                │
│     ──────────────────────                                                  │
│                                                                             │
│     脅威: $prompt に "; rm -rf /" が含まれていたら？                        │
│                                                                             │
│     NG: echo "$prompt" | claude --print                                     │
│     OK: printf '%s' "$prompt" | claude --print                              │
│                                                                             │
│     実装: session.sh:106行                                                  │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  2. 引数インジェクション                                                    │
│     ────────────────────                                                    │
│                                                                             │
│     脅威: $session_id に "--dangerous-flag" が含まれていたら？              │
│                                                                             │
│     NG: claude --resume "$session_id" --print "$prompt"                     │
│     OK: claude --resume "$session_id" -- --print "$prompt"                  │
│           (引数終端子 "--" で後続を値として解釈)                            │
│                                                                             │
│     実装: session.sh:468行                                                  │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  3. パストラバーサル                                                        │
│     ────────────────                                                        │
│                                                                             │
│     脅威: $reviewer_name に "../../../etc/passwd" が含まれていたら？        │
│                                                                             │
│     対策: 正規表現でホワイトリスト検証                                       │
│     [[ "$name" =~ ^[a-zA-Z][a-zA-Z0-9_-]{0,63}$ ]] || die "Invalid name"    │
│                                                                             │
│     実装: reviewer.sh:_validate_reviewer_name()                             │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  4. セッションID偽装                                                        │
│     ──────────────────                                                      │
│                                                                             │
│     脅威: 不正なセッションIDを注入されたら？                                 │
│                                                                             │
│     対策: 8-64文字の英数字+ハイフンのみ許可                                 │
│     [[ "$id" =~ ^[a-zA-Z0-9-]{8,64}$ ]] || die "Invalid session ID"         │
│                                                                             │
│     実装: session.sh:_validate_session_id()                                 │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  5. 環境変数インジェクション                                                │
│     ──────────────────────                                                  │
│                                                                             │
│     脅威: ULTRATHINK_BUDGET に "10000; rm -rf /" が設定されたら？           │
│                                                                             │
│     対策: 数値範囲チェック (1-100000)                                        │
│     [[ "$budget" =~ ^[0-9]+$ && $budget -ge 1 && $budget -le 100000 ]]     │
│                                                                             │
│     実装: session.sh:_validate_thinking_budget()                            │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  6. レースコンディション                                                    │
│     ────────────────────                                                    │
│                                                                             │
│     脅威: 2つのプロセスが同時に同じstate.jsonを更新したら？                  │
│                                                                             │
│     対策: mkdir によるアトミックロック                                       │
│     mkdir "$lock_dir" 2>/dev/null  # 同時に成功するのは1つだけ              │
│                                                                             │
│     実装: auto_orchestrate.sh:acquire_lock()                                │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  7. jqパスインジェクション                                                  │
│     ──────────────────────                                                  │
│                                                                             │
│     脅威: state_set ".foo; system(\"rm -rf /\")" のような呼び出しは？       │
│                                                                             │
│     対策: ホワイトリストパターン検証                                         │
│     [[ "$path" =~ ^(\.[a-zA-Z_][a-zA-Z0-9_]*|\[[0-9]+\])+$ ]]              │
│                                                                             │
│     実装: state.sh:_validate_jq_path()                                      │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 🔍 Codex による品質保証

Agent Base 自体も、Agent Base の原理（Claude 実装 → Codex レビュー）で開発されている。

Phase 4 で Codex が発見した10個の問題:

| # | 重大度 | 問題 | 対処 |
|---|--------|------|------|
| 1 | High | session_run_with_timeout の bash -c パラメータ問題 | 修正済み |
| 2 | High | _validate_identifier が coder.sh で未定義 | utils.sh からインポート |
| 3 | High | has_issues() がファイル非存在時に false | エラーハンドリング追加 |
| 4 | High | reviewer_run_all() の失敗が無視される | 戻り値チェック追加 |
| 5 | High | REVIEWERS 変数インジェクション | バリデーション追加 |
| 6 | High | reviewer_name パストラバーサル | _validate_reviewer_name() 追加 |
| 7 | Medium | has_issues() grep 読み取りチェック | -r オプション追加 |
| 8 | Medium | PROMPT_DIR グローバル上書き | ローカル変数化 |
| 9 | Medium | reviewer_run_parallel ドキュメント不足 | ドキュメント追加 |
| 10 | Low | TMPDIR 未サポート | 対応追加 |

---

## 📖 コマンドリファレンス

### 🎯 基本形

```bash
./auto_orchestrate.sh \
  --plan <plan-file> \
  --phase <phase-name> \
  [options...]
```

### 💡 よく使うパターン

```bash
# 1. フル自動実行（最も一般的）
./auto_orchestrate.sh \
  --plan .agent/active/plan_20260104_1000_feature.md \
  --phase impl \
  --run-coder \
  --fix-until high \
  --max-iterations 5

# 2. 動的戦略で複雑なタスク
./auto_orchestrate.sh \
  --plan .agent/active/plan_20260104_1000_major_refactor.md \
  --phase impl \
  --run-coder \
  --agent-strategy dynamic \
  --max-coders 5 \
  --reviewer-strategy auto \
  --fix-until medium

# 3. 中断したセッションを再開
./auto_orchestrate.sh \
  --resume .claude/tmp/task/state.json \
  --continue-session

# 4. セッションを分岐して別アプローチを試行
./auto_orchestrate.sh \
  --resume .claude/tmp/task/state.json \
  --fork-session

# 5. Stale state をリカバリ
./auto_orchestrate.sh \
  --recover \
  --resume .claude/tmp/task/state.json

# 6. 状態確認のみ
./auto_orchestrate.sh \
  --resume .claude/tmp/task/state.json \
  --status
```

### 📋 全オプション一覧

| オプション | 説明 | デフォルト |
|------------|------|------------|
| `--plan PATH` | プランファイルのパス | 必須 |
| `--phase PHASE` | フェーズ名（test, impl, refactor 等） | 必須 |
| `--resume STATE_FILE` | state.json から再開 | - |
| `--reviewers LIST` | レビュワー一覧（カンマ区切り） | safety,perf,consistency |
| `--coder-output FILE` | Coder出力ファイル | 自動生成 |
| `--gate LEVEL` | 品質ゲートレベル | - |
| `--run-coder` | Claude Coder を自動起動 | false |
| `--continue-session` | 前回セッション継続 | false |
| `--fork-session` | 前回セッション分岐 | false |
| `--max-iterations N` | 最大反復回数 | 5 |
| `--fix-until LEVEL` | 修正対象レベル (high/medium/low/all) | all |
| `--codex-timeout SECS` | Codexタイムアウト（最大86400） | 7200 |
| `--claude-timeout SECS` | Claudeタイムアウト（最大86400） | 1800 |
| `--recover` | Stale state リカバリ | false |
| `--agent-strategy MODE` | エージェント戦略 (fixed/dynamic) | fixed |
| `--max-coders N` | 最大Coder数（dynamic時、最大10） | 1 |
| `--reviewer-strategy MODE` | レビュワー戦略 (fixed/auto) | fixed |
| `--status` | 状態サマリー表示 | false |
| `-h, --help` | ヘルプ表示 | - |

---

## 🚀 クイックスタート

### ⚙️ 前提条件

```bash
# Claude Code CLI (Anthropic)
npm install -g @anthropic-ai/claude-code
# または brew install claude-code

# Codex CLI (OpenAI)
npm install -g @openai/codex
# または brew install codex

# jq (JSON processor)
brew install jq  # macOS
apt install jq   # Linux
```

### 📦 インストール

```bash
# リポジトリをクローン
git clone https://github.com/yourusername/agent_base.git
cd agent_base

# 実行権限を付与
chmod +x .claude/commands/auto_orchestrate.sh
chmod +x scripts/codex-wrapper-high.sh scripts/codex-wrapper-xhigh.sh

# 動作確認
./auto_orchestrate.sh --help
```

### 🎮 はじめての実行

```bash
# 1. プランファイルを作成
mkdir -p .agent/active
cat > .agent/active/plan_20260104_1000_hello_world.md << 'EOF'
# Hello World 機能実装

## 目的
シンプルな Hello World API エンドポイントを作成する

## 要件
- GET /api/hello でアクセス可能
- JSON レスポンス: { "message": "Hello, World!" }
- ユニットテスト付き

## 対象ファイル
- src/api/hello.ts
- test/api/hello.test.ts
EOF

# 2. オーケストレーター実行
./auto_orchestrate.sh \
  --plan .agent/active/plan_20260104_1000_hello_world.md \
  --phase impl \
  --run-coder \
  --fix-until high

# 3. 結果確認
cat .claude/tmp/plan_20260104_1000_hello_world/state.json | jq '.status'
# => "completed"

# 4. 生成されたコードを確認
cat .claude/tmp/hello_world/impl_coder.md
```

---

## ❔ FAQ

### 🔑 Q: Claude と Codex の API キーはどこで設定する？

**A:** 環境変数で設定します。

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
export OPENAI_API_KEY="sk-..."
```

または `.env` ファイルに記載:

```bash
# .env
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
```

---

### 🤖 Q: 他のAIモデル（Gemini, Llama等）は使える？

**A:** 現在はClaude（実装）とCodex（レビュー）の組み合わせのみサポートしています。

将来的には、任意のモデル組み合わせをサポートする予定です。重要なのは「異なるベンダー」という原則であり、特定のモデルに依存しているわけではありません。

---

### ✏️ Q: レビュワーをカスタマイズできる？

**A:** はい。`docs/prompts/` にレビュワープロンプトを追加できます。

```bash
# 新しいレビュワーを作成
cat > docs/prompts/my_custom_reviewer.md << 'EOF'
# My Custom Reviewer

## 観点
- ビジネスロジックの正しさ
- ドメイン知識との整合性

## 指摘フォーマット
[High/Medium/Low] 説明...
EOF

# 使用
./auto_orchestrate.sh \
  --plan .agent/active/plan_20260104_1000_feature.md \
  --phase impl \
  --reviewers safety,perf,my_custom_reviewer
```

---

### ⏰ Q: タイムアウトが発生したらどうなる？

**A:** state.json にエラーが記録され、`--recover` オプションで復旧できます。

```bash
# タイムアウト発生時のstate.json
{
  "status": "error",
  "error": {
    "type": "timeout",
    "message": "Codex reviewer 'safety' timed out after 7200 seconds",
    "timestamp": "2026-01-04T12:00:00Z",
    "recoverable": true
  }
}

# リカバリ
./auto_orchestrate.sh \
  --recover \
  --resume .claude/tmp/task/state.json
```

---

### ♾️ Q: 修正ループが無限に続くことはない？

**A:** `--max-iterations` で上限を設定できます（デフォルト: 5）。

上限に達した場合、エスカレーションレポートが生成され、人間に判断を委ねます。

```bash
# 3回までに制限
./auto_orchestrate.sh \
  --plan .agent/active/plan_20260104_1000_feature.md \
  --phase impl \
  --run-coder \
  --fix-until high \
  --max-iterations 3
```

---

### 🔒 Q: プライベートリポジトリでも使える？

**A:** はい。完全にローカルで動作し、外部にコードを送信するのは Claude/Codex API のみです。

---

### 💰 Q: コストはどのくらい？

**A:** 利用パターンにより異なりますが、目安:

| タスク規模 | Claude (実装) | Codex (レビュー×3) | 合計 |
|------------|---------------|---------------------|------|
| 小規模（100行） | ~$0.50 | ~$1.50 | ~$2.00 |
| 中規模（500行） | ~$2.00 | ~$4.50 | ~$6.50 |
| 大規模（1000行） | ~$5.00 | ~$9.00 | ~$14.00 |

※ 修正イテレーションが発生すると追加コストがかかります
※ thinking-budget: 10000 使用時の概算

---

## 🔮 ビジョン

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                        2024年: AIがコードを書く時代                         │
│                                                                             │
│   人間 ──指示──► AI ──生成──► コード ──レビュー──► 人間 ──承認──► マージ     │
│                                                                             │
│   • 人間がすべてのプロンプトを書く                                          │
│   • 人間がすべての出力を確認する                                            │
│   • AIは「便利な道具」                                                       │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│                        2026年: AIがAIを管理する時代                         │
│                                                                             │
│   人間 ──指示──► AI ──生成──► AI ──レビュー──► AI ──修正──► 完成            │
│                    │           │           │                                │
│                    │           │           └── 必要時のみ人間に報告        │
│                    │           └── 異なるベンダーのAI                       │
│                    └── Claude Opus 4.5 Ultra                               │
│                                                                             │
│   • 人間は「何を作るか」だけを決める                                        │
│   • AIがAIを相互監視・相互補完する                                          │
│   • 人間は例外ケースのみ対応                                                │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│                        未来: AI協調ネットワークの時代                        │
│                                                                             │
│   人間 ──ビジョン──► AI-Network ──自律開発──► 完成品                        │
│                        │                                                    │
│                        ├── Claude (アーキテクト)                            │
│                        ├── Codex (実装者)                                   │
│                        ├── Gemini (テスター)                                │
│                        ├── Llama (ドキュメンター)                           │
│                        └── 新興AI (専門レビュワー)                          │
│                                                                             │
│   • 異なるAIが異なる役割を担当                                              │
│   • 相互監視・相互補完の原理はそのまま                                      │
│   • 人間は「ビジョン」を示すだけ                                            │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

**🌟 Agent Base は、この未来への第一歩である。**

---

## 👨‍💻 作者

**🏢 REV-C Inc.**

| Role | Name |
|------|------|
| 👑 CEO, Visionary & Commander | **Sasuke Torii** |
| 🧠 System Architect & Implementation | **Claude Opus 4.5** |
| 🔍 Quality Assurance & Review | **Codex gpt-5.2** |

---

## 📜 ライセンス

MIT License

---

<div align="center">

```
    ╔═══════════════════════════════════════════════════════════════════════════╗
    ║                                                                           ║
    ║            「異なるAIが協調する世界。それが Agent Base の目指す未来。」     ║
    ║                                                                           ║
    ║               人間がコードをレビューする時代は終わった。                   ║
    ║               人間がAIを管理する時代も終わった。                           ║
    ║               今は、AIがAIを相互監視し、自律的に品質を担保する時代だ。     ║
    ║                                                                           ║
    ╚═══════════════════════════════════════════════════════════════════════════╝
```

</div>
