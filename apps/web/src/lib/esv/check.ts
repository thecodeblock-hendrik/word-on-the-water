import { parseEsv } from "./parse.ts";
import { passageRequest } from "./request.ts";
import { describeMarkup } from "./structure.ts";

/** Chapters that between them use the markup we expect: prose, poetry, headings and odd numbering. */
export const CHECK_PASSAGES: ReadonlyArray<readonly [book: string, chapter: number]> = [
  ["genesis", 1],
  ["psalms", 3],
  ["psalms", 23],
  ["psalms", 119],
  ["song-of-solomon", 2],
  ["matthew", 17],
  ["john", 3],
  ["romans", 16],
];

// Far below Crossway's 60 requests a minute.
const PAUSE_MS = 2000;

type Check = {
  apiKey: string;
  apiUrl: string;
  fetch: typeof fetch;
  lastVerse: (book: string, chapter: number) => number;
  log: (line: string) => void;
  pause?: (ms: number) => Promise<void>;
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** What the parser made of a chapter, as numbers and markup names only. */
function summary(html: string, book: string, chapter: number): string {
  try {
    const { data, unknown } = parseEsv(html, { book, chapter });
    const runs = data.blocks.flatMap((block) => ("runs" in block ? block.runs : []));
    const verses = new Set(runs.map((run) => run.verse)).size;
    const capitals = runs.reduce((sum, run) => sum + (run.text.match(/\bLORD\b/g)?.length ?? 0), 0);
    return `parsed: ${verses} verses, LORD in capitals: ${capitals}, unknown markup: ${unknown.join(", ") || "none"}`;
  } catch {
    return "parsed: failed";
  }
}

/**
 * Prints the structure of the API's markup for each passage, never its text (Crossway does not
 * allow AI systems to read the text, and this output is shared with one).
 */
export async function runCheck({ apiKey, apiUrl, fetch, lastVerse, log, pause = wait }: Check) {
  for (const [index, [book, chapter]] of CHECK_PASSAGES.entries()) {
    if (index > 0) await pause(PAUSE_MS);
    log(`${book} ${chapter}`);
    const { url, headers } = passageRequest(apiUrl, apiKey, {
      book,
      chapter,
      lastVerse: lastVerse(book, chapter),
    });
    // Error messages are not printed: a JSON error quotes the body it could not read.
    try {
      const response = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
      if (!response.ok) {
        log(`  failed with status ${response.status}`);
        continue;
      }
      const html: unknown = (await response.json()).passages?.[0];
      if (typeof html !== "string" || !html) throw new Error("empty");
      for (const line of describeMarkup(html)) log(line);
      log(`  ${summary(html, book, chapter)}`);
    } catch {
      log("  failed: no readable passage");
    }
  }
}
