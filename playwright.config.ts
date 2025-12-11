import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright E2E テスト設定
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  // テストディレクトリ
  testDir: "./e2e",

  // 各テストのタイムアウト（300秒 - ページ生成APIを考慮）
  timeout: 300 * 1000,

  // テスト失敗時のリトライ回数
  retries: process.env.CI ? 2 : 0,

  // 並列実行するワーカー数
  workers: process.env.CI ? 1 : undefined,

  // レポーター設定
  reporter: [["html", { outputFolder: "playwright-report" }], ["list"]],

  // 共通設定
  use: {
    // ベースURL（テスト対象のアプリケーション）
    baseURL: "http://localhost:3000",

    // スクリーンショット設定
    screenshot: "only-on-failure",

    // ビデオ設定
    video: "retain-on-failure",

    // トレース設定
    trace: "on-first-retry",
  },

  // テスト実行前にローカルサーバーを起動
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },

  // テストするブラウザ・デバイス設定
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },

    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
    },

    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },

    // モバイルテスト
    {
      name: "mobile-chrome",
      use: { ...devices["Pixel 5"] },
    },

    {
      name: "mobile-safari",
      use: { ...devices["iPhone 12"] },
    },
  ],
});
