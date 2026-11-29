# PATCH 17 — Exercise card settings experiment

**Category:** Training  
**Recommended Claude model:** Sonnet  
**Mode:** Prototype then approval-gated implementation  
**Dependencies:** 06,07,08,13  
**Original change IDs:** 18, 45

**Scope boundary:** First deliver interactive mockup; implement only after owner approval.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q11 — Control preferences

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Global defaults plus stable per-exercise overrides. Inherit global unless explicit override; show reset-to-global and retain preferences across sessions. Prototype before release.

### Q12 — Hidden controls

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Disabled optional controls disappear from active workouts; remain visible greyed out in settings. Preserve historical values. Core controls cannot be disabled; hidden features must not introduce fabricated new data.

## Change 18

**Owner’s original note — verbatim**

```text
18. Experiment with an interacting setting screen where the user gets an empty exercise card with all the available buttons and he can switch off whatever he presses ( experiment ) 
```

**Claude implementation instructions (separate from original note)**

PROTOTYPE ONLY. Build an interactive settings preview using a realistic empty exercise card with available optional controls. Tapping toggles the selected control grey/active without removing it from the settings preview. Reuse #45 long-press behavior and keep mandatory controls protected from disabling. Respect existing feature flags and settings dependencies.

**Acceptance criteria / verification**

Show enabled/disabled states, long-press explanation and preview of resulting active card. Do not deploy until owner approves layout and which controls are optional.

## Change 45

**Owner’s original note — verbatim**

```text
45. As I said the new settings for exercise cards will be exercise card with all the button where pressing one disables said button ( greys out ) or long pressing explains what the button does 
```

**Claude implementation instructions (separate from original note)**

Together with #18, make settings use an actual exercise-card preview. Tap optional button toggles enabled/disabled and greys it out; long press reveals concise purpose without toggling. Keep mandatory controls protected; preserve historical values when hidden. Persist settings and map to real live card only after #18 prototype approval. Provide reset and prevent accidental long-press activation.

**Acceptance criteria / verification**

Tap and long press each optional control; settings survive reload, preview/live UI agree, hidden history retained and mandatory finish/Kg/Reps controls remain accessible.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
