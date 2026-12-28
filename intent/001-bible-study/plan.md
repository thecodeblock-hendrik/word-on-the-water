# Plan: Bible study (from intent.md 2026-12-28)
Status: draft

The task-by-task checklist is [bible_study_plan.md](../../docs/bible_study_plan.md) section 6; this is the order. Done already: the plan and drafts (#218) and the site-wide Add to Home Screen banner (#219).

## Files that change
`apps/web`: `content/studies/`, `src/lib/studies/`, `src/app/studies/`, `src/content/study.ts`, `scripts/check-studies.mts`, `scripts/make-guides.mts`, `next.config.ts`, `playwright.config.ts`. Docs: ADR 0015, `privacy.md`, threat model. `.env.example`.

## Order of work
1. ADR 0015, content files, schema and loader.
2. Flag, study list and Tide Chart.
3. Session pages, one-page view.
4. Stepper and private answers.
5. Progress, completion, welcome.
6. PDF group guides (after all reviews are done).
7. Release: links, privacy, threat model, Lighthouse, flag on, promote.

## Risks
- The review of 17 sessions gates step 6 and the release date.
- One PR for the whole feature (decided 2026-12-28), so review it in commit-sized steps.
- The landing card may not fit the JavaScript budget.

## Proof
- [ ] R1: schema and loader unit tests on good, broken and real files
- [ ] R2: unit and e2e tests with the flag on and off
- [ ] R3: e2e with JavaScript off
- [ ] R4: stepper unit and e2e tests
- [ ] R5: storage unit tests; e2e that no request carries answer text
- [ ] R6: progress cookie tests
- [ ] R7: unit tests for delete and copy
- [ ] R8: download route and stale PDF tests
- [ ] R9: notice tests and the quote count in `pnpm check:studies`
- [ ] R10: entry point tests with the flag on and off
