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
      planned: box(section.querySelectorAll("article")[1]),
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
