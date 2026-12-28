"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { study as words } from "@/content/study";
import { welcomedCookie } from "@/lib/studies/welcomed";

/** The first visit to the study home: what this is and how it works. */
export function Welcome({ start }: { start: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const remember = () => {
    document.cookie = welcomedCookie(location.protocol === "https:");
  };
  useEffect(() => {
    dialog.current?.showModal();
    // showModal focuses the first link and scrolls down to it: start at the title instead.
    title.current?.focus();
  }, []);
  const { welcome } = words;
  return (
    <dialog
      ref={dialog}
      onClose={remember}
      aria-labelledby="welcome-h"
      className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-[520px] rounded-[20px] border border-line bg-bg p-5 text-ink backdrop:bg-black/55"
    >
      <div className="grid gap-3">
        <h2
          ref={title}
          tabIndex={-1}
          id="welcome-h"
          className="font-display text-[1.8rem] font-semibold uppercase leading-tight tracking-[.03em] focus-visible:outline-none!"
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
          onClick={remember}
          className="inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-5 font-ui font-bold text-on-accent"
        >
          {welcome.start}
        </Link>
        <button
          type="button"
          onClick={() => {
            remember();
            dialog.current?.close();
          }}
          className="min-h-11 rounded-full border border-line px-5 font-ui font-semibold"
        >
          {words.lookAround}
        </button>
      </div>
    </dialog>
  );
}
