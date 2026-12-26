import Link from "next/link";

import { SeriesArt } from "@/components/videos/series-art";
import { artFocusClass } from "@/lib/devotionals/series";
import type { SeriesEntry } from "@/lib/devotionals/series-archive";
import { dateRange, weeksLabel } from "@/lib/devotionals/series-text";

/** A past series as a cover: the art, the name and how long it ran. The whole card is one link. */
export function SeriesCoverCard({ entry, eager }: { entry: SeriesEntry; eager: boolean }) {
  const { series } = entry;
  return (
    <Link
      href={`/series/${series.slug}`}
      className="group grid overflow-hidden rounded-md border border-line bg-surface"
    >
      <span className="relative isolate block aspect-[16/10] bg-deep">
        <SeriesArt
          slug={series.slug}
          sizes="(min-width: 1080px) 340px, (min-width: 768px) 33vw, 50vw"
          frame="absolute inset-0"
          className={`size-full object-cover ${artFocusClass(series)}`}
          eager={eager}
        />
      </span>
      <span className="grid gap-0.5 p-3">
        <h3 className="font-ui text-base font-semibold leading-tight group-hover:underline">
          {series.title}
        </h3>
        <span className="font-ui text-[12.5px] text-muted">
          {weeksLabel(entry.total)} · {dateRange(entry)}
        </span>
      </span>
    </Link>
  );
}
