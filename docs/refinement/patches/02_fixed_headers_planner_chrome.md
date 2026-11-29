# PATCH 02 — Fixed headers & planner chrome

**Category:** Foundation  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 01  
**Original change IDs:** 26, 62

**Scope boundary:** Shared sticky layout, not a planner logic change.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Change 26

**Owner’s original note — verbatim**

```text
26. When inside a page the carousel pill and the title of the window should not move everything should scroll behind the carousel 
```

**Claude implementation instructions (separate from original note)**

Create reusable fixed/sticky page header and carousel pattern for applicable internal pages: title and pill stay anchored; only content scrolls beneath. Account for safe area, blur/mask, keyboard and bottom nav. Audit screens before changing; preserve scroll position where appropriate and do not alter pages that intentionally use a different layout without reporting.

**Acceptance criteria / verification**

Scroll long content on multiple pages; title/carousel do not shift, first/last cards remain reachable and touchable, no overlap on rotation or keyboard open.

## Change 62

**Owner’s original note — verbatim**

```text
62. As I said before the carouses and title don’t get scrolled in week planner the advanced toggle tab also doesn’t scroll ( make it pill shaped and slimmer ) 
```

**Claude implementation instructions (separate from original note)**

Week Planner title and carousel remain fixed per #26; Advanced toggle also remains fixed, pill-shaped and slimmer. Only planner content scrolls; preserve selected week and advanced setting. Keep safe areas and visible controls.

**Acceptance criteria / verification**

Scroll planner in simple/advanced mode, switch weeks, rotate; title/carousel/toggle stay anchored and no content disappears beneath header.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
