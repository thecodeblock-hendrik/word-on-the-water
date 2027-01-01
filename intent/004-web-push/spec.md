# Spec: Web Push
Source: intent.md (2026-12-30)   Status: approved (changes of 2027-01-01 approved that day), and R29   Skills applied: [none]

## Requirements

### Opting in and out
- R1 (changed 2027-01-01): `/thank-you` (above its buttons), the end of a devotional, the menu and the notifications page show "Would you like to hear from Word on the Water? We'll send you a few short notifications." with one on/off control.
- R2: The browser's permission prompt appears only after a tap on that control, never on page load or the landing hero.
- R3: An unsupported browser shows nothing; iPhone or iPad outside the installed app shows how to add it to the Home Screen, with a "Show me how" link to `/install` (link added 2027-01-01); blocked permission shows how to re-enable it.
- R4: Subscribe is idempotent with an unchanging response; unsubscribe always answers 204; both are rate limited.
- R5: A subscription holds no email or name, its keys are encrypted at rest, and the consent wording version and time are recorded.
- R6: A subscription the browser replaces is saved again without the visitor acting.

### Sending
- R7: `pnpm push:send` takes a title (80 characters), a body (160) and a path, all typed at send time.
- R8: `--dry-run` shows the notification and the number of recipients and sends nothing; only `--send` sends.
- R9: Repeating the same title, body and path within 24 hours sends nothing twice.
- R10: The API refuses an eleventh notification within any 7 days.
- R11: An interrupted send resumes without repeating, and a 404 or 410 deletes the subscription.
- R12: Nothing creates a notification automatically.

### Receiving
- R13: Every push shows a notification; a tap opens its path on this site, and any other address opens `/`.
- R14: A notification not delivered within 48 hours is dropped.

### Offline page
- R15: After one online visit, opening a page without a connection shows our "You're offline" page, with push on or off.
- R16: Only that page and what it needs are cached; no other content.

### Safety
- R17: Only allow-listed HTTPS push hosts are accepted and called, with no redirects or private addresses.
- R18: With `WEB_PUSH_ENABLED` unset the control is hidden and the API answers 503.
- R19: No endpoint, key or payload is logged.
- R20: The privacy page lists what is sent (Friday devotion reminder, new features, new reels and Instagram posts), what is stored and how to stop, and (added 2027-01-01) that the list of notifications is kept only on the device.

### Prompt card, installed app only (added 2027-01-01)
- R21: In the installed app, where notifications are supported and off, a card with the question, "Turn on notifications" and "Not now" appears above the bottom bar once the reader scrolls. It never appears in a browser tab, on a study session or `/notifications`, or while permission is blocked.
- R22: "Not now" or closing the card keeps it away for 7 days on that device. Turning notifications on removes it. The permission prompt still appears only after a tap (R2).

### Notifications page (added 2027-01-01)
- R23: `/notifications` lists the notifications received on this device, newest first, each with its title, message and date, unread ones marked.
- R24: Tapping one opens its page and marks it read. Each can be marked read or unread, or deleted, and there is "Mark all as read" and "Delete all". "Delete all" asks first.
- R25: Tapping the system notification also marks it read.
- R26: The menu has a "Notifications" row with the number unread; wide screens, which have no menu, reach the page from the footer. The menu dot shows when anything is unread.
- R27: The list is kept only on the device and never sent to us. It holds the newest 20. Turning notifications off keeps it; clearing the browser's data removes it.
- R28: With nothing to show, the page says so and offers the control (R1). With `WEB_PUSH_ENABLED` unset the page is not found and its links are hidden.

## Design
[web_push.md](../../docs/web_push.md) sections 3 to 9, with these changes. Where they differ, this spec wins.

| web_push.md says | Now |
|---|---|
| Only "the new devotional is out" | The three kinds in R20 |
| `pnpm push:devotional <folder>` | `pnpm push:send` with typed wording (R7) |
| Cron route and `PUSH_AUTO_SEND` | Not built; `/cron/push-drain` stays, only to finish a send (R11) |
| One broadcast per devotional slug | One per message (R9), at most 10 in 7 days (R10) |
| Offline page undecided | In this feature (R15, R16) |
| `TTL: 86400` (24 hours) | 48 hours, `TTL: 172800` (R14) |

## How each constraint is met
| Constraint | Met by |
|---|---|
| Anonymous, encrypted keys | R5 |
| Asked only after a tap | R2 |
| Generic question, one switch, kinds listed | R1, R20 |
| Typed and sent by hand | R7, R12 |
| At most 10 a week | R10 |
| Friday reminder only | R12; Hendrik sends it |

## Open questions from the intent
None.

### Count on the app icon (added 2027-01-01)
- R29: Where the device allows it, the installed app's icon shows the number of unread notifications (the same number as the menu row). It changes when one arrives, even with the app closed, and when one is tapped, marked read or unread, or deleted; opening the app does not clear it. With none unread there is no number. Where a device cannot show a number, nothing else changes: Android shows its own mark while a notification sits unread.

## Decided for the 2027-01-01 changes (Hendrik)
- The list holds what this device received, not everything we ever sent: no new server data, but someone who just turned notifications on starts with an empty list.
- "Not now" lasts 7 days (Hendrik, 2027-01-01).
- The list keeps the newest 20.

## Areas of concern
- The card and the menu dot add code to every page; the landing page has 176 bytes of JavaScript budget spare, so they may need the budget raised, which is Hendrik's decision (owner: Hendrik)
- On iPhone the installed app and Safari keep separate storage, so the list exists only where notifications were turned on (owner: Hendrik)
- The server calls a URL the visitor supplied: SSRF (owner: Hendrik)
- Changing the VAPID key loses every subscription (owner: Hendrik)
- The landing page JavaScript budget had only 346 bytes spare on 2026-12-26; registering the service worker and adding the menu control must fit (owner: Hendrik)
- On a daily cron, people not reached before an interruption may get the message up to a day late (R11) (owner: Hendrik)
