import { formatDateShort } from "./format.ts";
import type { SeriesEntry } from "./series-archive.ts";

/** "6 weeks". */
export const weeksLabel = (total: number) => `${total} ${total === 1 ? "week" : "weeks"}`;

/** "28 Nov – 26 Dec 2026". */
export function dateRange(entry: Pick<SeriesEntry, "first" | "last">): string {
  return `${formatDateShort(entry.first)} – ${formatDateShort(entry.last)} ${entry.last.slice(0, 4)}`;
}
