// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Footer } from "@/components/layout/footer";
import { footer, hero } from "@/content/landing";
import { ESV_LIMITS, ESV_NOTICE } from "@/lib/scripture";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("Footer", () => {
  it("is the contentinfo landmark with the ESV notice, word for word", () => {
    render(<Footer year={2026} />);
    const info = screen.getByRole("contentinfo");
    expect(info).toHaveTextContent(ESV_NOTICE);
  });

  it("carries the ESV usage limit, links to esv.org and labels the footer verse ESV", () => {
    render(<Footer year={2026} />);
    const info = screen.getByRole("contentinfo");
    expect(info).toHaveTextContent(ESV_LIMITS);
    expect(within(info).getByRole("link", { name: "www.esv.org" })).toHaveAttribute(
      "href",
      "https://www.esv.org",
    );
    expect(info).toHaveTextContent(
      `${hero.verse.reference.book} ${hero.verse.reference.chapter}:41 (ESV)`,
    );
  });

  it("carries the brand and the anchor verse with its reference", () => {
    render(<Footer year={2026} />);
    const info = screen.getByRole("contentinfo");
    expect(within(info).getByRole("link", { name: "Word on the Water" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(info).toHaveTextContent(hero.verse.text);
    expect(info).toHaveTextContent("Mark 4:41");
  });

  it("has Read, About and Follow link groups", () => {
    render(<Footer year={2026} />);
    for (const title of ["Read", "About", "Follow"]) {
      expect(screen.getByRole("navigation", { name: title })).toBeInTheDocument();
    }
    const read = within(screen.getByRole("navigation", { name: "Read" }));
    expect(read.getByRole("link", { name: "Devotionals" })).toHaveAttribute("href", "/#coming");
    expect(read.getByRole("link", { name: "Start here" })).toHaveAttribute("href", "/#start");
    const about = within(screen.getByRole("navigation", { name: "About" }));
    expect(about.getByRole("link", { name: "Statement of faith" })).toHaveAttribute(
      "href",
      "/#believe",
    );
    expect(screen.queryByRole("link", { name: "Prayer" })).toBeNull();
  });

  it("has a Study group after Read, with the Bible study, while the study is on", () => {
    vi.stubEnv("STUDIES_ENABLED", "1");
    render(<Footer year={2026} />);
    const titles = screen
      .getAllByRole("navigation")
      .map((nav) => nav.querySelector("h3")!.textContent);
    expect(titles).toEqual(["Read", "Study", "About", "Follow"]);
    const study = within(screen.getByRole("navigation", { name: "Study" }));
    expect(study.getByRole("link", { name: "Bible study" })).toHaveAttribute("href", "/studies");
  });

  it("keeps any group added later, ahead of Follow", () => {
    footer.groups.push({ title: "Listen", links: [{ label: "Audio", href: "/audio" }] });
    try {
      render(<Footer year={2026} />);
      const titles = screen
        .getAllByRole("navigation")
        .map((nav) => nav.querySelector("h3")!.textContent);
      expect(titles.slice(-3)).toEqual(["About", "Listen", "Follow"]);
    } finally {
      footer.groups.pop();
    }
  });

  it("has no Study group while the study is off", () => {
    vi.stubEnv("STUDIES_ENABLED", "0");
    render(<Footer year={2026} />);
    expect(screen.queryByRole("navigation", { name: "Study" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Bible study" })).toBeNull();
  });

  it("links Instagram, the only social account, and always offers email", () => {
    render(<Footer year={2026} />);
    const follow = within(screen.getByRole("navigation", { name: "Follow" }));
    expect(follow.getAllByRole("link").map((l) => l.textContent)).toEqual(["Instagram", "Email"]);
    expect(follow.getByRole("link", { name: "Instagram" })).toHaveAttribute(
      "href",
      "https://www.instagram.com/word.onthewater/",
    );
    expect(follow.getByRole("link", { name: "Email" })).toHaveAttribute("href", "/#subscribe");
    expect(screen.getByRole("contentinfo")).not.toHaveTextContent("[@");
  });

  it("every link has a real destination", () => {
    render(<Footer year={2026} />);
    for (const link of within(screen.getByRole("contentinfo")).getAllByRole("link")) {
      expect(link.getAttribute("href")).toBeTruthy();
      expect(link.getAttribute("href")).not.toBe("#");
    }
  });

  it("shows the copyright year it is given", () => {
    render(<Footer year={2026} />);
    expect(screen.getByRole("contentinfo")).toHaveTextContent("© 2026 Word on the Water");
  });

  it("links the privacy policy on every page, in a target at least 44px high", () => {
    render(<Footer year={2026} />);
    const link = within(screen.getByRole("contentinfo")).getByRole("link", {
      name: "Privacy policy",
    });
    expect(link).toHaveAttribute("href", "/privacy");
    expect(link.className).toContain("min-h-11");
  });

  it("can point the privacy link somewhere else", () => {
    render(<Footer year={2026} privacyHref="/elsewhere" />);
    expect(screen.getByRole("link", { name: "Privacy policy" })).toHaveAttribute(
      "href",
      "/elsewhere",
    );
  });

  it("no longer holds the theme toggle, which moved to the header", () => {
    render(<Footer year={2026} />);
    expect(
      screen.queryByRole("button", { name: /switch between light and dark/i }),
    ).not.toBeInTheDocument();
  });
});

describe("footer content", () => {
  it("has no social handle placeholder: an account is added only once it exists", () => {
    expect(footer.social.filter((s) => s.handle.startsWith("["))).toEqual([]);
  });
});
