# PATCH 39 — Coach action tools & undo

**Category:** Intelligence  
**Recommended Claude model:** Opus  
**Mode:** Implementation  
**Dependencies:** 10,11,24,26,37  
**Original change IDs:** 43

**Scope boundary:** Validated domain commands, mutation isolation, rollback.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q34 — Explicit coach edits

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Clear user directive executes via validated domain action immediately with Undo; ambiguous target/quantity requires clarification. Keep scope to Food Coach logged foods and Gym Coach active exercise; preserve provider independence and central data invalidation.

### Q35 — Partial exercise swap

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** If sets already completed, preserve them under original exercise identity; replace only remaining planned sets with new exercise, applying its correct defaults. Never relabel completed history. If no remaining sets, clarify whether to append new exercise. Undo restores remaining draft only.

## Change 43

**Owner’s original note — verbatim**

```text
43. The food coach and gym coach can change the logged foods and active exercises respectively when asked by the user for example if I tell the food coach I had half the X food then he can change the amount I logged or delete foods . Same applies to gym coach for exercises with rep ranges or swapping an exercises via the chat box 
```

**Claude implementation instructions (separate from original note)**

Implement validated, provider-independent coach action tools, scoped to Food Coach's logged foods and Gym Coach's active exercises. Explicit user instruction authorizes the specific change (e.g. halve identifiable logged quantity, delete identified food, change reps, swap named exercise); ambiguity requires targeted clarification. Resolve stable IDs, units and date/session; reject stale, invalid or unauthorized commands. For compound/destructive changes present preview/confirmation when intent/scope unclear or existing app policy requires; provide Undo and concise result. Do not modify completed sets or past workouts through Gym Coach unless separately authorized; no raw model storage writes. Use central mutations so Athlete OS, totals, RECOVERY+, history and UI update correctly; idempotency, audit metadata and error handling. Conversation itself is not authorization unless directive is explicit.

**Acceptance criteria / verification**

Test half amount, multiple identical foods, delete/cancel, swap after completed sets, invalid unit/rep values, repeated tool request, stale active session, undo and offline/provider failure. Never claim success before mutation commits.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
