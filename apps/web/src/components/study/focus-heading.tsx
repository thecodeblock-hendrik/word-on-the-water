"use client";

import { useEffect } from "react";

/** Moves focus to a new step's heading, so keyboard and screen reader users start there. */
export function FocusHeading({ id }: { id: string }) {
  useEffect(() => document.getElementById(id)?.focus({ preventScroll: true }), [id]);
  return null;
}
