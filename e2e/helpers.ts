import { Page, expect } from '@playwright/test';

/**
 * テスト用のランダムな文字列を生成
 */
export function randomString(length: number = 6): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  // タイムスタンプも追加してユニーク性を保証
  result += Date.now().toString(36).slice(-4);
  return result;
}

/**
 * テスト用のユーザー情報を生成
 */
export function generateTestUser() {
  const random = randomString();
  return {
    username: `testuser_${random}`,
    email: `test_${random}@example.com`,
    password: `TestPass${random}123!`,
  };
}

/**
 * ユーザー登録を実行
 */
export async function signUp(page: Page, user: { username: string; email: string; password: string }) {
  await page.goto('/signup');

  await page.fill('input[type="text"]', user.username);
  await page.fill('input[type="email"]', user.email);
  await page.fill('input[type="password"]', user.password);
  await page.fill('input[placeholder*="確認"]', user.password);

  await page.click('button[type="submit"]');

  // 登録成功メッセージを待つ（Supabase処理に時間がかかる場合があるため長めに設定）
  await expect(page.locator('text=ユーザー登録に成功しました')).toBeVisible({ timeout: 30000 });

  // ログインページへのリダイレクトを待つ（3秒後に自動リダイレクト + ページロード時間）
  await page.waitForURL(/\/login/, { timeout: 10000 });
}

/**
 * ログインを実行
 */
export async function login(page: Page, email: string, password: string) {
  await page.goto('/login');

  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);

  await page.click('button[type="submit"]');

  // ログイン成功を待つ（トップページへのリダイレクト）
  await page.waitForURL('/');
}

/**
 * ログアウトを実行
 */
export async function logout(page: Page) {
  // デスクトップ表示でユーザーメニューを開く
  await page.click('button:has-text("ログアウト")');

  // トップページにリダイレクトされることを確認
  await expect(page).toHaveURL('/');
}

/**
 * ページを生成して公開
 * @param keyword ページのキーワード
 * @returns 生成されたページのID
 */
export async function generateAndPublishPage(page: Page, keyword: string): Promise<string> {
  // 新規作成ページへ移動
  await page.goto('/pages/new');

  // キーワード入力フィールドを特定
  const inputField = page.locator('input#keyword');

  // フィールドをクリアしてからキーワードを入力
  await inputField.clear();
  await inputField.pressSequentially(keyword, { delay: 100 });

  // ボタンが有効になるまで待つ
  const generateButton = page.locator('button:has-text("生成する")');
  await expect(generateButton).toBeEnabled({ timeout: 15000 });

  // 生成ボタンをクリック
  await generateButton.click();

  // 生成中の表示を待つ
  await expect(page.locator('text=ページを生成中')).toBeVisible({ timeout: 10000 });

  // プレビューページへの遷移を待つ（最大120秒）
  await page.waitForURL('/pages/preview', { timeout: 120000 });

  // アラートダイアログを自動的に閉じるハンドラーを設定
  page.on('dialog', dialog => dialog.accept());

  // 公開ボタンをクリック
  await page.click('button:has-text("公開する")');

  // ページ詳細画面への遷移を待つ
  await page.waitForURL(/\/pages\/[a-f0-9-]+/, { timeout: 30000 });

  // ページが完全にレンダリングされるまで待機
  await page.waitForLoadState('networkidle');

  // h1タイトル要素が表示されるまで待機
  await page.locator('h1').first().waitFor({ state: 'visible', timeout: 30000 });

  // URLからページIDを取得
  const url = page.url();
  const match = url.match(/\/pages\/([a-f0-9-]+)/);
  if (!match) {
    throw new Error('ページIDを取得できませんでした');
  }

  return match[1];
}

/**
 * セクションを編集
 */
export async function editSection(
  page: Page,
  sectionName: string,
  newContent: string
) {
  // セクションの編集ボタンをクリック
  await page.click(`button:has-text("編集"):near(:text("${sectionName}"))`);

  // モーダルが開くのを待つ
  await expect(page.locator('h2:has-text("セクションを編集")')).toBeVisible();

  // テキストエリアの内容をクリアして新しい内容を入力
  await page.locator('textarea').clear();
  await page.locator('textarea').fill(newContent);

  // 保存ボタンをクリック
  await page.click('button:has-text("保存")');

  // モーダルが閉じるのを待つ
  await expect(page.locator('h2:has-text("セクションを編集")')).not.toBeVisible({ timeout: 10000 });

  // 成功メッセージを待つ
  await expect(page.locator('text=保存しました')).toBeVisible({ timeout: 5000 });
}

/**
 * ページを削除
 */
export async function deletePage(page: Page) {
  // 削除ボタンをクリック
  await page.click('button:has-text("削除")');

  // 確認ダイアログで削除を確定
  await page.click('button:has-text("削除する")');

  // トップページへのリダイレクトを待つ
  await expect(page).toHaveURL('/');
}

/**
 * 検索を実行
 */
export async function search(page: Page, keyword: string) {
  // 検索ボックスに入力
  await page.fill('input[placeholder*="検索"]', keyword);

  // Enterキーを押す
  await page.keyboard.press('Enter');

  // 検索結果ページへの遷移を待つ
  await page.waitForURL(/\/search\?q=/);
}
