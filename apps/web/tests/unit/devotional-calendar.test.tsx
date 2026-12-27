// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import DevotionalPage from "@/app/devotionals/[slug]/page";
import Home from "@/app/page";
import { loadContent } from "@/lib/devotionals/load";

const { devotionals } = loadContent();
const bySeriesNumber = (n: number) =>
  devotionals.find((d) => d.meta.series === "advent" && d.meta.seriesNumber === n)!;
const one = bySeriesNumber(1);
const two = bySeriesNumber(2);
const three = bySeriesNumber(3);
const four = bySeriesNumber(4);
const five = bySeriesNumber(5);

const on = (day: string) => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${day}T08:00:00Z`));
};
const props = (slug: string) => ({ params: Promise.resolve({ slug }) });

beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("the landing card follows the calendar", () => {
  /** The report of the chosen week: the others are in the page but not shown. */
  const card = () => {
    const chosen = screen.getByRole<HTMLInputElement>("radio", { checked: true });
    return document.querySelector<HTMLElement>(`article[data-week="${chosen.value}"]`)!;
  };

  it.each([
    ["before launch", "2026-11-06", one],
    ["on launch day", "2026-11-28", one],
    ["the day before week 2", "2026-12-04", one],
    ["on the day week 2 is published", "2026-12-05", two],
    ["the day before week 3", "2026-12-11", two],
    ["on the day week 3 is published", "2026-12-12", three],
    ["the day before week 4", "2026-12-18", three],
    ["on the day week 4 is published", "2026-12-19", four],
    ["the day before week 5", "2026-12-25", four],
    ["on the day week 5 is published", "2026-12-26", five],
    ["after week 5", "2027-01-01", five],
  ])("%s (%s) shows the right devotional", (_label, day, expected) => {
    on(day);
    render(<Home />);
    expect(within(card()).getByRole("heading", { level: 3 })).toHaveTextContent(
      expected.meta.title,
    );
    expect(within(card()).getByRole("link", { name: /^read week/i })).toHaveAttribute(
      "href",
      `/devotionals/${expected.slug}`,
    );
  });
});

describe("going back through the series", () => {
  const weeks = () => screen.getByRole("navigation", { name: "Advent weeks" });
  const seriesNav = () => screen.getByRole("navigation", { name: "Series" });

  it("week 2 links back to week 1 in the list and in the Previous card", async () => {
    on("2026-12-05");
    render(await DevotionalPage(props(two.slug)));
    const items = weeks().querySelectorAll("li");
    expect(
      within(items[0] as HTMLElement).getByRole("link", { name: one.meta.title }),
    ).toHaveAttribute("href", `/devotionals/${one.slug}`);
    expect(items[1]).toHaveAttribute("aria-current", "page");
    expect(within(items[1] as HTMLElement).queryByRole("link")).toBeNull();
    expect(
      within(seriesNav()).getByRole("link", { name: new RegExp(one.meta.title) }),
    ).toHaveAttribute("href", `/devotionals/${one.slug}`);
  });

  it("only published weeks are links: week 3 is not", async () => {
    on("2026-12-05");
    render(await DevotionalPage(props(two.slug)));
    const items = weeks().querySelectorAll("li");
    expect(within(items[2] as HTMLElement).queryByRole("link")).toBeNull();
    expect(seriesNav()).toHaveTextContent("Next · Coming 12 December");
    expect(within(seriesNav()).queryAllByRole("link", { name: /Next/ })).toHaveLength(0);
  });

  it("week 1 links forward to week 2 once it is published, and not before", async () => {
    on("2026-12-04");
    const before = render(await DevotionalPage(props(one.slug)));
    expect(within(weeks().querySelectorAll("li")[1] as HTMLElement).queryByRole("link")).toBeNull();
    before.unmount();

    on("2026-12-05");
    render(await DevotionalPage(props(one.slug)));
    expect(
      within(weeks().querySelectorAll("li")[1] as HTMLElement).getByRole("link"),
    ).toHaveAttribute("href", `/devotionals/${two.slug}`);
    expect(within(seriesNav()).getByRole("link", { name: /Next/ })).toHaveAttribute(
      "href",
      `/devotionals/${two.slug}`,
    );
  });

  it("week 2 is a 404 until its publish date", async () => {
    on("2026-12-04");
    await expect(DevotionalPage(props(two.slug))).rejects.toThrow(
      /NEXT_HTTP_ERROR_FALLBACK;404|NEXT_NOT_FOUND/,
    );
  });
});
