# PATCH 01 — Navigation collapse & safe areas

**Category:** Foundation  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 00  
**Original change IDs:** 35, 56, 57

**Scope boundary:** Shared nav geometry and route lifecycle; do not fix coach docking here.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Change 35

**Owner’s original note — verbatim**

```text
35. Pressing to switch another tab when that nav bar is shrinked does put the nav bar and pulls for that window in the correct positions ( also the tiles are not positioned right)
```

**Claude implementation instructions (separate from original note)**

Fix tab switching from collapsed navigation: target screen must have correct nav/pill and tile positions, measured against actual safe area and route-specific layout. Note wording appears to describe a bug despite 'does put'; verify reproduction rather than changing desired positioning arbitrarily. Cancel stale scroll/animation transitions, use shared layout state and ensure each route restores intended state.

**Acceptance criteria / verification**

Scroll to collapse, switch repeatedly among all tabs, back, keyboard/rotation. Nav and action pills never use previous tab offsets; tiles align and are reachable.

## Change 56

**Owner’s original note — verbatim**

```text
56. Food library is scrollable from time to time and my fridge gets hidden behind the nav bar 
```

**Claude implementation instructions (separate from original note)**

Audit Food Library intermittent scrolling and My Fridge action being hidden behind bottom nav. Establish intended scroll container and route action layout; coordinate #35/#26 safe-area and collapse behavior. Reproduce before fixing, ensure all category/content rows reachable without accidental page body scroll.

**Acceptance criteria / verification**

Repeat enter/exit library, expand categories, scroll and switch to fridge on narrow screens; no intermittent stuck scroll or hidden My Fridge action. Document unreproduced states.

## Change 57

**Owner’s original note — verbatim**

```text
57. In create workout the create workout pill plus gym coach should not be bigger than the nav bar maybe make create workout to just + create to save space 
```

**Claude implementation instructions (separate from original note)**

Constrain combined Create Workout action and Gym Coach pill to width no greater than nav bar footprint. Prototype compact '+ Create' text, preserve clear accessible action name, theme and hit targets; adapt responsively rather than scaling text too small.

**Acceptance criteria / verification**

On smallest supported viewport pills fit nav width, neither clips nor overlaps; create and coach remain functional.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
