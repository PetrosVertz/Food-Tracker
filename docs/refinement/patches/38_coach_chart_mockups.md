# PATCH 38 — Coach chart mockups

**Category:** Intelligence  
**Recommended Claude model:** Sonnet  
**Mode:** Prototype only  
**Dependencies:** 11,37  
**Original change IDs:** 38

**Scope boundary:** Local data contracts; no production charts until approved.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q36 — Coach graphs & radar

**Owner answer — verbatim**

```text
Agree with recommendation , also add a spider diagram with muscle group training you know like the one a they use ( actually let’s add that to workouts at some point for the user to see)
```

**Implementation / verification:** Coaches may proactively render useful charts and respond to requested charts; no gratuitous chart. Add interactive prototype of spider/radar diagram for muscle-group training distribution, generated from actual completed data; no model-invented values. Workouts dashboard version is separate future backlog item, not current production scope. Ask owner what axes/metric/range and normalization mean before production (e.g. primary set counts vs weighted workload). Label sample data; do not equate symmetry with ideal training.

## Change 38

**Owner’s original note — verbatim**

```text
38. Mock up new graphs to give to the coaches to use ( for example strength on a specific exercise through the past workouts etc ) 
```

**Claude implementation instructions (separate from original note)**

PROTOTYPE ONLY. Design chart contracts for coaches: exercise strength progression from comparable completed sets, workout volume or rep trend, nutrition/macros versus targets, and recovery trend if data supports it. Use locally generated chart data from validated Athlete OS queries; model requests chart type and filters, not invented data arrays. Include clear units, dates, empty/sparse state and compact mobile chat cards. Preserve conversation performance.

**Acceptance criteria / verification**

Provide runnable mockups with explicitly synthetic data, exercise comparison constraints, theme/dark mode and accessibility; request approval before production chart rendering.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
