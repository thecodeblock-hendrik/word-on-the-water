import { expect, test } from "@playwright/test";

// The e2e server pins the day to 2026-12-05: Advent weeks 1 and 2 are published.

test("from the series home to a week and back by the breadcrumb", async ({ page }) => {
  await page.goto("/series");
  await expect(page.getByRole("heading", { level: 1, name: "Series" })).toBeVisible();
  await page.getByRole("link", { name: "See all 5 weeks" }).click();
  await expect(page).toHaveURL("/series/advent");

  const weeks = page.getByRole("list").filter({ hasText: "Week 1" });
  await expect(weeks.getByRole("listitem")).toHaveCount(5);
  await expect(weeks.getByRole("link")).toHaveCount(2);
  await expect(weeks.getByRole("listitem").nth(2)).toContainText("Coming 12 December");

  await weeks.getByRole("link").first().click();
  await expect(page).toHaveURL("/devotionals/advent-01-more-than-watchmen");
  const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  await crumbs.getByRole("link", { name: "Advent" }).click();
  await expect(page).toHaveURL("/series/advent");
});

test("a series that has not started is not found", async ({ page }) => {
  const response = await page.goto("/series/wind-and-sea");
  expect(response?.status()).toBe(404);
});

test("the Series link is in the menu on phones and the header on desktop", async ({ page }) => {
  await page.goto("/");
  if (page.viewportSize()!.width < 1024) await page.getByRole("button", { name: "Menu" }).click();
  const nav = page.getByRole("navigation", { name: /^Main/ }).or(page.getByTestId("mobile-menu"));
  await nav.getByRole("link", { name: "Series" }).first().click();
  await expect(page).toHaveURL("/series");
});
