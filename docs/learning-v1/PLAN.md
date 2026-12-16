# Learning 1.0: the app learns the user quietly, and checks itself

Owner, 16 Dec 2026 (in chat, verbatim):

> "Can you do a check on the systems in the app, how they're interlinked, and give this a rating out of 10 for credibility, flexibility of
> learning the user, and usefulness."

> "We need to keep everything mostly under wraps and not in the face of the user. The experience needs to be a workout tracker and a food
> tracker that can help him out daily without interfering with or asking too many questions that are uncalled for. So maybe, for example, the
> soreness part, give the gym coach the ability to have a graph that he can notify the user for the soreness of a specific muscle that has
> exceeded his normal volume. Like if he's done more volume, so he can ask the user to rate the soreness of that muscle through the chat box
> as a notification, basically, in the app, and that applies to the actual learning curve and everything, you know."

> "Start the whole update, split it into batches, merge each batch, fix its conflicts, and then move to the next batch, okay, until
> everything is done."

## Honest scores (16 Dec 2026, no sugarcoating)

| | Before (honest) | Realistic after this plan | What closes the last gap |
|---|---|---|---|
| Credibility | 7.5 | 8.5 | 3-5 beta testers sharing profiler exports for 2-3 months |
| Learning the user | 6 | 7 - 7.5 | watch / phone health data (on hold) + ~3 months of use |
| Usefulness | 8 (Petros) / 6.5 (new user, no key) | 8.5 / 7 | the app's own AI server (on hold) + faster logging |

Truths to keep in mind while building:
1. Soreness and real strength recovery often disagree (research). The soreness check-in decides WHEN to ask; the answer counts for
   little. What the user actually lifts is the main evidence.
2. The base recovery model stays a rule of thumb (48 h big / 36 h small heads + per set). Personal correction sits on top.
3. Strength from day to day swings ~5 %. Learning needs many sessions; sliding confidence shows something sooner, not something truer.
   The "how sure" label must stay honest.
4. Sleep and stress are invisible without a watch: a hard ceiling on learning.
5. The AI coaches can still be wrong; the exam catches known kinds of mistakes only.
6. Complexity: every step adds parts. Learning is recomputed from records, never stored as a second truth.

## Rules (all batches)
- A tracker first. No pop-ups, no phone notifications. At most ONE question about the user a day across both coaches (the existing
  check-in limit), never the same twice, ignoring is always fine.
- Coaches only suggest; Apply / Undo stay. Nothing old is rewritten; old backups still import.
- RECOVERY+ stays the one owner of recovery numbers. Rank, streak, achievements, food logging and the live workout screen are untouched.
- On hold until Petros says yes: watch / phone health data, the app's own AI server (both on the Planned list in contracts.md).

## Batches (one PR each, merged in order)

### Batch 1 · Notes safety (Athlete OS memory)
1. Adding a note from a coach answer stays quiet.
2. Replace / forget / mark healed: done at once (with an Undo line) only when the user's own message says it; when the AI is guessing, a
   small card asks first (Yes / Keep It). Until then the old note stays.
3. Injuries are closed only from the user's own words or a Yes.
4. Each decision goes in the memory ledger.

### Batch 2 · Recovery measured properly + silent scorecard + soreness check-in
5. Expected vs actual: every repeat of an exercise (24 h-10 days apart) compares the expected performance (from the model's leftover
   fatigue) with the real best set: both directions, any gap.
6. Like with like: similar reps (within ±3), similar place in the workout; logged RIR used; an odd day counts for less.
7. "Which exercises tire you more" uses the same method.
8. Scorecard (Athlete OS, new saved record): checkable predictions (recovery / expected performance, next-weight suggestion,
   maintenance, goal date) written down quietly and scored when the answer arrives. Grows from the profiler's forecast journal.
   Shown only in Settings › AI and the profiler export.
9. Soreness check-in (Gym Coach check-in): a muscle got ~1.5x its usual hard sets (needs 4+ past sessions of it) or came back after
   10+ days off → the next day a dot on the Gym Coach; in the chat one line, an 8-week sets graph, the slider. Gone at day end. Same
   muscle at most once per 14 days, rarer as the app gets surer. Counts in the one-question-a-day limit.
10. The answer feeds: RECOVERY+ learning (small weight), the next workout check (1-2 days, exists), the recovery history, and
    "how much extra work you handle" per muscle.
11. The Gym Coach reads that tolerance when it builds workouts or adds sets.

### Batch 3 · Learning that starts fast and settles
12. Sliding confidence: start from the age / experience average; each piece of evidence moves it a little (no "3 comparisons" wall).
    Per-exercise learning too.
13. A how-sure label (Still Learning / Fairly Sure / Sure): small text only where a number already shows; given to the coaches.
14. Same for maintenance calories.
15. Progression speed per lift (GymIntel): how fast this user really adds weight / reps per exercise; scored by the scorecard.

### Batch 4 · Food days + learning from choices
16. Likely-incomplete days spotted silently; out of maintenance and averages; partial days still count for food habits.
17. "Was yesterday complete?" only when the app cannot tell.
18. Maintenance as a range that narrows; the target-change check-in only when the range is narrow enough.
19. Apply / Undo / dismiss per suggestion kind → the coaches offer less of what is refused, more of what is accepted.

### Batch 5 · Settings-only tools + the weekly review
20. Real coach exam in Settings › AI (the user starts it; ~30 fixed questions + every correction in Corrections For Review).
21. Guided free AI key setup in Settings › AI.
22. Better offline coach answers from what the app learned.
23. The Monday weekly review gains at most 3 "what I learned" lines and at most one feature hint.

### Batch 6 · One Athlete Picture
24. One daily builder: facts with source, how sure, date; corrections win.
25. What AI Knows, habits, the Athlete Profile learned half and What Your Coach Thinks Of You read it.
26. "What changed this week" = this week's picture vs last week's → item 23.
27. The coaches' fact sheet from it. The answer checker flags a coach that sounds certain when the app is not.
28. Optional, last: food ↔ training links learned only from the scorecard, said only when sure.

## The loop
What the user does → RECOVERY+ / Gym Coach brain estimate → scorecard writes it down → the answer arrives, it is scored → learning moves
the personal numbers and the confidence → one Athlete Picture → coaches suggest at the right firmness, ≤ 1 question a day → Apply /
ignore / soreness answer → back to the start.

## Tracker
(each batch: what was built, PR, what was skipped and why)
- **Batch 1 · Notes safety: done** (PR #330, merged 16 Dec 2026). `AthleteMemory.accept(…, { said })` + `userSaid()`; Yes / Keep It card
  `AthleteActions.memAsk()`. 12 tests in athlete-test.
- **Batch 2 · Recovery measured + scorecard + soreness check-in: done.** Items 5-11.
  - 5-7: `RecoveryCore.pairEvidence()` (expected vs actual, like with like, RIR, odd days 0.5); `calibrate()` / `exerciseFactors()` use it;
    soreness ratings now count half. The old test data mixed bench and fly blocks in time; the new model rightly saw fly's chest fatigue,
    so the test data was separated (the rule did not change to fit the test).
  - 8: `AthleteScore` (next-weight suggestions, Store.big `score:w`, device only) + `RecoveryPlus.score()`; Settings › AI › How Right The
    App Has Been; Beta profiler `scorecard`. Maintenance and goal-date predictions come with batches 3-4 (they need the range first).
  - 9-11: check-in `sorevol` (graph `musclesets` + slider, one question a day, 14 / 28 days per group), `profile.checkins.sore`;
    `volumeTolerance()` → `snapshot().personal.tolerance` → one line in the coaches' recovery fact sheet.
- **Batch 2 merged** (PR #331, 16 Dec 2026).
- **Batch 3 · Sliding confidence + how sure + progression speed: done.** Items 12-15.
  - 12: `calibrate()` / `exerciseFactors()` blend in step by step (`c = tell ÷ 3`), the age / experience start fades out; tests changed
    from "one comparison never changes anything" to "one comparison only nudges" (the owner's no-wall decision, not a test fit).
  - 13: `RecoveryCore.sureOf()`; small "Still Learning You / Fairly Sure / Sure" under each recovery tile's hours; coaches get it.
  - 14: `AthleteState.maintenance()` → `lo` / `hi` / `sure`; coaches get the range. (The targets check-in using the range: batch 4.)
  - 15: `AthleteScore.forEx()` → `GymIntel.progression()` goes up more carefully after 2 missed increases, a little sooner after 3 reached.
- **Batch 3 merged** (PR #333, 16 Dec 2026).
- **Batch 4 · Food days + learning from choices: done.** Items 16-19. Nothing new saved.
  - 16-17: `dayStatus()` reads days against the person's own usual full day (`usualDay()`) and the time of their last entry; clear
    half-logged days are left out quietly; `dayDoubt()` → "Was that everything?" only when unclear. Food habits still use every day.
  - 18: the target-change check-in waits for a narrow maintenance range and a change bigger than its doubt.
  - 19: Undo counts as no; `AthleteMemory.taste()` (likes / rarely) told to the coaches; a check-in kind turned down twice in 3 weeks
    rests 2 weeks.
- **Batch 4 merged** (PR #334, 16 Dec 2026).
- **Batch 5 · Settings-only tools + the weekly review: done.** Items 20-23.
  - 20: `CoachExam` (js/athlete/exam.js) in Settings › AI › Test The Coaches: up to 30 questions from the user's records + food corrections,
    plain-code checks, nothing remembered or saved; result on screen with a "What Went Wrong" fold.
  - 21: guided free key: Settings › AI opens on Gemini with the steps when there is no key; a pasted key is tested at once; a coach's
    no-key line offers Set Up Free AI; a free-tier note (Google may use what is sent; checked from memory of Google's terms, not online).
  - 22: answers with no AI: `CoachThinks.answer()` (About You conclusions) in both coaches; recovery questions from RECOVERY+.
  - 23: Monday review: up to 3 "What I Learned About You" lines (new or changed since the last review) + at most one tip, each once.
    Saved: `profile.checkins.wk`, `profile.checkins.hints` (store-test first).
- **Batch 5 merged** (PR #335, 16 Dec 2026).
- **Batch 6 · One Athlete Picture: done.** Items 24-28. Nothing new saved (the Monday review's existing `profile.checkins.wk` also keeps
  how sure each picture fact was).
  - 24: `AthletePicture` (js/athlete/picture.js) joins the facts with source, how sure and date; corrections win; Not Right drops a fact.
  - 25: `AthleteProfile.learned()` takes how sure from the picture, so About You, the Athlete Profile and the coaches agree. The old
    What AI Knows notes stay as they were (a fallback; not rebuilt, to keep old backups safe).
  - 26: the Monday review adds "Now sure of…" lines when a fact moves to sure since the last review (the first review only writes it down).
  - 27: the coaches' learned part adds how right the app's own numbers have been; `AthleteGuard.certain()` adds one note when a coach
    sounds certain about maintenance or recovery speed while the app is still learning.
  - 28: `AthleteScore.foodLink()`: only from checked weight suggestions after complete food days; 8+ checks each side and a 25-point gap;
    worded "a link, not a cause".
