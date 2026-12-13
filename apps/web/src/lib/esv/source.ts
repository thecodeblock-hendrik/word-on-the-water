import "server-only";

import { cache } from "react";

import { findBook } from "../bible/books.ts";
import { lastVerseOf } from "../bible/counts.ts";
import type { BibleSource } from "../bible/types.ts";
import { esvConfig } from "./config.ts";
import { parseEsv } from "./parse.ts";
import { passageRequest } from "./request.ts";

const TIMEOUT_MS = 5000;

/** The ESV could not be read from Crossway just now. */
export class EsvUnavailable extends Error {}

/**
 * Fetches one chapter. Nothing is stored (Crossway limits that), and React's cache only makes one
 * page view ask once. Only the reason for a failure is logged: errors can quote the body or text.
 */
const fetchChapter = cache(async (book: string, chapter: number) => {
  let reason = "off";
  try {
    const config = esvConfig();
    if (config) {
      const lastVerse = lastVerseOf("esv", findBook(book)!, chapter);
      const { url, headers } = passageRequest(config.apiUrl, config.apiKey, {
        book,
        chapter,
        lastVerse,
      });
      const response = await fetch(url, {
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      reason = `status ${response.status}`;
      if (response.ok) {
        const html: unknown = (await response.json()).passages?.[0];
        reason = "no passage";
        if (typeof html === "string" && html) {
          // A change in Crossway's markup must be told apart from other faults in the log.
          reason = "parse failed";
          return parseEsv(html, { book, chapter }).data;
        }
      }
    }
  } catch (error) {
    if (reason !== "parse failed") reason = (error as Error).name;
  }
  console.warn(`ESV unavailable: ${book} ${chapter} (${reason})`);
  throw new EsvUnavailable();
});

/** The ESV from Crossway's API, in the same chapter shape as our files. */
export const esvSource: BibleSource = {
  getChapter: (_version, book, chapter) => fetchChapter(book, chapter),
};
