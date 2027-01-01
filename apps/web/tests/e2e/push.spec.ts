import { expect, test } from "@playwright/test";

const MESSAGE = { title: "Friday", body: "A new devotion", url: "/devotionals", tag: "e2e" };

// The default headless Chromium refuses notification permission; the full build grants it.
test.use({
  channel: async ({ browserName }, provide) =>
    provide(browserName === "chromium" ? "chromium" : undefined),
});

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

  await devtools.send("ServiceWorker.deliverPushMessage", {
    origin: baseURL!,
    registrationId: await registration,
    data: JSON.stringify(MESSAGE),
  });

  await expect
    .poll(() =>
      page.evaluate(async () => {
        const worker = await navigator.serviceWorker.ready;
        const shown = await worker.getNotifications();
        return shown.map((n) => ({ title: n.title, body: n.body, url: n.data.url, tag: n.tag }));
      }),
    )
    .toEqual([MESSAGE]);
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
