// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SessionGuidePage, { generateMetadata } from "@/app/studies/[slug]/[session]/guide/page";
import StudyGuidePage from "@/app/studies/[slug]/guide/page";
import { GuideLinks } from "@/components/study/guide-links";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
}));

beforeEach(() => vi.stubEnv("STUDIES_ENABLED", "1"));
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

const slug = "who-then-is-this";
const one = (session: string) => ({ params: Promise.resolve({ slug, session }) });
const all = () => ({ params: Promise.resolve({ slug }) });

describe("a session's group guide", () => {
  it("has the whole session, writing lines, the group box and the ESV notice", async () => {
    const { container } = render(await SessionGuidePage(one("session-01")));
    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([
      "1 · The Lineup",
      "2 · Read It",
      "3 · Conditions",
      "4 · Look Closer",
      "5 · The Word",
      "6 · Paddle Out",
      "7 · Pray",
      "Go Deeper",
      "For groups",
    ]);
    // Three "Think about it" questions and three Look Closer questions.
    expect(container.querySelectorAll("[data-lines]")).toHaveLength(6);
    expect(screen.getByText(/Who could you "paddle out with"/)).toBeInTheDocument();
    expect(screen.getByText(/For the leader/)).toBeInTheDocument();
    expect(screen.getByText(/Crossway/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "www.esv.org" })).toBeInTheDocument();
  });

  it("is kept out of search engines, and hidden with studies off", async () => {
    expect((await generateMetadata(one("session-01"))).robots).toEqual({ index: false });
    await expect(SessionGuidePage(one("session-99"))).rejects.toThrow("not found");
    vi.stubEnv("STUDIES_ENABLED", "0");
    await expect(SessionGuidePage(one("session-01"))).rejects.toThrow("not found");
    await expect(StudyGuidePage(all())).rejects.toThrow("not found");
  });
});

describe("the whole study's group guide", () => {
  it("starts with a cover and has all 17 sessions", async () => {
    const { container } = render(await StudyGuidePage(all()));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Group guide");
    expect(container.querySelectorAll("[data-guide-session]")).toHaveLength(17);
    expect(screen.getByText(/Crossway/)).toBeInTheDocument();
  });
});

it("offers both paper sizes as downloads", () => {
  render(<GuideLinks study={slug} name="session-01" />);
  expect(screen.getByRole("link", { name: "A4" })).toHaveAttribute(
    "href",
    `/studies/${slug}/downloads/${slug}-session-01-a4.pdf`,
  );
  const letter = screen.getByRole("link", { name: "US Letter" });
  expect(letter).toHaveAttribute("download");
});
