"use client";

import Link from "next/link";

import { BibleIcon } from "@/components/layout/bottom-nav-icons";
import { markStudyLeft } from "@/lib/studies/return";

export type BibleLink = {
  href: string;
  /** The short passage, such as "Mark 1", for the spoken name. */
  passage: string;
};

/** Opens the session's passage, remembering the place so "Your study" can lead back to it. */
export function BibleButton({ href, passage, back }: BibleLink & { back: () => string }) {
  return (
    <Link
      href={href}
      prefetch={false}
      aria-label={`Bible: read ${passage}`}
      onClick={() => markStudyLeft(back())}
      className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-3 font-bold text-accent-ink"
    >
      <BibleIcon className="size-[22px]" />
      Bible
    </Link>
  );
}
