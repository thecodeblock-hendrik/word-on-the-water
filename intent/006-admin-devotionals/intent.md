# Intent: Admin and devotional authoring (Phase 2)
Author: Hendrik Oosthuizen   Date: 2026-12-28   Status: draft

## Problem
Publishing a devotional needs a pull request, and there is no admin view of prayer or contact messages.

## Proposed outcome
An editor writes, schedules and publishes devotionals and the weekly email; the prayer team reads form requests with an audit trail.

## Affected users and systems
Editors and the prayer team; web, API, database, Kit.

## Constraints
Admin sign-in needs a second factor (builds on 002). Default deny, audit log. Crew requests never appear.

## Out of scope
Public accounts, audio, community features.

## Open questions
Database content with an admin UI, or keep markdown files? Headless CMS?

## Source
[PLAN.md](../../docs/PLAN.md) Phase 2.
