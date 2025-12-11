import { test, expect, devices } from '@playwright/test';
import { generateTestUser, signUp, login, generateAndPublishPage, randomString } from './helpers';

// デスクトップ表示設定
test.use({ ...devices['Desktop Chrome'] });

test.describe('レスポンシブデザイン - デスクトップ', () => {
  let user: { username: string; email: string; password: string };

  test.beforeEach(async ({ page }) => {
    // 各テスト前にユーザー登録とログイン
    user = generateTestUser();
    await signUp(page, user);
    await login(page, user.email, user.password);
  });

  test('ヘッダーがデスクトップレイアウトで表示される', async ({ page }) => {
    await page.goto('/');

    // ロゴが表示されることを確認
    await expect(page.locator('header a:has-text("Wiki Generator")')).toBeVisible();

    // 検索ボックスが表示されることを確認
    await expect(page.locator('header input[placeholder*="検索"]')).toBeVisible();
  });

  test('トップページのレイアウトが正しく表示される', async ({ page }) => {
    // テスト用のページを複数作成
    await generateAndPublishPage(page, `デスクトップテスト1_${randomString()}`);
    await generateAndPublishPage(page, `デスクトップテスト2_${randomString()}`);

    await page.goto('/');

    // ページカードがグリッドレイアウトで表示されることを確認
    const pageCards = page.locator('article');
    await expect(pageCards.first()).toBeVisible();

    // デスクトップではカードが横に並ぶ（幅が適切）
    const firstCard = pageCards.first();
    const boundingBox = await firstCard.boundingBox();
    expect(boundingBox?.width).toBeLessThan(600); // カードは画面幅いっぱいではない
  });

  test('ページ詳細画面が正しく表示される', async ({ page }) => {
    const keyword = `デスクトップ詳細_${randomString()}`;
    const pageId = await generateAndPublishPage(page, keyword);

    await page.goto(`/pages/${pageId}`);

    // タイトルが表示されることを確認
    await expect(page.locator('h1')).toContainText(keyword);

    // セクションが表示されることを確認
    await expect(page.locator('text=概要')).toBeVisible();
    await expect(page.locator('text=略歴')).toBeVisible();

    // 編集ボタンが表示されることを確認
    const editButtons = page.locator('button:has-text("編集")');
    await expect(editButtons.first()).toBeVisible();
  });
});
