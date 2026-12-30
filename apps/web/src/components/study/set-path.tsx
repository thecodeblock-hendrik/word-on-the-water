import Link from "next/link";

import { card, cardBand, cardBody } from "@/components/study/study-card";
import type { Study } from "@/lib/studies/load";
import { upNext } from "@/lib/studies/progress";

/**
 * The sessions as a path, grouped in sets, with the ones done ticked. The session in progress is
 * marked, or with none the next one.
 */
export function SetPath({
  study: { meta, sessions },
  done,
  resume,
}: {
  study: Study;
  done: readonly string[];
  /** The session in progress and the address of the reader's place in it. */
  resume?: { session: string; href: string };
}) {
  const next = upNext(
    sessions.map((s) => s.meta.id),
    done,
  );
  const marked = resume?.session ?? next;
  const label = resume ? "In progress" : done.length > 0 ? "Up next" : "Start here";
  return (
    <div id="sessions" className="grid gap-5">
      {meta.sets.map((set) => {
        const inSet = sessions.filter((s) => s.meta.set === set.n);
        const finished = inSet.filter((s) => done.includes(s.meta.id)).length;
        return (
          <section key={set.n} id={`set-${set.n}`} className={card}>
            <div className={`flex items-end justify-between gap-3 ${cardBand}`}>
              <div>
                <p className="font-ui text-[11px] font-bold uppercase tracking-[.16em] text-muted">
                  Set {set.n}
                </p>
                <h2 className="font-display text-[1.4rem] font-semibold uppercase tracking-[.05em]">
                  {set.title}
                </h2>
              </div>
              <p className="whitespace-nowrap font-ui text-[13px] text-muted">
                {finished} of {inSet.length} done
              </p>
            </div>
            <div className={cardBody}>
              <p className="font-ui text-sm text-muted">{set.blurb}</p>
              <ol aria-label={`Set ${set.n}: ${set.title}`} className="grid gap-1">
                {inSet.map(({ meta: session }) => {
                  const current = session.id === marked;
                  const ticked = done.includes(session.id);
                  return (
                    <li key={session.id}>
                      <Link
                        href={
                          session.id === resume?.session
                            ? resume.href
                            : `/studies/${meta.slug}/${session.id}`
                        }
                        className={`flex min-h-14 items-center gap-3 rounded-[14px] border-[1.5px] p-2 ${
                          current ? "border-accent bg-bg" : "border-transparent hover:border-line"
                        }`}
                      >
                        <span
                          className={`grid size-[34px] flex-none place-items-center rounded-[11px] font-ui text-sm font-bold ${
                            ticked || current ? "bg-accent text-on-accent" : "bg-bg text-accent-ink"
                          }`}
                        >
                          {ticked ? (
                            <>
                              <span aria-hidden="true">✓</span>
                              <span className="sr-only">{session.n}</span>
                            </>
                          ) : (
                            session.n
                          )}
                        </span>
                        <span className="grid flex-1">
                          {current && (
                            <span className="font-ui text-[11px] font-bold uppercase tracking-[.16em] text-accent-ink">
                              {label}
                            </span>
                          )}
                          <span className="font-ui text-[15px] font-semibold">{session.title}</span>
                          <span className="font-ui text-[13px] text-muted">
                            {session.passage}
                            {current && ` · ${session.minutes} min`}
                            {ticked && " · completed"}
                          </span>
                        </span>
                        <span aria-hidden="true" className="font-ui text-muted">
                          ›
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>
        );
      })}
    </div>
  );
}
