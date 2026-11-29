# PATCH 32 — Food Library categories and cards

**Category:** Nutrition  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 01,05,31  
**Original change IDs:** 66, 67

**Scope boundary:** Saved-food counts and shared visual cards.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q27 — Category accordion

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Only one food category expanded at a time; opening another collapses previous. Keep current category count and scroll behavior coherent.

## Change 66

**Owner’s original note — verbatim**

```text
66. Take out the all foods drop down have a Total Saved Foods : X and aunder that the categories pill shaped with the icon on the left the name and on the right the number of foods logged in the theme color slanted also no arrow when you press the pill it opens downwards revealing the foods logged the category 
```

**Claude implementation instructions (separate from original note)**

Remove All Foods dropdown and replace with Total Saved Foods : X showing actual saved count. Below, category pills show left icon, name, right slanted count in theme color; no arrow. Tap toggles downward expansion to reveal actual foods in category. Use stable IDs and counts; handle empty categories, duplicates and uncategorized entries using existing data rules.

**Acceptance criteria / verification**

Counts match saved records after add/remove/recategorize; expansion persists as intended, no dropdown or arrow, all rows reachable.

## Change 67

**Owner’s original note — verbatim**

```text
67. In the food categories use the same food cards from my food log 
```

**Claude implementation instructions (separate from original note)**

Use shared My Food Log food card visual component for expanded category contents, adapted to saved-food context (no misleading logged timestamp or destructive actions copied accidentally). Keep nutrition units and actions appropriate to library.

**Acceptance criteria / verification**

Cards visually consistent, saved food actions work and library browsing does not modify daily log unintentionally.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
