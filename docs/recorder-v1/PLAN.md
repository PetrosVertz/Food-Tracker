# Workout Rhythm (the gym recorder, Recorder 1.0): the app watches the whole workout, quietly

Name (owner, 2 Jan 2027, verbatim): "the gym recorder, is gonna be workout rhythm." It covers all five steps below; "Recorder 1.0" in the code and older
notes is the same system. The card of step 4 on the Athlete Profile already has this name. Its food partner is Meal Rhythm (`docs/meal-rhythm/PLAN.md`).

Owner, 24 Dec 2026 (in chat, verbatim):

> "My cousin skips his rest timer and goes after like 30 secs so take into account that when the user skips and has not ended the exercise and
> starts a new set maybe have a hidden counter for each finished set to have a full view of the workout with the user ineterfing"

> "So build some background systems in the active workout to provide even more info to the athlete os and athlete profiler and recovery"

> "And not only sets how can you record the whole workout" · "And this could merge with the new smart memory set ?"

> "Can you make it more sophisticated how detailed can we make it and how more useful for our background systems" · "Okay so anything else we can add to the recorder ?"

> "Yes merge 421 and start building the recorder" · "Do all the steps merge each one and continue to the next"

## Rules (all steps)
- Hidden: no new screen, no question, no pop-up during the workout. The effort slider at the end is enough.
- What the user types always wins. Grey numbers stay grey until ticked. The best set stays remembered.
- Facts first (what happened), then what it means, then what it says about THIS person. A personal pattern first predicts in silence, is compared with
  what really happened, and is used only while it beats the way the app did it before. If it gets worse it stops by itself.
- Saved workouts are never changed. Old workouts and backups work as before. RECOVERY+ stays the one owner of recovery numbers.
- Not used, on purpose: location, microphone, camera, motion sensor. A watch is on hold until the owner says yes (`rec.hr` is kept free).

## Steps (each its own pull request, merged before the next)
1. **The recorder** (`js/workout-log.js`): the whole timeline, real rests and set lengths, shown against done, changes to the plan, pauses, corrections,
   how much was ticked live, how they were at the start, the warm-up, pain tied to the set.
2. **Rest curve + hidden effort**, as silent tests.
3. **Set memory, rest timer, next weight** use them once they have proved themselves.
4. **Profiler, Athlete OS, coaches**: where the time goes, fade point, habits, time forecast, best time of day, waiting, left against right.
5. **Recovery**: a silent test of the recorded effort against today's way; used only if it predicts the next workout better.

## What each step became (24 Dec 2026)
| Step | Where | How it is checked |
|---|---|---|
| 1 | `js/workout-log.js` | `tools/recorder-test.js`, `tools/recorder-e2e.js` |
| 2 | `js/athlete/livelearn.js` | `tools/livelearn-test.js` |
| 3 | `js/gym.js` (`restReps()`, `restNow()`, `setMemory()`), `js/athlete/style.js` (`timer()`), `js/gym-intel.js` | `tools/restuse-e2e.js` |
| 4 | `js/athlete/flow.js`, the `swapplan` check-in, minutes on Start Workout | `tools/flow-test.js`, `tools/flow-e2e.js` |
| 5 | `js/recovery-plus.js` (`strainTest()`), `signals()` in `js/athlete/livelearn.js` | `tools/strain-test.js` |

Waiting for the owner: a watch (heart rate), `rec.hr` is kept free for it.
