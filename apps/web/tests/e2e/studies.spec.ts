import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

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

const SESSION = `${HOME}/session-01`;

test("a session is readable without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(HOME);
  await page.getByRole("link", { name: /Called from the Water's Edge/ }).click();
  await expect(page).toHaveURL(SESSION);
  await page.getByRole("button", { name: "One page" }).click();
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(8);
  await page
    .getByRole("navigation", { name: "Sections" })
    .getByRole("link", { name: "Pray" })
    .click();
  await expect(page.getByRole("heading", { name: "Pray" })).toBeInViewport();
  await context.close();
});

test("Read It opens the chapter and Your study leads back", async ({ page }) => {
  await page.goto(`${SESSION}?step=read-it`);
  await page.getByRole("link", { name: /^Read Mark 1/ }).click();
  await expect(page).toHaveURL(`${ON}/bible/esv/mark/1`);
  await page.getByRole("link", { name: "Your study" }).click();
  await expect(page).toHaveURL(`${SESSION}?step=read-it`);
  await expect(page.getByRole("heading", { name: "Read It" })).toBeInViewport();
});

test("a session page has its own credit, no bottom bar and no sideways scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(SESSION);
  await expect(page.locator("[data-bottom-nav]")).toHaveCount(0);
  await expect(page.locator("body > footer")).toBeHidden();
  await expect(page.getByRole("link", { name: "www.esv.org" })).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(375);
});

test("a session page has no serious axe problem, in light and dark", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(SESSION);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id} ${v.nodes[0]?.target}`),
      scheme,
    ).toEqual([]);
  }
});

test("an unknown session is not found", async ({ page }) => {
  expect((await page.goto(`${HOME}/session-99`))!.status()).toBe(404);
});

test("Next, Back and the phone's Back button move one step, with focus on its heading", async ({
  page,
}) => {
  await page.goto(SESSION);
  await page.getByRole("link", { name: "Paddle out" }).click();
  await expect(page.getByRole("heading", { name: "The Lineup" })).toBeFocused();
  await page.getByRole("link", { name: "Next: Read It" }).click();
  await expect(page.getByRole("heading", { name: "Read It" })).toBeFocused();
  await page.getByRole("link", { name: "Next: Conditions" }).click();
  await expect(page).toHaveURL(`${SESSION}?step=conditions`);
  await page.goBack();
  await expect(page).toHaveURL(`${SESSION}?step=read-it`);
  await expect(page.getByRole("heading", { name: "Read It" })).toBeVisible();
});

test("answers survive a reload, never leave the device, and can be deleted", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) =>
    sent.push(`${r.url()} ${r.postData() ?? ""} ${JSON.stringify(r.headers())}`),
  );
  await page.goto(`${SESSION}?step=look-closer`);
  const box = page.getByRole("textbox", { name: /What were Simon/ });
  await box.fill("Their nets and their father");
  await page.reload();
  await expect(box).toHaveValue("Their nets and their father");
  await page.getByRole("link", { name: "Next question" }).click();
  await page.getByRole("button", { name: "One page" }).click();
  await expect(box).toHaveValue("Their nets and their father");
  await page.getByRole("button", { name: "Delete my answers" }).click();
  await page.getByRole("button", { name: "Yes, delete them" }).click();
  await expect(box).toHaveValue("");
  expect(sent.filter((r) => /nets|father/.test(r))).toEqual([]);
});

test("switching views stays on the same section and is remembered", async ({ page }) => {
  await page.goto(`${SESSION}?step=the-word`);
  await page.getByRole("button", { name: "One page" }).click();
  await expect(page).toHaveURL(`${SESSION}#the-word`);
  await expect(page.getByRole("heading", { name: "The Word" })).toBeInViewport();
  await page.reload();
  await expect(page.getByRole("navigation", { name: "Sections" })).toBeVisible();
  // The switch must be at hand while reading, or the place is lost on the way back up to it.
  await page
    .getByRole("navigation", { name: "Sections" })
    .getByRole("link", { name: "The Word" })
    .click();
  // Wait out the smooth scroll: a reader taps once the section has come to rest near the top.
  await expect
    .poll(() => page.locator("#the-word").evaluate((s) => s.getBoundingClientRect().top))
    .toBeLessThan(100);
  await expect(page.getByRole("button", { name: "Steps" })).toBeInViewport();
  await page.getByRole("button", { name: "Steps" }).click();
  await expect(page).toHaveURL(`${SESSION}?step=the-word`);
});

test("a step has no serious axe problem and no sideways scroll at 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(`${SESSION}?step=look-closer`);
    await expect(page.getByRole("textbox")).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id} ${v.nodes[0]?.target}`),
      scheme,
    ).toEqual([]);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(375);
  }
});

// The home screen app opens on the start page with no address bar, so the header is the way in.
test("the header leads to the study, only while studies are on", async ({ page }) => {
  const wide = page.viewportSize()!.width >= 1280;
  const open = async () => {
    if (!wide) await page.getByRole("button", { name: "Menu" }).click();
  };
  const link = page
    .getByRole("navigation", { name: wide ? "Main" : "Main menu", exact: true })
    .getByRole("link", { name: "Bible study" });
  await page.goto("/");
  await open();
  await expect(link).toHaveCount(0);
  await page.goto(`${ON}/`);
  await open();
  await link.click();
  await expect(page).toHaveURL(`${ON}/studies`);
});

test("with the study on, the header fits at every width", async ({ page }) => {
  for (const width of [375, 1024, 1279, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${ON}/`);
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(over, `${width}px`).toBeLessThanOrEqual(0);
    await expect(page.getByRole("button", { name: "Menu" })).toBeVisible({ visible: width < 1280 });
    // Follow stays at the right hand end, beside the menu button or the theme toggle.
    const follow = (await page.getByRole("link", { name: "Follow on Instagram" }).boundingBox())!;
    expect(follow.x, `Follow at ${width}px`).toBeGreaterThan(width / 2);
  }
});

test("finish a session, come back, and find the tick and the answers", async ({ page }) => {
  await page.goto(`${SESSION}?step=look-closer`);
  await page.getByRole("textbox", { name: /What were Simon/ }).fill("Their nets");
  await page.goto(`${SESSION}?step=pray`);
  await page.getByRole("button", { name: "Amen · finish" }).click();
  await expect(page).toHaveURL(`${SESSION}?step=done`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("You paddled out.");
  await expect(page.getByRole("button", { name: "Copy my answers" })).toBeVisible();
  // The router swaps the title as the screen changes: wait for it, or axe can catch the gap.
  await expect(page).toHaveTitle(/Called from the Water's Edge/);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id} ${v.nodes[0]?.target} ${v.nodes[0]?.failureSummary}`),
  ).toEqual([]);

  await page.getByRole("link", { name: "Back to the study" }).click();
  await expect(page.getByRole("img", { name: "1 of 17 sessions done" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Up next/ })).toHaveAttribute(
    "href",
    "/studies/who-then-is-this/session-02",
  );
  await page.getByRole("link", { name: /Called from the Water's Edge/ }).click();
  await expect(page.getByText(/^Completed ✓/)).toBeVisible();
  await expect(
    page.getByText("Their nets", { exact: true }).filter({ visible: true }),
  ).toBeVisible();
});

test.describe("on a first visit", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  const card = (page: Page) => page.getByRole("region", { name: "Who then is this?" });

  test("the welcome shows on every visit until the study is started", async ({ page }) => {
    await page.goto(HOME);
    await expect(card(page)).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);

    // Only looking at a session is not starting it.
    await page.goto(SESSION);
    await page.goto(HOME);
    await expect(card(page)).toBeVisible();

    await page.goto(SESSION);
    await page.getByRole("link", { name: "Paddle out" }).click();
    await expect(page).toHaveURL(`${SESSION}?step=the-lineup`);
    await page.goto(HOME);
    await expect(card(page)).toHaveCount(0);
  });

  test("Look around first goes down to the sessions and keeps the welcome", async ({ page }) => {
    await page.goto(HOME);
    await page.getByRole("link", { name: "Look around first" }).click();
    await expect(page).toHaveURL(`${HOME}#sessions`);
    await expect(page.getByRole("heading", { name: "By the lake" })).toBeInViewport();
    await expect(card(page)).toHaveCount(1);
  });

  test.describe("with JavaScript off", () => {
    test.use({ javaScriptEnabled: false });

    test("Look around first still goes down to the sessions", async ({ page }) => {
      await page.goto(HOME);
      await page.getByRole("link", { name: "Look around first" }).click();
      await expect(page).toHaveURL(`${HOME}#sessions`);
      await expect(page.getByRole("heading", { name: "By the lake" })).toBeInViewport();
    });
  });
});

test.describe("on an iPhone that has not added the site", () => {
  test.use({
    storageState: { cookies: [], origins: [] },
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
    viewport: { width: 375, height: 667 },
  });

  test("the study says to add it first, and the site banner stays away", async ({ page }) => {
    const advice = page.getByRole("complementary", { name: "Keep the study one tap away" });
    await page.goto(SESSION);
    await expect(advice).toContainText("before you start");
    await advice.getByRole("button", { name: "Not now" }).click();
    await expect(advice).toHaveCount(0);

    await page.evaluate(() => localStorage.clear());
    await page.goto(HOME);
    await expect(advice).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 600));
    await page.waitForTimeout(500);
    await expect(page.getByRole("complementary", { name: "Add to Home Screen" })).toHaveCount(0);
  });
});

test("the group guide downloads as a PDF from a session", async ({ page }) => {
  await page.goto(SESSION);
  const downloading = page.waitForEvent("download");
  await page.getByRole("link", { name: "A4" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("who-then-is-this-session-01-a4.pdf");
});

test("guide pages are not indexed, and nothing of them exists with studies off", async ({
  page,
  request,
}) => {
  const paths = [
    "/studies/who-then-is-this/guide",
    "/studies/who-then-is-this/session-01/guide",
    "/studies/who-then-is-this/downloads/who-then-is-this-study-a4.pdf",
  ];
  for (const path of paths) expect((await request.get(path)).status(), path).toBe(404);
  await page.goto(`${HOME}/session-01/guide`);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("body > header")).toBeHidden();
});

test("the study list and study home keep only the legal text of the footer", async ({ page }) => {
  for (const url of [`${ON}/studies`, HOME]) {
    await page.goto(url);
    const footer = page.locator("body > footer");
    await expect(footer.getByRole("link", { name: "Statement of faith" }), url).toBeHidden();
    await expect(footer.getByText(/Who then is this/), url).toBeHidden();
    await expect(footer.getByText(/Scripture quotations are from the ESV/), url).toBeVisible();
    await expect(footer.getByRole("link", { name: "www.esv.org" }), url).toBeVisible();
    await expect(footer.getByRole("link", { name: "Privacy policy" }), url).toBeVisible();
  }
});

const bibleButton = (page: Page) => page.getByRole("link", { name: "Bible: read Mark 1" });

test("the Bible button leads back to the same step, with the answer kept", async ({ page }) => {
  const step = `${SESSION}?step=look-closer&q=2`;
  await page.goto(step);
  await page.getByRole("textbox").first().fill("They left their nets");
  await expect(bibleButton(page)).toBeInViewport();
  await bibleButton(page).click();
  await expect(page).toHaveURL(`${ON}/bible/esv/mark/1`);
  await page.getByRole("link", { name: "Your study" }).click();
  await expect(page).toHaveURL(step);
  await expect(page.getByRole("textbox").first()).toHaveValue("They left their nets");
});

test("the Bible button leads back to the section being read on one page", async ({ page }) => {
  // Smooth scrolling is still moving when the next step runs, and this test depends on the place.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${SESSION}?step=the-word`);
  await page.getByRole("button", { name: "One page" }).click();
  // The heading is there in both views: wait for the one-page address before going on.
  await expect(page).toHaveURL(`${SESSION}#the-word`);
  await expect(page.getByRole("heading", { name: "The Word" })).toBeInViewport();
  await page.getByRole("textbox").first().fill("They left their nets");
  // Typing scrolled to the question: go back to the section the way back should name.
  await page.locator("#the-word").evaluate((el) => el.scrollIntoView());
  await bibleButton(page).click();
  await expect(page).toHaveURL(`${ON}/bible/esv/mark/1`);
  await page.getByRole("link", { name: "Your study" }).click();
  await expect(page).toHaveURL(`${SESSION}#the-word`);
  await expect(page.getByRole("heading", { name: "The Word" })).toBeInViewport();
  await expect(page.getByRole("textbox").first()).toHaveValue("They left their nets");
});

test("the Bible button works without JavaScript and fits at 320px", async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 640 },
  });
  const page = await context.newPage();
  await page.goto(`${SESSION}?step=conditions`);
  const box = (await bibleButton(page).boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await bibleButton(page).click();
  await expect(page).toHaveURL(`${ON}/bible/esv/mark/1`);
  await context.close();
});

test("the section links are one row that does not widen the page", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(`${SESSION}?step=the-lineup`);
  await page.getByRole("button", { name: "One page" }).click();
  await expect(page).toHaveURL(`${SESSION}#the-lineup`);
  const links = page.getByRole("navigation", { name: "Sections" }).getByRole("link");
  const tops = await links.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
  expect(new Set(tops.map(Math.round)).size).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("the one-page view has no serious axe problem, in light and dark", async ({ page }) => {
  await page.goto(`${SESSION}?step=the-lineup`);
  await page.getByRole("button", { name: "One page" }).click();
  await expect(page).toHaveURL(`${SESSION}#the-lineup`);
  // The title is briefly missing while the switch's redirect is applied.
  await expect(page).toHaveTitle(/Called from the Water's Edge/);
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id} ${v.nodes[0]?.target}`),
      scheme,
    ).toEqual([]);
  }
});

test("a focused link is never hidden behind the floating control", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  const link = page.getByRole("link", { name: "www.esv.org" });
  /** Whether the link is what you would touch at its own centre. */
  const onTop = () =>
    link.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    });
  // Each step puts the link at a different height, some of them behind the floating block.
  for (const step of ["the-lineup", "read-it", "conditions", "look-closer", "pray"]) {
    await page.goto(`${SESSION}?step=${step}`);
    // The step heading takes focus once the page's script runs: after that, or it cancels our scroll.
    await expect(page.locator(`#${step}-h`)).toBeFocused();
    await link.focus();
    await expect.poll(onTop, step).toBe(true);
  }
});

test("on a phone the group guide sizes sit side by side under their label", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(HOME);
  const label = (await page.getByText("Group guide for the whole study (PDF)").boundingBox())!;
  const a4 = (await page.getByRole("link", { name: "A4" }).boundingBox())!;
  const letter = (await page.getByRole("link", { name: "US Letter" }).boundingBox())!;
  expect(a4.y).toBeGreaterThanOrEqual(label.y + label.height);
  expect(letter.y).toBe(a4.y);
});

test("on a wide screen every section link is in view", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${SESSION}?step=the-lineup`);
  await page.getByRole("button", { name: "One page" }).click();
  await expect(page).toHaveURL(`${SESSION}#the-lineup`);
  const nav = page.getByRole("navigation", { name: "Sections" });
  expect(await nav.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
});

test("on a short screen the controls scroll with the page", async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  const block = page.locator("[data-floating-controls]");
  await page.goto(`${SESSION}?step=look-closer&q=2`);
  await expect(block).toHaveCSS("position", "static");
  await page.getByRole("button", { name: "One page" }).click();
  await expect(page).toHaveURL(`${SESSION}#look-closer`);
  await expect(block).toHaveCSS("position", "static");
});

test.describe("carrying on where you left off", () => {
  const SECOND = `${HOME}/session-02`;
  const card = (page: Page) => page.getByRole("link", { name: /Who Then Is This\?/ });
  const row = (page: Page) => page.getByRole("link", { name: /In progress/ });
  const place = async (page: Page) =>
    (await page.context().cookies()).find((c) => c.name === "study-place-who-then-is-this")?.value;
  const onePage = (page: Page) =>
    page.context().addCookies([{ name: "study-view", value: "page", url: ON }]);
  const scrollTo = (page: Page, id: string) =>
    page.locator(`#${id}`).evaluate((el) => el.scrollIntoView({ behavior: "instant" }));

  test("from a step, through the list, the study and the intro", async ({ page }) => {
    await page.goto(`${SECOND}?step=look-closer&q=2`);
    await expect.poll(() => place(page)).toBe("session-02.look-closer.2");

    await page.goto(`${ON}/studies`);
    await expect(card(page)).toContainText("Continue study");
    await card(page).click();
    // The list's card says "In progress" too: wait for the study before looking for the session.
    await expect(page).toHaveURL(HOME);
    await row(page).click();
    await expect(page).toHaveURL(`${SECOND}?step=look-closer&q=2`);

    await page.getByRole("link", { name: "Close", exact: true }).click();
    await expect(row(page)).toContainText("Look Closer");
    await page.getByRole("link", { name: "Continue: Look Closer" }).click();
    await expect(page).toHaveURL(`${SECOND}?step=look-closer&q=2`);
  });

  test("on one page, down to the last sections", async ({ page }) => {
    await onePage(page);
    for (const id of ["pray", "go-deeper"]) {
      await page.goto(SECOND);
      // Scrolling is only seen once the page's script is running, as its answer boxes show.
      await expect(page.getByRole("textbox").first()).toBeAttached();
      await scrollTo(page, id);
      await expect.poll(() => place(page)).toBe(`session-02.${id}.1`);
    }
    await page.goto(HOME);
    await row(page).click();
    await expect(page).toHaveURL(`${SECOND}#go-deeper`);
    await expect(page.locator("#go-deeper")).toContainText("You are here");
    await expect(page.locator("#go-deeper")).toBeInViewport();
  });

  test("the Look Closer question is kept through both views", async ({ page }) => {
    await page.goto(`${SECOND}?step=look-closer&q=3`);
    await expect.poll(() => place(page)).toBe("session-02.look-closer.3");
    await page.getByRole("button", { name: "One page" }).click();
    await expect(page).toHaveURL(`${SECOND}#look-closer`);
    await expect.poll(() => place(page)).toBe("session-02.look-closer.3");
    await page.getByRole("button", { name: "Steps" }).click();
    await expect(page).toHaveURL(`${SECOND}?step=look-closer&q=3`);
  });

  // 24px stands for a reader who has set a larger font in the browser.
  for (const font of [16, 24]) {
    test(`a slow load does not move the saved section or the place, ${font}px font`, async ({
      page,
    }) => {
      await onePage(page);
      await page
        .context()
        .addCookies([
          { name: "study-place-who-then-is-this", value: "session-02.pray.1", url: ON },
        ]);
      let release = () => {};
      const held = new Promise<void>((resolve) => (release = resolve));
      // Late web fonts re-wrap the text, which is not what this test is about: leave them out.
      await page.route(/\.woff2$/, (route) => route.abort());
      await page.route(/_next\/static\/.*\.js/, async (route) => {
        await held;
        await route.continue();
      });
      // The font is set before the page is drawn, as a browser's own setting would be.
      await page.addInitScript((px) => {
        const apply = () => (document.documentElement.style.fontSize = `${px}px`);
        if (document.documentElement) return apply();
        new MutationObserver((_, observer) => {
          if (!document.documentElement) return;
          apply();
          observer.disconnect();
        }).observe(document, { childList: true });
      }, font);
      // The page is drawn and at its section, but no script has run yet.
      await page.goto(`${SECOND}#pray`, { waitUntil: "commit" });
      const pray = page.locator("#pray");
      // From the top of the visible screen: on a page wider than the phone (at 24px the header
      // still is), the screen sits part way down the layout.
      const top = () =>
        pray.evaluate((el) =>
          Math.round(el.getBoundingClientRect().top - window.visualViewport!.offsetTop),
        );
      // The browser's own smooth jump can stop short while the page is still laying out, so scroll
      // until the section is near the top of the screen and stays there. (Not reducedMotion: see the
      // axe test below.)
      await expect
        .poll(async () => {
          await pray.evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
          const first = await top();
          await page.waitForTimeout(250);
          return first < 200 && first === (await top());
        })
        .toBe(true);
      // Some browsers correct the scroll when a section grows, so check that none does.
      const height = () =>
        page
          .locator("#look-closer")
          .evaluate((el) => Math.round(el.getBoundingClientRect().height));
      const room = await height();
      const before = await top();
      release();
      await expect(page.getByRole("textbox").first()).toBeAttached();
      // Positions are rounded, so a pixel either way is the same place.
      expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(1);
      expect(Math.abs((await height()) - room)).toBeLessThanOrEqual(1);
      expect(await place(page)).toBe("session-02.pray.1");
    });
  }

  test("going back shows the newest place, not the page as it was", async ({ page }) => {
    await page.goto(`${SECOND}?step=read-it`);
    await expect.poll(() => place(page)).toBe("session-02.read-it.1");
    await page.goto(`${ON}/studies`);
    await card(page).click();
    await expect(row(page)).toHaveAttribute("href", /step=read-it$/);
    await row(page).click();
    await page.getByRole("link", { name: "Next: Conditions" }).click();
    await expect.poll(() => place(page)).toBe("session-02.conditions.1");
    // Jump straight back past the step before, so only the study page is shown again.
    await page.evaluate(() => history.go(-2));
    await expect(page).toHaveURL(HOME);
    await expect(row(page)).toHaveAttribute("href", /step=conditions$/);
  });

  test("going back to the list of studies offers to continue", async ({ page }) => {
    await page.goto(`${ON}/studies`);
    await expect(card(page)).toContainText("Open the study");
    await card(page).click();
    await page.getByRole("link", { name: /Not for the Strong Swimmers/ }).click();
    await page.getByRole("link", { name: "Paddle out" }).click();
    await expect.poll(() => place(page)).toBe("session-02.the-lineup.1");
    await page.evaluate(() => history.go(-3));
    await expect(page).toHaveURL(`${ON}/studies`);
    await expect(card(page)).toContainText("Continue study");
  });

  test("without JavaScript the pages work and nothing is saved", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(SECOND);
    await page.getByRole("link", { name: "Paddle out" }).click();
    await page.getByRole("link", { name: "Next: Read It" }).click();
    await expect(page.getByRole("heading", { name: "Read It" })).toBeVisible();
    expect(await place(page)).toBeUndefined();
    await page.goto(`${ON}/studies`);
    await expect(card(page)).toContainText("Open the study");
    await context.close();
  });

  test("the place holds no answer and is in no request body", async ({ page }) => {
    const bodies: string[] = [];
    page.on("request", (r) => bodies.push(r.postData() ?? ""));
    await page.goto(`${SECOND}?step=look-closer`);
    await page.getByRole("textbox").first().fill("A private thought");
    await page.getByRole("link", { name: "Next question" }).click();
    await expect.poll(() => place(page)).toBe("session-02.look-closer.2");
    await page.goto(HOME);
    expect(bodies.join(" ")).not.toContain("session-02.look-closer");
    expect(await place(page)).not.toContain("private");
  });

  test("the marked screens pass axe and fit a phone, in light and dark", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(`${SECOND}?step=conditions`);
    await expect.poll(() => place(page)).toBe("session-02.conditions.1");
    const check = async (url: string, mark: string) => {
      for (const scheme of ["light", "dark"] as const) {
        // Not reducedMotion: its near-zero transitions let WebKit be read with colours half set.
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(url);
        // An address that differs only after # does not load the page again by itself.
        await page.reload();
        await expect(page.getByText(mark).first()).toBeVisible();
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(
          violations
            .filter((v) => v.impact === "serious" || v.impact === "critical")
            .map((v) => `${v.id} ${v.nodes[0]?.target}`),
          `${scheme} ${url}`,
        ).toEqual([]);
        const width = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(width, url).toBeLessThanOrEqual(375);
      }
    };
    await check(`${ON}/studies`, "In progress");
    await check(HOME, "In progress");
    await check(SECOND, "In progress");
    await onePage(page);
    await check(`${SECOND}#conditions`, "You are here");
  });
});

test("with the study on, nine links give way to the menu at a larger font", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await page.goto(`${ON}/`);
  await page.locator("html").evaluate((el) => (el.style.fontSize = "20px"));
  await expect(page.getByRole("button", { name: "Menu" })).toBeVisible();
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
  await context.close();
});

test("with every link showing, none runs over the site name", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${ON}/`);
  const banner = page.getByRole("banner");
  const name = (await banner.getByText("Word on the Water").boundingBox())!;
  const first = (await banner.getByRole("link", { name: "About" }).boundingBox())!;
  expect(first.x).toBeGreaterThanOrEqual(name.x + name.width);
});
