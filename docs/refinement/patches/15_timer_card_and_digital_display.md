# PATCH 15 — Timer card and digital display

**Category:** Training  
**Recommended Claude model:** Sonnet  
**Mode:** Approval-gated implementation  
**Dependencies:** 09,13,14  
**Original change IDs:** 40, 41, 44

**Scope boundary:** Apply approved layout and preserve timer behavior.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q13 — Digital timers

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Both overall workout and rest timers use seven-segment design, sized appropriately. Owner supplied the preferred digital clock reference afterward; inspect the actual bundled image at `references/digital_clock.jpeg` before final visual matching. The seven-segment style is already confirmed; only the final layout mockup requires approval. Use faded inactive 88:88 segments, theme active segments and faint curved rectangular surround; support long durations without clipping, preserve timer logic.

**Visual reference:** Owner subsequently wrote `The digital clock I like and the 11 screenshot`. Use the bundled reference at `references/unilateral_overlap.png` (patch 07) or `references/digital_clock.jpeg` (patches 14–15), relative to package root.

## Change 40

**Owner’s original note — verbatim**

```text
40. Reduce the glow behind the timer card in active workout make it appear only on the top horizontal part of the timer not the sides and lower part 
```

**Claude implementation instructions (separate from original note)**

Restrict timer card glow to its top horizontal edge, with soft fade inward/downward and no visible side or bottom halo. Reuse theme color and ensure no shadow leaks into adjacent cards.

**Acceptance criteria / verification**

Visual comparison across themes and scrolling; only top horizontal glow, no clipping or excessive brightness.

## Change 41

**Owner’s original note — verbatim**

```text
41. Make the timer card a bit wider than the exercise cards so it looks different 
```

**Claude implementation instructions (separate from original note)**

Make rest/workout timer card visibly slightly wider than exercise cards using shared responsive width constraints; maintain centered alignment and safe-area padding. Avoid horizontal overflow or reducing exercise touch targets.

**Acceptance criteria / verification**

Compare same viewport with both cards; timer wider, aligned, no layout jump on state changes.

## Change 44

**Owner’s original note — verbatim**

```text
44. Workout Timer gets a digital clock look with faded 88:88 and it lights up the correct lines using the theme color the user picked ( also the timer gets a faint curved rectangle bracket ) 
```

**Claude implementation instructions (separate from original note)**

Implement approved seven-segment workout timer look: faint inactive 88:88 segments, lit segments in selected theme color, faint rounded rectangular bracket, smooth digit changes without sacrificing readability. Clarify which timer(s) #44 targets by inspecting existing active workout timer and #40–41; do not replace rest timing logic. Handle longer than 99:59 using existing format or adaptive approved display. Use accessible textual time and no distracting animation.

**Acceptance criteria / verification**

Check all digits, leading zeros, 00:00, long workout, theme switch, timer resume and reduced motion. Visual approved design and actual timer values remain accurate.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
