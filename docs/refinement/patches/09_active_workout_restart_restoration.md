# PATCH 09 — Active workout restart & restoration

**Category:** Training  
**Recommended Claude model:** Opus  
**Mode:** Implementation  
**Dependencies:** 06,07,08  
**Original change IDs:** 8

**Scope boundary:** Lifecycle and timer correctness, crash recovery and idempotency.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Change 8

**Owner’s original note — verbatim**

```text
8. When the app reopens it should always open in active workout if one is live 
```

**Claude implementation instructions (separate from original note)**

Persist active workout identity, exercise position, sets, statuses, draft inputs and timer timestamps after meaningful mutations. On cold launch/reload/OS termination resume the active workout route if a valid in-progress session exists. Use timestamps rather than depending on an interval surviving; avoid duplicate sessions and clear resume flag only when finished/discarded.

**Acceptance criteria / verification**

Kill/reopen at multiple points including during rest, before finishing a set and after completing workout. Restore correct elapsed/rest state and never duplicate history or automatically finish the workout.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
