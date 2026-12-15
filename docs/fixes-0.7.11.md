# Fix lists — 0.7.11 (Petros, 15 Dec 2026: 19 notes)

Follow CLAUDE.md. Owner notes are kept as written in the chat (numbers are his). Work in four batches; Batch 1 first.
Status: `[ ]` open · `[x]` done · `[~]` waiting on Petros.

## Batch 1 — fixes and polish
- [x] **1. Camera / scan button (coach chat).** (Petros, later: the quick pills slide right while the circles are out; every move animated.) Pressing it again while the two circles are out folds them back. Solid accent circle like Send (same size, same colours). More premium pop: circles spring out one after the other on a curved path with a small overshoot, the button turns, closing glides them back in.
- [x] **2. Reopen pill.** An ended exercise shows Reopen as a small pill above the exercise title; the bottom line keeps only Done · sets · total volume.
- [x] **5. Long coach message.** When the text box grows, the camera button stays lined up with the bottom row (where Send sits).
- [x] **7. Save Workout window.** Tap a change to remove it from what gets saved (it greys out, Undo by tapping again); only the changes still on are saved.
- [x] **8. Closing animation.** A window that closes plays its opening motion in reverse; a window pulled down keeps going from the finger (no jump back up).
- [x] **9. Scroll wheel too fast** (Negative / Half Reps). iPhone-like: heavier slowing down, one click + haptic per number, curved drum look.
- [x] **14. Drop set ticks.** Ticking the last drop stage ticks every open stage above it in the same chain (and the set it hangs from).
- [x] **15. Drop set memory.** All remembered drop stages show from the start (not one, then the rest after Finish).
- [x] **19. Coach opened from the pill.** Closing the chat leaves the coach as a bubble instead of sending it back into the pill.

## Batch 2 — workout logic (needs screenshots for 6 and 11)
- [x] **6.** Start Workout goes over the Week Planner. Reproduced without the screenshot: when the Gym home drew while the pill was still sliding back in, the tiles reached 44 px under it (the pill was measured mid-slide). Now its resting place is measured (`ghFabClear()`), again on a screen-size change; and on a small phone (iPhone SE) the Week Planner keeps its full height so its title is no longer cut.
- [~] **11.** Finish Set on the bracket in one-arm-at-a-time sets is out of line. Not reproduced: the tick boxes line up in both modes, ticked and unticked, at 375 / 390 / 430 px. Found and fixed on the way: the new chain sat on the green side badges once a pair was ticked. **Screenshot still needed from Petros.**
- [x] **3. Skip Exercise.** With no ticked set and nothing typed, End Exercise reads Skip Exercise; saved as skipped (not done with 0 sets). Athlete Profile can learn "often skips X"; RECOVERY+ counts no load; Coach offers a swap after 3 skips in a row.
- [x] **10. Left / Right link.** A chain icon between each Left and Right box: linked = typing fills both, unlinked = each arm its own kg/reps. Remembered per set, per exercise. Once the set is finished: a linked pair keeps only a plain grey chain, an unlinked pair shows nothing (owner, 15 Dec); every change animates.

## Batch 3 — RECOVERY+ mockup (approval gate)
- [x] **4.** (Mock-up built: `docs/prototypes/recovery-tiles-mockup/index.html`, sample numbers, Light / Dark; **waiting for Petros's approval** before anything goes into the app.) Separate mockup page: a sideways scrolling row of muscle tiles (colour, hours to ready, recovery %); a tap opens a window with that muscle's details, the last workouts that hit it, the exercises that load it most and a coach tip. Petros approves the look before it goes into the app.

## Batch 4 — systems (saved-data safety test first, each on its own)
- [x] **12. Strength by Muscle weighting.** Exercises done often count more; a new exercise starts with a small share that grows over about 4–6 sessions. Done: an exercise's change counts `sbmFam(k)` of the way after k earlier workouts with it (.36 the 2nd time … full from the 6th), js/progress.js.
- [x] **13 + 16. Set memory that knows how fresh you were.** Memory notes where in the workout a set was done; hints come from a similar spot. Tired sets count a bit more generously in progress and strength. Done: the spot = working sets done before the exercise that day, read from the saved order (`exSpot()` / `liveSpot()`, nothing new saved); memory keeps only workouts at a similar spot when there are any (`spotNear()`); Strength by Muscle gives +0.4 % per earlier set, at most +6 % (`spotFactor()`). Ranks are unchanged (they count what was lifted only).
- [x] **17. New stats.** Best single set (strength estimate) and total volume trend, per muscle and per exercise. Done: in the Strength by Muscle window (`sbmExtra()`): Best Set and Total Volume (vs the same days of the period before), and each exercise's own best set and volume.
- [x] **18. Holds and tendon work.** A few tendon exercises (held wrist curls, slow lowering, Spanish squat, calf holds); over months, if a muscle's load outgrows its tendon work, the Gym Coach suggests one hold. Done: 7 new moves (Leg Extension Hold, Calf Raise Hold, Slow Heel Drop, Hamstring Bridge Hold, Wrist Curl Hold, Curl Hold, Band External Rotation Hold) with provisional rank tables; `TENDON` per muscle (data/gym.js), card tag Tendon Work; `GymIntel.tendonNeed()` → one Gym Coach offer (12 weeks vs the 12 before, +25 %, 3+ sets a week, next to no tendon sets, at most once in 14 days). **Hidden for now (owner, 15 Dec 2026): "have it hidden for now … remind me later to make a proper way of showing it, as its own update. But let's have the groundwork laid down."** Switch: `TENDON_ON` in js/data/config.js (off). Off = the 7 new moves are in no list / search / swap, no card tag, no coach offer; saved data and the rank / Left-Right / alias rows stay.

Test for Batches 1, 2 and 4: `node tools/fixes-0711-e2e.js`.
