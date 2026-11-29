# PATCH 29 — Earned rank display & detail

**Category:** Gamification  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 10,11  
**Original change IDs:** 72, 76

**Scope boundary:** Read existing live rank engine; no recalibration.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q33 — Rank slots

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Only same exact tier/subtier replacement in corresponding top-three slot. Higher earned ranks automatically update top-three ordering; preserve valid tie selections where possible. No hiding superior ranks, no fabricated rank values, no duplicate exercise in displayed slots.

### Q6 — Historical recalculation

**Owner answer — verbatim**

```text
Yes but no to achievemnts they need to be done in live workouts
```

**Implementation / verification:** Recompute affected streaks, ranks, PRs, set memory, statistics, RECOVERY+ and Athlete OS derived state after committed historical corrections. Achievements are live-workout-earned only: no retroactive unlock, replay, revoke or re-award due to editing history. Preserve existing achievement ledger. Keep historical correction audit and deterministic freeze reconciliation; if prior consumed freeze inventory conflicts, ask rather than silently minting awards.

## Change 72

**Owner’s original note — verbatim**

```text
72. Highest ranked exercises show the top 3 highest in order and then in way smaller all the other ranks they have gathered under the top 3 ( the user can only pick exercise to be in the top 3 if they are the same as the top 3 ranks and take the place of the corresponding rank ) 
```

**Claude implementation instructions (separate from original note)**

Highest Ranked Exercises: display top three earned exercise ranks in descending true tier/subtier order. Below, show all other earned rank badges at much smaller size; avoid duplicates and support fewer than three/no ranked exercises. Let user replace a top slot only with another exercise of exactly matching rank for that slot; never inflate or replace with lower rank. Persist preference by stable exercise ID and revalidate when ranks change. Use live approved ranking engine; no machine/cable ranks or fabricated estimates.

**Acceptance criteria / verification**

Fixtures with ties, promotions/demotions, empty, <3 and many ranks. Only equivalent-rank substitution allowed; top order and smaller remainder reflect actual earned ranks.

## Change 76

**Owner’s original note — verbatim**

```text
76. In place of share a workout goes view ranks and it shows a detailed list of the ranked exercises the user has done 
```

**Claude implementation instructions (separate from original note)**

Replace former Share a Workout location with View Ranks; opens detailed list of actually ranked exercises user has done, with current tier/subtier and appropriate exercise labels. Use same authoritative ranking data as #72, preserve rank eligibility rules, handle empty state and do not show estimated ranks as earned.

**Acceptance criteria / verification**

Navigation works, list matches earned ranks after completed workouts/history corrections, no machine/cable fabricated ranking, no duplicate share action.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
