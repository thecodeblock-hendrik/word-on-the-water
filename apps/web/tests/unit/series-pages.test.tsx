// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SeriesDetailPage, { generateMetadata } from "@/app/series/[slug]/page";
import Home from "@/app/page";
import SeriesPage from "@/app/series/page";
import { SeriesCoverCard } from "@/components/series/series-cover-card";
import { loadContent } from "@/lib/devotionals/load";
import { seriesArchive } from "@/lib/devotionals/series-archive";

const on = (day: string) => vi.stubEnv("DEVOTIONAL_TODAY", day);
const props = (slug: string) => ({ params: Promise.resolve({ slug }) });

beforeEach(() => on("2026-12-06"));
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("the series home", () => {
  it("features the series running now, with its week, progress and a way to read it", () => {
    render(<SeriesPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Series" })).toBeInTheDocument();
    const featured = screen.getByRole("article");
    expect(within(featured).getByRole("heading", { name: "Advent" })).toBeInTheDocument();
    expect(featured).toHaveTextContent("This season");
    expect(featured).toHaveTextContent("Week 2 of 5: The Long Wait");
    expect(within(featured).getByRole("link", { name: "Read this week" })).toHaveAttribute(
      "href",
      "/devotionals/advent-02-the-long-wait",
    );
    expect(within(featured).getByRole("link", { name: "See all 5 weeks" })).toHaveAttribute(
      "href",
      "/series/advent",
    );
  });

  it("has no past series, and does not list a series before it starts", () => {
    render(<SeriesPage />);
    expect(screen.queryByRole("heading", { name: "Past series" })).toBeNull();
    expect(screen.queryByText("Wind & Sea")).toBeNull();
  });

  it("calls a finished series the latest, and offers its newest devotional", () => {
    on("2026-12-26");
    render(<SeriesPage />);
    const featured = screen.getByRole("article");
    expect(featured).toHaveTextContent("Latest series");
    expect(within(featured).getByRole("link", { name: "Read the latest" })).toHaveAttribute(
      "href",
      "/devotionals/advent-05-the-word-became-flesh",
    );
  });
});

describe("a past series cover", () => {
  it("is one link to the series with its name, length and dates", () => {
    on("2026-12-26");
    const { devotionals, series } = loadContent();
    const entry = seriesArchive(series, devotionals, "2026-12-26").latest!;
    render(<SeriesCoverCard entry={entry} eager={false} />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/series/advent");
    expect(link).toHaveTextContent("Advent");
    expect(link).toHaveTextContent("5 weeks · 28 Nov – 26 Dec 2026");
    expect(link.querySelectorAll("img")).toHaveLength(2);
  });
});

describe("a series page", () => {
  const open = async (slug = "advent") => render(await SeriesDetailPage(props(slug)));

  it("has the breadcrumb, one h1 and the introduction", async () => {
    await open();
    const crumbs = screen.getByRole("navigation", { name: /breadcrumb/i });
    expect(crumbs).toHaveTextContent("Series / Advent");
    expect(within(crumbs).getByRole("link", { name: "Series" })).toHaveAttribute("href", "/series");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Advent");
    expect(screen.getByText(/Five Saturdays of watching and waiting/)).toBeInTheDocument();
  });

  it("lists every week in order: published ones are links, the next ones are dimmed and not", async () => {
    await open();
    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items).toHaveLength(5);
    expect(items[0]).toHaveTextContent("Week 1");
    expect(within(items[0]).getByRole("link")).toHaveAttribute(
      "href",
      "/devotionals/advent-01-more-than-watchmen",
    );
    expect(items[1]).toHaveTextContent("Week 2 · This week");
    expect(items[2]).toHaveTextContent("Week 3 · Coming 12 December");
    expect(within(items[2]).queryByRole("link")).toBeNull();
    expect(within(items[4]).queryByRole("link")).toBeNull();
  });

  it("offers to start at week 1, in the sticky bar and beside the introduction", async () => {
    await open();
    const links = screen
      .getAllByRole("link")
      .filter((l) => l.getAttribute("href") === "/devotionals/advent-01-more-than-watchmen");
    expect(links.map((l) => l.textContent)).toContain("Start at week 1");
    expect(screen.getByText("Start at week 1", { selector: "b" })).toBeInTheDocument();
  });

  it("is a 404 for a series that has not started, or does not exist", async () => {
    await expect(SeriesDetailPage(props("wind-and-sea"))).rejects.toThrow();
    await expect(SeriesDetailPage(props("nope"))).rejects.toThrow();
  });

  it("has its own title, description and address", async () => {
    const meta = await generateMetadata(props("advent"));
    expect(meta.title).toBe("Advent: a devotional series");
    expect(meta.alternates?.canonical).toBe("/series/advent");
  });
});

describe("the way in from the landing page", () => {
  it("has a See all series link under the weekly card", () => {
    render(<Home />);
    expect(screen.getByRole("link", { name: /see all series/i })).toHaveAttribute(
      "href",
      "/series",
    );
  });
});
