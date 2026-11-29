# PATCH 03 — Input caret & clear search

**Category:** Foundation  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 00  
**Original change IDs:** 53, 55

**Scope boundary:** Shared input primitives and route audit.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q24 — Caret

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** On initial focus place caret after last character; allow user to reposition manually thereafter. Do not move caret on every keystroke/rerender; respect IME, selection and numeric input platform limitations.

## Change 53

**Owner’s original note — verbatim**

```text
53. Whenever the user presses a box with text / numbers / search the typing cursor is always on the right side of the last typed thing so deleting stuff or editing is easier it should never go on the left 
```

**Claude implementation instructions (separate from original note)**

On focusing existing text, numeric and search fields, position insertion caret at the end rather than beginning. Implement reusable focus helper using supported field APIs; number inputs may need compatible handling without breaking validation or mobile keyboard. Preserve manual caret movement once focused unless owner explicitly requires overriding it; flag this nuance for review because wording says whenever pressed. Do not overwrite selected text or interfere with composition/IME/paste.

**Acceptance criteria / verification**

Test existing values, empty fields, repeated focus, mobile keyboard, paste, decimal input and search. Initial caret at end; ordinary editing still works and values unchanged.

## Change 55

**Owner’s original note — verbatim**

```text
55. Add an x on the right side of every search bar to quick delete the whole search words 
```

**Claude implementation instructions (separate from original note)**

Add right-side X clear affordance to every search field, visible when query nonempty; clears whole query in one tap, restores results and keeps focus if appropriate. Use accessible label, adequate hit target and no overlap with scanner or search text. Audit all routes rather than only food/exercise.

**Acceptance criteria / verification**

Test each search bar with long text, keyboard, filters and no query; X clears search without navigating or deleting actual records.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
