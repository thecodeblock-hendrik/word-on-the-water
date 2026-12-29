import Link from "next/link";

import { pillClasses } from "@/components/ui/pill";
import { report } from "@/content/landing";
import { formatDateShort } from "@/lib/devotionals/format";
import { pullQuote } from "@/lib/devotionals/pull-quote";
import type { SeasonWeek } from "@/lib/devotionals/season";
import { swellBars, swellHeight, wavePath } from "@/lib/devotionals/swell";

/** One week's report. All are in the page, stacked; globals.css shows the chosen one. */
function Report({ week, weeks }: { week: SeasonWeek; weeks: number }) {
  const { meta, slug, readMinutes } = week.devotional!;
  const heading = `week-${week.number}-h`;
  return (
    <article
      data-week={week.number}
      aria-labelledby={heading}
      className="grid content-start justify-items-start gap-3 px-5 py-6 md:p-10"
    >
      <div className="flex w-full items-center justify-between gap-4">
        <div>
          <p className="font-ui text-sm text-muted">
            Week {week.number} of {weeks}, {formatDateShort(week.date)}
          </p>
          <p className="text-balance font-display text-[clamp(2.2rem,6vw,4rem)] font-bold uppercase leading-[.98]">
            {meta.reportConditions}
          </p>
        </div>
        <svg
          viewBox="0 0 100 92"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="h-[70px] w-[120px] flex-none fill-accent md:h-[150px] md:w-[280px]"
        >
          <path d={wavePath(swellHeight(week.number))} />
        </svg>
      </div>
      <h3
        id={heading}
        className="font-display text-[1.35rem] font-bold uppercase leading-[1.05] tracking-[.03em]"
      >
        {meta.title}
      </h3>
      <p className="max-w-[32ch] text-[clamp(1.25rem,2.8vw,1.7rem)] italic leading-snug">
        “{pullQuote(week.devotional!)}”
      </p>
      <p className="font-ui text-sm text-muted">
        {meta.passages.join("; ")}. {readMinutes} min read.
      </p>
      <Link href={`/devotionals/${slug}`} className={pillClasses()}>
        {report.read} {week.number}
      </Link>
    </article>
  );
}

const day =
  "grid min-h-11 content-end justify-items-center gap-1.5 rounded-[14px] py-3 text-center font-ui text-xs font-bold md:text-[13px]";

/** A week on the graph: its date, its part of the swell and its number. A week to come is dashed. */
function Day({ week, weeks }: { week: SeasonWeek; weeks: number }) {
  const out = Boolean(week.devotional);
  return (
    <>
      <span className="whitespace-nowrap">
        {!out && <span className="sr-only">Coming </span>}
        {formatDateShort(week.date)}
      </span>
      {/* No gap at the sides, so the bars run on from one week into the next. */}
      <svg
        viewBox="0 0 96 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="h-[104px] w-full"
      >
        {swellBars(week.number, weeks).map((height, bar) => (
          <rect
            key={bar}
            x={bar * 16 + 2}
            y={100 - height}
            width={12}
            height={height}
            rx={3}
            strokeDasharray={out ? undefined : "3 2"}
            vectorEffect="non-scaling-stroke"
            className={out ? "fill-accent opacity-45" : "fill-none stroke-on-deep"}
          />
        ))}
      </svg>
      <span className="font-display text-2xl font-bold leading-none">{week.number}</span>
    </>
  );
}

/** The season's swell along the foot of the card: a published week's wave can be chosen. */
function Switcher({
  series,
  weeks,
  latest,
}: {
  series: string;
  weeks: SeasonWeek[];
  latest: number;
}) {
  return (
    <fieldset className="min-w-0 bg-deep p-2 text-on-deep">
      <legend className="sr-only">Weeks in {series}</legend>
      <ol className="grid list-none auto-cols-[minmax(44px,1fr)] grid-flow-col overflow-x-auto">
        {weeks.map((week) => (
          <li key={week.number} className="relative grid">
            {week.devotional ? (
              <>
                <input
                  type="radio"
                  name="week"
                  id={`week-${week.number}`}
                  value={week.number}
                  defaultChecked={week.number === latest}
                  aria-label={`Week ${week.number}, ${week.devotional.meta.title}`}
                  className="peer sr-only"
                />
                <label
                  htmlFor={`week-${week.number}`}
                  className={`${day} cursor-pointer peer-checked:bg-on-deep peer-checked:text-deep peer-checked:[&_rect]:opacity-100 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:-outline-offset-[3px] peer-focus-visible:outline-accent`}
                >
                  <Day week={week} weeks={weeks.length} />
                </label>
              </>
            ) : (
              <span className={`${day} opacity-70`}>
                <Day week={week} weeks={weeks.length} />
              </span>
            )}
          </li>
        ))}
      </ol>
    </fieldset>
  );
}

/**
 * A surf report for one Saturday, with the season's swell underneath to move between weeks. Radio
 * buttons and CSS only, so it adds no JavaScript. The reports share one grid cell, so the card
 * keeps the height of the longest and the switcher never moves.
 */
export function SurfReport({ series, weeks }: { series: string; weeks: SeasonWeek[] }) {
  const published = weeks.filter((week) => week.devotional);
  return (
    <div className="surf-report mt-6 overflow-hidden rounded-[32px] border border-line bg-[linear-gradient(170deg,color-mix(in_oklab,var(--accent)_22%,var(--surface)),var(--surface)_55%)]">
      <div className="grid">
        {published.map((week) => (
          <Report key={week.number} week={week} weeks={weeks.length} />
        ))}
      </div>
      <Switcher series={series} weeks={weeks} latest={published.at(-1)?.number ?? 0} />
    </div>
  );
}
