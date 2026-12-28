import { STEPS } from "@/lib/studies/steps";

/** The session's intro: what the seven steps are and roughly how long each takes. */
export function StepList() {
  return (
    <ol aria-label="The seven steps" className="grid font-ui">
      {STEPS.map((step, i) => (
        <li key={step.id} className="flex items-center gap-3 border-b border-line py-2.5">
          <span
            aria-hidden="true"
            className="grid size-8 flex-none place-items-center rounded-[10px] bg-surface text-sm font-bold text-accent-ink"
          >
            {i + 1}
          </span>
          <span className="grid flex-1">
            <span className="font-semibold">{step.name}</span>
            <span className="text-[13px] text-muted">{step.helper}</span>
          </span>
          <span className="text-[13px] text-muted">{step.time}</span>
        </li>
      ))}
    </ol>
  );
}
