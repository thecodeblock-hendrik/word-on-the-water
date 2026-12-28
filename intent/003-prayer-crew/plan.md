# Plan: Prayer crew (from intent.md 2026-12-28)
Status: draft

The task-by-task checklist is [prayer_crew_checklist.md](../../docs/prayer_crew_checklist.md). Its slice A is feature 002; this plan covers slices B to D.

## Files that change
`apps/api`: `core/crypto.py`, models, migrations, services, routers, schemas, retention job. `apps/web`: `/prayer/*`, `/invite/[token]`, badge and navigation. Docs: privacy, threat model, runbooks, ADR 0012 status.

## Order of work
1. Encryption (checklist A1; not part of 002's plan).
2. Crews and invites (slice B).
3. Requests and sharing (slice C).
4. Compliance, docs and switching the flag on (slice D).

## Risks
- Access checks must live in one service function.
- One PR for the whole feature (decided 2026-12-28), so review it in commit-sized steps.

## Proof
- [ ] R1: crew service and e2e tests
- [ ] R2: invite limit, expiry and owner-only tests
- [ ] R3: wrong-account and open-without-press tests
- [ ] R4: leave and remove tests
- [ ] R5: encryption round trip and tamper tests
- [ ] R6: "someone else's request" test on every endpoint
- [ ] R7: share deletion tests, including concurrent removal
- [ ] R8: author-only tests
- [ ] R9: count, unread and no-name-leak tests
- [ ] R10: report email content test
- [ ] R11: a test that fails when a new table is not covered by deletion
- [ ] R12: flag-off tests
