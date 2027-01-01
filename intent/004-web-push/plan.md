# Plan: Web Push (from intent.md 2026-12-30 and its additions of 2027-01-01)
Status: all 20 steps done; released 2027-01-01. One branch and PR (`feature/004-web-push`), tests first, a commit per step, `make lint typecheck test` after each.

## Steps
- [x] 1. Spike: real push from a local machine; load, size and cold start on a Vercel preview; `pywebpush` encrypts and `httpx` sends, because the library follows redirects; ADR 0011 accepted (R17)
- [x] 2. Offline page: `public/sw.js`, `offline.html`, registration, headers, proxy exclusion; landing JavaScript 168,732 of 168,960 bytes, 228 spare (R15, R16)
- [x] 3. Data: migration and models; envelope encryption helper (ADR 0006) with its own push key; retention rules. Unlike `web_push.md`: no `status` column (dead rows are deleted) and one encrypted column for both keys (R5)
- [x] 4. Subscribe API: validation, host allow-list, rate limit, `WEB_PUSH_ENABLED`, types. The private-address check is made when sending (step 5), where the address is called; the row cap in the 2026-11-16 design is not built (R4, R17, R18, R19)
- [x] 5. Send API: dry run, 24-hour duplicate check, 10 in 7 days, 48-hour expiry, resume, daily `/cron/push-drain`. The tests' fake push service is an in-process transport, so no code allows localhost. Unlike `web_push.md`: a refusal (400, 401, 403, 413) stops the run only if nothing in the batch was delivered, so one bad subscription cannot block everyone; `Retry-After` is not read, as the next run is a day later (R8 to R12, R14)
- [x] 6. Command: `pnpm push:send` (dry run unless `--send`; `--live` reaches production with `LIVE_SERVICE_TOKEN`). Added after trying it: the command opens the page first and stops if it is not there, as a wrong path was sent by mistake (R7, R8)
- [x] 7. Service worker push: show, tap, replaced subscription. A worker cannot call a Server Action, so a replaced subscription goes to a new route, `/api/push/resubscribe`. Playwright proves a push reaches the worker and the browser accepts its notification (full Chromium; the headless one refuses permission); a tap and a replaced subscription cannot be caused in a browser test, so unit tests run `sw.js` for them (R6, R13)
- [x] 8. Opt-in control: question and states on `/thank-you`, devotional end and menu; screenshots in `docs/design/004-web-push/opt-in-screens.png`. The menu loads it only when opened, and the Server Actions are passed in as props: importing them split a landing chunk and broke the budget (now 168,784 of 168,960 bytes, 176 spare). The web project needs `WEB_PUSH_ENABLED` and `NEXT_PUBLIC_VAPID_PUBLIC_KEY`; `make setup` derives the latter. Wide screens have no menu, so they are asked on the two pages (R1 to R3)
- [x] 9. Docs: privacy page (shown only while the flag is on; wording approved 2027-01-01), `privacy.md`, threat model, new runbook `runbooks/web_push.md`, and `web_push.md` rewritten for what was built. `PRIVACY_UPDATED` is set at launch (step 20) (R20)
### Added 2027-01-01 (mockups: `docs/design/004-web-push/notifications-section.html`)
- [x] 10. Question above the buttons on `/thank-you`; "Show me how" link to `/install` on iPhone and iPad (R1, R3)
- [x] 11. Device store: the service worker saves each notification on the device (cache storage, which the page can read too), keeps the newest 20, and a tap on it marks it read (R23, R25, R27)
- [x] 12. `/notifications` page: list with unread marked, the two empty states, the on/off control, not found while the flag is off (R1, R23, R28). The API learned one more `source`, `notifications`
- [x] 13. Managing: open, mark read or unread, delete, "Mark all as read", "Delete all" with its question (R24)
- [x] 14. Menu row with the unread count, dot on the menu button, footer link for wide screens. Measure the landing page JavaScript; if over budget, stop for Hendrik's decision (R26). It fits by 10 bytes (168,950 of 168,960): the dot reads the list itself in `lib/push/unread.ts`
- [x] 15. Prompt card in the installed app only, after scrolling; "Not now" hides it for 7 days (30 in the first draft; Hendrik changed it on 2027-01-01). Measure again (R2, R21, R22). Hendrik raised the landing page budget to 166 KB for it (ADR 0010); the API learned one more `source`, `card`
- [x] 16. Docs: privacy page says the list stays on the device (wording approved 2027-01-01), `privacy.md`, threat model, `web_push.md`, runbook (R20)

### Count on the app icon (approved 2027-01-01; mockup: `docs/design/004-web-push/icon-count.png`)
- [x] 17. The service worker sets the icon's number when a notification arrives or is tapped, and the page when the list changes or is opened (`setAppBadge`, only where it exists). Measure the landing page JavaScript; if over budget, stop for Hendrik's decision. Docs (R29)

### Proof and release
- [x] 18. All checks and the full browser suite, push, then by hand on the preview (all checked by Hendrik, 2027-01-01):
  - [x] Desktop Chrome: turn on, receive, click, list
  - [x] Desktop Firefox
  - [x] Desktop Safari
  - [x] Android, in the browser and installed (card)
  - [x] Icon count on the installed iPhone app and installed desktop app
  - [x] iPhone in Safari: instructions and "Show me how"
  - [x] iPhone installed: card, receive, tap, list, delete
- [x] 19. Pull request, every check green, squash merge (#236, 2027-01-01)
- [x] 20. Hendrik: add Production keys, apply the migration, set `PRIVACY_UPDATED`, promote, turn on `WEB_PUSH_ENABLED`, send a test to your own phone (done 2027-01-01; the test arrived. The send needed a fix for the API's login protection, #242)

## Files that change
- `apps/api`: `models/`, `alembic/versions/`, `routers/`, `services/`, `schemas/`, `jobs/retention.py`, `vercel.json`
- `apps/web`: `public/`, `src/app/` (`thank-you`, `notifications`, `privacy`), `src/components/`, `src/lib/`, `src/proxy.ts`, `scripts/push-send.mts`
- Steps 10 to 16 change no database or settings; the only API changes are the `notifications` and `card` sources (steps 12 and 15)
- `packages/api-types`, `.env.example`, `scripts/` env setup, `docs/`

## Risks
- The landing page has 176 bytes of JavaScript budget spare; steps 14 and 15 may not fit.
- The service worker and the page both use the device store, so one description of it must serve both.
- The library may not fit Vercel; fall back to the `webpush` package.
- Little room in the landing JavaScript budget; load the control only when needed.
- A faulty service worker stays on visitors' devices; serve it uncached and test updates.

## Proof
- Steps 10 to 15: tests first; unit tests for the store, worker, page and card; Playwright for R1, R3, R21 to R24, R26 and R28
- Integration tests with real Postgres and a local fake push service: R4, R5, R8 to R12, R14, R17 to R19
- Playwright: R1 to R3, R15, R16 and a shown push; unit tests of `sw.js`: R6, R13; by hand on devices in step 10; R7 and R20 by command test and page test
