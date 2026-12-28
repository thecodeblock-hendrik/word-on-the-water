# Spec: Prayer crew
Source: intent.md   Status: draft   Skills applied: [none]

## Requirements
- R1: A user creates, renames and deletes crews; the creator owns it and can hand it over.
- R2: Only the owner invites: a single-use link valid 7 days, or an email; at most 10 pending per crew.
- R3: An emailed invite works only for that address; opening an invite changes nothing and shows only crew name and inviter's first name.
- R4: Members can leave; owners can remove members.
- R5: A request (up to 2,000 characters, optional title) is encrypted at the application layer.
- R6: Only the author and chosen recipients with a crew in common can read it, checked on every read.
- R7: When two people stop sharing any crew, their shares and taps are deleted in the same transaction.
- R8: The author can edit, change recipients, mark answered and delete.
- R9: "I prayed" shows the author a count only; unread requests and invites show a badge; no read receipts.
- R10: Report a problem emails `support@` with crew name and request id, never the text.
- R11: Deleting an account removes all its data.
- R12: Everything is hidden while `CREW_ENABLED` is off.

## Design
[prayer_crew.md](../../docs/prayer_crew.md): navigation, screens, data model, security. ADR 0006 for encryption.

## How each constraint is met
| Constraint | Met by |
|---|---|
| Private and encrypted | R5, R6 |
| Shares end with the crew | R7 |
| Limits | R1, R2 |
| Hidden until ready | R12 |

## Open questions from the intent
None.

## Areas of concern
- Highest sensitivity data on the site; encryption is not end to end and must not be described as such (owner: Hendrik)
- Losing the encryption key loses every request (owner: Hendrik)
- Postmark free tier limits invites and sign-ins (owner: Hendrik)
