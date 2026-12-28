# Intent: Bible study ("Who Then Is This?", Mark)
Author: Hendrik Oosthuizen   Date: 2026-12-28   Status: accepted

## Problem
The site has devotionals and a Bible reader, but no way to work through a book of the Bible over several sessions.

## Proposed outcome
A reader on a phone starts session 1, answers or skips, finishes, returns days later, sees the tick and their answers, and can download a group guide. No answer ever leaves the device. All 17 sessions at once, targeted for Saturday 2 January 2027.

## Affected users and systems
Individual readers and group leaders, in a browser or the installed app (PWA). `apps/web` only (content, pages, PDFs). No API or database change.

## Constraints
- No login; answers stay on the device.
- ESV limits and notice on session pages and guides.
- Landing page JavaScript budget, nonce CSP, WCAG 2.2 AA.
- Hidden behind `STUDIES_ENABLED` until release.

## Out of scope
Accounts and sync, crew mode, audio, reminders, offline use, a "My log" page.

## Open questions
None. Decided 2026-12-28:
- The release stays 2 January 2027, although all 17 sessions still need review and ESV quote checks first.
- The quotes stay ESV when the ESV reader is off; the "Read It" link falls back to the BSB.

## Source
[plan.md](plan.md), drafts in [word-on-the-water-mark-study](../../docs/word-on-the-water-mark-study/).
