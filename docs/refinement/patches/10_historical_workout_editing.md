# PATCH 10 — Historical workout editing

**Category:** Training  
**Recommended Claude model:** Opus  
**Mode:** Implementation  
**Dependencies:** 06,07,08,09  
**Original change IDs:** 25

**Scope boundary:** Derived state invalidation across consumers; coordinate with later streak/rank updates.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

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

## Change 25

**Owner’s original note — verbatim**

```text
25. You should be able to edit past workouts 
```

**Claude implementation instructions (separate from original note)**

Allow editing completed past workouts via existing history UI; support safe edits to exercise, sets and logged values within current model. Maintain stable session IDs, timestamps and distinction between drafts and committed history. Save atomically; recompute/invalidate derived stats, rankings, PRs, set memory, streaks and RECOVERY+ as applicable. Achievements remain live-earned and unchanged by historical edits. Provide cancel and validation.

**Acceptance criteria / verification**

Edit older workout and verify all relevant downstream consumers refresh once; cancel makes no changes, invalid edits rejected, deletion behavior not expanded beyond scope, migration/reload safe.

## Revision 3 regression requirements

Historical corrections must not restore a streak across an explicit all-rest opt-out/reset event. If an all-rest weekly plan is enabled, disable streaks and reset the current streak immediately to zero, regardless of the previous counter or a stored freeze. A user beginning with all-rest plans never accrues streaks until a training plan is enabled. All-rest is an explicit opt-out/reset, not a protected or paused week; no increment, freeze earning or freeze consumption while disabled. Preserve historical personal best and unused freeze (engineering defaults, not new verbatim owner statements); do not restore the old current count on reactivation or historical replay. Store an idempotent effective reset/disable event. This explicit all-rest opt-out is an exception to ordinary locked weekly target handling. Ordinary workout logs, PRs and stats continue. Test initial all-rest plan, active streak with/without freeze switching to all-rest midweek, restart, history edit, reactivation from zero and no retroactive awards. UI and How streaks work must describe reset, not pause.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
