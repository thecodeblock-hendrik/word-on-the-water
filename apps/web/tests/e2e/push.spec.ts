import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// The server with notifications switched on.
const ON = "http://localhost:3102";
const QUESTION = /Would you like to hear from Word on the Water/;
const DEVOTIONAL = "/devotionals/advent-01-more-than-watchmen";

const MESSAGE = { title: "Friday", body: "A new devotion", url: "/devotionals", tag: "e2e" };

// The default headless Chromium refuses notification permission; the full build grants it.
test.use({
  channel: async ({ browserName }, provide) =>
    provide(browserName === "chromium" ? "chromium" : undefined),
});

// The browser's own list of notifications is not checked: on macOS it drops some a moment after
// accepting them. What our worker asks for, and that the browser accepts it, is.
test("a push shows a notification", async ({ page, context, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "pushes can only be delivered by hand in Chromium");
  await context.grantPermissions(["notifications"]);
  const devtools = await context.newCDPSession(page);
  const registration = new Promise<string>((resolve) =>
    devtools.on("ServiceWorker.workerRegistrationUpdated", ({ registrations }) => {
      if (registrations.length) resolve(registrations[0].registrationId);
    }),
  );
  await devtools.send("ServiceWorker.enable");
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  const [worker] = context.serviceWorkers();
  await worker.evaluate(() => {
    const scope = self as unknown as {
      shown: unknown[];
      badges: number[];
      registration: ServiceWorkerRegistration;
    };
    const show = scope.registration.showNotification.bind(scope.registration);
    scope.shown = [];
    scope.badges = [];
    self.navigator.setAppBadge = async (count) => void scope.badges.push(count!);
    scope.registration.showNotification = async (title, options) => {
      await show(title, options);
      const { body, tag, data } = options!;
      scope.shown.push({ title, body, tag, url: data.url });
    };
  });

  await devtools.send("ServiceWorker.deliverPushMessage", {
    origin: baseURL!,
    registrationId: await registration,
    data: JSON.stringify(MESSAGE),
  });

  await expect
    .poll(() => worker.evaluate(() => (self as unknown as { shown: unknown[] }).shown))
    .toEqual([MESSAGE]);

  // The app icon's number, which only the device can draw.
  await expect
    .poll(() => worker.evaluate(() => (self as unknown as { badges: number[] }).badges))
    .toEqual([1]);

  // Kept on the device, where the page can read it.
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const hit = await (await caches.open("notices-v1")).match("/notices.json");
        return hit ? ((await hit.json()) as { id: string }[]).map((notice) => notice.id) : [];
      }),
    )
    .toEqual([MESSAGE.tag]);
});

test("a replaced subscription reaches the API through our server", async ({ request }) => {
  const response = await request.post("/api/push/resubscribe", {
    data: {
      endpoint: "https://fcm.googleapis.com/fcm/send/e2e",
      keys: { p256dh: "public", auth: "secret" },
    },
  });
  expect(response.status()).toBe(200);
});

/** Stands in for the browser's push service, which a test cannot subscribe with. */
async function fakePush(page: Page) {
  await page.addInitScript(() => {
    let current: unknown = null;
    let permission = "default";
    const target = window as unknown as Record<string, unknown>;
    target.Notification ??= class {};
    target.PushManager ??= class {};
    Object.defineProperty(target.Notification, "permission", { get: () => permission });
    const manager = {
      getSubscription: async () => current,
      subscribe: async () => {
        permission = "granted";
        const endpoint = "https://fcm.googleapis.com/fcm/send/e2e";
        current = {
          endpoint,
          toJSON: () => ({ endpoint, keys: { p256dh: "public", auth: "secret" } }),
          unsubscribe: async () => !(current = null),
        };
        return current;
      },
    };
    Object.defineProperty(ServiceWorkerRegistration.prototype, "pushManager", {
      get: () => manager,
    });
  });
}

test("with notifications switched off, nothing asks", async ({ page }) => {
  await fakePush(page);
  for (const path of ["/thank-you", DEVOTIONAL]) {
    await page.goto(path);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect(page.getByText(QUESTION)).toHaveCount(0);
  }
});

test("with notifications switched off, there is no notifications page", async ({ page }) => {
  expect((await page.goto("/notifications"))!.status()).toBe(404);
});

/**
 * Waits for the worker to be installed before a test writes the list: WebKit can lose what was saved
 * when the page is left while it is still installing. A real list only exists once it is installed.
 */
const workerReady = (page: Page) =>
  page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));

test("the notifications page lists what this device received", async ({ page }) => {
  await page.goto(`${ON}/notifications`);
  await expect(page.getByRole("heading", { level: 1, name: "Notifications" })).toBeVisible();
  // Only the legal part of the footer: its columns of links would swamp a short page.
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "Privacy policy" })).toBeVisible();
  await expect(footer.getByRole("heading", { name: "Read" })).toBeHidden();
  await expect(page.getByText("Nothing here yet.")).toBeVisible();

  await workerReady(page);
  await page.evaluate(async () => {
    const notice = (id: string, title: string, read: boolean) => ({
      id,
      title,
      body: `${title} body`,
      url: "/series",
      at: Date.UTC(2027, 0, 1, 12),
      read,
    });
    const list = [notice("two", "A new reel is up", false), notice("one", "New in the app", true)];
    const cache = await caches.open("notices-v1");
    await cache.put("/notices.json", new Response(JSON.stringify(list)));
  });
  await page.reload();

  const items = page.getByRole("main").getByRole("listitem");
  await expect(items).toHaveCount(2);
  await expect(items.first()).toContainText("A new reel is up");
  await expect(items.first()).toContainText("Fri 1 Jan");
  await expect(items.first()).toContainText("Unread");
  await expect(items.last()).not.toContainText("Unread");
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);

  const main = page.getByRole("main");
  await items.first().getByRole("button", { name: "Mark as read" }).click();
  await expect(items.first()).not.toContainText("Unread");
  await items.last().getByRole("button", { name: "Delete" }).click();
  await expect(items).toHaveCount(1);
  await page.reload();
  await expect(items).toHaveCount(1);
  await expect(items.first()).not.toContainText("Unread");

  await items.first().getByRole("button", { name: "Mark as unread" }).click();
  await items
    .first()
    .getByRole("link", { name: /A new reel is up/ })
    .click();
  await expect(page).toHaveURL(/\/series$/);
  await page.goBack();
  await expect(items.first()).not.toContainText("Unread");

  await main.getByRole("button", { name: "Delete all" }).click();
  const dialog = page.getByRole("alertdialog");
  const open = await new AxeBuilder({ page }).include('[role="alertdialog"]').analyze();
  expect(open.violations).toEqual([]);
  await dialog.getByRole("button", { name: "Delete all" }).click();
  await expect(page.getByText("Nothing here yet.")).toBeVisible();
});

test("the menu, or the footer on a wide screen, leads to the list", async ({ page, viewport }) => {
  await page.goto(`${ON}/notifications`);
  await workerReady(page);
  await page.evaluate(async () => {
    const notice = { id: "one", title: "New", body: "", at: 0, read: false };
    const cache = await caches.open("notices-v1");
    await cache.put("/notices.json", new Response(JSON.stringify([notice])));
  });
  await page.goto(`${ON}/`);

  if (viewport!.width >= 1024) {
    const footer = page.getByRole("contentinfo");
    await footer.getByRole("link", { name: "Notifications" }).click();
    await expect(page).toHaveURL(/\/notifications$/);
    return;
  }
  const button = page.getByRole("button", { name: "Menu" });
  const dot = button.getByTestId("unread-dot");
  await expect(dot).toBeVisible();
  await button.click();
  const menu = page.getByTestId("mobile-menu");
  await menu.getByRole("link", { name: "Notifications 1 unread" }).click();
  await expect(page).toHaveURL(/\/notifications$/);
  await expect(menu).toBeHidden();
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(dot).toBeHidden();
});

test("with notifications switched off, nothing leads to the list", async ({ page, viewport }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/notifications"]')).toHaveCount(0);
  if (viewport!.width >= 1024) return;
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByTestId("mobile-menu").getByText("Notifications")).toHaveCount(0);
});

/** Says the site is running as an installed app, which a test browser cannot otherwise do. */
async function installed(page: Page) {
  await page.addInitScript(() => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (query) =>
      query === "(display-mode: standalone)"
        ? ({
            matches: true,
            media: query,
            addEventListener: () => {},
            removeEventListener: () => {},
          } as unknown as MediaQueryList)
        : real(query);
  });
}

/** Opens a page and scrolls it, which is when the card may appear. */
async function read(page: Page, url: string) {
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.evaluate(() => window.scrollTo(0, 600));
}

test.describe("the prompt card", () => {
  const CARD = { name: "Turn on notifications" };

  test.beforeEach(async ({ page }) => fakePush(page));

  test("invites the installed app to turn them on", async ({ page }) => {
    await installed(page);
    await read(page, `${ON}/`);
    const card = page.getByRole("complementary", CARD);
    await expect(card.getByText(QUESTION)).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).include("aside").analyze();
    expect(violations).toEqual([]);

    await card.getByRole("button", { name: "Turn on notifications" }).click();
    await expect(card).toBeHidden();
  });

  test("stays away after Not now", async ({ page }) => {
    await installed(page);
    await read(page, `${ON}/`);
    const card = page.getByRole("complementary", CARD);
    await card.getByRole("button", { name: "Not now" }).click();
    await expect(card).toHaveCount(0);
    await read(page, `${ON}/`);
    // Nothing to wait for when it stays away: give it the time it took to appear.
    await page.waitForTimeout(1000);
    await expect(card).toHaveCount(0);
  });

  test("never appears in a browser tab, or while switched off", async ({ page }) => {
    await read(page, `${ON}/`);
    await page.waitForTimeout(1000);
    await expect(page.getByRole("complementary", CARD)).toHaveCount(0);
    await installed(page);
    await read(page, "/");
    await page.waitForTimeout(1000);
    await expect(page.getByRole("complementary", CARD)).toHaveCount(0);
  });
});

test.describe("turning notifications on", () => {
  test.beforeEach(async ({ page }) => fakePush(page));

  test("iPhone outside the installed app is told how to install", async ({ page, isMobile }) => {
    const agent = await page.evaluate(() => navigator.userAgent);
    test.skip(!isMobile || !agent.includes("iPhone"), "iPhone only");
    await page.goto(`${ON}/thank-you`);
    await expect(page.getByText(/add Word on the Water to your Home Screen/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Turn on notifications" })).toHaveCount(0);
    await page.getByRole("link", { name: "Show me how" }).click();
    await expect(page).toHaveURL(/\/install$/);
  });

  test("choosing Show me how in the menu closes it", async ({ page }) => {
    const agent = await page.evaluate(() => navigator.userAgent);
    test.skip(!agent.includes("iPhone"), "iPhone only");
    await page.goto(`${ON}/thank-you`);
    await page.getByRole("button", { name: "Menu" }).click();
    const menu = page.getByTestId("mobile-menu");
    await menu.getByRole("link", { name: "Show me how" }).click();
    await expect(page).toHaveURL(/\/install$/);
    await expect(menu).toBeHidden();
  });

  test("the thank-you page asks above its buttons", async ({ page }) => {
    await page.goto(`${ON}/thank-you`);
    const ask = page.getByText(/Would you like to hear|add Word on the Water to your Home Screen/);
    await expect(ask).toBeVisible();
    const next = page.getByRole("link", { name: "Read the latest devotional" });
    expect((await ask.boundingBox())!.y).toBeLessThan((await next.boundingBox())!.y);
  });

  test("the thank-you page turns them on and off", async ({ page }) => {
    const agent = await page.evaluate(() => navigator.userAgent);
    test.skip(agent.includes("iPhone"), "shows how to install instead");
    await page.goto(`${ON}/thank-you`);
    await page.getByRole("button", { name: "Turn on notifications" }).click();
    await expect(page.getByRole("status").getByText("Notifications are on.")).toBeVisible();
    await page.getByRole("button", { name: "Turn off notifications" }).click();
    await expect(page.getByRole("button", { name: "Turn on notifications" })).toBeVisible();
  });

  test("a devotional and the menu ask too, with no axe problem", async ({ page, viewport }) => {
    const agent = await page.evaluate(() => navigator.userAgent);
    test.skip(agent.includes("iPhone"), "shows how to install instead");
    await page.goto(`${ON}${DEVOTIONAL}`);
    await expect(page.getByRole("article").getByText(QUESTION)).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);

    // A wide screen shows the links in the header and has no menu.
    if (viewport!.width >= 1024) return;
    await page.getByRole("button", { name: "Menu" }).click();
    const menu = page.getByTestId("mobile-menu");
    await menu.getByRole("button", { name: "Turn on notifications" }).click();
    await expect(menu.getByText("Notifications are on.")).toBeVisible();
    await expect(
      page.getByRole("article").getByRole("button", { name: "Turn off notifications" }),
    ).toBeVisible();
  });
});
