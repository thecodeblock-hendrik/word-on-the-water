import { expect, test } from "@playwright/test";

test("small screens use the menu, large screens show the links", async ({ page, isMobile }) => {
  await page.goto("/");
  const menuButton = page.getByRole("button", { name: "Menu" });
  const nav = page.getByRole("navigation", { name: "Main", exact: true });
  const width = page.viewportSize()!.width;
  if (width < 1024) {
    await expect(menuButton).toBeVisible();
    await expect(nav).toBeHidden();
  } else {
    await expect(menuButton).toBeHidden();
    await expect(nav).toBeVisible();
  }
  expect(isMobile === width < 1024).toBe(true);
});

test("menu opens, closes with Escape and returns focus", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 1024, "menu is for small screens");
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu" });
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByTestId("mobile-menu").getByRole("link")).toHaveCount(7);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("mobile-menu")).toBeHidden();
  await expect(button).toBeFocused();
});

test("header stays sticky and does not overflow at 375px", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const box = await page.getByRole("banner").boundingBox();
  expect(box?.y).toBe(0);
});

test("open menu fits the screen with no sideways scroll", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 1024, "menu is for small screens");
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.getByTestId("mobile-menu");
  await expect(menu).toBeVisible();
  const box = (await menu.boundingBox())!;
  expect(box.x).toBe(0);
  expect(box.width).toBe(page.viewportSize()!.width);
  expect(await page.evaluate(() => window.scrollX)).toBe(0);
});

test.describe("the header on every width", () => {
  for (const width of [320, 375, 390, 1024, 1280]) {
    test(`keeps logo, name, Follow and menu at full size at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const banner = page.getByRole("banner");
      const home = banner.getByRole("link", { name: "Word on the Water" });
      const logo = (await home.locator("svg").boundingBox())!;
      const name = (await home.locator("span").boundingBox())!;
      const follow = (await banner
        .getByRole("link", { name: "Follow on Instagram" })
        .boundingBox())!;

      expect(Math.round(logo.width)).toBe(40);
      expect(name.width, "the name shows").toBeGreaterThan(100);
      expect(name.x).toBeGreaterThanOrEqual(logo.x + logo.width);
      expect(follow.width).toBeGreaterThanOrEqual(44);
      expect(follow.height).toBeGreaterThanOrEqual(44);
      expect(follow.x).toBeGreaterThanOrEqual(name.x + name.width);
      expect(follow.x + follow.width).toBeLessThanOrEqual(width);
      // Below 375px the button is the icon alone.
      expect(follow.width < 60).toBe(width < 375);

      if (width < 1024) {
        const menu = (await banner.getByRole("button", { name: /menu/i }).boundingBox())!;
        expect(Math.round(menu.width)).toBe(44);
        expect(menu.x + menu.width).toBeLessThanOrEqual(width);
      }
    });
  }
});

// 20px and 24px stand for a reader who has set a larger font in the browser.
test.describe("the header with a larger font", () => {
  for (const font of [20, 24]) {
    for (const width of [320, 375, 412, 1024, 1280]) {
      test(`fits ${width}px at ${font}px`, async ({ browser }) => {
        // A plain window: a mobile profile widens its layout to fit, which would hide the fault.
        const context = await browser.newContext({ viewport: { width, height: 800 } });
        const page = await context.newPage();
        await page.goto("/");
        await page.locator("html").evaluate((el, px) => (el.style.fontSize = `${px}px`), font);
        const banner = page.getByRole("banner");
        const right = await banner
          .locator("a:visible, button:visible")
          .evaluateAll((els) => Math.max(...els.map((el) => el.getBoundingClientRect().right)));
        expect(right).toBeLessThanOrEqual(width);
        await expect(banner.getByRole("link", { name: "Word on the Water" })).toBeVisible();
        const follow = banner.getByRole("link", { name: "Follow on Instagram" });
        const { width: across, height: down } = (await follow.boundingBox())!;
        // Never squashed: as an icon alone it stays round.
        expect(across).toBeGreaterThanOrEqual(down - 1);
        // No taller than the room left above a section jumped to (scroll-padding-top: 5rem).
        expect((await banner.boundingBox())!.height).toBeLessThanOrEqual(5 * font);
        await context.close();
      });
    }
  }
});
