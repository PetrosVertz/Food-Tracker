# PATCH 05 — Food Coach bubble docking

**Category:** Foundation  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 01,02  
**Original change IDs:** 1, 2, 3

**Scope boundary:** One atomic floating/docked state machine; library route visibility.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Change 1

**Owner’s original note — verbatim**

```text
1. When the food coach is in his bubble and the pills have collapsed behind the nav bar when you try ti place him in his pill form he gets stuck behind the nav bar  
```

**Claude implementation instructions (separate from original note)**

Reproduce undocking and redocking while the bottom navigation and action pills are collapsed. Keep the dragged bubble in a viewport-level overlay above the navigation; compute the docking target from the current layout and safe area, not stale coordinates. On release inside target, atomically switch to docked state and expose the pill in its proper slot. Handle cancelled drags, rotation and route switches.

**Acceptance criteria / verification**

Collapse navigation, drag to dock, release, reopen and undock repeatedly. Bubble is never stranded behind navigation, clipped, duplicated or untappable.

## Change 2

**Owner’s original note — verbatim**

```text
2. When bubble of food coach is open he can appear in food library as well I think it’s too much 
```

**Claude implementation instructions (separate from original note)**

Suppress the floating Food Coach bubble specifically on Food Library routes, including category/detail routes belonging to that library. Preserve its chat and floating/docked state; do not destroy the conversation or disable its ordinary home-screen entry point. Restore appropriate visibility when returning.

**Acceptance criteria / verification**

Enter library with bubble open, navigate categories, return to food log. No coach overlay in library and prior conversation/state survives.

## Change 3

**Owner’s original note — verbatim**

```text
3.  Add the outline of the food coach pill popping up when the nav bar is shrinked to put the coach in his pill area
```

**Claude implementation instructions (separate from original note)**

While dragging an undocked Food Coach with collapsed navigation, temporarily reveal an outline of the actual Food Coach pill at a valid docking location above the navigation. Use theme-consistent thin outline and subtle approach feedback. Keep it noninteractive except as a drop target; hide it on release, cancel or successful dock.

**Acceptance criteria / verification**

Target appears only during relevant drag, tracks safe area and current nav position, and accepts drop without requiring the user to expand navigation manually.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
