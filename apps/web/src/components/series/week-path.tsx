import Link from "next/link";

import { formatDayMonth } from "@/lib/devotionals/format";
import type { SeriesWeek } from "@/lib/devotionals/series-archive";

const card = "relative block rounded-md border bg-surface p-4";

function Week({ week }: { week: SeriesWeek }) {
  const label =
    week.state === "coming"
      ? `Week ${week.number} · Coming ${formatDayMonth(week.date)}`
      : `Week ${week.number}${week.state === "this-week" ? " · This week" : ""}`;
  const body = (
    <>
      <span className="font-ui text-xs font-semibold uppercase tracking-[.08em] text-accent-ink">
        {label}
      </span>
      <h3
        className={`mt-1 font-ui text-lg font-semibold leading-tight ${week.href ? "" : "text-muted"}`}
      >
        {week.title}
      </h3>
      <p className="mt-1 font-ui text-sm text-muted">
        {week.passage}
        {week.summary ? `. ${week.summary}` : ""}
      </p>
    </>
  );
  if (!week.href)
    return <div className={`${card} border-dashed border-line bg-transparent`}>{body}</div>;
  return (
    <Link
      href={week.href}
      className={`${card} min-h-11 border-line hover:border-accent hover:bg-[color-mix(in_srgb,var(--accent)_8%,var(--surface))]`}
    >
      {body}
    </Link>
  );
}

/** The weeks of a series as a numbered path: published weeks are links, weeks to come are dimmed. */
export function WeekPath({ weeks }: { weeks: SeriesWeek[] }) {
  return (
    <ol className="ml-3.5 grid list-none gap-3 border-l-[3px] border-line p-0 pl-5">
      {weeks.map((week) => (
        <li key={week.number} className="relative">
          <span
            aria-hidden="true"
            className="absolute -left-[31px] top-[18px] size-[21px] rounded-full border-[3px] border-accent bg-surface"
          />
          <Week week={week} />
        </li>
      ))}
    </ol>
  );
}
