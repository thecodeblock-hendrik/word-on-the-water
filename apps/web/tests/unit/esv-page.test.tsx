// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import BibleChapterPage, { generateMetadata } from "@/app/bible/[version]/[book]/[chapter]/page";
import { Reader } from "@/components/bible/reader";
import { findBook } from "@/lib/bible/books";
import type { Passage } from "@/lib/bible/types";
import { versionList } from "@/lib/bible/versions";
import { esvPassageUrl } from "@/lib/esv/link";
import { ESV_LIMITS, ESV_NOTICE } from "@/lib/scripture";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/bible/esv/john/3",
  notFound: () => {
    throw new Error("not found");
  },
}));

const fetcher = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("BIBLE_ENABLED", "1");
  vi.stubEnv("CHAT_ENABLED", "");
  vi.stubEnv("ESV_ENABLED", "1");
  vi.stubEnv("ESV_API_KEY", "secret-key");
  vi.stubGlobal("fetch", fetcher.mockReset().mockResolvedValue(new Response("", { status: 429 })));
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const passage: Passage = {
  version: "esv",
  book: "john",
  chapter: 3,
  range: null,
  fallback: null,
  lastVerse: 1,
  blocks: [
    {
      kind: "paragraph",
      indent: 0,
      runs: [{ verse: 1, end: null, start: true, text: "Invented words." }],
    },
  ],
};
const version = (id: string) => versionList(true).find((v) => v.id === id)!;
const read = (id: string) =>
  render(<Reader passage={passage} version={version(id)} book={findBook("john")!} />);

describe("an ESV passage", () => {
  it("is labelled ESV and carries the notice, the limit and a 44px link to esv.org", () => {
    const { container } = read("esv");
    expect(screen.getByText("(ESV)")).toBeInTheDocument();
    expect(container).toHaveTextContent(ESV_NOTICE);
    expect(container).toHaveTextContent(ESV_LIMITS);
    const link = screen.getByRole("link", { name: "www.esv.org" });
    expect(link).toHaveAttribute("href", "https://www.esv.org");
    expect(link.className).toContain("min-h-11");
  });

  it("adds none of that to the other Bibles", () => {
    const { container } = read("bsb");
    expect(screen.queryByText("(ESV)")).not.toBeInTheDocument();
    expect(container).not.toHaveTextContent("Crossway");
    expect(screen.queryByRole("link", { name: "www.esv.org" })).not.toBeInTheDocument();
  });
});

describe("esvPassageUrl", () => {
  it.each([
    ["john", 3, "https://www.esv.org/John+3/"],
    ["song-of-solomon", 2, "https://www.esv.org/Song+of+Solomon+2/"],
    ["jude", 1, "https://www.esv.org/Jude/"],
  ])("links to %s %i", (book, chapter, url) => {
    expect(esvPassageUrl(findBook(book)!, chapter)).toBe(url);
  });
});

const props = (versionId: string, book: string, chapter: number, v?: string) => ({
  params: Promise.resolve({ version: versionId, book, chapter: String(chapter) }),
  searchParams: Promise.resolve({ v }),
});

describe("the ESV page", () => {
  it("is kept out of search engines, unlike the others", async () => {
    expect((await generateMetadata(props("esv", "john", 3))).robots).toEqual({ index: false });
    expect((await generateMetadata(props("bsb", "john", 3))).robots).toBeUndefined();
  });

  // Firefox fetches a rel="next" page by itself, which would cost a second request every view.
  it("names no next or previous page, unlike the others", async () => {
    expect((await generateMetadata(props("esv", "john", 3))).pagination).toBeUndefined();
    expect((await generateMetadata(props("bsb", "john", 3))).pagination).toEqual({
      previous: "/bible/bsb/john/2",
      next: "/bible/bsb/john/4",
    });
  });

  // Next asks for the metadata alone when it prefetches Previous and Next; that must cost nothing.
  it("builds its title from the reference, without asking Crossway", async () => {
    const title = async (v?: string) => (await generateMetadata(props("esv", "john", 3, v))).title;

    expect(await title()).toBe("John 3 (ESV)");
    expect(await title("16-18")).toBe("John 3:16–18 (ESV)");
    expect(await title("35-99")).toBe("John 3:35–36 (ESV)");
    expect(await title("99")).toBe("John 3 (ESV)");
    expect(await title("zz")).toBe("John 3 (ESV)");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("is not found for a chapter that does not exist", async () => {
    await expect(generateMetadata(props("esv", "john", 99))).rejects.toThrow("not found");
  });

  it("links to esv.org when the text cannot be fetched, with the reader's controls", async () => {
    render(await BibleChapterPage(props("esv", "john", 3, "16")));

    expect(screen.getByRole("heading", { level: 1, name: "John 3:16" })).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent("not available right now");
    expect(screen.getByRole("link", { name: "Read John 3 on esv.org" })).toHaveAttribute(
      "href",
      "https://www.esv.org/John+3/",
    );
    expect(screen.getAllByRole("button", { name: "Bible version: ESV. Change" })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: /John 4/ }).length).toBeGreaterThan(0);
  });

  it("does not keep verses past the end of the chapter when the text cannot be fetched", async () => {
    render(await BibleChapterPage(props("esv", "john", 3, "99")));

    expect(screen.getByRole("heading", { level: 1, name: "John 3" })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("3:99");
  });

  it("links to esv.org for a chapter the terms do not let us show", async () => {
    render(await BibleChapterPage(props("esv", "jude", 1)));

    expect(screen.getByRole("note")).toHaveTextContent("more than half");
    expect(screen.getByRole("link", { name: "Read Jude 1 on esv.org" })).toHaveAttribute(
      "href",
      "https://www.esv.org/Jude/",
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
});
