# Web Push design

**Status:** built on `feature/004-web-push`, not released. Requirements in the [spec](../intent/004-web-push/spec.md), progress in the [plan](../intent/004-web-push/plan.md), decision and spike in [ADR 0011](adr/0011-web-push.md), operations in the [runbook](runbooks/web_push.md). This replaces the design of 2026-11-16, which sent one automatic notice a week for a new devotional.

**Goal:** tell people who opt in about the Friday devotion or series, new features, and new reels and Instagram posts, with notifications typed and sent by hand, from our own code, at no cost.

## 1. How it works

The browser makes a **push subscription** (an address on its vendor's push service and two keys) after the visitor taps the button and allows it. We store it. To send, the API encrypts a small message (RFC 8291), signs the request with our **VAPID** key (RFC 8292) and posts it (RFC 8030). Our service worker shows the notification, and a tap opens its page.

Chrome, Edge, Firefox and Safari support it. On iPhone and iPad it works only in the installed home screen app (iOS 16.4 or later), and permission must be asked from a tap.

## 2. Parts

| Part | Where |
|---|---|
| The question and on/off button: `/thank-you`, the end of a devotional, the menu | `apps/web/src/components/push/` |
| Server Actions to subscribe and unsubscribe; `/api/push/resubscribe` for the worker | `apps/web/src/lib/actions/push.ts`, `apps/web/src/lib/push/` |
| Service worker: offline page, show, tap, replaced subscription | `apps/web/public/sw.js` |
| `pnpm push:send` | `apps/web/scripts/push-send.mts` |
| `POST` and `DELETE /v1/push/subscriptions`, `POST /v1/push/broadcasts`, `GET /cron/push-drain` | `apps/api/app/routers/` |
| Sender, allow-list, batches | `apps/api/app/integrations/push.py`, `services/push_hosts.py`, `jobs/drain_push.py` |

## 3. Data

`push_subscriptions`: the address and its hash (the lookup key), both keys in one encrypted column (ADR 0006), key id, platform, consent wording version, time and place, failure count, last success, last notification handled. No status column: dead rows are deleted. `push_broadcasts`: title, body, path, a hash of the three, status and counts.

## 4. Sending

The request stores the notification and sends once the answer has gone, in batches of 20, marking each subscription as it goes, so an interrupted send resumes from `/cron/push-drain` without repeating. A 404 or 410 deletes the subscription; other failures are retried by a later run. A refusal (400, 401, 403, 413) with nothing delivered in the batch stops the run, as the fault is ours. `Retry-After` is not read, since the next run is a day later. What is undelivered after 48 hours is dropped.

## 5. Limits and safety

Title 80, body 160, a path on this site. The same three within 24 hours send once; at most 10 notifications in 7 days. Push hosts are allow-listed and redirects not followed ([threat model](threat-model.md), W1 to W9). Not built: a cap on the number of stored subscriptions.

## 6. Later

Automatic sending, if wanted; Declarative Web Push once other browsers support it; offline reading in the same service worker.

## Sources

- [RFC 8030](https://www.rfc-editor.org/rfc/rfc8030.html), [RFC 8291](https://www.rfc-editor.org/rfc/rfc8291.html), [RFC 8292](https://www.rfc-editor.org/rfc/rfc8292.html)
- [Web Push for Web Apps on iOS and iPadOS, WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
- [OWASP SSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
