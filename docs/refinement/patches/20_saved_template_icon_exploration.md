# PATCH 20 — Saved template icon exploration

**Category:** Training  
**Recommended Claude model:** Sonnet  
**Mode:** Prototype only  
**Dependencies:** 18  
**Original change IDs:** 59

**Scope boundary:** Approve icon choices before use in #60.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Change 59

**Owner’s original note — verbatim**

```text
59. Make better icons for saved templates 
```

**Claude implementation instructions (separate from original note)**

Improve saved-template icons using cohesive existing icon vocabulary/theme and consistent size. Prototype alternatives before replacing current asset; do not infer 'game carriage' icon replacement without owner review. Keep template-specific meaning and fallback for custom templates.

**Acceptance criteria / verification**

Show current vs candidate icons in real template rows and themes; no missing asset, icon clipping or mismatched hit targets.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
