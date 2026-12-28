import { markSessionDone } from "@/lib/actions/study-done";

/** The button that ticks a session off. A plain form, so it works without JavaScript. */
export function MarkDone({
  study,
  session,
  label,
  className,
}: {
  study: string;
  session: string;
  label: string;
  className: string;
}) {
  return (
    <form action={markSessionDone} className="grid flex-1">
      <input type="hidden" name="study" value={study} />
      <input type="hidden" name="session" value={session} />
      <button type="submit" className={className}>
        {label}
      </button>
    </form>
  );
}
