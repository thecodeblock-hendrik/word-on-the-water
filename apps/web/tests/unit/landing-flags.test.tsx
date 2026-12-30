// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Home from "@/app/page";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";

vi.mock("@/lib/actions/subscribe", () => ({ subscribe: vi.fn() }));
vi.mock("@/lib/actions/theme", () => ({ setTheme: vi.fn() }));
vi.mock("next/script", () => ({ default: () => null }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

beforeEach(() => {
  for (const flag of ["BIBLE_ENABLED", "VIDEOS_ENABLED", "CHAT_ENABLED", "STUDIES_ENABLED"])
    vi.stubEnv(flag, "0");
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
    expect(hrefs.filter((href) => /^\/(bible|videos|studies)/.test(href))).toEqual([]);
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

describe("the landing page with the study on", () => {
  beforeEach(() => vi.stubEnv("STUDIES_ENABLED", "1"));

  it("has a card that leads to the study, in place of the planned teaching series", () => {
    render(<Home />);
    expect(screen.getByRole("link", { name: "Start the study" })).toHaveAttribute(
      "href",
      "/studies",
    );
    expect(screen.queryByText("Bible teaching series")).toBeNull();
  });

  it("links the study in the header, which then shows its full row only from xl", () => {
    render(<Header />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: "Bible study" })).toHaveAttribute(
      "href",
      "/studies",
    );
    expect(nav.className).toMatch(/\bxl:@min-\[75rem\]:flex\b/);
    expect(nav.className).not.toMatch(/\blg:@min/);
    expect(screen.getByRole("button", { name: "Menu" }).className).toMatch(
      /\bxl:@min-\[75rem\]:hidden(\s|$)/,
    );
  });
});

describe("the header with the study off", () => {
  it("shows its full row from lg, as before", () => {
    render(<Header />);
    expect(screen.getByRole("navigation", { name: "Main" }).className).toMatch(
      /\blg:@min-\[60rem\]:flex\b/,
    );
    expect(screen.getByRole("button", { name: "Menu" }).className).toMatch(
      /\blg:@min-\[60rem\]:hidden(\s|$)/,
    );
  });
});
