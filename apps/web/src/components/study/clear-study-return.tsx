"use client";

import { useEffect } from "react";

import { clearStudyReturn } from "@/lib/studies/return";

/** On a session page the reader is back, so the way back is no longer needed. */
export function ClearStudyReturn() {
  useEffect(clearStudyReturn, []);
  return null;
}
