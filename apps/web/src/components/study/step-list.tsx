import Link from "next/link";

import { card } from "@/components/study/study-card";
import { STEPS } from "@/lib/studies/steps";

/**
 * The session's intro: what the seven steps are and roughly how long each takes. The step in
 * progress is marked and leads back to it.
 */
export function StepList({ resume }: { resume?: { step: number; href: string } }) {
  return (
    <ol aria-label="The seven steps" className={`grid px-2 font-ui ${card}`}>
      {STEPS.map((step, i) => {
        const current = i === resume?.step;
        const row = (
          <>
            <span
              aria-hidden="true"
              className={`grid size-8 flex-none place-items-center rounded-[11px] text-sm font-bold ${
                current ? "bg-accent text-on-accent" : "bg-bg text-accent-ink"
              }`}
            >
              {i + 1}
            </span>
            <span className="grid flex-1">
              {current && (
                <span className="text-[11px] font-bold uppercase tracking-[.16em] text-accent-ink">
                  In progress
                </span>
              )}
              <span className={current ? "font-bold" : "font-semibold"}>{step.name}</span>
              <span className="text-[13px] text-muted">{step.helper}</span>
            </span>
            <span className="text-[13px] text-muted">{step.time}</span>
          </>
        );
        const shape = "flex items-center gap-3 px-2 py-2.5";
        return (
          <li key={step.id} className="border-b border-line last:border-b-0">
            {current ? (
              <Link
                href={resume.href}
                className={`${shape} my-1 rounded-[14px] border-[1.5px] border-accent bg-bg`}
              >
                {row}
                <span aria-hidden="true" className="text-muted">
                  ›
                </span>
              </Link>
            ) : (
              <div className={shape}>{row}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
