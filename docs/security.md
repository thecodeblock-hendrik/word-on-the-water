# Security

Moved from CLAUDE.md on 2026-12-28. Section numbers are unchanged. Section 6.

## 6. Security (designed in from day one)

Baseline: **OWASP ASVS 4.0 Level 2** for anything handling personal data, OWASP Top 10 as the review checklist. Maintain `docs/threat-model.md` (STRIDE) and update it when a feature adds data or an entry point.

### 6.1 Data we hold and why it matters

| Data | Sensitivity | Handling |
|---|---|---|
| Subscriber email + first name | Personal data | Held by Kit (processor) with a minimal mirror in our database; double opt-in and unsubscribe handled by Kit; deletable on request in both places |
| Prayer requests | **Special-category / highly sensitive** (religious belief, health, family situations) | Field-level encryption, strict access, short retention, never in logs/analytics/Sentry |
| Crew prayer requests (proposed, ADR 0012) | **Special-category**, and shared between users | Encrypted at the application layer (ADR 0006), readable only by the author and the recipients the author chose; no admin view; never in logs, Sentry, analytics or email; deleted by the author or with the account |
| Accounts and invites (proposed, ADR 0012) | Personal data (email, first name, who is in whose crew); an invitee is not yet our user | Magic-link tokens and invite tokens stored as hashes; invitee address kept only until the invite closes or expires; account deletion removes everything |
| Contact messages | Personal data | Stored, retention-limited |
| Chat questions (Ask the Word, behind `CHAT_ENABLED`) | Can reveal religious belief (special category) | Answered in memory from the local knowledge base; never stored or logged on the server and never sent to a third party; personal details are rejected before use; the thread lives only in the visitor's tab (`sessionStorage`) |
| Playing a video (behind `VIDEOS_ENABLED`, released) | Google, through YouTube, receives the IP address and device details and may set cookies; this can show an interest in religion | Nothing sent before the visitor accepts YouTube and taps Play. We record nothing about what is watched; the choice (yes or no) is one first-party cookie, `youtube-consent`, for six months |
| IP address | Personal data | Used transiently for rate limiting; store only a salted hash, if at all |

Comply with **GDPR and POPIA** (and similar) by default: data minimisation, clear privacy notice, consent recorded with timestamp and source, right to access/delete, documented retention.

### 6.2 Transport and headers

- HTTPS everywhere; **HSTS** `max-age=63072000; includeSubDomains; preload`; TLS 1.2+.
- **Content-Security-Policy** with per-request nonces set in `proxy.ts` (nonce vs hash-based approach pending, see PLAN.md 0.6): `default-src 'self'; script-src 'self' 'nonce-…' 'strict-dynamic' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; connect-src 'self'; img-src 'self' data:; style-src 'self' 'nonce-…'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests`. Start in report-only in staging (`CSP_REPORT_ONLY=1`), enforce in production. While `VIDEOS_ENABLED` is on, `frame-src` also allows `https://www.youtube-nocookie.com` (ADR 0013). The nonce is created in `src/proxy.ts` (ADR 0007); the other static headers are in `next.config.ts`. `upgrade-insecure-requests` is sent only on https requests, because WebKit rewrites `http://localhost` assets to https and breaks the page in local and CI runs.
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (deny camera, mic, geolocation, etc.), `Cross-Origin-Opener-Policy: same-origin`. Remove `X-Powered-By`.
- API responses: `Cache-Control: no-store` on anything personal; JSON only; strict `Content-Type` checks.

### 6.3 Input handling and abuse prevention

- Validate with Zod on the web **and** Pydantic on the API (API wins). Strict length limits (e.g. name ≤ 80, email ≤ 254, prayer text ≤ 2,000 chars), reject unknown fields (`extra="forbid"`).
- Never render user content as HTML. If rich text arrives later, sanitise server-side with an allow-list.
- **Bot protection:** Turnstile token verified server-side by the API; hidden honeypot field; minimum time-to-submit check.
- **Rate limiting** (Redis, sliding window) per hashed IP (IPv6 per /64, IPv4-mapped as IPv4) and per email: e.g. sign-up 5/hour/IP, prayer 3/hour/IP; plus Vercel Firewall rate-limit rules on the form routes. Take the client IP from the BFF's `X-Client-IP` only after the service token check (Vercel's `x-real-ip` is the web function behind the BFF), otherwise from `x-real-ip` / `x-vercel-forwarded-for`, never from an unauthenticated client-supplied header. Return generic `429`.
- **No account/email enumeration:** sign-up always returns the same "check your inbox" response whether the email is new, pending, or already confirmed, and whether or not the Kit call succeeded (it is retried from the outbox).
- **Kit webhooks are untrusted until verified:** check `X-Kit-Signature` (`t=<unix>,v1=<hex>`, HMAC-SHA256 over `{t}.{raw body}` with the endpoint secret, constant-time compare, 5 minute tolerance, accept any matching `v1` during rotation) against the raw body, and dedupe on event id.
- Idempotency keys on form submissions to stop double-posts on flaky mobile connections.
- SQL only through SQLAlchemy bound parameters; no string-built SQL.
- Request body size limit at the proxy and in the app.

### 6.4 Server Actions / BFF

- Server Actions validate input, check origin (Next.js built-in), then call the API with `Authorization: Bearer <SERVICE_TOKEN>` and `X-Client-IP` of the real client (Vercel overwrites `X-Forwarded-For` between the two projects; the API trusts `X-Client-IP` only after the token check).
- The API rejects requests without a valid service token on non-health routes. Tokens are rotated via the runbook.
- `server-only` package imported in every module that touches secrets so they can never be bundled to the client. Only `NEXT_PUBLIC_*` variables reach the browser, and those contain nothing secret.

### 6.5 Authentication and authorisation (scaffolded now, used in Phase 2)

- Phase 1 has **no public login**, except the planned prayer crew accounts below (ADR 0012). Prayer requests are emailed to the prayer inbox, `prayer@wordonthewater.net` (content minimised, see 6.6) and stored encrypted.
- **Prayer crew accounts (proposed, ADR 0012):** public sign-in by email magic link (single use, 15 minutes, hashed tokens; Google sign-in later), verified email as the identity, opaque `__Host-` session cookie (30 days idle, 90 days at most), 18 and over, only the crew area needs an account, and an account is separate from the Kit newsletter. The Phase 2 admin login reuses these accounts and adds the second factor.
- Phase 2 admin: email magic-link or passkey (WebAuthn) login, with mandatory TOTP/passkey second factor for admins. Sessions are opaque random IDs in Postgres/Redis, sent as `__Host-` cookies: `HttpOnly; Secure; SameSite=Lax; Path=/`. Short idle timeout (30 min) for admin. No JWTs in localStorage.
- **RBAC** from the start in the schema: roles `admin`, `editor`, `prayer_team`. Every admin endpoint declares its required permission via a FastAPI dependency; default deny. Audit log table records who viewed/changed what (especially prayer requests).
- If public accounts are ever added: Argon2id password hashing (or passkeys only), breached-password check, lockout/backoff, email verification.

### 6.6 Encryption and secrets

- Database encrypted at rest (provider) and connections over TLS (`sslmode=verify-full`).
- **Prayer request bodies encrypted at the application layer** (AES-256-GCM via `cryptography`, envelope encryption, key in the secret manager; key ID stored per row to allow rotation).
- Prayer notification emails contain only first name and the request text if the requester ticked "OK to email the prayer team"; otherwise just "a new request is waiting" (Phase 2 admin view). Decide default with Hendrik.
- Secrets live in **Vercel Environment Variables** marked *Sensitive*, scoped separately for Development, Preview and Production (preview never gets production keys: previews use their own Neon base branch, roles and passwords, and their own Upstash database), plus GitHub Environments for CI-only secrets. Local runs use the root `.env` from `make setup`. Never in the repo or in client bundles. `.env.example` lists names only. **gitleaks** in pre-commit and CI.
- `ESV_API_KEY` is a Sensitive Vercel variable on the web project, Production only, read only in server-only modules.
- `KIT_API_KEY` and `KIT_WEBHOOK_SECRET` are Sensitive Vercel variables on the API project only, with the Production key never in Preview or Development (use a separate Kit test form or account there). Kit allows 120 requests per minute per API key.
- Separate DB roles: `app_migrator` (DDL, used only by migrations) and `app_runtime` (DML on app tables only).

### 6.7 Supply chain and code security

- Lockfiles committed; `pnpm install --frozen-lockfile`, `uv sync --locked`.
- Dependabot (weekly, grouped), `pnpm audit` and `pip-audit` in CI, **CodeQL** for TS and Python, **Bandit** + **Ruff** security rules, **OSV-Scanner** across both lockfiles.
- Pin GitHub Actions to commit SHAs; least-privilege `permissions:` in workflows. Use a scoped Vercel token stored as a GitHub Environment secret only where CI must call Vercel; prefer Vercel OIDC federation for any cloud access from functions.
- Vercel: enable Deployment Protection on preview deployments, restrict who can promote to production, turn on 2FA for every team member, use the Vercel Activity Log (the audit log is Enterprise-only; on Pro the free Activity Log is always on).
- Branch protection on `main`: PR required, checks green, 1 review, no force-push, signed commits recommended.
- Keep production dependencies separate from dev dependencies (`uv` groups, `devDependencies`) so test tooling never ships in a function bundle.

### 6.8 Logging, monitoring, incident response

- Structured JSON logs (`structlog` in API) with request IDs; **never log request bodies, emails, or prayer text**. Sentry's collection of personal data is off in both SDKs (web: `dataCollection` without user info, cookies, headers, bodies or query strings, and no local variables; API: `data_collection` without user info, bodies or stack variables, log lines never sent as Sentry logs, no request bodies), and `before_send` scrubs what is left, including addresses in messages, log entries and extra data.
- Alerts: error-rate spike, 5xx, failed email sends, DB connection failures, certificate expiry, uptime check (e.g. Better Stack/UptimeRobot on `/api/health`, which must not query the database, or Neon never sleeps), Vercel Log Drains to a log store (e.g. Better Stack or Axiom) since Vercel's built-in log retention is short.
- `SECURITY.md` with a contact address (`hello@wordonthewater.net` until a dedicated `security@` alias exists); `/.well-known/security.txt` with the same `Contact:` and a `Canonical:` of `https://wordonthewater.net/.well-known/security.txt`.
- `docs/runbooks/incident.md`: contain, assess, notify (data-breach notification duties under GDPR/POPIA), fix, review.

### 6.9 Backups and data retention

- Neon point-in-time recovery (≥ 7 days on the paid plan) plus a nightly `pg_dump` (`backup.yml`, read-only role `app_backup`) encrypted with age and stored in a private Cloudflare R2 bucket in Western Europe for 30 days; **restore tested quarterly** (`docs/runbooks/restore-db.md`).
- Retention: unconfirmed subscribers deleted after 7 days; prayer requests after 90 days; contact messages after 12 months; audit logs 1 year; sent outbox rows after 7 days and failed ones after 30 (they hold the recipient's address). Enforced by `/cron/retention` (a daily Vercel Cron job, 03:30 UTC) in our database only: Kit's API cannot delete a subscriber, so unconfirmed Kit subscribers are deleted by hand in the Kit dashboard (monthly).

---
