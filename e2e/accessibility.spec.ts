import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * アクセシビリティテスト (WCAG 2.1 AA準拠)
 *
 * このテストスイートは、主要な画面のアクセシビリティをチェックします。
 * - axe-coreを使用した自動チェック
 * - WCAG 2.1 AAレベルの準拠確認
 */

test.describe("アクセシビリティテスト", () => {
  test.beforeEach(async ({ page }) => {
    // 開発サーバーが起動していることを確認
    await page.goto("http://localhost:3000");
  });

  test("トップページ（SC-01）のアクセシビリティチェック", async ({ page }) => {
    await page.goto("http://localhost:3000");

    // ページが読み込まれるのを待つ
    await page.waitForLoadState("networkidle");

    // axe-coreを使用してアクセシビリティをチェック
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    // 違反がないことを確認
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test("ログイン画面（SC-02）のアクセシビリティチェック", async ({ page }) => {
    await page.goto("http://localhost:3000/login");
    await page.waitForLoadState("networkidle");

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test("ユーザー登録画面（SC-03）のアクセシビリティチェック", async ({
    page,
  }) => {
    await page.goto("http://localhost:3000/signup");
    await page.waitForLoadState("networkidle");

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test("ページ生成画面（SC-04）のアクセシビリティチェック（認証済み）", async ({
    page,
  }) => {
    // まずログイン
    await page.goto("http://localhost:3000/login");
    await page.fill('input[type="email"]', "test@example.com");
    await page.fill('input[type="password"]', "testpassword");
    await page.click('button[type="submit"]');
    await page.waitForURL("http://localhost:3000");

    // ページ生成画面に遷移
    await page.goto("http://localhost:3000/pages/new");
    await page.waitForLoadState("networkidle");

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test("検索結果画面（SC-08）のアクセシビリティチェック", async ({ page }) => {
    await page.goto("http://localhost:3000/search?q=テスト");
    await page.waitForLoadState("networkidle");

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test("404エラー画面のアクセシビリティチェック", async ({ page }) => {
    await page.goto("http://localhost:3000/nonexistent-page");
    await page.waitForLoadState("networkidle");

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test("色のコントラスト比チェック（トップページ）", async ({ page }) => {
    await page.goto("http://localhost:3000");
    await page.waitForLoadState("networkidle");

    // コントラストルールのみをチェック
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(["cat.color"])
      .analyze();

    // 4.5:1以上のコントラスト比が必要（WCAG AA）
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test("フォーカス可能な要素にフォーカスインジケーターが表示される", async ({
    page,
  }) => {
    await page.goto("http://localhost:3000");
    await page.waitForLoadState("networkidle");

    // 最初のリンクにフォーカス
    await page.keyboard.press("Tab");

    // フォーカスされた要素を取得
    const focusedElement = await page.locator(":focus");

    // フォーカスインジケーターが表示されていることを確認
    // (outline または box-shadowが設定されている)
    const outlineStyle = await focusedElement.evaluate(
      (el) => window.getComputedStyle(el).outline
    );
    const boxShadow = await focusedElement.evaluate(
      (el) => window.getComputedStyle(el).boxShadow
    );

    // どちらかが設定されていればOK
    expect(outlineStyle !== "none" || boxShadow !== "none").toBe(true);
  });

  test("画像に適切なalt属性が設定されている", async ({ page }) => {
    await page.goto("http://localhost:3000");
    await page.waitForLoadState("networkidle");

    // すべての<img>要素を取得
    const images = await page.locator("img").all();

    for (const img of images) {
      // alt属性が存在することを確認
      const alt = await img.getAttribute("alt");
      expect(alt).not.toBeNull();
    }
  });

  test("ARIAラベルが適切に設定されている", async ({ page }) => {
    await page.goto("http://localhost:3000");
    await page.waitForLoadState("networkidle");

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(["cat.aria"])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test("セマンティックHTMLの使用チェック", async ({ page }) => {
    await page.goto("http://localhost:3000");
    await page.waitForLoadState("networkidle");

    // ランドマークロール（header, main, footer, nav）の存在確認
    const header = await page.locator("header").count();
    const main = await page.locator("main").count();
    const footer = await page.locator("footer").count();

    expect(header).toBeGreaterThan(0);
    expect(main).toBeGreaterThan(0);
    expect(footer).toBeGreaterThan(0);
  });

  test("見出しの階層構造が正しい", async ({ page }) => {
    await page.goto("http://localhost:3000");
    await page.waitForLoadState("networkidle");

    // h1が1つだけ存在することを確認
    const h1Count = await page.locator("h1").count();
    expect(h1Count).toBe(1);

    // 見出しが階層的に配置されているか確認（h1 → h2 → h3）
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(["cat.structure"])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});
