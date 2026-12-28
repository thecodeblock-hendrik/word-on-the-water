"use client";

import Link from "next/link";

import { markStarted } from "@/lib/studies/welcomed";

/** The intro's button into the first step: pressing it is starting the study. */
export function PaddleOut({ href, className }: { href: string; className: string }) {
  return (
    <Link href={href} onClick={markStarted} className={className}>
      Paddle out
    </Link>
  );
}
