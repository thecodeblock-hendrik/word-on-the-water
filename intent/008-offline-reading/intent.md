# Intent: Offline reading
Author: Hendrik Oosthuizen   Date: 2026-12-28   Status: draft

## Problem
The installed app shows nothing without a connection.

## Proposed outcome
Recent devotionals and the last Bible chapters read offline, with a fallback page.

## Affected users and systems
Phone readers; a service worker in the web app.

## Constraints
One service worker shared with Web Push (004). The ESV cannot be cached without a Crossway licence.

## Out of scope
Full offline Bible, offline chat.

## Open questions
Build with 004 or in Phase 3?

## Source
[post_launch.md](../../docs/post_launch.md) section 8, [PWA_checklist.md](../../docs/archive/PWA_checklist.md).
