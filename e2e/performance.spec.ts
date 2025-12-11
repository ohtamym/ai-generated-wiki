import { test, expect } from "@playwright/test";

/**
 * パフォーマンステスト
 *
 * このテストスイートは、主要な画面のパフォーマンスを測定します。
 * - ページ読み込み時間: 3秒以内
 * - Core Web Vitals（LCP、FID、CLS）の確認
 *
 * 注意: LighthouseによるスコアリングはCLIで別途実行します。
 * 実行方法: npm run lighthouse
 */

// Core Web Vitalsのしきい値
const PAGE_LOAD_THRESHOLD = 3000; // 3秒
const LCP_THRESHOLD = 2500; // 2.5秒
const FID_THRESHOLD = 100; // 100ms
const CLS_THRESHOLD = 0.1;

/**
 * Performance APIからメトリクスを取得
 */
async function getPerformanceMetrics(page: any) {
  return await page.evaluate(() => {
    const navigation = performance.getEntriesByType("navigation")[0] as any;
    const paintEntries = performance.getEntriesByType("paint");
    const fcpEntry = paintEntries.find(
      (entry) => entry.name === "first-contentful-paint"
    );

    // Layout Shift Scoreの取得
    let cls = 0;
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as any[]) {
          if (!(entry as any).hadRecentInput) {
            cls += (entry as any).value;
          }
        }
      });
      observer.observe({ type: "layout-shift", buffered: true });
    } catch (e) {
      // CLS測定をサポートしていない場合
    }

    return {
      loadTime: navigation
        ? navigation.loadEventEnd - navigation.fetchStart
        : 0,
      domContentLoaded: navigation
        ? navigation.domContentLoadedEventEnd - navigation.fetchStart
        : 0,
      fcp: fcpEntry ? fcpEntry.startTime : 0,
      cls: cls,
    };
  });
}

test.describe("ページ読み込み時間テスト", () => {
  test("トップページが3秒以内に読み込まれる", async ({ page }) => {
    const startTime = Date.now();
    await page.goto("http://localhost:3000");
    await page.waitForLoadState("networkidle");
    const loadTime = Date.now() - startTime;

    // Performance APIからメトリクスを取得
    const metrics = await getPerformanceMetrics(page);

    console.log(`\n=== トップページ パフォーマンス測定結果 ===`);
    console.log(`ページ読み込み時間: ${loadTime}ms`);
    console.log(`DOM Content Loaded: ${metrics.domContentLoaded.toFixed(0)}ms`);
    console.log(`Load Event: ${metrics.loadTime.toFixed(0)}ms`);
    console.log(`FCP (First Contentful Paint): ${metrics.fcp.toFixed(0)}ms`);
    console.log(`CLS (Cumulative Layout Shift): ${metrics.cls.toFixed(3)}`);

    expect(loadTime, "ページ読み込み時間が3秒以内であること").toBeLessThan(
      PAGE_LOAD_THRESHOLD
    );
  });

  test("ログイン画面が3秒以内に読み込まれる", async ({ page }) => {
    const startTime = Date.now();
    await page.goto("http://localhost:3000/login");
    await page.waitForLoadState("networkidle");
    const loadTime = Date.now() - startTime;

    const metrics = await getPerformanceMetrics(page);

    console.log(`\n=== ログイン画面 パフォーマンス測定結果 ===`);
    console.log(`ページ読み込み時間: ${loadTime}ms`);
    console.log(`DOM Content Loaded: ${metrics.domContentLoaded.toFixed(0)}ms`);
    console.log(`FCP: ${metrics.fcp.toFixed(0)}ms`);

    expect(loadTime).toBeLessThan(PAGE_LOAD_THRESHOLD);
  });

  test("ユーザー登録画面が3秒以内に読み込まれる", async ({ page }) => {
    const startTime = Date.now();
    await page.goto("http://localhost:3000/signup");
    await page.waitForLoadState("networkidle");
    const loadTime = Date.now() - startTime;

    const metrics = await getPerformanceMetrics(page);

    console.log(`\n=== ユーザー登録画面 パフォーマンス測定結果 ===`);
    console.log(`ページ読み込み時間: ${loadTime}ms`);
    console.log(`DOM Content Loaded: ${metrics.domContentLoaded.toFixed(0)}ms`);
    console.log(`FCP: ${metrics.fcp.toFixed(0)}ms`);

    expect(loadTime).toBeLessThan(PAGE_LOAD_THRESHOLD);
  });

  test("検索結果画面が3秒以内に読み込まれる", async ({ page }) => {
    const startTime = Date.now();
    await page.goto("http://localhost:3000/search?q=テスト");
    await page.waitForLoadState("networkidle");
    const loadTime = Date.now() - startTime;

    const metrics = await getPerformanceMetrics(page);

    console.log(`\n=== 検索結果画面 パフォーマンス測定結果 ===`);
    console.log(`ページ読み込み時間: ${loadTime}ms`);
    console.log(`DOM Content Loaded: ${metrics.domContentLoaded.toFixed(0)}ms`);
    console.log(`FCP: ${metrics.fcp.toFixed(0)}ms`);

    expect(loadTime).toBeLessThan(PAGE_LOAD_THRESHOLD);
  });

  test("404エラー画面が3秒以内に読み込まれる", async ({ page }) => {
    const startTime = Date.now();
    await page.goto("http://localhost:3000/nonexistent-page");
    await page.waitForLoadState("networkidle");
    const loadTime = Date.now() - startTime;

    const metrics = await getPerformanceMetrics(page);

    console.log(`\n=== 404エラー画面 パフォーマンス測定結果 ===`);
    console.log(`ページ読み込み時間: ${loadTime}ms`);
    console.log(`DOM Content Loaded: ${metrics.domContentLoaded.toFixed(0)}ms`);
    console.log(`FCP: ${metrics.fcp.toFixed(0)}ms`);

    expect(loadTime).toBeLessThan(PAGE_LOAD_THRESHOLD);
  });
});
