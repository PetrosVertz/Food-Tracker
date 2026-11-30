# 07 Attachments in RECOVERY+, strength estimates and progress

Paste 00-MASTER first. Needs parts 05 and 06. Notes I, I4 and H22. Read `docs/architecture/recovery-plus.md` and `contracts.md` RECOVERY+ first. Real code: `js/recovery-plus.js` (`RecoveryCore` pure, `RecoveryPlus.compute()`, `RecoveryPlus.snapshot()`), `js/progress.js` (`e1rm()`, `renderProgress()`, Strength by Muscle `sbmSeries()`), `js/gym.js` (`tierFor()`, `rank4For()`), `js/rank-v04.js`.

## Rules (owner)
- The chosen attachment shifts muscle emphasis a LITTLE. Estimates only need to be good enough; percentages are used mostly for RECOVERY+ and growth. A different attachment moves recovery slightly toward other muscle groups.
- Not chosen -> results identical to today, proven by a test that replays existing saved workouts and compares RECOVERY+ snapshots byte for byte.
- **Ranks keep the original default line. An attachment never changes a rank** (maybe later; not now).
- Records and e1RM: recommended and allowed ONLY if it does not touch ranks: keep a per-attachment history line when `att` is set; sets without `att` stay on today's line. If this adds risk, skip it and say so.

## Build
1. RECOVERY+: input the attachment's hidden split instead of the exercise's `mu` when `att` is present on that entry (and a table row exists); otherwise unchanged. Keep `RecoveryCore` pure: pass the split in, never read UI or Store inside it. The live sore warning (`exSore`) and next-workout check use the same split. "Unknown" stays unknown.
2. Progress / Strength by Muscle: primary movers only; use the attachment split for the share when set.
3. Gym Coach and Athlete OS read recovery only via `RecoveryPlus.snapshot()` / `GymIntel.recovery()`; if the coach should know the attachment, add it to the structured snapshot / context, never into prompt text directly.
4. Add the table values via `data/attachments.json` `approxSplit` (seed values from the mockup); mark them in code as "estimate, owner reviewed: no". Ask Petros to review once.

## Tests and acceptance
Snapshot-equality test for unset; a test with `att: 'rope'` showing the expected small shift; rank tests unchanged and green; `check.js --boot --strict`.
