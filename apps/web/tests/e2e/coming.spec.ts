import { expect, test } from "@playwright/test";

test("Devotionals link lands on the quiver and the latest devotional", async ({ page }) => {
  await page.goto("/#coming");
  await expect(
    page.getByRole("heading", { level: 2, name: "This season's quiver" }),
  ).toBeInViewport();
  await expect(page.getByRole("link", { name: "Read the full devotional" })).toBeVisible();
  await expect(page.locator("#coming article")).toHaveCount(3);
});

test("the row of boards scrolls on its own, never the page", async ({ page }) => {
  await page.goto("/#coming");
  const row = page.getByRole("list", { name: /^Weeks in/ });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const [scrollWidth, clientWidth] = await row.evaluate((el) => [el.scrollWidth, el.clientWidth]);
  const phone = page.viewportSize()!.width < 768;
  expect(scrollWidth > clientWidth).toBe(phone);

  await row.focus();
  await expect(row).toBeFocused();
  if (phone) {
    await row.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
    await expect(row.getByRole("listitem").last()).toBeInViewport();
  }
});
