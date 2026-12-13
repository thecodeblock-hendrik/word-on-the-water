import "server-only";

import { bibleVersions } from "../esv/config.ts";
import { isRestricted } from "../esv/restricted.ts";
import { esvSource, EsvUnavailable } from "../esv/source.ts";
import { findBook, hasChapter } from "./books.ts";
import { localSource } from "./local-source.ts";
import { selectVerses } from "./passage.ts";
import type { BibleSource, Passage } from "./types.ts";
import { type BibleVersion, findVersion } from "./versions.ts";

export type PassageRequest = {
  version: string;
  book: string;
  chapter: number;
  /** For example "16" or "16-18"; leave out for the whole chapter. */
  verses?: string;
};

export type PassageResult =
  | { status: "ok"; passage: Passage }
  | { status: "not-found" }
  | { status: "invalid-range" }
  /** The ESV could not be read from Crossway just now. */
  | { status: "unavailable" }
  /** A chapter the ESV terms do not let us show. */
  | { status: "restricted" };

const SOURCES: Record<BibleVersion["source"], BibleSource> = {
  files: localSource(),
  "esv-api": esvSource,
};

/** The one entry point for the reader. Version, book and chapter are checked against our own lists first. */
export async function getPassage(request: PassageRequest): Promise<PassageResult> {
  const version = findVersion(request.version, bibleVersions());
  const book = findBook(request.book);
  if (!version?.enabled || !book || !hasChapter(book, request.chapter)) {
    return { status: "not-found" };
  }
  if (version.source === "esv-api" && isRestricted(book.slug, request.chapter)) {
    return { status: "restricted" };
  }

  let data;
  try {
    data = await SOURCES[version.source].getChapter(version.id, book.slug, request.chapter);
  } catch (error) {
    if (error instanceof EsvUnavailable) return { status: "unavailable" };
    throw error;
  }
  const passage = selectVerses(data, request.verses);
  return passage === "invalid-range" ? { status: "invalid-range" } : { status: "ok", passage };
}
