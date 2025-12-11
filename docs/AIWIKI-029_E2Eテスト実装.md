# AIWIKI-029 E2Eテスト実装

## 概要

Playwrightを使用したE2E（End-to-End）テストの実装。主要なユーザーフローをテストし、アプリケーションの動作を自動検証する。

## 実施内容

### 1. Playwrightのセットアップ

#### インストール
```bash
npm install -D @playwright/test@latest
```

#### 設定ファイル
- `playwright.config.ts` - Playwright設定
  - テストディレクトリ: `./e2e`
  - タイムアウト: 30秒
  - リトライ: CI環境では2回
  - レポーター: HTML + リスト形式
  - ブラウザ: Chromium, Firefox, WebKit
  - モバイルデバイス: Pixel 5, iPhone 12
  - 開発サーバーの自動起動

### 2. テストヘルパー関数

#### `e2e/helpers.ts`
- `randomString()` - ランダムな文字列生成
- `generateTestUser()` - テスト用ユーザー情報生成
- `signUp()` - ユーザー登録実行
- `login()` - ログイン実行
- `logout()` - ログアウト実行
- `generateAndPublishPage()` - ページ生成→公開
- `editSection()` - セクション編集
- `deletePage()` - ページ削除
- `search()` - 検索実行

### 3. テストスイート

#### 3.1 認証フロー（`e2e/auth.spec.ts`）
- **テスト数**: 5件

**テストケース**:
1. ユーザー登録→ログインができる
2. ログイン→ログアウトができる
3. 不正な認証情報でログインできない
4. 未認証ユーザーは保護されたページにアクセスできない
5. ユーザー登録フォームのバリデーション

#### 3.2 ページ生成フロー（`e2e/page-generation.spec.ts`）
- **テスト数**: 5件

**テストケース**:
1. キーワードからページを生成→公開できる
2. プレビュー画面でセクションを編集してから公開できる
3. 重複するキーワードでページを生成しようとすると警告が表示される
4. 生成をキャンセルできる
5. 空のキーワードではページを生成できない

#### 3.3 ページ編集フロー（`e2e/page-editing.spec.ts`）
- **テスト数**: 5件

**テストケース**:
1. ページのセクションを編集できる
2. 他のユーザーが作成したページも編集できる（Wiki方式）
3. 編集をキャンセルできる
4. 未認証ユーザーは編集ボタンが表示されない
5. 空の内容では保存できない

#### 3.4 検索フロー（`e2e/search.spec.ts`）
- **テスト数**: 6件

**テストケース**:
1. キーワードで検索できる
2. 検索結果からページに遷移できる
3. 検索結果が0件の場合、適切なメッセージが表示される
4. 検索結果0件から新規作成できる
5. ページネーションが機能する
6. ヘッダーの検索ボックスから検索できる

#### 3.5 ページ削除フロー（`e2e/page-deletion.spec.ts`）
- **テスト数**: 6件

**テストケース**:
1. 作成者はページを削除できる
2. 他のユーザーは削除ボタンが表示されない
3. 削除確認ダイアログが表示される
4. 削除をキャンセルできる
5. 削除されたページは検索結果に表示されない
6. 削除されたページは一覧に表示されない

#### 3.6 レスポンシブテスト
- **テスト数**: 11件（3ファイルに分割）

**3.6.1 デスクトップテスト（`e2e/responsive-desktop.spec.ts`）**:
1. ヘッダーがデスクトップレイアウトで表示される
2. トップページのレイアウトが正しく表示される
3. ページ詳細画面が正しく表示される

**3.6.2 モバイルテスト（`e2e/responsive-mobile.spec.ts`）**:
4. ヘッダーがモバイルレイアウトで表示される
5. トップページのレイアウトが正しく表示される
6. ページ生成フォームがモバイルで正しく動作する
7. ページ詳細画面がモバイルで正しく表示される
8. 編集モーダルがモバイルで正しく表示される

**3.6.3 タブレットテスト（`e2e/responsive-tablet.spec.ts`）**:
9. タブレットでヘッダーが正しく表示される
10. タブレットでページカードが適切なレイアウトで表示される
11. タブレットでページ詳細画面が正しく表示される

**注記**: レスポンシブテストは、Playwrightの`test.use()`の制約により、デバイスタイプごとに別ファイルに分割されています。

### 4. package.json スクリプト

```json
{
  "scripts": {
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui",
    "test:e2e:debug": "playwright test --debug",
    "test:e2e:report": "playwright show-report"
  }
}
```

### 5. .gitignore 追加

```
# testing
/test-results/
/playwright-report/
/playwright/.cache/
```

## テスト実行方法

### 全テスト実行
```bash
npm run test:e2e
```

### UIモードで実行
```bash
npm run test:e2e:ui
```

### デバッグモード
```bash
npm run test:e2e:debug
```

### 特定のブラウザのみ実行
```bash
npx playwright test --project=chromium
npx playwright test --project=firefox
npx playwright test --project=webkit
npx playwright test --project=mobile-chrome
npx playwright test --project=mobile-safari
```

### レポート表示
```bash
npm run test:e2e:report
```

## テスト統計

- **総テストスイート数**: 8（レスポンシブテストを3ファイルに分割）
- **総テストケース数**: 38件
- **テストブラウザ**: 5種類（Chrome, Firefox, Safari, Mobile Chrome, Mobile Safari）
- **カバレッジ**: 主要な全ユーザーフロー

## テスト戦略

### テスト対象フロー
1. ✅ ユーザー登録→ログイン
2. ✅ ページ生成→公開
3. ✅ ページ閲覧→セクション編集
4. ✅ 検索→結果表示
5. ✅ ページ削除
6. ✅ レスポンシブデザイン（モバイル/デスクトップ/タブレット）

### テストの特徴
- **完全なユーザーフロー**: 実際のユーザー操作をシミュレート
- **クロスブラウザテスト**: 主要ブラウザ（Chrome, Firefox, Safari）で動作確認
- **マルチデバイステスト**: デスクトップ、タブレット、モバイルで検証
- **自動化**: CI/CDパイプラインに統合可能
- **視覚的フィードバック**: スクリーンショット、ビデオ、トレース記録

## 既知の制限事項

### AI生成の不確実性
- ページ生成テストは実際のGemini APIを使用するため、生成時間が60秒程度かかる場合がある
- API制限やネットワーク問題により失敗する可能性がある
- CI環境ではリトライが2回設定されている

### データベースの状態
- 各テストは独立した新規ユーザーとページを作成
- テスト実行後もデータベースにレコードが残る（論理削除されたページを含む）
- 定期的なデータベースクリーンアップが推奨される

## トラブルシューティング

### ユーザー登録後のメール認証エラー

**問題**: E2Eテストでユーザー登録後、「Confirm Your Signup」メールによる認証が必要でテストが失敗する

**原因**: Supabase Authのメール認証設定が有効になっている

**解決方法**:

1. **Supabaseダッシュボードで設定を変更（推奨）**
   - https://supabase.com/dashboard にアクセス
   - プロジェクトを選択
   - **Authentication** → **Settings** → **Email Auth**
   - 「**Confirm email**」または「**Enable email confirmations**」を **OFF** にする
   - **Save** をクリック

2. **コード側の確認**
   - `src/app/api/auth/signup/route.ts:60` で `email_confirm: true` が設定されていることを確認
   - これにより、APIレベルでメール認証をスキップしています

3. **テストヘルパーの改善**
   - `e2e/helpers.ts` の `signUp()` 関数は、成功メッセージの表示を待ってからリダイレクトを確認します
   - タイムアウトは10秒に設定されています

### デバッグ方法

テストが失敗した場合：

```bash
# デバッグモードで実行（ステップ実行可能）
npm run test:e2e:debug

# 失敗時のスクリーンショットを確認
# test-results/ ディレクトリに保存されます

# トレースファイルを確認
npm run test:e2e:report
```

## 今後の拡張

### Phase 2で追加すべきテスト
1. **画像アップロード機能のテスト**
   - 画像のアップロード
   - 画像の削除
   - ファイルサイズ・形式のバリデーション

2. **ページ再生成機能のテスト**
   - 再生成→プレビュー→公開フロー
   - 編集履歴の記録

3. **エラーハンドリングのテスト**
   - ネットワークエラー
   - APIエラー
   - タイムアウト

4. **パフォーマンステスト**
   - ページ読み込み時間
   - 大量データでのページネーション

5. **アクセシビリティテスト**
   - キーボードナビゲーション
   - スクリーンリーダー対応

## 完了条件

- ✅ Playwrightのセットアップ完了
- ✅ テストヘルパー関数の作成
- ✅ 主要フローのテスト実装（38件）
- ✅ レスポンシブテストの実装（デバイスごとに分割）
- ✅ package.jsonにスクリプト追加
- ✅ .gitignoreの更新
- ✅ ドキュメント作成

## 成果物

- `playwright.config.ts` - Playwright設定ファイル
- `e2e/helpers.ts` - テストヘルパー関数
- `e2e/auth.spec.ts` - 認証フローテスト（5件）
- `e2e/page-generation.spec.ts` - ページ生成フローテスト（5件）
- `e2e/page-editing.spec.ts` - ページ編集フローテスト（5件）
- `e2e/search.spec.ts` - 検索フローテスト（6件）
- `e2e/page-deletion.spec.ts` - ページ削除フローテスト（6件）
- `e2e/responsive-desktop.spec.ts` - デスクトップレスポンシブテスト（3件）
- `e2e/responsive-mobile.spec.ts` - モバイルレスポンシブテスト（5件）
- `e2e/responsive-tablet.spec.ts` - タブレットレスポンシブテスト（3件）
- `package.json` - テストスクリプト追加
- `.gitignore` - Playwright出力ファイル除外
- `docs/AIWIKI-029_E2Eテスト実装.md` - このドキュメント

## 参考資料

- [Playwright公式ドキュメント](https://playwright.dev/)
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- [Next.js Testing](https://nextjs.org/docs/app/building-your-application/testing)

---

**完了日**: 2025-10-27
**担当**: Claude
**ステータス**: ✅ 完了
