import { test, expect } from '@playwright/test';
import { generateTestUser, signUp, login, generateAndPublishPage, randomString } from './helpers';

test.describe('ページ生成フロー', () => {
  let user: { username: string; email: string; password: string };

  test.beforeEach(async ({ page }) => {
    // 各テスト前にユーザー登録とログイン
    user = generateTestUser();
    await signUp(page, user);
    await login(page, user.email, user.password);
  });

  // Gemini APIのレート制限を回避するため、各テスト後に待機
  test.afterEach(async () => {
    await new Promise(resolve => setTimeout(resolve, 15000)); // 15秒待機
  });

  test('キーワードからページを生成→公開できる', async ({ page }) => {
    const keyword = `テストキーワード_${randomString()}`;

    // ページを生成して公開
    const pageId = await generateAndPublishPage(page, keyword);

    // ページ詳細画面が表示されることを確認
    await expect(page).toHaveURL(`/pages/${pageId}`);

    // ページタイトルが表示されることを確認
    await expect(page.locator('h1')).toContainText(keyword);

    // 5つのセクションが生成されていることを確認
    await expect(page.locator('h2:has-text("概要")').first()).toBeVisible();
    await expect(page.locator('h2:has-text("略歴")').first()).toBeVisible();
    await expect(page.locator('h2:has-text("詳細説明")').first()).toBeVisible();
    await expect(page.locator('h2:has-text("関連項目")').first()).toBeVisible();
    await expect(page.locator('h2:has-text("参考文献")').first()).toBeVisible();
  });

  test('プレビュー画面でセクションを編集してから公開できる', async ({ page }) => {
    const keyword = `編集テスト_${randomString()}`;

    // 新規作成ページへ移動
    await page.goto('/pages/new');

    // キーワード入力フィールドを特定
    const inputField = page.locator('input#keyword');
    await inputField.clear();
    await inputField.pressSequentially(keyword, { delay: 100 });

    // ボタンが有効になるまで待つ
    const generateButton = page.locator('button:has-text("生成する")');
    await expect(generateButton).toBeEnabled({ timeout: 15000 });

    // 生成ボタンをクリック
    await generateButton.click();

    // プレビューページへの遷移を待つ
    await page.waitForURL('/pages/preview', { timeout: 120000 });

    // 概要セクションの編集ボタンをクリック
    const editButtons = page.locator('button:has-text("編集")');
    await editButtons.first().click();

    // モーダルが開くのを待つ（見出しを特定）
    await expect(page.locator('h2:has-text("セクションを編集")')).toBeVisible();

    // テキストエリアに編集内容を入力
    const customContent = 'これはプレビューでの編集テストです。';
    await page.locator('textarea').clear();
    await page.locator('textarea').fill(customContent);

    // 保存ボタンをクリック
    await page.click('button:has-text("保存")');

    // モーダルが閉じるのを待つ
    await expect(page.locator('h2:has-text("セクションを編集")')).not.toBeVisible({ timeout: 10000 });

    // アラートダイアログを自動的に閉じるハンドラーを設定
    page.on('dialog', dialog => dialog.accept());

    // 公開ボタンをクリック
    await page.click('button:has-text("公開する")');

    // ページ詳細画面への遷移を待つ
    await page.waitForURL(/\/pages\/[a-f0-9-]+/, { timeout: 30000 });

    // 編集した内容が反映されていることを確認
    await expect(page.getByText(customContent, { exact: false })).toBeVisible({ timeout: 10000 });
  });

  test('重複するキーワードでページを生成しようとすると警告が表示される', async ({ page }) => {
    const keyword = `重複テスト_${randomString()}`;

    // 1回目のページ生成
    await generateAndPublishPage(page, keyword);

    // トップページに戻る
    await page.goto('/');

    // 2回目のページ生成を試みる
    await page.goto('/pages/new');
    const inputField = page.locator('input#keyword');
    await inputField.clear();
    await inputField.pressSequentially(keyword, { delay: 100 });

    const generateButton = page.locator('button:has-text("生成する")');
    await expect(generateButton).toBeEnabled({ timeout: 15000 });
    await generateButton.click();

    // 重複警告が表示されることを確認（見出しを特定）
    await expect(page.locator('p.text-sm.font-semibold:has-text("このキーワードのページは既に存在します")')).toBeVisible({ timeout: 10000 });

    // 既存ページへのリンクが表示されることを確認
    await expect(page.locator('a:has-text("ページを見る")')).toBeVisible();
  });

  test('生成をキャンセルできる', async ({ page }) => {
    const keyword = `キャンセルテスト_${randomString()}`;

    // 新規作成ページへ移動
    await page.goto('/pages/new');

    // キーワード入力フィールドを特定
    const inputField = page.locator('input#keyword');
    await inputField.clear();
    await inputField.pressSequentially(keyword, { delay: 100 });

    // ボタンが有効になるまで待つ
    const generateButton = page.locator('button:has-text("生成する")');
    await expect(generateButton).toBeEnabled({ timeout: 15000 });

    // 生成ボタンをクリック
    await generateButton.click();

    // プレビューページへの遷移を待つ
    await page.waitForURL('/pages/preview', { timeout: 120000 });

    // キャンセルボタンをクリック
    await page.click('button:has-text("キャンセル")');

    // カスタムモーダルが表示されることを確認
    await expect(page.locator('text=ページ作成をキャンセルしますか？')).toBeVisible();

    // モーダル内の「キャンセルする」ボタンをクリック
    await page.click('button:has-text("キャンセルする")');

    // 新規作成ページにリダイレクトされることを確認
    await expect(page).toHaveURL('/pages/new', { timeout: 10000 });
  });

  test('空のキーワードではページを生成できない', async ({ page }) => {
    await page.goto('/pages/new');

    // 生成ボタンが無効化されていることを確認
    const generateButton = page.locator('button:has-text("生成する")');
    await expect(generateButton).toBeDisabled();

    // URLが変わっていないことを確認
    await expect(page).toHaveURL('/pages/new');
  });
});
