# Spec: Passwordless sign-in
Source: intent.md   Status: draft   Skills applied: [none]

## Requirements
- R1: Requesting a link always answers 202 with the same body, with Turnstile, honeypot, minimum time, idempotency and rate limits per IP and per address.
- R2: The email holds a link and a 6-digit code, valid 15 minutes; using one ends both.
- R3: Opening the link changes nothing; only the Sign in button uses it.
- R4: The code works only in the asking browser and stops after five wrong tries.
- R5: An account is created only with a first name and a ticked "18 or older" box, with the time stored.
- R6: Sessions are stored hashed, new on each sign-in, end after 30 days idle and 90 days at most.
- R7: A user can sign out, sign out everywhere, edit their first name and delete the account.
- R8: After sign-in the person returns only to a path on this site.
- R9: No address, token or code reaches logs, Sentry or analytics.
- R10: With `CREW_ENABLED` off, nothing about sign-in appears in navigation.

## Design
Option A in [login_plan.md](../../docs/login_plan.md): data, `/v1/auth/*` endpoints, pages and security checklist.

## How each constraint is met
| Constraint | Met by |
|---|---|
| No passwords, verified email | R2, R3 |
| No enumeration | R1 |
| Session rules | R6 |
| 18 and over | R5 |

## Open questions from the intent
Token placement: settled by spike L0.5.

## Areas of concern
- DMARC is `p=reject`, so Postmark must sign with DKIM before any mail arrives (owner: Hendrik)
- Age wording needs qualified review (owner: Hendrik)
