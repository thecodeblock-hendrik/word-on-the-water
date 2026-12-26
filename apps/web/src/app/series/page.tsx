import type { Metadata } from "next";

import { FeaturedSeries } from "@/components/series/featured-series";
import { SeriesCoverCard } from "@/components/series/series-cover-card";
import { today } from "@/lib/devotionals/format";
import { loadContent } from "@/lib/devotionals/load";
import { seriesArchive } from "@/lib/devotionals/series-archive";

export const metadata: Metadata = {
  title: "Series",
  description:
    "Every Word on the Water devotional series: the one running now and the ones before it.",
  alternates: { canonical: "/series" },
};

/** The series home: the series running now, large, then the past series as covers. */
export default function SeriesPage() {
  const { devotionals, series } = loadContent();
  const { latest, past } = seriesArchive(series, devotionals, today());
  return (
    <div className="mx-auto grid max-w-[1080px] gap-6 py-6 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] md:py-12">
      <h1
        tabIndex={-1}
        className="font-display text-[clamp(2.2rem,7vw,3.4rem)] font-semibold uppercase leading-[1.05] tracking-[.03em]"
      >
        Series
      </h1>
      {latest && <FeaturedSeries entry={latest} />}
      {past.length > 0 && (
        <section aria-labelledby="past-series-h" className="grid gap-3">
          <h2
            id="past-series-h"
            className="font-display text-[1.4rem] font-semibold uppercase tracking-[.05em]"
          >
            Past series
          </h2>
          <ul className="grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-3 md:gap-4">
            {past.map((entry, i) => (
              <li key={entry.series.slug} className="grid">
                <SeriesCoverCard entry={entry} eager={i < 2} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
