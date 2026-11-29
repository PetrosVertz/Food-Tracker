# PATCH 24 — Food selections & floating bubbles

**Category:** Nutrition  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 22,23,04  
**Original change IDs:** 51, 52

**Scope boundary:** Single selection state, edit/remove/commit consistency.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q22 — Commit boundary

**Owner answer — verbatim**

```text
When the user presses done
```

**Implementation / verification:** All additions/edit/removals in Log Food are drafts until Done. Done atomically commits selected foods once; back/cancel follows existing safe discard behavior; no totals, recovery or history mutation before Done.

### Q23 — Duplicate food

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Merge quantities within the same draft session for identical food and preparation type, with compatible unit conversions. Do not merge distinct foods, raw/cooked variants or incompatible units; do not merge past committed entries automatically.

### Q21 — Quick-add amount

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Prefill last actually logged quantity and unit per food/preparation identity; if none use existing valid default. Quick-add only selects draft; Done commits. Never use unconfirmed suggestions as consumed history.

## Change 51

**Owner’s original note — verbatim**

```text
51. Adding the food gives the pill a green outline and a tick where the quick add would be 
```

**Claude implementation instructions (separate from original note)**

Once food is added to current logging selection, show green outline on pill and tick where quick-add was. Reflect actual draft/confirmed selection state, not a cosmetic flag. Define behavior when removed or edited and avoid duplicate add by rapid tap. Coordinate #52 edit/remove bubbles.

**Acceptance criteria / verification**

Add, remove, re-add, edit and search away/back. Tick/outline only when relevant selection exists; quantities and totals match.

## Change 52

**Owner’s original note — verbatim**

```text
52. The added foods in the logging window float as bubble ( like we have now ) over the search bar where the user can press them to edit each one or press the x to remove each one . 
```

**Claude implementation instructions (separate from original note)**

Keep floating added-food bubbles above bottom search bar, with each item individually editable by tap and removable by X. Bind bubbles to stable selection IDs, display name and amount, support multiple items and constrained overflow/keyboard layout. Editing opens existing quantity UI even if item is outside current search results; removal affects only that selected item. Preserve actual save/confirm flow and no unintentional duplicate entries.

**Acceptance criteria / verification**

Add several foods, edit one while search differs, remove another, keyboard and scroll; selection stays consistent with card tick and total, final log commits correct items once.

## Revision 3 regression requirements

Commit only on Done. Coordinate with patch 26 so first successful later-day confirmed log triggers pending cleanup; staged selection/cancel does not trigger it.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
