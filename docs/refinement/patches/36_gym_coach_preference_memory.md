# PATCH 36 — Gym Coach preference memory

**Category:** Intelligence  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 00,06  
**Original change IDs:** 22

**Scope boundary:** Use existing Athlete OS preference state; no repeated cards.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q37 — Preference changes

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Ask before changing persistent intensity/rep-range preferences after meaningful repeated evidence; confirm and remember. Do not update from one outlier; suppress repeated cards otherwise.

## Change 22

**Owner’s original note — verbatim**

```text
22. Remove the intensity and rep range cards from gym coach chat box after the first time the user set them , only re appear if the user asks or the gym coach notices that the training way has changed 
```

**Claude implementation instructions (separate from original note)**

Once user sets intensity and rep-range preferences, persist through existing Athlete OS preference interface; stop automatically inserting preference cards into chat. Reopen only on explicit request or meaningful evidence of changed training; ask/confirm rather than silently overwriting. Avoid repeated suggestions from isolated outlier sessions.

**Acceptance criteria / verification**

First-time setup shows cards; subsequent chats/restarts don't; explicit request or demonstrated change can show them once without duplicates. Existing preferences remain intact.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
