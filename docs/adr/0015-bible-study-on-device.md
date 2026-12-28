# 0015. Bible study answers and progress stay on the reader's device

Status: accepted 2026-12-28.

## Context
The Bible study asks personal questions. The answers can reveal religious belief, which is special category data.

## Decision
- No login. The study is open to everyone.
- Answers are kept in `localStorage` and never sent to any server.
- Done ticks are a first-party cookie set by a Server Action.
- Session content is markdown and YAML in the repository, like devotionals. No API or database change.

## Alternatives rejected
- **Accounts and server storage:** real durability, but it means holding sensitive data and waiting for sign-in.

## Consequences
- Safari on iPhone can delete `localStorage` for a site not visited for about seven days, so ticks should survive but answers might not. The pages say "Saved on this device only" and offer "Copy my answers".
- The installed app on iPhone does not share answers with Safari.
