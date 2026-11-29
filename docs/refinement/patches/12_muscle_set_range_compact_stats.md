# PATCH 12 — Muscle set range & compact stats

**Category:** Training  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 11  
**Original change IDs:** 5, 28

**Scope boundary:** Only actual completed performance; no new estimated muscle kg.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q31 — Primary-only workout tile

**Owner answer — verbatim**

```text
Agree with recommendation , I think these are more useful for recovery plus and progress , the sets shown in the workout tile should focus on the primary muscle only ( the muscle the user picked the exercise for )
```

**Implementation / verification:** Workout home tile counts each completed qualifying set once for the primary muscle the user selected the exercise for (selected category snapshot/stable metadata), not fractional secondary contribution. RECOVERY+ and progress analyses may use primary full and secondary fractional contributions from existing evidence-based exercise profiles; keep metric contracts separately labeled. Do not retroactively reassign history; unknown selected muscle stays unknown or uses documented existing fallback, no guessed data. Test 4 bench sets -> chest 4 in tile, no extra triceps/delt tile sets.

### Q30 — Strength replacement deferred

**Owner answer — verbatim**

```text
Make Claude ask me when the time comes for this cause it needs some thinking
```

**Implementation / verification:** Audit origin and consumers of incorrect strength now; remove/quarantine invalid estimated per-muscle kg and exclude incomplete sets. Do not invent replacement score, graph, rank aggregate or UI metric. Ask owner specifically at Patch 11 before choosing replacement; unblocked data-integrity work proceeds. Patch 12 can compact existing valid cards without selecting replacement.

## Change 5

**Owner’s original note — verbatim**

```text
5. Add a toggle in workouts to show weekly or all time sets perd muscle on the home page tile 
```

**Claude implementation instructions (separate from original note)**

Add a Weekly / All Time control to the sets-per-muscle home-page tile under workouts. Use primary-only attribution as defined in Q31, count only completed qualifying sets, and label the selected range. Weekly uses the app's established calendar-week convention; all time includes available history. Remember the selected range locally.

**Acceptance criteria / verification**

Use fixtures across week boundaries, incomplete sets and history edits. Switching changes the tile without changing source data or duplicating counts.

## Change 28

**Owner’s original note — verbatim**

```text
28. Make the strength by muscle windows smaller they are going way too high 
```

**Claude implementation instructions (separate from original note)**

Reduce height of strength-by-muscle windows/cards without hiding meaningful data or touch targets. Use content-driven compact spacing, safe area and scroll behavior where necessary; align with redesigned completed-performance metrics from #29–30.

**Acceptance criteria / verification**

Cards fit smaller screens, values/labels readable, no excessive blank vertical space or clipping.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
