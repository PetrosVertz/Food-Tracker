# PATCH 35 — Shopping UI & Shopping Coach

**Category:** Nutrition  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 01,03,31,33  
**Original change IDs:** 64, 71

**Scope boundary:** Reuse Fridge AI and shared search/marquee.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q29 — Marquee behavior

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Wait two seconds, scroll slowly to reveal overflow, pause, return to beginning, repeat after delay. Only visible overflowing cards animate; static short titles, reduced-motion fallback and accessible full text.

## Change 64

**Owner’s original note — verbatim**

```text
64. Add the shopping coach pill to the shopping with the fridge ai icon 
```

**Claude implementation instructions (separate from original note)**

Add Shopping Coach pill within Shopping screen using existing Fridge AI icon and existing Fridge AI capability/context. Avoid creating a separate unrelated AI persona or duplicating state unless explicitly requested. Match other pill styles and navigation collapse.

**Acceptance criteria / verification**

Pill visible in correct route, opens relevant shopping/fridge assistant, theme and safe-area behavior match; no duplicate coach bubbles.

## Change 71

**Owner’s original note — verbatim**

```text
71. Shopping search bar goes to the bottom above nav bar make it pill shaped , add swipe to delete , make large title scroll , more pill shaped 
```

**Claude implementation instructions (separate from original note)**

Move Shopping search to bottom above nav, pill-shaped with shared X and safe-area behavior. Add swipe-to-delete for shopping entries with appropriate Undo/confirmation, not inventory deletion. Make rows more pill-shaped and use #68 marquee for long titles. Preserve quantities/check-off state and keyboard accessibility.

**Acceptance criteria / verification**

Search and swipe work independently; deletion affects selected shopping item only; long titles reveal; no nav/keyboard overlap.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
