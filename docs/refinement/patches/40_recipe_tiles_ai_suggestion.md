# PATCH 40 — Recipe tiles & AI suggestion

**Category:** Intelligence  
**Recommended Claude model:** Sonnet  
**Mode:** Implementation  
**Dependencies:** 24,32,36  
**Original change IDs:** 69

**Scope boundary:** Use existing provider architecture; structured validated recipe response.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q28 — Recipe details

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Preset and saved AI recipes include ingredients with amounts, calories/macros per serving, adjustable servings, step-by-step instructions, cooking time, one-tap logging via existing confirmation and shopping-list integration. Validate nutrition from known data, label estimates, no fabricated exact macros; preserve owner ability to save/edit.

## Change 69

**Owner’s original note — verbatim**

```text
69. Change recipes there will be preset recipes you can use . Tiles of recipes basically and a suggest recipe mode where you give instructions to an ai to give you detailed step by step instructions for a new recipe ( which should be savable ) 
```

**Claude implementation instructions (separate from original note)**

Redesign Recipes into preset recipe tiles and Suggest Recipe mode. Use existing recipe data where available; user provides instructions, AI returns detailed step-by-step recipe with ingredient quantities, servings and available estimated nutrition clearly labeled. Allow preview and explicit save to recipe library; no automatic food logging or invented verified nutritional values. Reuse Food Coach/provider architecture, handle failures and edit/delete saved custom recipes under existing data rules.

**Acceptance criteria / verification**

Browse presets, generate from user constraints, validate structured response, save/reopen and cancel; offline preset path remains usable, bad AI output not saved as valid recipe.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
