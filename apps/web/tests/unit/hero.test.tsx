// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Hero } from "@/components/sections/hero";
import { hero } from "@/content/landing";
import { loadContent } from "@/lib/devotionals/load";

const series = loadContent().series.find((s) => s.slug === "wind-and-sea")!;
const renderHero = () => render(<Hero series={series} />);
const link = (name: string) => screen.getByRole("link", { name });

afterEach(cleanup);

describe("hero content", () => {
  it("keeps the lede to the design document limit", () => {
    expect(hero.lede.length).toBeLessThanOrEqual(240);
  });

  it("quotes Mark 4:41 in full with structured reference", () => {
    expect(hero.verse.reference).toEqual({ book: "Mark", chapter: 4, verses: "41" });
    expect(hero.verse.text).toBe("Who then is this, that even the wind and the sea obey him?");
  });
});

describe("Hero", () => {
  it("keeps the site name as the one h1, hidden", () => {
    renderHero();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Word on the Water");
    expect(screen.getByRole("heading", { level: 1 }).className).toBe("sr-only");
  });

  it("is headed once, and named by it", () => {
    renderHero();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
    expect(screen.getByRole("region", { name: "One a week. At dawn." })).toBeInTheDocument();
  });

  it("sends the punchline button to what's coming", () => {
    renderHero();
    expect(link("One devotional. Every Saturday at dawn.")).toHaveAttribute("href", "/#coming");
  });

  it("offers Start here", () => {
    renderHero();
    expect(link("New to faith? Start here")).toHaveAttribute("href", "/#start");
  });

  it("orders headline, verse with (ESV), buttons, then the lede, as on a phone", () => {
    const { container } = renderHero();
    expect(container.querySelector("blockquote")).toHaveTextContent(hero.verse.text);
    const parts = [
      screen.getByRole("heading", { level: 2 }),
      screen.getByText("Mark 4:41 (ESV)"),
      link("New to faith? Start here"),
      screen.getByText(hero.lede),
    ];
    for (const [i, part] of parts.slice(1).entries()) {
      expect(parts[i].compareDocumentPosition(part)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    }
  });

  it("describes the week's swell once for screen readers", () => {
    renderHero();
    expect(screen.getByRole("img", { name: /week.*saturday at dawn/i })).toBeInTheDocument();
  });

  it("paints the boards with the series art, as decoration", () => {
    const { container } = renderHero();
    const art = [...container.querySelectorAll("img")];
    expect(art.length).toBeGreaterThan(0);
    for (const image of art) {
      expect(image).toHaveAttribute("alt", "");
      expect(image).toHaveAttribute("loading", "lazy");
      expect(decodeURIComponent(image.getAttribute("src")!)).toContain("/series/wind-and-sea/");
    }
  });
});
