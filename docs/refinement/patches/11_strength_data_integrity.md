# PATCH 11 — Strength data integrity

**Category:** Training  
**Recommended Claude model:** Opus  
**Mode:** Audit then implementation  
**Dependencies:** 00,10  
**Original change IDs:** 29, 30

**Scope boundary:** High priority: audit immediately at baseline if misleading data feeds live consumers; perform final regression after history changes.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q30 — Strength replacement deferred

**Owner answer — verbatim**

```text
Make Claude ask me when the time comes for this cause it needs some thinking
```

**Implementation / verification:** Audit origin and consumers of incorrect strength now; remove/quarantine invalid estimated per-muscle kg and exclude incomplete sets. Do not invent replacement score, graph, rank aggregate or UI metric. Ask owner specifically at Patch 11 before choosing replacement; unblocked data-integrity work proceeds. Patch 12 can compact existing valid cards without selecting replacement.

## Change 29

**Owner’s original note — verbatim**

```text
29. What is estimated strength ? On the strength by muscle tabs ? Why are my biceps estimated for 109 kg that is wayyy too high let’s remove that but also understand why those numbers pop up in the first place cause they are wrong data for the ai / recovery and user profile 
```

**Claude implementation instructions (separate from original note)**

AUDIT FIRST. Trace the exact source of Estimated Strength, including formula, units, bodyweight/unilateral conversions, aggregation, e1RM/legacy code, planned-vs-completed data, cache and all consumers (UI, rankings, Athlete OS, RECOVERY+, user profile, AI). Reproduce the reported 109 kg biceps example if records are available; do not invent root cause if not reproducible. Remove misleading estimated muscle strength display and prevent invalid derived values from feeding downstream systems. Keep legitimate raw logged weights and ranking/recovery contracts; provide migration/invalidation if needed. Document before/after and root cause evidence with code paths.

**Acceptance criteria / verification**

Test known curl inputs, unilateral, bodyweight, machine, planned/incomplete and historical edits; no fictional per-muscle kg or legacy fallback leak. Verify all actual production entry points and report what could not be reproduced.

## Change 30

**Owner’s original note — verbatim**

```text
30. Strength by muscle can should take into account if the exercises are done 
```

**Claude implementation instructions (separate from original note)**

Strength-by-muscle calculations and progress views must consume only actually completed qualifying exercises/sets, not planned, prefilled, discarded or skipped sets. Reuse central completed-performance predicate; handle partially completed exercise with only its completed sets. Do not invent a new numerical muscle strength score without owner approval.

**Acceptance criteria / verification**

Fixture with planned 80 kg and completed 20 kg produces only completed evidence. History corrections invalidate cached metrics; rankings and recovery stay consistent.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
