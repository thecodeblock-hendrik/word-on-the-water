# Intent: Passwordless sign-in
Author: Hendrik Oosthuizen   Date: 2026-12-28   Status: draft

## Problem
The site has no accounts, so nothing private can be offered. The prayer crew (003) needs them.

## Proposed outcome
A person proves their email address with a link or a 6-digit code, gets a session, and can sign out everywhere or delete their account.

## Affected users and systems
Adults who want the private area; `apps/web`, `apps/api`, the database, Postmark, Squarespace DNS.

## Constraints
- No passwords. Verified email is the identity. 18 and over.
- Same answer whether or not an account exists.
- `__Host-` cookie, 30 days idle, 90 days at most; browser never calls the API directly.
- Separate from the Kit newsletter.

## Out of scope
Google, passkeys, the sign-in sheet, roles and admin login, crews and prayer requests.

## Open questions
- How do link tokens stay out of Vercel logs, analytics and Sentry? (spike before any code)

## Source
[login_plan.md](../../docs/login_plan.md), [ADR 0012](../../docs/adr/0012-prayer-crews.md), mockups [login.html](../../docs/design/sign-in/login.html).
