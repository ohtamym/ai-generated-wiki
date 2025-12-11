import { test, expect } from '@playwright/test';
import { generateTestUser, signUp, login, generateAndPublishPage, editSection, randomString } from './helpers';

test.describe('ページ編集フロー', () => {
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

  test('ページのセクションを編集できる', async ({ page }) => {
    const keyword = `編集テスト_${randomString()}`;

    // ページを生成して公開
    const pageId = await generateAndPublishPage(page, keyword);

    // ページ詳細画面が表示されることを確認
    await expect(page).toHaveURL(`/pages/${pageId}`);

    // 概要セクションを編集
    const newContent = `編集されたコンテンツ: ${randomString()}`;

    // 最初の編集ボタン（概要セクション）をクリック
    await page.getByRole('button', { name: '編集' }).first().click();

    // モーダルが開くのを待つ
    await expect(page.getByText('セクションを編集')).toBeVisible();

    // テキストエリアの内容をクリアして新しい内容を入力
    await page.locator('textarea').clear();
    await page.locator('textarea').fill(newContent);

    // 保存ボタンをクリック
    await page.getByRole('button', { name: '保存' }).click();

    // モーダルが閉じるのを待つ
    await expect(page.getByText('セクションを編集')).not.toBeVisible({ timeout: 30000 });

    // 成功メッセージを待つ
    await expect(page.getByText('保存しました')).toBeVisible({ timeout: 10000 });

    // 編集した内容が反映されていることを確認
    await expect(page.getByText(newContent, { exact: false })).toBeVisible();
  });

  test('他のユーザーが作成したページも編集できる（Wiki方式）', async ({ page }) => {
    // 最初のユーザーでページを作成
    const keyword = `Wiki編集テスト_${randomString()}`;
    const pageId = await generateAndPublishPage(page, keyword);

    // ログアウト
    const userMenuButton = page.getByRole('button', { name: 'ユーザーメニュー' });
    await userMenuButton.click();
    await page.getByRole('button', { name: 'ログアウト' }).click();

    // 2番目のユーザーでログイン
    const user2 = generateTestUser();
    await signUp(page, user2);
    await login(page, user2.email, user2.password);

    // 最初のユーザーが作成したページにアクセス
    await page.goto(`/pages/${pageId}`);

    // 編集ボタンが表示されることを確認（Wiki方式: 誰でも編集可能）
    await expect(page.getByRole('button', { name: '編集' }).first()).toBeVisible();

    // セクションを編集
    const newContent = `他のユーザーによる編集: ${randomString()}`;
    await page.getByRole('button', { name: '編集' }).first().click();

    // モーダルが開くのを待つ
    await expect(page.getByText('セクションを編集')).toBeVisible();

    // テキストエリアの内容をクリアして新しい内容を入力
    await page.locator('textarea').clear();
    await page.locator('textarea').fill(newContent);

    // 保存ボタンをクリック
    await page.getByRole('button', { name: '保存' }).click();

    // モーダルが閉じるのを待つ
    await expect(page.getByText('セクションを編集')).not.toBeVisible({ timeout: 30000 });

    // 成功メッセージを待つ
    await expect(page.getByText('保存しました')).toBeVisible({ timeout: 10000 });

    // 編集した内容が反映されていることを確認
    await expect(page.getByText(newContent, { exact: false })).toBeVisible();
  });

  test('編集をキャンセルできる', async ({ page }) => {
    const keyword = `キャンセルテスト_${randomString()}`;

    // ページを生成して公開
    const pageId = await generateAndPublishPage(page, keyword);

    // 編集ボタンをクリック
    await page.getByRole('button', { name: '編集' }).first().click();

    // モーダルが開くのを待つ
    await expect(page.getByText('セクションを編集')).toBeVisible();

    // テキストエリアに編集内容を入力
    await page.locator('textarea').fill('これはキャンセルされる編集です');

    // キャンセルボタンをクリック
    await page.getByRole('button', { name: 'キャンセル' }).click();

    // モーダルが閉じることを確認
    await expect(page.getByText('セクションを編集')).not.toBeVisible({ timeout: 5000 });

    // 編集内容が反映されていないことを確認
    await expect(page.getByText('これはキャンセルされる編集です')).not.toBeVisible();
  });

  test('未認証ユーザーは編集ボタンが表示されない', async ({ page }) => {
    const keyword = `認証テスト_${randomString()}`;

    // ページを生成して公開
    const pageId = await generateAndPublishPage(page, keyword);

    // ログアウト
    const userMenuButton = page.getByRole('button', { name: 'ユーザーメニュー' });
    await userMenuButton.click();
    await page.getByRole('button', { name: 'ログアウト' }).click();

    // 未認証でページにアクセス
    await page.goto(`/pages/${pageId}`);

    // 編集ボタンが表示されないことを確認
    await expect(page.getByRole('button', { name: '編集' }).first()).not.toBeVisible();
  });

  test('空の内容では保存できない', async ({ page }) => {
    const keyword = `バリデーションテスト_${randomString()}`;

    // ページを生成して公開
    const pageId = await generateAndPublishPage(page, keyword);

    // 編集ボタンをクリック
    await page.getByRole('button', { name: '編集' }).first().click();

    // モーダルが開くのを待つ
    await expect(page.getByText('セクションを編集')).toBeVisible();

    // テキストエリアを空にする
    await page.locator('textarea').clear();

    // 保存ボタンをクリック
    await page.getByRole('button', { name: '保存' }).click();

    // エラーメッセージが表示されることを確認
    await expect(page.getByText('コンテンツを入力してください')).toBeVisible({ timeout: 10000 });

    // モーダルが開いたままであることを確認（保存失敗）
    await expect(page.getByText('セクションを編集')).toBeVisible();
  });
});
