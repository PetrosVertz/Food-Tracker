# Athlete Profile + Haiku — work plan

Owner: Petros. Agreed in chat on 2026-12-08 (the interactive systems map, suggestions 1–25 and the efficiency items 19–24).
Each part is its own branch and pull request, merged on its own before the next starts. `node tools/check.js --boot --strict` must pass before each merge.

## Owner decisions (verbatim intent)
- The app is built around **Claude Haiku** (Haiku 5.5; Sonnet 5.5 for the stronger tier). Gemini stays only for trying things out.
- **Two-part Athlete Profile.** Visible: what the user types in (age, height, weight, goal, experience, training days, where they train, injuries/limits, foods avoided). Never intimate questions (e.g. daily stress); those come only from a watch or band. Background: built by the app from all its systems, used by the AIs and by the systems themselves.
- Injuries the coach hears → a card with Apply (never silent).
- Soreness reports → RECOVERY+ may learn from them.
- Corrections → apply everywhere.
- Past workouts → the coach may propose a fix, with Apply + Undo.
- Coach memory and knowledge are available throughout the app, not tied to the chat box.
- No like / dislike buttons on answers.
- Fewer tokens, but quality must never drop: every token cut is kept only if the coach exam scores the same or better.

## Parts (in order)
1. **H1 Haiku base** — Claude is the default provider (an install with only a Gemini key keeps Gemini); the coaches' fixed rules go as a cached system block (`cacheFrom`); no temperature; room for thinking; refusals handled; reused tokens shown in Settings › AI › Usage; a Claude key pasted in first-time setup is used as Claude.
2. **Safety** — the plain answer checker (allergens, injured muscles, numbers vs the app's, unknown exercise names); muscle marks + recovery history in backups; one injury list.
3. **Reliability** — recovery never cut from the fact sheet; one recovery reading per message; one lighter-week signal.
4. **Smarter RECOVERY+** — sees injuries, marks, experience and age; one recovery-speed guess; learns from soreness reports.
5. **Athlete Profile (background)** — built from all systems; read by the coaches and engines.
6. **Athlete Profile (visible page)** — where Shopping sits in the Food Library today.
7. **Cards and check-ins** — add a mark, fix a logged workout (Apply + Undo), injury card.
8. **Coach knowledge everywhere** — the coaches' memory used across the app.

## Progress
- Part 1 merged (PR 284), part 2 merged (PR 285), part 3 merged (PR 286), part 4 merged (PR 287).
- Part 7: injuries heard by the Gym Coach → an Apply card; new cards Add Mark, Save To Profile, Fix Workout (Apply + Undo, one shared past-workout save); food check-in after a hard workout; Why? names the RECOVERY+ reading.
- Part 8: the numbers check (a wrong target or body weight in a coach reply → one note with the app's numbers). Coach knowledge: every coach-style AI feature already gets the shared fact sheet (`AI.knows`); the plain-data readers (labels, barcodes, recipes) stay without it on purpose. The coach exam / token cuts need real AI calls (paid): left for Petros to approve.
- Parts 5 + 6 go out together (they share index.html, sw.js and strings): `AthleteProfile` (js/athlete/profile.js) + the page (js/athlete/profile-ui.js). The tile sits just before Shopping for now; Shopping, Recipes and My Fridge stay until the "Later" move.

## Later (reminders, not now)
- Setup chat + tutorial for first-time users (#25).
- Shopping, Recipes and My Fridge leave the Food Library, which becomes a database page; the Athlete Profile takes Shopping's place. **Step 1 done (owner, 8 Dec: "Hide recipes, fridge and shopping")**: hidden through `LIB_HIDDEN` in js/data/config.js (no tile, no pill, old links → the hub, no Add To Shopping card); their saved data and code are untouched and still in backups. Empty the list to bring them back.
- Watch / band data (#15, #18): planned, not built early.
