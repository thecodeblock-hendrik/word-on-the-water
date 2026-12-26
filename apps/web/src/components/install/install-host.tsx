"use client";

import { lazy, Suspense, useEffect, useState } from "react";

import type { InstallOffer } from "./install-banner";

// Fetched only once the reader has scrolled, so the landing page does not carry it.
const InstallBanner = lazy(() => import("./install-banner"));

/** Listens for the browser's install offer and for scrolling; phones and tablets only. */
export function InstallHost() {
  const [offer, setOffer] = useState<InstallOffer | null>(null);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (matchMedia("(display-mode: standalone), (min-width: 1024px)").matches) return;
    const keep = (event: Event) => {
      event.preventDefault();
      setOffer(event as InstallOffer);
    };
    const wait = () => scrollY > 200 && setScrolled(true);
    addEventListener("beforeinstallprompt", keep);
    addEventListener("scroll", wait, { passive: true });
    // A reopened page can already be scrolled, with no scroll event to say so.
    const first = requestAnimationFrame(wait);
    return () => {
      cancelAnimationFrame(first);
      removeEventListener("beforeinstallprompt", keep);
      removeEventListener("scroll", wait);
    };
  }, []);
  if (!scrolled) return null;
  return (
    <Suspense>
      <InstallBanner offer={offer} />
    </Suspense>
  );
}
