# DevSync - Project Context

> **Mission**: 既存のプロジェクト管理システム「DevSync」に、汎用タスク管理（カンバン）とDB管理機能を追加し、開発効率と運営の透明性を向上させる。

---

## 1. システム概要

### 核心コンセプト
- **DevSync**: プロジェクトの進捗を視覚化するツール。
- **タスク管理**: 開発以外の事務・運営タスクも管理可能にする。
- **DB管理**: 開発者がTurso DBをブラウザから直接操作できる管理画面を提供。

### 技術スタック
| 項目 | 値 |
|---|---|
| **Framework** | Next.js 16.1.6 (App Router, Turbopack) |
| **Language** | JavaScript (JSX) — *TypeScript不使用* |
| **Database** | Turso (libSQL) — 東京リージョン |
| **Styling** | Vanilla CSS (globals.css への集約) |
| **State** | React Context (Theme, User) |
| **Git** | simple-git v3.33 |

---

## 2. ディレクトリ構造と役割

```text
devsync/
├── scripts/init-db.js      # DB初期化・マイグレーション
├── src/
│   ├── app/
│   │   ├── globals.css      # デザインシステムの全定義 (1600行+)
│   │   ├── layout.js        # ルート。ClientProvidersでラップ
│   │   ├── page.js          # ダッシュボード
│   │   ├── tasks/           # タスク管理 (新規実装中)
│   │   ├── db/              # DB管理 (新規実装中)
│   │   ├── projects/        # 既存プロジェクト管理 (変更不可)
│   │   └── api/             # バックエンドAPI
│   ├── components/
│   │   ├── AppLayout.js     # 基本レイアウト構造
│   │   └── Sidebar.js       # ナビゲーション
│   └── lib/
│       ├── turso.js         # DBクライアント (デモモード制御)
│       ├── data.js          # fetch API ラッパー
│       └── constants.js     # 定数・デモデータ
```

---

## 3. データベース・スキーマ

### 既存テーブル
- `projects`: プロジェクト基本情報
- `members`: チームメンバー
- `handoff_notes`: 引継ぎメモ
- `activity_logs`: アクティビティ履歴

### 新規テーブル (実装中)
```sql
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'todo', -- todo, in_progress, review, done
  priority TEXT DEFAULT 'medium', -- low, medium, high, urgent
  category TEXT DEFAULT 'general',
  assigned_to TEXT,
  project_id TEXT, -- 任意
  due_date TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
```

---

## 4. 開発規約・パターン

### API レスポンス形式
常に以下のオブジェクトを返す：
```json
{
  "data": [...],
  "error": null,
  "isDemo": false
}
```

### UI/CSS デザインシステム
- **変数**: `globals.css` の CSS 変数 (`--bg-surface`, `--cta` 等) を必ず使用する。
- **クラス命名**: `btn`, `card`, `page-container`, `status-badge` 等の既存クラスを優先。
- **ダークモード**: `data-theme="dark/light"` で切り替え。

---

## 5. 実装ロードマップ

### 🟦 タスク管理機能 (Kanban)
- [x] `tasks` テーブル作成
- [x] APIエンドポイント実装 (GET/POST/PUT/DELETE)
- [x] 並び替えAPI (reorder) 実装
- [ ] カンバンボードUI (ドラッグ＆ドロップ)
- [ ] タスク作成・編集モーダル

### 🟨 DB管理画面 (Admin UI)
- 不要と判断したため、一旦ロードマップから除外・保留

### 🟩 アプリ内チャット機能
- [x] プロジェクト/タスクごとのチャットUI実装
- [x] リアルタイム、もしくはポーリングでのメッセージ同期
- [x] 管理者とスタッフ間でのメッセージ送受信機能
- [ ] 既読・未読ステータスなどの管理機能
- [x] ファイル送信・添付機能（画像、動画、PDF等の多様なフォーマットに対応）

---

## 6. 運用・操作

- **Devサーバー**: `npm run dev` ([http://localhost:3000](http://localhost:3000))
- **DB初期化**: `npm run db:init`
- **デモモード**: `.env.local` のDB設定が不完全な場合、自動的にインメモリデモデータで動作する。

---

## 7. 重要な注意事項
1. **既存コードの保護**: `src/app/projects/` 配下の既存機能には一切触れないこと。
2. **外部ライブラリ**: DNDライブラリ等の追加は不要。標準Web APIを活用する。
3. **Admin制限**: `isAdmin === true` のユーザーのみがDB管理にアクセスできる。
4. **チャット連携**: スタッフと管理者双方が、システム内に実装されたチャットUIを用いてやり取りを行う。
