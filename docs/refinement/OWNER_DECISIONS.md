# Latest engineering interpretation of owner decisions

These requirements supersede conflicting prior implementation instructions and acceptance criteria. Original notes and answers remain immutable. Q4, Q9 reverse toggle, Q25 typo/projection and Q30 replacement are specifically bounded; ask only if the affected decision is needed.

## Q1 — Same-day streak qualification

Only one completed qualifying workout per local calendar day counts for streak increment, weekly target and five-workout freeze threshold. Other workouts remain fully logged for training statistics.

## Q2 — Automatic freeze

Activate automatically at week end if target is unmet, or earlier when the remaining eligible distinct calendar days cannot mathematically satisfy the locked target. An unused current day must be included until it is no longer available. Require at least one completed qualifying workout before consuming. If none yet, defer decision; a later first workout may make early activation possible. Continue incrementing streak for subsequent qualifying workouts in the same protected week; do not deduct another freeze on closure. Persist one protection event per week, idempotent across restart. Shield feedback once.

## Q3 — Zero-workout week

No freeze may rescue a zero-workout week. At closure reset streak if target > 0 and no workouts were completed; preserve unused freeze.

## Q4 — Planned all-rest week

If an all-rest weekly plan is enabled, disable streaks and reset the current streak immediately to zero, regardless of the previous counter or a stored freeze. A user beginning with all-rest plans never accrues streaks until a training plan is enabled. All-rest is an explicit opt-out/reset, not a protected or paused week; no increment, freeze earning or freeze consumption while disabled. Preserve historical personal best and unused freeze (engineering defaults, not new verbatim owner statements); do not restore the old current count on reactivation or historical replay. Store an idempotent effective reset/disable event. This explicit all-rest opt-out is an exception to ordinary locked weekly target handling. Ordinary workout logs, PRs and stats continue. Test initial all-rest plan, active streak with/without freeze switching to all-rest midweek, restart, history edit, reactivation from zero and no retroactive awards. UI and How streaks work must describe reset, not pause.

## Q5 — Freeze cap

Grant one initial freeze once per user; no expiration and no banking. Five qualifying distinct workout days in one Monday–Sunday week grants one only when inventory has room. If already full at threshold, extra award is discarded, not deferred; evaluate threshold once per week, not on every additional workout. Replenish on a later eligible week. Remove previous monthly saver and bonus rules; migrate existing balance to max one without duplicating initial grant.

## Q6 — Historical recalculation

Recompute affected streaks, ranks, PRs, set memory, statistics, RECOVERY+ and Athlete OS derived state after committed historical corrections. Achievements are live-workout-earned only: no retroactive unlock, replay, revoke or re-award due to editing history. Preserve existing achievement ledger. Keep historical correction audit and deterministic freeze reconciliation; if prior consumed freeze inventory conflicts, ask rather than silently minting awards.

## Q7 — Set-specific memory

Remember completed per-set Kg, Reps, RIR, negatives, half reps, failure status, drop-set structure and applicable unilateral values. Draft only until completed; no historical mutation. Preserve zero versus unknown.

## Q8 — Extra set defaults

For newly added fourth (or Nth) set use most recent historical completed corresponding set even if older than last session; if absent, copy preceding current exercise set as editable draft. First set with no history uses existing defaults. Respect current-session failure inheritance and FD rules; preserve stable IDs.

## Q9 — Failure Drop Set (FD)

Do not mark every drop stage as failure by default. Ordinary D marks a regular drop stage; tapping D toggles to FD, and tapping FD toggles back to D. Once inside a drop chain (second and subsequent drop stages), the stage selector offers only D and FD, never ordinary F, warm-up or other types. FD has purple background, red outline and red lettering; D retains existing purple styling. Keep dotted Drop add-stage control visible and distinct from the type toggle. Once FD is introduced, subsequent newly added stages in the same chain default to FD; individual stages may be corrected to D, earlier stages are not retroactively changed. Keep draft vs completed semantics and store actual stage flags. Test D→FD→D, FD inheritance, stage-specific correction, no F/warm-up cycling, new chain isolation, restart, history edit and recovery consumers. Do not change unrelated ordinary set failure inheritance.

## Q10 — Unilateral reference

Owner subsequently supplied the screenshot for #11; inspect the actual bundled image at `references/unilateral_overlap.png` before implementing. Ask for reattachment only if the file genuinely cannot be opened. Reproduce with existing unilateral UI; no invented pixel measurements. Keep one Finish Set action for both sides and fix overlapping tick without reducing touch targets.

## Q11 — Control preferences

Global defaults plus stable per-exercise overrides. Inherit global unless explicit override; show reset-to-global and retain preferences across sessions. Prototype before release.

## Q12 — Hidden controls

Disabled optional controls disappear from active workouts; remain visible greyed out in settings. Preserve historical values. Core controls cannot be disabled; hidden features must not introduce fabricated new data.

## Q13 — Digital timers

Both overall workout and rest timers use seven-segment design, sized appropriately. Owner supplied the preferred digital clock reference afterward; inspect the actual bundled image at `references/digital_clock.jpeg` before final visual matching. The seven-segment style is already confirmed; only the final layout mockup requires approval. Use faded inactive 88:88 segments, theme active segments and faint curved rectangular surround; support long durations without clipping, preserve timer logic.

## Q14 — Paused media

Show media pill when supported external playback actively starts, keep it while paused if session remains available so user can resume; restore workout header when session ends/unavailable. Do not display idle music integration or invent playback state.

## Q15 — Disc

Prototype subtle continuous rotation during playing and manual rotation to seek, only where supported. Pause rotation when paused; honor reduced motion. Fall back to conventional controls if seeking unavailable. No full music service integration.

## Q16 — Template deletion

Swipe-to-delete in saved-workout list, hold-to-delete inside editor. Normal row has no permanent trash icon. Delete template only, never its history; undo/confirmation and safe accidental gesture handling.

## Q17 — Independent sections

Saved and past workouts each show three entries at a time in independently vertically scrollable sections. Keep page/header/nav behavior from #61, avoid scroll traps and nested gesture conflicts.

## Q18 — Template editor wording

The typo “gals” means “and”, not Kg. Do not add a new Kg field based on that typo. Center existing Sets and Rest labels relative to their pill brackets and preserve all other original layout requirements.

## Q19 — History edit limits

Allow correcting logged duration, exercise list, forgotten exercises, sets, weights, repetitions, RIR and other recorded fields. Workout date is immutable; preserve session identity and date. No arbitrary backdating. Historical edits must not award or alter achievements (see Q6).

## Q20 — Quantity control

One amount pill contains minus on left, editable numeric field in middle, plus on right. Compact unit selector separate. Steps: 10 g/ml, 0.01 kg, 1 piece, 0.5 serving or spoon; use equivalent sensible increment for other supported units only after verifying model. Repeat same step every 500 ms while held; stop on release/cancel/unmount. Prevent float artifacts, negative amounts and accidental commits.

## Q21 — Quick-add amount

Prefill last actually logged quantity and unit per food/preparation identity; if none use existing valid default. Quick-add only selects draft; Done commits. Never use unconfirmed suggestions as consumed history.

## Q22 — Commit boundary

All additions/edit/removals in Log Food are drafts until Done. Done atomically commits selected foods once; back/cancel follows existing safe discard behavior; no totals, recovery or history mutation before Done.

## Q23 — Duplicate food

Merge quantities within the same draft session for identical food and preparation type, with compatible unit conversions. Do not merge distinct foods, raw/cooked variants or incompatible units; do not merge past committed entries automatically.

## Q24 — Caret

On initial focus place caret after last character; allow user to reposition manually thereafter. Do not move caret on every keystroke/rerender; respect IME, selection and numeric input platform limitations.

## Q25 — Pending macro previews

Unconfirmed grey Fill My Macros suggestions are pending only and contribute nothing to actual calories, macro totals, consumed nutrition, history, profile, Athlete OS or RECOVERY+. For each macro bar, render a separate grey projected segment extending the confirmed fill to indicate where intake would land if pending foods were eaten; actual numeric totals remain confirmed-only, including when projected intake exceeds the target. On explicit Add/confirmation convert the individual pending entry to actual food exactly once, remove its grey projected contribution and update actual totals atomically. On the first successful confirmed food logging action on a subsequent local calendar day, immediately delete all still-unconfirmed suggestions from earlier days, even after multi-day gaps or restart. Preserve all confirmed entries and current-day pending suggestions. Opening the app, browsing history, staging selections, or cancelling Done is not a confirmed log action. Keep cleanup transactional and idempotent; update views and projection after cleanup. Test partial confirmation, several suggestions, over-target projection, no actual contribution, cancelled log, next-day first successful log, multi-day gap, restart and repeat.

## Q26 — Supplements No pill

Existing supplement tile has Yes pill. Add a matching No pill for quick logging that no supplement was taken. Audit whether already exists; explicit No must be distinguished from unanswered and must not record a consumed dose. Make Yes/No mutually exclusive for the relevant existing day/item scope and avoid duplicates.

## Q27 — Category accordion

Only one food category expanded at a time; opening another collapses previous. Keep current category count and scroll behavior coherent.

## Q28 — Recipe details

Preset and saved AI recipes include ingredients with amounts, calories/macros per serving, adjustable servings, step-by-step instructions, cooking time, one-tap logging via existing confirmation and shopping-list integration. Validate nutrition from known data, label estimates, no fabricated exact macros; preserve owner ability to save/edit.

## Q29 — Marquee behavior

Wait two seconds, scroll slowly to reveal overflow, pause, return to beginning, repeat after delay. Only visible overflowing cards animate; static short titles, reduced-motion fallback and accessible full text.

## Q30 — Strength replacement deferred

Audit origin and consumers of incorrect strength now; remove/quarantine invalid estimated per-muscle kg and exclude incomplete sets. Do not invent replacement score, graph, rank aggregate or UI metric. Ask owner specifically at Patch 11 before choosing replacement; unblocked data-integrity work proceeds. Patch 12 can compact existing valid cards without selecting replacement.

## Q31 — Primary-only workout tile

Workout home tile counts each completed qualifying set once for the primary muscle the user selected the exercise for (selected category snapshot/stable metadata), not fractional secondary contribution. RECOVERY+ and progress analyses may use primary full and secondary fractional contributions from existing evidence-based exercise profiles; keep metric contracts separately labeled. Do not retroactively reassign history; unknown selected muscle stays unknown or uses documented existing fallback, no guessed data. Test 4 bench sets -> chest 4 in tile, no extra triceps/delt tile sets.

## Q32 — Attachment history

Remember selected attachment per exercise and snapshot in each completed workout. Changing future attachment cannot alter historical muscle contribution. Prototype only; conservative evidence-based modifier and no invented activation percentages.

## Q33 — Rank slots

Only same exact tier/subtier replacement in corresponding top-three slot. Higher earned ranks automatically update top-three ordering; preserve valid tie selections where possible. No hiding superior ranks, no fabricated rank values, no duplicate exercise in displayed slots.

## Q34 — Explicit coach edits

Clear user directive executes via validated domain action immediately with Undo; ambiguous target/quantity requires clarification. Keep scope to Food Coach logged foods and Gym Coach active exercise; preserve provider independence and central data invalidation.

## Q35 — Partial exercise swap

If sets already completed, preserve them under original exercise identity; replace only remaining planned sets with new exercise, applying its correct defaults. Never relabel completed history. If no remaining sets, clarify whether to append new exercise. Undo restores remaining draft only.

## Q36 — Coach graphs & radar

Coaches may proactively render useful charts and respond to requested charts; no gratuitous chart. Add interactive prototype of spider/radar diagram for muscle-group training distribution, generated from actual completed data; no model-invented values. Workouts dashboard version is separate future backlog item, not current production scope. Ask owner what axes/metric/range and normalization mean before production (e.g. primary set counts vs weighted workload). Label sample data; do not equate symmetry with ideal training.

## Q37 — Preference changes

Ask before changing persistent intensity/rep-range preferences after meaningful repeated evidence; confirm and remember. Do not update from one outlier; suppress repeated cards otherwise.

## Q38 — Coach appearance deferred

Original change #39 / Patch 42 deferred at owner request. Do not prototype, implement or replace faces/animations in this refinement cycle. Preserve existing coach design; separate #42 sweatband theme change remains in scope. Keep future backlog entry, do not mark complete.
