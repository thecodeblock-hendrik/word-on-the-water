import { ChatLauncher } from "@/components/chat/chat-launcher";
import { sectionHeading, sectionSpace, sectionWrap } from "@/components/sections/styles";
import { pillClasses, pillOutlineClasses } from "@/components/ui/pill";
import { start } from "@/content/landing";
import { formatReference } from "@/lib/scripture";

/* On the accent band of a phone the button is dark and full width. */
const onBand = "max-md:w-full max-md:border-deep max-md:bg-deep max-md:text-on-deep";

/** The gospel in four short parts, for readers who are new to faith. */
export function Start({ chatEnabled = false }: { chatEnabled?: boolean }) {
  return (
    <section
      id="start"
      aria-labelledby="start-h"
      className={`${sectionSpace} max-md:bg-accent max-md:py-10 max-md:text-on-accent`}
    >
      <div className={sectionWrap}>
        <h2 id="start-h" className={`${sectionHeading} max-md:text-[4rem]`}>
          {start.heading}
        </h2>
        <p className="mt-3.5 max-w-[62ch]">{start.intro}</p>
        <ol
          role="list"
          className="m-0 mt-9 grid list-none gap-4 p-0 min-[520px]:grid-cols-2 lg:grid-cols-4"
        >
          {start.steps.map((step, i) => (
            <li
              key={step.title}
              className="grid content-start gap-2.5 rounded-3xl border border-line bg-surface p-6 max-[520px]:grid-cols-[auto_minmax(0,1fr)] max-[520px]:gap-x-4 max-md:text-ink"
            >
              <span
                aria-hidden="true"
                className="font-display text-[5.5rem] font-bold leading-none text-accent [-webkit-text-stroke:2px_var(--ink)] max-[520px]:row-span-3 max-md:text-[4rem]"
              >
                {i + 1}
              </span>
              <h3 className="font-display text-[1.7rem] font-bold uppercase leading-none tracking-[.02em]">
                {step.title}
              </h3>
              <p className="text-[.98rem]">{step.body}</p>
              <cite className="font-ui text-[13px] not-italic tracking-[.04em] text-muted">
                {formatReference(step.reference)}
              </cite>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          {chatEnabled ? (
            <ChatLauncher
              className={`${pillClasses()} min-h-12 gap-2.5 px-6 text-base shadow-menu ${onBand}`}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 flex-none">
                <path
                  d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"
                  fill="currentColor"
                />
              </svg>
              Ask the Word
            </ChatLauncher>
          ) : (
            <a href={start.talk.href} className={`${pillOutlineClasses()} ${onBand}`}>
              {start.talk.label}
            </a>
          )}
          <span className="font-ui text-sm text-muted max-md:text-on-accent">{start.readOn}</span>
        </div>
      </div>
    </section>
  );
}
