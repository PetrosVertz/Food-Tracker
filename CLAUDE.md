# Food Track · Gym Buddy — notes for Claude

Plain HTML/CSS/JS PWA, no build step. GitHub Pages serves `main` as is. See README.md for the file map and the app rules (Store only, Phone.* only, AI.* only, no wrappers).

The owner (Petros) is not a programmer: explain results in plain words, no code talk.

## Finding your way (read this before opening big files)
- Feature → owner → files/functions → saved data → tests: `docs/architecture/module-map.md`. Open only the named files, then `rg -n` for callers.
- Stable seams (Store, import, AI deadline, offline cache, persistence inventory) and the **Planned** list (RECOVERY+, Athlete OS, rank v0.4, coaches, integrations — not to be built early): `docs/architecture/contracts.md`.
- The server (sign-in, online copy, shared AI, control room), going online and connecting the app: `server/README.md` and `server/CLAUDE.md`.
- Coaches 2.0 + Athlete OS 2.0 project (plan, owner notes, tracker): `docs/coaches-v2/PLAN.md`.
- Coaches 3.0 (natural coaches + the app learns the user; work list in order): `docs/coaches-v3/PLAN.md`.
- Coaches 4.0 (a real conversation: turns, text first, streaming, Coach Model): `docs/coaches-v4/PLAN.md`.
- Learning 1.0 (the app learns the user quietly and checks itself: notes safety, scorecard, soreness check-in, sliding confidence, one Athlete Picture; batches in order + honest scores): `docs/learning-v1/PLAN.md`.
- Workout Rhythm (the gym recorder, called Recorder 1.0 until 2 Jan 2027: a hidden recording of the whole live workout and what the app learns from it; steps + rules): `docs/recorder-v1/PLAN.md`.
- Meal Rhythm (the food and supplement recorder: a hidden recording of the logging, how the user really eats across the day, and the coaches connecting it with how they feel; PLAN ONLY, waiting for the owner's yes): `docs/meal-rhythm/PLAN.md`.
- Athlete Tree (Athlete OS as branches the coaches open; approved 1 Jan 2027, steps 0-8): `docs/athlete-tree/PLAN.md`.
- Which test to run: `docs/architecture/test-map.md`. Hard decisions and open questions: `docs/architecture/decisions.md`.
- The map can be stale: the code wins. If you move a public function, saved key or contract, fix its row in the same branch (`check.js` fails on missing paths / `name()`s).

## Finishing work (owner rule)
- Finish every task that was agreed before saying the work is done. Never call something finished while agreed items are left.
- If something truly cannot be done in this session, say so plainly in the final message: list each unfinished item by name, why, and what is needed to finish it.
- End with a short list of every agreed item and its status (done / not done + why).

## Change workflow
1. Classify: local feature · shared contract · saved-data/schema change · platform. 2. Route with the map; read only those files + callers.
3. Before editing, state: owner, files, what must stay identical, data risk, tests, stop conditions. 4. Small reversible commits; reuse Store / Phone / `gemini()` / ui.js helpers; no new owners of the same data.
5. Saved-data changes: add a failing case to `tools/store-test.js` first; never wipe or silently rewrite saved data; old backups must still import.
6. Run `node tools/check.js` while working and `node tools/check.js --boot --strict` before pushing. A skipped check is not a pass.

## Workflow
- One branch per session, named like `gym-0.7.4.0.5`. Never push to `main`.
- Work list: `docs/fixes-<round>.md` — do only your branch's section. Background: `docs/audit-<round>.md`.
- Line numbers in those lists are hints and may have shifted; find things by name with grep.
- Grep before deleting anything (strings, CSS classes, functions, ids).
- Before pushing: `node tools/check.js --boot --strict` must pass. Fix anything it reports that your branch caused.
- Before pushing, also `git fetch origin main` and rebase on it if main moved; keep both sides' intent when resolving conflicts.
- Push, then open a pull request to `main` titled `<branch>: <round> fixes`. In the PR body list what was done, what was skipped and why, and anything Petros must decide.
- Don't change VERSION (config.js) or CACHE (sw.js); the last branch of a round (shell-2) bumps both.

## Refinement roadmap (V4.1, owner notes 1–76)
- When asked for a numbered refinement patch (00–44, 99) or its dispatch prompt: read `docs/refinement/MASTER_ROADMAP.md` (index) and `docs/refinement/SHARED_CONTRACT.md`, then only that patch's file in `docs/refinement/patches/`, the owner decisions it names, and its rows in `docs/refinement/REFINEMENT_TRACKER.md`. Do not load every patch file.
- Owner text is immutable: `ORIGINAL_NOTES.md`, `OWNER_CLARIFICATION_*.md`, `OWNER_FINAL_CLARIFICATION.md`. Never edit any package file; record progress, evidence and new owner messages (verbatim) only in `REFINEMENT_TRACKER.md`. The latest explicit owner clarification wins.
- One patch per session/branch; PR title `<branch>: refinement patch <NN>`. Stop after the patch's handoff — never start the next one. Prototype/approval gates and "ask owner" points are hard stops. Patch 42 is deferred.
- The rest of this file (Store only, saved-data rules, strings, icons, drag helper, `check.js --boot --strict`) still applies to every patch.

## Branch ownership
- **gym**: gym.js, progress.js, workout.css, data/gym.js, data/gym-anatomy.js, wire/04-gym.js, wire/10-workout.js, gym parts of wire/05.
- **log**: today.js, supplements.js, Today/Log/supplement parts of wire/02, wire/03 and wire/06.
- **foods**: food.js, search.js, data/foods.js, data/foods-more.js, wire/01-core.js, food/cook parts of wire/02 and wire/05.
- **shop**: fridge.js, shop.js, fridge parts of wire/03, wire/07.
- **shell**: ui.js, core.js, coach.js, platform/*, config.js, sw.js, base/glass/motion/layout.css, wire/08, wire/09, theme tokens.
- **Shared files** (strings.js, index.html, theme.css): edit only the keys, markup and theme.css block for your own topic.

## Style rules
- Every visible text lives in `js/data/strings.js`, English + Greek. Edit the copy that wins (the last `Object.assign` that sets the key).
- Titles and buttons in Title Case.
- No emoji or text-glyph icons (✓ ✕ ＋ ⌄ ⓘ ▶ …): use `svgIcon()` line icons from ui.js, or nothing.
- Colours come from theme vars and must read at ≥ 4.5:1 in Light mode too. Accent used as text: `var(--t-accent-ink,var(--t-accent))`.
- AI features: `class="aiafter"` / `AI.badge()` after the text, never a ✨ in the string.
- Anything draggable or swipeable (bubbles, windows pulled down, swipe-to-delete, reordering, sliders, new things added later) must use the shared drag helper in ui.js: follow the finger 1:1 with `transform` only (no blur, no layout reads while moving), spring on release. It must feel as smooth as the robot bubbles; check frames in Playwright.
- Pop-up windows: follow `docs/popup-redesign/RULES.md` (pop frame, back arrow, open()/close() only, all window motion in `css/motion.css`). `check.js` fails a window that breaks rules 1–3; exceptions are listed there, ask Petros before adding one.
- Long titles scroll (owner, 22 Dec 2026): a title or name that does not fit on its line never just ends in "…"; it scrolls slowly (waits 2 s, scrolls, rests, returns). One that fits stays still. New one-line title: add its css selector to `MQ_TITLES` in js/core.js (it then works by itself) or build it with `mqHtml()`; never a second ticker. `check.js` fails a cut title that is not listed; sub-lines and values may keep "…".
- Page spacing (every full page, not pop-ups or the hub homes): 12 px under the pinned top (title row / tab pills) at rest; while scrolling the pinned top is frosted glass (cards show through blurred, owner 17 Dec); 12 px above the bottom bar at the end; one size of tab pills everywhere, no page-only sticky rules. Rule + values: `docs/architecture/page-spacing.md`; test `node tools/page-spacing-e2e.js`.
- Scrolling pages and windows stop with the last card just above the bottom bar (12 px over the shrunk bar while it is shrunk; over the full bar and its pills while they show; the page glides up with the bar when it grows). Use the shared `var(--clr)` padding (`navClear()` in ui.js, rule in css/layout.css), never a fixed bottom padding.
- Everything done = gold (owner, 20 Dec 2026): any consistency tracker (daily checklists, rings, ticks, streaks; supplements first, and every new one) turns gold once everything in it is done: the ring and every tick go gold with a short celebration, then stay gold for that day. Not-all-done keeps the tracker's normal colour (supplements: the supplement purple `--t-supp`; gold vars `--t-gold`, `--t-gold-ink` in css/theme.css). Gold must read at ≥ 4.5:1 in Light mode when used as text.
- Network calls: `fetchT()` (with a time limit), never raw `fetch()`. Haptics: `Phone.haptic()`.
