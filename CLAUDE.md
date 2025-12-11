# CLAUDE.md

このファイルは、このリポジトリで作業する際に Claude Code (claude.ai/code) に対してガイダンスを提供します。
すべて日本語で回答してください。
claude 起動時には、本書に加え`/docs`内のドキュメントも参照してください。

## プロジェクト概要

**Wiki 風ページ自動生成サービス**

ユーザーが入力したキーワードを基に、AI（Gemini 2.5 Flash）を用いて自動的に Wikipedia 風の情報ページを生成する Web サービスです。生成されたページは、ユーザーが自由に編集・共有できる協調型の Wiki 形式で運用されます。

**言語：** 日本語のみ（UI、コンテンツ、ドキュメント）

## 技術スタック

### フロントエンド

- **フレームワーク：** Next.js（TypeScript）
- **UI スタイル：** Wikipedia 風のシンプルなデザイン
- **エディタ：** セクション編集用の WYSIWYG エディタ（Tiptap または Quill）
- **レスポンシブ：** モバイルファースト設計が必須

### バックエンド

- **BaaS：** Supabase
  - 認証機能（Supabase Auth）
  - データベース（PostgreSQL）
  - ストレージ（画像アップロード用）
- **AI：** Gemini 2.5 Flash API（Google AI Studio）

### データベース

- **DBMS：** Supabase 経由の PostgreSQL
- **主要テーブル：**
  - `user_profiles` - Supabase Auth 以外のユーザー拡張情報
  - `pages` - Wiki ページのメタデータ（キーワード、タイトル、作成者、タイムスタンプ）
  - `page_sections` - コンテンツセクション（概要、略歴、詳細説明、関連項目、参考文献）
  - `page_images` - ページにアップロードされた画像（Supabase Storage に保存）
  - `edit_history` - Wiki 形式編集の監査証跡

## コアアーキテクチャの概念

### ページ生成フロー

1. ユーザーがキーワードを入力 → `pages.keyword`に対する重複チェック（UNIQUE 制約）
2. 重複がなければ → Gemini API を呼び出して構造化コンテンツを生成
3. 公開前に編集可能なセクションを含むプレビューを表示
4. ユーザーが編集/確認 → データベースに保存（pages + page_sections）
5. 公開後は、誰でも（認証済みユーザー）セクションを編集可能（Wiki 形式）

### コンテンツ構造

各ページは 5 つの標準セクションで構成されます（`page_sections`に個別の行として保存）：

- `overview` - 概要
- `biography` - 略歴（該当する場合）
- `detail` - 詳細説明
- `related` - 関連項目
- `references` - 参考文献

### 編集の哲学

- **誰でも編集可能**（Wikipedia 形式） - 認証済みユーザーはどのセクションでも編集可能
- **編集履歴の追跡** - `edit_history`テーブルがすべての変更を記録（変更前/変更後の内容を JSONB として保存）
- **再生成** - ページ作成者は最新情報で AI による完全再生成をトリガー可能
- **論理削除** - ページは物理削除ではなく`is_deleted`フラグを使用

### セキュリティ（Supabase RLS）

Row Level Security ポリシーによる制約：

- 削除されていないページへの公開読み取りアクセス
- 認証済みユーザーはページ作成とセクション編集が可能
- 作成者のみが自分のページを削除/再生成可能
- アップロードしたユーザーのみが自分の画像を削除可能

## データベース設計原則

- **正規化：** 第 3 正規形
- **命名規則：** スネークケース（例：`created_at`、`user_id`）
- **主キー：** `gen_random_uuid()`を使用した UUID
- **タイムスタンプ：** 自動更新トリガー付きの`TIMESTAMPTZ`
- **外部キー：** 適切な箇所でカスケード削除を使用
- **全文検索：** 日本語対応のタイトルとコンテンツ用 GIN インデックス

### 重要な制約

- `pages.keyword` - UNIQUE 制約（ページの重複を防止）
- `page_sections.section_type` - 固定値の ENUM 型
- `page_sections` - (page_id, section_type)の UNIQUE 制約
- 画像アップロード - CHECK 制約で 5MB 最大ファイルサイズを強制

## 主要機能（MVP）

1. **ユーザー認証** - Supabase Auth によるメール/パスワード認証
2. **ページ生成** - キーワード → ローディング状態付きの AI 生成 Wiki ページ
3. **ページ表示** - セクション、画像、メタデータを含む Wikipedia 風レイアウト
4. **セクション編集** - セクションごとの WYSIWYG モーダルエディタ
5. **画像アップロード** - Supabase Storage への手動アップロード（AI 画像生成なし）
6. **検索** - タイトルとコンテンツ全体の全文検索
7. **ページ管理** - 削除（論理削除）、再生成（作成者のみ）

### 将来の機能（Phase 2 以降）

- スパム/荒らし対策（レート制限、コンテンツフィルタリング）
- ページ編集の通知機能
- PDF/Markdown エクスポート
- カテゴリ/タグ機能
- 編集履歴ビューア UI
- ブックマーク/お気に入り機能

## API ルート（想定）

```
POST   /api/pages/generate              - キーワードから新規ページを生成
GET    /api/pages                       - ページ一覧を取得（ページネーション付き）
GET    /api/pages/:id                   - セクション付きのページを取得
PUT    /api/pages/:id/sections/:sectionId - セクションコンテンツを更新
POST   /api/pages/:id/regenerate        - ページコンテンツを再生成
DELETE /api/pages/:id                   - ページを論理削除
POST   /api/pages/:id/images            - 画像をアップロード
GET    /api/search?q=keyword            - ページを検索
```

## 開発ガイドライン

### 機能実装時の注意点

**ページ生成：**

- Gemini API 呼び出し中は進捗インジケーター付きのローディング状態を表示
- API 失敗時は再試行オプション付きで適切にハンドリング
- 公開前に必ずプレビューを表示
- 各セクションを正しい`order`値で`page_sections`に個別に保存

**編集：**

- ツールバー（太字、斜体、リンク、リスト、見出し）付きの WYSIWYG エディタを使用
- 編集を`edit_history`テーブルに記録（previous_content、new_content を JSONB として保存）
- セクション変更時に親の`pages.updated_at`を更新（トリガーが存在）
- 楽観的 UI 更新を実装

**検索：**

- 'japanese'言語設定で PostgreSQL の全文検索を使用
- `to_tsvector()`カラムの GIN インデックスを活用
- ページネーションを実装（1 ページあたり 10 件を推奨）

**画像処理：**

- Supabase Storage バケット`page-images`にアップロード
- RLS ポリシー適用のためパスを`{user_id}/{filename}`として保存
- `page_images`テーブルにメタデータを記録（URL、キャプション、file_size、mime_type）
- バリデーション：JPEG/PNG/GIF のみ、最大 5MB

### データベースとの連携

**Supabase クライアントの使用方法：**

- 常に Supabase クライアントのメソッドを使用（RLS を自動処理）
- 結合には`.select('*, user_profiles(*)')`を推奨
- アクティブなページには`.eq('is_deleted', false)`フィルタを使用
- 挿入時はデータベースに UUID とタイムスタンプを生成させる

**認識すべきトリガー：**

- `update_updated_at_column()` - すべての主要テーブルの`updated_at`を自動更新
- `set_deleted_at()` - `is_deleted`が true になったときに`deleted_at`を自動設定
- `update_page_updated_at()` - セクション変更時に親ページを更新

### 利用可能なビュー

- `pages_with_creator` - 作成者のユーザー名と結合されたページ
- `page_details` - section_count と image_count を含むページ

## デザインシステムリファレンス

### カラー（TailwindCSS）

- プライマリ：Blue-500 (#3B82F6)、ホバー時は Blue-600
- セカンダリ：Gray-500 (#6B7280)
- 背景：White、Gray-50、Gray-100
- テキスト：Gray-900（本文）、Gray-500（副次的）
- 状態：Green-500（成功）、Red-500（エラー）、Amber-500（警告）

### タイポグラフィ

- フォント：-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans JP", sans-serif
- 見出し：H1（36px/700）、H2（30px/600）、H3（24px/600）
- 本文：16px / line-height 1.6

### アクセシビリティ要件

- WCAG 2.1 AA 準拠（最低 4.5:1 のコントラスト比）
- すべての機能でキーボードナビゲーション対応
- 適切な見出し階層を持つセマンティック HTML
- 動的コンテンツ（モーダル、ローディング状態）の ARIA ラベル
- ランドマークロールによるスクリーンリーダー対応

## パフォーマンス目標

- ページ読み込み：3 秒未満
- 同時ページ生成：キュー/レート制限で処理（Phase 2）
- 画像最適化：遅延読み込み、レスポンシブ画像、WebP 形式
- コード分割：Next.js の動的インポートを使用
- キャッシング：データ取得に SWR/React Query を使用

## 非機能要件

- サービス稼働率：99%以上（Supabase/Vercel の SLA に依存）
- HTTPS 通信のみ
- シークレット情報は環境変数で管理（Gemini API キー、Supabase 認証情報）
- フォームの XSS/CSRF 対策
- クライアントとサーバー両方での入力バリデーション

## ドキュメント参照

詳細な仕様書は`/docs`に格納されています：

- `要件定義書.md` - 要件仕様書
- `画面設計書.md` - 画面設計と UI コンポーネント（10 画面を定義）
- `データベース詳細設計書.md` - 完全なデータベーススキーマ、インデックス、RLS ポリシー

## 開発フェーズ

**Phase 1（MVP - 2 ～ 3 ヶ月）：**

- Week 1-2：プロジェクトセットアップ、認証機能
- Week 3-4：ページ生成（Gemini API 連携）
- Week 5-6：ページ表示と編集機能
- Week 7-8：検索、画像アップロード
- Week 9-10：テスト・バグ修正
- Week 11-12：デプロイ

**Phase 2（3 ～ 6 ヶ月後）：** セキュリティ/スパム対策、通知機能、エクスポート機能

## 成功指標（KPI）

**MVP：**

- 登録ユーザー数：50 人
- 生成ページ数：100 ページ
- 月間アクティブユーザー：30 人

**Phase 2：**

- 登録ユーザー数：500 人
- 生成ページ数：500 ページ以上
- 編集回数：200 回/月
- 検索回数：500 回/月
