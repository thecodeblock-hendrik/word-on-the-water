"use client";

import { useEffect } from "react";

import { startedCookie } from "@/lib/studies/welcomed";

/** Notes that a session has been opened, so the study's welcome is not shown again. */
export function MarkStarted() {
  useEffect(() => {
    document.cookie = startedCookie(location.protocol === "https:");
  }, []);
  return null;
}
