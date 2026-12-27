import Link from "next/link";

import { pillClasses } from "@/components/ui/pill";
import { report } from "@/content/landing";
import { formatDateShort } from "@/lib/devotionals/format";
import { pullQuote } from "@/lib/devotionals/pull-quote";
import type { SeasonWeek } from "@/lib/devotionals/season";
import { smoothPath, swellHeight, wavePath } from "@/lib/devotionals/swell";

/** The box the season's line is drawn in: stretched to the card's width. */
const WIDTH = 1000;
const HEIGHT = 96;
const EDGE = 78;

/** How far down that box a week's point sits. */
const point = (week: number) => 72 - swellHeight(week) * 0.68;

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

/** The dot on the line for one week; the ring around it marks the chosen one. */
function Dot({ week, out }: { week: number; out: boolean }) {
  const cy = `${(point(week) / HEIGHT) * 100}%`;
  return (
    <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
      {out && <circle data-ring cx="50%" cy={cy} r="14" className="hidden fill-accent" />}
      <circle
        cx="50%"
        cy={cy}
        r="7"
        strokeWidth="3"
        strokeDasharray={out ? undefined : "4 3"}
        className={out ? "fill-surface stroke-accent" : "fill-surface stroke-muted"}
      />
    </svg>
  );
}

const number = "relative pb-1.5 font-ui text-[13px] font-bold";

/** The season's swell along the foot of the card: a published week can be chosen. */
function Switcher({
  series,
  weeks,
  latest,
}: {
  series: string;
  weeks: SeasonWeek[];
  latest: number;
}) {
  const points: [number, number][] = [
    [0, EDGE],
    ...weeks.map((week, i): [number, number] => [
      ((i + 0.5) * WIDTH) / weeks.length,
      point(week.number),
    ]),
    [WIDTH, EDGE],
  ];
  const out = weeks.filter((week) => week.devotional).length;
  return (
    <fieldset className="border-t border-line">
      <legend className="sr-only">Weeks in {series}</legend>
      <div className="relative h-24 md:h-[120px]">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 size-full fill-none"
        >
          <path
            d={smoothPath(points.slice(0, out + 1))}
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
            className="stroke-accent"
          />
          <path
            d={smoothPath(points.slice(out))}
            strokeWidth="2"
            strokeDasharray="5 6"
            vectorEffect="non-scaling-stroke"
            className="stroke-muted"
          />
        </svg>
        <ol className="absolute inset-0 flex list-none">
          {weeks.map((week) => (
            <li key={week.number} className="relative grid flex-1">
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
                    className="grid cursor-pointer content-end justify-items-center rounded-xl peer-checked:[&_[data-ring]]:block peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:-outline-offset-[3px] peer-focus-visible:outline-accent"
                  >
                    <Dot week={week.number} out />
                    <span className={number}>{week.number}</span>
                  </label>
                </>
              ) : (
                <span className="grid content-end justify-items-center text-muted">
                  <Dot week={week.number} out={false} />
                  <span className={number}>
                    {week.number}
                    <span className="sr-only">, coming {formatDateShort(week.date)}</span>
                  </span>
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>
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
