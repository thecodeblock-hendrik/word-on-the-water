# Word on the Water

Christian ministry web app publishing devotionals and Bible teaching for surfers and anyone who feels the swell of life.

- Plan and progress (the one document to follow): [PLAN.md](docs/PLAN.md)
- Launch-time steps: [production_checklist.md](docs/archive/production_checklist.md). Work decided for after the launch, in one list: [post_launch.md](docs/post_launch.md)
- Rules and commands: [CLAUDE.md](CLAUDE.md); [architecture](docs/architecture.md), [security](docs/security.md), [status and decisions](docs/decisions.md)
- How features are built: [ai_sdlc.md](ai_sdlc.md)
- Adding a devotional: [devotional format](docs/devotional_format.md); the weekly Kit email: [kit_email_devotional.md](docs/kit_email_devotional.md). Landing page review: step 1.11 in [docs/PLAN.md](docs/PLAN.md)
- Decisions: [docs/adr](docs/adr). Security: [threat model](docs/threat-model.md), [privacy](docs/privacy.md), [SECURITY.md](SECURITY.md). Operations: [docs/runbooks](docs/runbooks)

## Status

Phase 0 (foundations) is complete. Phase 1 (the public landing page) is built and the site has been **live on `wordonthewater.net` since 2026-11-21** and launched on **Saturday 28 November 2026**. What the launch checklist still has open is in [docs/archive/production_checklist.md](docs/archive/production_checklist.md), and what we decided to do afterwards is in [docs/post_launch.md](docs/post_launch.md).

Built and checked on the live domain:
- the landing page with its real copy, light and dark themes, the privacy page and the devotional pages (five Advent devotionals, one a week from launch day; the last on 26 December). Next: the Wind & Sea series from 2 January 2027 and a series archive at `/series` (merged, awaiting promotion), with the year's plan in [docs/devotionals_series_year_outline.md](docs/devotionals_series_year_outline.md);
- email sign-up with Kit double opt-in (Turnstile, rate limits, an outbox with retries, `/thank-you`) and a daily sync of the Kit list into our database (Kit's webhooks need a paid plan, so none is registered);
- the Ask the Word chat, answering from our own knowledge base with nothing stored on the server;
- on phones and tablets, a floating "liquid glass" bottom bar that hides while you scroll, with "Chat cleared" and Undo as a shelf on it (live since 2026-11-28, checked on real phones; [docs/archive/nav_new.md](docs/archive/nav_new.md));
- a Bible reader (BSB and WEB, and the ESV from Crossway's API since 2026-12-13, [docs/archive/esv_build.md](docs/archive/esv_build.md)) and an installable PWA (no offline mode yet);
- the weekly email as a draft command (`pnpm broadcast:devotional`): it renders a devotional as a dark email and creates a Kit draft that you review and schedule in Kit. A test broadcast reached the inbox with SPF, DKIM and DMARC passing.

Built, behind `STUDIES_ENABLED` until its release on 2 January 2027: a Bible study through Mark (`/studies`), with private answers kept on the reader's device and PDF group guides ([intent/001-bible-study](intent/001-bible-study/plan.md)).

Also live: a videos section (`/videos`) with BibleProject's four Advent word studies, behind `VIDEOS_ENABLED` ([docs/archive/bibleproject.md](docs/archive/bibleproject.md)).

Planned and not built: the [prayer crew](docs/prayer_crew.md) and its [sign-in](docs/login_plan.md). The prayer request form and the contact form come after launch; until then the page shows `hello@wordonthewater.net`. Production deployments are promoted by hand (auto-promotion is off), see [docs/runbooks/deploy.md](docs/runbooks/deploy.md).

## Stack

- Web: Next.js 16, TypeScript, Tailwind CSS v4 (`apps/web`)
- API: FastAPI on Python 3.13, SQLAlchemy and Alembic (`apps/api`)
- Data: PostgreSQL 18 (Neon, one database branch per preview), Redis (Upstash)
- Email: Kit for subscriptions, Postmark for transactional mail
- Bot protection: Cloudflare Turnstile
- Hosting: Vercel (two projects, region `fra1`)

Vercel builds and deploys straight from the GitHub repo (no containers). Docker is used only locally for Postgres, Redis and Mailpit.

The browser only talks to Next.js, which calls FastAPI server-side with a service token. Kit's list is mirrored into our database by a daily job (`/cron/sync-kit`); a webhook receiver exists (a forwarder route on the web project, `/api/webhooks/kit`) for a paid Kit plan but is not registered.

## Install on a phone

On Android Chrome, open the site and choose Install app. On iPhone, open it in Safari, tap Share, then Add to Home Screen.

## Quick start

Requires Docker, Node, pnpm and uv.

```
make setup   # write .env with random local secrets
make up      # start postgres, redis, mailpit
make migrate # apply database migrations
```

Run the apps:

```
cd apps/api && uv run uvicorn app.main:app
cd apps/web && pnpm dev
```

Mailpit UI: http://localhost:8025

## Commands

```
make lint        # ruff, eslint, prettier
make typecheck   # mypy, tsc
make test        # pytest, vitest
make e2e         # playwright, all browsers (desktop Firefox does not start on the current macOS beta; CI runs it)
make types       # regenerate API types
make kb          # rebuild the chat knowledge base JSON from apps/api/kb/faith_kb.md
make kb-check    # fail if the committed knowledge base JSON is stale (runs in CI)
make kit-webhook URL=https://<site>/api/webhooks/kit   # register the Kit webhook (needs a paid Kit plan; not used at launch)
make down        # stop services
```

In `apps/web`: `pnpm make:icons` and `pnpm make:screenshots` rebuild the app icons and the manifest screenshots, `pnpm check:placeholders` and `pnpm check:devotionals` are the content gates, `pnpm check:studies` checks the study content and its PDFs, `pnpm make:guides` rebuilds the group guides (from a running production build with `STUDIES_ENABLED=1 ESV_ENABLED=0`), `pnpm build:bible` regenerates the Bible data, `pnpm check:esv` checks the ESV API's markup (never its text), and `pnpm broadcast:devotional <folder> --tag <id>|--all` creates a Kit draft for the weekly email (never sends; steps in [devotional format](docs/devotional_format.md)).

Handy flags in the root `.env`: `DEVOTIONAL_TODAY=2026-12-12` previews a future day, `BIBLE_ENABLED=1` shows the Bible reader at `/bible` (plan in [docs/archive/bible_feature.md](docs/archive/bible_feature.md)), `VIDEOS_ENABLED=1` shows the video pages (live; plan and open checks in [docs/archive/bibleproject.md](docs/archive/bibleproject.md)), `ESV_ENABLED=1` with `ESV_API_KEY` adds the ESV to the reader, `STUDIES_ENABLED=1` shows the Bible study, `CHAT_ENABLED=1` shows the Ask the Word chat (see [docs/chat.md](docs/archive/chat.md) and the [runbook](docs/runbooks/chat.md)); start the API with it too, and `DEV_ORIGINS=<your Wi-Fi address>` lets a phone on the same network open `pnpm dev`. Do not `export` `DEVOTIONAL_TODAY`, `BIBLE_ENABLED`, `CHAT_ENABLED`, `VIDEOS_ENABLED`, `ESV_ENABLED` or `STUDIES_ENABLED` in your shell: the unit tests read them and fail (run them with `env -u DEVOTIONAL_TODAY -u BIBLE_ENABLED -u CHAT_ENABLED -u VIDEOS_ENABLED -u ESV_ENABLED -u STUDIES_ENABLED` if you did). CI has no `.env` and is the judge.
