# Plan: Passwordless sign-in (from intent.md 2026-12-28)
Status: draft

The task-by-task checklist is [login_plan.md](../../docs/login_plan.md) "Build steps" (L0 to L8).

## Files that change
`apps/api`: models, one migration, `services/auth.py`, auth router and schemas, email template, retention job. `apps/web`: `/prayer`, `/signin`, `/signin/verify`, `/prayer/account`, Server Actions, cookie helpers, navigation. Docs: privacy, threat model, runbooks, `.env.example`.

## Order of work
1. Prerequisites and the secret-link spike (L0).
2. Tables (L1).
3. Auth service (L2).
4. Endpoints (L3).
5. Sign-in email (L4).
6. Web pages (L5).
7. Navigation (L6).
8. End to end tests (L7).
9. Docs and release with the flag off (L8).

## Risks
- The riskiest area of the project: take small steps.
- One PR for the whole feature (decided 2026-12-28), so review it in commit-sized steps.
- `migrate.yml` does not exist yet; the production migration is run by hand.

## Proof
- [ ] R1: endpoint tests for identical responses, validation and rate limits
- [ ] R2: service tests for expiry and single use; Mailpit integration test
- [ ] R3: e2e opening a link twice without pressing the button
- [ ] R4: tests for another browser and a sixth try
- [ ] R5: service and e2e tests for the age box
- [ ] R6: expiry, replay and fixation tests
- [ ] R7: endpoint and e2e tests
- [ ] R8: redirect tests with outside addresses
- [ ] R9: log and Sentry capture test
- [ ] R10: navigation tests with the flag off
