# PATCH 22 — Food logging layout & quick add

**Category:** Nutrition  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 01,02,03,04  
**Original change IDs:** 6, 46, 47, 48

**Scope boundary:** Deliver new layout and menu flow; #6 closure depends on next two patches.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q21 — Quick-add amount

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Prefill last actually logged quantity and unit per food/preparation identity; if none use existing valid default. Quick-add only selects draft; Done commits. Never use unconfirmed suggestions as consumed history.

### Q22 — Commit boundary

**Owner answer — verbatim**

```text
When the user presses done
```

**Implementation / verification:** All additions/edit/removals in Log Food are drafts until Done. Done atomically commits selected foods once; back/cancel follows existing safe discard behavior; no totals, recovery or history mutation before Done.

## Change 6

**Owner’s original note — verbatim**

```text
6. Remind to redo the logging food menus
```

**Claude implementation instructions (separate from original note)**

Treat this as a reminder to redo the logging menus, fulfilled by the dedicated food logging patches for #46–52 and related search changes. Audit current logging entry points and document a before/after flow; do not add an in-app reminder notification or another menu unless requested.

**Acceptance criteria / verification**

Trace the redesigned logging path and ensure quick add, manual quantity, scan and multi-food selection remain accessible. Mark #6 complete only after the dependent logging patches pass.

## Change 46

**Owner’s original note — verbatim**

```text
46. Log food window search goes to the bottom with the scanner on the right side they are pilled shaped 
```

**Claude implementation instructions (separate from original note)**

Place Log Food search at bottom above nav/safe area and scanner immediately on its right; both pill-shaped, matching height/spacing. Keyboard must not hide input or selection bubbles; preserve scanner flow and scroll list beneath fixed controls.

**Acceptance criteria / verification**

Search/scan with keyboard open/closed, narrow screens, results scroll; scanner still works and bottom controls never overlap nav.

## Change 47

**Owner’s original note — verbatim**

```text
47. Remove the food library button from logging window 
```

**Claude implementation instructions (separate from original note)**

Remove Food Library button from logging window only; do not remove Food Library from main navigation or delete library features. Ensure alternate access remains existing intended route.

**Acceptance criteria / verification**

No library button in Log Food, library still reachable elsewhere; no dead gap.

## Change 48

**Owner’s original note — verbatim**

```text
48. The quick add food button should be a circle and the foods should have a pill shape card each 
```

**Claude implementation instructions (separate from original note)**

Convert food result cards into pill-shaped compact rows and quick-add into circular action. Keep name/amount/calories hierarchy, touch target and status affordances; ensure expanded state can grow without distortion.

**Acceptance criteria / verification**

Quick-add still works once; cards remain compact, readable and accessible with long names and varying widths.

## Revision 3 regression requirements

Pending Fill My Macros suggestions remain separate from confirmed food. Coordinate with patch 26; first successful later-day confirmed log triggers pending cleanup.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
