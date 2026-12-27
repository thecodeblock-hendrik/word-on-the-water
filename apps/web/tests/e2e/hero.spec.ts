import { expect, test } from "./fixtures";

// Plain (non-mobile) windows so the size is exactly what is asked for.
const hero = "section[aria-labelledby=hero-headline]";
const punchline = "One devotional. Every Saturday at dawn.";

async function open(
  browser: import("@playwright/test").Browser,
  width: number,
  height = 900,
  blockFonts = false,
) {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  if (blockFonts) await page.route("**/*.woff2", (route) => route.abort());
  await page.goto("/");
  const box = async (locator: string) => (await page.locator(`${hero} ${locator}`).boundingBox())!;
  const link = async (name: string) =>
    (await page.locator(hero).getByRole("link", { name }).boundingBox())!;
  return { page, box, link };
}

for (const [width, height] of [
  [320, 568],
  [375, 667],
  [390, 844],
]) {
  test(`at ${width}x${height} the order is verse, buttons, lede, and the punchline needs no scroll`, async ({
    browser,
  }) => {
    const { page, box, link } = await open(browser, width, height);
    const verse = await box("blockquote");
    const punch = await link(punchline);
    const lede = await box("[data-lede]");
    expect(punch.y).toBeGreaterThan(verse.y + verse.height);
    expect(lede.y).toBeGreaterThan(punch.y + punch.height);
    // Above the bottom bar, which is about 70px with its distance from the edge.
    expect(punch.y + punch.height).toBeLessThanOrEqual(height - 70);
    // Two lines of text in the button, never three.
    expect(punch.height).toBeLessThanOrEqual(82);
    expect(punch.x + punch.width).toBeLessThanOrEqual(width);
    await expect(page.locator(`${hero} [data-board=small]`)).toBeVisible();
    await expect(page.locator(`${hero} [data-board=big]`)).toBeHidden();
  });
}

for (const width of [768, 1024, 1280, 1920]) {
  test(`at ${width}px the buttons come first and the big board covers no words`, async ({
    browser,
  }) => {
    const { page, box, link } = await open(browser, width);
    const punch = await link(punchline);
    const verse = await box("blockquote");
    expect(verse.y).toBeGreaterThan(punch.y + punch.height);
    await expect(page.locator(`${hero} [data-board=small]`)).toBeHidden();
    await expect(page.locator(`${hero} [data-board=big]`)).toBeVisible();
  });

  for (const fonts of ["loaded", "blocked", "wide"]) {
    test(`at ${width}px with fonts ${fonts}, the big board is clear of the words`, async ({
      browser,
    }) => {
      const { page } = await open(browser, width, 900, fonts !== "loaded");
      if (fonts === "wide") {
        // A machine without Arial (Linux, many Android phones) falls back to a much wider font.
        await page
          .locator(`${hero} h2`)
          .evaluate((h2) => (h2.style.fontFamily = 'Verdana, "DejaVu Sans", sans-serif'));
      }
      const covered = await page.locator(hero).evaluate((section) => {
        const board = section.querySelector("[data-board=big]")!.getBoundingClientRect();
        const words = section.querySelectorAll("h2 span, blockquote, [data-lede], a");
        return [...words]
          .filter((el) => {
            // The lines of text themselves, not the width of the block that holds them.
            const range = document.createRange();
            range.selectNodeContents(el);
            return [...range.getClientRects()].some(
              (r) =>
                r.right > board.left &&
                r.left < board.right &&
                r.bottom > board.top &&
                r.top < board.bottom,
            );
          })
          .map((el) => el.textContent);
      });
      expect(covered).toEqual([]);
    });
  }
}

test("the punchline button goes to What's coming", async ({ page }) => {
  await page.goto("/");
  await page.locator(hero).getByRole("link", { name: punchline }).click();
  await expect(page).toHaveURL(/#coming$/);
  await expect(page.locator("#coming")).toBeInViewport();
});

test("the swell draws once, and not with reduced motion", async ({ page }) => {
  const line = page.locator(`${hero} [data-tide-line]`);
  await page.goto("/");
  await expect(line).toHaveCSS("animation-name", "tide-draw");
  await expect(line).toHaveCSS("animation-iteration-count", "1");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(line).toHaveCSS("animation-name", "none");
});
