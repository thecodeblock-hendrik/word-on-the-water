import { expect, test, type Page } from "@playwright/test";

async function scrollDown(page: Page) {
  await page.locator("#believe").scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
}

async function clickHeaderAbout(page: Page) {
  if (page.viewportSize()!.width < 1024) {
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByTestId("mobile-menu").getByRole("link", { name: "About" }).click();
  } else {
    await page
      .getByRole("navigation", { name: "Main", exact: true })
      .getByRole("link", { name: "About" })
      .click();
  }
}

async function clickFooterOurStory(page: Page) {
  await page
    .getByRole("navigation", { name: "About" })
    .getByRole("link", { name: "Our story" })
    .click();
}

const links = [
  ["About", clickHeaderAbout],
  ["footer Our story", clickFooterOurStory],
] as const;

// Every time, including a second click and a page that was opened with a hash in its address.
for (const [name, click] of links) {
  for (const start of ["/", "/#top"]) {
    test(`${name} takes you to the top of the landing page, from ${start}, twice`, async ({
      page,
    }) => {
      await page.goto(start);
      for (let time = 0; time < 2; time++) {
        await scrollDown(page);
        await click(page);
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
        await expect(page).toHaveURL(/\/$/);
      }
    });
  }
}

test("who it is for lists three groups", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByLabel("Who this is for").getByRole("term")).toHaveCount(3);
});

test("who-it-is-for labels sit above their text at every width", async ({ page }) => {
  await page.goto("/");
  const list = page.getByLabel("Who this is for");
  const term = (await list.getByRole("term").first().boundingBox())!;
  const detail = (await list.getByRole("definition").first().boundingBox())!;
  expect(detail.x).toBe(term.x);
  expect(detail.y).toBeGreaterThan(term.y);
});

test("about body copy is regular size: only the heading and labels are display type", async ({
  page,
}) => {
  await page.goto("/");
  const sizes = await page
    .locator("#about p.font-serif")
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).fontSize));
  expect(sizes.length).toBeGreaterThan(0);
  for (const size of sizes) expect(size).toBe("17px");
});

test("who it is for sits beside the words from md", async ({ page }) => {
  await page.goto("/");
  const heading = (await page.locator("#about h2").boundingBox())!;
  const list = (await page.getByLabel("Who this is for").boundingBox())!;
  if (page.viewportSize()!.width >= 768) expect(list.x).toBeGreaterThan(heading.x + 200);
  else expect(list.y).toBeGreaterThan(heading.y + heading.height);
});
