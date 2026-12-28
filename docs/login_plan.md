# Login plan

Branch: `login`. Mockups: [design/sign-in/login.html](design/sign-in/login.html) (five options, light and dark). Status: proposed, nothing built.

This plan covers sign-in only: how a person proves their email address, the session that follows, and the screens. The crews and prayer requests that need it are in [prayer_crew.md](prayer_crew.md) and [prayer_crew_checklist.md](prayer_crew_checklist.md) (slice A is this work, step by step). [ADR 0012](adr/0012-prayer-crews.md) already decided passwordless sign-in. This document compares the ways to do it and picks one to build first.

## What is already decided (not reopened here)

- Passwordless. No passwords stored, reset or leaked.
- The identity is a **verified email address**. Any method ends in the same account.
- Session: opaque random id, stored hashed in Postgres, sent as a `__Host-` cookie (`HttpOnly; Secure; SameSite=Lax; Path=/`). 30 days idle, 90 days at most. No JWTs, nothing in `localStorage`.
- 18 and over: a new account needs a ticked, unticked-by-default "I am 18 or older" box, with the time stored.
- The account is separate from the Kit newsletter. Signing in never subscribes anyone.
- Same answer whether or not an address has an account (no enumeration). Turnstile, honeypot, minimum time, and rate limits per hashed IP and per address.
- Opening an emailed link changes nothing; only a button press uses it up (email scanners open links).
- After sign-in the person returns to where they came from, own-site paths only.
- Sign-in is a Server Action calling the API (the BFF rule, CLAUDE.md 6.4). The browser never calls FastAPI.

## The five options

| | Option | How the address is proven | New third party | Build size |
|---|---|---|---|---|
| A | Email link and code (baseline) | One email holds a link and a 6-digit code | Postmark (needed anyway for invites) | Medium |
| B | Google and email | A, plus "Continue with Google" | Google | Medium plus |
| C | Code only | The email holds only the code, typed into the open page | Postmark | Smallest |
| D | Passkey first | Face ID, Touch ID or screen lock; A or C on a new device | None | Largest |
| E | Sheet in place | A presentation, not a method: a bottom sheet or dialog over the current page | None | Small extra |

What the mockups show for each (screens A1 to E5) and the for and against are in [design/sign-in/login.html](design/sign-in/login.html).

### Recommendation

Build **A** first, because it is already specified and tested on paper, and it is needed for invites and as the fallback for everything else.

Two points worth a decision before building:

1. **A or C?** C is simpler and removes the whole "secret in a URL" problem (checklist spike A0.1): there is no sign-in token in an address, so nothing for Vercel logs, Web Analytics or Sentry to record, and no wrong-browser case. The cost is typing six digits, softened by autofill. A keeps the link for people who prefer one tap. If we want the least risk, C-first with the link added later is defensible. Invite links still carry a secret either way, so A0.1 is not avoided, only deferred to slice B.
2. **E as the presentation?** Opening sign-in as a sheet keeps people on the page they were reading and matches the Bible picker and chat. It needs the full `/signin` page too (deep links, no JavaScript, and the invite flow), so it is an addition after the page works, not a replacement.

B (Google) and D (passkeys) are later slices, as the existing docs already say. Neither changes the tables built now, except that D adds a credentials table.

## Scope

**In (the first release):** request a link (and code), verify, create an account for a new address, session, sign out, sign out everywhere, account page with first name, delete account, the public welcome page at `/prayer`, the navigation behind `CREW_ENABLED`.

**Out:** Google, passkeys, passwords, roles and admin login (Phase 2 reuses these accounts and adds a second factor), crews and requests (slices B and C), notifications.

## Data

From [prayer_crew.md](prayer_crew.md), unchanged:

```
users         id, email citext unique, first_name, adult_confirmed_at, created_at, last_seen_at
sessions      id_hash, user_id, expires_at, last_used_at, created_at
login_tokens  token_hash, code_hash, browser_hash, attempts, email citext, expires_at, used_at
```

Tokens and session ids are stored as hashes. The 6-digit code uses an HMAC with a server secret, because a plain hash of six digits is trivial to guess. If option C is chosen first, `token_hash` can be dropped from the first migration and added when a link is introduced.

## API (all under `/v1/auth`, service token required except as noted)

| Method | Path | Purpose |
|---|---|---|
| POST | `/link` | Send the email. Always 202 with the same body. Turnstile, honeypot, minimum time, rate limits, idempotency key |
| POST | `/verify` | Link token or code. Only a POST uses a token up. Creates the user only when a first name and the age confirmation arrive |
| POST | `/signout` | End this session |
| POST | `/signout-all` | End every session for the user |
| GET | `/me` | Current user, or 401 |
| DELETE | `/me` | Delete the account and everything tied to it |

A `current_user` dependency reads the session cookie value forwarded by the BFF, and every crew route denies by default. A new session id is issued at sign-in (no fixation). `last_used_at` is touched at most once a day.

## Web

- Routes: `/prayer` (welcome when signed out), `/signin`, `/signin/verify`, `/prayer/account`.
- The session cookie is set and cleared only by a Server Action. Modules touching it import `server-only`.
- Secret pages send `Referrer-Policy: no-referrer`.
- Mobile first at 375px, 16px inputs, visible labels, 44px targets, `aria-live` errors, code box with `inputmode="numeric"` and `autocomplete="one-time-code"`.
- Auth code loads only on its own routes. The landing JS budget had about 3.5 KB free on 28 November, so measure after the nav icon is added.
- A signed-out visitor sees a welcome page with one button, never a form straight away.

## Security checklist (from the threat model rows PC4, PC5, PC6, PC9, PC11, PC12)

- Single-use, 15-minute link and code; using one ends both; five wrong code tries end both; the code works only in the browser that asked.
- Constant-time comparison; identical responses and timing class for known and unknown addresses.
- No open or click tracking on the sign-in email (turn Postmark tracking off); no prayer data in it.
- Nothing about a sign-in (address, token, code) in logs or Sentry. The Sentry scrubber already masks addresses; add a test for tokens.
- Redirect after sign-in accepts own-site paths only; test an outside address.
- Rotation: a new `LOGIN_CODE_KEY` (HMAC) is added to `rotate-secrets.md`.

## Decision

**Option A, email link and code (2026-12-06).** The sheet (E), Google (B) and passkeys (D) are later and separate. Because a link is kept, spike A0.1 (secret links) is done first.

## Build steps

How to work through the list:

- One branch and one PR for the whole feature (see [ai_sdlc.md](../ai_sdlc.md)); the branch names below mark stages only. Conventional Commits, one commit per step. Merge with `gh pr merge --squash --admin` only when every check is green.
- Tests first: write the test, show it failing for the right reason, then write the code.
- Small increments: validate each box before the next. Python only through `uv run` and `uv add`. Stage named files, never `git add -A`.
- **(Hendrik)** marks a step only he can do (production, DNS, real phones).
- Detail for each API and web item is in [prayer_crew_checklist.md](prayer_crew_checklist.md) slice A (the A numbers in brackets); this list is the order to do it in.

### L0. Decisions and prerequisites (branch `login`)

- [x] L0.1 Open questions answered (2026-12-06, see "Open questions" at the end): option A, the page only, sign out on all devices in version 1, sender `hello@`, age wording reviewed before the policy goes live.
- [ ] L0.2 Postmark account, sender signature and domain: DKIM and return-path records added at Squarespace, SPF merged into the one existing record, DMARC passing in a test send **(Hendrik)**.
- [ ] L0.3 `POSTMARK_SERVER_TOKEN` as a Sensitive variable on the API project (Production only; Preview and local use Mailpit or a test server).
- [ ] L0.4 New secret `LOGIN_CODE_KEY` (HMAC key for the 6-digit code): `make setup` writes a local value, Vercel gets Production and Preview values, `.env.example` lists the name, `rotate-secrets.md` gets a row.
- [ ] L0.5 Spike A0.1: on a Vercel preview, open a test link carrying a token and read what Vercel logs, Web Analytics, Speed Insights and Sentry recorded. Choose the token's place (after `#`, or in the path with analytics redacted) and write the result into this file and ADR 0012. No sign-in code is written before this.
- [ ] L0.6 Commit `login_plan.md` and `design/sign-in/login.html` and open the first PR (docs only).

### L1. Tables (`feat/login-tables`)

- [ ] L1.1 Test then write the models `User`, `Session`, `LoginToken` in `apps/api/app/models/` (ids from `db/ids`), registered in `models/__init__.py`. Tests: constraints (unique email ignoring case, one used-at only), defaults.
- [ ] L1.2 Alembic migration as `app_migrator`, backward compatible: `users`, `sessions`, `login_tokens` as in the data section. Indexes on `sessions.id_hash`, `login_tokens.token_hash` and `login_tokens.email`.
- [ ] L1.3 Grant `app_runtime` DML only on the three tables. Verify with a test that connects as `app_runtime` and cannot run DDL.
- [ ] L1.4 `make up migrate` locally; `uv run pytest` and `make lint typecheck` pass.
- [ ] L1.5 Apply to `preview-base` first, then check the PR's own preview branch ([deploy.md](runbooks/deploy.md)).
- [ ] L1.6 PR, CI green, merge. Production: apply the migration, then promote **(Hendrik)**.

### L2. Auth service (`feat/login-service`)

All in `services/auth.py`, unit tested without HTTP.

- [ ] L2.1 Token and code helpers: a random 256-bit token (stored as a hash), a 6-digit code (stored as an HMAC with `LOGIN_CODE_KEY`), constant-time compare. Tests: format, hash differs from value, wrong key fails.
- [ ] L2.2 `request_link(email, browser_id)`: creates a login token and code (15 minutes, bound to a browser hash), queues the email, and always returns the same result for known and unknown addresses. Tests: same result and same work for both.
- [ ] L2.3 `verify_link(token)` and `verify_code(email, code, browser_id)`: single use; using either ends both; five wrong code tries end both; a code from another browser fails; expired and unknown fail with one error. Tests for each, plus a link opened twice.
- [ ] L2.4 Find the user by verified email, or create one only when a first name and the 18-or-older confirmation arrive (store `adult_confirmed_at`). Without them return "needs details" and create nothing. Tests: no account without the box, case-insensitive match.
- [ ] L2.5 Sessions: create (new id each sign-in), look up by hash, expire at 30 days idle and 90 days at most, touch `last_used_at` at most once a day, end one, end all for a user. Tests: a session used daily still ends at 90 days, replay, fixation.
- [ ] L2.6 Delete account: one function removes the user's sessions and login tokens (it grows as later slices add tables; keep a test that fails when a table is not covered) (A4.5).
- [ ] L2.7 Coverage on `services/` still at least 85%. PR, CI green, merge.

### L3. Endpoints (`feat/login-api`)

- [ ] L3.1 Schemas with `extra="forbid"` and limits (email at most 254, first name at most 80, code exactly six digits).
- [ ] L3.2 `POST /v1/auth/link` (always 202): honeypot, minimum time, Turnstile, rate limit per hashed IP and per address, idempotency key. Tests: happy path, validation, no service token, rate limit, identical responses for known and unknown addresses.
- [ ] L3.3 `POST /v1/auth/verify` (token or code), returning the session id to the BFF only. Tests: success, wrong code, expired, reused, "needs details" for a new address.
- [ ] L3.4 `current_user` dependency (default deny), `GET /v1/auth/me`, `POST /v1/auth/signout`, `POST /v1/auth/signout-all`, `DELETE /v1/auth/me`. Tests for each, including an expired session and another user's session id.
- [ ] L3.5 Retention job: delete expired sessions and used or expired login tokens, wired into `/cron/retention`. Test.
- [ ] L3.6 No address, token or code in logs or Sentry: add a test that raises inside the service and checks the scrubbed event.
- [ ] L3.7 `make types`, `make types-check`, threat model rows PC4, PC5, PC6, PC9 updated. PR, CI green, merge.

### L4. Sign-in email (`feat/login-email`)

- [ ] L4.1 Test then write the template in `email_templates` (text and HTML, link plus 6-digit code, no prayer data), sent through the outbox.
- [ ] L4.2 Postmark provider settings: open and click tracking off for this message. Test that the payload says so.
- [ ] L4.3 Locally: request a link and read it in Mailpit; the text part is present and the HTML works on a narrow screen.
- [ ] L4.4 Real send to a test inbox on a preview, SPF, DKIM and DMARC passing, and not in spam **(Hendrik)**. Check both Gmail and one other provider.
- [ ] L4.5 PR, CI green, merge.

### L5. Web: sign-in pages (`feat/login-web`)

- [ ] L5.1 Session cookie helpers (`server-only`): `__Host-` name, `HttpOnly; Secure; SameSite=Lax; Path=/`, set after verify, cleared at sign out. Unit tests for the attributes.
- [ ] L5.2 Server Actions: request link, verify (link and code), sign out, sign out everywhere, delete account. They validate with Zod, call the API with the service token and the forwarded client IP (copy the pattern of the sign-up action).
- [ ] L5.3 `/signin` (mockup A1): one email field, the age line, Turnstile on focus, `aria-live` errors, 375px first. Component tests for each state.
- [ ] L5.4 Check your inbox (mockup A2): code box with `inputmode="numeric"` and `autocomplete="one-time-code"`, resend, use another email.
- [ ] L5.5 `/signin/verify` (mockup A3): the page the link opens. Its **Sign in** button is the only thing that uses the token up. First name and the unticked 18-or-older box for new accounts only. One message for every kind of dead link. `Referrer-Policy: no-referrer`.
- [ ] L5.6 Return to the page the person came from, own-site paths only. Test an outside address, a protocol-relative one (`//evil.example`) and a backslash trick.
- [ ] L5.7 The public welcome page at `/prayer` (A4.2a), signed out, with one button and a link to the privacy text. It must not promise end-to-end encryption.
- [ ] L5.8 Account page `/prayer/account` (A4.4): first name edit, sign out, sign out on all devices, a note that the account is separate from the weekly email, delete account with the word DELETE typed.
- [ ] L5.9 Check the CSP, the landing page JS budget (auth code loads only on its own routes) and Lighthouse. Fix before going on.
- [ ] L5.10 PR with mobile screenshots, CI green, merge.

### L6. Navigation (`feat/login-nav`)

Behind `CREW_ENABLED`, tests first (A4.3). The bar still needs `BIBLE_ENABLED` and `CHAT_ENABLED`.

- [ ] L6.1 `PrayerIcon` and the Prayer label in `content/bottom-nav.ts`.
- [ ] L6.2 Site bar: Devotional, Bible, Prayer, Ask the Word (three tabs with the flag off). Shore in place of Prayer on `/prayer` pages. Update `bottom-nav.test.tsx` and `bottom-nav.spec.ts`; nothing gets `aria-current`.
- [ ] L6.3 Tabs sized to their words on the four-tab bar only. Test at 320, 360, 375, 744 and 820 that no label is cut off and every tab is at least 44px wide, also with larger text.
- [ ] L6.4 Pill, hold and slide, hide on scroll and the Undo shelf with four tabs; repeat the layout-shift tests.
- [ ] L6.5 Prayer after Bible in the desktop header, the phone menu and the no-JavaScript links. Signed in, the phone menu adds the name, Account and Sign out. Test the header at 1024px stays one row.
- [ ] L6.6 Real iPhone and Android check of the bar **(Hendrik)**.
- [ ] L6.7 PR, CI green, merge.

### L7. End to end (`feat/login-e2e`)

- [ ] L7.1 Playwright with Mailpit: request a link, press Sign in, see the menu, sign out. On all six projects.
- [ ] L7.2 Code path: type the code from Mailpit; wrong code, then right code; five wrong codes end it.
- [ ] L7.3 Expired and reused link; a new account needs the age box; a signed-out visitor reaches the welcome page from the tab, the menu and the header.
- [ ] L7.4 axe: no serious or critical problems on every new page. Lighthouse budgets still met.
- [ ] L7.5 PR, CI green, merge.

### L8. Docs and release (`docs/login-done`)

- [ ] L8.1 Threat model rows PC4, PC5, PC6, PC9, PC11, PC12 marked Done with their tests.
- [ ] L8.2 Privacy policy (`src/content/privacy.ts`) and `docs/privacy.md` in step: accounts, the session cookie, the age, Postmark as processor. Wording of the 18-and-over line reviewed by someone qualified **(Hendrik)** before this step is ticked and before L8.5 promotes anything.
- [ ] L8.3 Runbooks: sign everyone out (delete `sessions`), a stuck sign-in, rotate `LOGIN_CODE_KEY`. Update `.env.example`.
- [ ] L8.4 Tick `prayer_crew_checklist.md` slice A, update the status in CLAUDE.md and PLAN.md.
- [ ] L8.5 `make lint typecheck test e2e` all pass. Promote by hand with `CREW_ENABLED` still off in Production **(Hendrik)**.
- [ ] L8.6 Real phone pass: the link opening in the wrong browser, code autofill on iOS and Android, the installed PWA **(Hendrik)**.

Google (B), passkeys (D) and the sheet (E) are separate plans after this ships. `CREW_ENABLED` stays off in Production until crews and requests (slices B and C) are ready.

## Tests

- API unit: every case in checklist A3.6, plus session expiry at 30 days idle and at 90 days, and enumeration timing class. Coverage at least 85% on `services/`.
- API integration against real Postgres, Valkey and Mailpit: the full request, email, verify, session, signout path; rate limits; idempotency.
- Web unit: cookie attributes, redirect validation, form states.
- E2E (iPhone SE, iPhone 13, Pixel 7, desktop Chromium, WebKit, Firefox): sign in with Mailpit, wrong code, expired link, signed-out visitor reaching the welcome page from tab, menu and header.
- Real phone, by Hendrik: the link opening in the wrong browser, code autofill on iOS and Android, installed PWA sign-in.

## Costs and dependencies

- Postmark: sign-in emails are a few messages a person a month, inside the free tier at first (check the current figure). Needs its DNS records (DKIM, return path) added at Squarespace and merged into the existing SPF record; the domain's DMARC is `p=reject`, so unauthenticated mail is dropped.
- Google (later): a Google Cloud project, consent screen and client secret, and a privacy policy line.
- Passkeys (later): a WebAuthn library, to be chosen by a short spike.

## Open questions

All answered on 2026-12-06:

1. ~~A or C first?~~ **A**, the email link and code.
2. ~~Sheet (E) at launch?~~ **No, only the page** (`/signin`). The sheet is a later plan.
3. ~~"Sign out on all devices" in version 1?~~ **Yes.** It ships (steps L2.5, L3.4, L5.8); the "proposed" note in checklist A4.4 can be dropped.
4. ~~Sender of sign-in mail?~~ **`hello@wordonthewater.net`**, like all other mail.
5. ~~Age wording reviewed first?~~ **Yes, in order:** someone qualified confirms the wording before the privacy policy goes live (step L8.2, which comes before the release steps).
