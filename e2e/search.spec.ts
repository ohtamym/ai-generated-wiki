import { test, expect } from '@playwright/test';
import { generateTestUser, signUp, login, generateAndPublishPage, search, randomString } from './helpers';

test.describe('検索フロー', () => {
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

  test('キーワードで検索できる', async ({ page }) => {
    const keyword = `検索テスト_${randomString()}`;

    // ページを生成して公開
    await generateAndPublishPage(page, keyword);

    // トップページに戻る
    await page.goto('/');

    // 検索を実行
    await search(page, keyword);

    // 検索結果ページが表示されることを確認
    await expect(page).toHaveURL(/\/search\?q=/);

    // 検索結果ヘッダーが表示されることを確認
    await expect(page.getByText(`検索結果: "${keyword}"`, { exact: false })).toBeVisible();

    // 検索結果に作成したページが表示されることを確認（記事カード内のリンク）
    await expect(page.getByRole('link').filter({ hasText: keyword }).first()).toBeVisible();
  });

  test('検索結果からページに遷移できる', async ({ page }) => {
    const keyword = `遷移テスト_${randomString()}`;

    // ページを生成して公開
    const pageId = await generateAndPublishPage(page, keyword);

    // トップページに戻る
    await page.goto('/');

    // 検索を実行
    await search(page, keyword);

    // 検索結果が表示されることを確認
    await expect(page.getByText('1件の結果が見つかりました')).toBeVisible();

    // ページIDを含むリンクをクリック（タイトルではなくhref属性でマッチング）
    await page.locator(`a[href="/pages/${pageId}"]`).click();

    // ページ詳細画面に遷移することを確認
    await expect(page).toHaveURL(`/pages/${pageId}`);
  });

  test('検索結果が0件の場合、適切なメッセージが表示される', async ({ page }) => {
    const keyword = `存在しないキーワード_${randomString()}`;

    await page.goto('/');

    // 検索を実行
    await search(page, keyword);

    // 検索結果ページが表示されることを確認
    await expect(page).toHaveURL(/\/search\?q=/);

    // 0件のメッセージが表示されることを確認
    await expect(page.locator('text=該当するページが見つかりませんでした')).toBeVisible();

    // 新しいページを作成するボタンが表示されることを確認（鍵括弧使用）
    await expect(page.getByRole('button', { name: `「${keyword}」のページを作成` })).toBeVisible();
  });

  test('検索結果0件から新規作成できる', async ({ page }) => {
    const keyword = `新規作成テスト_${randomString()}`;

    await page.goto('/');

    // 存在しないキーワードで検索
    await search(page, keyword);

    // 新しいページを作成するボタンをクリック（鍵括弧使用）
    await page.getByRole('button', { name: `「${keyword}」のページを作成` }).click();

    // ページ生成画面に遷移することを確認
    await expect(page).toHaveURL(/\/pages\/new/);

    // キーワードが自動入力されていることを確認
    const input = page.locator('input#keyword');
    await expect(input).toHaveValue(keyword);
  });

  test.skip('ページネーションが機能する', async ({ page }) => {
    // 複数のページを生成（11ページ以上）
    const baseKeyword = `ページネーション_${randomString()}`;

    // 11ページ生成（1ページあたり10件表示のため、2ページ目が必要）
    for (let i = 1; i <= 11; i++) {
      await generateAndPublishPage(page, `${baseKeyword}_${i}`);
    }

    // 検索を実行
    await page.goto('/');
    await search(page, baseKeyword);

    // 1ページ目に10件表示されることを確認
    const firstPageResults = page.locator('article');
    await expect(firstPageResults).toHaveCount(10);

    // 次へボタンが表示されることを確認
    await expect(page.locator('button:has-text("次へ")')).toBeVisible();

    // 次へボタンをクリック
    await page.click('button:has-text("次へ")');

    // URLにpage=2が含まれることを確認
    await expect(page).toHaveURL(/page=2/);

    // 2ページ目に1件表示されることを確認
    await expect(firstPageResults).toHaveCount(1);

    // 前へボタンが表示されることを確認
    await expect(page.locator('button:has-text("前へ")')).toBeVisible();
  });

  test('ヘッダーの検索ボックスから検索できる', async ({ page }) => {
    const keyword = `ヘッダー検索_${randomString()}`;

    // ページを生成して公開
    await generateAndPublishPage(page, keyword);

    // トップページに戻る
    await page.goto('/');

    // ヘッダーの検索ボックスに入力（デスクトップ表示）
    const searchInput = page.locator('header input[placeholder*="検索"]').first();
    await searchInput.fill(keyword);

    // Enterキーを押す
    await searchInput.press('Enter');

    // 検索結果ページが表示されることを確認
    await expect(page).toHaveURL(/\/search\?q=/);

    // 検索結果に作成したページが表示されることを確認
    await expect(page.getByRole('link').filter({ hasText: keyword }).first()).toBeVisible();
  });
});
