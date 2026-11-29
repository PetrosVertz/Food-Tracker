# PATCH 04 — Exercise picker gestures & selection search

**Category:** Foundation  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 03  
**Original change IDs:** 14, 20, 54

**Scope boundary:** For #54 cover both food and exercise; food logging later consumes shared behavior.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Change 14

**Owner’s original note — verbatim**

```text
14. Add back button when type searching exercises 
```

**Claude implementation instructions (separate from original note)**

Expose a clear back action when typing in exercise search. Back first exits search mode and restores prior filter/navigation state without unexpectedly exiting the whole picker; keyboard dismissal follows existing navigation conventions. Search clearing follows #54/#55.

**Acceptance criteria / verification**

Type in search, press back, verify prior filter context returns and no accidental exercise addition or lost workout draft.

## Change 20

**Owner’s original note — verbatim**

```text
20. When swiping in the exercise picker don’t do the press animation on the tiles 
```

**Claude implementation instructions (separate from original note)**

Distinguish horizontal swipes/scroll gestures from taps using existing pointer/gesture system; cancel pressed animation once gesture becomes a swipe and never commit selection from a cancelled pointer. Preserve genuine tap feedback and long-press multi-select.

**Acceptance criteria / verification**

Rapid swipes in picker produce no tile press flash/add; taps and long-press still work and vertical scroll remains responsive.

## Change 54

**Owner’s original note — verbatim**

```text
54. After selecting a food or and exercise using the search bar it should clear the search bar 
```

**Claude implementation instructions (separate from original note)**

After successful selection/add of food or exercise via search, clear query and reset results to default/filter context. Do not clear just for typing or merely opening a food quantity editor; clear at selection commit. Preserve selected entries, filters and focus behavior where appropriate. Cover both picker and logging search, using shared utility.

**Acceptance criteria / verification**

Search, select, verify cleared input and selected item retained; cancel/failure doesn't clear, multi-add remains efficient.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
