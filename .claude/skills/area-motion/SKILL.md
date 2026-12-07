---
name: area-motion
description: Use for anything that moves - animations, transitions, drag, swipe-to-delete, sheets pulled down, reordering, sliders, coach bubbles, janky or stuttering motion, too much or too little animation. Points to the few extra motion skills worth reading.
---

# Motion area (animation, drag, swipe, sheets)

Read only what the task needs. Do not open every skill below.

## Step 1 - find the code (always)
- If `graphify-out/` exists in the repo, ask the graph first: `graphify query "<question>"`. Check its answer against the code.
- Otherwise use `docs/architecture/module-map.md` (row "Navigation, sheets, themes, icons, drag"), then `rg -n` for callers.

## Step 2 - pick at most two extra skills
Each lives at `/root/.claude/skill-library/<name>/SKILL.md`. Read it with the Read tool.

| Situation | Skill |
|---|---|
| Anything dragged or swiped | `gestures` (but always through the shared drag helper in ui.js) |
| Building a new animation | `animate` or `motion-design` |
| Several things moving together (lists, entrances) | `choreograph` |
| Springs, momentum, iOS feel | `apple-design` |
| Dropped frames, stutter | `animation-performance` |
| Reviewing existing motion | `review-animations` |
| App feels slow or over-animated | `remove-animations` |

## Project rules win
Drag follows the finger 1:1 with `transform` only, no blur or layout reads while moving, spring on release, as smooth as the robot bubbles; check frames in Playwright. Haptics through `Phone.haptic()`. CLAUDE.md overrides any skill. Explain results to Petros in plain words.
