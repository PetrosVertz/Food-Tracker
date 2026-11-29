# PATCH 25 — Food log top inset

**Category:** Nutrition  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 01,02,22  
**Original change IDs:** 37

**Scope boundary:** Fix suggestion and confirmed card spacing.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Change 37

**Owner’s original note — verbatim**

```text
37. Foods added through feel my macros the top card goes into the blur have them a tiny bit lower ( actually same goes with logged food cards the top one is a tiny bit too high ) 
```

**Claude implementation instructions (separate from original note)**

Move first Fill My Macros suggestion card and first logged food card slightly below top blur/header boundary, using shared spacing/inset not arbitrary per-device offsets. Preserve full content and bottom safe area.

**Acceptance criteria / verification**

Test both suggestion and confirmed log lists, empty state and scrolled state; top card fully readable/tappable without excessive blank space.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
