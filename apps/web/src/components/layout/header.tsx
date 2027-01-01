import Link from "next/link";

import { ChatLauncher } from "@/components/chat/chat-launcher";
import { Logo } from "@/components/logo";
import { FollowCta } from "@/components/layout/follow-cta";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { NavLink } from "@/components/layout/nav-link";
import { INSTALL_LINK, navLinks } from "@/components/layout/nav-links";
import { ThemeToggle } from "@/components/theme-toggle";
import { chat } from "@/content/chat";
import { setTheme } from "@/lib/actions/theme";
import { isBibleEnabled } from "@/lib/bible/flag";
import { isChatEnabled } from "@/lib/chat/flag";
import { pushControl } from "@/lib/push/server-control";
import { isStudiesEnabled } from "@/lib/studies/flag";
import { isVideosEnabled } from "@/lib/videos/flag";

export function Header() {
  const studies = isStudiesEnabled();
  const links = navLinks(isBibleEnabled(), isVideosEnabled(), studies);
  // With Bible study there are nine links, too many for 1024px: the menu stays until xl. The second
  // condition is the header's width in rem, so a reader with a larger font keeps the menu.
  const fit = studies
    ? {
        row: "xl:@min-[75rem]:flex",
        bar: "xl:@min-[75rem]:block",
        menu: "xl:@min-[75rem]:hidden",
        follow: "xl:@min-[75rem]:ml-0" as const,
      }
    : {
        row: "lg:@min-[60rem]:flex",
        bar: "lg:@min-[60rem]:block",
        menu: "lg:@min-[60rem]:hidden",
        follow: "lg:@min-[60rem]:ml-0" as const,
      };
  const chatEnabled = isChatEnabled();
  return (
    <header className="@container sticky top-0 z-40 border-b border-line bg-bg pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-[1120px] items-center gap-2 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] py-3 min-[420px]:gap-3 min-[520px]:gap-5 lg:gap-4 xl:gap-5">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2.5 whitespace-nowrap @max-[23.4375rem]:whitespace-normal @max-[23.4375rem]:min-w-0 @max-[23.4375rem]:leading-tight font-display text-[.875rem] font-bold uppercase tracking-[.06em] text-ink min-[420px]:text-[1.1rem] min-[420px]:tracking-[.12em]"
        >
          <Logo className="size-10 flex-none" />
          {/* Too narrow for the words at this font size: the logo stands for them. */}
          <span className="@max-[17rem]:sr-only">Word on the Water</span>
        </Link>
        <nav
          aria-label="Main"
          className={`ml-auto hidden gap-3 whitespace-nowrap font-ui text-[15px] ${fit.row} xl:gap-[22px]`}
        >
          {links.map((link) => (
            <NavLink
              key={link.label}
              href={link.href}
              match={link.match}
              prefetch={link.prefetch}
              className="inline-flex min-h-11 items-center font-medium text-ink hover:text-accent-ink"
            >
              {link.label}
            </NavLink>
          ))}
          {chatEnabled && (
            <ChatLauncher className="inline-flex min-h-11 items-center font-medium text-ink hover:text-accent-ink" />
          )}
        </nav>
        <FollowCta rowFrom={fit.follow} />
        <div className={`hidden text-ink ${fit.bar}`}>
          <ThemeToggle saveTheme={setTheme} />
        </div>
        <MobileMenu
          links={[...links, INSTALL_LINK]}
          hideAt={fit.menu}
          chat={chatEnabled}
          themeToggle={<ThemeToggle saveTheme={setTheme} />}
          push={pushControl()}
        />
      </div>
      <noscript>
        <nav
          aria-label="Main"
          className={`flex flex-wrap gap-x-5 border-t border-line pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] font-ui text-[15px] ${fit.menu}`}
        >
          {links.map((link) => (
            <NavLink
              key={link.label}
              href={link.href}
              className="inline-flex min-h-11 items-center font-medium text-ink"
            >
              {link.label}
            </NavLink>
          ))}
          {chatEnabled && (
            <a
              href={`mailto:${chat.mail}`}
              className="inline-flex min-h-11 items-center font-medium text-ink"
            >
              {chat.title}
            </a>
          )}
        </nav>
      </noscript>
    </header>
  );
}
