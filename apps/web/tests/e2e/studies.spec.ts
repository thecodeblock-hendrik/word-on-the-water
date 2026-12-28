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
