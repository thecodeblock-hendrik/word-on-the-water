/** The drawings of the surf report. The heights are decoration: they measure nothing. */
const heights = [44, 62, 38, 74, 90, 56];

export function swellHeight(week: number): number {
  return heights[(week - 1) % heights.length];
}

/** A smooth SVG path through the points, level at each one. */
export function smoothPath(points: [number, number][]): string {
  const [[startX, startY], ...rest] = points;
  return rest.reduce((path, [x, y], i) => {
    const [fromX, fromY] = points[i];
    const middle = (fromX + x) / 2;
    return `${path}C${middle} ${fromY} ${middle} ${y} ${x} ${y}`;
  }, `M${startX} ${startY}`);
}

/** One breaking wave in a 100 by 92 box. */
export function wavePath(height: number): string {
  const y = (share: number) => Math.round(92 - height * share);
  return `M0 92V${y(0.35)}C25 ${y(0.35)} 30 ${y(1)} 55 ${y(1)}C70 ${y(1)} 62 ${y(0.55)} 78 ${y(0.5)}S92 ${y(0.3)} 100 ${y(0.35)}V92Z`;
}
