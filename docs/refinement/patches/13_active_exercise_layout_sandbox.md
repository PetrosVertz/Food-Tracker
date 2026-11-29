# PATCH 13 — Active exercise layout sandbox

**Category:** Training  
**Recommended Claude model:** Sonnet  
**Mode:** Prototype only  
**Dependencies:** 00  
**Original change IDs:** 16

**Scope boundary:** Owner can run early; no production code changes.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Change 16

**Owner’s original note — verbatim**

```text
16. Make a mock up of the active exercise screen where I can move all the icons where ever plus resize them 
```

**Claude implementation instructions (separate from original note)**

Build a standalone interactive developer layout sandbox of the actual active exercise screen, using current components/styles and realistic dummy state. Every movable icon/control should support drag and resize, selection, snapping/guides, reset and export of positions/sizes as a readable layout spec. Include mobile viewport presets, safe areas, scroll, multiple sets, unilateral and timer states. This is a design tool, not production user layout customization.

**Acceptance criteria / verification**

Owner can move and resize controls independently, reset and export reproducible layouts; no live user data or production layout changes. Supply runnable local artifact and instructions.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
