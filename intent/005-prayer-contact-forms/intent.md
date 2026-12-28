# Intent: Public prayer request and contact forms
Author: Hendrik Oosthuizen   Date: 2026-12-28   Status: draft

## Problem
A visitor can only reach the ministry through a mail link to `hello@`; there is no private way to ask for prayer.

## Proposed outcome
Two clearly separate forms: prayer requests reach `prayer@`, messages reach `hello@`. No account needed.

## Affected users and systems
Any visitor; `apps/web`, `apps/api`, Postmark, the existing `prayer_requests` and `contact_messages` tables (no endpoints or forms yet).

## Constraints
- Prayer text encrypted, never logged; kept 90 days, contact messages 12 months.
- Turnstile, honeypot, rate limits.

## Out of scope
Crews (003), an admin view (006).

## Open questions
- Default for the prayer email: full text only with consent, otherwise "a new request is waiting"?
- Sign the Neon data processing agreement before storing requests?

## Source
[PLAN.md](../../docs/PLAN.md) 1.4 and 1.5, [post_launch.md](../../docs/post_launch.md) section 5.
