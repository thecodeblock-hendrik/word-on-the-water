import Link from "next/link";
import type { ReactNode } from "react";

import { PassageText } from "@/components/bible/passage-text";
import type { Book } from "@/lib/bible/books";
import { passageTitle, verseLabel } from "@/lib/bible/reference";
import type { Passage } from "@/lib/bible/types";
import type { BibleVersion } from "@/lib/bible/versions";
import { ESV_LIMITS, ESV_URL } from "@/lib/scripture";

type Props = {
  passage: Passage;
  version: BibleVersion;
  book: Book;
  /** True when the verses in the address could not be read and the whole chapter is shown. */
  invalidVerses?: boolean;
};

export const note =
  "max-w-[62ch] rounded-md border border-line bg-surface px-4 py-3 font-ui text-[.95rem]";

/** What Crossway asks for with the text. The reader has no footer, so it all goes here. */
function EsvCredit({ credit }: { credit: string }) {
  return (
    <div className="grid gap-2 font-ui text-xs leading-relaxed text-muted">
      <p className="text-sm font-semibold">(ESV)</p>
      <p>
        {credit} {ESV_LIMITS}
      </p>
      <a href={ESV_URL} className="inline-flex min-h-11 items-center justify-self-start underline">
        www.esv.org
      </a>
    </div>
  );
}

/** The Bible's name and the passage as the page title. */
export function PassageHeading({
  version,
  title,
  children,
}: {
  version: BibleVersion;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="grid gap-3">
      <p className="font-display text-[.88rem] font-semibold uppercase tracking-[.18em] text-accent-ink">
        {version.name}
      </p>
      <h1
        id="passage-title"
        className="font-display text-[clamp(2.2rem,7vw,3.4rem)] font-semibold uppercase leading-[1.05] tracking-[.03em] text-balance"
      >
        {title}
      </h1>
      {children}
    </header>
  );
}

/** One chapter or a few verses, with the version, a note when verses are missing, and the credit. */
export function Reader({ passage, version, book, invalidVerses = false }: Props) {
  const { range, fallback } = passage;
  const chapterHref = `/bible/${version.id}/${book.slug}/${passage.chapter}`;

  return (
    <article
      aria-labelledby="passage-title"
      className="mx-auto grid max-w-[62ch] gap-6 pb-8 pt-8 lg:pt-0"
    >
      <PassageHeading version={version} title={passageTitle(book, passage.chapter, range)}>
        {range && (
          <p className="flex flex-wrap items-center gap-x-4 font-ui text-[.95rem] text-muted">
            <span>
              {range.from === range.to ? "Verse" : "Verses"}{" "}
              {range.from === range.to ? range.from : `${range.from} to ${range.to}`}
            </span>
            <Link
              href={chapterHref}
              className="inline-flex min-h-11 items-center text-accent-ink underline"
            >
              Show full chapter
            </Link>
          </p>
        )}
      </PassageHeading>

      {fallback && (
        <p role="note" className={note}>
          {fallback.from === fallback.to ? "Verse" : "Verses"} {verseLabel(fallback)}{" "}
          {fallback.from === fallback.to ? "is" : "are"} not in the {version.name}, so the whole
          chapter is shown.
        </p>
      )}
      {invalidVerses && (
        <p role="note" className={note}>
          That verse range was not understood, so the whole chapter is shown.
        </p>
      )}

      <div lang="en" className="font-serif text-[1.19rem] leading-[1.8]">
        <PassageText blocks={passage.blocks} smallCapsName={version.id === "esv"} />
      </div>

      {version.id === "esv" ? (
        <EsvCredit credit={version.credit} />
      ) : (
        <p className="font-ui text-xs leading-relaxed text-muted">{version.credit}</p>
      )}
    </article>
  );
}
