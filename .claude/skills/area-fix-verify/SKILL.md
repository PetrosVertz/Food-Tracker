---
name: area-fix-verify
description: Use when something is broken or must be proven to work - bugs, failing checks, odd behaviour, writing tests, reviewing a diff before pushing, confirming a fix. Works with every part of the app (systems or UI). Points to the few extra skills worth reading.
---

# Fix and verify area (bugs, tests, review)

Read only what the task needs. Do not open every skill below.

## Step 1 - find the code (always)
- If `graphify-out/` exists in the repo, ask the graph first: `graphify query "<question>"`, `graphify path A B` to trace how one part reaches another. Check its answer against the code.
- Otherwise use `docs/architecture/module-map.md` and `docs/architecture/test-map.md`, then `rg -n`.

## Step 2 - pick at most two extra skills
Each lives at `/root/.claude/skill-library/<name>/SKILL.md`. Read it with the Read tool.

| Situation | Skill |
|---|---|
| A bug with an unknown cause | `systematic-debugging` or `investigate-first` |
| Hard or slow-to-reproduce bug | `diagnosing-bugs` |
| Small, well-located fix | `surgical-patch` |
| Adding or changing behaviour with a test first | `test-driven-development` |
| Before saying "done" | `verification-before-completion` |
| Reviewing a diff before push | `code-review-and-quality` |

## Project rules win
Tests are `node tools/check.js` while working and `node tools/check.js --boot --strict` before pushing (log to `/tmp/claude-test-progress/check.log`). Saved-data fixes start with a failing case in `tools/store-test.js`. A skipped check is not a pass. Explain results to Petros in plain words.
