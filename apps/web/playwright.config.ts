import { defineConfig, devices } from "@playwright/test";

const port = 3100;
// The same build with Got Questions switched on; the main server has it off (the flag unset, so the
// button stays a mail link).
// It also has the videos, the studies and the ESV on, and notifications.
const chatPort = 3102;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
    // The Add to Home Screen banner would cover other tests' pages: they start as if it was
    // already added. install.spec.ts starts without this.
    storageState: {
      cookies: [
        {
          name: "study-started",
          value: "1",
          domain: "localhost",
          path: "/",
          expires: -1,
          httpOnly: false,
          secure: false,
          sameSite: "Lax" as const,
        },
      ],
      origins: [port, chatPort].map((p) => ({
        origin: `http://localhost:${p}`,
        localStorage: [{ name: "install-notice", value: "added" }],
      })),
    },
  },
  webServer: [
    {
      // Stands in for the API: see the file for what it answers.
      command: "node tests/e2e/stub-api.mts",
      url: "http://localhost:3101/health/live",
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `pnpm build && pnpm start -p ${port}`,
      url: `http://localhost:${port}/`,
      reuseExistingServer: !process.env.CI,
      env: {
        // Pin the date so the tests do not change when the real calendar moves on.
        DEVOTIONAL_TODAY: "2026-12-05",
        // Absolute links in the pages (canonical, prev and next) point back at this server.
        SITE_URL: `http://localhost:${port}`,
        BIBLE_ENABLED: "1",
        ESV_ENABLED: "0",
        // This is the chat-off server (the mail-link fallback). Say so, or a CHAT_ENABLED in the shell
        // or the root .env (the dev setup) turns it on here and not in CI.
        CHAT_ENABLED: "0",
        VIDEOS_ENABLED: "0",
        STUDIES_ENABLED: "0",
        WEB_PUSH_ENABLED: "0",
        API_BASE_URL: "http://localhost:3101",
        SERVICE_TOKEN: "e2e-service-token-0123456789",
        // Cloudflare's always-pass test site key.
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
      },
      timeout: 180_000,
    },
    {
      command: `pnpm start -p ${chatPort}`,
      url: `http://localhost:${chatPort}/`,
      reuseExistingServer: !process.env.CI,
      env: {
        DEVOTIONAL_TODAY: "2026-12-05",
        SITE_URL: `http://localhost:${chatPort}`,
        BIBLE_ENABLED: "1",
        // The ESV is on here, against the stub's invented text and with a made-up key.
        ESV_ENABLED: "1",
        ESV_API_KEY: "e2e-esv-key",
        ESV_API_URL: "http://localhost:3101/esv/",
        CHAT_ENABLED: "1",
        VIDEOS_ENABLED: "1",
        STUDIES_ENABLED: "1",
        // Notifications are on here too; the tests stand in for the browser's push service.
        WEB_PUSH_ENABLED: "1",
        NEXT_PUBLIC_VAPID_PUBLIC_KEY: "e2e-public-key",
        API_BASE_URL: "http://localhost:3101",
        SERVICE_TOKEN: "e2e-service-token-0123456789",
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
      },
      timeout: 180_000,
    },
  ],
  projects: [
    { name: "iphone-se", use: { ...devices["iPhone SE"] } },
    { name: "iphone-13", use: { ...devices["iPhone 13"] } },
    { name: "pixel-7", use: { ...devices["Pixel 7"] } },
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "desktop-webkit", use: { ...devices["Desktop Safari"] } },
    { name: "desktop-firefox", use: { ...devices["Desktop Firefox"] } },
  ],
});
