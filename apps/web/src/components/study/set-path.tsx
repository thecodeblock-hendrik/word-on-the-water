import Link from "next/link";

import type { Study } from "@/lib/studies/load";
import { upNext } from "@/lib/studies/progress";

/** The sessions as a path, grouped in sets, with the ones done ticked and the next one marked. */
export function SetPath({
  study: { meta, sessions },
  done,
}: {
  study: Study;
  done: readonly string[];
}) {
  const next = upNext(
    sessions.map((s) => s.meta.id),
    done,
  );
  return (
    <div id="sessions" className="grid gap-5">
      {meta.sets.map((set) => (
        <section key={set.n} className="grid gap-2">
          <div>
            <p className="font-ui text-[11px] font-bold uppercase tracking-[.16em] text-muted">
              Set {set.n}
            </p>
            <h2 className="font-display text-[1.4rem] font-semibold uppercase tracking-[.05em]">
              {set.title}
            </h2>
            <p className="font-ui text-sm text-muted">{set.blurb}</p>
          </div>
          <ol
            aria-label={`Set ${set.n}: ${set.title}`}
            className="ml-[11px] grid gap-3 border-l-2 border-dashed border-line pl-5"
          >
            {sessions
              .filter((s) => s.meta.set === set.n)
              .map(({ meta: session }) => {
                const current = session.id === next;
                const ticked = done.includes(session.id);
                const href = `/studies/${meta.slug}/${session.id}`;
                return (
                  <li key={session.id} className="relative min-h-11">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-8 top-1 grid size-[22px] place-items-center rounded-full text-xs ${
                        ticked
                          ? "bg-accent text-on-accent"
                          : `bg-bg ${current ? "border-[3px] border-accent" : "border-2 border-line"}`
                      }`}
                    >
                      {ticked && "✓"}
                    </span>
                    {current ? (
                      <Link
                        href={href}
                        className="grid gap-0.5 rounded-[14px] border-[1.5px] border-accent bg-surface px-3 py-2.5"
                      >
                        <span className="font-ui text-[11px] font-bold uppercase tracking-[.16em] text-accent-ink">
                          {done.length > 0 ? "Up next" : "Start here"} · {session.passage}
                        </span>
                        <span className="font-ui font-semibold">{session.title}</span>
                        <span className="font-ui text-[13px] text-muted">
                          {session.minutes} min
                        </span>
                      </Link>
                    ) : (
                      <Link href={href} className="grid min-h-11 content-start">
                        <span className="font-ui text-[15px] font-semibold">
                          {session.n} · {session.title}
                        </span>
                        <span className="font-ui text-[13px] text-muted">
                          {session.passage}
                          {ticked && " · completed"}
                        </span>
                      </Link>
                    )}
                  </li>
                );
              })}
          </ol>
        </section>
      ))}
    </div>
  );
}
