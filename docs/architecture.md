# Architecture

Moved from CLAUDE.md on 2026-12-28. Section numbers are unchanged. Sections 2 to 5 and 7 to 12.

## 2. Stack (decided)

| Layer | Choice | Why |
|---|---|---|
| Frontend | **Next.js 16 (App Router) + React + TypeScript (strict)** | Server rendering for SEO and fast first paint on mobile (per request because of the nonce CSP, ADR 0007), Server Components, Server Actions |
| Styling | **Tailwind CSS v4** driven by CSS custom-property design tokens | Tokens map 1:1 to the mockup's `--bg`, `--ink`, `--accent` etc.; mobile-first utilities |
| UI primitives | Radix UI / shadcn-style components (copied in, not a dependency black box) | Accessible by default |
| Forms & validation | `react-hook-form` + **Zod** (web), **Pydantic v2** (API) | Validate on both sides; API is the source of truth |
| Backend | **FastAPI** on **Python 3.13**, run with Uvicorn (Gunicorn workers in prod) | Typed, fast, OpenAPI out of the box |
| ORM / migrations | **SQLAlchemy 2.x (async) + Alembic** | Mature, explicit, migration-first |
| Database | **PostgreSQL 18** | Reliable, `citext`, `pgcrypto`, full-text search for later phases |
| Cache / rate limits | **Valkey/Redis** (managed, e.g. Upstash) | Rate limiting, idempotency keys, later sessions/queues |
| Background jobs | **Outbox table drained by Vercel Cron** (plus an immediate best-effort send after the request). Phase 2+: Vercel Queues or QStash if volume needs it | Vercel has no long-running workers; email sending must not block requests and must be retryable |
| Subscriptions and newsletter | **Kit** (kit.com, API v4, API key auth) | Owns the subscriber list, double opt-in confirmation email, unsubscribe links, legal footer and broadcasts (ADR 0008). Our API forwards sign-ups and mirrors the Kit list (webhooks on a paid plan, a daily sync at launch) |
| Transactional email | **Postmark** (assumed, swappable via an `EmailProvider` interface) | Kit has no transactional send API, so prayer and contact notifications still need this |
| Bot protection | **Cloudflare Turnstile** + honeypot field + rate limits | Privacy-friendly, no Google reCAPTCHA |
| Package managers | **pnpm** (web), **uv** (api) | Fast, lockfiles, reproducible |
| Local dev | Docker Compose for Postgres, Redis and Mailpit; web and API run natively (`pnpm dev`, `uvicorn`) | Mirrors Vercel's runtime, which deploys source, not containers |
| CI/CD | **GitHub Actions** | Lint, type-check, test, scan, build, deploy |
| Analytics | **Vercel Web Analytics** (or Plausible) | Cookieless, no consent banner needed, respects privacy |
| Errors / tracing | **Sentry** (web + API) with PII scrubbing; OpenTelemetry-ready structured logs | |

### Hosting: Vercel (decided)

Everything runs on **Vercel**, with data services from the Vercel Marketplace so billing, env vars and preview branches are managed in one place.

| Component | Vercel setup |
|---|---|
| Web (Next.js) | Vercel project `wotw-web` (root `apps/web`), Fluid compute, Node runtime |
| API (FastAPI) | Separate Vercel project `wotw-api` (root `apps/api`) using Vercel's native Python/FastAPI runtime (ASGI app exported from `app/main.py`). Same region as the database |
| Postgres | **Neon via Vercel Marketplace** (pooled connection string, PITR backups, a database branch per preview deployment) |
| Redis | **Upstash Redis via Vercel Marketplace** (HTTP/TLS, serverless-friendly) |
| Scheduled jobs | **Vercel Cron** (`vercel.json` in `apps/api`) calling protected endpoints: drain email outbox (daily 05:00 UTC since 2026-12-04, when the team showed Hobby again, which only allows daily crons; it was every 5 minutes on Pro from 2026-11-21), sync subscriber status from Kit (daily 03:00 UTC), retention cleanup (daily 03:30 UTC, after the sync). The immediate best-effort send after each request still delivers email promptly |
| WAF / DDoS / rate rules | **Vercel Firewall** (managed rules, custom rate-limit rules on form routes, Attack Challenge Mode for emergencies) |
| Bot protection | Turnstile on forms (optionally plus Vercel BotID) |
| DNS | Production domain **`wordonthewater.net`** (registered; `www` redirects to the apex), with DNS hosted at **Squarespace** (Squarespace DNS records pointing the site at Vercel; nameservers are not moved to Vercel). Keep the existing MX records for the `hello@` and `prayer@` mailboxes untouched. Do not put the Cloudflare proxy in front of Vercel; it breaks caching and the firewall's view of client IPs |
| Analytics | Vercel Web Analytics + Speed Insights (cookieless, real-user Core Web Vitals) or Plausible |
| Media (Phase 3 audio) | Vercel Blob (or Cloudflare R2 if bandwidth cost matters) |
| Plan | Start on **Hobby** for Phase 0; moved to **Pro** (~USD 20/month per seat) on 2026-11-21, before public launch (the team showed Hobby again on 2026-12-04), since Hobby is for non-commercial use and Pro adds deployment protection options, more cron frequency and firewall rules |

**Serverless rules that follow from Vercel:**
- No long-running processes or in-memory state; anything stateful lives in Postgres or Redis.
- SQLAlchemy uses Neon's **pooled** endpoint with `NullPool` (let PgBouncer pool) and short timeouts; Alembic migrations use the **direct** (unpooled) URL.
- Keep API function cold starts small: lean dependencies, lazy-import heavy libraries, set `maxDuration` sensibly (10–30 s). Fluid compute is on for both projects (checked 2026-11-17, region `fra1`); on Hobby a function scaled to zero when idle, so the first request after a pause took about 2 s. On Pro (2026-11-21) cold-start prevention is built into Fluid Compute and enabled on both projects (no separate toggle): the first request after 15 minutes idle took 0.95 s for the web page against 0.28 s warm, and the API stayed warm through the outbox cron while it ran every 5 minutes (production_checklist.md, Part B).
- Node: `apps/web/package.json` has `engines.node` 24.x, which overrides the Vercel dashboard's 26.x (the dashboard shows "Project Setting overridden by package.json"). That is intended: production, CI and local all run Node 24.
- Region: pin both projects and the database to the same region nearest the audience (e.g. `fra1`/`lhr1` for Europe/Africa, `iad1` for US). Confirm with Hendrik.
- Cron endpoints check the `Authorization: Bearer $CRON_SECRET` header Vercel sends.

Estimated Phase 1 running cost: USD 0 on Hobby during build; roughly USD 20–40/month on Pro at launch (Neon and Upstash free tiers cover Phase 1 traffic).

---

## 3. Architecture

```
Browser (mobile first)
   │  HTTPS only (HSTS), Vercel Edge Network + Vercel Firewall
   ▼
Next.js on Vercel (apps/web)  ── Server Components render pages (per request, nonce CSP; ADR 0007)
   │  Server Actions / Route Handlers  (the only thing the browser talks to)
   │  server-to-server, HTTPS, service token + forwarded client IP
   ▼
FastAPI on Vercel Functions (apps/api)  ── validation, business rules, auth, rate limits
   │                 ├── Upstash Redis  (rate limits, idempotency)
   │                 ├── Email provider (via outbox, drained by Vercel Cron)
   │                 ├── Kit API (sign-ups via outbox job; Kit webhooks reach the API through /api/webhooks/kit on the web project)
   ▼
Neon PostgreSQL  ── least-privilege role, TLS, encrypted at rest, PITR backups
```

**Key decision — backend-for-frontend (BFF):** the browser never calls FastAPI directly. Next.js Server Actions call the API server-side with a service credential. This removes CORS from the public surface, keeps the API URL and tokens out of the browser, and gives one place for session cookies later. FastAPI still validates everything as if it were public (defence in depth) and rejects any call without the service token. In production the API project's public `*.vercel.app` URL is covered by Vercel Deployment Protection, and only the web project (via a protection-bypass secret) and Vercel Cron can reach it.

Public read-only content endpoints (devotionals, series) may later be exposed directly with caching if needed; that is a deliberate future decision, not a default.

---

## 4. Repository layout (monorepo)

```
word-on-the-water/                (items marked "planned" do not exist yet)
├── CLAUDE.md, README.md, SECURITY.md, REVIEW.md, ai_sdlc.md
├── intent/                       ← one folder per feature not yet built (see ai_sdlc.md)
├── docker-compose.yml            ← local Postgres 18, Valkey, Mailpit
├── docker/postgres/init.sql      ← extensions and local roles (app_migrator, app_runtime)
├── Makefile, pnpm-workspace.yaml, .pre-commit-config.yaml, .env.example
├── scripts/setup_env.py          ← `make setup` writes .env with random local secrets
├── db/ (neon_roles.sql, neon_backup_role.sql)   ← one-off least-privilege roles on Neon (see docs/runbooks/deploy.md)
├── website/landing-page-mockup.html   ← older design reference (superseded by docs/design)
├── .github/
│   ├── workflows/ (ci.yml, security.yml, codeql.yml, zap.yml, neon-preview-cleanup.yml, backup.yml; migrate.yml planned, after launch, see docs/post_launch.md)
│   ├── dependabot.yml
│   └── pull_request_template.md
├── docs/
│   ├── PLAN.md, production_checklist.md, FLUTTER.md   ← the two lists to follow (everything outstanding that is not about launch is in PLAN.md; launch-day steps, including the domain and Kit webhook guide, are in production_checklist.md), native app assessment
│   ├── archive/                  ← finished and retired documents: nav_new.md (the liquid glass navigation: design decisions, build steps and results), landing_page_nav.md (the replaced raised-tab bar), chat.md (scope) and chat_checks.md, landing_page_check.md, kit_setup.md (email DNS), kit_webhook_checks.md, secret_key_instructions.md, threat_plan.md, next-step notes, old checklists
│   ├── kit_email_devotional.md   ← the weekly Kit email end to end: command, test tag, images, errors
│   ├── bible_feature.md, PWA_checklist.md, web_push.md, prayer_crew.md, prayer_crew_checklist.md, login_plan.md, esv_build.md, devotional_format.md, devotionals_series_year_outline.md   ← Bible reader plan, sign-in and ESV plans, PWA steps, Web Push plan (decided 2026-11-16, planned after the PWA), devotional file format, the year's series plan (all 52 weeks, from Advent 2026)
│   ├── design/                   ← mockups, one folder per feature (index in design/README.md)
│   ├── reviews/                  ← dated code reviews
│   ├── adr/                      ← 0001 to 0013
│   ├── runbooks/                 ← deploy.md, incident.md, restore-db.md, rotate-secrets.md, chat.md
│   └── threat-model.md, privacy.md
├── apps/
│   ├── web/                      ← Next.js 16
│   │   ├── AGENTS.md             ← generated by Next: read node_modules/next/dist/docs first
│   │   ├── src/proxy.ts          ← per-request CSP nonce (Next 16 name for middleware); src/instrumentation.ts beside it
│   │   ├── src/app/ (layout.tsx, page.tsx, not-found.tsx, error.tsx, api/health/route.ts, api/webhooks/kit/route.ts (forwards Kit webhooks to the API),
│   │   │   thank-you/page.tsx (where Kit sends a subscriber after confirming), devotionals/[slug]/page.tsx, content/[kind]/[slug]/[version]/[file]/route.ts for content images (the version is a content hash that busts caches),
│   │   │   bible/page.tsx and bible/[version]/[book]/[chapter]/page.tsx, behind BIBLE_ENABLED,
│   │   │   series/page.tsx and series/[slug]/page.tsx (the series archive),
│   │   │   videos/page.tsx and videos/advent/page.tsx, behind VIDEOS_ENABLED,
│   │   │   privacy/page.tsx (the public privacy policy), robots.ts, sitemap.ts, opengraph-image.tsx, .well-known/security.txt/route.ts)
│   │   │   └── planned: prayer and contact forms,
│   │   │       (admin)/ for Phase 2
│   │   ├── src/app/ also holds manifest.ts, icon.svg (the master icon) and apple-icon.png; public/icons and public/screenshots hold the PNGs they list, and public/email holds the weekly email banners (never rename or replace one an email has used)
│   │   ├── src/content/landing.ts ← all landing page copy as typed data
│   │   ├── src/content/chat.ts, bottom-nav.ts ← the chat wording and the phone bottom bar labels
│   │   ├── src/content/privacy.ts ← the public privacy policy as typed data; written from docs/privacy.md, keep the two in step; the launch check scans it
│   │   ├── src/components/ (layout/, sections/, devotional/, bible/, signup/, ui/, chat/, videos/, series/, content-image.tsx, theme-toggle.tsx)
│   │   │   └── bible/: reader, passage-popover (lg and up), passage-sheet (below lg), picker-parts, use-passage-picker, chapter-nav, version-switcher
│   │   │   └── layout/: header, mobile-menu, footer; the phone bar: bottom-nav, bottom-nav-host (leaves it off the Bible reader), bottom-nav-icons, glass-tab (shared tab classes), glass-pill, hide-bar-on-scroll; bible/shore-button and chapter-nav; chat/: undo-toast (the Undo shelf), countdown-ring, chat-return, use-keyboard-open; lib/chat/: cleared (the chat just cleared, kept in memory for Undo), screen (phone or drawer)
│   │   ├── src/lib/ (api-client.ts, env.ts, csp.ts, security-headers.ts, scripture.ts, theme.ts, sentry.ts,
│   │   │   signup.ts, signup-state.ts, signup-draw.ts (the sign-up form logic), kit-webhook.ts (the webhook forwarder),
│   │   │   nav/ (pill-spring, pill-motion, tabs, hide-on-scroll, follow-scroll),
│   │   │   actions/ (subscribe, theme, chat), devotionals/: loader, schema, series, series-view, series-archive, series-text, email, kit-broadcast; bible/: books, picker, passage source, USFM import; esv/: Crossway's API, parser and markup check)
│   │   ├── content/ (devotionals/, series/, bibles/) ← devotionals as markdown with front matter, see docs/devotional_format.md; bibles/ is generated BSB and WEB chapter JSON (about 15 MB, `pnpm build:bible`)
│   │   ├── content/videos/advent.yml ← the Advent video series, read by src/lib/videos; src/lib/actions/video-consent.ts saves the YouTube choice
│   │   ├── content/site/founder/henno-surfing.jpg ← writer photo, served through the hashed content route
│   │   ├── scripts/ (check-placeholders.mts, check-devotionals.mts, build-bible.mts, check-esv.mts, build-chat-topics.mts, broadcast-devotional.mts, make-icons.mts, make-screenshots.mts) ← launch gates, the Bible importer, the chat topics, the Kit draft command and the icon and screenshot makers, run with pnpm
│   │   ├── src/styles/tokens.css ← design tokens from the mockup
│   │   ├── tests/ (unit/, e2e/ with fixtures.ts and stub-api.mts), vitest.config.ts, playwright.config.ts, lighthouserc.json
│   │   └── vercel.json           ← region, ignored builds
│   └── api/                      ← FastAPI
│       ├── pyproject.toml, uv.lock, alembic/ (env.py, versions/)
│       ├── app/
│       │   ├── main.py, openapi_export.py
│       │   ├── core/ (config, errors, logging, middleware, observability, rate_limit, security; crypto planned)
│       │   ├── db/ (base, ids, session)
│       │   ├── models/ (subscriber, prayer_request, contact_message, email_outbox, audit_log)
│       │   ├── routers/ (health, cron, v1 (subscribers), chat, webhooks (Kit); planned: prayer, contact, admin/)
│       │   ├── services/ (subscribers, kit_jobs, kit_events, bot_checks, idempotency, outbox, email_templates, kb, kb_search, chat_guards, chat, with the generated `app/data/faith_kb.json` and its markdown source in `kb/`)
│       │   ├── integrations/email/ (base, console, smtp, postmark, factory); integrations/turnstile.py
│       │   ├── integrations/kit/ (client, factory, webhook signature check, webhook_endpoint registration tool)
│       │   ├── jobs/ (drain_outbox, retention, sync_kit)
│       │   └── schemas/ (subscribers, kit_webhook; prayer and contact come with their steps)
│       ├── tests/ (unit tests at the top level; integration/ against real Postgres, Valkey, Mailpit)
│       └── vercel.json           ← region, maxDuration, ignored builds, cron
└── packages/
    └── api-types/                ← openapi.json and src/schema.d.ts, generated by `make types`
```

Layering rule for the API: `routers → services → models/db`. Routers handle HTTP only; services hold logic and are unit-testable without HTTP; integrations are behind interfaces so they can be faked in tests.

---

## 5. Mobile-first design system

- **Write base styles for ~360px wide screens first**, then add `sm`/`md`/`lg` enhancements. Never design desktop and shrink.
- Breakpoints (Tailwind): `sm 640`, `md 768`, `lg 1024`, `xl 1280`. The mockup's ad-hoc 420/520/760/800/860/900 breakpoints are consolidated onto these.
- **Design tokens** (`tokens.css`) carry the mockup's variables: `--bg --surface --ink --muted --line --accent --on-accent --accent-ink --deep --on-deep --on-deep-muted --accent-on-deep`. Two schemes, Dawn patrol (light) and Night swell (dark), per `docs/design`; dark mode via `prefers-color-scheme` plus a user toggle stored in a cookie (so SSR renders the right theme with no flash). Only tokens change if the colours are revised.
- **Fonts:** Barlow Condensed (display), Barlow (UI), Lora (devotional body). Self-host via `next/font` (no Google Fonts request, better privacy and performance), `display: swap`, subset to Latin.
- Readable measure `62ch` for devotional text; base font size ≥ 16px (prevents iOS zoom on inputs); line-height 1.5–1.7.
- **Touch targets ≥ 44×44px**, spacing ≥ 8px between targets. Mobile navigation: sticky header with a single primary CTA ("Follow", to Instagram; the icon alone below 375px) and an accessible menu (Radix Dialog/Sheet) replacing the hidden desktop nav. The theme toggle sits at the top right of the header from `lg` and as a Theme row at the foot of the menu below `lg`.
- **Small text on the accent** (orange or teal) uses `--on-accent`; the usual navy is too faint. The landing page's buttons are pills (`components/ui/pill.ts`, server components only). `components/ui/button.tsx` is for the other pages and browser components: `app/error.tsx` writes its own button, because importing the shared one duplicated its styles in the landing page's JavaScript and broke the budget.
- Respect `prefers-reduced-motion`; respect safe-area insets (`env(safe-area-inset-*)`) for notched phones.
- Images: `next/image`, AVIF/WebP, explicit sizes, lazy below the fold. Logo as inline SVG using `--logo-ring`/`--logo-wave` tokens as in the mockup.
- Forms on mobile: correct `type`/`inputmode`/`autocomplete` (`email`, `given-name`), visible labels (not placeholder-only — fix from mockup), inline errors announced via `aria-live`.
- **Phone and tablet bottom bar (liquid glass, 2026-11-28; decisions and steps in [nav_new.md](archive/nav_new.md), mockups in `docs/design/navigation/landing_nav_new.html` and `new_nav_chat.html`):** below `lg`, a floating see-through capsule (at most 440px, centred on tablets), shown on the site and in the chat when the Bible reader and the chat are both on, and in the Bible reader whenever it is on. Three equal tabs; none is ever marked current. Site: Devotional (the latest published), Bible, Ask the Word (opens the chat in place); on a devotional page **Shore** takes Devotional's place and goes to `/`. Chat: Devotional, Bible, Shore, under a floating message pill; the bar hides while the keyboard is open. Bible reader: Previous and Next as chevrons over the short name ("Start" and "End" at the ends of the Bible) with Shore, or Your chat, between. `/bible` only redirects, so the bar of the page before stays until the chapter arrives.
  - **Movement:** a spring-driven pill under the pressed tab, and hold and slide (releasing over a tab opens it). The site and reader bars hide after more than 40px of scrolling in either direction and return 400ms after scrolling stops; they are always shown within 8px of the top and 24px of the end. A hidden bar stays in the accessibility tree and keyboard focus brings it back. Reduced motion removes the movement.
  - **Leaving the chat on a phone** clears the thread, the draft and the way back. "Chat cleared" and Undo (with a ring counting down 8 seconds; focus on Undo holds the timer) appear as a shelf on the bar, one pane of glass that grows out of it and settles back; kept in memory only; a verse link never clears. The chat does not focus its message box on a phone. Desktop is unchanged.
  - **Rules for changing it:** the shelf is a separate pane behind the bar, not inside the `<nav>` (its `role="status"` area must stay in the page, and the pill treats every link and button in a bar as a tab). In layout its top edge never moves: it changes height downwards (`--shelf-h`) and a `translate` holds its bottom edge, because moving a top edge counts as layout shift (three scrolls once scored 0.07; Lighthouse never opens the chat, so only the e2e checks see it). Reduced transparency, increased contrast, forced colours and browsers without blur get a solid pane.
- **Installable PWA (Phase 1):** the site must feel like an app on a phone. Read `node_modules/next/dist/docs/01-app/02-guides/progressive-web-apps.md` and `.../03-file-conventions/01-metadata/manifest.md` first. The step-by-step build is in [PWA_checklist.md](archive/PWA_checklist.md).
  - `app/manifest.ts` returning `MetadataRoute.Manifest`: `name`, `short_name` ("WotW"), `description`, `id`, `start_url` and `scope` `/`, `display: "standalone"` (no `orientation` lock, which fails WCAG 1.3.4), `lang`, `categories`, `background_color` and `theme_color` (both Night swell navy from `THEME_COLORS`), `shortcuts` (Start here, and Bible while `BIBLE_ENABLED` is on) and narrow `screenshots` (the landing page, a devotional and the Bible reader while it is on), made by `pnpm make:screenshots`.
  - Icons: 192 and 512 px PNG, a 96 px icon for the shortcut, a 512 px maskable icon (logo inside the safe zone), `app/icon.svg`, and `app/apple-icon.png` (180 px) for iOS, all rendered from the one master `src/app/icon.svg` by `pnpm make:icons` (rerun it and commit the PNGs when the logo changes).
  - `export const viewport` with `themeColor` per colour scheme (light and dark media queries) and `viewport-fit=cover`; `metadata.appleWebApp` for the iOS home-screen launch.
  - The manifest and the icons cannot follow the light and dark theme, so there is one navy pair for both; the browser bar colour on the page itself still follows the scheme through `viewport.themeColor`.
  - One service worker (`public/sw.js`) shows an offline page and Web Push notifications ([web_push.md](web_push.md)); offline reading is still Phase 3 and would go in the same file. Neither is Phase 1.

### Performance budgets (enforced in CI with Lighthouse CI on a mobile profile)

| Metric | Budget |
|---|---|
| LCP (mobile, 4G) | < 2.0 s |
| CLS | < 0.05 |
| INP | < 200 ms |
| JS shipped on landing page | < 166 KB gzipped (ADR 0010; React and Next alone are about 120 KB) |
| Lighthouse Performance / Accessibility / Best Practices / SEO | ≥ 95 / 100 / 100 / 100 |

### Accessibility

Target **WCAG 2.2 AA**. Semantic landmarks and headings (as in the mockup), skip link, focus-visible styles, colour contrast checked for every scheme, `axe` checks in Playwright on every page, keyboard-only and screen-reader (VoiceOver iOS, TalkBack) manual pass before each release.

---

## 7. Data model (Phase 1, with room to grow)

All tables: `id UUID` (v7 preferred), `created_at`, `updated_at` (timestamptz, UTC). Use `citext` for emails.

```
subscribers                     -- mirror of Kit; Kit is the source of truth for the list
  id, email citext unique, first_name varchar(80) null,
  status enum(pending, active, unsubscribed, bounced),
  kit_subscriber_id bigint null,   -- added in 1.3
  consent_text_version, consent_at, confirmed_at, unsubscribed_at,
  source varchar(40)            -- e.g. "landing_hero", "landing_footer"
  -- status is updated from Kit: by webhooks (activated, unsubscribed, bounced, complained) on a paid plan, by the daily sync at launch
  -- the confirm and unsubscribe token columns are dropped in 1.3: Kit issues those tokens

prayer_requests
  id, first_name varchar(80) null, email citext null (for a reply, optional),
  body_ciphertext bytea, key_id varchar(40),
  share_with_team boolean, wants_reply boolean,
  status enum(new, prayed_for, replied, archived),
  delete_after timestamptz

contact_messages
  id, name, email, subject, body, status, delete_after

email_outbox                    -- transactional outbox pattern
  id, template, to_address, payload jsonb, status enum(pending, sent, failed),
  attempts, last_error, next_attempt_at

audit_log
  id, actor_id null, action, entity_type, entity_id, ip_hash, metadata jsonb

-- Phase 2 (create via migrations when the phase starts, not now)
users, roles, user_roles, sessions, devotionals, series, scriptures, tags, media_assets
```

Subscriber confirm and unsubscribe tokens and links are issued and expired by Kit; we store none. The `email_outbox` also carries retryable `kit_subscribe` jobs.

---

## 8. API design (FastAPI)

- Versioned under `/v1`. JSON only. Consistent error shape: `{ "error": { "code": "rate_limited", "message": "…" } }`. No stack traces in responses.
- OpenAPI schema generated in CI → TypeScript types in `packages/api-types` (via `openapi-typescript`) so the web client is type-safe. Disable `/docs` and `/openapi.json` in production (or protect them).

Phase 1 endpoints:

| Method | Path | Purpose |
|---|---|---|
| GET | `/health/live`, `/health/ready` | Liveness; readiness checks DB + Redis |
| POST | `/v1/subscribers` | Validate, then create the subscriber in Kit and add it to the double opt-in form via the outbox (always 202, same body). Kit sends the confirmation email |
| POST | `/v1/webhooks/kit` | Kit webhook receiver (built, not registered at launch): signature verified, updates subscriber status (no service token; the signature is the auth). Kit cannot pass the API project's login wall, so it calls `POST /api/webhooks/kit` on the web project, which forwards the raw body and signature and adds the bypass secret server-side |
| POST | `/v1/prayer-requests` | Submit a prayer request (202) |
| POST | `/v1/contact` | Submit a general message (202) |
| various | `/v1/auth/*`, `/v1/crews/*`, `/v1/crew-prayers/*` | Prayer crew (proposed, ADR 0012, [prayer_crew_checklist.md](prayer_crew_checklist.md)): magic-link sign-in and sign-out, crews, invites, accept and decline, leave, prayer requests and per-person sharing. Session cookie required, default deny |
| POST | `/v1/chat/messages` | Ask the Word (built, behind `CHAT_ENABLED`, step 1.10): answer a question or follow-up from the local knowledge base. Stateless (the body carries `last_entry_id` and `seen_entry_ids`), rate limited, replies are `answer`, `clarify`, `no_answer`, `crisis`, `smalltalk` or `rejected`. Plan in [chat.md](archive/chat.md) |
| POST, DELETE | `/v1/push/subscriptions` | Turn Web Push on or off (behind `WEB_PUSH_ENABLED`, [web_push.md](web_push.md)): the push address is validated against an allow-list; DELETE always answers 204; rate limited |
| POST | `/v1/push/broadcasts` | Send a notification typed by hand (a dry run unless `send`); `GET /cron/push-drain` finishes an interrupted send |

Settings via `pydantic-settings`, failing fast at startup if required secrets are missing. Blank environment values count as unset.

**Implemented so far:** `GET /health/live`, `GET /health/ready` (database and Redis), `GET /v1/ping` (service token required; stands in for the default-deny `/v1` router) and `GET /cron/drain-outbox`, `GET /cron/sync-kit` and `GET /cron/retention` (`CRON_SECRET`). Of the Phase 1 endpoints in the table above, `POST /v1/subscribers` exists (step 1.3: rate limits it (5 an hour per address, 3 per email), honours an `Idempotency-Key`, checks the honeypot, the minimum time and Turnstile, stores the pending subscriber and queues the Kit call, which is tried right after the response and retried by the cron; `POST /v1/chat/messages` answers the chat from the local knowledge base (service token, 30 messages per 10 minutes per address, honeypot and minimum time, 503 when `CHAT_ENABLED` is unset, no message text in logs or Sentry); `POST /v1/webhooks/kit` verifies Kit's signature and mirrors subscriber status (the forwarder `/api/webhooks/kit` on the web project is built too; registering the webhook in Kit needs the live domain, see `docs/archive/production_checklist.md`). The sign-up form has been proven end to end on a Vercel preview (2026-11-08). The web sign-up form (a `useActionState` form with a Server Action in the `SubscribeBand`, `#subscribe`, on the landing page and every devotional) and `/thank-you` are built; Turnstile loads only when the form is near the screen or used); the prayer and contact endpoints arrive in steps 1.4 and 1.5.

---

## 9. Frontend conventions (Next.js)

- Server Components by default; `"use client"` only for interactive islands (forms, menu, theme toggle).
- Pages render **per request** (required by the nonce-based CSP, see ADR 0007); static assets are still CDN-cached. Forms post via Server Actions with progressive enhancement (they work before JS hydrates).
- `src/lib/env.ts` validates env vars with Zod at build/start.
- **Add to Home Screen banner:** `InstallHost` in the layout (phones and tablets, never when opened from the home screen) loads the banner only after a little scrolling, to protect the landing page budget. The rules are in `src/lib/install/notice.ts`, the steps also live at `/install` (linked from the phone menu), and e2e tests start with it marked as added (`playwright.config.ts`).
- SEO: `generateMetadata`, Open Graph image, `sitemap.ts`, `robots.ts`, JSON-LD (`Organization`, later `Article` for devotionals), canonical URLs.
- PWA: `app/manifest.ts`, icons and `viewport.themeColor` are part of the shell and are tested (manifest, icon and metadata unit tests; `tests/e2e/pwa.spec.ts` checks the manifest and icons load under the CSP). See section 5.
- Feature flags (simple env-based to start) gate Phase 2 routes so the framework exists but isn't public.
- Content in Phase 1 lives in the repo. Landing copy is typed data in `src/content/landing.ts`. Devotionals are markdown files with front matter in `apps/web/content/devotionals`, grouped by series in `content/series`, validated by `src/lib/devotionals` and shown from their `publishAt` date (UTC) with no redeploy; `pnpm check:devotionals` and `pnpm check:placeholders` are the gates. Set `DEVOTIONAL_TODAY` to preview another day. Devotionals are credited to "H". Phase 2 decides between DB-backed content with an admin UI (default plan) or a headless CMS (see §15).
- **Landing page (design 13b, [landing_app.md](archive/landing_app.md)):** one hero in the page, arranged by CSS at `md`: navy on phones (headline, verse, buttons, introduction, then a small surfboard riding the week's swell to Saturday), orange from 768px (buttons before the verse, a large board at the right edge). The punchline button must show on a 375x667 phone without scrolling, and the big board must never cover words, with or without the web fonts (`tests/e2e/hero.spec.ts`). The swell is a fixed SVG, not live data. **Saturday's surf report** (`surf-report.tsx`) shows one devotional of the latest devotional's series: week, date, conditions in large type with a wave, title, first pull quote and a link, over the season's swell: one swell of bars across the series, sliced by week with its date, where a published week can be chosen. It uses radio buttons and CSS only (`.surf-report` in `globals.css`, up to 13 weeks, checked by a unit test); the reports share one grid cell so the switcher never moves. The heights are decoration (`lib/devotionals/swell.ts`). A finished series says when the next starts. **Watch this week's reel** plays the devotional's `reelVideo:` (an MP4 in a public Vercel Blob store, `preload="none"`, no script, [ADR 0014](adr/0014-weekly-reels.md)); `reelPoster:` names a frame saved as `reel-poster.jpg` in the devotional's folder, shown until Play); `reelWords:` gives screen readers the words on it, and "Watch on Instagram" appears once `reel:` holds the Instagram address. Without a video the panel links to the reel or the profile. Instagram is never embedded. Shrink a reel with `swift apps/web/scripts/compress-reel.swift <in> <out>` (Mac only). The CSP allows media from `*.public.blob.vercel-storage.com`. The sign-up band asks "Prefer it by email?" on this page only.
- **Page changes and smooth scrolling:** `<html>` carries `data-scroll-behavior="smooth"`. Next 16 no longer pauses the `scroll-behavior: smooth` in `globals.css` during a page change, and without the attribute a tap from the top of the landing page opened the devotional at its Subscribe band (the router scrolls several elements and the smooth scroll won). `tests/e2e/bottom-nav.spec.ts` covers it.
- **Bible reader (behind `BIBLE_ENABLED=1`, plan in [bible_feature.md](archive/bible_feature.md)):** BSB and WEB are public domain and live in the repo as generated JSON (`apps/web/content/bibles`, built from USFM by `pnpm build:bible`, traced only into `/bible/**` so no other route ships them); the ESV comes from the Crossway API, never stored (see the ESV bullet below). One URL per passage: `/bible/<version>/<book>/<chapter>?v=16-18`. Picker: from `lg` a passage button opens a three-column popover (books with a filter, chapters in pages of 25, a verse grid where one click is one verse and a second click a range); below `lg` a bottom sheet with Book, Chapter and Verses tabs that show the current choice. Nothing applies until Read. The choice logic is shared (`use-passage-picker.ts`, `picker-parts.tsx`); every mounted picker needs its own radio group name (`useId`), because two pickers sharing a name become one group. The last Bible read (`bible-version`) and the passage you were reading (`bible-passage`, validated against the real books and chapters) are kept in first-party cookies, so `/bible` resumes there and a first visit opens John 3:16.
- **ESV (behind `ESV_ENABLED=1` with `ESV_API_KEY`, built and released 2026-12-13; [esv_build.md](archive/esv_build.md)):** `apps/web/src/lib/esv` asks Crossway for one chapter with `cache: "no-store"` and takes only text from the returned HTML (parse5). Nothing is cached or stored. A failure shows a link to the chapter on esv.org and logs only its reason. Six chapters over half their book (Obadiah, Philemon, 2 and 3 John, Jude, Haggai 2) are never asked for. ESV pages carry the notice and the esv.org link, are `noindex` and disallowed in `robots.txt`, and their metadata fetches nothing (Next prefetches it, and each fetch counts against the limit). Crossway bars AI systems from the text: agents never call the API with the real key or read real ESV pages; tests use invented text, and `pnpm check:esv` prints markup structure only.
- **Ask the Word chat (built, behind `CHAT_ENABLED`, scope in [chat.md](archive/chat.md)):** a client component loaded with a dynamic import on first click (landing JS budget untouched), Radix Dialog as a right-hand drawer from `lg` and a full-height sheet below it. Answers are knowledge base text rendered as plain text (no HTML, no external links; verse references link to the Bible reader). Follow-up buttons send entry ids. The thread is kept in `sessionStorage` only, with a Clear chat button. Without JavaScript or with the flag off, the button is a mail link to `hello@wordonthewater.net` (there is no contact form at launch).
- **BibleProject videos (behind `VIDEOS_ENABLED=1`, released; plan in [bibleproject.md](archive/bibleproject.md), decision in [ADR 0013](adr/0013-third-party-video-embeds.md)):** `/videos` (a shelf) and `/videos/advent` (one `<details>` row per week, this week's or `?week=` open). Series are YAML in `apps/web/content/videos`, checked by a unit test on the real file; each names the devotional series whose art is its banner (both colour versions load eagerly, because the banner is the largest paint: lazy loading failed the LCP budget). Nothing loads from YouTube until the visitor has accepted it (a banner on those two pages, in the page and not a pop-up; cookie `youtube-consent`, six months; "Cookie settings" in their footer) and tapped Play. With the flag on, the menu, header, "What's coming" card, sitemap, `frame-src` and privacy policy change too; with it off they do not. The credit and link to BibleProject beside each video are a condition of their terms.
- **Series archive (`/series`, design in [series_archive.html](design/devotional/series_archive.html), options B1 and C2):** the home shows the series with the newest published devotional large ("This season" while weeks are still to come, "Latest series" once complete) and every other series as a cover under "Past series"; `/series/<slug>` shows the art, the description, a numbered path of weeks (published weeks are links, the rest dimmed with "Coming <date>") and a sticky "Start at week 1" bar below `lg`. A series appears once one of its devotionals is published (`src/lib/devotionals/series-archive.ts`). Dates follow one rule: a date says when a week arrives, so only a week not yet out has one. A past-series cover shows its months ("Nov–Dec 2026"), the side list on a devotional page drops its dates once every week is out, and the Previous and Next cards read "Week N" ("Coming 12 December" for a week still to come). Entry points: a Series link in the header and menu, "See all series" on the landing page, and the breadcrumb on each devotional. A series' `artFocus: low` in `series.yml` keeps the lower part of tall art in view when cropped wide.
- **Scripture copyright:** ESV quotations follow Crossway's free terms (api.esv.org). The footer on every page except the Bible reader (which fills the screen with no footer, decided 2026-11-15, and shows only the public-domain BSB and WEB) carries the full standard notice, the line "Users may not copy or download more than 500 verses of the ESV Bible or more than one half of any book of the ESV Bible", and a link to www.esv.org (its own 44px row). Each quotation is labelled "(ESV)". **The reader has no footer, so its ESV pages show the Crossway notice and the www.esv.org link themselves.** Do not publish more than 500 verses or half a book on a page; treat 25% of the work as the stricter limit. The free terms cover non-commercial sites only: no charges, donations, advertising or sponsorship without a Crossway license. A full in-app Bible would also need a license, or a public-domain version such as the BSB or WEB. Keep scripture references structured (`book`, `chapter`, `verse`) so translations can be swapped.

---

## 10. Testing strategy

| Level | Tools | Expectation |
|---|---|---|
| API unit | pytest, pytest-asyncio | Services and validators, ≥ 85% coverage on `services/` |
| API integration | pytest against real Postgres, Valkey and Mailpit (Docker Compose locally, GitHub Actions service containers in CI), `httpx2` test client | Every endpoint incl. rate limit, enumeration-safety and token expiry cases |
| Web unit/component | Vitest + Testing Library | Forms, validation messages, theme toggle |
| E2E | **Playwright** on mobile viewports (iPhone 13/SE, Pixel 7) + desktop Chromium/WebKit/Firefox | Sign-up flow end to end using Mailpit, prayer form, navigation |
| Accessibility | `@axe-core/playwright` | Zero serious/critical violations |
| Performance | Lighthouse CI (mobile) | Budgets in §5 |
| Security | ZAP baseline scan (weekly, `zap.yml`; against staging once there is one) | No high findings |

Rule: write tests first (red, green, refactor) for all logic; a bug fix comes with a test that fails before the fix. `docs/PLAN.md` has the full testing approach and definition of done.

Browser test rules learned from flaky tests (details in [nav_new.md](archive/nav_new.md)):
- A spec that opens its own browser contexts imports `test` from `tests/e2e/fixtures.ts`, which closes them; left open, they slowed later WebKit tests until they timed out.
- Do not judge motion from whichever frames get drawn: step the element's animations to set times. Do not poll for a state that lasts a moment: record each change.
- Wait for the redraw before comparing screenshots, and wait for a closing dialog to hand focus back before moving focus.
- This Mac's WebKit test browser draws no `backdrop-filter`: judge blur on a real iPhone.

---

## 11. Environments and CI/CD

Environments: **local** (Docker Compose for data services, Mailpit catches email, Turnstile test keys) → **preview** (Vercel preview deployment of web and API for every PR, each with its own Neon database branch via the Neon–Vercel integration) → **staging** (a custom Vercel environment on Pro, or a long-lived `staging` branch with its own domain) → **production**.

Deployment is done by **Vercel's Git integration**; GitHub Actions does not build or upload the app. Monorepo settings: each Vercel project has its Root Directory set and an "Ignored Build Step" (`npx turbo-ignore` or a `git diff` check) so a docs-only change doesn't redeploy both apps.

`ci.yml` on every PR and push to `main`: **API** (ruff, format check, mypy, migrations, pytest with an 85% coverage gate on `services/`, against Postgres, Valkey and Mailpit service containers), **Web** (eslint, prettier, tsc, Vitest, build), **types** (`make types-check` fails if the generated API types are stale) and **e2e** (Playwright on iPhone SE/13, Pixel 7, desktop Chromium/WebKit/Firefox). `security.yml` runs gitleaks, pip-audit, Bandit, pnpm audit and OSV-Scanner (also weekly). `codeql.yml` covers TypeScript and Python. `neon-preview-cleanup.yml` deletes a PR's Neon preview branch when the PR closes (Free plan limit of 10 branches). `zap.yml` runs a ZAP baseline scan of a local production build weekly and on demand and fails on a High finding (against staging once there is one). Lighthouse CI is the `lighthouse` job in `ci.yml` (real throttling, with the Bible reader and chat on so it measures the bottom bar) and axe runs in the e2e suite. All actions are pinned to commit SHAs and workflows default to read-only permissions.

**Branch protection on `main`:** pull request required, 10 required checks, 1 approving review, no force-push or deletion, linear history, conversations resolved. Admins are not enforced, so the owner merges with `gh pr merge --admin` once checks are green (a solo owner cannot approve their own PR).

`migrate.yml` (planned after launch and before Phase 2, see [post_launch.md](post_launch.md); until then migrations run by hand, apply first and promote second) on merge to `main`: run Alembic migrations against production with the direct (unpooled) `app_migrator` URL, gated by a **manual approval** GitHub Environment, *before* Vercel promotes the new production deployment (production auto-promotion is turned off; promotion happens after migrations succeed and smoke tests pass against the staged deployment). Preview branches run migrations on their own Neon branch in the Vercel build step. Rollback is Vercel **Instant Rollback** to the previous deployment. Migrations must be backward compatible (expand → migrate → contract) so a rollback of app code is always safe.

Conventional Commits; small PRs; every PR uses the template (what, why, screenshots on mobile, security considerations, tests).

---

## 12. Email

Two systems, split by purpose:

| Kind | System | Mail |
|---|---|---|
| Subscriber-facing | **Kit** | Double opt-in confirmation, welcome, weekly devotional broadcasts. Kit adds the unsubscribe link and legal address |
| Transactional | **Postmark** via `EmailProvider` and the outbox | Prayer-team notification, contact notification, prayer-request received (to requester, optional) |

- **Kit integration:** API v4 at `https://api.kit.com/v4`, `X-Kit-Api-Key` header (an API key is right for automating our own account; OAuth is only needed for multi-account apps and bulk endpoints). Sign-up: create the subscriber as `state: "inactive"` (`POST /subscribers`, an upsert; the default `active` would skip double opt-in), then add it to the double opt-in form by id, and Kit sends the confirmation (proven in the 1.3 spike); unsubscribe: `POST /subscribers/{id}/unsubscribe`. Webhooks (paid Kit plans only, skipped at launch) via `POST /webhook_endpoints` with events `subscriber.activated`, `subscriber.unsubscribed`, `subscriber.bounced`, `subscriber.complained`. Broadcasts (built in 2.4, proven 2026-11-14): `POST /broadcasts` creates a draft only (`send_at` null, `public` false). `PUT /broadcasts/{id}` with `send_at` schedules it, and a PUT resets every field it does not carry, so every field (sender, audience, template) is sent each time. A new broadcast defaults to all subscribers, so the audience is always explicit. The Text only template adds the unsubscribe link and postal address itself (plus a "Built with Kit" badge on the free plan) and drops blockquote styling, so our HTML carries inline styles. Sent broadcasts cannot be deleted through the API. The preview and live keys are the same Kit account. The weekly steps and the image rule are in [kit_email_devotional.md](kit_email_devotional.md), the file format in [devotional_format.md](devotional_format.md); details and open points are in ADR 0008.
- **Kit is the list's source of truth.** Our `subscribers` table is a mirror for status, consent evidence and retention. If the two disagree, Kit wins.
- Kit failures never lose a sign-up: the call runs from the outbox with retries.
- **Domain and addresses.** The domain is `wordonthewater.net`. Two mailboxes are registered:

  | Address | Used for |
  |---|---|
  | `hello@wordonthewater.net` | Public contact address; `From` and `Reply-To` of all outgoing mail (Kit newsletters and confirmation, Postmark transactional); recipient of contact-form notifications; security reports until a `security@` alias exists |
  | `prayer@wordonthewater.net` | Public prayer address on the page; recipient of prayer-request notifications from Postmark; reply address for prayer follow-ups |

  The addresses live in configuration, not code: `EMAIL_FROM` (`Word on the Water <hello@wordonthewater.net>`), plus the notification recipients `PRAYER_INBOX` and `CONTACT_INBOX`, set per environment. Preview and local runs never use the real addresses (Mailpit locally, test inboxes in Preview).

  **Both addresses are Squarespace email forwards to Hendrik's own mailbox; there is no hosted mailbox.** Consequences: nothing sends mail as these addresses except Kit and Postmark, so no mailbox provider belongs in SPF; forwarded mail can fail SPF or DMARC at the final mailbox, so delivery of notifications is tested end to end (step 1.9) and, if forwarding proves unreliable, `PRAYER_INBOX` and `CONTACT_INBOX` point straight at the destination mailbox while the public addresses stay `hello@` and `prayer@`; replying as `hello@` or `prayer@` needs "send mail as" set up in the receiving mailbox, otherwise replies come from the personal address.
- Domain authentication before launch, on the root domain because the `From` addresses are on it: **SPF** (one record that includes Postmark and Kit; keep anything Squarespace's email forwarding already put in the existing record and edit it, never add a second), **DKIM** for each sender, **DMARC** at `_dmarc.wordonthewater.net` (start `p=none` with reporting to `hello@wordonthewater.net`, move to `quarantine`), a custom return-path per sender, and Kit's own sending-domain setup. Only one SPF record may exist; merge the includes. The domain already publishes DMARC `p=reject` with strict alignment and an SPF of `include:mailgun.org` only (found 2026-11-14): until Kit and Postmark sign with DKIM for `wordonthewater.net`, their mail from `hello@` is very likely rejected (production_checklist.md, Parts E and K).
- Transactional templates: plain-text part always included; mobile-friendly HTML.
- Every newsletter has a working one-click unsubscribe and the physical/contact details required by law (Kit supplies both; verify in a test send).
- Tests mock Kit with a fake server and never call real Kit; Preview and Development use a separate Kit test form or account.

---
