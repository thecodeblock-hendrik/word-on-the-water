/** Crossway's free quoting limits for the ESV. */
const MAX_VERSES = 500;

export type QuoteCount = {
  verses: number;
  bookVerses: number;
  quotedWords: number;
  totalWords: number;
};

/** The verses of `book` quoted in `text`: references labelled ESV, and `ref:` fields. */
export function quotedRefs(book: string, text: string): Set<string> {
  const ref = `${book} (\\d+):(\\d+)(?:[–-](\\d+))?`;
  const quoted = new RegExp(`\\(${ref}, ESV\\)|ref: "${ref}"`, "g");
  const verses = new Set<string>();
  for (const m of text.matchAll(quoted)) {
    const [chapter, from, to = from] = m[1] ? m.slice(1, 4) : m.slice(4, 7);
    for (let v = Number(from); v <= Number(to); v++) verses.add(`${chapter}:${v}`);
  }
  return verses;
}

export function quoteProblems(count: QuoteCount): string[] {
  const problems: string[] = [];
  if (count.verses > MAX_VERSES) problems.push(`More than ${MAX_VERSES} verses are quoted.`);
  if (count.verses > count.bookVerses / 2) problems.push("More than half of the book is quoted.");
  if (count.quotedWords >= count.totalWords / 4) {
    problems.push("Quotations are 25% or more of the text.");
  }
  return problems;
}
