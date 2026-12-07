---
name: area-plan
description: Use when Petros brings a new idea or feature, or a big change that needs thinking through before any code - shaping the idea, asking the right questions, breaking it into steps. Works for systems and UI alike. Points to the few extra planning skills worth reading.
---

# Planning area (new ideas and features)

Read only what the task needs. Do not open every skill below.

## Step 1 - see what already exists (always)
- If `graphify-out/` exists in the repo, ask the graph first: `graphify query "<question>"`. Check its answer against the code.
- Otherwise read `docs/architecture/module-map.md` and the **Planned** list in `docs/architecture/contracts.md` (planned systems are not built early). For Coaches 2.0 / Athlete OS see `docs/coaches-v2/PLAN.md`; for numbered patches see `docs/refinement/MASTER_ROADMAP.md`.

## Step 2 - pick at most two extra skills
Each lives at `/root/.claude/skill-library/<name>/SKILL.md`. Read it with the Read tool.

| Situation | Skill |
|---|---|
| The idea is vague | `idea-refine` or `interview-me` (one question at a time) |
| Petros wants the plan challenged | `grilling` |
| Shaping a feature before building | `brainstorming` |
| Turning a clear idea into steps | `writing-plans` or `planning-and-task-breakdown` |

## Project rules win
Owner notes are immutable, "ask owner" points are hard stops, and Petros decides. Keep questions short and in plain words, no code talk. CLAUDE.md overrides any skill.
