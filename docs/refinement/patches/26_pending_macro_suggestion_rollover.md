# PATCH 26 — Pending macro suggestion rollover

**Category:** Nutrition  
**Recommended Claude model:** Opus  
**Mode:** Implementation  
**Dependencies:** 22,24  
**Original change IDs:** 63

**Scope boundary:** Date-aware cleanup and confirmed/pending integrity.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q25 — Pending macro previews

**Owner answer — verbatim**

```text
If they are not confirmed they should contribute anywhere maybe add a greeted out section on the macro bars as indication if they where eaten where they would land
```

**Implementation / verification:** Unconfirmed grey Fill My Macros suggestions are pending only and contribute nothing to actual calories, macro totals, consumed nutrition, history, profile, Athlete OS or RECOVERY+. For each macro bar, render a separate grey projected segment extending the confirmed fill to indicate where intake would land if pending foods were eaten; actual numeric totals remain confirmed-only, including when projected intake exceeds the target. On explicit Add/confirmation convert the individual pending entry to actual food exactly once, remove its grey projected contribution and update actual totals atomically. On the first successful confirmed food logging action on a subsequent local calendar day, immediately delete all still-unconfirmed suggestions from earlier days, even after multi-day gaps or restart. Preserve all confirmed entries and current-day pending suggestions. Opening the app, browsing history, staging selections, or cancelling Done is not a confirmed log action. Keep cleanup transactional and idempotent; update views and projection after cleanup. Test partial confirmation, several suggestions, over-target projection, no actual contribution, cancelled log, next-day first successful log, multi-day gap, restart and repeat.

## Change 63

**Owner’s original note — verbatim**

```text
63. If I use full my macros and don’t press add on a greys out food card then when I log food for the first time the next day that card gets discarded from yesterdays log only ones that the user added himself stay 
```

**Claude implementation instructions (separate from original note)**

Separate unconfirmed grey Fill My Macros suggestions from confirmed foods. On first successful confirmed food logging action on a later local calendar day, discard all pending suggestions from earlier days only, preserving confirmed entries and prior totals. Render pending macro contributions as grey projected segments without changing actual totals. Make cleanup idempotent, date-aware, restart-safe and transactional; do not delete confirmed AI suggestions that user added or manually logged foods. Pending suggestions must not count as eaten.

**Acceptance criteria / verification**

Create grey unadded and confirmed suggestions on day A; on day B first log, only pending A removed; repeat, restart, timezone/date rollover and history edit. Totals and confirmed foods unchanged.

## Revision 3 regression requirements

Unconfirmed grey Fill My Macros suggestions are pending only and contribute nothing to actual calories, macro totals, consumed nutrition, history, profile, Athlete OS or RECOVERY+. For each macro bar, render a separate grey projected segment extending the confirmed fill to indicate where intake would land if pending foods were eaten; actual numeric totals remain confirmed-only, including when projected intake exceeds the target. On explicit Add/confirmation convert the individual pending entry to actual food exactly once, remove its grey projected contribution and update actual totals atomically. On the first successful confirmed food logging action on a subsequent local calendar day, immediately delete all still-unconfirmed suggestions from earlier days, even after multi-day gaps or restart. Preserve all confirmed entries and current-day pending suggestions. Opening the app, browsing history, staging selections, or cancelling Done is not a confirmed log action. Keep cleanup transactional and idempotent; update views and projection after cleanup. Test partial confirmation, several suggestions, over-target projection, no actual contribution, cancelled log, next-day first successful log, multi-day gap, restart and repeat.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
