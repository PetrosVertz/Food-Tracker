# Prompt 2 for the coding model: connect Attachments to every exercise and to the systems around them

Paste everything below the line into a fresh Claude Code session (strongest model). Do this AFTER, or together with, Prompt 1 phases that add the top-row icons. The owner, Petros, is not a programmer: plain words, no code talk.

---

Build the Attachments feature end to end: the menu, the saved choice per exercise, and every system that must react to it. Mockup: https://claude.ai/artifact/76BsDYLLTUFESBbRm1tG69, source `docs/prototypes/attachments-mockup/gen.js`.

## Read first
`CLAUDE.md`; `docs/HANDOFF-exercise-card-redesign.md` (sections 4, 7, 8, 10); `docs/exercise-settings-notes.md` sections I, I2, I3, I4, H7, H9, H11, H14, H17, H20; `docs/architecture/module-map.md` rows for Live workout, RECOVERY+, Progress, Gym Coach, Exercise picker; `docs/architecture/contracts.md` (Store, RECOVERY+, Planned list: do not build planned things early); `docs/architecture/recovery-plus.md`.

## The rules (owner, final)
1. **Never guess.** If the user has not chosen an attachment, nothing changes anywhere: the exercise's default behaviour, numbers and videos stay exactly as today. Never infer an attachment from weight, reps or history. Changing it later never rewrites old workouts.
2. **Saved per exercise** (`exAttach[exId] = key`, one owner in Store) and on that workout's exercise entry (`sessions[].exercises[].att`). "No Attachment" is a real explicit choice (plain cable end, baseline) and is different from "not set". Remove returns to not set.
3. **Which exercises**: cable exercises show the Attachment icon; machines show the Machine Position icon; a short flag list of exercises shows both (start with Lat Pulldown and Seated Cable Row; keep it as data, not hard-coded); barbell, dumbbell and bodyweight show none. Both icons are global on/off switches in Exercise Settings (always visible there), greyed icon-only when off.
4. **The menu**: 10 tiles in a symmetric 2-column grid (No Attachment, Rope, V-Bar, Straight Bar, EZ Bar, Lat Bar, Single Handle, Close-Grip Handle, Ankle Strap, Wide Row Bar; final list still to confirm with the owner), detailed diagonal line icons, tap a tile: a tall detail tile opens on the opposite side with a slowly spinning Blender model, "Main Muscle" (one) and "Also Works" (rest) as labels, NO percentages shown, "Use This" / "Remove". Name card shows "Using X". Tile movement uses FLIP with transform only.
5. **Muscle data** lives in a reviewed table in `js/data/gym.js`: per attachment, per exercise family, a main muscle and secondary muscles, plus a hidden approximate split used only by RECOVERY+ and growth. The shift between attachments is small and a good-enough estimate is accepted; mockup numbers are seeds only.

## Systems to connect (each one: owner, files, what stays identical, tests)
- **RECOVERY+** (`js/recovery-plus.js`, `RecoveryCore` stays pure): with an attachment set on that exercise entry, use its split as an input instead of the default; with none, results identical to today (add a test that replays existing saved workouts and compares snapshots). The live sore warning and next-workout check must use the same split.
- **Strength estimates, records and ranks** (`e1rm()` in `js/progress.js`, `tierFor()` / `rank4For()` in `js/gym.js`, `js/rank-v04.js`): different attachments allow different loads. Recommended default (owner has not decided): records and the e1RM line are kept per attachment when one is set; sets with no attachment stay on today's default line; ranks keep using the default line. Ask the owner before choosing between per-attachment lines and one merged line with a mark.
- **Progress** (`js/progress.js`, Strength by Muscle `sbmSeries()`): primary movers only; use the attachment's split for the muscle share when set; unchanged when unset.
- **Form window and videos** (`openDemo(exId)` in `js/gym.js`): load `form/<exerciseId>/<attachmentKey>` when an attachment is set, falling back to `form/<exerciseId>/default` (today's) when none is set or the variant is missing; per-attachment how-to text and mistakes (`CUES`, `SPECIFIC`, `MISTAKES`) may override with fallback; the body map uses the attachment's muscle split. Never show a broken image. Produce a manifest (exercise x attachment) of every render the owner must make in Blender.
- **Attachment tile media**: load `attach/<key>.webm` (MP4 / poster fallback, poster when Reduce Motion, line icon if the file is missing). Delivery list is in notes section I3.
- **Gym Coach / Athlete OS**: the coach may SUGGEST an attachment (for example "Use Rope" on a cable exercise), offline first (rules + table), AI only rewords; only the user's tap or a clear chat instruction (existing `gcCommand()` / `gcOrder()` with Undo) saves it, never silently. Feed it as structured data through `GymIntel` / `AthleteContext`; read recovery only through `RecoveryPlus.snapshot()` and `GymIntel.recovery()`, never a second reader.
- **Live card**: Attachment icon opens the menu; Machine Position icon opens its own window (whole numbers, per exercise per machine) from Prompt 1.
- **Backups and import**: new keys optional, old backups import unchanged; add the cases to `tools/store-test.js` first; update `docs/architecture/module-map.md`, `contracts.md` (persistence inventory) and `test-map.md` in the same branch.

## Hard rules
Branch `gym-<version>.<n>`, never `main`, no VERSION / CACHE change; Store / Phone / AI helpers only; strings English + Greek; Title Case; no emoji; `svgIcon()` icons; shared drag helper for anything draggable; `node tools/check.js --boot --strict` before pushing. The set-number press menu and Failure Drop Set markers are not part of this work and must not change. Stop at the open points and ask Petros; finish with a plain-words summary of done, skipped and what he must decide.
