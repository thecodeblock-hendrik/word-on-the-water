import { note, PassageHeading } from "@/components/bible/reader";
import type { Book } from "@/lib/bible/books";
import type { VerseRange } from "@/lib/bible/range";
import { passageTitle } from "@/lib/bible/reference";
import type { BibleVersion } from "@/lib/bible/versions";
import { esvPassageUrl } from "@/lib/esv/link";

const MESSAGES = {
  unavailable: "The ESV text is not available right now.",
  restricted:
    "This chapter is more than half of its book, which is more than the ESV’s terms let us show.",
};

type Props = {
  reason: keyof typeof MESSAGES;
  version: BibleVersion;
  book: Book;
  chapter: number;
  /** The verses asked for, shown in the heading; the link opens the whole chapter. */
  range: VerseRange | null;
};

/** Shown in place of an ESV chapter: why, and where to read it. */
export function EsvFallback({ reason, version, book, chapter, range }: Props) {
  const title = passageTitle(book, chapter, null);
  return (
    <article
      aria-labelledby="passage-title"
      className="mx-auto grid max-w-[62ch] gap-6 pb-8 pt-8 lg:pt-0"
    >
      <PassageHeading version={version} title={passageTitle(book, chapter, range)} />
      <p role="note" className={note}>
        {MESSAGES[reason]}
      </p>
      <a
        href={esvPassageUrl(book, chapter)}
        className="inline-flex min-h-11 items-center justify-self-start font-ui font-semibold text-accent-ink underline"
      >
        Read {title} on esv.org
      </a>
    </article>
  );
}
