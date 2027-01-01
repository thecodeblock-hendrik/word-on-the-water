"use client";

import { NotifyControl } from "@/components/push/notify-control";
import type { PushControl } from "@/lib/push/control";

/** The control as the menu shows it: its settings live here, out of the landing page's code. */
export default function MenuNotify(control: PushControl) {
  return (
    <NotifyControl
      {...control}
      source="menu"
      className="mt-3 border-t border-line pt-3.5 text-ink"
    />
  );
}
