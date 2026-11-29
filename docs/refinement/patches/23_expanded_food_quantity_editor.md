# PATCH 23 — Expanded food quantity editor

**Category:** Nutrition  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 22  
**Original change IDs:** 49, 50

**Scope boundary:** Hold-repeat input, macros and compact expanded row.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q20 — Quantity control

**Owner answer — verbatim**

```text
Agree with recommendation and make the + and - be inside the pill with the amount
```

**Implementation / verification:** One amount pill contains minus on left, editable numeric field in middle, plus on right. Compact unit selector separate. Steps: 10 g/ml, 0.01 kg, 1 piece, 0.5 serving or spoon; use equivalent sensible increment for other supported units only after verifying model. Repeat same step every 500 ms while held; stop on release/cancel/unmount. Prevent float artifacts, negative amounts and accidental commits.

### Q22 — Commit boundary

**Owner answer — verbatim**

```text
When the user presses done
```

**Implementation / verification:** All additions/edit/removals in Log Food are drafts until Done. Done atomically commits selected foods once; back/cancel follows existing safe discard behavior; no totals, recovery or history mutation before Done.

## Change 49

**Owner’s original note — verbatim**

```text
49. Tapping the food expands it make the unit selector smaller and add -/+ buttons left and right of the box you type the amount ( it goes up by 10 and if you long press is goes up by 10 every half a sec ) 
```

**Claude implementation instructions (separate from original note)**

Tapping a food expands quantity editing in place. Make unit selector compact and add minus/plus flanking editable quantity box; use confirmed unit-specific steps in Q20, repeat every 500 ms on hold, stop on release/cancel/route change; clamp valid values. Put both +/- inside the amount pill. Use actual unit conversion and no unintended log commit.

**Acceptance criteria / verification**

Tap/hold both controls, release outside, keyboard edit, change units and test zero/limits; no runaway interval, accidental add or invalid nutrition totals.

## Change 50

**Owner’s original note — verbatim**

```text
50. When the drop down menu for the logging drops the quick add button disappears in its place go the calories and where the fainted amount and cals where under the title go the macros this helps shrink the menu 
```

**Claude implementation instructions (separate from original note)**

Expanded food row hides quick-add circle; place calories at that same right-side slot. Replace faint amount/calories subtitle below name with macros in compact color-coded form; quantity remains in expanded control. Maintain explicit Add/confirm action (reuse existing one), and collapse layout without losing draft edits.

**Acceptance criteria / verification**

Compare collapsed and expanded states, verify actual amounts update calories/macros consistently, no overlapping controls or missing add path.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
