import Link from "next/link";

import { PlaceholderText } from "@/components/placeholder-text";
import { Reel } from "@/components/sections/reel";
import { SurfReport } from "@/components/sections/surf-report";
import {
  phoneEdgeToEdge,
  phoneInset,
  sectionHeading,
  sectionSpace,
  sectionWrap,
} from "@/components/sections/styles";
import { coming, report, type Link as OfferLink } from "@/content/landing";
import { formatDayMonth } from "@/lib/devotionals/format";
import type { SeasonWeek } from "@/lib/devotionals/season";
import type { Devotional } from "@/lib/devotionals/parse";
import type { Series } from "@/lib/devotionals/series";

const h3 = "font-display text-[1.35rem] font-semibold uppercase leading-[1.05] tracking-[.05em]";

/** The surf report of the season's devotionals, the latest reel, then what is planned. */
export function Coming({
  devotional,
  series,
  weeks,
  next,
  videos = false,
  studies = false,
}: {
  devotional: Devotional;
  series: Series;
  /** Every week of the latest devotional's series. */
  weeks: SeasonWeek[];
  /** The series that starts after this one. */
  next?: Series;
  /** Replace the last offer with the way in to the videos. */
  videos?: boolean;
  /** Replace the planned teaching series with the way in to the Bible study. */
  studies?: boolean;
}) {
  const [teaching, audio] = coming.offers;
  const later: Offer[] = [studies ? coming.study : teaching, videos ? coming.videos : audio];
  const full = weeks.filter((week) => week.devotional).length === series.outline.length;
  return (
    <section id="coming" aria-labelledby="coming-h" className={`${sectionSpace} max-md:py-0`}>
      <div className={`${sectionWrap} ${phoneEdgeToEdge}`}>
        {/* On phones the report has a tinted band to itself. */}
        <div
          className={`max-md:bg-[color-mix(in_srgb,var(--accent)_16%,var(--bg))] max-md:py-8 ${phoneInset}`}
        >
          <h2 id="coming-h" className={sectionHeading}>
            {report.heading}
          </h2>
          <p className="mt-3.5 max-w-[62ch]">
            <strong>{series.title}.</strong> {series.description}
          </p>
          <SurfReport series={series.title} weeks={weeks} />
          <div className="mt-5 flex flex-wrap items-center gap-x-6">
            {full && next && (
              <p>
                <strong>{series.title} is complete.</strong> {next.title} starts on Saturday{" "}
                {formatDayMonth(next.outline[0].date)}.
              </p>
            )}
            <Link
              href="/series"
              className="inline-flex min-h-11 items-center font-ui font-semibold underline underline-offset-4"
            >
              {report.all}
            </Link>
          </div>
        </div>
        <Reel devotional={devotional} series={series} />
        <div className={`mt-10 grid gap-4 max-md:mt-0 max-md:py-8 md:grid-cols-2 ${phoneInset}`}>
          {later.map((offer) => (
            <OfferCard key={offer.title} offer={offer} />
          ))}
        </div>
      </div>
    </section>
  );
}

type Offer = { status: string; title: string; body: string; link?: OfferLink };

/* On phones the status and title make a tinted header, and the link a full-width button. */
const offerHeader =
  "max-md:-mx-6 max-md:bg-[color-mix(in_srgb,var(--accent)_16%,var(--surface))] max-md:px-6";

function OfferCard({ offer }: { offer: Offer }) {
  return (
    <article
      className={`grid content-start gap-3 rounded-3xl border bg-surface p-6 max-md:overflow-hidden max-md:pt-0 ${offer.link ? "border-accent" : "border-line"}`}
    >
      <span
        className={`flex items-center gap-2 font-ui text-xs font-semibold uppercase tracking-[.08em] text-muted max-md:pt-4 ${offerHeader}`}
      >
        <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
        <span>
          <PlaceholderText>{offer.status}</PlaceholderText>
        </span>
      </span>
      <h3 className={`${h3} max-md:-mt-3 max-md:pb-4 ${offerHeader}`}>{offer.title}</h3>
      <p className="text-[.98rem] text-muted">
        <PlaceholderText>{offer.body}</PlaceholderText>
      </p>
      {offer.link && (
        <Link
          href={offer.link.href}
          className="inline-flex min-h-11 items-center justify-self-start font-ui font-semibold text-accent-ink underline underline-offset-4 max-md:min-h-12 max-md:justify-center max-md:justify-self-stretch max-md:rounded-full max-md:bg-accent max-md:text-on-accent max-md:no-underline"
        >
          {offer.link.label}
        </Link>
      )}
    </article>
  );
}
