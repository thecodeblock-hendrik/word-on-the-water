export type StudyBlock =
  { kind: "paragraph" | "quote"; text: string } | { kind: "bullets" | "numbers"; items: string[] };

const LISTS = [
  { kind: "bullets", mark: /^- / },
  { kind: "numbers", mark: /^\d+\. / },
] as const;

/** Split a session section into paragraphs, quotes and lists, which is all the files use. */
export function studyBlocks(markdown: string): StudyBlock[] {
  return (
    markdown
      // A list may start straight under a line of text, with no blank line between.
      .replace(/^(?!- |\d+\. )(.+)\n(?=- |\d+\. )/gm, "$1\n\n")
      .split(/\n\s*\n/)
      .map((chunk) => chunk.trim())
      .filter(Boolean)
      .map((chunk) => {
        const lines = chunk.split("\n");
        const list = LISTS.find(({ mark }) => mark.test(chunk));
        if (list)
          return { kind: list.kind, items: lines.map((line) => line.replace(list.mark, "")) };
        const text = lines.map((line) => line.replace(/^> ?/, "").trim()).join(" ");
        return { kind: chunk.startsWith(">") ? "quote" : "paragraph", text };
      })
  );
}
