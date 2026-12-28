"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { markStudyLeft } from "@/lib/studies/return";

/** Read It: opens the chapter and remembers where to come back to. */
export function ReadItLink({
  href,
  back,
  children,
}: {
  href: string;
  back: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      onClick={() => markStudyLeft(back)}
      className="inline-flex min-h-11 items-center justify-center justify-self-start rounded-full bg-accent px-5 font-ui font-bold text-on-accent hover:brightness-110"
    >
      {children}
    </Link>
  );
}
