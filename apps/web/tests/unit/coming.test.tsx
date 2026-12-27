// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Coming } from "@/components/sections/coming";
import { coming } from "@/content/landing";
import { formatDate } from "@/lib/devotionals/format";
import { featured, loadContent } from "@/lib/devotionals/load";
import { seriesView } from "@/lib/devotionals/series-view";

afterEach(cleanup);

const content = loadContent();

/** The section as the home page builds it on a given day. */
function on(today: string) {
  const devotional = featured(content.devotionals, today)!;
  const series = content.series.find((s) => s.slug === devotional.meta.series)!;
  const weeks = seriesView(devotional, series, content.devotionals, today).items;
  const view = render(<Coming devotional={devotional} series={series} weeks={weeks} />);
  return { ...view, devotional, series };
}

const boards = (title: string) =>
  within(screen.getByRole("list", { name: `Weeks in ${title}` })).getAllByRole("listitem");

describe("coming content", () => {
  it("keeps to the design limits", () => {
    expect(coming.heading.length).toBeLessThanOrEqual(40);
    for (const offer of coming.offers) {
      expect(offer.title.length).toBeLessThanOrEqual(28);
      expect(offer.body.length).toBeLessThanOrEqual(140);
    }
  });

  it("has two offers for later: teaching series, then audio and video", () => {
    expect(coming.offers.map((o) => o.title)).toEqual(["Bible teaching series", "Audio and video"]);
    expect(coming.offers[0].body).not.toMatch(/Mark|first series/);
    expect(coming.offers[1].body).not.toMatch(/Podcast|YouTube|decide/);
  });
});

describe("the quiver", () => {
  it("is headed This season's quiver, with the series name and description", () => {
    const { series } = on("2027-01-02");
    const region = screen.getByRole("region", { name: "This season's quiver" });
    expect(region).toHaveAttribute("id", "coming");
    expect(region).toHaveTextContent(series.title);
    expect(region).toHaveTextContent(series.description);
  });

  it.each([
    ["2026-12-12", "Advent", 5],
    ["2027-01-02", "Wind & Sea", 6],
  ])("on %s draws one board per week of %s (%i)", (today, title, weeks) => {
    on(today);
    expect(boards(title)).toHaveLength(weeks);
  });

  it("paints only the current week, with the series art, and links it", () => {
    const { devotional } = on("2026-12-12");
    const painted = boards("Advent").filter((board) => board.querySelector("img"));
    expect(painted).toHaveLength(1);
    expect(painted[0]).toHaveTextContent("Out now");
    expect(within(painted[0]).getByRole("link")).toHaveAttribute(
      "href",
      `/devotionals/${devotional.slug}`,
    );
  });

  it("links earlier weeks by number, and gives later weeks a date and no link", () => {
    on("2026-12-12");
    const [first, , third, fourth, fifth] = boards("Advent");
    expect(within(first).getByRole("link")).toHaveAccessibleName("More Than Watchmen Week 1");
    expect(third).toHaveTextContent("Out now");
    for (const later of [fourth, fifth]) expect(within(later).queryByRole("link")).toBeNull();
    expect(fourth).toHaveTextContent("Coming 19 Dec");
  });

  it("can be reached and scrolled with the keyboard", () => {
    on("2027-01-02");
    expect(screen.getByRole("list", { name: "Weeks in Wind & Sea" })).toHaveAttribute(
      "tabindex",
      "0",
    );
  });
});

describe("the devotional card", () => {
  const card = () => screen.getAllByRole("article")[0];

  it("shows title, date, author, week and the start of the text", () => {
    const { devotional, series } = on("2027-01-02");
    expect(within(card()).getByRole("heading", { level: 3 })).toHaveTextContent(
      devotional.meta.title,
    );
    expect(card()).toHaveTextContent(formatDate(devotional.meta.publishAt));
    expect(card()).toHaveTextContent("by H");
    expect(card()).toHaveTextContent(`${series.title}, week 1 of 6`);
    // The first words only: the rest holds markdown, which is rendered.
    expect(card()).toHaveTextContent(devotional.sections[0].markdown.slice(0, 60));
  });

  it("lists passage, read time and conditions", () => {
    const { devotional } = on("2027-01-02");
    const terms = [...card().querySelectorAll("dt")].map((dt) => dt.textContent);
    expect(terms).toEqual(["Passage", "Read time", "Conditions"]);
    expect(card()).toHaveTextContent(devotional.meta.passages.join("; "));
    expect(card()).toHaveTextContent(`${devotional.readMinutes} min`);
    expect(card()).toHaveTextContent(devotional.meta.reportConditions);
  });

  it("links to the full devotional and to all series", () => {
    const { devotional } = on("2027-01-02");
    expect(screen.getByRole("link", { name: "Read the full devotional" })).toHaveAttribute(
      "href",
      `/devotionals/${devotional.slug}`,
    );
    expect(screen.getByRole("link", { name: /see all series/i })).toHaveAttribute(
      "href",
      "/series",
    );
  });

  it("comes before the later offers, and nothing is a placeholder", () => {
    const { container } = on("2027-01-02");
    const [, planning, later] = screen.getAllByRole("article");
    expect(planning).toHaveTextContent("In planning");
    expect(later).toHaveTextContent("Later");
    expect(container.querySelectorAll("[data-placeholder]")).toHaveLength(0);
  });
});
