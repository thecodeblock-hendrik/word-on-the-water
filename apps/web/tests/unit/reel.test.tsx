// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Reel } from "@/components/sections/reel";
import { loadContent } from "@/lib/devotionals/load";
import type { Devotional } from "@/lib/devotionals/parse";

afterEach(cleanup);

const { devotionals, series } = loadContent();
const devotional = devotionals.find((d) => d.slug === "wind-and-sea-01-who-then-is-this")!;
const windAndSea = series.find((s) => s.slug === "wind-and-sea")!;
const show = (d: Devotional) => render(<Reel devotional={d} series={windAndSea} />);
const watch = () => screen.getByRole("link", { name: "Watch on Instagram" });

const reel = "https://www.instagram.com/reel/abc123/";

describe("this week's reel", () => {
  it("is headed, and shows the devotional's title and pull quote", () => {
    show(devotional);
    const region = screen.getByRole("region", { name: "Watch this week's reel" });
    expect(region).toHaveTextContent("Who Then Is This?");
    expect(region).toHaveTextContent("The storm scared them. Jesus scared them more.");
  });

  it("uses the summary when the devotional has no pull quote", () => {
    const sections = [{ heading: "The Lineup", markdown: "Flat water." }];
    show({ ...devotional, sections });
    expect(screen.getByRole("region")).toHaveTextContent(devotional.meta.summary);
  });

  it("links to the devotional's reel, in a new tab", () => {
    show({ ...devotional, meta: { ...devotional.meta, reel } });
    expect(watch()).toHaveAttribute("href", reel);
    expect(watch()).toHaveAttribute("target", "_blank");
    expect(watch()).toHaveAttribute("rel", "noopener");
  });

  it("links to the profile until a reel is added", () => {
    show(devotional);
    expect(watch()).toHaveAttribute("href", "https://www.instagram.com/word.onthewater/");
  });

  it("has a tall cover that follows the same link without a second tab stop", () => {
    const { container } = show({ ...devotional, meta: { ...devotional.meta, reel } });
    const cover = container.querySelector("a[data-cover]")!;
    expect(cover).toHaveAttribute("href", reel);
    expect(cover).toHaveAttribute("tabindex", "-1");
    expect(cover).toHaveAttribute("aria-hidden", "true");
    expect(cover.querySelector("img")).toHaveAttribute("alt", "");
  });
});
