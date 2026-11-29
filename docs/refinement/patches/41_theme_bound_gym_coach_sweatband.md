# PATCH 41 — Theme-bound Gym Coach sweatband

**Category:** Visual polish  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 00  
**Original change IDs:** 42

**Scope boundary:** Use global theme token.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Change 42

**Owner’s original note — verbatim**

```text
42. The gym coaches sweat band should change with the color the user set as his theme 
```

**Claude implementation instructions (separate from original note)**

Bind Gym Coach sweatband color to the active global theme token, including immediate theme changes. Preserve existing sweatband asset shape, visibility rules and contrast; avoid hard-coded secondary color state.

**Acceptance criteria / verification**

Change theme during and outside workout, reload; sweatband follows selected theme and does not appear in unsupported contexts.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
