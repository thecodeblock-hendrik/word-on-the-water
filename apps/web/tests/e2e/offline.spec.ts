import { expect, test } from "@playwright/test";

const HEADING = "You're offline";

test("the service worker is served uncached, with its own policy", async ({ request }) => {
  const response = await request.get("/sw.js");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("javascript");
  expect(response.headers()["cache-control"]).toBe("no-cache, no-store, must-revalidate");
  expect(response.headers()["content-security-policy"]).toBe(
    "default-src 'self'; script-src 'self'",
  );
});

test("the offline page is self-contained and runs no script", async ({ request }) => {
  const response = await request.get("/offline.html");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-security-policy"]).toBe(
    "default-src 'none'; style-src 'unsafe-inline'",
  );
  const html = await response.text();
  expect(html).toContain(HEADING);
  expect(html).not.toMatch(/<script|<link|<img/);
});

test.describe("without a connection", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "offline workers: Chromium only");

  test("a page opens our offline page, and nothing else is cached", async ({ page, context }) => {
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => navigator.serviceWorker.controller);

    const cached = await page.evaluate(async () => {
      const urls: string[] = [];
      for (const name of await caches.keys()) {
        const requests = await (await caches.open(name)).keys();
        urls.push(...requests.map((r) => new URL(r.url).pathname));
      }
      return urls;
    });
    expect(cached).toEqual(["/offline.html"]);

    await context.setOffline(true);
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { name: HEADING })).toBeVisible();

    await context.setOffline(false);
    await page.getByRole("link", { name: "Try again" }).click();
    await expect(page.getByRole("heading", { name: HEADING })).toHaveCount(0);
  });
});

test("the site's policy lets the worker register", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy")) violations.push(message.text());
  });
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  expect(violations).toEqual([]);
});
