import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

// The server's date is 5 December: two of Advent's five weeks are out.
const shown = (page: Page) => page.locator("#coming article[data-week]:visible");
const heading = (page: Page, name: string) => shown(page).getByRole("heading", { name });

test("Devotionals link lands on the surf report of the latest week", async ({ page }) => {
  await page.goto("/#coming");
  await expect(
    page.getByRole("heading", { level: 2, name: "Saturday's surf report" }),
  ).toBeInViewport();
  await expect(shown(page)).toHaveCount(1);
  await expect(heading(page, "The Long Wait")).toBeVisible();
});

async function choosesAWeek(page: Page) {
  await page.goto("/#coming");
  await page.locator("label[for=week-1]").click();
  await expect(shown(page)).toHaveCount(1);
  await expect(heading(page, "More Than Watchmen")).toBeVisible();
}

test("choosing a week changes the report and leaves the switcher where it is", async ({ page }) => {
  // A smooth scroll to #coming still under way would carry on past where this test scrolls.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#coming");
  const label = page.locator("label[for=week-1]");
  // Where a reader first meets the switcher: low on the screen, above the bottom bar.
  await label.evaluate((el) => {
    el.scrollIntoView({ block: "end", behavior: "instant" });
    window.scrollBy({ top: 90, behavior: "instant" });
  });
  // In the page, not the window, so scrolling does not count as movement.
  const top = () => label.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  const before = await top();
  await label.click();
  await expect(heading(page, "More Than Watchmen")).toBeInViewport();
  expect(await top()).toBe(before);
});

test("the arrow keys choose a week", async ({ page }) => {
  await page.goto("/#coming");
  await page.getByRole("radio", { name: "Week 2, The Long Wait" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("radio", { name: "Week 1, More Than Watchmen" })).toBeChecked();
  await expect(heading(page, "More Than Watchmen")).toBeVisible();
});

test("the report changes week without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  await choosesAWeek(await context.newPage());
});

test("the report fits the screen, with a target wide enough for each week", async ({ page }) => {
  await page.goto("/#coming");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
  const box = (await page.locator("label[for=week-1]").boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test("this week's reel sits above the planned cards, with the cover first on a phone", async ({
  page,
}) => {
  await page.goto("/#coming");
  const reel = page.getByRole("region", { name: "Watch this week's reel" });
  const watch = reel.getByRole("link", { name: "Watch on Instagram" });
  await expect(watch).toHaveAttribute("href", /^https:\/\/www\.instagram\.com\//);

  // All read in one go: the page is still scrolling to #coming, so two reads would not compare.
  const { cover, heading, planned } = await page.locator("#coming").evaluate((section) => {
    const box = (el: Element) => el.getBoundingClientRect().toJSON() as DOMRect;
    return {
      cover: box(section.querySelector("a[data-cover]")!),
      heading: box(section.querySelector("#reel-h")!),
      planned: box(section.querySelector("article:not([data-week])")!),
    };
  });
  if (page.viewportSize()!.width < 768) {
    expect(heading.top).toBeGreaterThan(cover.bottom);
  } else {
    expect(heading.left).toBeGreaterThan(cover.right);
  }
  // Tall, like a reel.
  expect(cover.height / cover.width).toBeCloseTo(16 / 9, 1);
  expect(planned.top).toBeGreaterThan(cover.bottom);
});
