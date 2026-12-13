import { describe, expect, it } from "vitest";

import { CHECK_PASSAGES, runCheck } from "@/lib/esv/check";
import { passageRequest } from "@/lib/esv/request";

/** Invented text in the shape of the API's markup. Every word here must stay out of the report. */
const HTML = `
<h2 class="extra_text">Zebra <a href="http://audio.esv.org/walrus.mp3" title="Giraffe">Listen</a></h2>
<h3 id="p19023001_01-1">Pelican heading</h3>
<p class="block-indent" data-note="Ibis"><span class="line" id="p19023001_02-1"><b
 class="chapter-num" id="v19023001-1">23:1&nbsp;</b>Otter badger
 <span class="divine-name">ᴏʀᴅ</span> marmot.</span><br />
<span class="indent line"><b class="verse-num" id="v19023003-1">3&nbsp;</b>Lemur’s ferret.</span></p>
<!-- Puffin comment -->
`;

const WORDS = [
  "Zebra",
  "walrus",
  "Giraffe",
  "Listen",
  "Pelican",
  "heading",
  "Ibis",
  "Otter",
  "badger",
  "marmot",
  "Lemur",
  "ferret",
  "Puffin",
  "comment",
];

const ok = (body: unknown) => async () => new Response(JSON.stringify(body), { status: 200 });

async function report(fetcher: typeof fetch) {
  const lines: string[] = [];
  const pauses: number[] = [];
  await runCheck({
    apiKey: "secret-key",
    apiUrl: "http://stub.test/html/",
    fetch: fetcher,
    lastVerse: () => 6,
    // console.log prints every argument it gets, so keep them all.
    log: (...args: unknown[]) => void lines.push(args.join(" ")),
    pause: async (ms) => void pauses.push(ms),
  });
  return { text: lines.join("\n"), pauses };
}

describe("passageRequest", () => {
  const { url, headers } = passageRequest("http://stub.test/html/", "secret-key", {
    book: "john",
    chapter: 3,
    lastVerse: 36,
  });

  it("asks by verse ids, so a one-chapter book is never read as a verse number", () => {
    expect(url.searchParams.get("q")).toBe("43003001-43003036");
    expect(
      passageRequest("http://stub.test/", "k", {
        book: "jude",
        chapter: 1,
        lastVerse: 25,
      }).url.searchParams.get("q"),
    ).toBe("65001001-65001025");
  });

  it("sends the key in the header only, and turns off what we do not show", () => {
    expect(headers).toEqual({ Authorization: "Token secret-key" });
    expect(url.href).not.toContain("secret-key");
    for (const on of ["headings", "subheadings", "verse-numbers"]) {
      expect(url.searchParams.get(`include-${on}`), on).toBe("true");
    }
    for (const off of [
      "footnotes",
      "crossrefs",
      "passage-references",
      "audio-link",
      "short-copyright",
      "css-link",
    ]) {
      expect(url.searchParams.get(`include-${off}`), off).toBe("false");
    }
    expect(url.searchParams.get("inline-styles")).toBe("false");
  });
});

describe("runCheck", () => {
  it("reports tags, classes, id shapes and unusual characters", async () => {
    const { text } = await report(ok({ passages: [HTML] }));
    expect(text).toContain("p.block-indent > span.indent.line");
    expect(text).toContain("h2.extra_text > a");
    expect(text).toContain("b.verse-num");
    expect(text).toContain("p99999999_99-9");
    expect(text).toContain("U+2019");
    expect(text).toContain("U+1D0F");
    expect(text).toContain("verses 1 to 3, missing: 2");
  });

  it("prints each line by itself", async () => {
    const { text } = await report(ok({ passages: [HTML] }));
    expect(text.split("\n")).toContain("  verses 1 to 3, missing: 2");
  });

  it("reports what the parser made of a chapter, as numbers and markup names", async () => {
    const html = `<p><b class="verse-num" id="v01001001-1">1</b>The LORD and the <span class="rare">LORD</span></p>`;
    const { text } = await report(ok({ passages: [html] }));
    const genesis = text.split("psalms 3")[0];
    expect(genesis).toContain("parsed: 1 verses, LORD in capitals: 2, unknown markup: span.rare");
    expect(text.split("psalms 3")[1].split("psalms 23")[0]).toContain("parsed: failed");
  });

  it("never prints any of the text, attribute values or the key", async () => {
    const { text } = await report(ok({ passages: [HTML] }));
    for (const word of [...WORDS, "secret-key"]) {
      expect(text.toLowerCase(), word).not.toContain(word.toLowerCase());
    }
    expect(text).not.toContain("’");
  });

  it("asks for each chapter once, a second or more apart", async () => {
    const asked: string[] = [];
    const { pauses } = await report(async (input) => {
      asked.push(new URL(String(input)).searchParams.get("q")!);
      return new Response(JSON.stringify({ passages: [HTML] }));
    });
    expect(asked).toHaveLength(CHECK_PASSAGES.length);
    expect(new Set(asked).size).toBe(asked.length);
    expect(pauses).toHaveLength(CHECK_PASSAGES.length - 1);
    expect(Math.min(...pauses)).toBeGreaterThanOrEqual(1000);
  });

  it("reports a failed request by status, without the body", async () => {
    const { text } = await report(async () => new Response("Narwhal", { status: 401 }));
    expect(text).toContain("status 401");
    expect(text).not.toContain("Narwhal");
  });

  it("does not leak a body that is not JSON, or an empty answer", async () => {
    expect((await report(async () => new Response("Narwhal"))).text).not.toContain("Narwhal");
    expect((await report(ok({ passages: [] }))).text).toContain("no readable passage");
  });
});
