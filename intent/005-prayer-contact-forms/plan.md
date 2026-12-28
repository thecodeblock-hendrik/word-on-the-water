# Plan: Prayer and contact forms (from intent.md 2026-12-28)
Status: draft

## Files that change
`apps/api`: `core/crypto.py` (shared with 003), schemas, services, routers, outbox templates, retention. `apps/web`: forms, Server Actions, nav and footer links, `privacy.ts`. Docs: privacy, threat model, rotate-secrets.

## Order of work
1. Postmark and DNS (shared with 002).
2. Encryption.
3. Prayer endpoint and email.
4. Contact endpoint and email.
5. Web forms and links.
6. Privacy, threat model, Firewall rules, smoke test on the live domain.

## Risks
- Whichever of 002, 003 and 005 is built first creates Postmark setup and encryption; the others reuse them.

## Proof
- [ ] R1: endpoint tests
- [ ] R2: round trip, wrong key and rotation tests
- [ ] R3: consent branch tests
- [ ] R4: endpoint tests
- [ ] R5: rate limit and bot tests
- [ ] R6: retention tests
- [ ] R7: log capture tests
- [ ] R8: component, e2e and axe tests
- [ ] R9: content tests
