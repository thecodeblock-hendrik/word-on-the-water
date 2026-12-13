import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

// The ESV is on only on the second server (port 3102), against the stub's invented text.
const ON = "http://localhost:3102";
const STUB = "http://localhost:3101";
const JOHN3 = `${ON}/bible/esv/john/3`;

const asked = async (page: Page, ref: string): Promise<number> =>
  (await (await page.request.get(`${STUB}/__esv?ref=${ref}`)).json()).count;

/** Switches Bible: the chip below lg, and the one beside the picker from lg. */
async function switchTo(page: Page, name: RegExp) {
  await page.getByRole("button", { name: /^Bible version:/ }).click();
  await page.getByRole("radio", { name }).click();
}

test("switches from the BSB to the ESV and back, keeping the verse", async ({ page }) => {
  await page.goto(`${ON}/bible/bsb/john/3?v=2`);
  await switchTo(page, /English Standard Version/);
  await expect(page).toHaveURL(`${ON}/bible/esv/john/3?v=2`);
  await expect(page.getByText("Invented verse two")).toBeVisible();
  await expect(page.getByText("Invented verse one")).toHaveCount(0);

  await switchTo(page, /Berean Standard Bible/);
  await expect(page).toHaveURL(`${ON}/bible/bsb/john/3?v=2`);
});

test("shows the ESV with its label, notice and link, the divine name in small capitals", async ({
  page,
}) => {
  await page.goto(JOHN3);
  const article = page.getByRole("article");
  await expect(article.getByText("(ESV)")).toBeVisible();
  await expect(article).toContainText("Used by permission. All rights reserved.");
  await expect(article).toContainText("Users may not copy or download more than 500 verses");
  const link = article.getByRole("link", { name: "www.esv.org" });
  await expect(link).toHaveAttribute("href", "https://www.esv.org");
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expect(article.locator("[data-small-caps]").first()).toHaveText("Lord");
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
});

for (const scheme of ["light", "dark"] as const) {
  test(`no serious axe violations in ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(JOHN3);
    await expect(page.getByRole("heading", { level: 1, name: "John 3" })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => v.id)).toEqual([]);
  });
}

test("no CSP violations, and no sideways scrolling at 360px", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy")) violations.push(message.text());
  });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(JOHN3);
  await page.waitForLoadState("networkidle");

  expect(violations).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
});

test("one page view asks Crossway once, and never for the chapters beside it", async ({
  page,
}, info) => {
  // Projects run at the same time, so each counts a psalm nothing else asks for.
  const psalm = 100 + 3 * info.config.projects.findIndex((p) => p.name === info.project.name);
  const ref = (chapter: number) => `19${String(chapter).padStart(3, "0")}`;
  const before = await asked(page, ref(psalm));

  await page.goto(`${ON}/bible/esv/psalms/${psalm}`);
  await expect(page.getByRole("link", { name: /^Next chapter:/ })).toBeVisible();
  await page.waitForLoadState("networkidle");

  // Firefox would fetch a rel="next" page by itself; no browser should be offered one.
  await expect(page.locator("link[rel='next'], link[rel='prev']")).toHaveCount(0);
  expect((await asked(page, ref(psalm))) - before).toBe(1);
  expect(await asked(page, ref(psalm - 1))).toBe(0);
  expect(await asked(page, ref(psalm + 1))).toBe(0);
});

test("a refused request leaves a link to esv.org and the reader's controls", async ({ page }) => {
  // The stub answers 429 for Nahum 3.
  await page.goto(`${ON}/bible/esv/nahum/3`);
  await expect(page.getByRole("note")).toContainText("not available right now");
  await expect(page.getByRole("link", { name: "Read Nahum 3 on esv.org" })).toHaveAttribute(
    "href",
    "https://www.esv.org/Nahum+3/",
  );
  await expect(page.getByRole("button", { name: /^Bible version: ESV/ })).toBeVisible();
});

test("a chapter over half its book is linked, not asked for", async ({ page }) => {
  await page.goto(`${ON}/bible/esv/obadiah/1`);
  await expect(page.getByRole("note")).toContainText("more than half");
  await expect(page.getByRole("link", { name: "Read Obadiah 1 on esv.org" })).toHaveAttribute(
    "href",
    "https://www.esv.org/Obadiah/",
  );
  expect(await asked(page, "31001")).toBe(0);
});

test("the page is not stored, and neither it nor its scripts hold the key", async ({ page }) => {
  const scripts: Promise<string>[] = [];
  page.on("response", (response) => {
    // Loaded scripts only: the Vercel ones are 404 here and Firefox keeps no body to read.
    if (response.request().resourceType() === "script" && response.ok()) {
      scripts.push(response.text());
    }
  });
  const response = await page.goto(JOHN3);
  await page.waitForLoadState("networkidle");

  expect(response!.headers()["cache-control"]).toContain("no-store");
  expect(scripts.length).toBeGreaterThan(0);
  for (const source of [await response!.text(), ...(await Promise.all(scripts))]) {
    expect(source).not.toContain("e2e-esv-key");
  }
});
