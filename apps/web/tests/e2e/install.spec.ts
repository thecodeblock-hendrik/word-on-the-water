import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

// A first visit: nothing chosen yet.
test.use({ storageState: { cookies: [], origins: [] } });

const banner = (page: Page) => page.getByRole("complementary", { name: "Add to Home Screen" });
const scroll = (page: Page) => page.evaluate(() => window.scrollTo(0, 600));

test.describe("on an iPhone", () => {
  test.use({ userAgent: IPHONE, viewport: { width: 375, height: 667 } });

  test("appears after scrolling, shows the steps and closes for the visit", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(banner(page)).toHaveCount(0);
    await scroll(page);
    await banner(page).getByRole("button", { name: "Show me how" }).click();
    await expect(banner(page).getByRole("listitem")).toHaveCount(3);

    const { violations } = await new AxeBuilder({ page }).include("aside").analyze();
    expect(violations).toEqual([]);

    await banner(page).getByRole("button", { name: "Close" }).click();
    await expect(banner(page)).toHaveCount(0);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await scroll(page);
    await expect(banner(page)).toHaveCount(0);

    // A new tab is a new visit.
    const next = await context.newPage();
    await next.goto("/");
    await next.waitForLoadState("networkidle");
    await scroll(next);
    await expect(banner(next)).toBeVisible();
  });

  test("sits above the bottom bar", async ({ page, baseURL }) => {
    await page.goto(`${baseURL!.replace("3100", "3102")}/`);
    await page.waitForLoadState("networkidle");
    await scroll(page);
    const box = (await banner(page).boundingBox())!;
    const bar = (await page.locator("[data-bottom-nav]").boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(bar.y);
  });

  test("stays off a study session, whose controls are where it would sit", async ({
    page,
    baseURL,
  }) => {
    const session = "/studies/who-then-is-this/session-01";
    await page.goto(`${baseURL!.replace("3100", "3102")}${session}`);
    await page.waitForLoadState("networkidle");
    // The whole session on one page is long enough to bring the notice up.
    await page.getByRole("button", { name: "One page" }).click();
    await expect(page).toHaveURL(new RegExp(session));
    await scroll(page);
    await page.waitForTimeout(500);
    await expect(banner(page)).toHaveCount(0);
  });

  test("the menu links to the instructions page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByTestId("mobile-menu").getByRole("link", { name: "Add to Home Screen" }).click();
    await expect(page).toHaveURL("/install");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Add to Home Screen");
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });
});

test.describe("where the browser can install", () => {
  test.use({ viewport: { width: 412, height: 800 } });

  test("Add opens the browser's own prompt", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => {
      const offer = Object.assign(new Event("beforeinstallprompt"), {
        prompt: async () => void (document.body.dataset.prompted = "yes"),
        userChoice: Promise.resolve({ outcome: "accepted" }),
      });
      window.dispatchEvent(offer);
    });
    await scroll(page);
    await banner(page).getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.locator("body")).toHaveAttribute("data-prompted", "yes");
    await expect(banner(page)).toHaveCount(0);
  });
});
