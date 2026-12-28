# Spec: Prayer and contact forms
Source: intent.md   Status: draft   Skills applied: [none]

## Requirements
- R1: `POST /v1/prayer-requests` accepts up to 2,000 characters, optional first name and email, and two consent flags; 202.
- R2: The body is stored with AES-256-GCM and a `key_id`; rotation keeps old rows readable.
- R3: The prayer email holds the text only when consent is ticked.
- R4: `POST /v1/contact` accepts name, email, subject and message with limits; 202; notifies `hello@`.
- R5: Both have Turnstile, honeypot, rate limits (prayer 3 an hour per IP) and idempotency.
- R6: `delete_after` is 90 days (prayer) and 12 months (contact), enforced by retention.
- R7: No message text in logs, Sentry or analytics.
- R8: Forms have visible labels, `aria-live` errors and work at 375px; menu and footer prayer links return.
- R9: `prayer@` and the privacy sections are on the site again.

## Design
[PLAN.md](../../docs/PLAN.md) 1.4 and 1.5; [ADR 0006](../../docs/adr/0006-prayer-encryption.md).

## How each constraint is met
| Constraint | Met by |
|---|---|
| Privacy and retention | R2, R6, R7 |
| Abuse | R5 |

## Open questions from the intent
Both still open.

## Areas of concern
- Special-category data (owner: Hendrik)
- Forwarded mail can land in spam (owner: Hendrik)
- Turnstile needs JavaScript, while PLAN 1.5 asks for the contact form to work without it (owner: Hendrik)
