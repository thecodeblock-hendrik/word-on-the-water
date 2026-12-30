"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { readPlace } from "@/lib/studies/place";

/**
 * Next shows a kept copy of a page on Back, and the browser saves the place without telling it.
 * A page drawn with an older place is fetched again.
 */
export function FreshPlace({ study, seen }: { study: string; seen?: string }) {
  const router = useRouter();
  useEffect(() => {
    if (readPlace(study) !== seen) router.refresh();
  }, [study, seen, router]);
  return null;
}
