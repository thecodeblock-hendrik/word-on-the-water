import type { Devotional } from "./parse.ts";

/** The devotional's first pull quote (a line starting "> "), or its summary. */
export function pullQuote({ meta, sections }: Devotional): string {
  for (const { markdown } of sections) {
    const quote = markdown.match(/^> (.+)$/m);
    if (quote) return quote[1];
  }
  return meta.summary;
}
