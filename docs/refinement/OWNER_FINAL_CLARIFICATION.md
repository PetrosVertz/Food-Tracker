# Final owner clarification — Revision 3

## Owner message — verbatim

```text
Fill my macros. When you use it and you have a grayed out card and you haven't confirmed it or added it, then the macros for that card are grayed out on the bars on the top and they're not added in the total until the user adds the card to the actual logging. And if I add food on another day, the next day, then all the grayed cards get deleted immediately. So no unlogged or unconfirmed foods stay on the food logging. On the failure drop set correction, if you press on the FD then it goes back to D. And since you're already on the second or third drop set, you don't want failure or warm-up. So you either have D drop set regular or FD failure drop set. All rest weeks, if you begin with all rest weeks, then you don't get the streaks. And if you have a streak and you set your week to all rest, then you lose your streak. It goes to zero. If you enable that basically. Because it's not fair for other people Yeah, I think that's all
```

## Binding implementation interpretation

### Fill My Macros (#63, patch 26)

Unconfirmed grey Fill My Macros suggestions are pending only and contribute nothing to actual calories, macro totals, consumed nutrition, history, profile, Athlete OS or RECOVERY+. For each macro bar, render a separate grey projected segment extending the confirmed fill to indicate where intake would land if pending foods were eaten; actual numeric totals remain confirmed-only, including when projected intake exceeds the target. On explicit Add/confirmation convert the individual pending entry to actual food exactly once, remove its grey projected contribution and update actual totals atomically. On the first successful confirmed food logging action on a subsequent local calendar day, immediately delete all still-unconfirmed suggestions from earlier days, even after multi-day gaps or restart. Preserve all confirmed entries and current-day pending suggestions. Opening the app, browsing history, staging selections, or cancelling Done is not a confirmed log action. Keep cleanup transactional and idempotent; update views and projection after cleanup. Test partial confirmation, several suggestions, over-target projection, no actual contribution, cancelled log, next-day first successful log, multi-day gap, restart and repeat.

### Failure drop sets (#34, patch 08)

Do not mark every drop stage as failure by default. Ordinary D marks a regular drop stage; tapping D toggles to FD, and tapping FD toggles back to D. Once inside a drop chain (second and subsequent drop stages), the stage selector offers only D and FD, never ordinary F, warm-up or other types. FD has purple background, red outline and red lettering; D retains existing purple styling. Keep dotted Drop add-stage control visible and distinct from the type toggle. Once FD is introduced, subsequent newly added stages in the same chain default to FD; individual stages may be corrected to D, earlier stages are not retroactively changed. Keep draft vs completed semantics and store actual stage flags. Test D→FD→D, FD inheritance, stage-specific correction, no F/warm-up cycling, new chain isolation, restart, history edit and recovery consumers. Do not change unrelated ordinary set failure inheritance.

### All-rest weeks (#31–33, patches 27–28)

If an all-rest weekly plan is enabled, disable streaks and reset the current streak immediately to zero, regardless of the previous counter or a stored freeze. A user beginning with all-rest plans never accrues streaks until a training plan is enabled. All-rest is an explicit opt-out/reset, not a protected or paused week; no increment, freeze earning or freeze consumption while disabled. Preserve historical personal best and unused freeze (engineering defaults, not new verbatim owner statements); do not restore the old current count on reactivation or historical replay. Store an idempotent effective reset/disable event. This explicit all-rest opt-out is an exception to ordinary locked weekly target handling. Ordinary workout logs, PRs and stats continue. Test initial all-rest plan, active streak with/without freeze switching to all-rest midweek, restart, history edit, reactivation from zero and no retroactive awards. UI and How streaks work must describe reset, not pause.

These rules supersede earlier Q4, Q9 and Q25 interpretations. No changes to original 76 notes.
