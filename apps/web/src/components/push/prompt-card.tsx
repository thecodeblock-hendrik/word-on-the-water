"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import { NotifyControl, type PushState } from "@/components/push/notify-control";
import { install } from "@/content/install";
import { push } from "@/content/push";
import { isPutOff, putOff } from "@/lib/push/card";
import type { PushControl } from "@/lib/push/control";
import { isSessionPath } from "@/lib/studies/session-path";

/** The installed app's invitation, above the bottom bar. It shows only while they are off. */
export default function PromptCard(control: PushControl) {
  const pathname = usePathname();
  // This component only ever renders in the browser, so storage can be read straight away.
  const [closed, setClosed] = useState(() => isPutOff(localStorage));
  const [state, setState] = useState<PushState>();

  // The notifications page asks already, and a study session has its controls down there.
  if (closed || pathname === "/notifications" || isSessionPath(pathname)) return null;

  function close() {
    putOff(localStorage);
    setClosed(true);
  }

  return (
    <aside
      aria-label={push.turnOn}
      hidden={state !== "off"}
      className="fixed inset-x-3 bottom-[max(.875rem,env(safe-area-inset-bottom))] z-20 mx-auto max-w-[440px] rounded-md border border-line bg-surface p-3 text-ink shadow-menu [body:has([data-bottom-nav],[data-chapter-nav])_&]:bottom-[calc(4.5rem+max(.875rem,env(safe-area-inset-bottom)))]"
    >
      <div className="flex items-start gap-3">
        <strong className="flex-1 font-ui font-semibold">{push.turnOn}</strong>
        <button
          type="button"
          aria-label={install.close}
          onClick={close}
          className="-mt-2 -mr-1 size-11 flex-none text-2xl leading-none text-muted"
        >
          ×
        </button>
      </div>
      <NotifyControl
        {...control}
        source="card"
        onState={setState}
        aside={
          <button
            type="button"
            onClick={close}
            className="min-h-11 px-1 font-ui text-[15px] font-semibold text-muted underline"
          >
            {push.notNow}
          </button>
        }
      />
    </aside>
  );
}
