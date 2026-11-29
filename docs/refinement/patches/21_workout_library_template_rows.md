# PATCH 21 — Workout library & template rows

**Category:** Training  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 01,02,18,19,20  
**Original change IDs:** 60, 61

**Scope boundary:** Use approved icons or keep existing pending review.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q17 — Independent sections

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Saved and past workouts each show three entries at a time in independently vertically scrollable sections. Keep page/header/nav behavior from #61, avoid scroll traps and nested gesture conflicts.

### Q16 — Template deletion

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Swipe-to-delete in saved-workout list, hold-to-delete inside editor. Normal row has no permanent trash icon. Delete template only, never its history; undo/confirmation and safe accidental gesture handling.

## Change 60

**Owner’s original note — verbatim**

```text
60. Saved templates are pill shaped . On the left the icon , next title then edit pill and the qr on the right , under the title with small font color coded muscle groups that are used ( keep it one line that scrolls ) 
```

**Claude implementation instructions (separate from original note)**

Saved templates become pill-shaped rows: left icon, title, Edit pill and QR on right; small color-coded muscle-group names under title, single line slow scroll only if overflow. Coordinate #24 top-right bare QR and optional deletion affordance with available width; present final layout if constraints conflict. Preserve open/start/edit/export actions and stable template ID.

**Acceptance criteria / verification**

Long title and muscle list fit, right actions accessible on narrow screen; edit/start/QR work independently and no accidental swipe delete.

## Change 61

**Owner’s original note — verbatim**

```text
61. When you scroll down shrink the nav bar and pills like my food log cause now we will have permanent saved workouts open to show 3 saved workouts that are scrollable to check more saved ones and under that the past workouts again 3 that are scrollable the same way . 
```

**Claude implementation instructions (separate from original note)**

On Workouts page keep Saved Workouts permanently open, show about three visible saved rows with access to more through scrolling; below show Past Workouts with same three-visible pattern. On scroll collapse nav and action pills like My Food Log, using shared behavior. Choose scroll mechanics that avoid nested-scroll traps, preserve access to all records, and clarify if independent sections need exact three-row viewports.

**Acceptance criteria / verification**

Test 0/1/3/10 entries in each section, long list, touch scroll, tab switching and navigation restoration; both sections remain discoverable and records accessible.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
