# Meal Rhythm: the food and supplement recorder (how they log, how they eat, when they take their supplements)

**Status: approved and being built** (owner, 2 Jan 2027: "Yeah, start building everything, do each step you have to do, and each one merge it, and then move to the next one until you're done.")

Owner, 2 Jan 2027 (in chat, verbatim):

> "Do we have a background system for food and supplement logging like the workout recorder ?"

> "Yes I like that but can we add details like when you have most of your crabs or protein do you split your foods into the day or have one big meal etc etc what do you think ?"

("crabs" = carbs.)

> "Cause that would help with the food coach and gym coach to make more informed decisions . For example if you have all your carbs after your workout and you say that you feel dizzy while working out the answer might lie on how you eat in your day"

> "Not only when dizzy but you get me"

> "Okay, so we will call the system meal rhythm, the food and supplement recorder. And the other one, the gym recorder, is gonna be workout rhythm."

**Names (owner, 2 Jan 2027):** Meal Rhythm = this whole system, all four parts. Workout Rhythm = the whole gym recorder (`docs/recorder-v1/PLAN.md`).

## Four parts
1. **The recorder**: what happened while logging. It learns only from the day it is switched on; old days do not hold this.
2. **How they eat**: one big meal or many, when the carbs and protein come. Worked out from the diary, so it can use the days already logged.
3. **Supplement times**: when they really take each one, and when they forget. Uses the ticks already saved.
4. **The coaches connect it**: when they say how they feel or how training goes, both coaches also look at how they eat. This is the main reason
   for the other three.

## Rules (all steps)
- Hidden: no new screen, no question, no pop-up. Logging must not get slower or need one more tap.
- Facts first, then what it means, then what it says about THIS person. Too few days = it says nothing.
- A pattern that changes a suggestion is first tested in silence, and used only while it beats today's way.
- Saved food and supplements are never changed. Old diaries and backups work as before; what was not recorded stays "unknown", never guessed.
- **No judging.** One big meal, late eating and skipped breakfast are habits, not mistakes. The day's total counts most; spread is a smaller matter.
  Never a remark about a skipped meal or a big one; meal pattern is never read as a sign of a problem, and never pushed towards eating less.
- "Not Right" on the Athlete Profile switches off any line, and the coaches stop using it. Away days are no habits.
- Not used: location, microphone, camera.

## What exists today (do not build twice)
| Already there | Where | What is missing |
|---|---|---|
| Calories before 12:00 / 12-17 / after 17:00, first and last food | `AthleteState.foodTiming()` | carbs and protein; gym against rest days; meal sizes |
| Meals a day and usual meal hours (foods under 45 min apart = one meal) | `js/know.js`, again in `js/athlete/usage.js` | one owner for "what is a meal" |
| Today's protein by meal, as a coach chart | `js/athlete/charts.js` | the usual pattern over weeks |
| What they SHOULD eat around a workout | `Fuel` (`js/fuel.js`) | what they really do, over weeks |
| Portions they corrected, their own words for foods | `foodFix`, `logPhr` (`js/today.js`) | corrections made by hand in the diary |
| How often they log | `UsageProfile` | when and how they log |
| Supplements taken / due | `suppKept()` (`js/supplements.js`) | real time against planned, which days are forgotten |

## Part 1 · The recorder: what it notes
- **When it was really logged**, next to the time they ate: as they went, later that day, or a later day.
- **How it was added:** search, scan, Food Coach, photo, saved meal, Quick Add, Copy Yesterday, Fill My Macros.
- **What changed after:** amount, time or day corrected, deleted, put back with Undo.
- **Supplements:** ticked live, or afterwards for an earlier day; unticked again.
- From this: **how far each day's times can be trusted.** A day written down in one go still counts for totals, never for meal times.

## Part 2 · How they eat: what it works out
| Question | What the app would know (example) |
|---|---|
| One big meal or spread out? | spread evenly · one big meal (half the day's calories or more) · two big meals · many small ones |
| How big is the biggest meal, and when? | "usually dinner, 45 % of the day" |
| When do most carbs come? | share by morning / midday / evening |
| When does most protein come? | the same, and how many meals have a good amount of protein |
| Around the workout? | carbs and protein in the hours before and after, against what Carb and Protein Timing suggests |
| Gym days against rest days? | "more carbs on gym days", "the same every day" |
| Weekdays against the weekend? | later first meal, bigger dinner, fewer logged foods |
| Which meal is steady, which one changes? | "breakfast is nearly always the same, dinner never is" |
| How does the day usually end? | protein caught up in the evening, or left short |
| Is it changing? | the last 4 weeks against the 8 before |

Said only from complete days with trusted times, 10 or more of them (gym / rest and weekday / weekend: 6 or more on each side), and only when the
difference is clear. The starting limits above (half the calories, 45 minutes) are checked against real diaries in step 2 before they are fixed.

## Part 3 · Supplement times: what it works out
- The real usual time of each one against the time set.
- When it gets forgotten: rest days, weekends, one time of day, or the same one every time.
- Which ones they take together, and with food or without, where that matters (`js/data/supplements.js` already knows which).

## Part 4 · The coaches connect how they feel with how they eat
Today (the topic words of `js/athlete/tree-open.js`, tried on 2 Jan 2027): none of these opens food data in the Gym Coach by itself.

| Message | What opens |
|---|---|
| "I feel dizzy when I train" (English or Greek), "I feel weak at the end of the workout" | workouts, plan |
| "I get dizzy while working out", "I feel shaky", "my stomach feels heavy when I lift" | no topic found: the standard set (workouts, progress, recovery, plan, style, notes), or what the small AI step picks |
| "I have no energy in the gym", "I am tired" | recovery, sleep, weeks, style, away (+ workouts, plan) |

The coach can still ask for a food branch from the Map, but only if it thinks of it. The Food Coach's standard set does have food in it.

| They say | The coaches also look at |
|---|---|
| dizzy, shaky, light-headed, sick, headache in training | food before the workout (how much, how long before), carbs by part of the day, day total, water target, new or missed supplements, sleep |
| no energy, tired, workout felt heavy | the same + days in a row under target, recovery |
| weaker at the end of the workout, no pump | carbs before training, rests and the minute they fade (Workout Rhythm) |
| stuck, not growing, slow recovery | day totals, protein spread over the day, gym against rest days |
| always hungry, cravings at night, hard to stick to the plan | how little comes before the evening, protein and fibre by part of the day |
| full, heavy or bad stomach in training | size of the last meal and how long before the workout |
| bad sleep | late big meals, late caffeine |
| going well, great workout | what they ate that day and the day before, so it can be repeated |

The list shows the kind of thing, it is not the limit: any message about how they feel or perform opens the same data, English, Greek and Greeklish.

How the coach answers:
- **That day first, then the habit.** What they ate on the day they mean, then what they usually do.
- **Says what it saw**: "Most of your carbs come after training, and today you had only a coffee before it." Then ONE small thing to try.
- **Possible reason, never a certainty.** It weighs food with sleep, recovery and how hard the workout was; food is not blamed when the records
  do not point there. Food not logged = "I can't see what you ate", never "you ate nothing".
- **Safety comes first.** The red flags that exist stay as they are (chest pain with dizziness = get help now). Fainting, or dizziness that is strong
  or keeps coming back = stop and see a doctor, before any word about food. Never a diagnosis.
- **It follows up.** When they try it, the coach checks the next workouts and says honestly if it helped (History › Ideas already keeps this).

## What it is used for
- **Food Coach:** ideas that fit how they eat. Somebody with one big dinner gets one big dinner idea, not five small meals; what is left today is
  planned into the meals they really have.
- **Fill My Macros:** the same number of meals, at their own hours, the usual size each.
- **Check-ins:** the evening protein line waits for somebody who always catches up at dinner.
- **Supplements:** a card offers the real time as the new usual time (Apply / Undo). Never changed by itself.
- **Portions:** foods they always correct by hand start from their own amount.
- **Athlete Profile:** at most three new lines ("You eat most of your carbs in the evening"), each with Not Right.
- **Both coaches:** Meal Rhythm becomes something they can open in the Athlete Tree, under Food, with the supplement times under Supplements.

## Steps (each its own pull request, tested and merged before the next)
1. **The recorder.** First, because it can only learn from the day it starts.
2. **How they eat**, from the days already logged, plus one owner for "what is a meal".
3. **Supplement times.**
4. **The app uses them:** Food Coach, Fill My Macros, check-ins, supplement time card, portions, profile lines, Athlete Tree.
5. **The coaches connect it** (Part 4): the words that open food data in both coaches, the answer rules, safety first, follow-up.
6. **Silent tests:** does the meal pattern go with better workouts (carbs before training, protein spread)? Same honest rule as the food and
   sleep links that exist: enough checks on both sides and a clear gap, else it says nothing. A link, never a cause.

## Notes for building
- Owners: new `js/meal-log.js` (the recorder, next to `js/workout-log.js`), `js/athlete/mealflow.js` (how they eat + supplement times, read-only, saves nothing; next to `js/athlete/flow.js`).
- One door for food: `saveLog()` (js/wire/03-fridge-today.js). Compare with the save before, like `WorkoutLog.sync()`; only HOW it was added must be
  told. Supplements: `setTakes()`, plus `logSupplement` in js/athlete/actions.js and the workout screen's tick in js/wire/04-gym.js, which save
  by themselves today.
- Undo, the late-night "which day?" bubble (`LateDay`) and imports must not read as corrections by the person.
- Saved-data change: a few bytes on the entry (real log time, how, corrected), synced and in backups; the longer history stays on the device in
  `Store.big` with a limit. Failing cases in `tools/store-test.js` first; old app versions and old backups must still read the diary.
- "What is a meal" moves to one function; `know.js`, `usage.js`, `charts.js` read it and their answers must stay identical.
- Tests: recorder (each way of adding, edit, delete, undo, move, import), rhythm (made-up people: one big meal, even, grazing, night shift, all
  logged at 23:00), logging speed.
- Part 4: the topic list `R` in `js/athlete/tree-open.js` (how they feel → `today`, `diary:<day>`, `fueling`, `foodhabits`, the new Meal Rhythm branch) within the
  request limits; `js/athlete/guard.js` / `persona.js` for the answer rules. Tests: fixed questions in three ways of writing, for both coaches,
  incl. one where food is NOT the reason and one red flag.

## Tracker
(each step: what was built, PR, what was skipped and why)
- **Step 1 · The recorder: done.** `js/meal-log.js`. A small note on each new food and supplement tick (about 30 letters), the long history on the phone only (90 days). Older foods are untouched.
- **Step 2 · How they eat: done.** `js/athlete/mealflow.js` and one owner for "what is a meal". Nothing shows it yet; only the profile file (Settings) carries it.
  The starting limits were tried on pretend people only: there is no real diary in the project. The profile file shows the numbers, so they can be checked against the owner's own.
  Not changed: the coaches' protein-by-meal chart keeps its fixed hours (breakfast before 11:00 …), which is another question than "which foods belong to one meal".
- **Step 3 · Supplement times: done.** `MealFlow.supps()`. The pre / post-workout pills on the live workout page kept a tick of their own, which the Supplements page never saw;
  they are now the same tick (a tick made there before stays as it was saved).
- **Step 4 · The app uses them: done.** Fill My Macros plans into the meals they really have; the evening protein line waits until after the dinner of somebody who always catches up there;
  the supplement time card (Apply / Undo, once per set time); a saved meal that ended at the same other amount three times in a row starts from that amount; up to three lines on the Athlete
  Profile with Not Right; Meal Rhythm in the Athlete Tree under Food, supplement times under Supplements.
  Portions: single foods already started from the last amount, so only saved meals and recipe servings needed it.
- **Step 5 · The coaches connect it: done.** Words about how they feel or perform (English, Greek, Greeklish) open how they eat, that day, sleep, recovery and supplements in both coaches;
  mid-workout the coach sees what came before this workout. The answer rules are in the shared voice; the red flags stand as they were, before any word about food. One small thing to try is a card;
  the app looks at the next workouts and asks once how it went. Tests use fixed questions and check what the coach is given and told; real AI answers were not judged here (no key in this session).
- **Step 6 · Silent tests: done.** Carbs in the 3 hours before training, and protein in three or more meals the day before, against the coach's weight suggestions they then reached. Stricter than the
  food and sleep tests: 8+ checks a side from at least 5 different days, a gap of 25 points, and over the noise. On pretend people with no link it claimed one for 8 of 120; a big one it found for 115 of 120.
  Until it is sure nothing is said; then only the coaches hear it, as a link and never a cause.
