# PATCH 16 — Active workout title & labels

**Category:** Training  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 09,13  
**Original change IDs:** 13, 17

**Scope boundary:** Keep name available for future adaptive media header.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Change 13

**Owner’s original note — verbatim**

```text
13. Add the workout title over the dots indicating the exercise number fainted small 
```

**Claude implementation instructions (separate from original note)**

Add a small, faint workout title directly above the exercise-position dots in active workout. Keep it legible, aligned and fixed with that indicator. Do not use the exercise name as a substitute. Coordinate with #10 so title remains available during active music playback; avoid redundant oversized headers.

**Acceptance criteria / verification**

Test named/long/unnamed workouts, multiple exercise dots and music mock state; no overlap with timer or controls.

## Change 17

**Owner’s original note — verbatim**

```text
17. Kg and Reps need capital first letters
```

**Claude implementation instructions (separate from original note)**

Change display labels to Kg and Reps with uppercase first letters in relevant exercise/workout UI, not internal field names or unit conversions. Audit duplicates, template editor and both unilateral columns.

**Acceptance criteria / verification**

Labels consistently read Kg and Reps where displayed; input values and stored data unchanged.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
