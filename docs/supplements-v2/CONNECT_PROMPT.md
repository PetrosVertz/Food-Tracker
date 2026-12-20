# Prompt: connect the supplement catalogue to the rest of the app

Paste this into a new Claude session (one branch, one job). It is a **later** job: it is not built yet and nothing below is permission to build it early (see "Planned" in `docs/architecture/contracts.md`).

**Status (20 Dec 2026, branch `claude/elegant-turing-y5mb6o`).** Owner: "check it and refine it, and then start adding everything interlinked with the systems that are already in the app. Especially the coaches need to be able to recommend or discourage certain supplements through the user's history and usage of the app." So this is no longer a later job. Done on that branch:
- Catalogue checked: HMB is a Workout supplement (its tip says daily with meals); curcumin (blood thinners) and fenugreek (diabetes medicine) now say to ask a doctor, English + Greek, also in `docs/supplements-list.md`.
- **Coaches recommend / advise against** (item 2 below, plus the owner's ask): `js/supp-advice.js` › `SuppAdvice.review()` reads the list, the ticks, workouts, food and RECOVERY+ sleep and returns facts with a reason (doubled up, keep apart, stimulant late, ask a doctor, no training in 14 days, protein already covered by food, not steady / steady, and "could help" for creatine, protein, electrolytes, vitamin D). Each rule stays quiet without its records. The coaches get it through the data tool `supplementAdvice` (js/athlete/tools.js), with the catalogue facts and the rules (label doses, ask a doctor, never diagnose, unknown = say so) in the answer itself (a persona line would break the prompt-size budget). The Food Coach context carries the top cautions. Test: `node tools/supp-advice-test.js`.
- Still to do, in this order: 1 Athlete Profiler / Athlete Picture (taken vs due by `cat` / `kind`), 5 Learning scorecard (did the plan hold), 3 RECOVERY+ context only, 4 the Carb and Protein Timing pairing check, then a coach card "Add To My Day" (proposes, the user applies) once the new Supplements tab exists, 6 the list of other readers. The Answer Checker step (a coach reply that contradicts the catalogue) is not built yet.

---

**Task.** The app now has a 100-supplement catalogue, `js/data/supplements.js` (`SUPP_DATA`, `SUPP_CATS`, `SUPP_KINDS`). Every row carries what the rest of the app can use: `cat` (category), `kind` (`pre` / `during` / `post` / `workout` / `health`), `wo` (before / during / after the workout / any), `with` (meal, carbs, fat, empty stomach, water), `water` (extra ml per day), `apart` (keep away from other supplements), `late` (stimulant, not near bed), `step`, and `tip` (English + Greek). Connect that information to the systems that can use it, one reader at a time, and show the owner a plan before writing code.

**Owner (Petros) is not a programmer.** Explain every result in plain words. Follow `CLAUDE.md` (change workflow, Store only, strings in English + Greek, no emoji, `node tools/check.js --boot --strict` before pushing, one branch, never push to `main`).

**Read first, only these:** `docs/architecture/module-map.md` rows for Supplements, Athlete OS, Athlete Profile, RECOVERY+, Coaches; `docs/architecture/contracts.md`; `docs/athlete-profile/PLAN.md`; `docs/learning-v1/PLAN.md`; then `rg -n "suppInfo|supps|suppLog"` for callers.

**What already reads supplements (do not duplicate, extend the one door):**
- `js/supplements.js`: `suppInfo()` finds a saved supplement's catalogue row; `suppNeedLines()`, `suppWaterFor()`, `suppsDue()`.
- `js/athlete/tools.js` › `supplements` tool and `js/athlete/actions.js` › `logSupplement` (what the AI coaches can read and propose).
- `js/profiler.js` (Athlete Profile library counts) and `AthleteProfile.learned()` (the one door to what the app learned).
- `js/food-coach.js` (what was taken today) and `js/gym.js` (the pre / post supplement chips on the workout screen).
- Saved data: `supps` (list) and `suppLog` (per day takes). Do not change their shape without a failing case in `tools/store-test.js` first.

**Connections to design (propose each, build only what the owner approves):**
1. **Athlete Profiler / Athlete Picture:** which supplements the user takes and how steadily (from `suppLog`), by `cat` and `kind`; a gap such as "takes creatine 6 of 7 days" is a fact, never a diagnosis.
2. **AI coaches (gym, food, Athlete OS):** give the coach the catalogue `tip`, `wo`, `with`, `late` and `apart` for what is on the user's list, so advice about timing (pre / post workout, with food, not near bed, keep iron away from calcium) matches the app. Coaches propose, the user applies; no emojis; go through `AIProvider`.
3. **RECOVERY+ and readiness:** use `kind`, `cat` and the taken days as context only (sleep and calm items near bed, joints and recovery items after hard weeks). Never change a recovery number because a supplement was taken; there is no proof for that in this data.
4. **Carb and Protein Timing / water target:** `suppWaterFor()` already adds the extra water; check the pairing tips (`carbs`, `protein`) land on the right row and the day's pre / post slots.
5. **Learning 1.0 scorecard:** a quiet "did the supplement plan hold" check (taken vs planned), no claims about results.
6. **Anything else that benefits** (Today reminders, Streak, achievements, notifications): list it with the owner-visible benefit; do not build it.

**Hard rules for the answers the AI gives about supplements:** the app reminds, it does not prescribe. No diagnosing, no dose advice beyond the catalogue's label doses, no "this cures". Anything with a health warning in its `tip` (medicine, pregnancy, thyroid, blood thinners, diabetes) stays as "ask a doctor first" in coach replies; run replies through the Answer Checker so a coach cannot contradict the catalogue. If the user types a supplement that is not in the catalogue, the coaches say what they do not know.

**Stop conditions:** a saved-data change is needed; a coach would have to give medical advice; a reader would need a second owner of the same data. Stop and ask Petros.

**Finish with:** what was connected, what was skipped and why, tests run (`node tools/supp-data-test.js`, `node tools/supp-pick-e2e.js`, `node tools/check.js --boot --strict`), and every agreed item with its status.
