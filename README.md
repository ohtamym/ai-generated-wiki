# AI生成Wiki

キーワードを入力するだけで、AIが自動的にWiki風のページを生成するWebサービスです。

## 技術スタック

- **フロントエンド**: Next.js 15.1.0 (TypeScript)
- **UI/スタイリング**: TailwindCSS
- **BaaS**: Supabase (認証、データベース、ストレージ)
- **AI**: Gemini 2.5 Flash (Google)

## セットアップ

### 前提条件

- Node.js 20以上
- npm または yarn

### インストール手順

1. リポジトリをクローン

```bash
git clone <repository-url>
cd ai-generated-wiki
```

2. 依存関係をインストール

```bash
npm install
```

3. 環境変数を設定

`.env.local.example`をコピーして`.env.local`を作成し、必要な値を設定してください。

```bash
cp .env.local.example .env.local
```

以下の環境変数を設定してください：

- `NEXT_PUBLIC_SUPABASE_URL`: SupabaseプロジェクトのURL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabaseの匿名キー
- `GEMINI_API_KEY`: Gemini APIキー

4. 開発サーバーを起動

```bash
npm run dev
```

http://localhost:3000 でアプリケーションにアクセスできます。

## 利用可能なスクリプト

### 開発・ビルド

- `npm run dev` - 開発サーバーを起動（ポート3000）
- `npm run build` - プロダクションビルドを作成
- `npm run start` - プロダクションサーバーを起動
- `npm run lint` - ESLintでコードをチェック
- `npm run format` - Prettierでコードをフォーマット

### テスト

- `npm test` - 単体テストを実行（Jest）
- `npm run test:watch` - 単体テストをウォッチモードで実行
- `npm run test:coverage` - カバレッジレポートを生成
- `npm run test:e2e` - E2Eテストを実行（Playwright）
- `npm run test:e2e:ui` - E2EテストをUIモードで実行
- `npm run test:e2e:debug` - E2Eテストをデバッグモードで実行
- `npm run test:e2e:report` - E2Eテストレポートを表示

## テスト

### 単体テスト

Jestを使用した単体テストが実装されています。

```bash
# テスト実行
npm test

# ウォッチモード
npm run test:watch

# カバレッジレポート
npm run test:coverage
```

- **テストフレームワーク**: Jest + React Testing Library
- **カバレッジ閾値**: 70%以上
- **テスト対象**: ユーティリティ関数、コンポーネント

### E2Eテスト

Playwrightを使用したE2Eテストが実装されています。

```bash
# テスト実行
npm run test:e2e

# UIモード（推奨）
npm run test:e2e:ui

# デバッグモード
npm run test:e2e:debug

# レポート表示
npm run test:e2e:report
```

- **テストフレームワーク**: Playwright
- **テストブラウザ**: Chromium, Firefox, WebKit, Mobile Chrome, Mobile Safari
- **総テストケース数**: 38件
- **テスト対象**: 認証、ページ生成、編集、検索、削除、レスポンシブデザイン

詳細は [E2Eテスト実装ドキュメント](docs/AIWIKI-029_E2Eテスト実装.md) を参照してください。

#### E2Eテストのトラブルシューティング

**メール認証エラーが発生する場合**:

- Supabaseダッシュボード → **Authentication** → **Settings** → **Email Auth**
- 「**Confirm email**」を **OFF** にして保存
- 詳細は [トラブルシューティング](docs/AIWIKI-029_E2Eテスト実装.md#トラブルシューティング) を参照

## プロジェクト構造

```
ai-generated-wiki/
├── docs/                    # プロジェクトドキュメント
├── src/
│   ├── app/                # Next.js App Router
│   ├── components/         # 共通コンポーネント
│   ├── lib/               # ユーティリティ、型定義
│   └── types/             # TypeScript型定義
├── public/                 # 静的ファイル
└── ...設定ファイル
```

## ドキュメント

詳細な仕様については、`docs`ディレクトリ内のドキュメントを参照してください：

- [要件定義書](docs/要件定義書.md)
- [画面設計書](docs/画面設計書.md)
- [データベース詳細設計書](docs/データベース詳細設計書.md)
- [開発チケット一覧](docs/開発チケット一覧.md)

## ライセンス

このプロジェクトは個人プロジェクトです。
