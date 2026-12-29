import AxeBuilder from "@axe-core/playwright";

import { expect, test } from "./fixtures";

const punchline = "One devotional. Every Saturday at dawn.";
const overflow = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;

test.describe("the landing page without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("shows the hero and its links, and they work", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 2, name: "One a week. At dawn." }),
    ).toBeVisible();
    const hero = page.locator("section[aria-labelledby=hero-headline]");
    await expect(hero.getByRole("link", { name: "New to faith? Start here" })).toHaveAttribute(
      "href",
      "/#start",
    );
    for (const name of ["Follow on Instagram", "Watch on Instagram"]) {
      await expect(page.getByRole("link", { name })).toHaveAttribute(
        "href",
        /^https:\/\/www\.instagram\.com\//,
      );
    }
    await expect(page.getByRole("link", { name: /^Read week/ })).toBeVisible();
    await hero.getByRole("link", { name: punchline }).click();
    await expect(page).toHaveURL(/#coming$/);
    await expect(page.locator("#coming")).toBeInViewport();
  });
});

for (const [width, height] of [
  [568, 320],
  [667, 375],
  [844, 390],
]) {
  test(`on a phone held sideways (${width}x${height}) nothing is cut off or covered`, async ({
    browser,
  }) => {
    const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
    await page.goto("/");
    expect(await page.evaluate(overflow)).toBeLessThanOrEqual(0);
    // The punchline can be scrolled to and is not under the header or the bottom bar.
    const punch = page
      .locator("section[aria-labelledby=hero-headline]")
      .getByRole("link", { name: punchline });
    await punch.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect(punch).toBeInViewport({ ratio: 1 });
    await punch.click({ trial: true });
  });
}

for (const width of [375, 1280]) {
  test(`the weeks make one swell, each wide enough to tap, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const boxes = await page.locator("#coming fieldset li svg").evaluateAll((els) =>
      els.map((el) => {
        const { left, right } = el.getBoundingClientRect();
        return { left, right, week: el.closest("li")!.getBoundingClientRect().width };
      }),
    );
    expect(boxes.length).toBeGreaterThan(1);
    for (const [i, box] of boxes.entries()) {
      expect(box.week).toBeGreaterThanOrEqual(44);
      if (i > 0) expect(Math.abs(box.left - boxes[i - 1].right)).toBeLessThan(1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  });
}

// This server has the study and the videos on.
const ON = "http://localhost:3102";

const background = (el: Element) => getComputedStyle(el).backgroundColor;
const CLEAR = "rgba(0, 0, 0, 0)";

test("on a phone the surf report, reel and cards are separate blocks", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(`${ON}/`);
  const last = (await page.locator("#about dd").last().boundingBox())!;
  const heading = (await page.locator("#coming-h").boundingBox())!;
  expect(Math.round(heading.y - (last.y + last.height))).toBe(56);

  const band = page.locator("#coming-h").locator("..");
  const reel = page.locator('section[aria-labelledby="reel-h"]');
  const [report, panel] = [(await band.boundingBox())!, (await reel.boundingBox())!];
  expect([report.x, report.width, panel.x, panel.width]).toEqual([0, 375, 0, 375]);
  expect(Math.round(report.y + report.height)).toBe(Math.round(panel.y));
  expect(await band.evaluate(background)).not.toBe(CLEAR);

  for (const name of ["Start the study", "Watch the Advent series"]) {
    const link = page.locator("#coming").getByRole("link", { name });
    const card = (await link.locator("..").boundingBox())!;
    expect((await link.boundingBox())!.width, name).toBeGreaterThan(card.width - 52);
  }
});

test("from tablet width the sections keep their own look", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto(`${ON}/`);
  expect(await page.locator("#coming-h").locator("..").evaluate(background)).toBe(CLEAR);
  const reel = (await page.locator('section[aria-labelledby="reel-h"]').boundingBox())!;
  expect(reel.x).toBeGreaterThan(0);
  const link = page.locator("#coming").getByRole("link", { name: "Start the study" });
  expect((await link.boundingBox())!.width).toBeLessThan(200);
});

test("on a phone Start here and the beliefs are full-width bands", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(`${ON}/`);
  const start = page.locator("#start");
  const believe = page.locator("#believe");
  for (const band of [start, believe]) {
    const box = (await band.boundingBox())!;
    expect([box.x, box.width]).toEqual([0, 375]);
    expect(await band.evaluate(background)).not.toBe(CLEAR);
  }
  expect(await start.evaluate(background)).not.toBe(await believe.evaluate(background));
  const ask = start.getByRole("link", { name: "Ask the Word" });
  expect((await ask.boundingBox())!.width).toBeGreaterThan(300);
  // The usual accent ring would vanish on the accent band: it takes the band's text colour.
  // Focused directly, because WebKit does not Tab to links.
  await ask.focus();
  await expect(ask).toBeFocused();
  await expect(ask).toHaveCSS("outline-style", "solid");
  const ink = await start.evaluate((el) => getComputedStyle(el).color);
  await expect(ask).toHaveCSS("outline-color", ink);
});

test("from tablet width Start here and the beliefs have no band", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto(`${ON}/`);
  for (const id of ["#start", "#believe"]) {
    expect(await page.locator(id).evaluate(background), id).toBe(CLEAR);
  }
});

test("the phone page has no serious axe problem, in light and dark", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto(`${ON}/`);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id} ${v.nodes[0]?.target}`),
      colorScheme,
    ).toEqual([]);
  }
});

test("on a wide phone the Start here cards keep a readable line", async ({ page }) => {
  await page.setViewportSize({ width: 520, height: 800 });
  await page.goto(`${ON}/`);
  const text = page.locator("#start li p").first();
  expect((await text.boundingBox())!.width).toBeGreaterThan(180);
});
