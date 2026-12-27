import type { Devotional } from "./parse.ts";
import type { Series } from "./series.ts";

export type SeasonWeek = {
  number: number;
  /** When the week arrives. */
  date: string;
  /** Set once the week is published. */
  devotional?: Devotional;
};

/**
 * Every week of a series, with the devotional for each one that is out. The featured devotional
 * counts as out, because before the first publish date the page already shows it.
 */
export function seasonWeeks(
  series: Series,
  all: Devotional[],
  today: string,
  featured?: Devotional,
): SeasonWeek[] {
  return series.outline.map(({ number, date }) => {
    const devotional = all.find(
      (d) =>
        d.meta.series === series.slug &&
        d.meta.seriesNumber === number &&
        (d.meta.publishAt <= today || d.slug === featured?.slug),
    );
    return { number, date: devotional?.meta.publishAt ?? date, devotional };
  });
}

/** The series that starts next after today. */
export function nextSeries(all: Series[], today: string): Series | undefined {
  return all
    .filter((series) => series.outline[0].date > today)
    .sort((a, b) => a.outline[0].date.localeCompare(b.outline[0].date))[0];
}
