import Link from "next/link";

import { Progress } from "@/components/sections/weekly-card";
import { SeriesArt } from "@/components/videos/series-art";
import { artFocusClass } from "@/lib/devotionals/series";
import type { SeriesEntry } from "@/lib/devotionals/series-archive";
import { weeksLabel } from "@/lib/devotionals/series-text";

/** The series running now, large, with progress and a way to read the newest week. */
export function FeaturedSeries({ entry }: { entry: SeriesEntry }) {
  const { series, newest, ongoing, total } = entry;
  const week = newest.meta.seriesNumber;
  return (
    <article
      aria-labelledby="featured-series-h"
      className="grid overflow-hidden rounded-md border border-line bg-surface md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]"
    >
      <div className="relative isolate aspect-[4/3] bg-deep md:aspect-auto md:min-h-[300px]">
        <SeriesArt
          slug={series.slug}
          sizes="(min-width: 1080px) 560px, (min-width: 768px) 50vw, 100vw"
          frame="absolute inset-0 -z-10"
          className={`size-full object-cover ${artFocusClass(series)}`}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(transparent_35%,rgb(10_24_37/.85))]"
        />
        <div className="absolute inset-x-0 bottom-0 grid justify-items-start gap-1 p-5">
          <span className="rounded-full bg-accent-ink px-2.5 py-0.5 font-ui text-[11px] font-bold uppercase tracking-[.06em] text-bg">
            {ongoing ? "This season" : "Latest series"}
          </span>
          <h2
            id="featured-series-h"
            className="font-display text-[2.5rem] font-semibold uppercase leading-none tracking-[.06em] text-on-deep"
          >
            {series.title}
          </h2>
          <p className="font-serif text-sm italic text-on-deep-muted">{series.tagline}</p>
        </div>
      </div>
      <div className="grid content-center gap-3 p-5 md:p-7">
        <p className="font-ui text-sm text-muted">{series.description}</p>
        <Progress week={week} weeks={total} />
        <p className="font-ui text-xs font-semibold uppercase tracking-[.08em] text-accent-ink">
          {ongoing ? `Week ${week} of ${total}` : weeksLabel(total)}: {newest.meta.title}
        </p>
        <Link
          href={`/devotionals/${newest.slug}`}
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-accent-ink px-5 font-ui font-bold text-bg hover:opacity-90"
        >
          {ongoing ? "Read this week" : "Read the latest"}
        </Link>
        <Link
          href={`/series/${series.slug}`}
          className="inline-flex min-h-11 items-center justify-center font-ui text-sm font-semibold underline underline-offset-2"
        >
          See all {total} weeks
        </Link>
      </div>
    </article>
  );
}
