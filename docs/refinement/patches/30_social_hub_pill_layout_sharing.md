# PATCH 30 — Social Hub pill layout & sharing

**Category:** Gamification  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 02,29  
**Original change IDs:** 73, 74, 75

**Scope boundary:** Avoid duplicate Share and View Ranks actions.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Change 73

**Owner’s original note — verbatim**

```text
73. Make the leaderboard carousel pill way slimmer and imbedded onto the top of the leaderboard 
```

**Claude implementation instructions (separate from original note)**

Slim leaderboard carousel pill and embed it at top of leaderboard card/container; preserve categories and sticky/scroll behavior as appropriate. Match theme and accessible touch targets; do not modify ranking or networking logic.

**Acceptance criteria / verification**

Switch all carousel categories; layout compact, no clipping or nested scrolling problems, leaderboard data unchanged.

## Change 74

**Owner’s original note — verbatim**

```text
74. Make all the tabs in the social hub pill shaped as well ( like achievements, add 1RM , view all stats ) 
```

**Claude implementation instructions (separate from original note)**

Make Social Hub action tabs such as Achievements, Add 1RM and View All Stats pill-shaped using shared style. Preserve existing labels, actions, enabled/disabled state and navigation; avoid duplicate actions after #75–76.

**Acceptance criteria / verification**

Every action remains discoverable and accessible, consistent pill dimensions and no overlap on small screens.

## Change 75

**Owner’s original note — verbatim**

```text
75. Move the share a workout to the top left as a qr pill with a circle on the bottom right with the share icon 
```

**Claude implementation instructions (separate from original note)**

Move Share a Workout to top-left as a QR-shaped pill with a small circular share icon at bottom-right of it (verify exact visual intent in mockup). Preserve existing workout share/export flow and distinguish from import scanner. Keep hit targets and no overlapping adjacent cards.

**Acceptance criteria / verification**

Share accessible from new location and no old duplicate; correct QR/share output and narrow-width rendering.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
