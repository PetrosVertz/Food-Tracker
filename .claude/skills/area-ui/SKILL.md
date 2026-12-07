---
name: area-ui
description: Use for how the app looks and reads - screens, layout, cards, sheets, typography, colour and theme, Light mode contrast, accessibility, phone/PWA feel, polishing or critiquing a page. Points to the few extra design skills worth reading. For motion, drag and swipes use area-motion.
---

# UI area (looks, layout, theme, accessibility, phone feel)

Read only what the task needs. Do not open every skill below.

## Step 1 - find the code (always)
- If `graphify-out/` exists in the repo, ask the graph first: `graphify query "<question>"`, `graphify explain X`. Check its answer against the code.
- Otherwise use `docs/architecture/module-map.md`, then `rg -n` for callers.

## Step 2 - pick at most two extra skills
Each lives at `/root/.claude/skill-library/<name>/SKILL.md`. Read it with the Read tool.

| Situation | Skill |
|---|---|
| Designing or redesigning a screen, critique, polish | `impeccable` |
| A new screen that needs a clear visual direction | `frontend-design` or `taste-skill` |
| Quick tidy of spacing, hierarchy, type | `baseline-ui` |
| Review a page against the app's own style, no rewrite | `improve-ui` |
| Small interaction details (press states, popovers, tooltips) | `emil-design-eng` |
| Contrast, labels, focus, keyboard | `fixing-accessibility` |
| Feels like a website, not an installed app (notch, 100vh, zoom on input) | `mobile-native` |
| Content jumps while loading | `fix-layout-shift` |
| Stress-test with long names, empty lists, Greek text | `break-ui` |

## Project rules win
Texts in `js/data/strings.js` (English + Greek), Title Case, no emoji or glyph icons (`svgIcon()`), theme vars at 4.5:1 in Light mode, `AI.badge()` for AI. CLAUDE.md overrides any skill's taste. Explain results to Petros in plain words.
