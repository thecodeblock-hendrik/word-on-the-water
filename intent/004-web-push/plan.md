# Plan: Web Push (from intent.md 2026-12-28)
Status: draft

The checklist is [web_push.md](../../docs/web_push.md) section 11 (W0 to W9).

## Files that change
`apps/api`: models, migration, endpoints, send job, retention. `apps/web`: `public/sw.js`, `NotifyButton`, cron route, send command. Docs: privacy, threat model, runbook.

## Order of work
1. Spike the sending library on Vercel; accept ADR 0011 (W1).
2. Data (W2).
3. Subscribe API (W3).
4. Sending (W4).
5. Service worker and client (W5, W6).
6. Trigger (W7).
7. Docs and proof on real devices (W8, W9).

## Risks
- The library may not fit the Vercel Python function.
- One PR for the whole feature (decided 2026-12-28), so review it in commit-sized steps.

## Proof
- [ ] R1: e2e for the button states
- [ ] R2: integration tests
- [ ] R3: unit tests with attack addresses
- [ ] R4: send tests against a local fake push service
- [ ] R5: command and cron tests
- [ ] R6: flag-off tests
- [ ] R7: log capture test
- [ ] R8: service worker click test
