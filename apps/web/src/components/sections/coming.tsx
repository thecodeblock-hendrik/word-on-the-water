import Link from "next/link";

import { InlineMarkdown } from "@/components/inline-markdown";
import { PlaceholderText } from "@/components/placeholder-text";
import { Quiver } from "@/components/sections/quiver";
import { Reel } from "@/components/sections/reel";
import { pillClasses } from "@/components/ui/pill";
import { coming, type Link as OfferLink } from "@/content/landing";
import { formatDate } from "@/lib/devotionals/format";
import type { Devotional } from "@/lib/devotionals/parse";
import type { Series } from "@/lib/devotionals/series";
import type { SeriesItem } from "@/lib/devotionals/series-view";

const h3 = "font-display text-[1.35rem] font-semibold uppercase leading-[1.05] tracking-[.05em]";

/** The latest devotional in one card: enough to see what arrives each Saturday. */
function DevotionalCard({ devotional, series }: { devotional: Devotional; series: Series }) {
  const { meta, readMinutes } = devotional;
  const facts = [
    { term: "Passage", value: meta.passages.join("; ") },
    { term: "Read time", value: `${readMinutes} min` },
    { term: "Conditions", value: meta.reportConditions },
  ];
  return (
    <article
      aria-labelledby="latest-h"
      className="mt-10 grid max-w-[820px] gap-4 rounded-3xl border border-line bg-surface p-6 md:p-9"
    >
      <h3
        id="latest-h"
        className="font-display text-[2.6rem] font-bold uppercase leading-none tracking-[.02em]"
      >
        {meta.title}
      </h3>
      <span className="font-ui text-sm text-muted">
        {formatDate(meta.publishAt)}, by {meta.author}. {series.title}, week {meta.seriesNumber} of{" "}
        {series.outline.length}
      </span>
      {devotional.sections[0].markdown.split("\n\n").map((paragraph) => (
        <p key={paragraph}>
          <InlineMarkdown>{paragraph}</InlineMarkdown>
        </p>
      ))}
      <dl className="grid font-ui text-[.95rem]">
        {facts.map(({ term, value }) => (
          <div key={term} className="flex justify-between gap-4 border-b border-line py-2.5">
            <dt className="text-muted">{term}</dt>
            <dd className="m-0 text-right font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link href={`/devotionals/${devotional.slug}`} className={pillClasses()}>
          Read the full devotional
        </Link>
        <Link
          href="/series"
          className="inline-flex min-h-11 items-center font-ui font-semibold underline underline-offset-4"
        >
          See all series
        </Link>
      </div>
    </article>
  );
}

/** This season's series as a quiver of boards, the latest devotional, then what is planned. */
export function Coming({
  devotional,
  series,
  weeks,
  videos = false,
}: {
  devotional: Devotional;
  series: Series;
  /** Every week of the series, as seen from the latest devotional. */
  weeks: SeriesItem[];
  /** Replace the last offer with the way in to the videos. */
  videos?: boolean;
}) {
  const [teaching, audio] = coming.offers;
  const later: Offer[] = [teaching, videos ? coming.videos : audio];
  return (
    <section id="coming" aria-labelledby="coming-h" className="py-12 md:py-[72px]">
      <div className="mx-auto max-w-[1180px] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))]">
        <h2
          id="coming-h"
          className="text-balance font-display text-[clamp(2.7rem,7vw,5.5rem)] font-bold uppercase leading-[.95]"
        >
          {coming.heading}
        </h2>
        <p className="mb-6 mt-3.5 max-w-[62ch]">
          <strong>{series.title}.</strong> {series.description}
        </p>
        <Quiver series={series} weeks={weeks} currentHref={`/devotionals/${devotional.slug}`} />
        <DevotionalCard devotional={devotional} series={series} />
        <Reel devotional={devotional} series={series} />
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {later.map((offer) => (
            <OfferCard key={offer.title} offer={offer} />
          ))}
        </div>
      </div>
    </section>
  );
}

type Offer = { status: string; title: string; body: string; link?: OfferLink };

function OfferCard({ offer }: { offer: Offer }) {
  return (
    <article
      className={`grid content-start gap-3 rounded-3xl border bg-surface p-6 ${offer.link ? "border-accent" : "border-line"}`}
    >
      <span className="flex items-center gap-2 font-ui text-xs font-semibold uppercase tracking-[.08em] text-muted">
        <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
        <span>
          <PlaceholderText>{offer.status}</PlaceholderText>
        </span>
      </span>
      <h3 className={h3}>{offer.title}</h3>
      <p className="text-[.98rem] text-muted">
        <PlaceholderText>{offer.body}</PlaceholderText>
      </p>
      {offer.link && (
        <Link
          href={offer.link.href}
          className="inline-flex min-h-11 items-center justify-self-start font-ui font-semibold text-accent-ink underline underline-offset-4"
        >
          {offer.link.label}
        </Link>
      )}
    </article>
  );
}
