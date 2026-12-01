# Coaches 2.0 — tracker

Status per step, evidence, open questions. Newest notes at the bottom of each step. Owner messages go verbatim in `OWNER_NOTES.md`, not here.

## Working mode (owner, 2026-12-01 build session)
The start prompt said "Step 0 and Step 1 only, then stop". The owner's later message in the build session (OWNER_NOTES, 2026-12-01 build session) says to go part by part without asking, finishing and checking each, and to open a pull request when finished or before running out of usage. The latest owner word wins: steps are built in order on the session branch `claude/loving-meitner-ohk7if`, each as its own commit group, and one pull request carries them (its body lists each step separately so it can still be reviewed step by step).

| Step | Status | Evidence |
|---|---|---|
| 0 · Plan docs | done | this folder; decisions D17–D20 |
| 1 · Athlete OS 2.0 core | done | check.js --boot --strict ✓; store-test 99 ✓; athlete-test ✓ (+16 new cases); gym-coach-test ✓ (intent tests updated to no-keyword packets); food-coach-test ✓; coach-eval fake 10/10 (50 questions); athlete-e2e ✓ (hand-off now AI-decided), food-coach-e2e, coach-actions-e2e, coach-dock-e2e, fillmacros-e2e, injury-e2e ✓ |
| 2 · RECOVERY+ links | done | 7 recovery tools + `RecoveryPlus.whatIf`; Gym Coach workout cards show a RECOVERY+ check; `reported` feelings (3 days); daily recovery history; athlete-test +7 cases; coach-eval 53 questions ✓; recovery-test 115 ✓ |
| 3 · Apply / Discard + actions + late-night | done | `AthleteActions` (10 actions, validated, Undo) + AI "actions" field; Food Coach log edits and Gym Coach live orders now always a card; late-night bubble (`LateDay`) on every logging path; athlete-test +16, gym-coach-test (approval block rewritten), coach-actions-e2e (Apply step added), new lateday-e2e ✓ |
| 4 · Personalities | done | two voices in `Persona` (foodie Food Coach, analyst Gym Coach, mood-matched humour); tone-only styles with guardrails, quoted as data; chat `setStyle` / `resetStyle` Apply cards; Settings › AI › Coach Style (per coach, library, share code FS1, import with preview, delete, Default); in backups (profile.coachStyle); athlete-test persona block rewritten (+11), store-test +3 |
| 5 · Charts + Fill My Macros + reviews | done (reviews moved into step 6 check-ins) | `CoachCharts` 7 kinds + AI "chart" field; Fill My Macros prompt = Food Coach voice + shared sheet as chef + today's Food Coach chat; coach-charts-e2e ✓; food-coach-e2e ✓ |
| 6 · Abilities + check-ins + outcomes | done (first set) | `saveWorkout` action (programmes = saveWorkout + setWeekPlan; deload = lighter copies; checked against RECOVERY+ on the card); prompt guidance for bigger plans, meal plan → shopping, PR celebrations; `AthleteCheckins` (protein low 4 days, no legs 10 days, weight flat 3 weeks, stuck lift, deload due, injury not mentioned 14 days, Monday weekly review with a chart); ledger keeps the action id → "what worked" in the shared sheet; athlete-test +8, gym-coach-test +3 |

## Step 1 · pre-edit statement
- **Owner (branch areas):** shell (js/athlete/*, js/platform/store.js, backup.js, ai.js, ai-usage.js, js/coach.js), log (js/food-coach.js, js/today.js prompt line), gym (js/gym-intel.js `brief`). This step crosses areas by design.
- **Files:** store.js (`Store.big`, snapshot), backup.js (merge for `athleteMem`, `chats`), athlete/memory.js (v2), athlete/context.js (one shared sheet), athlete/supervisor.js (tools round, remember, handoff), new athlete/chats.js and athlete/tools.js, coach.js (daily reset, handoff, Remembered note), food-coach.js / gym-intel.js chat load/save (archive), gym-intel.js `brief`, platform/ai.js (cap), strings.js, index.html (script tags), sw.js SHELL list (file list only, CACHE unchanged), docs/architecture/*.
- **Must stay identical:** every existing card (Food Coach list, meal cards, Fill My Macros cards, Gym Coach workout / change / style cards), the JSON shapes the coaches already return, personalities, the RECOVERY+ numbers, Food Coach / Gym Coach local (no-AI) answers.
- **Data risk:** `athleteMem` gets a v2 shape (v1 still loads, upgraded on read, nothing lost); `athleteMem` and the chat archive join backups (additive; old backups have neither and still import); chats move to IndexedDB (the small 7-day copies in localStorage stay as they were).
- **Tests:** check.js --boot --strict, store-test, athlete-test, athlete-e2e, food-coach-test, food-coach-e2e, gym-coach-test, coach-actions-e2e, coach-dock-e2e, fillmacros-e2e, recovery-test, ai-provider-e2e, new coach-eval (fake).
- **Stop conditions:** an old backup would not import; a saved record would be lost in the v1 → v2 memory upgrade.

## Open questions for Petros
- ~~Should what you say you feel change the recovery numbers?~~ Answered by the owner (2026-12-01 morning, OWNER_NOTES): yes, through a soreness slider card. Built, see below.

## Step 1 · notes
- Prompt size: the shared sheet budget is 6,000 letters (was 1,500); a Gym Coach bench question is ~9,200 letters before the tool list (was < 7,000) and the exercise list (~6,000 letters) now comes only through the `exerciseList` tool. The tool / memory / hand-off instructions add ~3,000 letters. Overall ~1.7× the old Gym Coach request, inside the owner's 2–3×.
- Tool calls use a JSON "need" round (works with Gemini, Anthropic, OpenAI and OpenRouter alike); the providers' native function calling is not used, so no provider-specific code was needed. Measured cost: one extra request only when the AI asks.
- A shared chat window (Start Workout, live workout) now answers as its own specialist (gymlive / gymstart) instead of the shared chat's id; the Food Coach's Groceries door still answers as the Food Coach.
- Kept as the offline fallback only: the memory word rules (`AthleteMemory.observe`) and `GymIntel.intentOf` (offline Gym Coach answers).
- Deferred to Step 3 by design: an allergy said in chat gets an Apply card for the official allergy list (needs the action registry).

## Step 3 · notes
- Every change now waits for Apply, including a clear instruction ("delete the coffee", "swap bench for dumbbell press"): the phone still reads it without the AI (fast, offline), but shows a Discard / Apply card. The old "Do it again?" guard is gone (nothing happens twice without a second Apply).
- Actions the coaches can propose now: Food Coach — change / delete / move a logged food on any day, add to the shopping list, add an allergy or avoided food to the official food rules, new targets, tick a supplement; Gym Coach — the running-workout change (existing), week plan, mark a muscle problem healed. Saving a coach-built workout keeps its existing Save card. Never possible: deleting histories, backups, unrelated settings, the API key, removing an allergy.
- Late-night bubble: it hooks the single diary save, so every logging path is covered without touching each one. Technically the food is saved first and then moved (Yesterday) or removed (Back) within the same second; the end result is exactly what the owner described.
- Still to come in later steps (§6 list): multi-week programmes, deload planner, meal plan → shopping list, warm-up sets, rest / superset tweaks, streak-protection plan, eating-out mode, the workout-at-00:40 choice.

## Step 4 · notes
- Analysis depth: when the user asks the Gym Coach for more detail, the coach saves a `preference` memory (step 1 memory) and the Gym Coach's personality text says to keep detailed analysis up whenever such a preference is remembered.
- Style guardrails are plain-code word checks (sexual / explicit, swearing, insults and body shaming, dangerous eating, anything that talks about rules, safety, allergies, JSON or keys) plus a 280-letter cap; the text is then quoted in the prompt as tone-only data. A borderline style may be refused; the user then sees "That style cannot be used".

## Step 5 · notes
- Charts: the coach only names the kind (weight, kcal, protein, macros, strength for an exercise or muscle, sets per muscle this week, recovery hours); the app draws it from its records with the same look as the Progress weight chart. Missing data = no chart.
- Fill My Macros now starts with the Food Coach's personality, gets the same shared fact sheet and memories as the Food Coach, and reads what you said in today's Food Coach chat.
- The weekly food and training review is built as a Monday check-in in step 6 (a local summary + charts, no AI call), so it follows the check-in rules (once, dismissible).
- The late-night bubble ignores automated test browsers (all other browser tests run at any hour, including at night in the cloud); its own test opts in.

## Step 6 · notes
- Check-ins are plain-code rules (no AI call). One shows as a small card when the coach's chat opens: "Ask" sends its question to the coach as your message (so the AI is only used when you tap), "Dismiss" means that one never comes back. At most one per coach per day.
- Weekly reviews: on Mondays each coach's first open shows a review check-in with a chart (Food Coach: calories vs target over the week; Gym Coach: hard sets per muscle group); "Ask" gets the full review from the coach (it uses the weeklyDigest tool).
- "What worked": every card answer (applied / undone / discarded) is kept with the action's id (never any text), and both coaches see a one-line summary, e.g. "addShopping: applied 3; setTargets: discarded 2", so they offer more of what you use.
- Not built yet (left for a follow-up, nothing blocks it): an outcome tracker that also follows what happened AFTER an applied card (the lift's next sessions, next days' macros); rank coaching; eating-out / travel mode as its own switch (today it is a remembered note); the 00:40 workout "which day?" choice; rest-time / superset tweaks as their own actions.
- Flaky test seen once (passes on repeat, also passes on main): foodqty-e2e "390: macros replace the faint amount line" — the first page of the run is sometimes slower than its wait.

## Final check (end of the build session)
- `check.js --boot --strict` after step 6: everything passes except `tpl-del-e2e` once, which passes when run alone and passed in the two earlier full runs (timing flake, files it covers were not touched). `foodqty-e2e` flaked the same way once earlier.
- Status: steps 0–6 built on one branch, one pull request for review.

## Owner follow-up (2026-12-01 morning): the soreness slider
- When the user says a muscle feels different from what RECOVERY+ shows, either coach can offer a `reportSoreness` card: a 0-10 slider (tap a number or slide the knob with the shared drag helper), Discard / Apply; Apply is disabled until a value is chosen.
- Apply keeps the rating as a dated `reported` memory (group + score, 2 days, in backups). RECOVERY+ reads it on every estimate (`RecoveryCore.applyReports`, bounded): 6-10 keeps that group recovering for at most (score-4)×6 h from the rating (≤ 36 h), counted 48 h; 0-3 shortens the hours left by at most half, counted 24 h; 4-5 changes nothing; unknown stays unknown. The recovery detail says "You rated it sore / fresh". Undo puts RECOVERY+ back.
- Tests: recovery-test +10 (written first), athlete-test +6, new soreness-e2e (real drag in the browser) ✓.

- Final `check.js --boot --strict` after the soreness slider: **all checks passed**. tpl-del-e2e now prints a crash reason on stdout (it used to fail silently under load).
