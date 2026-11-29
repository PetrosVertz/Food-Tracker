# PATCH 28 — Streak screen

**Category:** Gamification  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 02,27  
**Original change IDs:** 33

**Scope boundary:** Three weeks, compact normal view; use authoritative engine.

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

## Change 33

**Owner’s original note — verbatim**

```text
33. In the streak window make it show only 3 last weeks , the streak in the middle with personal best under it in fainted letters . Have workout streak active on the top middle in line with the back arrow and make everything slimmer except what I just talked about to fit in one non scrollable window ( becomes scrollable if the user presses how streaks work ) 
```

**Claude implementation instructions (separate from original note)**

Redesign streak detail screen to show only three most recent weeks, large centered streak count, faint Personal Best below and centered Workout Streak Active title aligned with back arrow. Compress secondary cards/spacing so normal state fits a typical phone viewport without scrolling; How streaks work expands explanatory content and enables scroll. Respect accessibility text sizes rather than clipping.

**Acceptance criteria / verification**

Show 0/active/frozen streak and three weeks, small device and enlarged text. Normal layout has no unnecessary scroll; expanded explanation reachable and collapsible.

## Revision 3 regression requirements

If an all-rest weekly plan is enabled, disable streaks and reset the current streak immediately to zero, regardless of the previous counter or a stored freeze. A user beginning with all-rest plans never accrues streaks until a training plan is enabled. All-rest is an explicit opt-out/reset, not a protected or paused week; no increment, freeze earning or freeze consumption while disabled. Preserve historical personal best and unused freeze (engineering defaults, not new verbatim owner statements); do not restore the old current count on reactivation or historical replay. Store an idempotent effective reset/disable event. This explicit all-rest opt-out is an exception to ordinary locked weekly target handling. Ordinary workout logs, PRs and stats continue. Test initial all-rest plan, active streak with/without freeze switching to all-rest midweek, restart, history edit, reactivation from zero and no retroactive awards. UI and How streaks work must describe reset, not pause.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
