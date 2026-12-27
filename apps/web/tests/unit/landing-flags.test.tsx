// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Home from "@/app/page";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";

vi.mock("@/lib/actions/subscribe", () => ({ subscribe: vi.fn() }));
vi.mock("@/lib/actions/theme", () => ({ setTheme: vi.fn() }));
vi.mock("next/script", () => ({ default: () => null }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

beforeEach(() => {
  for (const flag of ["BIBLE_ENABLED", "VIDEOS_ENABLED", "CHAT_ENABLED"]) vi.stubEnv(flag, "0");
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

const page = (
  <>
    <Header />
    <Home />
    <Footer year={2026} />
  </>
);

describe("the landing page with Bible, videos and chat off", () => {
  it("links nowhere that is switched off", () => {
    const { container } = render(page);
    const hrefs = [...container.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")!);
    expect(hrefs.filter((href) => /^\/(bible|videos)/.test(href))).toEqual([]);
    expect(screen.queryByRole("link", { name: "Ask the Word" })).toBeNull();
  });

  it("has a target for every link into the page", () => {
    const { container } = render(page);
    for (const link of container.querySelectorAll('a[href^="#"], a[href^="/#"]')) {
      const id = link.getAttribute("href")!.split("#")[1];
      expect(container.querySelector(`#${id}`), id).not.toBeNull();
    }
  });
});
