# Spec: Web Push
Source: intent.md   Status: draft   Skills applied: [none]

## Requirements
- R1: A visitor can turn notifications on and off from `/thank-you`, a devotional's end and the menu.
- R2: Subscribe is idempotent with an unchanging response; unsubscribe always answers 204; both are rate limited.
- R3: Only allow-listed HTTPS push hosts are accepted and called, with no redirects or private addresses.
- R4: A send goes once per devotional, resumes after interruption, and deletes subscriptions on 404 or 410.
- R5: The command has a dry run; automatic sending is off unless `PUSH_AUTO_SEND=1`.
- R6: With `WEB_PUSH_ENABLED` unset the button is hidden and the API answers 503.
- R7: No endpoint, key or payload is logged.
- R8: A tap opens only a path on this site.

## Design
[web_push.md](../../docs/web_push.md) sections 3 to 9.

## How each constraint is met
| Constraint | Met by |
|---|---|
| Anonymous | No link to subscriber or email |
| Opt-in only | R1 |
| Manual first | R5 |

## Open questions from the intent
Both still open.

## Areas of concern
- The server calls a URL the visitor supplied: SSRF (owner: Hendrik)
- Changing the VAPID key loses every subscription (owner: Hendrik)
