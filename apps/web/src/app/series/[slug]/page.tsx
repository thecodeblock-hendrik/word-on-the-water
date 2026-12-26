import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { WeekPath } from "@/components/series/week-path";
import { SeriesArt } from "@/components/videos/series-art";
import { today } from "@/lib/devotionals/format";
import { loadContent } from "@/lib/devotionals/load";
import { artFocusClass } from "@/lib/devotionals/series";
import { seriesArchive, seriesWeeks } from "@/lib/devotionals/series-archive";
import { weeksLabel } from "@/lib/devotionals/series-text";

type Props = { params: Promise<{ slug: string }> };

/** A series is open once one of its devotionals is published. */
function find(slug: string) {
  const { devotionals, series } = loadContent();
  const day = today();
  const { latest, past } = seriesArchive(series, devotionals, day);
  const entry = [latest, ...past].find((e) => e?.series.slug === slug);
  if (!entry) notFound();
  return { entry, weeks: seriesWeeks(entry.series, devotionals, day) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { entry } = find((await params).slug);
  return {
    title: `${entry.series.title}: a devotional series`,
    description: entry.series.description,
    alternates: { canonical: `/series/${entry.series.slug}` },
  };
}

const startButton =
  "min-h-11 items-center justify-center rounded-md bg-accent-ink px-5 font-ui font-bold text-bg hover:opacity-90";

/** One series: its picture and introduction, then every week as a numbered path. */
export default async function SeriesDetailPage({ params }: Props) {
  const { entry, weeks } = find((await params).slug);
  const { series } = entry;
  const start = weeks.find((w) => w.href);
  return (
    <div className="mx-auto grid max-w-[1080px] gap-6 pb-10 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
      <nav aria-label="Breadcrumb" className="pt-[22px] font-ui text-[13px] text-muted">
        <Link href="/series" className="underline">
          Series
        </Link>
        {" / "}
        <span>{series.title}</span>
      </nav>
      <header className="relative isolate aspect-[3/2] overflow-hidden rounded-md bg-deep sm:aspect-[2/1] lg:aspect-[3/1]">
        <SeriesArt
          slug={series.slug}
          sizes="(min-width: 1080px) 1048px, 100vw"
          frame="absolute inset-0 -z-10"
          className={`size-full object-cover ${artFocusClass(series)}`}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(transparent_35%,rgb(10_24_37/.85))]"
        />
        <div className="absolute inset-x-0 bottom-0 grid gap-1 p-5">
          <p className="font-ui text-[11px] font-bold uppercase tracking-[.16em] text-accent-on-deep">
            Series · {weeksLabel(entry.total)}
          </p>
          <h1
            tabIndex={-1}
            className="font-display text-[clamp(2.4rem,7vw,3.6rem)] font-semibold uppercase leading-none tracking-[.06em] text-on-deep"
          >
            {series.title}
          </h1>
          <p className="font-serif text-sm italic text-on-deep-muted">{series.tagline}</p>
        </div>
      </header>
      <div className="grid max-w-[62ch] justify-items-start gap-4">
        <p>{series.description}</p>
        {start && (
          <Link href={start.href!} className={`${startButton} hidden lg:inline-flex`}>
            Start at week {start.number}
          </Link>
        )}
      </div>
      <section aria-labelledby="path-h" className="grid max-w-[62ch] gap-3">
        <h2
          id="path-h"
          className="font-display text-[1.4rem] font-semibold uppercase tracking-[.05em]"
        >
          The path
        </h2>
        <WeekPath weeks={weeks} />
      </section>
      {start && (
        <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 lg:hidden">
          <div className="flex items-center gap-3 rounded-[14px] bg-deep p-3 text-on-deep shadow-[0_8px_28px_rgb(0_0_0/.3)]">
            <p className="grid flex-1 font-ui">
              <b className="text-[13px]">Start at week {start.number}</b>
              <span className="text-xs text-on-deep-muted">{start.title}</span>
            </p>
            <Link href={start.href!} className={`${startButton} inline-flex px-4`}>
              Read
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
