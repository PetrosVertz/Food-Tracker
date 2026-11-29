# PATCH 18 — Workout QR actions & template deletion

**Category:** Training  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 01,02,10  
**Original change IDs:** 24, 27

**Scope boundary:** Coordinate template layout and delete safety with #60.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q16 — Template deletion

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Swipe-to-delete in saved-workout list, hold-to-delete inside editor. Normal row has no permanent trash icon. Delete template only, never its history; undo/confirmation and safe accidental gesture handling.

## Change 24

**Owner’s original note — verbatim**

```text
24. Add delete saved workout by sliding it when you start a workout or a trash bin in the workout tile where the qr is , the qr moves to the top right and is only the qr no bracket around it also center the game carriage icon 
```

**Claude implementation instructions (separate from original note)**

Improve saved workout deletion: prototype swipe-to-delete or trash icon in tile location currently used by QR; owner may choose either (or approve both). Move QR to top right, bare QR icon without surrounding bracket, and center existing game carriage icon (verify actual asset). Require appropriate confirmation/undo for destructive deletion. Delete template only, not past sessions or active workout.

**Acceptance criteria / verification**

Test swipe or icon, cancel/confirm, QR export, centered icon and small widths. Historical workouts remain intact after template deletion; align final tile with #60.

## Change 27

**Owner’s original note — verbatim**

```text
27. Move scan workout as a qr button on the top right next to the workouts title so I frees up space 
```

**Claude implementation instructions (separate from original note)**

Replace large Scan Workout action with compact QR icon button at top right next to Workouts title. Keep scanning flow, permissions, accessibility label and error handling unchanged; distinguish import scan from export QR in template tiles.

**Acceptance criteria / verification**

Scan action accessible from header, old redundant button gone, route works and title does not clip.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
