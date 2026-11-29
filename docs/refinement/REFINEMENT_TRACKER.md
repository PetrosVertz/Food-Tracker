# REFINEMENT_TRACKER — authoritative progress record (V4.1 roadmap)

The one place progress on the 76 owner notes is recorded. The owner's notes are **not** copied or paraphrased here: their exact text lives,
unchanged, in `ORIGINAL_NOTES.md` (answers: `OWNER_CLARIFICATION_ANSWERS.md`, `OWNER_CLARIFICATION_MEDIA.md`, `OWNER_FINAL_CLARIFICATION.md`;
binding interpretation: `OWNER_DECISIONS.md`). Package files in this folder are immutable; only this tracker is updated.

Statuses: NOT STARTED · IN PROGRESS · VERIFIED EXISTING · IMPLEMENTED & VERIFIED · PROTOTYPE READY · DEFERRED · BLOCKED · TESTS INCOMPLETE.
A prototype is never counted as a production implementation. "Baseline" = what Patch 00 found in the code; it is evidence, not a fix.

## Patch log

| Patch | Date | Branch / commit | Result | Notes |
|---|---|---|---|---|
| 00 | 2026-11-29 | `claude/sleepy-volta-e2lcho` (package install + audit, no app code changed) | AUDIT COMPLETE | Package V4.1 installed (104 files, SHA-256 `d4cf8a53…bfa7`), baseline below |
| 01 | 2026-11-29 | `claude/serene-rubin-ugfhj9` (merged, PR 176) | IMPLEMENTED, headless-verified | #35 hardened (exact symptom not reproduced), #56 root cause reproduced + fixed, #57 fixed. Handoff at the end of this file |
| 02 | 2026-11-29 | `claude/kind-galileo-gibxkx` (not committed until the owner asks) | IMPLEMENTED, headless-verified | #26 + #62 done with one shared CSS pattern, no logic change. Handoff at the end of this file |
| 03 | 2026-11-29 | `claude/loving-lamport-sci9tq` (PR 178) | IMPLEMENTED, headless-verified | #53, #55. Handoff at the end of this file |
| 04 | 2026-11-29 | `claude/dazzling-fermi-mn4a8y` (PR 179) | IMPLEMENTED, headless-verified | #14, #20, #54. **Prerequisite 03 was NOT STARTED when this row was written; Patch 03 (PR 178) has since landed** (no caret / clear-X work in the repo); only 04's parts that do not need it were done. Handoff at the end of this file |
| 05 | 2026-11-29 | `claude/busy-edison-y8pht1` (uncommitted until the owner asks) | IMPLEMENTED, headless-verified | #1, #3 fixed, #2 fixed. Prerequisite 02 has no tracker entry (see handoff). Handoff at the end of this file |
| 08 | 2026-11-29 | `claude/quirky-ptolemy-gcd08n` (uncommitted until the owner asks) | IMPLEMENTED, headless-verified | #21, #34. Prerequisites 06 and 07 were not merged when the work began; both have since landed on main and been merged into this branch, checks re-run (see handoff). Handoff at the end of this file |
| 06 | 2026-11-29 | `claude/optimistic-davinci-64hp5j` | IMPLEMENTED, headless-verified | #7, #9. Prerequisite 00 done. Draft hints only, no saved-data schema change. One owner decision open (drop-set rows). Handoff at the end of this file |
| 07 | 2026-11-29 | `claude/charming-knuth-m472se` (uncommitted until the owner asks) | IMPLEMENTED, headless-verified | #11, #12. Prerequisite 06 merged (PR 181). Handoff at the end of this file |
| 11 | 2026-11-29 | `claude/modest-feynman-0y2sd6` | IMPLEMENTED, headless-verified; owner's replacement metric built (Q30 answered) | #29, #30. **Prerequisite 10 NOT STARTED** (no past-workout editor on main); unblocked data-integrity work done. Handoff at the end of this file |
| 09 | 2026-11-29 | `claude/friendly-ptolemy-0n5cr4` | IMPLEMENTED, headless-verified | #8. **Prerequisite 08 NOT STARTED (06 and 07 landed on main during this patch and are merged in)**; restoring does not depend on them (it saves the whole live workout whatever its sets hold), so only 09 was done. One owner check open (auto-end on reopen). Handoff at the end of this file |
| 16 | 2026-11-29 | `claude/trusting-goldberg-0b0mph` | IMPLEMENTED, headless-verified | #13, #17. Prerequisite 13 was scrapped by the owner; 09 merged. `node tools/check.js --boot --strict`: All checks passed |
| 10 | 2026-11-29 | `claude/wizardly-hawking-z8bkyw` | IMPLEMENTED, headless-verified | #25. Prerequisites 06, 07, 08, 09 all merged on main (PRs 181–184) before this patch started. Handoff at the end of this file |
| 12 | 2026-11-29 | `claude/zen-thompson-w23ix7` (uncommitted until the owner asks) | IMPLEMENTED, headless-verified | #5, #28. Prerequisites 00, 06, 07, 08, 09, 10, 11 all on main (verified in git log and tracker). Handoff at the end of this file |
| 14 | 2026-11-29 | `claude/epic-clarke-1aqjqr` (PR 188) | LOOK APPROVED AND SHIPPED (headless-verified); prototype approved by owner | #15. **Prerequisite 13 NOT STARTED** (no layout sandbox in the repo); the typography comparison does not need it, so only that was done. Handoff at the end of this file |
| 17 | 2026-11-29 | `claude/brave-hypatia-b08tba` (uncommitted until the owner asks) | PROTOTYPE READY (not shipped) | #18, #45. Prototype only: `docs/prototypes/17-exercise-card-settings.html`. **Prerequisite 13 is NOT STARTED** (see handoff). Handoff at the end of this file |
| 18 | 2026-11-29 | `claude/serene-ride-qh6a1j` (uncommitted until the owner asks) | IMPLEMENTED, headless-verified | #24, #27. Prerequisites 01 (PR 176) and 10 (PR 186) are on main; 02 is implemented (see its handoff) but has no merge line in this tracker. Handoff at the end of this file |
| 19 | 2026-11-29 | `claude/relaxed-allen-2pqnyw` | IMPLEMENTED, headless-verified | #58. Prerequisite 18 merged (PR 190/191), 10 merged. Handoff at the end of the Patch 18 handoff |

## Patch 19 handoff (2026-11-29, branch `claude/relaxed-allen-2pqnyw`)

**ID:** 58 — IMPLEMENTED & VERIFIED in headless Chromium (320 px, dark + light; no real phone). Owner text unchanged. Q16 applied (Delete = hold inside the editor, template only). Q18 applied: "gals" means "and", so no Kg field was added.
**What changed:** the workout editor's exercise cards are compact and symmetric: name with the X in the top-right corner; a second line with colour-coded muscle and equipment (same colours as the live workout) and the Form pill on the right; then Sets and Rest as two equal pill-shaped steppers with centred labels (cardio keeps Min). The "Weights are added when you do this exercise…" note shows once under the title (hidden if only cardio), not on cards. Cancel is gone: a Back arrow in the editor header (plus the app Back and tapping outside) closes it, saves nothing, and the existing draft memory (`js/draft.js`, 3 min) brings unsaved edits back. Delete now uses the shared `holdButton` (1 s, fill, haptic, "Hold to Delete" nudge on early release), the same as Discard in a live workout (it was a separate 0.9 s copy).
**Changed files:** `index.html` (`#ovTpl`), `js/gym.js` (`drawTpl`), `js/wire/04-gym.js` (Delete hold), `css/workout.css` (old `#tpDel` fill removed; Patch 19 block at the end), `tools/tpl-editor-e2e.js` (new, wired into `tools/check.js`), `docs/architecture/module-map.md`, `docs/architecture/test-map.md`. Live call path: Saved Workouts tile / New Workout → `openTpl()` → `drawTpl()`.
**Saved data:** none changed (same `tpls` shape). Rollback = revert the commit.
**Tests:** `node tools/tpl-editor-e2e.js` → 45 ok (short + long template, X/Form/symmetry/label centring/pill radius/colours/note once/no Cancel/no sideways scroll, steppers, X remove, Back keeps edits, hold 400 ms deletes nothing, hold 1.3 s deletes, history untouched, new workout has no Delete). `node tools/tpl-del-e2e.js`, `node tools/expick-e2e.js` (91/91) pass. Full `node tools/check.js --boot --strict` → exit 0, "All checks passed." (9 min 58 s). A first full run failed expick + Greek 320 px because I stashed files mid-run; the clean rerun passed. No evidence reused.
**Limitations / owner checks:** (1) hold feel only tested with a mouse; (2) Greek layout of the new cards only covered by the existing Greek 320 px check, not a dedicated before/after screenshot; (3) the Back arrow is a new in-sheet button (the sheet had none), please confirm that is what "back button" meant; (4) unsaved edits survive only 3 minutes (existing draft rule).
**Next eligible:** 20 (needs 18), 21 after 19 + 20; others whose prerequisites are met.

## Owner messages received after the package (verbatim, newest last)

| Date | Applies to | Owner text |
|---|---|---|
| 2026-11-29 | #8 / Patch 09 | `no it should open on start up always it open  the live workout if the user was in alive workout and closed the app` |
| 2026-11-29 | #8 / Patch 09 (auto-end decision) | `change it to 10 mins without logging anything , 15 mins no anwser please` |
| 2026-11-29 | #29 / #30 / Patch 11 (Q30 replacement metric) | `I think uh, hmm, so. I think muscles that are not being used primarily from an exercise should count only partly to recovery plus and not the strength estimates. Also, please let's try and not show estimates to the user as much as possible because those are not reliable. Show only what he has provided, basically. So it's good that it shows a percentage, but it should maybe do like a monthly, every month, every first of the month, it resets to 0, and then you can see how much stronger you got in the month, basically, in that specific. How do you call it? Muscle group. And let's have a setting, for example, in preferences, where you can change it from monthly to 2 months, 3 months, no, monthly, 3 months, 6 months, 1 year, all time. So you have the ability to choose to see the percentage of how strong you have gotten. What do you think?` |
| 2026-11-29 | #29 / Patch 11 (approves the proposal + graph) | `Yes, I like the changes, and also the little graph should follow as well. You should also make it, can we make it a bit smoother so it's more like curves and not points? And it should take into account the 1 month, 3 month, 6 month, or 1 year, or all time. So it depends how it's gonna show. And can you make it actually have like a color-coded, fainted color fill under the graph, so it shows like, you know, the volume under the graph, and add a small bracket around it as well.` |
| 2026-11-29 | #29 / Patch 11 (graph frame) | `make thje bracket bigger , and the ends of the graph should be inline with the sides of the bracket ( bo gap)` |

(Confirms the existing #8 requirement: on every start-up with a live workout saved, open the live workout. Baseline shows the app does not do this yet.)

## Baseline (Patch 00, 2026-11-29)

**Repository.** `PetrosVertz/Food-Tracker`, app version 0.8.1.1 (`js/data/config.js`), cache `tracker-v0.8.1.1` (`sw.js`); base commit `421a037` (main).
Plain HTML/CSS/JS PWA, no build step; 71 classic scripts sharing one global scope, loaded in `index.html` order. Routing map:
`docs/architecture/module-map.md` (source-verified 2026-11-22, still accurate for every path checked below). Saved data only through `Store`
(`js/platform/store.js`); records listed in `docs/architecture/contracts.md`.

**Live runtime entry points relevant to the roadmap**

| Area | Live code (verified by reading) | Saved data |
|---|---|---|
| Start-up / routing | `js/wire/08-settings-boot.js` → `route()` (js/ui.js), then `checkAbandoned()` after 1.2 s | ui.* (device) |
| Live workout | `js/gym.js` › `startSession()`, `newSet()`, `renderSession()`, `tickSet()`; clicks `js/wire/04-gym.js` (set type cycle, drops, L/R, add set) | active, sessions |
| Left/Right | `js/gym-lat.js` › `Lat`; `makeUni()` via `[data-uni]` in wire/04 | exercise `uni`, `jt`, `cv`; set `side`, `pr`, `skip` |
| Templates | `js/gym.js` › `openTpl()` (editor, `tpDel`), `renderTpls()`; QR `js/gym-share.js` | tpls |
| Strength by muscle | `js/progress.js` › `sbmSeries()`, `sbmStat()`, `openSbm()`; Gym hub stat `js/gym.js` (≈ line 1259) | derived only |
| Streak | `js/streak.js` › `Streak.compute()` (pure replay) | streak (synced), ui.stk |
| Fill My Macros | `js/today.js` › `renderPlan()`, `planItemCardHtml()` (pending suggestions live in `plans`, separate from `dayLog`) | plans, dayLog |
| Supplements | `js/supplements.js` › `renderSuppQ()`, `suppAnswer()` | supps, suppLog (`ans`: yes/no) |
| Coaches | `js/coach.js` (window), Gym Coach `js/gym.js` › `gymCoachSend()` + `js/gym-intel.js` › `GymIntel.applyOp()` (Apply + undo); Food Coach `js/today.js` › `logQ*`, `js/food-coach.js` | gymCoach, aiKnow, athleteMem |
| Robots (coach faces) | `js/platform/ai.js` › `robot()`; gym robot has a fixed lime sweatband | — |
| Athlete OS / RECOVERY+ | `js/athlete/*`, `js/recovery-plus.js` › `RecoveryPlus.snapshot()` | derived / athleteMem |
| Rank | `js/rank-v04.js` (live), `tierFor()` in gym.js; Social Hub `js/profile.js` | profile.rankSeason |

**Inactive / older implementations to watch:** `js/rank-engine.js` anchor curves (used by v0.4, but its own `loadOf` differs from the app's
`loadOf` in wire/04); "rank v2 (not live)" kept off by check.js; the old day-by-day streak was replaced by `Streak` (no second engine found).
No duplicate live engines were found for streak, recovery or set storage.

### Urgent finding — #29 / #30 "Estimated Strength" (data-integrity audit, no data changed)

- **Where the number comes from:** `sbmSeries()` in `js/progress.js`. For a muscle it takes every exercise that works it **at least 15 %**
  (`SBM_MIN_SHARE`) and, on the first workout, sets the muscle's "kg" to the share-weighted average of those exercises' **whole** estimated
  1-rep max (`e1rm()` = load × (1 + reps/30), `js/wire/04-gym.js`). So rows, pulldowns and pull-ups count as "biceps kg".
  For bodyweight exercises `loadOf()` adds the whole body weight (or 75 kg when no weigh-in), so pull-ups alone give ~100 kg+.
  That is how biceps can read 109 kg: it is a back-exercise number shown as a biceps number.
- **Does it reach AI / recovery / profile?** No. The per-muscle kg is derived on screen only (Progress sheet `openSbm()`, "% change" row,
  and the Gym hub "most improved muscle" stat). It is never saved. AI (`js/know.js`), Gym Coach (`js/gym-intel.js`), Profiler and
  Profile use **per-exercise** e1RM, not this per-muscle figure. RECOVERY+ uses sets/effort, not e1RM. **No stored data is corrupted**,
  so Patch 11 does not need pulling forward for data safety; it is still the next gym priority because the screen shows a wrong number.
- **#30 (only done sets):** `exHistory()` (js/gym.js) already keeps only `done` sets, no warm-ups; `isMainSet()` drops drop stages and the
  R side. Separate bug found: the Gym hub "best lift" stat (js/gym.js ≈1257) skips warm-ups with `st.warm`, a field no set ever has
  (warm-ups are `type: 'W'`), and counts sets whose `done` is missing. Assign to Patch 11.
- Replacement metric: **ask owner at Patch 11** (Q30). Do not invent one.

### Conflicts between current code and approved decisions

| Area | Current code | Approved decision | Patch |
|---|---|---|---|
| Freezes | Streak Savers: one per calendar month + Consistency Challenge bonus (10 days in two weeks), expire at month end, up to 2 | One initial freeze, +1 for a 5-workout week, max 1, never expires; monthly/bonus rules removed with safe migration (Q5) | 27 |
| All-rest week | `t <= 0 → 'off'`: "nothing lost" (streak paused) | All-rest disables streaks and resets current streak to 0 (Q4, final clarification) | 27 |
| Live workout on start-up | Opens last page; live workout only via Resume pill or idle question | Always open live workout on start-up (#8 + owner message above) | 09 |
| Drop sets | Type cycle N → W → D → F; inside a drop chain the type button adds another drop; no FD | D ↔ FD toggle; only D/FD inside a chain; FD inherits forward (Q9) | 08 |
| New sets | `newSet()` makes empty sets; grey hints only | Per-set memory of completed values (Q7, Q8) | 06 |
| Past workouts | No editor for finished workouts found (only template editor) | Edit everything except the date; no achievement changes (Q6, Q19) | 10 |
| Pending Fill My Macros | Kept per day in `plans`; never counted (good); no grey projection; old days' suggestions never cleaned | Grey projection on bars; cleanup on first confirmed log of a later day (final clarification) | 26 |
| Sweatband | Fixed lime colour | Follows theme colour | 41 |
| Food Coach edits | Gym Coach has Apply + undo; no Food Coach edit/delete of logged foods found | Both coaches edit via validated actions with Undo (Q34, Q35) | 39 |

### Baseline tests (2026-11-29, `node tools/check.js --boot --strict`)

Result: **exit 1, one known failure**, 33 checks ok (3 min 47 s). Everything passes (syntax, strings, ids, store/import 65, streak 86,
recovery 108, athlete 91, gym coach 80, food coach 250 + 37 browser, picker 81 browser, achievements 31 + 31 browser, boot dark + light,
browser import) **except** `tools/bento-e2e.js` › `Week Planner: 7 pills, Total Gym Sessions 4`. It fails again when run alone, and no
app code was changed in this patch, so it is pre-existing on main `421a037`. Not yet diagnosed; the test seeds dates relative to today
(2026-11-29 is a Sunday), so it may depend on the date. Any patch touching the Gym hub / Week Planner (02, 27) must not count this as its
own regression, and should diagnose it.

**Update (same day, diagnosed and fixed in the test only):** the app was right. The total counts the 4 Gym Days **plus** this week's rest
days with a logged workout (owner note #4). The test seeds workouts every 3 days back from yesterday, so on some weekdays one lands on a
rest day, and the hard-coded `'4'` failed (on 2026-11-29 the correct answer is 6). `tools/bento-e2e.js` now works the expected number out
from its own seed data, independently of app code. `node tools/check.js --boot --strict` → **exit 0, all pass**. No app code changed. Not covered automatically: real phones (safe areas, gestures, haptics), service
worker on https, real AI answers (`docs/architecture/test-map.md`).

### Visual references

`references/unilateral_overlap.png` (#11: the tall merged tick of a finished L/R pair runs down over the next pair's tick) and
`references/digital_clock.jpeg` (#15/#44: seven-segment digits with faded inactive segments). Both open correctly.

### Rollback strategy (no user data touched)

Each patch on its own branch and PR; `main` changes only by owner-approved merge, so rollback = revert that merge commit. Saved-data changes
must follow CLAUDE.md: failing case in `tools/store-test.js` first, schema migration that is idempotent and keeps old backups importable,
never wiping data. Before a storage patch ships, the owner can export a backup (Settings › Export) as a manual restore point.

### Open process questions (not blocking)

- CLAUDE.md says only the last branch of a round bumps VERSION / CACHE. This roadmap has no such branch; suggest Patch 99 (or the owner) decides when to bump.

## Per-note tracker (IDs 1–76; text in ORIGINAL_NOTES.md)

| ID | Patch | Mode | Status | Baseline evidence / where | Gate |
|---|---|---|---|---|---|
| 1 | 05 | Impl | IMPLEMENTED & VERIFIED (headless) | Reproduced at 390×844: with the bar collapsed (`body.pillsunk`) the dock outline was invisible (CSS sank every `.coachpill`, including the ghost) and sat 73 px below the bar's top; a bubble let go on that slot sprang to a pill that stayed sunk behind the bar (pill bottom 853 vs bar top 778). Fix in `js/coach.js`: slot measured from the main button's resting position (ignores the sink translate; same fix in `pillPlace()`), ghost exempt from the sink rule (`css/theme.css`), docking removes `pillsunk` in the same step with transitions off so the bubble lands on the real pill. `tools/coach-dock-e2e.js` (390×844, 360×700; fails before, passes now): pill visible above the bar, tappable, bubble/outline gone, no duplicate; far drop and pointercancel leave the bubble above the bar, tappable | Owner: confirm on a real phone (safe areas / touch not covered) |
| 2 | 05 | Impl | IMPLEMENTED & VERIFIED (headless) | Food Coach bubble (`data-nolib`) now hidden on every Food Library page (#food #store #meals #mymeals #supps; #fridge/#groc were already hidden by their own area): `inLib()` in `js/platform/ai.js` › `areaSync()`. Bubble stays in the page (opacity fade, not touchable), chat/messages untouched; back on Today it returns and the conversation is intact. Gym Coach bubble and the AI-job bubble unchanged. Failed 5 cases before the fix | — |
| 3 | 05 | Impl | IMPLEMENTED & VERIFIED (headless) | With the bar collapsed, dragging the bubble shows a thin theme-accent outline of the real pill (`.coachpill.cghost.sunk`) from the first moment, above the bar, brighter + a soft ring when close enough to let go; it follows the current layout and safe area (re-measured on resize), is not interactive, and is removed on release, cancel, hashchange or dock. Bar up: the earlier frosted ghost behaves as before | Owner: look at the outline style on a phone |
| 4 | 27 | Impl | NOT STARTED | Planner day pill `dayPillHtml()` js/today.js; skip `skipGymDay()` wire/06 | confirmed rules |
| 5 | 12 | Impl | IMPLEMENTED & VERIFIED (headless) | Workouts tile: Weekly / All Time pill, completed primary-muscle sets only; `ghMuscleSets(range)` js/gym.js, tap handler wire/05, `ui.ghSets`; see Patch 12 handoff | `tools/muscle-sets-e2e.js` |
| 6 | 22 | Impl | NOT STARTED | Log Food window, wire/06 + today.js | — |
| 7 | 06 | Impl | IMPLEMENTED & VERIFIED (headless) | Reproduced: every set of a bench template showed the same 80×8 hint. Now `setMemory()` / `setDrafts()` (js/gym.js) give each set slot (warm-up n, set n, drop stage n, side L/R) the most recent completed value of that slot, even from an older workout; no memory → the set before it (Q8); first set with no memory → the old suggestion. Shown as grey hints only: never done, never saved untouched, never written to past workouts. F mark comes back as a draft; a drop stage gets its own remembered kg. `tools/set-memory-e2e.js` 20/20 (12 fail on the old code) | Owner: should a remembered drop set re-create its drop rows automatically? (see Patch 06 handoff) |
| 8 | 09 | Impl | IMPLEMENTED & VERIFIED (headless) | `resumeLive()` wire/04 called at start-up (wire/08) and on return after ≥ 60 s; rest timer + exercise on screen saved with the workout; no double save. `tools/resume-e2e.js` 23 ok (fails on old code) | Auto-end timing set by owner: 10 min ask, 15 min no answer |
| 9 | 06 | Impl | IMPLEMENTED & VERIFIED (headless) | RIR, negatives, half reps remembered per set as grey dashed drafts (`extrasHtml()`); RIR 0 stays 0, no RIR stays none; ticking keeps only the drafts that are visible (a hidden extra adds nothing); tapping a grey RIR keeps it, a second tap clears it and it stays cleared (`dx`, removed on tick/save). Same e2e test | — |
| 10 | 44 | Prototype | NOT STARTED | No media code exists | feasibility + approval |
| 11 | 07 | Impl | IMPLEMENTED & VERIFIED (headless) | Reference image inspected; compact-row tall tick 4px too tall fixed (css/workout.css); see Patch 07 handoff — the screenshot's larger overshoot did NOT reproduce | `tools/uni-e2e.js` |
| 12 | 07 | Impl | IMPLEMENTED & VERIFIED (headless) | `settings.uniPref[exId]`, written by the pill tap, read by `wantUni()` | `tools/uni-e2e.js` |
| 13 | 16 | Impl | IMPLEMENTED & VERIFIED (headless) | Owner scrapped Patch 13, so prerequisite 13 no longer applies. The workout name now also shows small (11 px) and faint (70 %) directly above the exercise dots in the bottom card: `#sesDkTitle` in `index.html`, filled by `renderSession()` (js/gym.js) from the same name as the header, `.dkmid` / `.dktitle` in css/workout.css. Cut with … when long, hidden when unnamed, works with the 3 / 14 counter. The header name at the top is unchanged (kept so a future media header can use it). `tools/wtitle-e2e.js` 20 ok at 390×844 and 320×568, Greek, light theme, long, unnamed, 14 exercises; screenshot checked | Owner: look on a phone; decide if the top header name should go now |
| 14 | 04 | Impl | IMPLEMENTED & VERIFIED (headless) | Visible back button `#pkSBack` beside the search box while typing (`.pksearching`); it runs the existing `pkBack()` (clear search, keep filters / Select mode, picker stays open). `tools/expick-e2e.js` case 17 | Owner: confirm on a phone with the real keyboard |
| 15 | 14 | Prototype | IMPLEMENTED & VERIFIED (headless) — look only | `docs/design/timer-typography.html`: four looks side by side at the app's real sizes (clock 44 px, rest 20 px), samples 0:00 / 1:08 / 12:34 / 1:05:09, dark + light, 4 accents, a Live row. A current, B monospace, C seven-segment (reference image), D seven-segment + surround. No app code touched | Owner chose D (seven-segment + surround) with the surround GREY, not theme-coloured (applied to the prototype); final layout still to approve; then Patch 15 (also needs 09, 13) |
| 16 | 13 | Prototype | NOT STARTED | — | prototype only |
| 17 | 16 | Impl | IMPLEMENTED & VERIFIED (headless) | Display labels `kgLbl` / `repsLbl` in `js/data/strings.js` now Kg / Reps (Greek Kg / Επαν.); the one hard-coded 'kg' input hint in `js/gym.js` now uses `kgLbl`. Same labels feed the set header, input hints, aria-labels, the weight chip and the diary line in `js/today.js`. Saved data and field names untouched. `node tools/check.js --boot --strict`: All checks passed | `tools/wtitle-e2e.js` checks the set header + input labels; screenshot seen. Template editor shows no Kg / Reps text (only a note) |
| 18 | 17 | Prototype→Impl | PROTOTYPE READY (not shipped) | `docs/prototypes/17-exercise-card-settings.html`: empty card with every optional control; tap greys it, still shown in settings; second tab shows the resulting active card. Today's `openExSet()` (js/gym.js) is a list of switches and is untouched | Owner approves layout + which controls are optional |
| 19 | 43 | Prototype | NOT STARTED | — | prototype only |
| 20 | 04 | Impl | IMPLEMENTED & VERIFIED (headless, synthetic pointer events) | `.pkcard:active` (fired on every touch, even a swipe) replaced by `.pkcard.pr`, set by `pkPress()` (js/expick.js) only 70 ms after pointer-down and dropped on movement > 8 px, scroll or pointercancel; a moved/cancelled pointer never picks (`PK.moved`). Long press + Select mode untouched. Cases 17 | Not tested with a real finger / 120 Hz; owner to try rapid swipes on the phone |
| 21 | 08 | Impl | IMPLEMENTED & VERIFIED (headless) | Type cycle wire/04 (`data-type`); a set added after a failure set (New Set button, or the set queued when a failure set is ticked) now starts as an F draft; `tools/drop-fd-e2e.js` | Patch 08 |
| 22 | 36 | Impl | NOT STARTED | `gcChangeCard()` js/gym.js | — |
| 23 | 37 | Impl | NOT STARTED | `GymIntel.recovery()` / Athlete OS context | — |
| 24 | 18 | Impl | IMPLEMENTED & VERIFIED (headless) | `delTpl()` js/wire/04-gym.js, `renderTpls()` js/gym.js, tools/tpl-del-e2e.js | real-phone swipe feel |
| 25 | 10 | Impl | IMPLEMENTED & VERIFIED (headless) | Edit Workout on any past workout's sheet (`showSummary()`) → Edit Past Workout (`openHistEdit()` / `heSave()` in js/gym.js): name, minutes, kg, reps, set type (D ⇄ FD inside a chain), RIR, half reps, negatives, add / remove sets, add a forgotten exercise, remove a wrong one. Date, id, start time, set ids never change; Cancel and an unchanged Save write nothing; bad values refused. One save; records redone for changed exercises here and in later workouts; ranks quietly refreshed; volume / kcal / recovery estimate redone; achievements read the live-recorded copy (`live`), so nothing is unlocked, replayed or taken away. `tools/hist-edit-e2e.js` 51 ok (fails on old code) | Real-phone check; whole-workout delete not built (out of scope) |
| 26 | 02 | Impl | IMPLEMENTED & VERIFIED (headless) | Before: title row was `position:relative` (0.7.9 "titles scroll away", css/theme.css ≈823) and the carousels (`#gTabs`, `#fTabs`) were plain blocks, so both scrolled away. Now `section.page>header` and `section.page>.pcar` are sticky inside the page scroller, on a solid page-colour band. `tools/chrome-e2e.js` (new): at 390×844, 320×568, 844×390 the title row stays at 0, carousel at the same spot, no card visible in the gaps (pixel check), last card still ends above the bottom bar, light-mode band = page colour; Food Library, Gym Workouts, Profile also checked | Owner: confirm on a real phone (notch, keyboard) |
| 27 | 18 | Impl | IMPLEMENTED & VERIFIED (headless) | `#gScanBtn` index.html, `renderGym()`, tools/tpl-del-e2e.js | — |
| 28 | 12 | Impl | IMPLEMENTED & VERIFIED (headless) | Strength by Muscle rows 48 px tall (was 64), graph 96 × 32; see Patch 12 handoff | `tools/muscle-sets-e2e.js` |
| 29 | 11 | Audit→Impl | IMPLEMENTED & VERIFIED (headless), owner's replacement (Q30 answer) built | Root cause reproduced (fixture: chin-ups + pulldown + row at 80 kg body weight = 101 kg "biceps"; curls ~21 kg). Per-muscle kg removed at the source: `sbmSeries()` now returns a relative index only (1 = first reading), sheet headline + axis show % since first workout; "Estimated Strength" string removed. No AI / Gym Coach / RECOVERY+ / rank / profile consumer (static check). `tools/strength-e2e.js` | Owner: check on the phone; colour threshold 1 % (accepted with the proposal) |
| 30 | 11 | Audit→Impl | IMPLEMENTED & VERIFIED (headless) | Completed main sets only: `exHistory()` now also drops skipped sides; `finishWorkout()` no longer saves a skipped side with typed values as done; Gym hub best lift fixed (`st.warm` → type 'W', unfinished/skipped sets out). Planned 80 vs done 22 fixture → only 22 counts; history correction shows at once (nothing cached). `tools/strength-e2e.js` | Final regression with Patch 10's editor: DONE (see below) |
| 31 | 27 | Impl | NOT STARTED | `Streak.compute()`; all-rest currently pauses | confirmed rules |
| 32 | 27 | Impl | NOT STARTED | Monthly/bonus savers conflict with Q5 | migration |
| 33 | 28 | Impl | NOT STARTED | `drawStreak()`, `openStreak()` js/streak.js | — |
| 34 | 08 | Impl | IMPLEMENTED & VERIFIED (headless) | FD = `fd:true` on a `drop` stage; badge toggles D ⇄ FD; later stages inherit; RECOVERY+ counts finished FD; `tools/drop-fd-e2e.js` | Patch 08 |
| 35 | 01 | Impl | IMPLEMENTED & VERIFIED (headless) | Collapse = `body.pillsunk` (css/theme.css ≈1470, set by a scroll listener in js/wire/03-fridge-today.js, cleared only on `hashchange`). Clean tab taps from the collapsed bar already ended correctly in Chromium (reproduced 3 gaps: 0/60/150 ms) so the exact symptom was **not reproduced**. Two real defects found and fixed in `route()` (js/ui.js): (a) a page change with no `hashchange` (same-hash `go()`, direct `route()`) left the bar collapsed; (b) coming back to Today kept the old food-list offset (300 px) while the pills were up. `tools/nav-e2e.js` (fails on old code, passes now) | Owner: confirm on a real phone (safe areas / gestures are not covered) |
| 36 | 31 | Impl | NOT STARTED | No marquee code found | — |
| 37 | 25 | Impl | NOT STARTED | — | — |
| 38 | 38 | Prototype | NOT STARTED | — | approval |
| 39 | 42 | — | DEFERRED | Owner: do nothing now (Q38) | reopen only on owner request |
| 40 | 15 | Gated impl | NOT STARTED | — | layout approval |
| 41 | 15 | Gated impl | NOT STARTED | — | layout approval |
| 42 | 41 | Impl | NOT STARTED | Fixed lime sweatband, `robot()` js/platform/ai.js | — |
| 43 | 39 | Impl | NOT STARTED | Gym Coach Apply + undo exists; Food Coach edits missing | — |
| 44 | 15 | Gated impl | NOT STARTED | Reference image bundled | layout approval |
| 45 | 17 | Prototype→Impl | PROTOTYPE READY (not shipped) | Same file: tap toggles, 450 ms long press explains without toggling, always-on controls shake + explain, global vs per-exercise with Reset To Global, keyboard (Enter/Space, I). Nothing wired to the live card | Owner approval, then production wiring |
| 46 | 22 | Impl | NOT STARTED | — | — |
| 47 | 22 | Impl | NOT STARTED | — | — |
| 48 | 22 | Impl | NOT STARTED | — | — |
| 49 | 23 | Impl | NOT STARTED | — | — |
| 50 | 23 | Impl | NOT STARTED | — | — |
| 51 | 24 | Impl | NOT STARTED | — | — |
| 52 | 24 | Impl | NOT STARTED | Chips `lwChips()` js/today.js | — |
| 53 | 03 | Impl | IMPLEMENTED & VERIFIED (headless) | Baseline: caret set only in 3 places. Now one shared helper `caretEnd()` in `js/ui.js` (focusin + first tap-end). `tools/caret-e2e.js`: 8 caret cases pass (fail pre-patch). Number boxes excluded (browser gives no caret) | `claude/loving-lamport-sci9tq` |
| 54 | 04 | Impl | IMPLEMENTED & VERIFIED (headless) | Exercise picker already cleared the search on pick (`pkFinish()`) — VERIFIED EXISTING. Food: Log Food search (`lwAdd()` js/today.js) did not clear — now clears at the logged commit, not on opening the amount editor; ingredient search (`pickIng`) already starts empty on reopen. Cases 17–18 | Food Library / Fridge / Shop searches are not selection pickers, not changed; clear **X** button is Patch 03 |
| 55 | 03 | Impl | IMPLEMENTED & VERIFIED (headless) | Baseline: X existed on 5 boxes; missing on Food Log (`lSearch`), Fridge (`fSearch`), Rank picker (`rkSearch`), Stats (`stAllSearch`). Now wrapped in the existing `.logfX` X. 47 cases in `tools/caret-e2e.js` (incl. the 8 caret ones) pass; test asserts no bare `type=search` box remains | `claude/loving-lamport-sci9tq` |
| 56 | 01 | Impl | IMPLEMENTED & VERIFIED (headless) | Reproduced: the Food Library home decides "fits (no scroll) / scrolls" only on route + window resize (`bentoFit()` js/ui.js). If a tile grows later (late fonts, Greek, larger text, rotating stat) the page stayed locked and the last tile (My Fridge) sat 77–194 px behind the bottom bar with no way to scroll. Fix: a ResizeObserver on `#fBento` and its tiles re-runs `bentoFit()`. Verified at 390×844, 390×700, 360×640, 320×568: page scrolls, last tile ends 10 px above the bar. **Not reproduced:** a hidden My Fridge on the Fridge page itself (its pills end 24 px above the bar at 320–844 wide) | Owner: if My Fridge is still hidden on a real phone, send the screen size / iOS Safari vs PWA |
| 57 | 01 | Impl | IMPLEMENTED & VERIFIED (headless) | Before: Create a Workout + Gym Coach spanned x 8–382 at 390 px (bar 16–374), up to 66 px over in Greek. Now: button reads "+ Create" (Greek: "Δημιουργία"; string `createShort`, full name kept as `aria-label`); `coach.js` › `pillPlace()` measures against the bar: slimmer padding (`body.pairtight`), then the coach pill shows only its robot face (`.cpmini`, name for screen readers + tooltip). 44 px tall, no text scaling. 24 cases (320–600 px, EN/GR, dark/light) fit. Same shared fit also fixes the Today pair (Log Food + Food Coach) in Greek | — |
| 58 | 19 | Impl | NOT STARTED | `openTpl()` js/gym.js | — |
| 59 | 20 | Prototype | NOT STARTED | — | prototype only |
| 60 | 21 | Impl | NOT STARTED | `renderTpls()` js/gym.js | — |
| 61 | 21 | Impl | NOT STARTED | — | — |
| 62 | 02 | Impl | IMPLEMENTED & VERIFIED (headless) | Week Planner: title, carousel and the Advanced row (`.wpadv`, now a 36 px slim pill, was a 56 px rounded card) stay fixed in simple and advanced mode at the three sizes above; only the day cards scroll. Selected setting (`ui.wpAdv`) unchanged. Week switching: the planner has no week selector (it shows the current Mon–Sun), so nothing to switch | Owner: confirm on a real phone |
| 63 | 26 | Impl | NOT STARTED | `plans` kept apart from `dayLog`; no projection/cleanup | — |
| 64 | 35 | Impl | NOT STARTED | `js/shop.js` | — |
| 65 | 33 | Impl | NOT STARTED | `js/fridge.js` | — |
| 66 | 32 | Impl | NOT STARTED | `renderAll()` js/food.js | — |
| 67 | 32 | Impl | NOT STARTED | — | — |
| 68 | 31 | Impl | NOT STARTED | No marquee code found | — |
| 69 | 40 | Impl | NOT STARTED | `suggestRecipe` exists (wire/02 ≈287) | — |
| 70 | 34 | Audit→Impl | NOT STARTED | Yes/No question exists on the Supplements page (`suppAnswer()`); tile No pill to verify | — |
| 71 | 35 | Impl | NOT STARTED | — | — |
| 72 | 29 | Impl | NOT STARTED | `js/profile.js` | — |
| 73 | 30 | Impl | NOT STARTED | `lbCarMount()` js/profile.js | — |
| 74 | 30 | Impl | NOT STARTED | — | — |
| 75 | 30 | Impl | NOT STARTED | `js/gym-share.js` | — |
| 76 | 29 | Impl | NOT STARTED | — | — |

Count: 65 NOT STARTED (2 of them audited), 10 IMPLEMENTED & VERIFIED headless (#1, #2, #3, #7, #9, #35, #53, #55, #56, #57), plus #26, #62 (Patch 02), 1 DEFERRED (#39).

## Patch 00 handoff

Next eligible patches (prerequisite 00 only): **01, 03, 06, 13, 34, 36, 41**. Recommended next: **06** (per-set memory, core training chain
06 → 07 → 08 → 09 → 10 → 11), or **01** to start the navigation foundation.

## Patch 01 handoff (2026-11-29, branch `claude/serene-rubin-ugfhj9`)

**IDs:** 35, 56, 57 — statuses in the per-note table above (all IMPLEMENTED & VERIFIED in headless Chromium; no real-phone test).
**Changed files:** `js/ui.js` (`route()` clears `pillsunk` + Today list offset on a page change; `bentoFit()` re-run by ResizeObserver; Create button uses `createShort` + aria-label), `js/coach.js` (`pillPlace()` fits button + coach pill to the bar), `css/theme.css` (end: `body.pairtight`, `.coachpill.cpmini`), `js/data/strings.js` (`createShort`), `tools/nav-e2e.js` (new), `tools/check.js` (runs it under `--boot`), `docs/architecture/module-map.md` + `test-map.md`.
**Live wiring:** `route()` runs on every hash change / `go()`; `pillPlace()` runs from coach.js on resize, hashchange and DOM changes; the ResizeObserver is created at load in ui.js.
**Tests:** `node tools/nav-e2e.js` → 29 ok (fails 18+ cases on the pre-patch code); `node tools/check.js --boot --strict` → exit 0, all pass (incl. bento 44, picker 81, boot dark + light).
**No saved-data change, no migration.** Rollback = revert the commit.
**Limitations / owner decisions:** (1) #35's exact symptom did not reproduce with clean taps; the two defects found were fixed, please confirm on your phone. (2) Real safe-area insets (notch / home bar) cannot be simulated headless; rail and pills use the existing `env(safe-area-inset-bottom)` formulas, unchanged. (3) Gym Coach shows only the robot face when the pair would not fit (smallest phones, Greek) — owner may prefer a different fallback. (4) Coach docking (Patch 05) not touched.
**Next eligible:** 02 (needs 01), 03, 06, 13, 34, 36, 41.

## Patch 04 handoff (2026-11-29, branch `claude/dazzling-fermi-mn4a8y`)

**IDs:** 14, 20, 54 (statuses in the per-note table). **Prerequisite:** 03 is not done; nothing here needs its code, but the X clear button (#55) and caret rule (#53) are still missing, so "search clearing follows #54/#55" is only half covered (programmatic clear done, user X not).
**Changed files:** `js/expick.js` (`pkPress()`, click guard, back-button wiring), `js/today.js` (`lwAdd()` clears `#lSearch`), `index.html` (`#pkSBack`), `css/workout.css` (`.pkcard.pr`, `.pksbk`), `tools/expick-e2e.js` (cases 17–18).
**Live wiring:** `pkSetup()` (called from wire/04-gym.js) installs `pkPress`; `lwAdd()` is called from the Log Food row buttons in wire/03.
**Tests:** `node tools/expick-e2e.js` → 91/91; `node tools/check.js` passes; `--boot --strict` result noted below.
**No saved-data change.** Rollback = revert the commit.
**Limitations:** pointer events were synthesised (no real touch / scroll gesture or phone keyboard); the new #20 checks were not run against the old code to prove they fail there. Select-mode picks from search keep the search text until Add (N) (that is when the commit happens).
**Next eligible:** 03 (do it before 22/24/35), 02, 06, 13, 34, 36, 41.

## Patch 02 handoff (2026-11-29, branch `claude/kind-galileo-gibxkx`)

**IDs:** 26, 62 — IMPLEMENTED & VERIFIED (headless Chromium only; no real phone). Prerequisite 01 is merged (PR 176) and present.
**Changed files:** `css/theme.css` (new block at the end: sticky title row, sticky `.pcar`, slim pill `.wpadv`, `--pcarh`/`--chromeTop`), `tools/chrome-e2e.js` (new), `tools/check.js` (runs it under `--boot`), `docs/architecture/test-map.md`. No JS or markup change, no saved data, no migration. Rollback = revert the commit.
**Live wiring:** pure CSS on elements the app already builds: `section.page>header` (index.html, all six pages), `#gTabs` / `#fTabs` (`pillCarousel()` in js/ui.js adds `.pcar`), `#wpAdv` row from `renderGymPlan()` (js/gym.js). The Advanced click handler (wire/05) and `ui.wpAdv` are untouched.
**Tests:** `node tools/chrome-e2e.js` → all ok (fails on the pre-patch CSS: title and carousel scroll away); `node tools/check.js --boot --strict` → exit 0, all checks passed (incl. chrome-e2e, nav-e2e, bento, picker, boot dark + light).
**Audit of pages (what changed / what did not):** title row fixed on Today, Food Library, Gym, Supplements, Profile, Settings (shared header). Carousel fixed on Gym and Food Library, the only pages with a page-level carousel. NOT changed, on purpose: the Leaderboards pill strip (`#lbCar`) inside the Profile page body (it sits under other cards, not at the top of the page); full-screen windows (their sticky titles already exist, Patch 01/0.7.9 rules); Today's food list (already its own pinned scroller). Back arrow already fixed.
**Limitations:** keyboard-open and rotation were checked only as viewport sizes (844×390 landscape), not with a real on-screen keyboard; the Planner shows the current week only (no week switcher exists), so "switch weeks" had nothing to test; the band behind the carousel is a hard-edged strip (no blur/fade), chosen for smooth scrolling.
**Owner decisions:** none blocking. Optional: want the Leaderboards pills (Profile) fixed too?
**Next eligible:** 03, 05 (needs 01 + 02), 06, 13, 18 (needs 10 too), 31, 34, 36, 41.
## Patch 03 handoff (2026-11-29, branch `claude/loving-lamport-sci9tq`)

**IDs:** 53, 55 — IMPLEMENTED & VERIFIED in headless Chromium (no real phone / real mobile keyboard / IME test).
**Changed files:** `js/ui.js` (`caretEnd()` + focus listeners), `index.html` (4 search boxes wrapped in `.logfX`), `css/theme.css` (two small rules), `tools/caret-e2e.js` (new), `tools/check.js` (runs it under `--boot`), `docs/architecture/module-map.md` + `test-map.md`.
**Live wiring:** the focus listeners are document-wide, so every text / search / email / tel / url / password box and textarea gets it; `logfXInit()` (wire/02) adds the X button at load; `logfXTap` handles the tap.
**Tests:** `node tools/caret-e2e.js` → all ok (4 fail on the pre-patch code).
**No saved-data change, no migration.** Rollback = revert the commit.
**Nuances for the owner:** (1) Your note says "whenever the user presses"; per your Q24 answer the caret goes to the end on the first press/focus only, and after that you can move it yourself. (2) Number boxes (weights, kcal…) are not changed: browsers give no caret there. If you want it, say so and those would need to become text boxes with a decimal keypad. (3) Settings search and Exercise picker already had their own X, left as is. (4) Search boxes added later should use `<div class="logfX">`.
**Next eligible:** 06, 13, 34, 36, 41 (04 and 05 are already merged).

## Patch 05 handoff (2026-11-29, branch `claude/busy-edison-y8pht1`)

**IDs:** 1, 2, 3 — all IMPLEMENTED & VERIFIED in headless Chromium (no real-phone test).
**Prerequisites:** 01 merged (PR 176). **02 has no entry in this tracker and was not run**; Patch 05 does not depend on its code (fixed headers / planner chrome), so I continued and flag it. Please confirm 02 is done or dispatch it.
**Changed files:** `js/coach.js` (`ghostGeo()` / `ghostStart()` / `ghostEnd()` / `pillPlace()` / `closed()` / resize + hashchange), `js/platform/ai.js` (`inLib()`, `areaSync()`), `css/theme.css` (ghost exempt from the sink rule; `.cghost.sunk` outline), `tools/coach-dock-e2e.js` (new), `tools/check.js` (runs it under `--boot`), `docs/architecture/module-map.md`, `docs/architecture/test-map.md`.
**Live wiring:** the bubble's drag helper (`AI.drag` in `bubble()`) calls `ghostStart/ghostMove/ghostEnd`; `areaSync()` runs on every hashchange and when a bubble is created or its chat closes.
**Tests:** `node tools/coach-dock-e2e.js` → 39 ok (fails on the pre-patch code: outline invisible/behind the bar, pill stuck behind the bar, Food Library pages for #2); `node tools/check.js --boot --strict` → exit 0, all checks pass (incl. coach docking e2e 39, nav 29, bento 44, picker 81, food coach 250 + 37).
**No saved-data change, no migration.** Rollback = revert the commit.
**Limitations / decisions:** (1) Real touch, safe-area insets and haptics not tested. (2) Docking with the bar collapsed ends the collapsed state (the bar expands and the pills rise) — chosen so the pill is visible without expanding it by hand; scrolling the food log down collapses it again. (3) The outline also hides while the Food Coach chat is open, as before. (4) Gym Coach bubble untouched except that it shares the dock fix.
**Next eligible:** 03, 06, 13, 18 (needs 10 too), 31, 34, 36, 41.

## Patch 08 handoff (2026-11-29, branch `claude/quirky-ptolemy-gcd08n`)

**IDs:** 21, 34 — IMPLEMENTED & VERIFIED in headless Chromium (no real phone / touch test).
**Prerequisites:** 06 and 07 were NOT STARTED when I began; both are now merged on main and merged into this branch. Interplay: the failure draft (type F from the previous set) is applied first, then 06's `memTypes()` (it only touches plain N sets, so it never overrides F); `addDrop()` keeps 06's `memDrop()` (remembered kg) and adds the FD inheritance.
**Changed files:** `js/gym.js` (`chainHasFd()`, `failDraft()`, `addDrop()`, badge label / `fd` class / aria label, queued set after a failure set), `js/wire/04-gym.js` (badge on a drop row toggles D ⇄ FD, pairs together; New Set after F), `js/recovery-plus.js` (`setEffort`: finished FD = failure effort; `failSets` counts a finished FD stage), `css/workout.css` (end: `.setrow.fd`), `js/data/strings.js` (`dToFd`, `fdToD`), `tools/drop-fd-e2e.js` (new), `tools/recovery-test.js` (+3 cases), `tools/check.js` (runs the e2e under `--boot`), `docs/architecture/module-map.md`, `test-map.md`.
**Live wiring:** the click handler on `#sesBody` (wire/04) → drop-row badge toggles `fd`; dotted Drop button (`[data-adddrop]`) → `addDrop()` which inherits FD; render in `exCardHtml` rows (gym.js).
**Saved data:** one optional flag `fd:true` on drop stages (sets stay whole objects, so it persists through active, finish, history, backup, import). Old data has no flag = plain D. No migration; rollback = revert (the flag is then ignored).
**Rules as built:** the first D (the main set) still cycles N → W → D → F as before. Inside a chain (rows under it) the badge only toggles D ⇄ FD, never F / W. Any earlier FD stage in the chain makes a *newly added* stage FD; earlier stages are never rewritten; each stage can be corrected on its own. A new chain under another set starts plain. For L/R pairs both rows toggle together. FD is purple fill, red outline, red letters (dark 5.7:1, light 4.9:1 — checked); the dotted Drop button is untouched.
**Tests:** `node tools/drop-fd-e2e.js` → 33 ok (fails on pre-patch code); `node tools/recovery-test.js` → 111/111; `node tools/check.js --boot --strict` → exit 0, "All checks passed" (incl. drop-fd e2e 33, nav 29, chrome 118, caret 47, coach dock 39, boot dark + light).
**Assumptions to confirm:** (1) "After FD the rest are auto FD" read literally: a stage added after one you corrected back to D is still FD because FD appeared earlier in that chain. (2) A finished FD stage adds failure effort for RECOVERY+ (plain drop stages unchanged); profiler / stats percentages were left alone (they count main sets only).
**Next eligible:** 06 (then 07, then 09 which needs 06, 07 and 08), 13, 36, 41.
## Patch 06 handoff (2026-11-29, branch `claude/optimistic-davinci-64hp5j`)

**IDs:** 7, 9 — IMPLEMENTED & VERIFIED in headless Chromium (no real-phone test). Prerequisite 00 done.
**Changed files:** `js/gym.js` (new `setSlots()`, `setMemory()`, `setDrafts()`, `sxDraft()`, `setAdopt()`, `sxDismiss()`, `memTypes()`, `memDrop()`; used by `cardHtml()`, `extrasHtml()`, `openSx()`, `sxSave()`, `tickSet()`, `startSession()`, `addDrop()`, `addToSession()`), `js/wire/04-gym.js` (RIR tap, Arrow keys, Add Set, `finishWorkout()` strips `dx`), `css/workout.css` (`.sxb.mem`, `.sxr button.mem`), `js/data/strings.js` (`setMemL`), `tools/set-memory-e2e.js` (new), `tools/check.js` (runs it under `--boot`), `docs/architecture/module-map.md`, `test-map.md`.
**Live wiring:** `renderSession()` → `cardHtml()` → `setDrafts()` on every live card; tick button → `tickSet()` → `setAdopt()`; template start → `startSession()` → `memTypes()`.
**Rules as built:** a set's place = its number among the sets actually completed in that workout (a saved workout keeps only ticked sets, so an unticked middle set shifts the later ones up). Memory only carries across the same load meaning (a typed total of two bells is not mixed with per-hand weights; old workouts without a convention count as plain). After a break (Gym Coach comeback active) the kg hint stays the lighter comeback weight; reps and extras still come from memory. Leaderboard Attempt mode and cardio are unchanged.
**Behaviour change to know:** the grey kg hint is now last time's value for that set, not Gym Coach's progression target (that stays only for sets with no memory and in the Gym Coach chat).
**Saved data:** no change to past workouts or backups; one draft-only field `dx` on live (unfinished) sets, removed on tick and before saving. No migration; old backups import unchanged. Rollback = revert the commit.
**Tests:** `node tools/set-memory-e2e.js` → 20 ok (12 FAIL on the old code); `node tools/check.js --boot --strict` → see PR.
**Owner decision (open):** Q7 says remember "drop-set structure". Built: each drop stage remembers its own kg / reps once the drop is added. Not built: re-creating the drop rows by themselves at the start, because an untouched drop row stops the rest timer and the auto next set. Want them re-created automatically? (Patch 08 is the natural place.)
**Next eligible:** 07 (needs 06), 03, 13, 34, 36, 41.

## Patch 07 handoff (2026-11-29, branch `claude/charming-knuth-m472se`)

**IDs:** 11, 12 — IMPLEMENTED & VERIFIED in headless Chromium (no real phone). Original wording untouched in `ORIGINAL_NOTES.md`.
**Prerequisite 06 (per-set memory):** it was NOT STARTED when I began; it landed on main (PR 181) while I worked, so I merged main in and re-ran everything on top of it. 06's set drafts (`memTypes`, `setDrafts`) and my L | R memory do not touch the same data (06 = per-slot kg/reps hints on sets; 07 = which layout a new card starts in).
**Reference:** `references/unilateral_overlap.png` opened and inspected. It shows the tall green tick of a finished L/R pair running down past its two rows into the next pair's tick, on compact (older) rows.
**#11 — what I found and fixed:** older finished rows are drawn compact (28 px) and sit 4 px closer together, but the tall tick was sized as if they were not, so it stuck out 4 px past its pair (reproduced at 375×667 and 320×568 with 3 pairs, 2 done; not at 390×844, where the card is not squeezed). Fix: one CSS variable `--oldpull` now drives both the row pull-up and the tick height (`css/workout.css`, `.exc.capped .setrow.old.lmerge .sok`). Touch size unchanged (tall tick 48 wide, 60–84 tall). Still one Finish action for both sides.
**Not reproduced:** the screenshot's overshoot is much larger (~20 px, as if the full-size 84 px tick sat on compact rows) and its newest pair shows two separate ticks. I could not produce that in the current code (compact pairs measure 60 px, full pairs 84 px, exactly their rows). It may come from an older build on the phone, or a state I did not hit. **Please check on the phone after this version; if it still overlaps, tell me what you did just before (e.g. reopened a set, added half reps, rest timer running).**
**#12:** `settings.uniPref[exId]` (true/false), written only when you tap the L | R pill on that exercise (`uniPrefSet()`, wire/04-gym.js); read by `wantUni()` when a card is created: starting a workout from a template without its own L/R flag, Add Exercise (`addToSession`), and exercise swap (`latReset`). No choice yet = the old default (`isUni`). The pill's global on/off never touches the stored choice; while the pill is off the default is used (you could not see or change it). Finished sets and history are never rewritten. Additive key in the existing settings object: no migration, old backups import unchanged. Rollback = revert the commit.
**Decisions for the owner:** (1) A saved template that explicitly says L/R on or off still wins over the memory (it is a deliberate setup); say if the memory should win. (2) With the pill switched off globally, new exercises use the default, not the memory.
**Changed files:** `css/workout.css`, `js/gym.js`, `js/wire/04-gym.js`, `tools/uni-e2e.js` (new), `tools/check.js`, `docs/architecture/{module-map,test-map,contracts}.md`.
**Tests:** `node tools/uni-e2e.js` → all ok (the tick checks fail on the pre-patch CSS: 10 failures); `node tools/check.js --boot --strict` → exit 0, all checks passed (after merging main with Patch 06: set-memory 20, unilateral 182, chrome 118, nav 29, etc.).
**Next eligible:** 08 (needs 06 + 07), 13, 34, 36, 41.

## Patch 09 handoff (2026-11-29, branch `claude/friendly-ptolemy-0n5cr4`)

**ID 8:** IMPLEMENTED & VERIFIED in headless Chromium with real reloads (a reload = app killed and reopened). No real-phone test.
**Prerequisites:** 06 landed on main during this patch and is merged into this branch (its grey per-set hints are worked out from history, so they come back on reopening; all tests below ran with it). 07 (L/R) also landed and is merged in; its per-exercise L | R choice comes back with the workout. **08 is NOT STARTED.** Restoring does not depend on it: the whole live workout is saved on every change, so its FD fields will come back the same way. Patch 10 needs 08 too.
**What was already there (verified, not rebuilt):** every set, ticked or only typed, and the workout start time were already saved on each change; finishing already cleared the live workout.
**What was missing and is now done:**
1. Start-up opened the last page (Resume pill only). Now a live workout opens straight away on start-up, over whatever page was last open, and also when you come back to the app after 60 s or more away (a quick app switch leaves you where you were).
2. The rest timer lived only in memory and was lost. It is now saved as its end time (`restT`), so a reopened workout shows the rest really left; a rest that ended while the app was closed is simply gone (no late bell).
3. The exercise you were on was lost (always back to the first). It is saved when a swipe settles (`pg`, `pgTop`) and comes back.
4. Duplicates: a workout that is already in past workouts (app closed in the middle of finishing) is cleared on start-up instead of being reopened, and finishing can never save the same workout twice.
5. Nothing is started or finished by reopening. The workout clock counts the time away from its saved start.
**Changed files:** `js/wire/04-gym.js` (`saveG()` writes `restT`; `finishWorkout()` duplicate guard + live-only fields removed from the saved workout; `aeTimes()` shared with `checkAbandoned()`; new `resumeLive()`, `livePage()`, `liveDropSaved()`, return-to-app listener), `js/wire/08-settings-boot.js` (one line: start-up calls `resumeLive()`), `js/wire/10-workout.js` (one call: `livePage()` when a swipe settles), `tools/resume-e2e.js` (new), `tools/check.js` (runs it under `--boot`), `tools/store-test.js` (2 import cases), `docs/architecture/module-map.md`, `contracts.md`, `test-map.md`.
**Saved data:** optional fields on the live workout only (`restT` { end, total, xi, si }, `pg`, `pgTop`). Missing = no rest running / first exercise, so older saves and backups work unchanged; nothing is migrated or rewritten; the fields are dropped when the workout is saved to past workouts. Rollback = revert the commit (the extra fields are then ignored).
**Tests:** `node tools/resume-e2e.js` → 23 ok (fails on the pre-patch code at the first check); `node tools/store-test.js` → 67 ok; `node tools/check.js --boot --strict` → exit 0, all checks pass (incl. live workout reopen e2e 23, with 06 + 07 merged in). Before/after screenshots: reopening mid-rest showed the Food Log with a Resume pill before; now it shows the workout with the rest timer at the time left.
**Owner decision — RESOLVED 2026-11-29 (message above):** the auto-end rule stays, with new times: "Finished Your Workout?" after **10 min** with nothing logged (was 5), saved after **15 min** with no answer (was 10), so about 25 min in total. Read as 15 min after the question; `AE_ASK` / `AE_END` in `js/wire/04-gym.js`; `tools/resume-e2e.js` checks 8 / 20 / 26 min. Original question, kept for the record: the spec's test line says reopening must never finish the workout automatically. The app already has your 0.7.4.2 rule: 5 min after the last rest with no new set it asks "Finished Your Workout?", and 10 min later it saves the workout ending at your last set, also when the app was closed for that time. I kept that rule. So if you reopen the app more than ~15 min after your last rest ended, the workout is already saved (once) and the app does not open it. If you prefer that reopening always brings the workout back and only asks, say so; it is a small change.
**Assumptions:** "comes back to the app" = away 60 s or more (on iPhone a closed app usually restarts anyway, which always reopens the workout). A running timed hold (plank etc. countdown) is not restored; its set stays unticked with what you typed.
**Next eligible:** 08 (then 10), 13, 34, 36, 41.

## Patch 11 handoff (2026-11-29, branch `claude/modest-feynman-0y2sd6`)

**IDs:** 29 — IMPLEMENTED & VERIFIED (headless) for the removal; replacement metric **NEEDS OWNER DECISION (Q30)**. 30 — IMPLEMENTED & VERIFIED (headless).
**Prerequisites:** 00 done. **10 (historical editing) NOT STARTED**: no editor for finished workouts exists on main. Nothing here depends on it: Strength by Muscle is worked out fresh from saved workouts every time it is shown (no cache), so a corrected workout shows at once (simulated in the test by changing a saved set). When Patch 10 lands, re-run `node tools/strength-e2e.js` as the final regression the spec asks for.
**Root cause (#29), reproduced with a fixture (the owner's own records were not available, so the exact 109 kg could not be replayed):** `sbmSeries()` (js/progress.js) put a muscle's first reading in kg = the share-weighted average of the *whole-lift* estimated 1RM (`e1rm()` = load × (1 + reps/30), js/wire/04-gym.js) of every exercise that works it ≥ 15 %. A chin-up counts 35 % biceps and its load is your whole body weight (`loadOf()`), a pulldown 20 %, a barbell row 15 %. A back day at 80 kg body weight gives chin-up 101 kg, pulldown 100 kg, row 101 kg → "biceps 101 kg", while the curls are ~21 kg. Later workouts move that number by the exercises' % changes, so ~109 kg is exactly what this produces. It was a back-and-body-weight number labelled as biceps.
**Where it went (audit):** only on screen: Progress rows (%), the muscle sheet (the kg headline "Estimated Strength" + kg axis), the Gym hub "most improved muscle" stat (%). Never saved. AI context (`js/know.js`), Gym Coach (`js/gym-intel.js`), Profiler, Profile/Social Hub, rank v0.4 and RECOVERY+ use per-exercise e1RM or sets/effort, never the per-muscle number. So no saved data was wrong and no migration is needed.
**What changed:**
1. `js/progress.js`: the per-muscle kg no longer exists. `sbmSeries()` returns a relative line (1 = your first reading); `sbmStat()` % and colour use it (colour threshold was 0.5 "kg", now 1 % — an interim equivalent, see decision 2); the sheet headline is the % with "Since Your First Workout", the axis is % instead of kg. Rows, % values and the hub stat are unchanged.
2. `js/data/strings.js`: `sbmEst` ("Estimated Strength") replaced by `sbmSince` (EN + EL).
3. `js/gym.js`: `exHistory()` also drops a skipped side (`skip`); Gym hub "best lift" counts completed sets only (it checked `st.warm`, a field no set has, and counted sets with no `done`).
4. `js/wire/04-gym.js` › `finishWorkout()`: kg + reps typed on a skipped side are no longer turned into a done set when you finish by hand.
5. `tools/strength-e2e.js` (new, in `check.js --boot`), `tools/check.js`, `docs/architecture/module-map.md`, `test-map.md`.
**Unchanged on purpose:** per-exercise e1RM (with body weight for body-weight lifts) used by Gym Coach, rank, AI and Profile; which exercises feed a muscle (≥ 15 %); the owner rule that kg + reps typed but not ticked count as done when you finish by hand (only skipped sides are excluded).
**Tests:** `node tools/strength-e2e.js` → 17 ok (9 FAIL on the pre-patch code: the kg, a skipped side counted (+110 % instead of +10 %), hub best lift 200 kg from an unfinished set); `node tools/check.js --boot --strict` → exit 0, "All checks passed." (incl. strength data e2e 17). Fixtures: curls, unilateral (R side, skipped side, two-bell total read per bell), body weight (chin-up), machine (preacher), planned/unfinished, warm-up, drop stage, history correction. Screenshot checked at 375 px: % axis labels fit. Not tested: real phone.
**Saved data:** none changed; no migration; old backups unaffected. Rollback = revert the commit.
**Owner decisions (Q30 asks to be asked here):**
1. **Replacement strength metric.** The kg is gone; the rows still show each muscle's % trend. Choose one: (a) keep it as is (% only); (b) count only exercises where the muscle is the main mover (e.g. biceps = curls only; today a pulldown or row also moves the biceps line, so biceps +15 % can really be your pulldown improving); (c) show a real per-exercise kg instead (e.g. "Biceps: best Dumbbell Curl 16 kg × 10"); (d) something else you have in mind, or remove Strength by Muscle entirely. Nothing new is built until you pick.
2. The green/red colour now needs a 1 % change over the last two weeks (it was 0.5 of the removed kg number). Fine, or another threshold?
**Next eligible:** 12 (needs 11 — can compact the existing cards without the replacement), 10 (still needed by 11's final regression, 18, 27, 29), 13, 34, 36, 41.
**Owner answer to Q30 received (2026-11-29, verbatim above).** Read as: (1) a muscle feeds Strength by Muscle only from exercises where it is a primary mover; RECOVERY+ keeps partial credit — VERIFIED EXISTING (`js/recovery-plus.js` adds `share / 100 × effort` per head, so a 20 % biceps share already counts 20 %). (2) Show estimates as little as possible; % only. (3) % resets to 0 at the start of each period; Preferences setting: 1 month · 3 months · 6 months · 1 year · all time. Not built yet: details sent back to the owner for confirmation (primary-mover rule, period start, baseline, colour, default).
**Owner's replacement built (2026-11-29, after the approval message above).**
1. Primary movers only: `sbmPrimary(id)` = the row(s) with the biggest summed share of the exercise (ties count for both); biceps = curls, chin-ups / pulldowns / rows go to Back, reverse curl to Forearms. The old "≥ 15 % share" rule is gone. RECOVERY+ unchanged (already partial credit).
2. % per calendar period: `settings.sbmPeriod` (1 = default, 3, 6, 12 months, 0 = all time), chooser on the Progress page under "Strength by Muscle" (1M · 3M · 6M · 1Y · All; full names read aloud). Periods start on the 1st (quarters 1 Jan / Apr / Jul / Oct, halves 1 Jan / Jul, year 1 Jan). Start point = the last reading before the period, so the first workout in it already counts; nothing before it = the first reading in it. Nothing this period yet = +0 %, gray, and the Gym hub makes no "most improved" claim. The line runs to today. Colour: green up ≥ 1 %, red down ≥ 1 %, gray otherwise (the two-week rule is gone). The Gym hub stat follows the same period.
3. Graph (row and sheet): monotone smooth curve (no wiggles past the readings), faint fill under it in the row's green / red / gray, thin rounded frame ("bracket" read as a frame around the graph — say if you meant something else). Sheet headline "+x% · Since 1 Nov" (or "Since Your First Workout" for All), axis in %.
4. Placement: the owner said "a setting, for example, in preferences"; it sits on the Progress page itself, where the % is read (one tap, no Settings trip). Can move to Settings if preferred.
Files: `js/progress.js`, `js/wire/04-gym.js` (tap handler), `js/data/strings.js` (`sbmFrom`, `sbmPer*`, `sbmPerL*`, `sbmPerT`, `sbmHow` EN + EL), `css/workout.css`, `tools/strength-e2e.js` (now 27 checks), `docs/architecture/{module-map,test-map,contracts}.md`. Saved data: one additive device setting `settings.sbmPeriod`; missing = monthly; no migration. Screenshots checked at 375 px, dark + light.
**Graph frame follow-up (owner message above):** the row graph and its frame are bigger (112 × 44 px, was 96 × 32; 1.5 px frame) and the line now starts at the frame's left side and ends at its right side, also in the muscle sheet (its % labels moved onto the grid lines so the curve can run edge to edge). Checked in `tools/strength-e2e.js` (line starts at 0 and ends at the full width) and screenshots, dark + light, 375 px.

**Final regression after Patch 10 landed (merged main into this branch, 2026-11-29):** `tools/strength-e2e.js` now edits a past workout through the real Edit Past Workout window (22 → 18 kg on today's curl): the biceps % turns −14.3 % and red at once and stays the same after a reload. 29 checks pass. Patch 10's note "for Patch 11" (a set's `pr` field is both the L/R pair id and the record mark): audited — Strength by Muscle, `exHistory()`, `isMainSet()`, Gym Coach, RECOVERY+ and rank never read `pr`, so strength data is not affected. Fixing it means changing saved L/R records (a saved-data migration), so it is left for the owner to schedule as its own patch, not done here.

## Patch 10 handoff (2026-11-29, branch `claude/wizardly-hawking-z8bkyw`)

**ID 25:** IMPLEMENTED & VERIFIED in headless Chromium (real reloads; no real-phone test). Owner text unchanged in `ORIGINAL_NOTES.md`; binding answers Q6 and Q19 applied.
**Prerequisites:** 06, 07, 08 and 09 are all on main (merge commits up to `a1ced70`) and this branch starts from there; the editor keeps their data as is (per-set memory reads the corrected history, L/R pairs edited and removed as pairs, FD drop flags toggled D ⇄ FD only inside a chain, live workout untouched).
**Where:** Gym › any past workout (Workout Library, Progress, day sheet all open the same Workout Done sheet) → **Edit Workout** → Edit Past Workout window.
**What can be corrected (Q19):** name, minutes, every set's kg / reps / type / RIR / half reps / negatives, add a set, remove a set (an L/R pair or a set with its drop stages goes as one), add a forgotten exercise (the normal exercise picker), remove a wrong one. **Not editable:** the date (shown, with "The date stays as it is."), start time, workout id, set ids. Deleting a whole workout is not offered (not in scope; a workout with no sets left is refused).
**Saving:** the window works on a copy. Cancel / Back / tapping outside changes nothing saved (the app's usual 3-minute "draft memory" brings the unsaved edits back if you reopen within 3 minutes, as every other window does). Save checks every box first (reps > 0, kg 0–1000, minutes 1–600 whole, RIR 0–5 whole, half reps / negatives 0–30 whole); a bad box is outlined red and nothing is saved. A Save with nothing changed writes nothing. Otherwise everything is written in **one** save of past workouts (one change event, so RECOVERY+, Athlete OS `workout.edited`, set memory, stats, Progress refresh once).
**Recalculated (Q6):** volume and kcal (when sets changed), end time (from minutes), RECOVERY+ estimate saved with the workout, records (PRs): worked out again with the same rules as a live tick, only for the exercises whose kg / reps / sets changed, in the corrected workout and in every later workout that has them (e.g. raising an old 60 kg to 150 kg removes a later 62.5 kg "record"). Ranks: the season record is redone from the corrected history and the new ranks are noted as seen quietly (no Rank Up screen for a correction). Streak: dates never change and a workout cannot be emptied, so qualifying days and the streak record stay identical (tested); no freeze can be consumed or minted by a correction.
**Achievements (Q6, live only):** the first correction keeps the workout exactly as it was recorded live in an optional `live` field (kept once, never overwritten); later workouts whose records were redone keep theirs too. `Ach.record()` (js/achievements.js) replays those live copies, so a correction can never unlock, replay, revoke or re-award an achievement — also not at the next live workout (tested: the corrected history would give "Elephant", the ledger does not get it). The ledger itself is never touched.
**Audit:** `edits: [{ at }]` on the corrected workout, `{ at, src: <corrected workout id> }` on later workouts whose records changed (last 20 kept), plus the `live` copy.
**Changed files:** `js/gym.js` (Edit Workout button + no confetti for a corrected workout in `showSummary()`; new `openHistEdit()`, `drawHistEdit()`, `heGroup()`, `heTypeTap()`, `heAddSet()`, `heAddEx()`, `heCheck()`, `heNorm()`, `hePrKey()`, `prReplay()`, `heLive()`, `heSave()`), `js/wire/10-workout.js` (taps), `js/achievements.js` (`record()` / `boardFirst()` read `live`), `js/draft.js` (window draft entry, like the template editor), `js/expick.js` (`pkHave()` knows the editor), `index.html` (`#ovHistEdit`), `css/workout.css` (end block + FD colour var shared), `js/data/strings.js` (`he*` keys, English + Greek), `tools/hist-edit-e2e.js` (new), `tools/check.js` (runs it under `--boot`), `tools/store-test.js` (+2 import cases), `docs/architecture/module-map.md`, `contracts.md`, `test-map.md`.
**Saved data:** past workouts are rewritten in place only by Save; two optional new fields (`live`, `edits`). Missing = never corrected, so all older data and backups work unchanged; no migration. Import keeps both fields (store-test; these two cases also pass on the old code because import copies workouts whole — no failing case was possible). Rollback = revert the commit: older code ignores `live` / `edits` and shows the corrected values (achievements would then read corrected data, but the ledger is never rewritten, so nothing already earned changes).
**Tests:** `node tools/hist-edit-e2e.js` → 51 ok (fails on the pre-patch code at the first editor step); `node tools/store-test.js` → 69 ok; `node tools/check.js --boot --strict` → exit 0, "All checks passed." (43 checks, incl. edit past workout e2e 51, store 69, drop-fd, uni, set memory, live workout reopen). Visual: 390×844 dark, 320×568 light + dark, no sideways scroll; set-type badge colours ≥ 4.5:1 in both themes (light: W 5.01, D 4.80, FD 4.90; dark: W 9.32, D 7.19, FD 5.66).
**Pre-existing issue found (not changed, for Patch 11):** a set's `pr` field is used both as the Left/Right pair id and as the live record mark ('w' / 'v' / 't' / 'd'); a record on an L row overwrites its pair id. The editor never writes a record mark on L/R rows and reads records from `ses.prs` (the authoritative list), so it does not make this worse.
**Limitations / owner checks:** (1) Real phone not tested (keyboard, safe areas, haptics). (2) Records of later workouts are redone with today's body weight for bodyweight-exercise volume (the same rule the live app uses); only exercises you changed are redone. (3) Patch 27's all-rest streak reset is not built yet; the regression list there must re-run "history edit" once it lands (this patch never touches the streak record). (4) Rank Up screens already saved with a workout (`rankUps`) stay as they happened live.
**Next eligible:** 11 (needs 00 + 10), 18 (needs 01, 02, 10), 27 (needs 10), 29 (needs 10 + 11); also 13, 34, 36, 41.

## Patch 12 handoff (2026-11-29, branch `claude/zen-thompson-w23ix7`)

**ID 5:** IMPLEMENTED & VERIFIED in headless Chromium (no real phone). **ID 28:** IMPLEMENTED & VERIFIED in headless Chromium. Owner text unchanged in `ORIGINAL_NOTES.md`. Binding answer Q31 (primary-only tile) applied; Q30 needed nothing new here.
**What changed for the owner (#5):** the Workouts tile on the Gym Buddy home now has a small **Weekly | All Time** pill under its title. It counts only sets you actually finished, one count per set, for the muscle the exercise mainly trains: 4 bench sets = Chest 4, and nothing is added to Triceps or Shoulders. Not counted: sets never ticked, warm-ups, drop stages, the right half of a left/right pair, skipped sides, cardio, and (new) the planned sets inside saved workout plans. Weekly = this Monday to Sunday (same week as the Week Planner); All Time = every saved workout. Tapping the pill stays on the home (it does not open Workouts); tapping the rest of the tile still does. The choice is remembered on the phone (`ui.ghSets`, local UI preference, not part of backups). Empty states: "No sets done this week" / "No sets done yet".
**What changed (#28):** Strength by Muscle rows are 48 px tall instead of 64 (graph 96 × 32 instead of 112 × 44, tighter gaps); still at least 44 px to tap, nothing clipped at 390 and 320 px wide. Patch 11's period chooser, % and graph are unchanged.
**Where / live call path:** `js/gym.js` (`ghSetsRange()`, `ghMuscleSets(range)`, tile in `renderGymHub()`), `js/wire/05-nav-cook-gym.js` (`#gBento` click handler: `[data-ghr]` before `[data-sec]`; keyboard handler ignores the pill), `js/progress.js` (`SBM_SPARK_W/H`), `js/data/strings.js` (`ghRangeT`, `ghRangeW`, `ghRangeA`, `ghNoSetsW`, `ghNoSets` EN + EL), `css/workout.css` (`.ghrange`, `.sbmlist` rows). Tests: new `tools/muscle-sets-e2e.js` (also in `check.js --boot`), `tools/bento-e2e.js` updated (its fixture now has a squat set, and the check sets All Time first because the tile no longer reads planned sets), `docs/architecture/test-map.md`.
**Saved data:** none changed; no migration. Past workouts are only read. A past-workout edit shows on the tile at once (nothing cached).
**Assumptions (flag if wrong):** (1) Sessions do not store which muscle the user picked the exercise for, so "primary muscle" = the exercise's biggest muscle share (`sbmPrimary`, the same rule as Strength by Muscle); on an exact tie the first listed row gets the set. History is not reassigned. (2) Cardio is not counted. (3) A Left/Right pair counts as one set (the L side), same as every other set count. (4) The tile no longer shows the plan-based "most trained" subtitle (`ghMost`, `ghNoTpl` strings are now unused, left in place).
**Tests:** `node tools/muscle-sets-e2e.js` → 19 ok (all new checks); `node tools/check.js` → all checks passed; `node tools/bento-e2e.js` → exit 0; `node tools/check.js --boot --strict` → All checks passed (exit 0, includes muscle-sets, bento, strength, hist-edit, resume e2e). Screenshots checked by eye (home tile and Progress list at 390 × 844).
**Limitations / owner checks:** real phone not tested; the Weekly | All Time pill is small (22 px visible, its tap area is padded) so please try it with a thumb.
**Next eligible:** 13, 18, 27 (needs 10), 29, 34, 36, 41 (all prerequisites on main); 12 done.

## Patch 14 handoff

- Patch / IDs: 14 / #15 — PROTOTYPE READY. Not a production change; #15 is not done until the owner approves a look and Patch 15 ships it.
- Prerequisites: 00 done. **13 is NOT STARTED** (tracker row #16; no sandbox in the repo or on main). Not silently done here; the comparison stands alone.
- Changed files: `docs/design/timer-typography.html` (new, standalone, no network, no saved data) and this tracker. No app, CSS, strings, VERSION or CACHE change; nothing in the live app calls the prototype.
- Simulated: all numbers are fixed samples except the Live row (counts up from 4:55); theme colours are copied by hand from `css/theme.css`. The seven-segment digits are inline SVG shapes (no font). Unlit segments are faded behind every shown digit; unused leading positions (e.g. the tens of minutes on 1:08) are not drawn, so a full 88:88 ghost is not shown. Say if you want it.
- Tests: Playwright (Chromium) opened the file at 1100 px dark, 1100 px light and 390 px phone: no console errors, no sideways scroll, 14 seven-segment displays drawn. Looked at the dark desktop capture only; the light and phone captures were not viewed, and nothing was run on a real phone. `node tools/check.js` was not run (no app code changed).
- Owner reply (2026-11-29, verbatim): `D but bracket should be grey not themed colored` — prototype D updated: surround is neutral grey (dark and light checked in screenshots; digits stay theme-coloured). Applies to clock and rest timer.
- Owner reply (2026-11-29, verbatim): `ok on light mode keep the color of the number black` — prototype updated: in Light mode the lit segments and colon are black; Dark mode keeps the theme colour. Light and Dark screenshots checked.
- Owner reply (2026-11-29, verbatim): `make the fainted number more fainted behind also give me a dark mode mock up and a light mode one` — unlit segments faded further (Dark 16 % → 7 %, Light 14 % → 6 %); a mock-up block (look D on a workout card + rest bar) added to the page, and two images saved: `docs/design/timer-mockup-dark.png`, `docs/design/timer-mockup-light.png`. Both viewed. Simulated layout (not the real card); clock position still needs approval.
- Owner reply (2026-11-29, verbatim): `maybe make themslanted or not ?` — added look E (D with digits leaning 9°) and upright-vs-slanted mock-ups: `docs/design/timer-mockup-slant-dark.png`, `docs/design/timer-mockup-slant-light.png` (both viewed). 
- Owner reply (2026-11-29, verbatim): `ok not slanted then` — DECIDED: upright. Look D (upright seven-segment, grey surround, black digits in Light mode, faint unlit segments) is the look for both the workout clock and the rest timer. Look E left in the prototype for reference only; not for production.
- Owner decisions still open: whether to show the full 88:88 ghost; keep the blinking colon or not.
- Next eligible: 13 (prerequisite 00 only). Patch 15 needs 09 (done), 13 and this approval. Nothing merged.

## Patch 14 — shipped into the app (owner: `add it to the app please`)

- Scope: ONLY the approved look (#15 / Q13 digital timers): look D, upright, grey surround, theme-coloured lit segments (black in Light), faint unlit segments. The rest of Patch 15 is NOT done: glow reduction (#40), the timer-card layout approval, and #44 music controls. Patch 15 still depends on Patch 13 (not started).
- Code: `segSvg()` / `setDigits()` in `js/ui.js` (new; the name `setSeg` was taken by the segmented-button helper and is untouched); workout clock `#sesClock` (index.html, `tickClock()` js/gym.js); rest timer `#restTxt2` (js/gym.js card, frame loop in js/wire/10-workout.js); CSS `.segbox` / `.sgo` / `.sgf` in css/workout.css (old italic text rules for these two removed). Timer logic unchanged (same values, same ticks). Last 10 s: lit segments rest-blue + the old pulse, off with reduced motion. Screen readers get the time as a label.
- Tests: `node tools/timer-seg-e2e.js` (new) 18 ok incl. dark/light, tick, countdown, last seconds, 1:05:09 at 320 px, reduced motion, no page errors (it caught a name clash with `setSeg`, fixed). `workout-card-e2e.js` 47 ok, `resume-e2e.js` 23 ok, `node tools/check.js` pass. Real-app screenshots viewed (dark, light, long): found and fixed the clock box being 16 px too tall.
- Not tested: a real phone, Greek, larger accessibility text. VERSION / CACHE not bumped (rule: last branch of a round). Nothing merged.
## Patch 17 handoff (2026-11-29, branch `claude/brave-hypatia-b08tba`)

**ID 18 and ID 45:** PROTOTYPE READY. Not shipped, not wired into the app. Owner text unchanged in `ORIGINAL_NOTES.md`; Q11 and Q12 ("Agree with recommendation") applied.
**What the owner can open:** `docs/prototypes/17-exercise-card-settings.html` (double-click it in a browser; on a phone, open it from the repo or any local server). It uses only its own storage key `proto17`; it never touches the app's saved data. No file under `js/`, `css/`, `sw.js`, `index.html` was changed.
**What it shows:** (1) *Settings Preview* tab: one empty Bench Press card with all 13 optional controls (Rank Badge, Sore Muscle Warning, L | R, Form, Swap, Leaderboard Attempt, Suggestion Line, Warm-Up / Drop / Failure markers, Half Reps, Negatives, Reps In Reserve). Tap one: it greys out with a small "Off" tag and stays on the card so it can be switched back. Hold it for 450 ms: a small bubble says what it does; the tap does not fire afterwards, and moving the finger cancels. (2) The 7 always-on controls (set number, kg, reps, tick, New Set, End Exercise, gear) have a grey dot; tapping or holding them shakes them and explains they cannot be switched off. (3) *Active Workout Card* tab: the same card as a workout would show it, with off controls gone. (4) *All Exercises / This Exercise* (Bench Press, Back Squat): the second saves an override for that exercise only, everything else follows the global choice, *Reset To Global* removes the override. Controls the app keeps shared (Rank Badge, Leaderboard Attempt, Suggestion Line) are global only, as today. (5) A grey note under the card shows that logged values for hidden controls are kept.
**Simulated:** the exercises, rank / sore / suggestion text, and the haptic (vibrates only where the phone allows). Real behaviour proposed: the tap / long-press / reset / inherit logic.
**Mapping to the real app (for the approved build):** reuse `settings.gx` and `settings.gxEx[exId]` with `gOn()`, `setGx()`, `GX_EACH` in js/gym.js (the same keys: rank, uniPill, formPill, swapPill, lbAtt, warnSore, tips, uniBoth, half, neg, rir; markers via `hideM`). No schema change is needed, so old backups import unchanged. The prototype's "default on" list differs from today's `GX_DEF` (today half, neg, RIR, tips, sore warning, leaderboard are off): production keeps today's defaults.
**Tests:** `node /tmp/claude-0/p17.js` (throwaway Playwright script, not added to the repo) 24 checks at 390 and 320 px wide, exit 0: tap on/off, long press explains without toggling, always-on controls stay, live tab hides off controls and keeps kg / End Exercise, per-exercise override and inheritance, reset, reload persistence, keyboard, no sideways scroll, no console errors. `node tools/check.js` → all checks passed (no app code changed; `--boot --strict` not run for the same reason).
**Prerequisites:** 06, 07, 08 landed on main (set memory, L | R memory, failure / drop state) and the switches they added are the ones above. **Patch 13 (layout sandbox) has no tracker entry and no code in the repo (NOT STARTED).** 17's prototype does not use it, so the work went ahead; flagged because the dispatch lists it as required. Prototype-only, so the gap does not block the approval step.
**Limitations / owner checks:** not tried on a real phone (long-press feel, haptics). The two screenshots were checked in headless Chromium only.
**Owner decisions needed before production:** (1) Is the list of 13 optional and 7 always-on controls right? (2) Reset To Global for all exercises at once too? (3) Should today's section list (Buttons, Sets, Alerts) stay as a second way in or be replaced by this card? Not building anything until you approve.
**Next eligible:** none newly unlocked by 17 (it is a prototype until approved). Still eligible: 13, 18, 27, 29, 34, 36, 41.

### Patch 17 — round 2 (owner feedback, same day)

**Owner message (verbatim):** `Okay, so listen, you give a one-to-one copy of the current exercise cards with all the buttons enabled. So every icon that can be on the app, on the exercise card, will be in the settings. If the user presses it, he disables it and it turns gray with a small line fainted. If he long presses, then it explains what that button is, and a small it's the title and then a small explanation of what it is. And also have like under the exercise card like a small tab about set markers, so warm up, drop set, and failure, and under that anything else that doesn't appear on the card but is relevant.`
**Status:** ID 18 and ID 45 remain PROTOTYPE READY (not shipped, not wired into the app); still waiting for owner approval.
**What changed in `docs/prototypes/17-exercise-card-settings.html`:** the card is now a one-to-one copy of the live card: it loads the app's own stylesheets and real rank plate image and uses the live card's markup (top row with rank badge, sore warning and gear; trophy; exercise name; muscle · equipment; L | R, Form, Swap pills; suggestion line; Set / Kg / Reps header; set rows with minus / plus boxes and tick; Half Reps, Negatives, Reps In Reserve; New Set and End Exercise), everything switched on at the start. Tap = grey with a small faint line through it, still on the card. Long press = a bubble with the title and a short explanation (nothing toggles). Under the card: a **Set Markers** block (Warm-Up, Drop Set, Failure, drawn as the real set badges) and an **Other Options** block (Unilateral Set Finishing, Workout Sounds: they change behaviour but are not drawn on the card). 15 switchable controls in all; set number, kg, reps, tick, exercise name, gear, New Set and End Exercise stay always on (tap shakes, long press explains). The Active Workout Card tab shows the result (off buttons gone) with a line saying which markers / options are off. Global vs This Exercise and Reset To Global kept.
**Tests:** throwaway Playwright script (outside the repo) 28 checks at 390 and 320 px wide, exit 0, no console errors: 15 controls on at start, real css and rank image load, tap greys with a line, long press shows title + explanation without toggling, always-on controls protected, live tab hides off controls, per-exercise override / inherit / reset, reload persistence, keyboard (Enter, I), no sideways scroll. App code untouched, so `node tools/check.js` result from round 1 stands.
**Limits:** not tried on a real phone. Sample values (Gold II, sore chest, suggestion) are simulated. The "Tier needs body weight and sex" line and the per-set Warm-Up / Drop / Failure badges, which only appear in some states of the live card, are not drawn on the card itself (the markers are in the Set Markers block).
**Open questions for the owner:** see the three at the bottom of the prototype page (Reset To Global for all exercises, which controls stay global-only, keep or replace today's section list).

## Patch 18 handoff (2026-11-29, branch `claude/serene-ride-qh6a1j`)

**IDs:** 24, 27 — IMPLEMENTED & VERIFIED in headless Chromium (320×640 dark; no real phone). Owner text unchanged in `ORIGINAL_NOTES.md`; Q16 applied ("Agree with recommendation": swipe in the saved list, hold in the editor, no permanent trash icon).
**Prerequisites:** 01 merged (PR 176); 10 merged (PR 186); 02 implemented (its chrome is present). No blocker.
**#27:** the wide "Scan a Workout" button is gone. A QR icon sits top right of the Workouts header (`#gScanBtn`, shown only inside Workouts), same scanner, same permissions and messages, accessible name "Scan a Workout". The tile QR (export) and this icon are separate: header = scan in, tile = show out.
**#24:** the QR on each saved-workout tile moved to the top right and is bare (no frame, no fill). The memory-card icon is centred on the tile (measured 0 px off). Deleting: swipe a row left in Saved Workouts or in the Start list (the same drag helper and red bin as the food log; a short or slow drag springs back), or hold **Hold to Delete** for about one second inside the template editor (a quick tap does nothing; the button fills while held). Every delete shows a toast with Undo that puts the workout back in its old place. Only the template is deleted: past workouts, their records and a running workout are never touched (tested). No permanent trash icon.
**Changed files:** `index.html` (`#gScanBox` header icon; editor button label key), `js/gym.js` (`renderTpls`, `renderGym`), `js/wire/04-gym.js` (`delTpl`, `fillStartList`, hold handler, header click), `js/ui.js` (page-swipe ignores a saved-workout row so the row swipe wins), `css/workout.css` (end of the QR block), `js/data/strings.js` (`tplHoldDel`, English + Greek), `tools/tpl-del-e2e.js` (new), `tools/check.js`, `docs/architecture/test-map.md`, `module-map.md`.
**Saved data:** none changed (same `tpls` list, same Undo behaviour as before). Rollback = revert the commit.
**Tests:** `node tools/tpl-del-e2e.js` → 18 ok (the swipe case fails without the ui.js line); full `node tools/check.js --boot --strict` → exit 0, "All checks passed." (46 checks, incl. the new workout QR + template delete e2e). `main` had not moved since this branch started (no conflicts).
**Limitations / owner checks:** (1) swipe feel and the hold duration (0.9 s) only tested with a mouse, not a real finger; (2) hold-to-delete also works with the keyboard (hold Enter / Space); (3) #60 (Patch 21) will redo the tile layout — QR position and the delete gestures here are what it should keep.
**Next eligible:** 19 and 20 (need 18), 21 after 19 + 20, 27's engine patch is Patch 27 (not this one); also 11–17 where their own prerequisites are met.

- Owner reply (2026-11-29, verbatim): `no it needs the 0 at the start as well when its single digit , its soppused to be a  lock` (then `clock`) — both timers now draw the first group with two digits like a real clock: 08:15, 00:04, 01:05:09 (`segSvg()` js/ui.js; screen-reader label and the timer values themselves unchanged). `tools/timer-seg-e2e.js` now 23 checks (digit counts for clock, rest timer and hours).

- Owner reply (2026-11-29, verbatim): `the timer looks like its in a pill check it please` — checked in the real app: the small rest-timer frame had a corner radius (10 px) close to half its height, so it read as a pill. Frame is now a rounded rectangle: radius 9 px (workout clock) and 5 px (rest timer), `.segbox` in css/workout.css; prototype page matched. `tools/timer-seg-e2e.js` 23 ok; real-app dark screenshot viewed. Follow-up branch after PR 188 merged.
