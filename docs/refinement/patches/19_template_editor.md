# PATCH 19 — Template editor

**Category:** Training  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 18  
**Original change IDs:** 58

**Scope boundary:** Layout and safe editing/deletion, not historical workout editor.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q16 — Template deletion

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Swipe-to-delete in saved-workout list, hold-to-delete inside editor. Normal row has no permanent trash icon. Delete template only, never its history; undo/confirmation and safe accidental gesture handling.

### Q18 — Template editor wording

**Owner answer — verbatim**

```text
I meant and not gals
```

**Implementation / verification:** The typo “gals” means “and”, not Kg. Do not add a new Kg field based on that typo. Center existing Sets and Rest labels relative to their pill brackets and preserve all other original layout requirements.

## Change 58

**Owner’s original note — verbatim**

```text
58. Edit workout window in workout page is too high gals Sets and Rest are not centered to their brckets which will be changes to pill shaped ones , place the x on the top right , move form pill to the right and mek the whole card symmetric , use color coded filters for muscles / equipment , weights are added when you do this exercise should be moved just under the title of the template not in the cards . Remove cancel you have a back button for that , make delete a hold button like in active workout ( discard ) 
```

**Claude implementation instructions (separate from original note)**

Compact Edit Workout window. Align Sets and Rest to centered pill-shaped brackets (owner clarified “gals” means “and”, not Kg); move X to top right, Form pill to right, use symmetric exercise cards and color-coded muscle/equipment filters. Move 'weights are added when you do this exercise' helper to just under template title once, not repeated on cards. Remove Cancel only if back handles unsaved edits safely; use hold-to-delete like active Discard, matching existing hold duration/feedback. Keep editable template fields and stored data intact.

**Acceptance criteria / verification**

Compare before/after on short and long templates, unit labels, filters, form, back/cancel with unsaved changes, hold/release and confirm. Delete template only; no unintended history mutation.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
