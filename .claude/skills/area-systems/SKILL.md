---
name: area-systems
description: Use for work on the app's systems and engines rather than its looks - Athlete OS, RECOVERY+, gym progress and Strength by Muscle, Athlete Rank v0.4, achievements, streaks, coaches and AI, Store, saved data, migrations, backups, import. Points to the few extra skills worth reading for that work.
---

# Systems area (Athlete OS, RECOVERY+, progress, rank, coaches, saved data)

Read only what the task needs. Do not open every skill below.

## Step 1 - find the code (always)
- If `graphify-out/` exists in the repo, ask the graph first: `graphify query "<question>"`, `graphify path A B`, `graphify explain X`. Check its answer against the code.
- Otherwise use `docs/architecture/module-map.md`, then `rg -n` for callers. For a big unfamiliar area, offer to build the graph with `/graphify .`.
- Planned systems (see `docs/architecture/contracts.md`) are not to be built early.

## Step 2 - pick at most two extra skills
Each lives at `/root/.claude/skill-library/<name>/SKILL.md`. Read it with the Read tool.

| Situation | Skill |
|---|---|
| Changing saved data, Store keys, backups, schema | `migration` (plus CLAUDE.md: failing case in `tools/store-test.js` first) |
| Designing or reshaping an engine / module boundary | `codebase-design` |
| Naming things, rules of a system (rank tiers, recovery states, Athlete OS events) | `domain-modeling` |
| A shared contract other parts call (Store, AI, Coach, Phone) | `api-and-interface-design` |
| Restructuring working code without changing behaviour | `safe-refactor` |
| Building from a patch / spec file | `spec-driven-development` |
| A change that touches many files | `incremental-implementation` |
| High-stakes logic (rank maths, recovery, data import) | `doubt-driven-development` |
| Something is slow | `performance-optimization` |

For bugs and checks also use `area-fix-verify`.

## Project rules win
CLAUDE.md, README.md and the docs in `docs/architecture/` override any skill. Explain results to Petros in plain words.
