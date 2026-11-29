# PATCH 14 — Timer visual exploration

**Category:** Training  
**Recommended Claude model:** Sonnet  
**Mode:** Prototype only  
**Dependencies:** 13  
**Original change IDs:** 15

**Scope boundary:** Compare timer designs and obtain owner approval for #44.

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

## Change 15

**Owner’s original note — verbatim**

```text
15. Timer numbers font check other ones more timery
```

**Claude implementation instructions (separate from original note)**

Compare timer-specific typography with current appearance in an isolated visual mockup. Include current style and suitable digital/seven-segment variants; avoid external font dependency where unnecessary. Coordinate selection with #44 rather than shipping a second conflicting design.

**Acceptance criteria / verification**

Provide side-by-side at same sizes and theme colors, with 00:00, 01:08 and longer durations; owner approves final look before change.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
