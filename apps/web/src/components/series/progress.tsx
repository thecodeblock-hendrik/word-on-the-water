/** One bar per week of the series: weeks read so far and this week filled in. Decorative; the text says the week. */
export function Progress({ week, weeks }: { week: number; weeks: number }) {
  return (
    <div aria-hidden="true" className="flex gap-1.5">
      {Array.from({ length: weeks }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 w-[26px] rounded-[3px] ${i < week ? "bg-accent" : "bg-line"} ${i + 1 === week ? "shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_30%,transparent)]" : ""}`}
        />
      ))}
    </div>
  );
}
