# PATCH 08 — Failure & drop-set state

**Category:** Training  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 06,07  
**Original change IDs:** 21, 34

**Scope boundary:** Unify draft failure prefill and completed stage representation.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q9 — Failure Drop Set (FD)

**Owner answer — verbatim**

```text
No if the user logs a set with D then pressing the second D makes it FD purple with red outline and red lettering indicating a Failure Dropset ( the dotted Drop stays if he wants to drop another set ) after the first FD set the rest are auto set to the same thing
```

**Implementation / verification:** Do not mark every drop stage as failure by default. Ordinary D marks a regular drop stage; tapping D toggles to FD, and tapping FD toggles back to D. Once inside a drop chain (second and subsequent drop stages), the stage selector offers only D and FD, never ordinary F, warm-up or other types. FD has purple background, red outline and red lettering; D retains existing purple styling. Keep dotted Drop add-stage control visible and distinct from the type toggle. Once FD is introduced, subsequent newly added stages in the same chain default to FD; individual stages may be corrected to D, earlier stages are not retroactively changed. Keep draft vs completed semantics and store actual stage flags. Test D→FD→D, FD inheritance, stage-specific correction, no F/warm-up cycling, new chain isolation, restart, history edit and recovery consumers. Do not change unrelated ordinary set failure inheritance.

## Change 21

**Owner’s original note — verbatim**

```text
21. If the previous set is a failure the next set is auto added as a failure set 
```

**Claude implementation instructions (separate from original note)**

When a new set is added after a previous failure-marked set in the same exercise, preselect failure status in the new draft. Do not mark the new set completed or automatically claim failure occurred; user can toggle before finish. Define precedence: current-session previous-set failure prefill takes priority over remembered default status unless owner chooses otherwise.

**Acceptance criteria / verification**

Add after failed and nonfailed set, toggle manually, finish, reload; only explicitly completed set state contributes to stats/recovery.

## Change 34

**Owner’s original note — verbatim**

```text
34. Check drop sets make it add failure set in drop sets 
```

**Claude implementation instructions (separate from original note)**

Inspect existing drop-set flow and add failure-set marking within drop sets, preserving individual stage values and history. Coordinate #21 prefill behavior: failure flag is draft until stage completion; never assume all stages failed simply because a drop set exists. Apply the confirmed D-to-FD state machine in Q9 below/above, not universal default failure.

**Acceptance criteria / verification**

Create multi-stage drop set, mark stage failure, toggle, complete, reload and edit. No duplicate set records or lost flags; RECOVERY+ sees actual completed stage data.

## Revision 3 regression requirements

Do not mark every drop stage as failure by default. Ordinary D marks a regular drop stage; tapping D toggles to FD, and tapping FD toggles back to D. Once inside a drop chain (second and subsequent drop stages), the stage selector offers only D and FD, never ordinary F, warm-up or other types. FD has purple background, red outline and red lettering; D retains existing purple styling. Keep dotted Drop add-stage control visible and distinct from the type toggle. Once FD is introduced, subsequent newly added stages in the same chain default to FD; individual stages may be corrected to D, earlier stages are not retroactively changed. Keep draft vs completed semantics and store actual stage flags. Test D→FD→D, FD inheritance, stage-specific correction, no F/warm-up cycling, new chain isolation, restart, history edit and recovery consumers. Do not change unrelated ordinary set failure inheritance.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
