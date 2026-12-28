import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { ArrowKeys } from "@/components/bible/arrow-keys";
import { ShoreButton } from "@/components/bible/shore-button";
import { ChatReturn } from "@/components/chat/chat-return";
import { ChapterNav } from "@/components/bible/chapter-nav";
import { EsvFallback } from "@/components/bible/esv-fallback";
import { PassagePopover } from "@/components/bible/passage-popover";
import { PassageSheet } from "@/components/bible/passage-sheet";
import { Reader } from "@/components/bible/reader";
import { RememberPassage } from "@/components/bible/remember-passage";
import { RememberVersion } from "@/components/bible/remember-version";
import { StudyReturn } from "@/components/study/study-return";
import { VersionSwitcher } from "@/components/bible/version-switcher";
import { VersionsProvider } from "@/components/bible/versions-context";
import { type Book, type ChapterRef, findBook, hasChapter, neighbours } from "@/lib/bible/books";
import { lastVerseOf } from "@/lib/bible/counts";
import { isBibleEnabled } from "@/lib/bible/flag";
import { isChatEnabled } from "@/lib/chat/flag";
import { getPassage } from "@/lib/bible/get-passage";
import { parseChapter, versesParam } from "@/lib/bible/params";
import { parseVerseRange } from "@/lib/bible/range";
import { chapterPath, passageTitle } from "@/lib/bible/reference";
import { findVersion } from "@/lib/bible/versions";
import { bibleVersions } from "@/lib/esv/config";

type Props = {
  params: Promise<{ version: string; book: string; chapter: string }>;
  searchParams: Promise<{ v?: string | string[] }>;
};

const gutters =
  "pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]";

/** Reads the passage once per request, for both the metadata and the page. Verses that cannot be read show the whole chapter. */
const load = cache(
  async (versionId: string, bookSlug: string, chapterParam: string, verses: string | undefined) => {
    const chapter = parseChapter(chapterParam);
    const version = findVersion(versionId, bibleVersions());
    const book = findBook(bookSlug);
    if (!isBibleEnabled() || chapter === null || !version || !book) notFound();

    let result = await getPassage({ version: versionId, book: bookSlug, chapter, verses });
    const invalidVerses = result.status === "invalid-range";
    if (invalidVerses) result = await getPassage({ version: versionId, book: bookSlug, chapter });
    if (result.status === "not-found" || result.status === "invalid-range") notFound();

    // Without the text, keep the verses asked for, so switching Bibles does not lose them.
    const passage = result.status === "ok" ? result.passage : null;
    const problem = result.status === "ok" ? null : result.status;
    const range = passage ? passage.range : askedRange(versionId, book, chapter, verses);

    return { passage, problem, chapter, range, version, book, invalidVerses };
  },
);

/** The verses asked for, kept inside the chapter, for when there is no text to take them from. */
function askedRange(versionId: string, book: Book, chapter: number, verses: string | undefined) {
  const asked = verses ? parseVerseRange(verses, 999) : null;
  const last = lastVerseOf(versionId, book, chapter);
  return asked && asked.from <= last ? { from: asked.from, to: Math.min(asked.to, last) } : null;
}

/** The addresses of the chapters before and after, or null at either end of the Bible. */
function chapterLinks(versionId: string, book: Book, chapter: number) {
  const { previous, next } = neighbours(book, chapter);
  const path = (ref: ChapterRef | null) =>
    ref ? chapterPath(versionId, ref.book, ref.chapter) : null;
  return { previous: path(previous), next: path(next) };
}

async function fromProps({ params, searchParams }: Props) {
  const { version, book, chapter } = await params;
  return load(version, book, chapter, versesParam((await searchParams).v));
}

/**
 * What the title and addresses need. The ESV's come from the reference alone: Next asks for only
 * the metadata when it prefetches a link, and every fetch counts against Crossway's limits.
 */
async function reference(props: Props) {
  const params = await props.params;
  const version = findVersion(params.version, bibleVersions());
  if (version?.source !== "esv-api") return fromProps(props);

  const book = findBook(params.book);
  const chapter = parseChapter(params.chapter);
  if (!isBibleEnabled() || !version.enabled || !book || chapter === null) notFound();
  if (!hasChapter(book, chapter)) notFound();

  const verses = versesParam((await props.searchParams).v);
  return { chapter, range: askedRange(version.id, book, chapter, verses), version, book };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { chapter, range, version, book } = await reference(props);
  const title = passageTitle(book, chapter, range);
  const esv = version.source === "esv-api";
  const links = chapterLinks(version.id, book, chapter);
  return {
    title: `${title} (${version.short})`,
    description: `Read ${title} in the ${version.name}.`,
    // A verse range points at its chapter, so the chapter is the one page search engines keep.
    alternates: { canonical: chapterPath(version.id, book.slug, chapter) },
    // Crawlers must not collect the ESV (request limits, and no AI processing of the text).
    robots: esv ? { index: false } : undefined,
    // rel="prev" and rel="next", so search engines and readers' tools can follow the chapters.
    // Not for the ESV: Firefox fetches a rel="next" page by itself, a second request to Crossway.
    pagination: esv ? undefined : { previous: links.previous, next: links.next },
  };
}

export default async function BibleChapterPage(props: Props) {
  const { passage, problem, chapter, range, version, book, invalidVerses } = await fromProps(props);
  const links = chapterLinks(version.id, book, chapter);
  const state = {
    version: version.id,
    book: book.slug,
    chapter,
    from: range?.from ?? null,
    to: range?.to ?? null,
  };
  return (
    <VersionsProvider versions={bibleVersions()}>
      <div className={`mx-auto max-w-[1080px] ${gutters}`}>
        <RememberVersion id={version.id} />
        <RememberPassage
          book={state.book}
          chapter={state.chapter}
          from={state.from}
          to={state.to}
        />
        <ArrowKeys previous={links.previous} next={links.next} />
        <div className="flex items-center gap-2 border-b border-line py-2 lg:hidden">
          <PassageSheet state={state} />
          <VersionSwitcher state={state} />
        </div>
        <div className="hidden items-center gap-3 border-b border-line py-3 lg:flex">
          {/* Remount for each passage, so the picker never holds the choices of the one before. */}
          <PassagePopover
            key={`${state.version}/${state.book}/${state.chapter}/${state.from}-${state.to}`}
            state={state}
          />
          <VersionSwitcher state={state} />
        </div>
        <div className="min-w-0 lg:pt-8">
          {passage ? (
            <Reader passage={passage} version={version} book={book} invalidVerses={invalidVerses} />
          ) : (
            <EsvFallback
              reason={problem!}
              version={version}
              book={book}
              chapter={chapter}
              range={range}
            />
          )}
          <ChapterNav version={version.id} book={book} chapter={chapter}>
            <StudyReturn fallback={isChatEnabled() ? <ChatReturn /> : <ShoreButton />} />
          </ChapterNav>
        </div>
      </div>
    </VersionsProvider>
  );
}
