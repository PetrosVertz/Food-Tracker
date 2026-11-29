# PATCH 07 — Unilateral controls & memory

**Category:** Training  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 06  
**Original change IDs:** 11, 12

**Scope boundary:** Inspect existing unilateral contract; escalate schema changes to Opus.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q10 — Unilateral reference

**Owner answer — verbatim**

```text
Not answered yet
```

**Implementation / verification:** Owner subsequently supplied the screenshot for #11; inspect the actual bundled image at `references/unilateral_overlap.png` before implementing. Ask for reattachment only if the file genuinely cannot be opened. Reproduce with existing unilateral UI; no invented pixel measurements. Keep one Finish Set action for both sides and fix overlapping tick without reducing touch targets.

**Visual reference:** Owner subsequently wrote `The digital clock I like and the 11 screenshot`. Use the bundled reference at `references/unilateral_overlap.png` (patch 07) or `references/digital_clock.jpeg` (patches 14–15), relative to package root.

## Change 11

**Owner’s original note — verbatim**

```text
11. Fix unilateral set finish overlap tick ( I have screenshot) 
```

**Claude implementation instructions (separate from original note)**

Reproduce unilateral finish-set tick overlapping the controls. Inspect the bundled owner screenshot at `references/unilateral_overlap.png`; reproduce at narrow widths, long inputs and multiple sets. Report a reference-access blocker only if the bundled image cannot be opened. Fix layout sizing, wrapping/spacing and touch areas, not just absolute positioning. Keep the single finish action semantics for both sides.

**Acceptance criteria / verification**

No collision, clipping or unreachable controls on either side or small screens; finish action fires once and records correct left/right values. If reproduction cannot be confirmed, report the attempted conditions and compare with the bundled screenshot; request additional evidence only if genuinely necessary.

## Change 12

**Owner’s original note — verbatim**

```text
12. Also add unilateral pill memory for each exercise 
```

**Claude implementation instructions (separate from original note)**

Remember unilateral pill selection per stable exercise ID, not as one global mutable preference. Respect global enable/disable and existing left/right vs total-volume policy; do not reinterpret past weights when switching. Use persisted user selection when starting a new exercise instance.

**Acceptance criteria / verification**

Different exercises remember different settings across restart; toggling global visibility does not erase per-exercise preference or alter historical units.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
