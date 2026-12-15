# Effort rating → every system that reads workouts (map, Dec 2026)

The Effort slider on Workout Done shows 5 words — Low, Medium, High, Very High, Max — and saves one of 10 hidden steps behind them
(2 per word) as `sessions[].effort10`. Workouts rated before Dec 2026 keep their old 6-level `effort` and are read as steps
(Light 2 · Easy 3 · Medium 4 · Hard 6 · Very Hard 8 · Brutal 10), never rewritten. Read only through `RecoveryCore.effortOf()`; not rated = unknown, never guessed.

Status key: **uses it** · **partly** · **not yet** · **kept out on purpose**.

## Already using Effort

| System | What it does with Effort today | Status |
|---|---|---|
| RECOVERY+ (muscle recovery hours) | Small nudge on plain sets only (step 1 −5 % … step 10 +6 %); RIR / failure / drop sets keep their own numbers. Day-after line "your last workout felt very hard" (step 7+), or "felt harder than workouts like it usually feel for you". | uses it |
| RECOVERY+ weeks of fatigue | 3+ hard weeks in a row and the last 4 rated workouts Very High or Max → "fatigue building up". | uses it |
| Workout load (new) | Step × minutes per workout; this week against the usual week of the last 4 weeks. A jump of 1.5× or more → the lighter-week check-in. Only when most workouts are rated. | uses it |
| Felt harder / easier than expected (new) | The rating against how the person's own workouts of that size usually feel (needs 6+ rated in 12 weeks). | uses it |
| Gym Coach weight suggestions | Rated step 3 or less (Low, low Medium) with no RIR → treated as "room left" (can add weight). Rated step 7+ (Very High / Max) → intermediate/advanced repeat the weight once. | uses it |
| Gym Coach chat about a workout | Knows the rating and whether it matches what was lifted (felt hard but lifted less, felt easy but beat last time). | uses it |
| Athlete OS habits | From 5+ rated workouts: usual rating, a run of hard ones, "room to push", getting harder lately, morning vs evening, the trend (getting fitter), the last workout against expectation, this week's load. | uses it |
| About You (Athlete profile) | Learns the usual word; What I Think shows the most telling line (harder lately, getting fitter, room to push, time of day, usual). The coaches' fact sheet carries all of it. | uses it |
| Lighter-week check-in | Asks about an easier week when hard weeks + Very High/Max ratings pile up, or this week's load jumps. | uses it |
| Ranks, Strength by Muscle | A rank is what was lifted only. | kept out on purpose (owner rule) |

## Not using Effort yet — where it could help most

| # | System | Idea | Size | Owner decision needed? |
|---|---|---|---|---|
| 1 | Beta Profiler report | DONE (Dec 2026): Effort section — rated share, spread over the 5 words, load, trend, last workouts against expectation. | — | — |
| 2 | Athlete profile (About You) | DONE: trend (getting fitter). Still open: effort per workout type (Push felt harder than Pull), effort after a short night or low food day. | medium | no |
| 3 | RECOVERY+ learning | Compare the rating with how the person actually felt next time (the recovery check-in) to tune that person's nudge size over time, inside safe limits. | medium | yes — how far it may move |
| 4 | Progress page | A small Effort line under the volume chart (same weeks), so "volume up, effort down" = getting stronger is visible. | medium | yes — design |
| 5 | Gym Coach before a workout | If the last 2 of this saved workout were Low: suggest a heavier start. If Max twice: suggest the same weights, fewer sets. | medium | no |
| 6 | Food Coach | After a Very High / Max workout: a protein / carbs reminder in the post-workout window. | small | no |
| 7 | Calories burned | Scale the workout calorie estimate a little by effort (Low −10 % … Max +10 %). | small | yes — changes shown numbers |
| 8 | Achievements | e.g. "Rated 10 workouts", "Medium at a weight that was Max 2 months ago". | small | yes — new achievements |
| 9 | Plan / deload | Feed the lighter-week signal into the weekly plan (a deload week offered in the plan, not only a check-in). | large | yes |

Not changing: ranks and Strength by Muscle (owner rule: earned by what was lifted only), saved workout format (Effort stays one optional number).
