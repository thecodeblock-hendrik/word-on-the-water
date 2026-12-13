import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BOOKS } from "@/lib/bible/books";
import { getPassage } from "@/lib/bible/get-passage";
import { isRestricted } from "@/lib/esv/restricted";
import counts from "../../content/bibles/bsb/counts.json";

/** An invented chapter in the API's markup. */
const HTML = `<p class="starts-chapter"><b class="chapter-num" id="v43003001-1">3:1</b>Narwhal. <b class="verse-num" id="v43003002-1">2</b>Walrus.</p>`;
const answer = (body: unknown = { passages: [HTML] }, status = 200) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), { status });

const fetcher = vi.fn<typeof fetch>();
const logged: string[] = [];
const john = { version: "esv", book: "john", chapter: 3 };

beforeEach(() => {
  vi.stubEnv("ESV_ENABLED", "1");
  vi.stubEnv("ESV_API_KEY", "secret-key");
  vi.stubEnv("ESV_API_URL", "");
  vi.stubGlobal("fetch", fetcher.mockReset().mockResolvedValue(answer()));
  logged.length = 0;
  for (const level of ["log", "warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation((...args) => void logged.push(args.join(" ")));
  }
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("getPassage: the ESV", () => {
  it("asks Crossway for the chapter, uncached, with the key in the header and a time limit", async () => {
    const result = await getPassage(john);

    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0];
    expect(String(url)).toContain("https://api.esv.org/v3/passage/html/?q=43003001-43003036&");
    expect(init?.headers).toEqual({ Authorization: "Token secret-key" });
    expect(init?.cache).toBe("no-store");
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(result).toMatchObject({
      status: "ok",
      passage: { version: "esv", book: "john", chapter: 3, lastVerse: 2 },
    });
  });

  it("picks the verses asked for", async () => {
    expect(await getPassage({ ...john, verses: "2" })).toMatchObject({
      passage: { range: { from: 2, to: 2 } },
    });
  });

  it.each([
    ["a bad key", () => Promise.resolve(answer("Narwhal", 401)), "status 401"],
    ["too many requests", () => Promise.resolve(answer("Narwhal", 429)), "status 429"],
    ["a server error", () => Promise.resolve(answer("Narwhal", 500)), "status 500"],
    [
      "a timeout",
      () => Promise.reject(new DOMException("Narwhal", "TimeoutError")),
      "TimeoutError",
    ],
    ["a body that is not JSON", () => Promise.resolve(answer("Narwhal")), "SyntaxError"],
    ["no passage", () => Promise.resolve(answer({ passages: [] })), "no passage"],
    [
      "a passage it cannot read",
      () => Promise.resolve(answer({ passages: ["<p>Narwhal</p>"] })),
      "parse failed",
    ],
  ])("is unavailable after %s, and logs only why", async (_name, respond, reason) => {
    fetcher.mockImplementation(respond);

    expect(await getPassage(john)).toEqual({ status: "unavailable" });

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(logged).toEqual([`ESV unavailable: john 3 (${reason})`]);
  });

  it("is not found, with no request, while the ESV is off", async () => {
    vi.stubEnv("ESV_ENABLED", "");
    expect(await getPassage(john)).toEqual({ status: "not-found" });
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe("chapters that are more than half their book", () => {
  it("are restricted, with no request", async () => {
    for (const [book, chapter] of [
      ["obadiah", 1],
      ["philemon", 1],
      ["2-john", 1],
      ["3-john", 1],
      ["jude", 1],
      ["haggai", 2],
    ] as const) {
      expect(await getPassage({ version: "esv", book, chapter }), book).toEqual({
        status: "restricted",
      });
    }
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("are exactly the ones our verse counts show", () => {
    BOOKS.forEach((book, i) => {
      const total = counts[i].reduce((sum, verses) => sum + verses, 0);
      counts[i].forEach((verses, c) => {
        expect(isRestricted(book.slug, c + 1), `${book.slug} ${c + 1}`).toBe(verses > total / 2);
      });
    });
  });

  it("stay readable in the other Bibles", async () => {
    expect((await getPassage({ version: "bsb", book: "jude", chapter: 1 })).status).toBe("ok");
  });
});
