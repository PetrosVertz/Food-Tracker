# PATCH 06 — Per-set memory

**Category:** Training  
**Recommended Claude model:** Opus  
**Mode:** Implementation  
**Dependencies:** 00  
**Original change IDs:** 7, 9

**Scope boundary:** Persist raw completed records, independent draft prefill and migration.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q7 — Set-specific memory

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Remember completed per-set Kg, Reps, RIR, negatives, half reps, failure status, drop-set structure and applicable unilateral values. Draft only until completed; no historical mutation. Preserve zero versus unknown.

### Q8 — Extra set defaults

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** For newly added fourth (or Nth) set use most recent historical completed corresponding set even if older than last session; if absent, copy preceding current exercise set as editable draft. First set with no history uses existing defaults. Respect current-session failure inheritance and FD rules; preserve stable IDs.

## Change 7

**Owner’s original note — verbatim**

```text
7. Each set gets its own memory
```

**Claude implementation instructions (separate from original note)**

Persist previous completed performance by stable exercise identifier and individual set position/identity. Rehydrate each corresponding set when starting a later session, rather than applying one last value to every set. Keep planned/prefilled data separate from completed results; handle added, removed and reordered sets, custom exercises and templates. Use existing persistence where possible and migrate safely.

**Acceptance criteria / verification**

Example 60×10, 70×8, 80×5 returns independently for sets 1–3. Editing the current draft cannot alter old history. Missing corresponding history follows Q8 fallback; drafts never fabricate completed performance.

## Change 9

**Owner’s original note — verbatim**

```text
9. Negatives half reps and rir should have set memory like kg and reps 
```

**Claude implementation instructions (separate from original note)**

Extend the set memory contract in #7 to negatives, half reps and RIR independently for each set. Preserve distinction between zero, unset and unknown; do not infer RIR from a missing entry. Optional controls disabled by settings retain historical data; unsupported old rows remain unset.

**Acceptance criteria / verification**

Test mixed values across sets, zero RIR, no RIR, hidden controls and reload; previous values are prefilled without generating completed records or false recovery signals.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
