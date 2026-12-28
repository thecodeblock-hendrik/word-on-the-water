import { STEPS } from "@/lib/studies/steps";

/** How far along the session is. Decorative: the words beside it say the step. */
export function SwellLine({ step }: { step: number }) {
  return (
    <div aria-hidden="true" className="flex items-center">
      {STEPS.map((s, i) => (
        <span key={s.id} className={`flex items-center ${i > 0 ? "flex-1" : ""}`}>
          {i > 0 && <span className={`h-1 flex-1 ${i <= step ? "bg-accent" : "bg-line"}`} />}
          <span
            className={`flex-none rounded-full ${
              i === step
                ? "size-4 border-[3px] border-accent bg-bg"
                : `size-3 ${i < step ? "bg-accent" : "bg-line"}`
            }`}
          />
        </span>
      ))}
    </div>
  );
}
