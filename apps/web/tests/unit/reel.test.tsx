// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Reel } from "@/components/sections/reel";
import { loadContent } from "@/lib/devotionals/load";
import type { Devotional } from "@/lib/devotionals/parse";

afterEach(cleanup);

const { devotionals, series } = loadContent();
const published = devotionals.find((d) => d.slug === "wind-and-sea-01-who-then-is-this")!;
// Each case adds the reel it needs, so the week's own one is left out.
const devotional = {
  ...published,
  meta: { ...published.meta, reelVideo: undefined, reelPoster: undefined, reelWords: undefined },
};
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

  const reelVideo = "https://abc123.public.blob.vercel-storage.com/reels/word-became-flesh.mp4";
  const reelWords = "He didn't shout from the shore. He got in the water.";
  const withVideo = (extra = {}) =>
    show({ ...devotional, meta: { ...devotional.meta, reelVideo, ...extra } });

  it("plays the devotional's video here, only when asked", () => {
    const { container } = withVideo();
    const video = container.querySelector("video")!;
    expect(video).toHaveAttribute("src", reelVideo);
    expect(video).toHaveAttribute("controls");
    expect(video).toHaveAttribute("preload", "none");
    expect(video).toHaveAttribute("playsinline");
    expect(video).not.toHaveAttribute("autoplay");
    expect(video).toHaveAttribute("aria-label", "Reel: Who Then Is This?");
    expect(container.querySelector("a[data-cover]")).toBeNull();
    // The series art shows until it plays.
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
  });

  it("shows the devotional's chosen picture before the video plays", () => {
    const slug = "advent-05-the-word-became-flesh";
    const { container } = show({
      ...devotional,
      slug,
      meta: { ...devotional.meta, reelVideo, reelPoster: "reel-poster.jpg" },
    });
    expect(container.querySelector("video")!.getAttribute("poster")).toMatch(
      new RegExp(`^/content/devotionals/${slug}/[0-9a-f]{8}/reel-poster\\.jpg$`),
    );
  });

  // Safari drops the poster on Play before the first frame arrives, so whatever is behind shows.
  it("keeps the chosen picture behind the player, not the series art", () => {
    const { container } = show({
      ...devotional,
      slug: "advent-05-the-word-became-flesh",
      meta: { ...devotional.meta, reelVideo, reelPoster: "reel-poster.jpg" },
    });
    const poster = container.querySelector("video")!.getAttribute("poster");
    const images = container.querySelectorAll("img");
    expect(images).toHaveLength(1);
    expect(images[0]).toHaveAttribute("src", poster);
    expect(images[0]).toHaveAttribute("alt", "");
  });

  it("has no picture of its own until one is chosen", () => {
    const { container } = withVideo();
    expect(container.querySelector("video")).not.toHaveAttribute("poster");
  });

  it("gives the words on the video to screen readers", () => {
    const { container } = withVideo({ reelWords });
    const words = container.querySelector("#reel-words")!;
    expect(words).toHaveTextContent(reelWords);
    expect(words).toHaveClass("sr-only");
    expect(container.querySelector("video")).toHaveAttribute("aria-describedby", "reel-words");
  });

  it("offers no Instagram button for a video until it is posted there", () => {
    withVideo();
    expect(screen.queryByRole("link", { name: "Watch on Instagram" })).toBeNull();
    expect(screen.getByRole("region")).not.toHaveTextContent("@word.onthewater");
    cleanup();
    withVideo({ reel });
    expect(watch()).toHaveAttribute("href", reel);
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
