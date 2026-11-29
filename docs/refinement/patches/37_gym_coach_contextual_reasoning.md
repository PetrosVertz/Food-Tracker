# PATCH 37 — Gym Coach contextual reasoning

**Category:** Intelligence  
**Recommended Claude model:** Opus  
**Mode:** Implementation  
**Dependencies:** 09,10,11,26,36  
**Original change IDs:** 23

**Scope boundary:** Fresh selective context; no fabricated measurements.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Change 23

**Owner’s original note — verbatim**

```text
23. Make the gym coach analyse a bit more for example I asked him mid session why my back shoulders are cooked he should answer based on recovery and current workout plus food . He can ask follow up questions if necessary to give a full answer 
```

**Claude implementation instructions (separate from original note)**

Make Gym Coach obtain relevant, fresh context via Athlete OS: completed current-session sets, muscle overlap, recent workouts, authoritative RECOVERY+ status/confidence, available food/energy/protein and optionally sleep. Distinguish observed facts from inference and planned from completed. Example rear-shoulder fatigue mid-session: consider pulling/pressing overlap, recent recovery and overall energy, ask focused follow-up if ambiguity/pain. No invented values, medical diagnosis, or automatic changes; retain friendly coach tone. Use selective context, bounded token cost and provider-independent contracts.

**Acceptance criteria / verification**

Use fixtures with fatigued rear delts, incomplete food logging, stale/missing recovery, and different sessions. Answers cite the actual context in plain language, acknowledge unknowns, ask useful follow-up when necessary and do not modify data.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
