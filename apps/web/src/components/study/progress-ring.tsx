const AROUND = 2 * Math.PI * 28;

/** How many sessions are done, as a ring. Drawn in SVG: the CSP allows no inline styles. */
export function ProgressRing({ done, total }: { done: number; total: number }) {
  return (
    <svg
      viewBox="0 0 64 64"
      role="img"
      aria-label={`${done} of ${total} sessions done`}
      className="size-16 flex-none"
    >
      <circle cx="32" cy="32" r="28" fill="none" strokeWidth="7" className="stroke-line" />
      <circle
        cx="32"
        cy="32"
        r="28"
        fill="none"
        strokeWidth="7"
        strokeDasharray={`${(AROUND * done) / total} ${AROUND}`}
        transform="rotate(-90 32 32)"
        className="stroke-accent"
      />
      <text x="32" y="37" textAnchor="middle" className="fill-ink font-ui text-[14px] font-bold">
        {done}/{total}
      </text>
    </svg>
  );
}
