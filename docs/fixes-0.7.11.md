# Fix lists — 0.7.11 (Petros, 15 Dec 2026: 19 notes)

Follow CLAUDE.md. Owner notes are kept as written in the chat (numbers are his). Work in four batches; Batch 1 first.
Status: `[ ]` open · `[x]` done · `[~]` waiting on Petros.

## Batch 1 — fixes and polish
- [ ] **1. Camera / scan button (coach chat).** Pressing it again while the two circles are out folds them back. Solid accent circle like Send (white icon). More premium pop: circles spring out one after the other on a curved path with a small overshoot, the button turns, closing glides them back in.
- [ ] **2. Reopen pill.** An ended exercise shows Reopen as a small pill above the exercise title; the bottom line keeps only Done · sets · total volume.
- [ ] **5. Long coach message.** When the text box grows, the camera button stays lined up with the bottom row (where Send sits).
- [ ] **7. Save Workout window.** Tap a change to remove it from what gets saved (it greys out, Undo by tapping again); only the changes still on are saved.
- [ ] **8. Closing animation.** A window that closes plays its opening motion in reverse.
- [ ] **9. Scroll wheel too fast** (Negative / Half Reps). iPhone-like: heavier slowing down, one click + haptic per number, curved drum look.
- [ ] **14. Drop set ticks.** Ticking a drop stage ticks only that stage — never every stage above it.
- [ ] **15. Drop set memory.** All remembered drop stages show from the start (not one, then the rest after Finish).
- [ ] **19. Coach opened from the pill.** Closing the chat leaves the coach as a bubble instead of sending it back into the pill.

## Batch 2 — workout logic (needs screenshots for 6 and 11)
- [~] **6.** Start Workout goes over the Week Planner (screenshot needed).
- [~] **11.** Finish Set on the bracket in one-arm-at-a-time sets is out of line (screenshot needed).
- [ ] **3. Skip Exercise.** With no ticked set and nothing typed, End Exercise reads Skip Exercise; saved as skipped (not done with 0 sets). Athlete Profile can learn "often skips X"; RECOVERY+ counts no load; Coach offers a swap after 3 skips in a row.
- [ ] **10. Left / Right link.** A chain icon between each Left and Right box: linked = typing fills both, unlinked = each arm its own kg/reps. Remembered per set, per exercise.

## Batch 3 — RECOVERY+ mockup (approval gate)
- [ ] **4.** Separate mockup page: a sideways scrolling row of muscle tiles (colour, hours to ready, recovery %); a tap opens a window with that muscle's details, the last workouts that hit it, the exercises that load it most and a coach tip. Petros approves the look before it goes into the app.

## Batch 4 — systems (saved-data safety test first, each on its own)
- [ ] **12. Strength by Muscle weighting.** Exercises done often count more; a new exercise starts with a small share that grows over about 4–6 sessions.
- [ ] **13 + 16. Set memory that knows how fresh you were.** Memory notes where in the workout a set was done; hints come from a similar spot. Tired sets count a bit more generously in progress and strength.
- [ ] **17. New stats.** Best single set (strength estimate) and total volume trend, per muscle and per exercise.
- [ ] **18. Holds and tendon work.** A few tendon exercises (held wrist curls, slow lowering, Spanish squat, calf holds); over months, if a muscle's load outgrows its tendon work, the Gym Coach suggests one hold.
