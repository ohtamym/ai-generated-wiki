import { test, expect, devices } from '@playwright/test';
import { generateTestUser, signUp, login, generateAndPublishPage, randomString } from './helpers';

// タブレット表示設定
test.use({ ...devices['iPad Pro'] });

test.describe('レスポンシブデザイン - タブレット', () => {
  let user: { username: string; email: string; password: string };

  test.beforeEach(async ({ page }) => {
    // 各テスト前にユーザー登録とログイン
    user = generateTestUser();
    await signUp(page, user);
    await login(page, user.email, user.password);
  });

  test('タブレットでヘッダーが正しく表示される', async ({ page }) => {
    await page.goto('/');

    // ヘッダーが表示されることを確認
    await expect(page.locator('header')).toBeVisible();

    // ロゴが表示されることを確認
    await expect(page.locator('header a:has-text("Wiki Generator")')).toBeVisible();
  });

  test('タブレットでページカードが適切なレイアウトで表示される', async ({ page }) => {
    // テスト用のページを作成
    await generateAndPublishPage(page, `タブレットテスト_${randomString()}`);

    await page.goto('/');

    // ページカードが表示されることを確認
    const pageCards = page.locator('article');
    await expect(pageCards.first()).toBeVisible();

    // タブレットではカードが2列または適切なグリッドで表示される
    const firstCard = pageCards.first();
    const boundingBox = await firstCard.boundingBox();
    const viewport = page.viewportSize();

    if (boundingBox && viewport) {
      // カードが画面幅の30-80%を占めることを確認（2列レイアウトを想定）
      expect(boundingBox.width).toBeLessThan(viewport.width * 0.8);
      expect(boundingBox.width).toBeGreaterThan(viewport.width * 0.3);
    }
  });

  test('タブレットでページ詳細画面が正しく表示される', async ({ page }) => {
    const keyword = `タブレット詳細_${randomString()}`;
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
