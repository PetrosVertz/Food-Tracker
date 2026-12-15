# Effort rating → every system that reads workouts (map, Dec 2026)

The Effort slider on Workout Done saves one number on the workout: 1 Light, 2 Easy, 3 Medium, 4 Hard, 5 Very Hard, 6 Brutal
(`sessions[].effort`, optional; read only through `RecoveryCore.effortOf()`; not rated = unknown, never guessed).

Status key: **uses it** · **partly** · **not yet** · **kept out on purpose**.

## Already using Effort

| System | What it does with Effort today | Status |
|---|---|---|
| RECOVERY+ (muscle recovery hours) | Small nudge on plain sets only (Light −4 % … Brutal +6 %); RIR / failure / drop sets keep their own numbers. Day-after line "your last workout felt very hard". | uses it |
| RECOVERY+ weeks of fatigue | 3+ hard weeks in a row and the last 4 rated workouts Very Hard or Brutal → "fatigue building up". | uses it |
| Gym Coach weight suggestions | Rated Light/Easy with no RIR → treated as "room left" (can add weight). Rated Very Hard/Brutal → intermediate/advanced repeat the weight once. | uses it |
| Gym Coach chat about a workout | Knows the rating and whether it matches what was lifted (felt hard but lifted less, felt easy but beat last time). | uses it |
| Athlete OS habits | From 5+ rated workouts: usual rating, a run of hard ones, "room to push", getting harder lately, morning vs evening. | uses it |
| About You (Athlete profile) | Learns "usually rates workouts X". Shows one line in What I Think. | partly — one line only |
| Lighter-week check-in | Asks about an easier week when hard weeks + Very Hard/Brutal ratings pile up. | uses it |
| Ranks, Strength by Muscle | A rank is what was lifted only. | kept out on purpose (owner rule) |

## Not using Effort yet — where it could help most

| # | System | Idea | Size | Owner decision needed? |
|---|---|---|---|---|
| 1 | Beta Profiler report | Add an Effort section: how often rated, spread Light…Brutal, rating vs volume change, rating vs next-day recovery check. Today it still says "RIR rarely recorded, so recovery cannot be refined from effort", which is no longer true when the slider is used. | small | no |
| 2 | Athlete profile (About You) | Track: how ratings move over 4 / 12 weeks (getting easier = getting fitter), effort per workout type (Push felt harder than Pull), effort after a short night or low food day. | medium | no |
| 3 | RECOVERY+ learning | Compare the rating with how the person actually felt next time (the recovery check-in) to tune that person's nudge size over time, inside safe limits. | medium | yes — how far it may move |
| 4 | Progress page | A small Effort line under the volume chart (same weeks), so "volume up, effort down" = getting stronger is visible. | medium | yes — design |
| 5 | Gym Coach before a workout | If the last 2 of this saved workout were Light/Easy: suggest a heavier start. If Brutal twice: suggest the same weights, fewer sets. | medium | no |
| 6 | Food Coach | After a Very Hard/Brutal workout: a protein / carbs reminder in the post-workout window. | small | no |
| 7 | Calories burned | Scale the workout calorie estimate a little by effort (Light −10 % … Brutal +10 %). | small | yes — changes shown numbers |
| 8 | Achievements | e.g. "Rated 10 workouts", "Easy at a weight that was Brutal 2 months ago". | small | yes — new achievements |
| 9 | Plan / deload | Feed the lighter-week signal into the weekly plan (a deload week offered in the plan, not only a check-in). | large | yes |

Not changing: ranks and Strength by Muscle (owner rule: earned by what was lifted only), saved workout format (Effort stays one optional number).
