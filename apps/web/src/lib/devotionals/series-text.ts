import type { SeriesEntry } from "./series-archive.ts";

/** "6 weeks". */
export const weeksLabel = (total: number) => `${total} ${total === 1 ? "week" : "weeks"}`;

const month = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });

/** When a series ran: "Nov–Dec 2026", "Jan 2027" or "Dec 2026–Jan 2027". */
export function dateRange(entry: Pick<SeriesEntry, "first" | "last">): string {
  const [from, to] = [entry.first, entry.last];
  const [fromYear, toYear] = [from.slice(0, 4), to.slice(0, 4)];
  if (fromYear !== toYear) return `${month(from)} ${fromYear}–${month(to)} ${toYear}`;
  if (month(from) === month(to)) return `${month(from)} ${toYear}`;
  return `${month(from)}–${month(to)} ${toYear}`;
}
