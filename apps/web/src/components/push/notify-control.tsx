"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Button, buttonClasses } from "@/components/ui/button";
import { push } from "@/content/push";
import { isIos } from "@/lib/install/notice";
import type { PushControl } from "@/lib/push/control";

/** Every copy of the control on a page hears when one of them changes the subscription. */
const CHANGED = "push-changed";

export type PushState = "ios" | "blocked" | "off" | "on";

type Props = PushControl & {
  source: "thank_you" | "devotional" | "menu" | "notifications" | "card";
  className?: string;
  /** Told how things stand, once that is known and on every change. */
  onState?: (state?: PushState) => void;
  /** Leave the question out once they are on. */
  quietWhenOn?: boolean;
  /** Shown beside the button. */
  aside?: ReactNode;
};

/**
 * The notification question and its one on/off button. Renders nothing until the browser has said
 * what it can do, and nothing where push is not supported.
 */
export function NotifyControl({
  publicKey,
  save,
  remove,
  source,
  className = "",
  onState,
  aside,
  quietWhenOn,
}: Props) {
  const [state, setState] = useState<PushState>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // Kept so the tap can subscribe at once: Safari only prompts straight from a tap.
  const manager = useRef<PushManager>(null);

  useEffect(() => {
    async function read() {
      const standalone = matchMedia("(display-mode: standalone)").matches;
      if (isIos(navigator.userAgent, navigator.maxTouchPoints) && !standalone) {
        return setState("ios");
      }
      if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) {
        return;
      }
      if (Notification.permission === "denied") return setState("blocked");
      manager.current = (await navigator.serviceWorker.ready).pushManager;
      const subscribed = await manager.current.getSubscription();
      setState(subscribed && Notification.permission === "granted" ? "on" : "off");
    }
    read();
    addEventListener(CHANGED, read);
    return () => removeEventListener(CHANGED, read);
  }, []);

  useEffect(() => onState?.(state), [state, onState]);

  /** False when the subscription could not be saved. */
  async function turnOn(pushManager: PushManager) {
    let subscription: PushSubscription;
    try {
      subscription = await pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: publicKey,
      });
    } catch {
      // Refused or dismissed is the visitor's answer; only a failure after "allow" is an error.
      return Notification.permission !== "granted";
    }
    const saved = await save(subscription.toJSON(), source).catch(() => false);
    if (!saved) await subscription.unsubscribe();
    return saved;
  }

  async function turnOff(pushManager: PushManager) {
    const subscription = await pushManager.getSubscription();
    if (!subscription) return true;
    await subscription.unsubscribe();
    // If this fails, the next send finds the address gone and deletes it.
    await remove(subscription.endpoint).catch(() => {});
    return true;
  }

  async function toggle() {
    if (!manager.current) return;
    setBusy(true);
    setFailed(false);
    const done = await (state === "on" ? turnOff : turnOn)(manager.current);
    setFailed(!done);
    setBusy(false);
    dispatchEvent(new Event(CHANGED));
  }

  if (!state) return null;
  if (state === "ios" || state === "blocked") {
    return (
      <div className={`grid justify-items-start gap-3 font-ui text-[15px] ${className}`}>
        <p className="max-w-[46ch]">{push[state]}</p>
        {state === "ios" && (
          <Link href="/install" className={buttonClasses("outline")}>
            {push.showHow}
          </Link>
        )}
      </div>
    );
  }
  return (
    <div className={`grid justify-items-start gap-3 font-ui text-[15px] ${className}`}>
      {!(quietWhenOn && state === "on") && <p className="max-w-[46ch]">{push.question}</p>}
      <p role="status" className="font-semibold empty:hidden">
        {state === "on" && push.on}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant={state === "on" ? "outline" : "primary"} busy={busy} onClick={toggle}>
          {state === "on" ? push.turnOff : push.turnOn}
        </Button>
        {aside}
      </div>
      {failed && <p role="alert">{push.failed}</p>}
    </div>
  );
}
