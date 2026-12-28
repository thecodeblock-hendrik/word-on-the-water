import Link from "next/link";

import { study as words } from "@/content/study";
import { dismissWelcome } from "@/lib/actions/study-welcome";

/**
 * The study home's welcome, shown until a session has been opened: what this is and how it works.
 * A card in the page rather than a pop-up, so it paints with the page and needs no JavaScript.
 */
export function Welcome({ start }: { start: string }) {
  const { welcome } = words;
  return (
    <section
      aria-labelledby="welcome-h"
      className="grid gap-3 rounded-[20px] border border-accent bg-surface p-5"
    >
      <h2
        id="welcome-h"
        className="font-display text-[1.8rem] font-semibold uppercase leading-tight tracking-[.03em]"
      >
        {words.welcomeTitle}
      </h2>
      {welcome.intro.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      <p className="font-ui font-semibold">{welcome.howTitle}</p>
      <ul className="grid gap-2">
        {welcome.how.map((item) => (
          <li key={item.title}>
            <b>{item.title}</b> {item.text}
          </li>
        ))}
      </ul>
      <Link
        href={start}
        className="inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-5 font-ui font-bold text-on-accent"
      >
        {welcome.start}
      </Link>
      <form action={dismissWelcome} className="grid">
        <button className="min-h-11 rounded-full border border-line px-5 font-ui font-semibold">
          {words.lookAround}
        </button>
      </form>
    </section>
  );
}
