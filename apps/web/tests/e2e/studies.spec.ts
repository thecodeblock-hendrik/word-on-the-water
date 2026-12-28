import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// The second test server has the studies on; the main one has them off.
const ON = "http://localhost:3102";
const HOME = `${ON}/studies/who-then-is-this`;

test("the study pages are not found while studies are off", async ({ page }) => {
  for (const path of ["/studies", "/studies/who-then-is-this"]) {
    expect((await page.goto(path))!.status(), path).toBe(404);
  }
});

test("from the study list to the study home, with no CSP error", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(`${ON}/studies`);
  await page.getByRole("link", { name: /Who Then Is This/ }).click();
  await expect(page).toHaveURL(HOME);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Who Then Is This?");
  await expect(page.getByRole("img", { name: "0 of 17 sessions done" })).toBeVisible();
  expect(errors.filter((e) => e.includes("Content Security Policy"))).toEqual([]);
});

test("the study pages have no serious axe problem, in light and dark", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const url of [`${ON}/studies`, HOME]) {
      await page.goto(url);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations
          .filter((v) => v.impact === "serious" || v.impact === "critical")
          .map((v) => `${v.id} ${v.nodes[0]?.target}`),
        `${scheme} ${url}`,
      ).toEqual([]);
    }
  }
});

test("the study home does not scroll sideways at 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(HOME);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(375);
});

const SESSION = `${HOME}/session-01`;

test("a session is readable without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(HOME);
  await page.getByRole("link", { name: /Called from the Water's Edge/ }).click();
  await expect(page).toHaveURL(SESSION);
  await page.getByRole("button", { name: "One page" }).click();
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(8);
  await page
    .getByRole("navigation", { name: "Sections" })
    .getByRole("link", { name: "Pray" })
    .click();
  await expect(page.getByRole("heading", { name: "Pray" })).toBeInViewport();
  await context.close();
});

test("Read It opens the chapter and Your study leads back", async ({ page }) => {
  await page.goto(`${SESSION}?step=read-it`);
  await page.getByRole("link", { name: /^Read Mark 1/ }).click();
  await expect(page).toHaveURL(`${ON}/bible/esv/mark/1`);
  await page.getByRole("link", { name: "Your study" }).click();
  await expect(page).toHaveURL(`${SESSION}?step=read-it`);
  await expect(page.getByRole("heading", { name: "Read It" })).toBeInViewport();
});

test("a session page has its own credit, no bottom bar and no sideways scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(SESSION);
  await expect(page.locator("[data-bottom-nav]")).toHaveCount(0);
  await expect(page.locator("body > footer")).toBeHidden();
  await expect(page.getByRole("link", { name: "www.esv.org" })).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(375);
});

test("a session page has no serious axe problem, in light and dark", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(SESSION);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id} ${v.nodes[0]?.target}`),
      scheme,
    ).toEqual([]);
  }
});

test("an unknown session is not found", async ({ page }) => {
  expect((await page.goto(`${HOME}/session-99`))!.status()).toBe(404);
});

test("Next, Back and the phone's Back button move one step, with focus on its heading", async ({
  page,
}) => {
  await page.goto(SESSION);
  await page.getByRole("link", { name: "Paddle out" }).click();
  await expect(page.getByRole("heading", { name: "The Lineup" })).toBeFocused();
  await page.getByRole("link", { name: "Next: Read It" }).click();
  await expect(page.getByRole("heading", { name: "Read It" })).toBeFocused();
  await page.getByRole("link", { name: "Next: Conditions" }).click();
  await expect(page).toHaveURL(`${SESSION}?step=conditions`);
  await page.goBack();
  await expect(page).toHaveURL(`${SESSION}?step=read-it`);
  await expect(page.getByRole("heading", { name: "Read It" })).toBeVisible();
});

test("answers survive a reload, never leave the device, and can be deleted", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) =>
    sent.push(`${r.url()} ${r.postData() ?? ""} ${JSON.stringify(r.headers())}`),
  );
  await page.goto(`${SESSION}?step=look-closer`);
  const box = page.getByRole("textbox", { name: /What were Simon/ });
  await box.fill("Their nets and their father");
  await page.reload();
  await expect(box).toHaveValue("Their nets and their father");
  await page.getByRole("link", { name: "Next question" }).click();
  await page.getByRole("button", { name: "One page" }).click();
  await expect(box).toHaveValue("Their nets and their father");
  await page.getByRole("button", { name: "Delete my answers" }).click();
  await page.getByRole("button", { name: "Yes, delete them" }).click();
  await expect(box).toHaveValue("");
  expect(sent.filter((r) => /nets|father/.test(r))).toEqual([]);
});

test("switching views stays on the same section and is remembered", async ({ page }) => {
  await page.goto(`${SESSION}?step=the-word`);
  await page.getByRole("button", { name: "One page" }).click();
  await expect(page).toHaveURL(`${SESSION}#the-word`);
  await expect(page.getByRole("heading", { name: "The Word" })).toBeInViewport();
  await page.reload();
  await expect(page.getByRole("navigation", { name: "Sections" })).toBeVisible();
  // The switch must be at hand while reading, or the place is lost on the way back up to it.
  await page
    .getByRole("navigation", { name: "Sections" })
    .getByRole("link", { name: "The Word" })
    .click();
  // Wait out the smooth scroll: a reader taps once the section has come to rest near the top.
  await expect
    .poll(() => page.locator("#the-word").evaluate((s) => s.getBoundingClientRect().top))
    .toBeLessThan(100);
  await expect(page.getByRole("button", { name: "Steps" })).toBeInViewport();
  await page.getByRole("button", { name: "Steps" }).click();
  await expect(page).toHaveURL(`${SESSION}?step=the-word`);
});

test("a step has no serious axe problem and no sideways scroll at 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(`${SESSION}?step=look-closer`);
    await expect(page.getByRole("textbox")).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id} ${v.nodes[0]?.target}`),
      scheme,
    ).toEqual([]);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(375);
  }
});

// The home screen app opens on the start page with no address bar, so the menu is the way in.
test("the phone menu leads to the study, only while studies are on", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 1024, "the desktop header has no study link yet");
  const open = () => page.getByRole("button", { name: "Menu" }).click();
  const link = page
    .getByRole("navigation", { name: "Main menu", exact: true })
    .getByRole("link", { name: "Bible study" });
  await page.goto("/");
  await open();
  await expect(link).toHaveCount(0);
  await page.goto(`${ON}/`);
  await open();
  await link.click();
  await expect(page).toHaveURL(`${ON}/studies`);
});
