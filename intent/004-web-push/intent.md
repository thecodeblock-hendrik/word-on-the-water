# Intent: Web Push for the weekly devotional
Author: Hendrik Oosthuizen   Date: 2026-12-28   Status: draft

## Problem
The only way to hear that a devotional is out is email or visiting the site.

## Proposed outcome
People who opt in get one short notification a week that opens the new devotional, from our own code at no cost.

## Affected users and systems
Visitors (iPhone only from an installed app); `apps/web`, `apps/api`, the database, browser push services.

## Constraints
- Anonymous subscriptions, not linked to email; keys encrypted at rest.
- Asked only after a tap, never on page load or the landing hero.
- Manual send for the first month.

## Out of scope
Other messages, per-person timing, accounts, native app.

## Open questions
- Notification wording: title and summary, or new front matter fields?
- Offline fallback page in the same service worker now or later (see 008)?

## Source
[web_push.md](../../docs/web_push.md), [ADR 0011](../../docs/adr/0011-web-push.md) (proposed).
