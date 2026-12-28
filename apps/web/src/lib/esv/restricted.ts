// Chapters that are more than half their book. Crossway's page limit is half a book, so the reader
// links to esv.org for these instead of showing them (docs/archive/esv_build.md).
const RESTRICTED = new Set([
  "obadiah.1",
  "philemon.1",
  "2-john.1",
  "3-john.1",
  "jude.1",
  "haggai.2",
]);

export const isRestricted = (book: string, chapter: number) => RESTRICTED.has(`${book}.${chapter}`);
