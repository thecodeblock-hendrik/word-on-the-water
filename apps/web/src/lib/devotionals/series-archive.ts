import type { Devotional } from "./parse.ts";
import type { Series } from "./series.ts";

export type SeriesEntry = {
  series: Series;
  /** Weeks a reader can open today. */
  published: number;
  total: number;
  /** Dates of the first and last planned week. */
  first: string;
  last: string;
  /** True while weeks are still to come. */
  ongoing: boolean;
  /** The newest published devotional of the series. */
  newest: Devotional;
};

export type WeekState = "this-week" | "published" | "coming";

export type SeriesWeek = {
  number: number;
  title: string;
  passage: string;
  date: string;
  summary?: string;
  state: WeekState;
  /** Set when the devotional is published. */
  href?: string;
};

const isPublished = (d: Devotional, today: string) => d.meta.publishAt <= today;

/**
 * The series a reader can browse today: the one with the newest published devotional is the
 * latest, the rest are past, newest first. A series with nothing published yet is left out.
 */
export function seriesArchive(
  series: Series[],
  all: Devotional[],
  today: string,
): { latest?: SeriesEntry; past: SeriesEntry[] } {
  const entries = series.flatMap((s): SeriesEntry[] => {
    const live = all
      .filter((d) => d.meta.series === s.slug && isPublished(d, today))
      .sort((a, b) => b.meta.publishAt.localeCompare(a.meta.publishAt));
    if (live.length === 0) return [];
    return [
      {
        series: s,
        published: live.length,
        total: s.outline.length,
        first: s.outline[0].date,
        last: s.outline.at(-1)!.date,
        ongoing: live.length < s.outline.length,
        newest: live[0],
      },
    ];
  });
  entries.sort((a, b) => b.newest.meta.publishAt.localeCompare(a.newest.meta.publishAt));
  return { latest: entries[0], past: entries.slice(1) };
}

/**
 * Every planned week of a series for its page: the real devotional's details once it exists,
 * the planned ones otherwise. While the series is running, the newest published week is "this week".
 */
export function seriesWeeks(series: Series, all: Devotional[], today: string): SeriesWeek[] {
  const written = (n: number) =>
    all.find((d) => d.meta.series === series.slug && d.meta.seriesNumber === n);
  const live = series.outline.filter((o) => {
    const d = written(o.number);
    return d && isPublished(d, today);
  });
  const ongoing = live.length < series.outline.length;
  const newest = live.at(-1)?.number;
  return series.outline.map((planned) => {
    const d = written(planned.number);
    if (!d || !isPublished(d, today)) {
      return {
        number: planned.number,
        title: d?.meta.title ?? planned.title,
        passage: d?.meta.passages.join("; ") ?? planned.passage,
        date: d?.meta.publishAt ?? planned.date,
        state: "coming",
      };
    }
    return {
      number: planned.number,
      title: d.meta.title,
      passage: d.meta.passages.join("; "),
      date: d.meta.publishAt,
      summary: d.meta.summary,
      state: ongoing && planned.number === newest ? "this-week" : "published",
      href: `/devotionals/${d.slug}`,
    };
  });
}
