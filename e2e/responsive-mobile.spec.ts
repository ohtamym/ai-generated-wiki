import { test, expect, devices } from '@playwright/test';
import { generateTestUser, signUp, login, generateAndPublishPage, randomString } from './helpers';

// モバイル表示設定
test.use({ ...devices['iPhone 12'] });

test.describe('レスポンシブデザイン - モバイル', () => {
  let user: { username: string; email: string; password: string };

  test.beforeEach(async ({ page }) => {
    // 各テスト前にユーザー登録とログイン
    user = generateTestUser();
    await signUp(page, user);
    await login(page, user.email, user.password);
  });

  test('ヘッダーがモバイルレイアウトで表示される', async ({ page }) => {
    await page.goto('/');

    // ロゴが表示されることを確認
    await expect(page.locator('header a:has-text("Wiki Generator"), header a:has-text("Wiki Gen")')).toBeVisible();
  });

  test('トップページのレイアウトが正しく表示される', async ({ page }) => {
    // テスト用のページを作成
    await generateAndPublishPage(page, `モバイルテスト_${randomString()}`);

    await page.goto('/');

    // ページカードが縦に積まれることを確認（1列）
    const pageCards = page.locator('article');
    await expect(pageCards.first()).toBeVisible();

    // モバイルではカードが画面幅いっぱいに近い
    const firstCard = pageCards.first();
    const boundingBox = await firstCard.boundingBox();
    const viewport = page.viewportSize();

    if (boundingBox && viewport) {
      // カードが画面幅の70%以上を占めることを確認（マージンを考慮）
      expect(boundingBox.width).toBeGreaterThan(viewport.width * 0.7);
    }
  });

  test('ページ生成フォームがモバイルで正しく動作する', async ({ page }) => {
    await page.goto('/pages/new');

    // フォームが表示されることを確認
    await expect(page.locator('input[type="text"]')).toBeVisible();
    await expect(page.locator('button:has-text("生成する")')).toBeVisible();

    // モバイルでも入力できることを確認
    await page.fill('input[type="text"]', 'モバイルテスト');

    // 生成ボタンがタップ可能
    const generateButton = page.locator('button:has-text("生成する")');
    await expect(generateButton).toBeEnabled();
  });

  test('ページ詳細画面がモバイルで正しく表示される', async ({ page }) => {
    const keyword = `モバイル詳細_${randomString()}`;
    const pageId = await generateAndPublishPage(page, keyword);

    await page.goto(`/pages/${pageId}`);

    // タイトルが表示されることを確認
    await expect(page.locator('h1')).toContainText(keyword);

    // セクションが縦に積まれることを確認
    await expect(page.locator('text=概要')).toBeVisible();
    await expect(page.locator('text=略歴')).toBeVisible();

    // 編集ボタンがタップ可能
    const editButtons = page.locator('button:has-text("編集")');
    await expect(editButtons.first()).toBeVisible();
  });

  test('編集モーダルがモバイルで正しく表示される', async ({ page }) => {
    const keyword = `モバイル編集_${randomString()}`;
    const pageId = await generateAndPublishPage(page, keyword);

    await page.goto(`/pages/${pageId}`);

    // 編集ボタンをタップ
    const editButtons = page.locator('button:has-text("編集")');
    await editButtons.first().click();

    // モーダルが開くことを確認
    await expect(page.locator('text=セクションを編集')).toBeVisible();

    // テキストエリアが表示されることを確認
    await expect(page.locator('textarea')).toBeVisible();

    // モバイルでテキストエリアが適切なサイズであることを確認
    const textarea = page.locator('textarea');
    const textareaBoundingBox = await textarea.boundingBox();
    const viewport = page.viewportSize();

    if (textareaBoundingBox && viewport) {
      // テキストエリアが画面幅の大部分を占めることを確認
      expect(textareaBoundingBox.width).toBeGreaterThan(viewport.width * 0.6);
    }

    // 保存ボタンとキャンセルボタンがタップ可能
    await expect(page.locator('button:has-text("保存")')).toBeVisible();
    await expect(page.locator('button:has-text("キャンセル")')).toBeVisible();
  });
});
