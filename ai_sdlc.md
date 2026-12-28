# AI SDLC

How this repo is set up for, and builds features with, Claude Code.
Based on Anthropic's AI-native SDLC playbook:
https://claude.com/resources/articles/the-ai-native-sdlc-playbook

- **Part 1** is a one-time setup. Claude runs it once to bring the repo documents up to date.
- **Part 2** is the process for every new feature after that.
- **Part 3** holds the templates.

---

## Part 1: One-time setup (instructions for Claude)

### Ground rules

- Change documentation only. Do not change application code, tests, dependencies, CI or deployment config.
- Do not create intent, spec or plan files for features that already exist.
- Never overwrite or delete an existing document. Edit it, and keep content that is still true.
- Write only what you verified in the repo. If you cannot verify something, list it as a question instead of guessing.
- Never copy secrets or values from `.env` files into a document. Variable names are fine.
- Work on a new branch named `docs/ai-sdlc-setup`. If there are uncommitted changes, stop and ask first.
- Do not commit until I approve the diff. Do not push.

### Step 1: Explore (read only)

Find out:

1. Stack, package manager, and entry points.
2. The real commands to install, run, test, lint, type-check and build. Take them from config files, not from old docs.
3. Folder structure and what each main folder is for.
4. Conventions the code actually follows: naming, error handling, data access, test layout.
5. External services and required environment variable names.
6. Every existing document (`README.md`, `CLAUDE.md`, `AGENTS.md`, `docs/`, others), and where each one disagrees with the code.
7. Whether tests and CI exist.

### Step 2: Report and wait

Show me, briefly:

- A table of files you will create or edit, with one line on why.
- Statements in existing docs that are out of date.
- Questions you could not answer from the repo.

**Stop here and wait for my approval.**

### Step 3: Update the documents

1. **`CLAUDE.md`** (repo root): create or update it. Keep it under about 150 lines, because it is loaded in every session. Include:
   - What the project is, in 2-3 sentences
   - Verified commands
   - Folder map
   - Conventions that are not obvious from the code
   - Things to never do in this repo
   - The section "Feature process" from Part 3, copied exactly
2. **`REVIEW.md`** (repo root): create it from the template in Part 3. Replace the examples with risks that are real for this repo.
3. **`README.md`**: correct whatever is out of date. Leave its structure and tone alone.
4. **Other existing docs**: correct only statements the code contradicts.
5. **`intent/_templates/`**: create `intent.md`, `spec.md` and `plan.md` from Part 3.

### Step 4: Verify

- Run the test, lint, type-check and build commands you documented. Skip any that would touch a live service or database, and say which you skipped.
- If a command fails, report it. Do not fix the code.
- Check that every file path mentioned in the docs exists.
- Run `git status` and confirm that only documentation changed.

### Step 5: Finish

Show me the diff summary, command results, and open questions. After I approve, commit with:
`docs: set up AI SDLC process`

If the repo has no tests or no CI, say so and recommend a first step. Do not add them now.

---

## Part 2: Process for every new feature

Each feature gets one folder: `intent/NNN-short-name/`, using the next free number.
Each stage ends with a committed file that the next stage reads.

Each feature also gets one git branch, named after its folder: `feature/NNN-short-name`.
Create it from an up-to-date main branch before writing `intent.md`. The documents, code and tests
for the feature all go on that branch and are merged together in one pull request.

Example with two features, the second only just started:

```text
intent/
├── _templates/
├── 001-password-reset/      # branch: feature/001-password-reset
│   ├── intent.md
│   ├── spec.md
│   └── plan.md
└── 002-export-csv/          # branch: feature/002-export-csv
    └── intent.md            # spec.md and plan.md follow as stages are approved
```

Code and tests stay in the repo's normal folders, not in the feature folder.

| Stage | Output | Approval needed before moving on |
|---|---|---|
| 1. Plan | `intent.md` | Yes |
| 2. Design | `spec.md` | Yes |
| 3. Build | `plan.md`, then code | Yes, on `plan.md` before any code |
| 4. Test | Tests and their output | All checks pass |
| 5. Deploy | PR with review findings | Yes, before merge and before release |
| 6. Maintain | A new `intent.md` if something needs to change | - |

### Prompts to use

**1. Plan**
> Read ai_sdlc.md. I want to build: [idea]. Interview me one question at a time until the problem, outcome and constraints are clear. Then create the feature branch and write intent.md in a new feature folder. No design and no code.

**2. Design**
> Read intent/NNN-name/intent.md and the relevant code. Write spec.md with numbered, testable requirements. Flag areas of concern. No code.

**3. Build** (start in plan mode)
> Read intent.md and spec.md in intent/NNN-name/. Propose a plan: files that change, order of work, risks, and proof.

After approval:
> Save the approved plan as plan.md and commit it. Then implement it step by step, running the tests after each step.

**4. Test**
> Run every item under Proof in plan.md. Show the output for each, and map each requirement in spec.md to the test that covers it.

**5. Review** (use a fresh session, so the reviewer did not write the code)
> Read REVIEW.md and intent/NNN-name/. Review this branch against the main branch. Report findings only. Do not change code.

**6. Maintain**
> [Problem seen in production]. Find the cause. If it is a small fix, propose it with a failing test. If it is larger, draft a new intent.md.

### Rules

- One branch per feature. Never commit feature work directly to the main branch.
- Before creating a branch, check for uncommitted changes. If there are any, stop and ask.
- Before choosing a number, check existing branches as well as `intent/`, so two features in progress do not share one.
- Do not start a stage until the previous file is approved and committed.
- If the code departs from the plan, update `plan.md` in the same commit.
- For a bug, commit the failing test before the fix.
- A small, bounded fix can skip the folder and go straight to a PR. If it changes behaviour users rely on, touches data, auth or payments, or needs a design decision, it gets a folder.
- If Claude makes the same mistake twice, add a rule to `CLAUDE.md`.

---

## Part 3: Templates

### Section to copy into `CLAUDE.md`

~~~markdown
## Feature process
- New features follow Part 2 of `ai_sdlc.md`. Read it before starting one.
- Each feature has a folder in `intent/NNN-short-name/` with `intent.md`, `spec.md` and `plan.md`.
- Work on a branch named after the folder: `feature/NNN-short-name`. Never commit feature work directly to the main branch.
- Do not write feature code until `plan.md` is approved.
- If code departs from the plan, update `plan.md` in the same commit.
- Small, bounded fixes can skip the folder.
- Features built before this process have no folder. Do not create one for them retroactively.
~~~

### `intent/_templates/intent.md`

~~~markdown
# Intent: [name]
Author: [name]   Date: [YYYY-MM-DD]   Status: draft | accepted

## Problem

## Proposed outcome

## Affected users and systems

## Constraints

## Out of scope

## Open questions
~~~

### `intent/_templates/spec.md`

~~~markdown
# Spec: [name]
Source: intent.md   Status: draft | approved   Skills applied: [none]

## Requirements
- R1:

## Design

## How each constraint is met
| Constraint | Met by |
|---|---|

## Open questions from the intent

## Areas of concern
- [concern] (owner: [name])
~~~

### `intent/_templates/plan.md`

~~~markdown
# Plan: [name] (from intent.md [YYYY-MM-DD])
Status: draft | approved

## Files that change

## Order of work
1.

## Risks

## Proof
- [ ] R1:
~~~

### `REVIEW.md`

~~~markdown
# Review instructions

## Passes
1. Does the diff match plan.md and meet every requirement in spec.md?
2. Security: auth, input validation, secrets, data exposure
3. Tests: is each requirement covered, including failure cases?

## What Important means here
- Data loss or corruption
- Auth bypass or exposed user data
- A requirement in spec.md that is not met

## Cap the nits
Maximum 5 per review.

## Do not report
- Formatting the linter already handles
- Issues in code this PR does not touch
~~~
