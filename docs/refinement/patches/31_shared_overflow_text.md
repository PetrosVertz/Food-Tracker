# PATCH 31 — Shared overflow text

**Category:** Nutrition  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 02  
**Original change IDs:** 68, 36

**Scope boundary:** Single marquee component for food and recovery; shopping reuses it.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q29 — Marquee behavior

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Wait two seconds, scroll slowly to reveal overflow, pause, return to beginning, repeat after delay. Only visible overflowing cards animate; static short titles, reduced-motion fallback and accessible full text.

## Change 68

**Owner’s original note — verbatim**

```text
68. Make the titles in all the food cards if they are too long scroll slowly to reveal the whole title 
```

**Claude implementation instructions (separate from original note)**

Implement shared overflow-title marquee for all food cards, slow and legible; static when fits, pause offscreen, respect reduced motion, preserve full accessible title and avoid multiple overlapping animation loops. Coordinate #36/#71 use of same primitive.

**Acceptance criteria / verification**

Long titles reveal full text, short remain fixed; scroll lists and theme changes smooth with no layout shift or excessive animation.

## Change 36

**Owner’s original note — verbatim**

```text
36. Make the titles move in recovery+’s tiles 
```

**Claude implementation instructions (separate from original note)**

Add slow marquee to overflowing RECOVERY+ tile titles, coordinated with shared marquee in #68. Only animate when text exceeds available width; pause when offscreen/reduced motion and preserve accessible full name. Avoid changing recovery calculations or card geometry unnecessarily.

**Acceptance criteria / verification**

Short names remain static, long names become fully readable, scroll and rendering stay smooth; no layout jumps.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
