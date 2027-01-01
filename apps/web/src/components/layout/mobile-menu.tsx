"use client";

import { Dialog } from "radix-ui";
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { ChatLauncher } from "@/components/chat/chat-launcher";

import { NavLink } from "@/components/layout/nav-link";
import type { NavItem } from "@/components/layout/nav-links";
import type { PushControl } from "@/lib/push/control";
import { watchUnread } from "@/lib/push/unread";

// Fetched only when the menu is first opened, so the landing page does not carry it.
const MenuNotify = lazy(() => import("@/components/push/menu-notify"));
const MenuNotices = lazy(() => import("@/components/push/menu-notices"));

const subscribe = () => () => {};

/** False on the server and during hydration, true afterwards. */
function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

/**
 * Menu for small screens: `hideAt` is the class that hides it once the header row fits. Non-modal, so the button stays usable and toggles it.
 * Esc, the button or choosing a link or switching the theme closes it, and focus returns to the button.
 * It scrolls when the screen is too short for it (a phone on its side).
 * The theme toggle sits at the foot of the panel, because the header bar has no room for it here.
 */
export function MobileMenu({
  links,
  chat = false,
  themeToggle,
  hideAt,
  push,
}: {
  links: readonly NavItem[];
  /** Add Ask the Word after the links. */
  chat?: boolean;
  themeToggle: ReactNode;
  hideAt: string;
  push?: PushControl;
}) {
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const notices = Boolean(push);
  useEffect(() => (notices ? watchUnread() : undefined), [notices]);
  return (
    <Dialog.Root modal={false} open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        ref={trigger}
        aria-label="Menu"
        className={`relative inline-flex size-11 flex-none items-center justify-center rounded-sm border-[1.5px] border-line text-ink ${hideAt} ${hydrated ? "" : "invisible"}`}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5">
          <path
            d="M2 5h16M2 10h16M2 15h16"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
        {push && (
          <span
            data-testid="unread-dot"
            className="absolute top-1.5 right-1.5 hidden size-2.5 rounded-full bg-accent [html[data-unread]_&]:block"
          />
        )}
      </Dialog.Trigger>
      <Dialog.Content
        data-testid="mobile-menu"
        aria-describedby={undefined}
        // Focus still goes back to the Menu button, but without scrolling: that scroll cancelled the
        // smooth scroll to the top that the About link had just started.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          trigger.current?.focus({ preventScroll: true });
        }}
        className={`absolute inset-x-0 top-full max-h-[calc(100dvh-4.5rem-env(safe-area-inset-top))] animate-menu-in overflow-y-auto overscroll-contain border-b border-line bg-bg px-4 pb-4 pt-2 shadow-menu ${hideAt}`}
      >
        <Dialog.Title className="sr-only">Menu</Dialog.Title>
        <nav aria-label="Main menu" className="grid">
          {links.map((link) => (
            <Dialog.Close key={link.label} asChild>
              <NavLink
                href={link.href}
                match={link.match}
                prefetch={link.prefetch}
                className="border-b border-line py-3.5 font-ui text-[17px] font-medium text-ink aria-[current=page]:border-l-4 aria-[current=page]:border-l-accent aria-[current=page]:bg-surface aria-[current=page]:pl-3"
              >
                {link.label}
              </NavLink>
            </Dialog.Close>
          ))}
          {push && (
            <Suspense>
              <MenuNotices onNavigate={() => setOpen(false)} />
            </Suspense>
          )}
          {chat && (
            <ChatLauncher
              returnFocusTo={trigger}
              onActivate={() => setOpen(false)}
              className="border-b border-line py-3.5 font-ui text-[17px] font-medium text-ink"
            />
          )}
        </nav>
        <div
          onClick={() => setOpen(false)}
          className="flex items-center justify-between pt-3 font-ui text-[17px] font-medium text-ink"
        >
          <span>Theme</span>
          {themeToggle}
        </div>
        {push && (
          <div onClick={(event) => (event.target as Element).closest("a") && setOpen(false)}>
            <Suspense>
              <MenuNotify {...push} />
            </Suspense>
          </div>
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}
