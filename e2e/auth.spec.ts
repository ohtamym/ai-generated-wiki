import { test, expect } from '@playwright/test';
import { generateTestUser, signUp, login } from './helpers';

test.describe('認証フロー', () => {
  test('ユーザー登録→ログインができる', async ({ page }) => {
    const user = generateTestUser();

    // ユーザー登録
    await signUp(page, user);

    // ログインページが表示されることを確認
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator('h1')).toContainText('ログイン');

    // ログイン
    await login(page, user.email, user.password);

    // トップページにリダイレクトされることを確認
    await expect(page).toHaveURL('/');

    // ヘッダーにユーザー名が表示されることを確認
    await expect(page.locator('text=' + user.username.substring(0, 1).toUpperCase())).toBeVisible();
  });

  test('ログイン→ログアウトができる', async ({ page }) => {
    const user = generateTestUser();

    // ユーザー登録とログイン
    await signUp(page, user);
    await login(page, user.email, user.password);

    // ログインしていることを確認
    await expect(page).toHaveURL('/');

    // ユーザーメニューを開く
    const userButton = page.locator('button').filter({ hasText: user.username.substring(0, 1).toUpperCase() });
    await userButton.click();

    // ログアウトボタンをクリック
    await page.click('button:has-text("ログアウト")');

    // トップページにリダイレクトされることを確認
    await expect(page).toHaveURL('/');

    // ログインボタンが表示されることを確認（ログアウト成功）
    await expect(page.locator('a:has-text("ログイン")')).toBeVisible();
  });

  test('不正な認証情報でログインできない', async ({ page }) => {
    await page.goto('/login');

    // 存在しないユーザーでログイン試行
    await page.fill('input[type="email"]', 'nonexistent@example.com');
    await page.fill('input[type="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');

    // エラーメッセージが表示されることを確認
    await expect(page.locator('text=メールアドレスまたはパスワードが正しくありません')).toBeVisible({ timeout: 5000 });

    // ログインページに留まることを確認
    await expect(page).toHaveURL(/\/login/);
  });

  test('未認証ユーザーは保護されたページにアクセスできない', async ({ page }) => {
    // 未認証でページ生成画面にアクセス
    await page.goto('/pages/new');

    // ログインページにリダイレクトされることを確認
    await expect(page).toHaveURL(/\/login/);
  });

  test('ユーザー登録フォームのバリデーション', async ({ page }) => {
    await page.goto('/signup');

    // パスワードが短い場合
    await page.fill('input[type="text"]', 'testuser');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', '123'); // 8文字未満
    await page.fill('input[placeholder*="確認"]', '123');

    // バリデーションエラーを確認（HTML5バリデーション）
    const passwordInput = page.locator('input[type="password"]').first();
    const validationMessage = await passwordInput.evaluate((el: HTMLInputElement) => el.validationMessage);

    // パスワードが短いことを示すメッセージがあるか、カスタムバリデーションが動作するか確認
    // 注：ブラウザによってメッセージが異なる場合があるため、登録ボタンが押せないことを確認
    await page.click('button[type="submit"]');

    // エラーメッセージまたはフォームが送信されないことを確認
    await expect(page).toHaveURL(/\/signup/); // まだ登録画面にいる
  });
});
