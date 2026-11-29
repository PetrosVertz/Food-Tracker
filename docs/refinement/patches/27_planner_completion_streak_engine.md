# PATCH 27 — Planner completion & streak engine

**Category:** Gamification  
**Recommended Claude model:** Opus  
**Mode:** Implementation — confirmed rules  
**Dependencies:** 10  
**Original change IDs:** 4, 31, 32

**Scope boundary:** One freeze max; apply latest owner rules and audit legacy migration.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q1 — Same-day streak qualification

**Owner answer — verbatim**

```text
One workout counts per day
```

**Implementation / verification:** Only one completed qualifying workout per local calendar day counts for streak increment, weekly target and five-workout freeze threshold. Other workouts remain fully logged for training statistics.

### Q2 — Automatic freeze

**Owner answer — verbatim**

```text
Auto when the week ends or there are not enough days to complete the total sessions ( if a freeze is used any workouts done in the next days do count normally )
```

**Implementation / verification:** Activate automatically at week end if target is unmet, or earlier when the remaining eligible distinct calendar days cannot mathematically satisfy the locked target. An unused current day must be included until it is no longer available. Require at least one completed qualifying workout before consuming. If none yet, defer decision; a later first workout may make early activation possible. Continue incrementing streak for subsequent qualifying workouts in the same protected week; do not deduct another freeze on closure. Persist one protection event per week, idempotent across restart. Shield feedback once.

### Q3 — Zero-workout week

**Owner answer — verbatim**

```text
No one workout needs to be added minimum
```

**Implementation / verification:** No freeze may rescue a zero-workout week. At closure reset streak if target > 0 and no workouts were completed; preserve unused freeze.

### Q4 — Planned all-rest week

**Owner answer — verbatim**

```text
An all rest week disabled the streaks
```

**Implementation / verification:** If an all-rest weekly plan is enabled, disable streaks and reset the current streak immediately to zero, regardless of the previous counter or a stored freeze. A user beginning with all-rest plans never accrues streaks until a training plan is enabled. All-rest is an explicit opt-out/reset, not a protected or paused week; no increment, freeze earning or freeze consumption while disabled. Preserve historical personal best and unused freeze (engineering defaults, not new verbatim owner statements); do not restore the old current count on reactivation or historical replay. Store an idempotent effective reset/disable event. This explicit all-rest opt-out is an exception to ordinary locked weekly target handling. Ordinary workout logs, PRs and stats continue. Test initial all-rest plan, active streak with/without freeze switching to all-rest midweek, restart, history edit, reactivation from zero and no retroactive awards. UI and How streaks work must describe reset, not pause.

### Q5 — Freeze cap

**Owner answer — verbatim**

```text
They do not expire , good for him that he did 5 workouts but 1 is the max at one time
```

**Implementation / verification:** Grant one initial freeze once per user; no expiration and no banking. Five qualifying distinct workout days in one Monday–Sunday week grants one only when inventory has room. If already full at threshold, extra award is discarded, not deferred; evaluate threshold once per week, not on every additional workout. Replenish on a later eligible week. Remove previous monthly saver and bonus rules; migrate existing balance to max one without duplicating initial grant.

### Q6 — Historical recalculation

**Owner answer — verbatim**

```text
Yes but no to achievemnts they need to be done in live workouts
```

**Implementation / verification:** Recompute affected streaks, ranks, PRs, set memory, statistics, RECOVERY+ and Athlete OS derived state after committed historical corrections. Achievements are live-workout-earned only: no retroactive unlock, replay, revoke or re-award due to editing history. Preserve existing achievement ledger. Keep historical correction audit and deterministic freeze reconciliation; if prior consumed freeze inventory conflicts, ask rather than silently minting awards.

## Change 4

**Owner’s original note — verbatim**

```text
4.  When you skip a planned workout it gets an red with x icon similar to the tick one if you don’t skip , also rest days that a workout is logged get the tick as well 
```

**Claude implementation instructions (separate from original note)**

Use existing tick icon family for completed days and an equivalent red X for skipped planned sessions. A completed workout on a planned rest day also displays a tick. Distinguish future planned days, ordinary rest, skipped and completed; do not count a planned or unfinished workout as complete. If a missed day is later corrected, recompute status from actual history.

**Acceptance criteria / verification**

Test planned completed, planned skipped, rest with workout, rest without workout, future date, and edited/deleted completion. Icons and streak data agree.

## Change 31

**Owner’s original note — verbatim**

```text
31. Streaks should bump up with each workout , we just use weekly total to keep streaks going or zero the counter show is fair for all users 
```

**Claude implementation instructions (separate from original note)**

Streak is a count of qualifying completed workouts, increasing when each qualifying workout finishes; weekly target is a retention/reset condition, not the displayed streak count. Close weeks once, preserve count when target met, otherwise apply #32 or reset. Owner confirmed at most one qualifying workout per day; do not award duplicates. Preserve legitimate history and personal best.

**Acceptance criteria / verification**

Test 3-day and 5-day targets, extra workouts, incomplete/discarded workouts, week boundaries, repeat reload and multiple same-day sessions under approved policy.

## Change 32

**Owner’s original note — verbatim**

```text
32. Give the user one freeze to start and then to get another freeze he has to do 5 workouts in a week and gets one one time use freeze to use when he doesn’t get his total sessions in one week then if he does 5 workouts again then he gets another ( a user can have a maximum of one at a time ) 
```

**Claude implementation instructions (separate from original note)**

Replace old monthly/bonus saver mechanism with latest rule: one initial freeze, maximum one stored, consumed once to protect missed weekly target; earn another after five qualifying workouts in a calendar week when eligible. Do not bank extras, grant repeated freezes from one week, or retain old expiration logic. Apply confirmed Q1–5 rules, including early auto-use and one-per-day qualification. No same-week threshold replay or duplicate awards; migrate legacy state safely.

**Acceptance criteria / verification**

Test initial grant once, 5 qualifying workouts, cap=1, missed week consumes once, next eligible 5-workout week earns again, no monthly expiry, migration and idempotency. Block only unresolved behavior, not unrelated UI.

## Revision 3 regression requirements

If an all-rest weekly plan is enabled, disable streaks and reset the current streak immediately to zero, regardless of the previous counter or a stored freeze. A user beginning with all-rest plans never accrues streaks until a training plan is enabled. All-rest is an explicit opt-out/reset, not a protected or paused week; no increment, freeze earning or freeze consumption while disabled. Preserve historical personal best and unused freeze (engineering defaults, not new verbatim owner statements); do not restore the old current count on reactivation or historical replay. Store an idempotent effective reset/disable event. This explicit all-rest opt-out is an exception to ordinary locked weekly target handling. Ordinary workout logs, PRs and stats continue. Test initial all-rest plan, active streak with/without freeze switching to all-rest midweek, restart, history edit, reactivation from zero and no retroactive awards. UI and How streaks work must describe reset, not pause.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
