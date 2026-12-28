"use client";

import Link from "next/link";
import { type ReactNode, useSyncExternalStore } from "react";

import { glassTab, glassTabIcon } from "@/components/layout/glass-tab";
import { studyReturnUrl, subscribeStudyReturn } from "@/lib/studies/return";

const nothing = () => null;

/**
 * The middle of the Bible reader's bar: "Your study" for a reader who came from a session,
 * otherwise whatever is there for everyone else.
 */
export function StudyReturn({ fallback }: { fallback: ReactNode }) {
  const url = useSyncExternalStore(subscribeStudyReturn, studyReturnUrl, nothing);
  if (!url) return fallback;
  return (
    <Link
      href={url}
      className={`${glassTab} lg:min-h-12 lg:flex-none lg:flex-row lg:gap-1.5 lg:rounded-sm lg:border-[1.5px] lg:border-line lg:bg-bg lg:px-4 lg:text-[16px] lg:hover:border-accent`}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`${glassTabIcon} lg:size-5`}
      >
        <path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />
      </svg>
      Your study
    </Link>
  );
}
