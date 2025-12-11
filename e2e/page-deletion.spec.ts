import { test, expect } from '@playwright/test';
import { generateTestUser, signUp, login, generateAndPublishPage, deletePage, randomString } from './helpers';

test.describe('ページ削除フロー', () => {
  let user: { username: string; email: string; password: string };

  test.beforeEach(async ({ page }) => {
    // 各テスト前にユーザー登録とログイン
    user = generateTestUser();
    await signUp(page, user);
    await login(page, user.email, user.password);
  });

  // Gemini APIのレート制限を回避するため、各テスト後に待機
  test.afterEach(async () => {
    await new Promise(resolve => setTimeout(resolve, 60000)); // 60秒待機
  });

  test('作成者はページを削除できる', async ({ page }) => {
    const keyword = `削除テスト_${randomString()}`;

    // ページを生成して公開
    const pageId = await generateAndPublishPage(page, keyword);

    // ページ詳細画面が表示されることを確認
    await expect(page).toHaveURL(`/pages/${pageId}`);

    // 削除ボタンが表示されることを確認（作成者のみ）
    await expect(page.getByRole('button', { name: '削除' })).toBeVisible();

    // ページを削除
    await deletePage(page);

    // トップページにリダイレクトされることを確認
    await expect(page).toHaveURL('/');

    // 削除したページにアクセスしようとするとエラーページになることを確認
    await page.goto(`/pages/${pageId}`);
    await expect(page.getByText('ページが見つかりません')).toBeVisible({ timeout: 10000 });
  });

  test('他のユーザーは削除ボタンが表示されない', async ({ page }) => {
    const keyword = `権限テスト_${randomString()}`;

    // ページを生成して公開
    const pageId = await generateAndPublishPage(page, keyword);

    // ログアウト
    const userMenuButton = page.getByRole('button', { name: 'ユーザーメニュー' });
    await userMenuButton.click();
    await page.getByRole('button', { name: 'ログアウト' }).click();

    // 別のユーザーでログイン
    const user2 = generateTestUser();
    await signUp(page, user2);
    await login(page, user2.email, user2.password);

    // 最初のユーザーが作成したページにアクセス
    await page.goto(`/pages/${pageId}`);

    // 削除ボタンが表示されないことを確認
    await expect(page.getByRole('button', { name: '削除' })).not.toBeVisible();
  });

  test('削除確認ダイアログが表示される', async ({ page }) => {
    const keyword = `確認ダイアログテスト_${randomString()}`;

    // ページを生成して公開
    const pageId = await generateAndPublishPage(page, keyword);

    // 削除ボタンをクリック
    await page.getByRole('button', { name: '削除' }).click();

    // 削除確認ダイアログが表示されることを確認
    await expect(page.getByText('このページを削除すると')).toBeVisible();
    await expect(page.getByText('この操作は取り消せません')).toBeVisible();

    // 削除ダイアログに削除ボタンとキャンセルボタンがあることを確認
    await expect(page.getByRole('button', { name: '削除する' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'キャンセル' })).toBeVisible();
  });

  test('削除をキャンセルできる', async ({ page }) => {
    const keyword = `キャンセルテスト_${randomString()}`;

    // ページを生成して公開
    const pageId = await generateAndPublishPage(page, keyword);

    // 削除ボタンをクリック
    await page.getByRole('button', { name: '削除' }).click();

    // 確認ダイアログでキャンセルをクリック
    await page.getByRole('button', { name: 'キャンセル' }).click();

    // ダイアログが閉じることを確認
    await expect(page.getByText('このページを削除すると')).not.toBeVisible({ timeout: 5000 });

    // ページが削除されていないことを確認（URLが変わっていない）
    await expect(page).toHaveURL(`/pages/${pageId}`);

    // ページが表示されたまま（h1要素が存在することを確認）
    await expect(page.locator('h1').first()).toBeVisible();
  });

  test('削除されたページは検索結果に表示されない', async ({ page }) => {
    const keyword = `検索非表示テスト_${randomString()}`;

    // ページを生成して公開
    const pageId = await generateAndPublishPage(page, keyword);

    // 検索で見つかることを確認（ページIDでリンクが存在することを確認）
    await page.goto('/');
    await page.fill('input[placeholder*="検索"]', keyword);
    await page.keyboard.press('Enter');
    await page.waitForURL(/\/search\?q=/);
    await expect(page.locator(`a[href="/pages/${pageId}"]`)).toBeVisible();

    // ページに戻って削除
    await page.goto(`/pages/${pageId}`);
    await deletePage(page);

    // 再度検索
    await page.goto('/');
    await page.fill('input[placeholder*="検索"]', keyword);
    await page.keyboard.press('Enter');
    await page.waitForURL(/\/search\?q=/);

    // 検索結果に表示されないことを確認
    await expect(page.getByText('該当するページが見つかりませんでした')).toBeVisible();
  });

  test('削除されたページは一覧に表示されない', async ({ page }) => {
    const keyword = `一覧非表示テスト_${randomString()}`;

    // ページを生成して公開
    const pageId = await generateAndPublishPage(page, keyword);

    // トップページに戻る
    await page.goto('/');

    // 一覧に表示されることを確認（ページIDでリンクが存在することを確認）
    await expect(page.locator(`a[href="/pages/${pageId}"]`)).toBeVisible({ timeout: 10000 });

    // ページに戻って削除
    await page.goto(`/pages/${pageId}`);
    await deletePage(page);

    // トップページの一覧に表示されないことを確認
    await expect(page.locator(`a[href="/pages/${pageId}"]`)).not.toBeVisible();
  });
});
