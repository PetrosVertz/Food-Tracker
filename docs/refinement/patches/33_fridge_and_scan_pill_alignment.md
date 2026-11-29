# PATCH 33 — Fridge and scan pill alignment

**Category:** Nutrition  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 01,05,32  
**Original change IDs:** 65

**Scope boundary:** Swap existing sides, match dimensions; no scanner rewrite.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Change 65

**Owner’s original note — verbatim**

```text
65. Switch sides to the pills in my fridge and foods windows also make scan food and scan receipt the same size as the food coach pill 
```

**Claude implementation instructions (separate from original note)**

Swap left/right positions of current pills in My Fridge and Foods windows as requested; first capture current order and show resulting reversed order. Make Scan Food and Scan Receipt pills match Food Coach pill dimensions/style while preserving scan actions and accessibility. Do not alter unrelated routes.

**Acceptance criteria / verification**

Compare before/after positions on both screens, both scanner flows work and pills fit across widths.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
