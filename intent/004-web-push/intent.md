# Intent: Web Push notifications
Author: Hendrik Oosthuizen   Date: 2026-12-30   Status: accepted (additions accepted 2027-01-01), and the icon count the same day

## Problem
The focus is now the devotional on the installed app, web and desktop, but the only way to hear about anything new is email, Instagram or visiting the site.

## Proposed outcome
People who opt in get short notifications, from our own code at no cost, about:
- a Friday reminder of the coming devotion, in the current series or a new one
- new features on the app
- new reels and new posts on Instagram

A tap opens a page on this site.

The installed app shows our own "You're offline" page, not the browser's error, when there is no connection.

### Added 2027-01-01, after trying it on a preview
The question was too easy to miss, and a notification was gone once it was swiped away.
- The installed app invites people to turn notifications on, with a card they can put off.
- The question sits where it is seen without scrolling, and iPhone visitors are shown the steps to add the site.
- A notifications section lists the notifications received, where they can be opened, marked as read and deleted.
- The app's icon shows how many are unread, as a native app's does, where the device allows it.

## Affected users and systems
Visitors on web, desktop and the installed app (iPhone and iPad only from the installed app); `apps/web`, `apps/api`, the database, browser push services.

## Constraints
- Anonymous subscriptions, not linked to email; keys encrypted at rest.
- Asked only after a tap, never on page load or the landing hero.
- The question is "Would you like to hear from Word on the Water? We'll send you a few short notifications.", with one on/off switch for everything. The privacy page lists what is sent.
- Every notification is typed and sent by hand.
- At most 10 notifications a week.
- The Friday reminder is the only devotion notification; none on Saturday.
- Added 2027-01-01: the card appears only in the installed app, never in a browser tab.
- Added 2027-01-01: the list and what was read or deleted stay on the device; none of it reaches us.

## Out of scope
Automatic sending (later), choosing kinds of notification, opening Instagram from a notification, per-person timing, accounts, native app, reading new posts from Instagram, offline reading (008), and (added 2027-01-01) keeping the list in step between devices, and notifications from before turning them on. (A count on the app icon was listed here; moved into scope 2027-01-01.)

## Open questions
None.

## Source
[web_push.md](../../docs/web_push.md), [ADR 0011](../../docs/adr/0011-web-push.md) (proposed). Both still describe the earlier devotional-only scope.
