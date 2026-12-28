"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import { install } from "@/content/install";
import { hideForGood, hideForVisit, isHidden, isInAppBrowser, isIos } from "@/lib/install/notice";
import { isSessionPath, isStudyHome } from "@/lib/studies/session-path";

import { Steps } from "./steps";

/** Chrome's offer to install the site. */
export type InstallOffer = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const button = "min-h-11 rounded-sm px-4 font-ui text-[15px] font-semibold";

/** The banner above the bottom bar. It shows only where the site can actually be added. */
export default function InstallBanner({ offer }: { offer: InstallOffer | null }) {
  const pathname = usePathname();
  // This component only ever renders in the browser, so storage can be read straight away.
  const [closed, setClosed] = useState(() => isHidden(localStorage, sessionStorage));
  const [steps, setSteps] = useState(false);
  const { userAgent, maxTouchPoints } = navigator;
  const ios = isIos(userAgent, maxTouchPoints);

  // Not on a study session either: its controls are where the banner would sit. A study's home has
  // its own card on iPhone and iPad.
  const elsewhere =
    pathname === "/install" || isSessionPath(pathname) || (ios && isStudyHome(pathname));
  if (closed || elsewhere || isInAppBrowser(userAgent) || (!ios && !offer)) return null;

  function close(remember: () => void) {
    remember();
    setClosed(true);
  }

  async function add(found: InstallOffer) {
    await found.prompt();
    const { outcome } = await found.userChoice;
    close(() =>
      outcome === "accepted" ? hideForGood(localStorage) : hideForVisit(sessionStorage),
    );
  }

  return (
    <aside
      aria-label={install.title}
      className="fixed inset-x-3 bottom-[max(.875rem,env(safe-area-inset-bottom))] z-20 mx-auto max-w-[440px] rounded-md border border-line bg-surface p-3 text-ink shadow-menu lg:hidden [body:has([data-bottom-nav],[data-chapter-nav])_&]:bottom-[calc(4.5rem+max(.875rem,env(safe-area-inset-bottom)))]"
    >
      <div className="flex items-start gap-3">
        <p className="flex-1 font-ui">
          <strong className="block font-semibold">{install.title}</strong>
          <span className="text-[14px] text-muted">{install.line}</span>
        </p>
        <button
          type="button"
          aria-label={install.close}
          onClick={() => close(() => hideForVisit(sessionStorage))}
          className="-mr-1 -mt-1 size-11 flex-none text-2xl leading-none text-muted"
        >
          ×
        </button>
      </div>
      {steps && (
        <div className="mt-2 font-ui text-[15px]">
          <Steps steps={install.iosSteps} />
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {offer ? (
          <button
            type="button"
            onClick={() => add(offer)}
            className={`${button} bg-accent-ink text-bg`}
          >
            {install.add}
          </button>
        ) : (
          !steps && (
            <button
              type="button"
              onClick={() => setSteps(true)}
              className={`${button} bg-accent-ink text-bg`}
            >
              {install.how}
            </button>
          )
        )}
        <button
          type="button"
          onClick={() => close(() => hideForGood(localStorage))}
          className={`${button} text-muted underline`}
        >
          {install.added}
        </button>
      </div>
    </aside>
  );
}
