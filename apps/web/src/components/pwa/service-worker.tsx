"use client";

import { useEffect } from "react";

/** Registers the service worker, which holds the offline page. */
export function ServiceWorker() {
  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js");
  }, []);
  return null;
}
