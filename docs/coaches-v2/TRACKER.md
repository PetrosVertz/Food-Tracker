# Coaches 2.0 — tracker

Status per step, evidence, open questions. Newest notes at the bottom of each step. Owner messages go verbatim in `OWNER_NOTES.md`, not here.

## Working mode (owner, 2026-12-01 build session)
The start prompt said "Step 0 and Step 1 only, then stop". The owner's later message in the build session (OWNER_NOTES, 2026-12-01 build session) says to go part by part without asking, finishing and checking each, and to open a pull request when finished or before running out of usage. The latest owner word wins: steps are built in order on the session branch `claude/loving-meitner-ohk7if`, each as its own commit group, and one pull request carries them (its body lists each step separately so it can still be reviewed step by step).

| Step | Status | Evidence |
|---|---|---|
| 0 · Plan docs | done | this folder; decisions D17–D20 |
| 1 · Athlete OS 2.0 core | done | check.js --boot --strict ✓; store-test 99 ✓; athlete-test ✓ (+16 new cases); gym-coach-test ✓ (intent tests updated to no-keyword packets); food-coach-test ✓; coach-eval fake 10/10 (50 questions); athlete-e2e ✓ (hand-off now AI-decided), food-coach-e2e, coach-actions-e2e, coach-dock-e2e, fillmacros-e2e, injury-e2e ✓ |
| 2 · RECOVERY+ links | done | 7 recovery tools + `RecoveryPlus.whatIf`; Gym Coach workout cards show a RECOVERY+ check; `reported` feelings (3 days); daily recovery history; athlete-test +7 cases; coach-eval 53 questions ✓; recovery-test 115 ✓ |
| 3 · Apply / Discard + actions + late-night | not started | |
| 4 · Personalities | not started | |
| 5 · Charts + Fill My Macros + reviews | not started | |
| 6 · Abilities + check-ins + outcomes | not started | |

## Step 1 · pre-edit statement
- **Owner (branch areas):** shell (js/athlete/*, js/platform/store.js, backup.js, ai.js, ai-usage.js, js/coach.js), log (js/food-coach.js, js/today.js prompt line), gym (js/gym-intel.js `brief`). This step crosses areas by design.
- **Files:** store.js (`Store.big`, snapshot), backup.js (merge for `athleteMem`, `chats`), athlete/memory.js (v2), athlete/context.js (one shared sheet), athlete/supervisor.js (tools round, remember, handoff), new athlete/chats.js and athlete/tools.js, coach.js (daily reset, handoff, Remembered note), food-coach.js / gym-intel.js chat load/save (archive), gym-intel.js `brief`, platform/ai.js (cap), strings.js, index.html (script tags), sw.js SHELL list (file list only, CACHE unchanged), docs/architecture/*.
- **Must stay identical:** every existing card (Food Coach list, meal cards, Fill My Macros cards, Gym Coach workout / change / style cards), the JSON shapes the coaches already return, personalities, the RECOVERY+ numbers, Food Coach / Gym Coach local (no-AI) answers.
- **Data risk:** `athleteMem` gets a v2 shape (v1 still loads, upgraded on read, nothing lost); `athleteMem` and the chat archive join backups (additive; old backups have neither and still import); chats move to IndexedDB (the small 7-day copies in localStorage stay as they were).
- **Tests:** check.js --boot --strict, store-test, athlete-test, athlete-e2e, food-coach-test, food-coach-e2e, gym-coach-test, coach-actions-e2e, coach-dock-e2e, fillmacros-e2e, recovery-test, ai-provider-e2e, new coach-eval (fake).
- **Stop conditions:** an old backup would not import; a saved record would be lost in the v1 → v2 memory upgrade.

## Open questions for Petros
- **Should what you say you feel change the recovery numbers?** Today "legs still wrecked" is remembered for 3 days and both coaches see it next to RECOVERY+'s estimate, but the estimate itself doesn't move. The plan allowed it as a small, capped nudge to your personal recovery speed. It's built to be added safely, but it would change RECOVERY+'s numbers, so it waits for your yes.

## Step 1 · notes
- Prompt size: the shared sheet budget is 6,000 letters (was 1,500); a Gym Coach bench question is ~9,200 letters before the tool list (was < 7,000) and the exercise list (~6,000 letters) now comes only through the `exerciseList` tool. The tool / memory / hand-off instructions add ~3,000 letters. Overall ~1.7× the old Gym Coach request, inside the owner's 2–3×.
- Tool calls use a JSON "need" round (works with Gemini, Anthropic, OpenAI and OpenRouter alike); the providers' native function calling is not used, so no provider-specific code was needed. Measured cost: one extra request only when the AI asks.
- A shared chat window (Start Workout, live workout) now answers as its own specialist (gymlive / gymstart) instead of the shared chat's id; the Food Coach's Groceries door still answers as the Food Coach.
- Kept as the offline fallback only: the memory word rules (`AthleteMemory.observe`) and `GymIntel.intentOf` (offline Gym Coach answers).
- Deferred to Step 3 by design: an allergy said in chat gets an Apply card for the official allergy list (needs the action registry).
