# Intent: Prayer crew
Author: Hendrik Oosthuizen   Date: 2026-12-28   Status: draft

## Problem
People have no private way to share prayer requests with a few people they trust.

## Proposed outcome
A signed-in user creates a crew, invites people by link or email, and shares each request with the members they choose.

## Affected users and systems
Signed-in adults and invited people; `apps/web`, `apps/api`, the database, Postmark, a new `support@` address.

## Constraints
- Depends on 002 (sign-in).
- Request text is encrypted, has no admin view, and never appears in logs, analytics or email.
- A share counts only while author and recipient share a crew.
- 5 crews per user, 12 members per crew.

## Out of scope
Notifications, comments, public requests, admin view, attachments, crew chat. The public prayer form is 005.

## Open questions
None recorded as open. Age and privacy wording still needs qualified review.

## Source
[prayer_crew.md](../../docs/prayer_crew.md), [prayer_crew_checklist.md](../../docs/prayer_crew_checklist.md), [ADR 0012](../../docs/adr/0012-prayer-crews.md), [mockups](../../docs/design/prayer-crew/prayer_crew_design.html).
