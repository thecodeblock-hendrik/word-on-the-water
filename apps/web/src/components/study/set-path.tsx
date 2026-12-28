import Link from "next/link";

import type { Study } from "@/lib/studies/load";

/** The sessions as a path, grouped in sets. The first one is marked as the place to start. */
export function SetPath({ study: { meta, sessions } }: { study: Study }) {
  const first = sessions[0].meta.id;
  return (
    <div className="grid gap-5">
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
                const current = session.id === first;
                const href = `/studies/${meta.slug}/${session.id}`;
                return (
                  <li key={session.id} className="relative min-h-11">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-8 top-1 size-[22px] rounded-full bg-bg ${current ? "border-[3px] border-accent" : "border-2 border-line"}`}
                    />
                    {current ? (
                      <Link
                        href={href}
                        className="grid gap-0.5 rounded-[14px] border-[1.5px] border-accent bg-surface px-3 py-2.5"
                      >
                        <span className="font-ui text-[11px] font-bold uppercase tracking-[.16em] text-accent-ink">
                          Start here · {session.passage}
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
                        <span className="font-ui text-[13px] text-muted">{session.passage}</span>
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
