import Link from "next/link";
import type { ReactNode } from "react";

import { SeriesArt } from "@/components/videos/series-art";
import { formatDateShort } from "@/lib/devotionals/format";
import { artFocusClass, type Series } from "@/lib/devotionals/series";
import type { SeriesItem } from "@/lib/devotionals/series-view";

const shape =
  "relative isolate flex h-[420px] flex-col items-center justify-center gap-3 overflow-hidden rounded-[50%_50%_38%_38%/46%_46%_13%_13%] px-3 text-center";
const name = "font-display text-[1.3rem] font-bold uppercase leading-none";
/** The stringer down the middle of an unpainted board, above and below the words. */
const stringer =
  "before:absolute before:left-1/2 before:top-0 before:h-[24%] before:w-0.5 before:-translate-x-1/2 before:bg-current before:opacity-45 after:absolute after:bottom-0 after:left-1/2 after:h-[24%] after:w-0.5 after:-translate-x-1/2 after:bg-current after:opacity-45";

function Face({ week, label }: { week: SeriesItem; label: ReactNode }) {
  return (
    <>
      <span className={name}>{week.title}</span>{" "}
      <span className="font-ui text-sm font-bold">{label}</span>
    </>
  );
}

/** This week's board: painted with the series art, darkened so the words stay readable. */
function Painted({ week, series, href }: { week: SeriesItem; series: Series; href: string }) {
  return (
    <Link
      href={href}
      className={`${shape} border-[6px] border-accent text-[#fbf3e8] [text-shadow:0_2px_12px_#000]`}
    >
      <SeriesArt
        slug={series.slug}
        sizes="200px"
        eager={false}
        frame="absolute inset-0 -z-10"
        className={`size-full object-cover ${artFocusClass(series)}`}
      />
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[rgb(10_14_28/.45)]" />
      <Face week={week} label="Out now" />
    </Link>
  );
}

function Plain({ week }: { week: SeriesItem }) {
  const board = `${shape} ${stringer} border-2 border-current`;
  if (week.href) {
    return (
      <Link href={week.href} className={`${board} hover:bg-surface`}>
        <Face week={week} label={`Week ${week.number}`} />
      </Link>
    );
  }
  return (
    <div className={`${board} text-muted`}>
      <Face
        week={week}
        label={
          <>
            <span className="sr-only">Coming </span>
            {formatDateShort(week.date)}
          </>
        }
      />
    </div>
  );
}

/** The series as a row of surfboards, one a week. The row swipes on a phone. */
export function Quiver({
  series,
  weeks,
  currentHref,
}: {
  series: Series;
  weeks: SeriesItem[];
  currentHref: string;
}) {
  return (
    <ol
      aria-label={`Weeks in ${series.title}`}
      // Focusable, so the arrow keys can scroll to boards that are not links.
      tabIndex={0}
      className="flex list-none snap-x snap-mandatory scroll-px-1 gap-3.5 overflow-x-auto px-1 py-4"
    >
      {weeks.map((week) => (
        <li key={week.number} className="grid flex-[1_0_128px] snap-start">
          {week.current ? (
            <Painted week={week} series={series} href={currentHref} />
          ) : (
            <Plain week={week} />
          )}
        </li>
      ))}
    </ol>
  );
}
