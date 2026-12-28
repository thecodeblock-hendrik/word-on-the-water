import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ClearStudyReturn } from "@/components/study/clear-study-return";
import { EsvNotice } from "@/components/study/esv-notice";
import { ReadItLink } from "@/components/study/read-it-link";
import { sectionId, SessionSection } from "@/components/study/session-section";
import { isBibleEnabled } from "@/lib/bible/flag";
import { today } from "@/lib/devotionals/format";
import { loadContent, published } from "@/lib/devotionals/load";
import { esvConfig } from "@/lib/esv/config";
import { findStudy } from "@/lib/studies/find";
import { readItHref } from "@/lib/studies/read-it";

type Props = { params: Promise<{ slug: string; session: string }> };

async function find({ params }: Props) {
  const { slug, session: id } = await params;
  const study = findStudy(slug);
  const at = study.sessions.findIndex((s) => s.meta.id === id);
  if (at < 0) notFound();
  return {
    study,
    session: study.sessions[at],
    previous: study.sessions[at - 1],
    next: study.sessions[at + 1],
  };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { study, session } = await find(props);
  const { title, passage, id } = session.meta;
  return {
    title: `${title} (${passage})`,
    description: `A Bible study of ${passage}, from ${study.meta.title}`,
    alternates: { canonical: `/studies/${study.meta.slug}/${id}` },
  };
}

const neighbour = "grid min-h-11 content-center rounded-[14px] border border-line px-4 py-2.5";

/** One session on one page. "For groups" is left to the group guide. */
export default async function SessionPage(props: Props) {
  const { study, session, previous, next } = await find(props);
  const { meta, sections } = session;
  const home = `/studies/${study.meta.slug}`;
  const path = `${home}/${meta.id}`;
  const shown = sections.filter((s) => s.heading !== "For groups");
  const version = esvConfig() ? "esv" : "bsb";
  const related =
    meta.relatedDevotional &&
    published(loadContent().devotionals, today()).find((d) => d.slug === meta.relatedDevotional);

  return (
    <div
      data-own-credit
      className="mx-auto grid max-w-[640px] gap-7 pb-10 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]"
    >
      <ClearStudyReturn />
      <header className="grid gap-2">
        <nav aria-label="Breadcrumb" className="font-ui text-[13px] text-muted">
          <Link href={home} className="inline-flex min-h-11 items-center underline">
            {study.meta.title}
          </Link>
        </nav>
        <p className="font-ui text-[11px] font-bold uppercase tracking-[.16em] text-accent-ink">
          Session {meta.n} · {meta.passage}
        </p>
        <h1
          tabIndex={-1}
          className="font-display text-[clamp(2.2rem,8vw,3.2rem)] font-semibold uppercase leading-[1.05] tracking-[.03em]"
        >
          {meta.title}
        </h1>
        <p className="font-ui text-sm text-muted">{meta.minutes} min</p>
        <figure className="grid gap-1 border-l-4 border-accent pl-4">
          <blockquote className="font-serif text-lg italic">“{meta.keyVerse.text}”</blockquote>
          <figcaption className="font-ui text-sm text-muted">
            {meta.keyVerse.ref} ({study.meta.translation})
          </figcaption>
        </figure>
      </header>
      <nav aria-label="Sections" className="flex flex-wrap gap-2 font-ui text-sm">
        {shown.map(({ heading }) => (
          <a
            key={heading}
            href={`#${sectionId(heading)}`}
            className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-4"
          >
            {heading}
          </a>
        ))}
      </nav>
      {shown.map(({ heading, markdown }) => (
        <SessionSection key={heading} heading={heading} markdown={markdown}>
          {heading === "Read It" && isBibleEnabled() && (
            <>
              <ReadItLink href={readItHref(version, meta)} back={`${path}#${sectionId(heading)}`}>
                {/* study.yml has the short form: "Mark 16", not the note about its ending. */}
                Read {study.meta.sessions.find((s) => s.id === meta.id)!.passage}
              </ReadItLink>
              {version === "bsb" && (
                <p className="font-ui text-sm text-muted">
                  It opens in the Berean Standard Bible; the quotes in this study are from the ESV.
                </p>
              )}
            </>
          )}
        </SessionSection>
      ))}
      {related && (
        <Link href={`/devotionals/${related.slug}`} className={neighbour}>
          <span className="font-ui text-xs text-muted">Related devotional</span>
          <span className="font-ui font-semibold">{related.meta.title}</span>
        </Link>
      )}
      <nav aria-label="Sessions" className="grid gap-3 sm:grid-cols-2">
        {previous && (
          <Link href={`${home}/${previous.meta.id}`} className={neighbour}>
            <span className="font-ui text-xs text-muted">Previous session</span>
            <span className="font-ui font-semibold">{previous.meta.title}</span>
          </Link>
        )}
        {next && (
          <Link href={`${home}/${next.meta.id}`} className={`${neighbour} sm:col-start-2`}>
            <span className="font-ui text-xs text-muted">Next session</span>
            <span className="font-ui font-semibold">{next.meta.title}</span>
          </Link>
        )}
      </nav>
      <EsvNotice />
    </div>
  );
}
