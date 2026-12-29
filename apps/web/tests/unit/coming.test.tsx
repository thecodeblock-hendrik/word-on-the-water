// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Coming } from "@/components/sections/coming";
import { coming, report } from "@/content/landing";
import { formatDateShort } from "@/lib/devotionals/format";
import { featured, loadContent } from "@/lib/devotionals/load";
import { nextSeries, seasonWeeks } from "@/lib/devotionals/season";

afterEach(cleanup);

const content = loadContent();

/** The section as the home page builds it on a given day. */
function on(today: string) {
  const devotional = featured(content.devotionals, today)!;
  const series = content.series.find((s) => s.slug === devotional.meta.series)!;
  const view = render(
    <Coming
      devotional={devotional}
      series={series}
      weeks={seasonWeeks(series, content.devotionals, today)}
      next={nextSeries(content.series, today)}
    />,
  );
  return { ...view, devotional, series };
}

const switcher = (title: string) =>
  within(screen.getByRole("group", { name: `Weeks in ${title}` })).getAllByRole("listitem");

/** The report of one week. All are in the page; CSS shows the chosen one. */
const card = (week: number) => document.querySelector<HTMLElement>(`article[data-week="${week}"]`)!;

describe("coming content", () => {
  it("keeps to the design limits", () => {
    expect(report.heading.length).toBeLessThanOrEqual(40);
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

describe("the surf report", () => {
  it("is headed Saturday's surf report, with the series name and description", () => {
    const { series } = on("2027-01-09");
    const region = screen.getByRole("region", { name: "Saturday's surf report" });
    expect(region).toHaveAttribute("id", "coming");
    expect(region).toHaveTextContent(`${series.title}. ${series.description}`);
    expect(region).not.toHaveTextContent("is complete");
  });

  it("says when a finished series is complete and the next one starts", () => {
    on("2026-12-27");
    expect(screen.getByRole("region", { name: "Saturday's surf report" })).toHaveTextContent(
      "Advent is complete. Wind & Sea starts on Saturday 2 January.",
    );
  });

  it.each([
    ["2026-12-12", "Advent", 5],
    ["2027-01-02", "Wind & Sea", 6],
  ])("on %s has one place per week of %s (%i)", (today, title, weeks) => {
    on(today);
    expect(switcher(title)).toHaveLength(weeks);
  });

  it("offers the published weeks to choose, with the latest chosen", () => {
    on("2026-12-12");
    const radios = screen.getAllByRole("radio");
    expect(radios.map((radio) => radio.getAttribute("aria-label"))).toEqual([
      "Week 1, More Than Watchmen",
      "Week 2, The Long Wait",
      "Week 3, A Quiet Man's Yes",
    ]);
    expect(radios[2]).toBeChecked();
  });

  it("draws every week's wave with its date and number", () => {
    on("2026-12-12");
    const [first] = switcher("Advent");
    expect(first).toHaveTextContent("28 Nov1");
    for (const week of switcher("Advent")) {
      expect(week.querySelectorAll("svg rect")).toHaveLength(6);
    }
  });

  it("draws a week still to come as dashed bars", () => {
    on("2026-12-12");
    const [first, , , fourth] = switcher("Advent");
    expect(fourth.querySelector("rect")).toHaveAttribute("stroke-dasharray");
    expect(first.querySelector("rect")).not.toHaveAttribute("stroke-dasharray");
  });

  it("shows a later week's date and number, says it is coming, and offers no choice", () => {
    on("2026-12-12");
    const fourth = switcher("Advent")[3];
    expect(within(fourth).queryByRole("radio")).toBeNull();
    expect(fourth).toHaveTextContent("Coming 19 Dec4");
  });

  it("fits the longest series the stylesheet can show", () => {
    for (const series of content.series) expect(series.outline.length).toBeLessThanOrEqual(13);
  });
});

describe("the week's report", () => {
  it("shows week, date, conditions, title, line, passage and read time", () => {
    const { devotional } = on("2027-01-09");
    const { meta } = devotional;
    expect(card(2)).toHaveTextContent(`Week 2 of 6, ${formatDateShort(meta.publishAt)}`);
    expect(card(2)).toHaveTextContent(meta.reportConditions);
    expect(within(card(2)).getByRole("heading", { level: 3 })).toHaveTextContent(meta.title);
    expect(card(2)).toHaveTextContent("They couldn't see Him. He could see them.");
    expect(card(2)).toHaveTextContent(
      `${meta.passages.join("; ")}. ${devotional.readMinutes} min read.`,
    );
  });

  it("links each published week to its devotional, and offers all series", () => {
    const { devotional } = on("2027-01-09");
    expect(within(card(2)).getByRole("link", { name: "Read week 2" })).toHaveAttribute(
      "href",
      `/devotionals/${devotional.slug}`,
    );
    expect(within(card(1)).getByRole("link", { name: "Read week 1" })).toHaveAttribute(
      "href",
      "/devotionals/wind-and-sea-01-who-then-is-this",
    );
    expect(card(3)).toBeNull();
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
