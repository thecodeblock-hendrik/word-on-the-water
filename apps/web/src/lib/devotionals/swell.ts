/** The drawings of the surf report. The heights are decoration: they measure nothing. */
const heights = [44, 62, 38, 74, 90, 56];

export function swellHeight(week: number): number {
  return heights[(week - 1) % heights.length];
}

/** One breaking wave in a 100 by 92 box. */
export function wavePath(height: number): string {
  const y = (share: number) => Math.round(92 - height * share);
  return `M0 92V${y(0.35)}C25 ${y(0.35)} 30 ${y(1)} 55 ${y(1)}C70 ${y(1)} 62 ${y(0.55)} 78 ${y(0.5)}S92 ${y(0.3)} 100 ${y(0.35)}V92Z`;
}

const BARS = 6;

/** How high the season's swell stands, 0 to 100, at a point from 0 (its start) to 1 (its end). */
function swellAt(x: number): number {
  const rise = Math.exp(-(((x - 0.68) / 0.3) ** 2));
  return 100 * (0.2 + 0.7 * rise + 0.045 * Math.sin(x * 26));
}

/** One week's slice of the season's swell, as bar heights: side by side the weeks make one swell. */
export function swellBars(week: number, weeks: number): number[] {
  return Array.from({ length: BARS }, (_, bar) =>
    Math.round(swellAt((week - 1 + (bar + 0.5) / BARS) / weeks)),
  );
}
