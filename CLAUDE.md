# CLAUDE.md - Word on the Water

Online Christian ministry publishing devotionals and Bible teaching for surfers and anyone who feels the swell of life. A Next.js site with a FastAPI API, live on `wordonthewater.net` and hosted on Vercel.

> *"Who then is this, that even the wind and the sea obey him?"* (Mark 4:41, ESV)

## Where things are

Section numbers are kept across files, so "CLAUDE.md section 6" means section 6 wherever it lives. Read the relevant file before changing that area.

| Sections | File |
|---|---|
| 1 goals and scope, 13 phases, 15 open questions and decisions, current status | [docs/decisions.md](docs/decisions.md) |
| 2 stack, 3 architecture, 4 layout, 5 design system and budgets, 7 data model, 8 API, 9 frontend, 10 testing, 11 CI/CD, 12 email | [docs/architecture.md](docs/architecture.md) |
| 6 security | [docs/security.md](docs/security.md) |
| 14 working rules and commands | below |

Also: progress in [docs/PLAN.md](docs/PLAN.md), after-launch work in [docs/post_launch.md](docs/post_launch.md), decisions in `docs/adr/`, how to review in [REVIEW.md](REVIEW.md).

## Folder map

| Folder | Holds |
|---|---|
| `apps/web` | Next.js 16 site: pages, components, devotional, Bible and study content, Vitest and Playwright tests |
| `apps/api` | FastAPI API: routers, services, models, integrations, jobs, Alembic migrations, chat knowledge base |
| `packages/api-types` | TypeScript types generated from the API schema (`make types`) |
| `docs` | Plans, runbooks, ADRs, privacy, threat model, mockups |
| `intent` | One folder per feature not yet built |
| `db`, `docker`, `scripts` | Database roles, local services, env setup |

## Conventions that are not obvious

- The browser talks only to Next.js; Server Actions call the API with a service token.
- API layering is `routers -> services -> models/db`. Errors are raised as `ApiError` and returned as `{"error": {"code", "message"}}`. Log class names and reasons, never exception messages or request content.
- Unbuilt or optional features sit behind environment flags that are off by default.
- Landing page copy is typed data in `src/content/landing.ts`; devotionals are markdown in `apps/web/content`.
- The web proxy is `src/proxy.ts` (not `middleware.ts`) and pages render per request because of the nonce CSP.
- Migrations are run by hand: apply first, promote second. Production deployments are promoted by hand.

## Never

- Never commit secrets, real prayer requests or subscriber data: the repository is public.
- Never log or send personal data or prayer content to Sentry or analytics.
- Never call the ESV API with the real key or read real ESV pages (Crossway bars AI systems from the text).
- Never send a Kit broadcast; the command only creates drafts.
- Never use "Reset from parent" on the Neon `main` branch.

## Feature process
- New features follow Part 2 of `ai_sdlc.md`. Read it before starting one.
- Each feature has a folder in `intent/NNN-short-name/` with `intent.md`, `spec.md` and `plan.md`.
- Work on a branch named after the folder: `feature/NNN-short-name`. Never commit feature work directly to the main branch.
- Do not write feature code until `plan.md` is approved.
- If code departs from the plan, update `plan.md` in the same commit.
- Small, bounded fixes can skip the folder.
- Features built before this process have no folder. Do not create one for them retroactively.

## 14. Working rules for Claude Code / contributors

- Read this file and the relevant ADRs before starting. Propose an ADR for any decision that changes the stack, data model or security posture.
- **Mobile first, always**: build and screenshot at 375px before wider widths.
- Never commit secrets, real prayer requests or real subscriber data. Use fixtures.
- Never log or send to third parties (Sentry, analytics) any personal data or prayer content.
- New endpoint checklist: Pydantic schema with `extra="forbid"` and limits → permission dependency → rate limit → service-layer logic → tests (happy path, validation, auth, rate limit) → OpenAPI types regenerated → threat model updated if it handles personal data.
- DB changes only via Alembic migrations, reviewed, backward compatible.
- Keep the landing page JS budget; prefer Server Components.
- After changing `globals.css`, delete `apps/web/.next` before judging the result: an incremental build once left new nested rules out (cause not found).
- Run before every PR: `make lint typecheck test` (and `make e2e` for UI changes).
- **Workflow:** one branch (`feature/NNN-short-name`) and one PR per feature, Conventional Commits, one commit per step or logical chunk. A small fix gets its own branch and PR. Merge with `gh pr merge --squash --admin` only when every check is green.
- **Branch names of 36 characters or fewer.** A web preview finds its API preview by swapping the project name in its alias, and Vercel truncates aliases over 63 characters with a hash that differs per project, so the swap breaks (the web preview then fails with a message naming the cause). Dependabot branches always exceed this; set `API_BASE_URL` on such a preview if you need it to work.
- **Tests first** (red, green, refactor), shown failing for the right reason before the code is written. See the testing approach in [docs/PLAN.md](docs/PLAN.md).
- Check `git status` and stage named files before committing; never a blanket `git add -A` (it once committed locally installed files to the public repo).
- Dependabot npm PRs do not update the root `pnpm-lock.yaml`: check out the PR, run `pnpm install`, commit the lockfile and push before merging (see PLAN.md 0.8). `@playwright/test` was held at 1.64.1 because 1.65.0 ships Firefox 159, where four `desktop-firefox` tests crashed with "Page crashed" (PR #90, 2026-11-14). 1.66.1 was merged on 2026-12-26 (#212, pinned exactly) and CI passes on all six projects, so what is left is to restore the caret range and remove the 1.65.x ignore in `.github/dependabot.yml`. After a Playwright bump, run `pnpm playwright install chromium webkit` locally, because the cached browsers belong to the old version. `radix-ui` is held at exactly 1.8.4 and Dependabot ignores 1.9.x and 1.10.x (1.10.1 added about 4.9 KB, 2027-01-01): 1.9.1 added about 2.3 KB gzipped to the landing page and broke the JavaScript budget test (#212 merged it; fixed 2026-12-26), because only 346 bytes of headroom were left.
- Python tooling always through `uv` (`uv run`, `uv add`); no bare `python3` or `pip`. Use the latest stable library APIs. For Next.js, read the bundled docs in `node_modules/next/dist/docs/` first: this is not the Next you may remember (`proxy.ts` replaces `middleware.ts`).
- Reproduce and prove the root cause of a problem before fixing it, and record problems found along the way in the PR.

### Commands

```
make setup        # create .env with random local secrets (never overwrites an existing .env)
make up / down    # docker compose: postgres, redis, mailpit (make logs to follow)
make migrate      # alembic upgrade head (as app_migrator)
make lint         # ruff + eslint + prettier --check
make typecheck    # mypy + tsc
make test         # pytest + vitest
make e2e          # playwright, all six projects (builds and serves the app)
make types        # regenerate packages/api-types from the OpenAPI schema
make types-check  # regenerate and fail if the committed types differ (runs in CI)
make kb           # rebuild the chat knowledge base JSON and chat-topics.json from apps/api/kb/faith_kb.md
make kb-check     # fail if the committed knowledge base JSON differs from its markdown (runs in CI)
```

In `apps/web`: `pnpm make:icons` (render every icon from `src/app/icon.svg`) and `pnpm make:screenshots` (retake the manifest screenshots from a running production build), `pnpm check:devotionals`, `pnpm check:placeholders`, `pnpm check:studies` (content gates), `pnpm make:guides` (rebuild the study's PDF group guides from a running build with `STUDIES_ENABLED=1 ESV_ENABLED=0`; needed after a session or guide layout change), `pnpm build:bible` (regenerate the Bible data), `pnpm check:esv` (the ESV API's markup, never its text), `pnpm push:send` (a notification typed by hand; a dry run unless `--send`, see [docs/runbooks/web_push.md](docs/runbooks/web_push.md)) and `pnpm broadcast:devotional <folder> --tag <id>|--all` (create a Kit draft broadcast from a devotional, never sends). Handy flags in the root `.env`: `DEVOTIONAL_TODAY=2026-12-20` (pretend it is another day), `BIBLE_ENABLED=1` (show the Bible reader), `CHAT_ENABLED=1` (show the Ask the Word chat; set it on the API too), `VIDEOS_ENABLED=1` (show the video pages), `STUDIES_ENABLED=1` (show the Bible study), `ESV_ENABLED=1` with `ESV_API_KEY` (the ESV in the reader) and `DEV_ORIGINS=<your Wi-Fi address>` (open `pnpm dev` on a phone on the same network; Next blocks other hosts by default). Do not `export` `DEVOTIONAL_TODAY`, `BIBLE_ENABLED`, `CHAT_ENABLED`, `VIDEOS_ENABLED`, `ESV_ENABLED` or `STUDIES_ENABLED` in your shell: the unit tests read them and about 20 fail (CI does not set them). If your shell does export them, run the tests with `env -u DEVOTIONAL_TODAY -u BIBLE_ENABLED -u CHAT_ENABLED -u VIDEOS_ENABLED -u ESV_ENABLED -u STUDIES_ENABLED pnpm vitest run`. `make kit-webhook URL=https://<site>/api/webhooks/kit` registers the Kit webhook (not used at launch: needs a paid Kit plan).

Local runs read the root `.env` written by `make setup` (Vercel Development has no variables, so there is nothing to pull). Run the apps with `uv run uvicorn app.main:app` in `apps/api` and `pnpm dev` in `apps/web`. Playwright's Firefox does not launch on the current macOS beta; CI covers it. E2E tests run fully parallel, so a stub must never keep one global "last request": key it (the Kit webhook stub failed that way, PR #92).
