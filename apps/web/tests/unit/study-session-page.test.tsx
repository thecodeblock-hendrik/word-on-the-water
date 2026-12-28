// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SessionPage, { generateMetadata } from "@/app/studies/[slug]/[session]/page";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
}));

beforeEach(() => {
  vi.stubEnv("STUDIES_ENABLED", "1");
  vi.stubEnv("BIBLE_ENABLED", "1");
  vi.stubEnv("ESV_ENABLED", "0");
  vi.stubEnv("DEVOTIONAL_TODAY", "2026-12-05");
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

const params = (session: string, slug = "who-then-is-this") => ({
  params: Promise.resolve({ slug, session }),
});
const show = async (session: string) => render(await SessionPage(params(session)));
const readIt = () => screen.queryByRole("link", { name: /^Read Mark/ });

describe("a session page", () => {
  it("is not found with studies off, or for an unknown session or study", async () => {
    await expect(SessionPage(params("session-99"))).rejects.toThrow("not found");
    await expect(SessionPage(params("session-01", "nothing"))).rejects.toThrow("not found");
    vi.stubEnv("STUDIES_ENABLED", "0");
    await expect(SessionPage(params("session-01"))).rejects.toThrow("not found");
    await expect(generateMetadata(params("session-01"))).rejects.toThrow("not found");
  });

  it("shows every section in order, with a chip for each, and no group notes", async () => {
    await show("session-01");
    const names = [
      "The Lineup",
      "Read It",
      "Conditions",
      "Look Closer",
      "The Word",
      "Paddle Out",
      "Pray",
      "Go Deeper",
    ];
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Called from the Water's Edge",
    );
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(names);
    const chips = screen.getByRole("navigation", { name: "Sections" }).querySelectorAll("a");
    expect([...chips].map((a) => a.textContent)).toEqual(names);
    for (const chip of chips) {
      expect(document.querySelector(chip.getAttribute("href")!)).not.toBeNull();
    }
    expect(screen.queryByText(/Praying together/)).toBeNull();
  });

  it("opens the chapter in the BSB when the ESV is off, and says the quotes are ESV", async () => {
    await show("session-01");
    expect(readIt()).toHaveAttribute("href", "/bible/bsb/mark/1");
    expect(screen.getByText(/quotes in this study are from the ESV/)).toBeInTheDocument();
  });

  it("has a short Read It label for the last session", async () => {
    await show("session-16");
    expect(readIt()).toHaveTextContent(/^Read Mark 16$/);
    expect(readIt()).toHaveAttribute("href", "/bible/bsb/mark/16");
  });

  it.each([
    ["session-14a", "/bible/esv/mark/14?v=1-31"],
    ["session-14b", "/bible/esv/mark/14?v=32-72"],
  ])("opens the ESV at the right verses for %s", async (session, href) => {
    vi.stubEnv("ESV_ENABLED", "1");
    vi.stubEnv("ESV_API_KEY", "k");
    await show(session);
    expect(readIt()).toHaveAttribute("href", href);
    expect(screen.queryByText(/quotes in this study are from the ESV/)).toBeNull();
  });

  it("has no Read It link while the Bible reader is off", async () => {
    vi.stubEnv("BIBLE_ENABLED", "0");
    await show("session-01");
    expect(readIt()).toBeNull();
  });

  it("shows the Crossway notice and the esv.org link", async () => {
    await show("session-01");
    expect(screen.getByText(/Crossway/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "www.esv.org" })).toBeInTheDocument();
  });

  it("links a related devotional only once it is published", async () => {
    const related = () => screen.queryByRole("link", { name: /Related devotional/ });
    await show("session-04");
    expect(related()).toBeNull();
    cleanup();
    vi.stubEnv("DEVOTIONAL_TODAY", "2028-01-01");
    await show("session-04");
    expect(related()).toHaveAttribute("href", "/devotionals/wind-and-sea-01-who-then-is-this");
  });

  it("links the sessions on either side", async () => {
    await show("session-01");
    expect(screen.queryByRole("link", { name: /Previous session/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Next session/ })).toHaveAttribute(
      "href",
      "/studies/who-then-is-this/session-02",
    );
    cleanup();
    await show("session-16");
    expect(screen.queryByRole("link", { name: /Next session/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Previous session/ })).toHaveAttribute(
      "href",
      "/studies/who-then-is-this/session-15",
    );
  });
});
