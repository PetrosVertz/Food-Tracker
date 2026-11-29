# FINAL — Cross-patch integration audit
**Recommended model:** Opus. **Mode:** verify, narrowly fix regressions only with approval.

Review all 76 original IDs against tracker and production routes. Check that each completed feature is actually wired in, prototype-only items are not shipped without approval, and old code paths are not still active. Audit historical edits, resumed workouts, per-set and unilateral memory, failure/drop sets, completed-only stats, recovery inputs, rank eligibility, weekly streak/freezes and date rollover, food selection/pending suggestions, coach mutations and undo. Test navigation collapse, sticky headers, keyboard, scroll, theme, small screens, long text, accessibility, offline behavior and relevant device targets. Run repository tests/build/lint and report actual results. Verify saved template deletion doesn't remove history, disabled exercise controls don't erase data, AI cannot fabricate stats or write outside scope, and media fallback remains normal title. Use representative legacy data and migration tests; never reset user data. Return a 76-ID coverage report, unverified/blocked list, remaining risks and launch-readiness evidence. A ready mockup is not equivalent to a shipped feature. Do not declare launch readiness without test evidence.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q6 — Historical recalculation

**Owner answer — verbatim**

```text
Yes but no to achievemnts they need to be done in live workouts
```

**Implementation / verification:** Recompute affected streaks, ranks, PRs, set memory, statistics, RECOVERY+ and Athlete OS derived state after committed historical corrections. Achievements are live-workout-earned only: no retroactive unlock, replay, revoke or re-award due to editing history. Preserve existing achievement ledger. Keep historical correction audit and deterministic freeze reconciliation; if prior consumed freeze inventory conflicts, ask rather than silently minting awards.

### Q19 — History edit limits

**Owner answer — verbatim**

```text
Agree with recommendation but not dates they should be able to edit stuff that they entered wrong or didn’t enter at all
```

**Implementation / verification:** Allow correcting logged duration, exercise list, forgotten exercises, sets, weights, repetitions, RIR and other recorded fields. Workout date is immutable; preserve session identity and date. No arbitrary backdating. Historical edits must not award or alter achievements (see Q6).

### Q25 — Pending macro previews

**Owner answer — verbatim**

```text
If they are not confirmed they should contribute anywhere maybe add a greeted out section on the macro bars as indication if they where eaten where they would land
```

**Implementation / verification:** Unconfirmed grey Fill My Macros suggestions are pending only and contribute nothing to actual calories, macro totals, consumed nutrition, history, profile, Athlete OS or RECOVERY+. For each macro bar, render a separate grey projected segment extending the confirmed fill to indicate where intake would land if pending foods were eaten; actual numeric totals remain confirmed-only, including when projected intake exceeds the target. On explicit Add/confirmation convert the individual pending entry to actual food exactly once, remove its grey projected contribution and update actual totals atomically. On the first successful confirmed food logging action on a subsequent local calendar day, immediately delete all still-unconfirmed suggestions from earlier days, even after multi-day gaps or restart. Preserve all confirmed entries and current-day pending suggestions. Opening the app, browsing history, staging selections, or cancelling Done is not a confirmed log action. Keep cleanup transactional and idempotent; update views and projection after cleanup. Test partial confirmation, several suggestions, over-target projection, no actual contribution, cancelled log, next-day first successful log, multi-day gap, restart and repeat.

### Q30 — Strength replacement deferred

**Owner answer — verbatim**

```text
Make Claude ask me when the time comes for this cause it needs some thinking
```

**Implementation / verification:** Audit origin and consumers of incorrect strength now; remove/quarantine invalid estimated per-muscle kg and exclude incomplete sets. Do not invent replacement score, graph, rank aggregate or UI metric. Ask owner specifically at Patch 11 before choosing replacement; unblocked data-integrity work proceeds. Patch 12 can compact existing valid cards without selecting replacement.

### Q38 — Coach appearance deferred

**Owner answer — verbatim**

```text
Let’s not do anything on this just remer it for later
```

**Implementation / verification:** Original change #39 / Patch 42 deferred at owner request. Do not prototype, implement or replace faces/animations in this refinement cycle. Preserve existing coach design; separate #42 sweatband theme change remains in scope. Keep future backlog entry, do not mark complete.


## Revision 3 regression requirements

If an all-rest weekly plan is enabled, disable streaks and reset the current streak immediately to zero, regardless of the previous counter or a stored freeze. A user beginning with all-rest plans never accrues streaks until a training plan is enabled. All-rest is an explicit opt-out/reset, not a protected or paused week; no increment, freeze earning or freeze consumption while disabled. Preserve historical personal best and unused freeze (engineering defaults, not new verbatim owner statements); do not restore the old current count on reactivation or historical replay. Store an idempotent effective reset/disable event. This explicit all-rest opt-out is an exception to ordinary locked weekly target handling. Ordinary workout logs, PRs and stats continue. Test initial all-rest plan, active streak with/without freeze switching to all-rest midweek, restart, history edit, reactivation from zero and no retroactive awards. UI and How streaks work must describe reset, not pause.

Do not mark every drop stage as failure by default. Ordinary D marks a regular drop stage; tapping D toggles to FD, and tapping FD toggles back to D. Once inside a drop chain (second and subsequent drop stages), the stage selector offers only D and FD, never ordinary F, warm-up or other types. FD has purple background, red outline and red lettering; D retains existing purple styling. Keep dotted Drop add-stage control visible and distinct from the type toggle. Once FD is introduced, subsequent newly added stages in the same chain default to FD; individual stages may be corrected to D, earlier stages are not retroactively changed. Keep draft vs completed semantics and store actual stage flags. Test D→FD→D, FD inheritance, stage-specific correction, no F/warm-up cycling, new chain isolation, restart, history edit and recovery consumers. Do not change unrelated ordinary set failure inheritance.

Unconfirmed grey Fill My Macros suggestions are pending only and contribute nothing to actual calories, macro totals, consumed nutrition, history, profile, Athlete OS or RECOVERY+. For each macro bar, render a separate grey projected segment extending the confirmed fill to indicate where intake would land if pending foods were eaten; actual numeric totals remain confirmed-only, including when projected intake exceeds the target. On explicit Add/confirmation convert the individual pending entry to actual food exactly once, remove its grey projected contribution and update actual totals atomically. On the first successful confirmed food logging action on a subsequent local calendar day, immediately delete all still-unconfirmed suggestions from earlier days, even after multi-day gaps or restart. Preserve all confirmed entries and current-day pending suggestions. Opening the app, browsing history, staging selections, or cancelling Done is not a confirmed log action. Keep cleanup transactional and idempotent; update views and projection after cleanup. Test partial confirmation, several suggestions, over-target projection, no actual contribution, cancelled log, next-day first successful log, multi-day gap, restart and repeat.
