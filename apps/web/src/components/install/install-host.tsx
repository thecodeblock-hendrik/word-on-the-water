"use client";

import { lazy, Suspense, useEffect, useState } from "react";

import type { PushControl } from "@/lib/push/control";

import type { InstallOffer } from "./install-banner";

// Fetched only once the reader has scrolled, so the landing page does not carry them.
const InstallBanner = lazy(() => import("./install-banner"));
const PromptCard = lazy(() => import("@/components/push/prompt-card"));

/**
 * Once the reader scrolls: a phone or tablet browser is offered "Add to Home Screen", and the
 * installed app is asked about notifications.
 */
export function InstallHost({ push }: { push?: PushControl }) {
  const [offer, setOffer] = useState<InstallOffer | null>(null);
  const [reader, setReader] = useState<"app" | "tab">();
  const asks = Boolean(push);
  useEffect(() => {
    const app = matchMedia("(display-mode: standalone)").matches;
    if (app ? !asks : matchMedia("(min-width: 1024px)").matches) return;
    const keep = (event: Event) => {
      event.preventDefault();
      setOffer(event as InstallOffer);
    };
    const wait = () => scrollY > 200 && setReader(app ? "app" : "tab");
    addEventListener("beforeinstallprompt", keep);
    addEventListener("scroll", wait, { passive: true });
    // A reopened page can already be scrolled, with no scroll event to say so.
    const first = requestAnimationFrame(wait);
    return () => {
      cancelAnimationFrame(first);
      removeEventListener("beforeinstallprompt", keep);
      removeEventListener("scroll", wait);
    };
  }, [asks]);
  if (!reader) return null;
  return (
    <Suspense>
      {reader === "app" && push ? <PromptCard {...push} /> : <InstallBanner offer={offer} />}
    </Suspense>
  );
}
