# Coaches 2.0 + Athlete OS 2.0 — plan

The full brief (every owner decision, the code as it was, the safety rules) is `START_PROMPT.md` in this folder; the owner's own words are `OWNER_NOTES.md` (immutable). Progress and evidence: `TRACKER.md`. This file is the plan in structured form: goals, steps, checklists and how each step is accepted.

## Goal
Every part of the app works in unison as tools both coaches can read and propose changes to. Two distinct, funny, friendly coach personalities. A bigger, dated, permanent memory. **Nothing changes without the user's Apply.**

## Rules that hold in every step
- The AI never writes saved data. It returns proposals; plain code validates them; only a card's **Apply** writes, through the owning feature's own save function, with Undo.
- Allergies / avoided foods (`AI.dietRules()`) are strict in every prompt. Missing data is "unknown". RECOVERY+ is the only owner of recovery numbers.
- Saved-data changes are additive, test-first in `tools/store-test.js`; old backups still import.
- No AI call without a user action (except Step 6 check-ins). Every call goes through `AI.ask` → `AIProvider`.
- Personality text is tone only, length-capped, quoted as data; it can never change permissions, actions, safety rules or schemas.
- Keyword lists no longer decide what a coach sees, hands off, remembers or changes. Plain code stays only for safety checks, validation and parsing numbers.
- CLAUDE.md rules: Store / Phone / AI only, strings.js EN + GR, Title Case, `svgIcon()`, theme vars ≥ 4.5:1, `check.js --boot --strict` before pushing, VERSION / CACHE untouched.

## Steps (one branch area each; owner-approved order)

### Step 0 · Plan documents
- [x] `PLAN.md`, `OWNER_NOTES.md`, `TRACKER.md`; decision entries D17–D20 in `docs/architecture/decisions.md`; one line in `CLAUDE.md`.
- Accepted when: the files exist, D10 is marked superseded, check.js passes.

### Step 1 · Athlete OS 2.0 core
- [ ] **Large store** `Store.big` (IndexedDB, localStorage fallback; Store stays the only owner). Storage use shown in Settings › AI.
- [ ] **Chat archive + daily reset with 2-hour grace** (`js/athlete/chats.js`): each coach chat starts fresh after midnight unless the user wrote in the last 2 h (each message extends it); the full chats go to the large store and into backups; coaches search them (`chatSearch`); the prompt gets today's chat plus a short "earlier" summary.
- [ ] **Dated AI-decided memory** (`athleteMem` v2): answers may carry `remember: [{kind, topic, text, key, until?}]`; kinds profile / injury / context / preference; each with date said, coach and message link; injuries stay open until healed; contradictions are asked about (the AI is told), never silently replaced; v1 notes upgrade on read; in backups; the old word rules stay only as the offline fallback.
- [ ] **Full shared fact sheet**: one sheet (~6,000 letters) for Food Coach, Gym Coach, Fill My Macros and the gym tools; `cross` / `intentOf` filtering removed from `AthleteContext`; `Supervisor.route/handoff` regex removed; `GymIntel.brief` no longer picks packs by intent (the packs stay as building blocks).
- [ ] **Data tools** (`js/athlete/tools.js`): read-only, plain code; the AI asks with `need: [{tool, args}]`, the app runs them and asks once more; at most 2 tool rounds per message. Works with every provider (JSON only, no function-calling dependency).
- [ ] **AI-decided hand-off**: an answer may set `handoff: "gym" | "food"`; the other coach then answers once in the same chat; never chained.
- [ ] **Daily usage cap** with a warning (Settings › AI › Usage).
- [ ] **`tools/coach-eval.js`**: ~50 realistic EN + GR questions, fake-AI mode (prompt has the right data, tools run, nothing written without Apply), optional real-key mode with a saved report.
- Accepted when: check.js `--boot --strict`, store-test, athlete tests, coach tests and coach-eval (fake) are green; personalities unchanged; today's cards still work.

### Step 2 · RECOVERY+ links
- [ ] Tools `recoveryFull`, `recoveryForecast`, `recoveryWhatIf` (every coach-built workout checked before its card), `nextWorkoutCheck`, `liveFatigue`, `recoverySupport` (Food Coach always gets nutrition-for-recovery).
- [ ] Reported feelings saved as `reported` with a date, bounded input to personal calibration (contract + `recovery-plus.md` updated; tests first in `recovery-test.js`).
- [ ] Small daily recovery history for trends.

### Step 3 · Apply / Discard everywhere + action registry + late-night bubble
- [ ] Instant paths removed (`GymIntel.directive` / `gcOrder` / `gcCommand`, `FoodCoach.edity` / `logEditTry` → `logEdit`): they become cards.
- [ ] `js/athlete/actions.js`: id, coach, validator, card text (EN + GR), apply via the owner's save, undo. Generic card with **Discard** / **Apply** pills, Done + Undo.
- [ ] Allergy said in chat → Apply card to add it to `profile.foodPrefs`.
- [ ] "Which day?" bubble 00:00–05:00 on every logging path, pre-selected likely answer, session memory with the 2-hour rule, learned habit, "Ask Me Again" in Settings.

### Step 4 · Personalities
- [ ] Two distinct voices with humour (none when frustrated, hurt or on health topics); chat-made style change with guardrails + Apply card; analysis-depth memory for the Gym Coach; Settings › AI personality library (per coach, share-code import / export, preview, reset); styles in backups. Decision D10 superseded by D17.

### Step 5 · Charts + Fill My Macros brain + weekly reviews
- [ ] Chart card in chat reusing `progress.js` charts (real numbers only); Fill My Macros uses the Food Coach's core, context, memory and voice; weekly reviews.

### Step 6 · New abilities + check-ins + learning what worked
- [ ] The rest of the §6 actions (programmes, deload, meal plan → shopping list, target tuning, plateau breaker, rank coaching, streak protection, PR celebrations); capped dismissible check-ins; the outcome ledger fed back.

## Stop-and-ask points
Deleting / rewriting saved data or an old backup not importing; provider can't do tools and the fallback is too slow; prompts or daily use far above 2–3×; a safety rule conflicting with an owner wish; anything from contracts.md › Planned (cloud sync, Health / watch, Strava).
