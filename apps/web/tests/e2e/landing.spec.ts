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
    await expect(page.getByRole("list", { name: /^Weeks in/ }).getByRole("link")).not.toHaveCount(
      0,
    );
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
