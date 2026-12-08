# Coaches 3.0 — natural coaches + the app learns the user

Owner's words: `OWNER_NOTES.md` (immutable). This file is the work list, done **in order, one step per branch**, each step tested
(`node tools/check.js --boot --strict`) before the next. Tick a box only with evidence. Builds on Coaches 2.0 (`docs/coaches-v2/`).

## Rules for every step
- Everything in the Coaches 2.0 rules still holds: the AI never writes saved data, every change is a Discard / Apply card with Undo,
  allergies strict, RECOVERY+ the only recovery owner, Store / Phone / AI only, strings EN + GR, Title Case, no emoji.
- Saved-data changes: failing case in `tools/store-test.js` first, additive only, old backups still import.
- Owner decisions: **no outside-activity question** (running, football … are not this app's business; activity comes from what the
  user sets in the app). **Stress is background only** (never shown as a number to the user). **Watch / Health link is its own
  project** (contracts.md › Planned): here we only prepare the slots it will fill.

## Part A — Coaches that talk like people (first: the owner's biggest pain)
Finding (2026-12-08): both coaches run a chain of phone word-rules BEFORE the AI sees a message (Food Coach: quick answers,
corrections, edit reader, remembered phrases, takeaway card, dish detection; Gym Coach: instruction reader, injury reader). A follow-up
like "make that two" or "no, the other one" is often caught by a rule that does not know the conversation, so the answer is robotic
or an error. The AI answer is also forced into a strict form; when the model writes it slightly differently it becomes an error.

- [x] **A1 · "I Didn't Catch That" + Repeat.** Every coach failure (except no key / daily cap / offline, which need a different action)
      shows "I didn't catch that, can you repeat?" with a **Repeat** button that resends the same question (with any photo). EN + GR.
      Repeat already exists (`coach.js` › `retry()`); this step changes the words, makes it cover every failure path, and logs the
      real reason for the Beta profiler.
- [x] **A2 · AI first, word-rules as backup.** When the AI is available, the message goes to the AI with the whole conversation;
      the phone rules run only offline / without a key, or as a fast path for exact, unambiguous cases (a number change on the list on
      screen). The phone reader may still pre-read numbers and foods and hand them to the AI as hints, never decide alone.
- [x] **A3 · Forgiving answers.** If the model's answer is not in the exact form, salvage what is usable (the text reply at least)
      instead of an error; one quiet second try only when nothing is usable.
- [x] **A4 · Conversation memory.** The last messages AND what each card was (foods on it, exercise it named, what was applied) go
      into the prompt, so "that", "the second one", "no, the other" resolve. Test set: follow-up questions in `tools/coach-eval.js`.
- [x] **A5 · Greek, English and Greeklish.** Both coaches understand Greek, English, Greeklish (Greek in Latin letters, e.g.
      "efaga 2 avga") and mixed messages, and answer in the app language. Plus a list of Greek and English food brands and places the
      coaches recognise (owner: both, message 4).
- [x] **A6 · Freedom inside each coach's area.**
      Food Coach: food, macros, eating for recovery, sleep. Gym Coach: the live workout, workouts and plans, exercises, form,
      recovery. Sleep and recovery questions can be answered by either (each from its own angle); the hand-off stays for clearly other
      questions. Fewer "I can't" answers, fewer fixed templates.
- [x] **A7 · "Which exercise do you mean?"** When the user describes an exercise (e.g. a lat pullover described in words), the Gym
      Coach shows the **several closest exercises** as cards (name + moving picture) and asks **one question** underneath; each answer
      narrows the list; at 1–3 left each card has **Watch Form**. Uses the form pictures we have now (`openDemo`); Blender form
      videos replace them automatically when delivered (reminder in `docs/blender-manifest.md`).
- [x] **A8 · The offline coach that learns from the real one** (owner, message 4). Every good AI answer is kept in a local answer
      library on the phone (per coach, EN + GR). Offline, the coach answers from it: the closest past question that fits. Online, when
      a past answer is a confident match AND does not depend on today's numbers, it answers from the library and saves the AI call
      (labelled "From Memory", with an **Ask The Coach** button for a fresh answer). Answers that depend on live data ("how much protein
      is left today", "what weight next set") are never reused as text: only their shape is, with the numbers filled in fresh from the
      app. Allergies / avoided foods are re-checked on every reused answer; an answer you Repeat, correct or dislike is dropped. It is a
      smart memory, not a real AI on the phone (an on-device model means a 1–2 GB download and is slow on phones; revisit later).
      **Owner, message 7: a smart memory, not a "dumb AI" — and not only for chat answers.** The same memory serves Athlete OS for
      every part of the app, mostly the user profile: what the coaches learned about the user (B2–B5), RECOVERY+ readings, past
      answers — one shared, dated store that Athlete OS hands to each part that needs it (built on `AthleteMemory`, no second owner).
      Builds on what exists: keyword-answer cache (`kw:`), remembered foods (`logPhr`), `GymIntel.offline`. Comes after A1–A7 so it
      learns from good answers, not robotic ones.
- [x] **A9 · More pictures in the answers** (owner, message 6). Both coaches may use more of the app's own visual pieces when they make
      an answer easier: more chart kinds (compare two lifts / two weeks, goal progress bars, a timeline of weight with targets, macros
      today vs target, sets per muscle vs a good range), small tables, step-by-step cards (form cues, a meal plan day), exercise
      comparison cards (with A7), tappable answer buttons for a question the coach asks, and a body figure with muscles highlighted. Same
      rule as today: the AI only picks WHICH piece and WHAT to show; the app draws it from its own records, so numbers are never
      invented, and missing data means no picture. Several pieces per answer, placed between paragraphs.

## Part B — The app learns the user (from message 2; order agreed)
- [x] **B1 · Missing days + trend weight.** An unlogged or half-logged day is "unknown", never "ate nothing" (ask "Was yesterday
      complete?"). A smoothed trend weight is used for every decision; the coach can explain day-to-day water swings.
- [x] **B2 · Real maintenance + auto target updates + age.** From complete days and trend weight, work out real maintenance; every
      ~2 weeks the Food Coach offers a target change as an Apply card. Ask age once (saved-data change, test first). No outside
      activity question.
- [x] **B3 · Did the advice work? + don't repeat rejected advice.** Follow what happened after an applied card (next sessions of
      that lift, next days' macros, weight trend) and feed it back; advice turned down ~3 times rests for a while.
- [x] **B4 · "What Your Coach Thinks Of You"** — placement (owner, message 9, replaces "in Progress"): it belongs in the Food Library
      tab, which will become the general "your database" tab (your foods, what the coaches think of you, …), and later takes the place
      of the Fridge tab when Fridge / Shopping are removed. For now: its own page in the Food Library hub's page carousel, built as a
      self-contained section so it can move later; a quiet page the user opens, never pushed. Do NOT remove Fridge / Shopping here.
      Content: recovery speed, real training days, hard days, real
      maintenance, best rep ranges … each line correctable or removable ("Forget This"), plus the "how well do I know you" meter.
- [x] **B5 · Training habits.** Exercises you always swap / skip stop being suggested; best rep range per exercise; real training
      days vs planned → realistic plan; personal recovery speed (from RECOVERY+ vs how you actually lifted, bounded); lighter-week
      detector as an Apply card.
- [x] **B6 · Goal timeline + monthly report + right-time nudges.** "At this pace you reach X around <date>" (honest when too fast /
      slow); a monthly look back with one focus; check-ins at the hours you usually eat / train.
- [x] **B7 · Cycle tracking (optional, private, off by default).** Explains weight swings and adjusts how hard the coaches push on
      some days. Women only by choice; never shown to anyone else; in backups. Needs its own short design pass with the owner.
- [x] **B8 · Sleep + background stress, ready for the watch.** Sleep already has a slot (`evaluateSleepSupport`, decision D14);
      add a stress slot used quietly (how hard to push, tone), never shown as a number. Filled later by the watch project.

## Part C — extra ideas the owner approved (message 8), built after Part B
**Guiding rule (owner, message 8): everything works in the background.** The user just talks to the coaches; they use what they know to
help, and never parade the profile ("according to your profile…", "I've noticed you…" lists). Personal facts come up only when they
answer what was asked.
- [x] **C1 · Follow-ups.** Open topics the user mentioned (a sore knee, a hard week) are picked up naturally at the first chat of the day.
- [x] **C2 · Short comments after things happen.** After a finished workout or a logged meal: one short useful line (a best lift, a
      protein gap + a fix). Counts as that coach's one check-in for the day; never nagging.
- [x] **C3 · Reads how you sound.** "Tired / stressed / rough day" → less humour, less push; feeds the background stress signal (B8).
- [x] **C4 · "Why?" on suggestion cards.** Shows the records the advice used.
- [x] **C5 · One plan for the day shared by both coaches** (tomorrow is leg day → more carbs tonight).
- [x] **C6 · Athlete timeline = the memory of the athlete.** One dated history of everything that matters: workouts and PRs,
      progress, diet changes, phases, injuries and healing, target changes, weight. Every part (coaches, Athlete OS, profile) reads
      from it. Built on the existing records + `AthleteMemory` (no second owner of data that already has one).
- [x] **C7 · Phases (bulk / cut / maintenance) with dates**, background information for the coaches; a review check-in when one runs long.
- [x] **C8 · Fatigue over weeks** (RECOVERY+): weeks of hard training add up even when each muscle looks fine; feeds the Gym Coach's
      lighter-week (deload) recommendation (B5).
- [x] **C9 · Which exercises tire you most** (RECOVERY+, bounded personal factor per exercise).
- [x] **C10 · Experience level from history** (beginner / intermediate / advanced) → how fast weights go up.
- [x] **C11 · Equipment you have**, learned from what you log → no suggestions for machines you don't use.
- [x] **C12 · Food preferences** (likes, dislikes, Greek dishes, time to cook) → meal ideas that fit.
- [x] **C13 · Strength goals**, only when the user states one in a coach chat ("100 kg bench by summer"), then tracked with an
      honest timeline.
- Not wanted: one readiness word a day (Go / Easy / Rest); week forecast in the planner.

## Part D — background-first ideas the owner approved (messages 9–10), built after Part C
- [x] **D1 · Use it, don't announce it.** Prompt rule for both coaches: never "according to your profile" / "I've noticed you…";
      advice simply fits. A coach-eval case checks it.
- [x] **D2 · One question at a time, only when it matters.** When a profile fact is unknown and matters to the current answer, the
      coach may ask once inside the normal chat; at most one such question per day across both coaches.
- [x] **D3 · Personal words.** "My usual shake", "the big salad" → learned from what the user logged after saying it; used for logging.
- [x] **D4 · Sensitive things stay quiet.** Weight, injuries, cycle are never raised unprompted in casual chat and never appear in
      anything shared (Social Hub).
- [x] **D5 · Old facts fade.** Older memories weigh less in prompts; healed injuries move to the timeline (C6), not active notes.
- [x] **D6 · The profile helps outside the chat.** Usual portions, weights and meal times pre-filled around the app (reuse existing
      `usuals` / last-used values; no new owner of that data).
- [x] **D7 · Answer length you like.** Learned per coach from reactions (asks for more detail / says "too long"), extending the
      Coaches 2.0 analysis-depth memory to both coaches.

## Open questions for the owner
1. ~~Greeklish or a brand list?~~ Both (message 4).
2. Cycle tracking (B7): a short design talk before building (what to ask, what it changes).

## Progress log
- A1 done (2026-12-08): every failed coach answer (Food Coach, Gym Coach, chat, keyword answers, dish answers) says "I didn't catch that,
  can you repeat?" (EN + GR) with a **Repeat** button that sends the same question again (photo too). Kept their own words, because
  Repeat cannot fix them: no key / wrong key, no model, today's limit, the key's quota, a provider that can't do it, a request the
  provider refused, offline. Tests: coach-chat-e2e (+1), coach-actions-e2e (offline case updated). `check.js --boot --strict`: all pass
  except foodqty-e2e "320" once (known flaky, TRACKER coaches-v2 notes; passes 2/2 alone).

- A2 done (2026-12-08). With the AI there, these now go to the AI together with the whole chat instead of a phone rule:
  Food Coach — a change to a logged food that names no food in the log ("delete it", "the pizza" when none is logged); a remembered
  message reused only when the message itself names its foods (never "yes", "same", "that one"); the takeaway tick card only for a
  short message that just names the dish (not a question or a reply); a correction to the list on screen that could mean more than
  one food. Gym Coach (live) — "which exercise?" and "couldn't find that exercise" are left to the AI. Kept on the phone (exact, no
  token cost): "how much protein today / was that", thanks / hello, a change that names a food or exercise (still a Discard / Apply
  card, its "which one?" buttons and "that number is not possible" answers). When the AI then fails, the phone's reading is used after
  all (Food Coach edits, Gym Coach instructions); otherwise A1's Repeat. Tests: gym-coach-test (+4), coach-actions-e2e (+2, 1 updated),
  food-coach-e2e (+1).

- A3 done (2026-12-08). An AI answer in a slightly wrong form is no longer an error: JSON after other text, extra commas, and an
  answer cut off half way keep their usable part (a half-written name or number is dropped, a half-written reply is kept with "…"). A
  coach answer in plain words (no JSON) is shown as the reply; the Food Coach still reads foods from the message itself when it has
  amounts. No extra request. Tests: check.js AI provider (+6), food-coach-e2e (+2).

- A4 done (2026-12-08). Found and fixed an old bug: a misplaced code comment meant the coaches never saw any card from earlier in the
  chat (food lists, Apply cards, workouts), and long messages were never shortened. Now every card goes into the chat the coach reads
  in words: food lists numbered with amounts and whether they were added, Apply cards with what happened (Applied / Discarded /
  Undone). "The second one", "no, the other", "that" now have something to point at. Tests: coach-actions-e2e (+1).

- A5 done (2026-12-08). Both coaches are told the user may write English, Greek, Greeklish (any spelling) or a mix, with Greek and
  gym slang, and never to correct spelling. A list of ~70 Greek and international food brands (Fage, Delta, Kri Kri, Barba Stathis,
  Lacta, Myprotein, Barebells …) is recognised in any spelling; when a message names one, the Food Coach is told what that brand makes
  so it estimates the right product (a hint, never a nutrition value). Brand list: `FOOD_BRANDS` in js/data/portions.js (add more
  there). Tests: food-coach-test (+9).

- A6 done (2026-12-08). Each coach is told its whole area and to answer it fully and freely, without refusing, sending the user
  elsewhere or stock phrases. Food Coach: macros, diet, eating and drinking for recovery, sleep, supplements, hydration, energy and
  cravings. Gym Coach: the running workout, workouts and plans, exercises, form, equipment, progress, recovery and rest, sleep for
  training, warm-ups, avoiding injury. Sleep and recovery belong to both (never handed over). Also fixed a slip from A5: the kitchen
  AI (Fridge) had lost its "never shame food choices" line; a test now guards it. Tests: athlete-test (+2).

- A7 done (2026-12-08). When you describe an exercise and the Gym Coach isn't sure which one you mean, it shows up to 5 close matches
  as tiles (picture of the muscles + name), its one question UNDER them, and the answers as buttons. Tapping an answer sends it as your
  message, so the next answer narrows the list. At 1-3 left each tile has Watch Form (the moving form pictures for now; the Blender
  form videos show there by themselves once delivered) and Exercise Info. Made-up names are dropped. Tests: gym-coach-test (+5),
  coach-chat-e2e (+3, real browser: tiles, tap to narrow, Watch Form opens). Gym Coach prompt budget in the test raised from 11,000
  to 12,500 letters (~1.8× the old prompt; the owner allows 2-3×).

- A8 done (2026-12-08). The answer memory: every coach answer the AI marks as general (the same advice on any day) is kept on the
  phone with its question. It answers again with "From Memory" + Ask The Coach: offline (closest past question), when the AI fails
  (before "I didn't catch that"), and online for a clear question asked almost word for word before (no request). Never for questions
  about today / now / what is left; never an answer naming an allergy or avoided food (checked every time); Ask The Coach drops that
  past answer and gets a fresh one; Reset What AI Knows clears it. Built inside `AthleteMemory` (the one memory owner; the profile,
  timeline and learned facts of Parts B–D go there too, per owner message 7). Not in backups (rebuilt by use). Tests: athlete-test
  (+11), coach-chat-e2e (+4, real browser incl. offline).

- A9 done (2026-12-08). New pieces the coaches can add to an answer (up to three per answer, between paragraphs with [[chart]]):
  two lifts compared on one chart (with each one's change), this week next to last week as a small table, progress bars toward
  today's calorie / protein targets and the week's planned workouts, an exercise's recent sessions as a table, two or three
  exercises side by side (picture, main muscle, Watch Form), the coach's own numbered steps (form cues, a day's meals), and a faint
  10-20 "good range" band on the weekly sets chart. Tappable answer buttons: when the coach asks a question with clear choices it may
  add 2-4 answers; a tap sends it as your reply and the buttons go. All numbers come from the app's records (the AI only picks the
  piece). Not built: a weight timeline with a goal weight, because the app has no goal weight yet (the weight chart stays as it is);
  the body figure with muscles highlighted already existed (`body`, `muscles`). Tests: coach-charts-e2e (+5, real browser).

- B1 done (2026-12-08). A day's food log is now "complete", "looks half-logged" or "unknown", never "ate little": a day well under its
  calorie target (under 55%, or under 1,000 kcal with no target) that nobody confirmed is left out of the averages the coaches learn
  from, and the coach is told it is unknown. The next morning the Food Coach asks once "Was that everything you ate?" with
  No, I Missed Some / Yes, That Was All (its one check-in of the day; the answer is saved in the profile, in backups). A smoothed trend
  weight (a daily moving average) is what the coaches use for decisions; they are told day-to-day swings are mostly water. The "weight
  flat on a cut / bulk" check-in now looks at the trend. Also fixed: check-in cards had no id, so their Ask / Dismiss buttons did
  nothing. Tests: athlete-test (+14), store-test (+5), coach-charts-e2e (+2, real browser).

- B2 done (2026-12-08). Real maintenance = the average of the complete days in the last 4 weeks plus what the weight trend did (a
  straight line through the weigh-ins; 7,700 kcal per kg). Needs 10 complete days and 2 weeks of weigh-ins, otherwise unknown. The
  coaches know it. About every 2 weeks (never within 2 weeks of a target change), when the targets are 150+ kcal off what the goal
  needs (bulk +250, recomp 0, cut −450 a day vs maintenance), the Food Coach's check-in offers the change: Show Me puts the usual New
  Daily Targets card (Apply / Discard, Undo) in the chat; at most 400 kcal at a time, carbs take the change. The age is asked once
  (after 5 logged days; a number box, Skip never asks again), kept in the profile, editable in Settings › Your Body, and used by the
  target calculator (it assumed 25). Also fixed: a coach's target card skipped the targets' change history, so past days took the new
  targets. Tests: store-test (+3, written first), athlete-test (+13), coach-charts-e2e (+4, real browser).

- B3 done (2026-12-08). The coaches now see what happened after cards the user applied (last 60 days, not undone), read from the
  records: after a target change, how close they ate to the new target on complete days and what the weight trend did; a workout
  saved from a card, how often it was done since; a week plan from a card, planned vs done workouts a week. Advice turned down: a card
  kind discarded 3 times in 45 days (no Apply since) rests 21 days — it is quietly not offered and the coaches are told until when; a
  check-in kind dismissed 3 times in 60 days rests 30 days (answering a check-in is not a refusal). Tests: athlete-test (+13),
  store-test (+3; they passed from the start because the profile is carried whole — kept as coverage).

- B4 done (2026-12-08). A quiet page in the Food Library: pill "About You" (#knows), heading "What Your Coach Thinks Of You".
  "How Well I Know You" meter (the basics, weigh-ins, complete food days, workouts, what you told the coaches, days of chats), then
  one line per conclusion from the records, grouped Food / Body / Training: real maintenance, how often protein is reached, the
  weight trend pace, training days a week (vs the plan), usual training days, usual start time, the biggest session day. Each line
  has Not Right (Undo in the toast): hidden for 60 days and the coaches stop using it (they are told; a maintenance marked Not Right
  also stops the target-change check-in). Self-contained (`js/athlete/thinks.js`, its own view and clicks) so it can move to the
  future "your database" tab. Fridge / Shopping untouched. Recovery speed and best rep ranges come with B5. Also: the carousel-e2e
  pill order was already out of date on main (not in check.js); updated with the new pill. Tests: store-test (+3, the CoachThinks
  one written first), athlete-test (+8), coach-charts-e2e (+3, real browser).

- B5 done (2026-12-08). `AthleteState.habits()` (last 12 weeks of workouts, worked out once a day / per change): exercises of a saved
  workout left out in 2 of 3 sessions or more (3+ times) — a swap when another exercise for the same muscle group was done instead;
  the rep range (3-5 / 6-8 / 8-12 / 12-20) where the estimated max went up most, for the 5 most-done lifts; real vs planned days a
  week; a recovery label from the profiler's early retests (4+: went fine → "faster", mostly clearly worse → "slower"; a label only,
  RECOVERY+ numbers unchanged). The coaches get one quiet "Training habits" line (new context part `habits`); About You shows them
  under Training, each with Not Right (keys skip, swap, reps, recov). Lighter-week check-in (Gym Coach): 5 weeks in a row with 2+
  workouts each and 2 of the 3 most-done lifts below 95% of their 6-week best at their last session → Not Now / Show Me; Show Me puts
  the usual saved-workout Apply card (Undo) for "Lighter <most-used saved workout>", about 60% of the sets. No new saved data (the
  check-in uses the existing profile.checkins; Not Right the existing profile.thinksOff). Tests: athlete-test (+15),
  coach-charts-e2e (+2, real browser).

- B6 done (2026-12-08). Goal timeline: a goal weight the user tells a coach becomes an Apply card (`setGoalWeight`, Undo; {kg: 0}
  removes it) saved as profile.goalWeight { kg, at }. `AthleteState.goalEta()` turns it into a date from the trend weight and its pace,
  honest when it is not simple: already there (within 0.5 kg), moving away, flat, more than 2 years away (no date), or faster than is
  easy to keep (over 1% of body weight a week losing, 0.5% gaining). The coaches get one line (an estimate: "around", mention it only
  when it helps); About You shows it under Body ("At this pace you reach 75 kg around February 2027") with Not Right. Monthly look
  back: a check-in on the 1st-3rd of a month for each coach (last month needs 8+ logged food days / 4+ workouts) asking for a short
  look back and one thing to focus on; the AI answers from the records. Right-time nudge: when a check-in is waiting and it is about the
  hour the person usually eats (busiest logging hour, last 28 days) or starts training (the hour before; on a planned day when there is
  a plan), a quiet dot on that coach's pill (and bubble), once a day; opening the coach clears it. No sound, no phone notification.
  The weight chart is unchanged (no goal line yet). Tests: store-test (+5, written first: 2 failed before the code), athlete-test
  (+17), coach-charts-e2e (+4, real browser).

- B7 built (2026-12-08), PR left open for the owner to review (owner, message 10: "most conservative choices, every choice listed
  in the PR"). Settings › Body › Cycle Tracking, only when Female is picked, off by default: First Day of Last Period, Cycle Length,
  My Period Started Today, Delete Cycle Data (asks first). Saved as profile.cycle { on, starts (last 12), len }. `AthleteCycle.now()`:
  day of the cycle, phase 'period' (days 1-5) / 'before' (the last 7 days, and a late period) / 'mid'; nothing when off, not female,
  or more than 10 days past the expected next start. The coaches get one private line only on 'period' / 'before' days (water
  weight, energy; never mention it unless the user does); nothing on other days. The weight and target-change check-ins wait on
  those days. Never on About You or in a share. Tests: store-test (+5, written first), athlete-test (+12), coach-charts-e2e (+5).
  Also found and fixed separately (PR "events fix"): an Undo back to an earlier state did not reach the coaches' cached context.
- B8 done (2026-12-08). Sleep: the slot was already there (RECOVERY+ `evaluateSleepSupport`, filled by a future global
  `athleteSleepRecords`, decision D14) and already reaches the coaches through the recovery line. Stress: a new slot, a global
  `athleteStressRecords` for the watch project ([{ at, level 0-100, source }]); `AthleteState.stress()` keeps only "raised" /
  "usual" / "unknown" (raised = 2 of the last 3 days at least 15 above the person's own usual and 50+; needs 10 days to learn the
  usual), never a number. When raised the coaches get one background line: calm tone, no extra volume or harder plan, never name
  stress or a number unless the user does. Off switch ready: settings.recNoStress (device only; the Settings row comes with the
  watch). Nothing shown anywhere. Tests: athlete-test (+8).

- C1 done (2026-12-08). An open injury or a temporary note ("a hard week", travel) said on an earlier day is handed to the coach at
  the first chat message after it is due, with: pick up at most ONE, briefly and naturally, only if it fits; then let it go; never list
  them. Each topic once, then not again for 3 days (the day is kept with the note: `fu`, so a restart does not repeat it), for that
  coach's topic (a knee to the Gym Coach, "a hard week" to both), 2 at a time. Never outside a chat message. Lasting facts ("no
  mushrooms") are not follow-ups. Tests: store-test (+1, coverage), athlete-test (+7).

- C2 done (2026-12-08). Two new check-ins that comment on what just happened, each taking that coach's one check-in of the day (never
  more): Gym Coach — a workout finished today with a new best weight (or volume): "Nice session. New best on Bench Press: 102.5 kg × 5."
  with the strength chart; Food Coach — from 17:00, after 2+ things logged today, 30+ g of protein still to go (under 75% of the
  target): "About 70 g protein to go today. Your usual Chicken Breast has about 45 g." (a food they logged 2+ times in 4 weeks that
  covers at least half). These show the dot on the coach at once (a workout saved / a meal logged wakes the check), not only at the
  usual hour. Tests: athlete-test (+7), coach-charts-e2e (+2, real browser).

- C3 done (2026-12-08). Both coaches' instructions now say: when a message sounds tired, stressed, low or like a rough day, drop the
  jokes, keep it short and warm, push less (no extra sets, no harder plan, no strict food talk; a lighter option is fine), never
  point out that they sound tired, and add "mood": "low". That leaves a 1-day note (key mood:low, visible and deletable in What You
  Told the Coaches, never shown in the chat) which `AthleteState.stress()` reads as a background signal next to the watch (B8): both
  coaches go gentler for the day. Never a follow-up topic. Tests: athlete-test (+6).

- C4 done (2026-12-08). Every proposed card (from a chat or a check-in) has a small "Why?" fold under the coach's one line. It lists
  the records the advice rests on, read by plain code from the app's own data, never numbers from the AI: the diary entry for a food
  change; current targets, 14-day intake, latest weigh-in and 4-week change, workouts in 4 weeks for new targets; the current plan
  for a plan change; "what you said in this chat" for a style, soreness, goal weight or allergy; plus one line naming what the coach
  looked up for that answer (`AthleteActions.basis()`). It stays open while the card redraws. Nothing is saved.
  Tests: athlete-test (+6), soreness-e2e (+2, real browser).

- C5 done (2026-12-08). The schedule now knows what kind of session today and tomorrow are (legs / upper / full, and the saved
  workout's name). A new context part `dayplan`, right after Now, gives both coaches the SAME "Shared day plan" line, built by plain
  rules: training today → carbs before, protein after; trained today → protein and carbs in the next meal, no extra hard session;
  tomorrow a big leg / full-body day → more carbs at dinner tonight, and today easy on the legs (unless today is legs too); tomorrow
  rest → no carb loading. A small budget drops the part whole. New Food Coach check-in `carbtmr`: from 15:00, a leg / full-body day
  tomorrow and under 60% of today's carbs so far → one line about dinner (+ a question chip). Tests: athlete-test (+7).

- C6 done (2026-12-08). New `js/athlete/timeline.js` › `AthleteTimeline`: one dated history, newest first — workouts and new bests
  (sessions), weight (last weigh-in of each week), target and goal changes (`targets.hist`), the goal weight, injuries said and
  healed and lasting facts told to the coaches (`AthleteMemory`), muscle problem marks. Nothing is saved: every event is read from
  the record that owns it and cached until one of them changes. `list({ from, to, kinds })` and `summary(months)`. The coaches get a
  month-by-month line (context part `timeline`, 4 months) and a `timeline` tool for any dated detail. C7 (phases) and later
  About You read from it. Tests: athlete-test (+8).

- C7 done (2026-12-08). `AthleteTimeline.phases()`: bulk / cut / recomp periods with dates, from the goal kept in `targets.hist` and
  the goal now (a macro change inside a phase does not split it; a phase that began before the first recorded change says "at least
  since" the app's first record). The coaches get one background line in the goals part ("cut since …, 18 weeks; before that bulk
  for 24 weeks"). New Food Coach check-in `phase`: a cut of 16+ weeks or a bulk of 24+ weeks → one review line (keep going, a few
  weeks at maintenance, or change the goal) with the weight chart, again every 8 weeks. Recomp has no limit. Tests: athlete-test (+7).

- C8 done (2026-12-08). RECOVERY+ (the one owner) now also counts fatigue over weeks: `RecoveryCore.weeksLoad()` sums each rolling
  week's effective load (same per-set effort as recovery); 5+ hard weeks in a row (≥ 85 % of the personal median week) with no lighter
  week (< 60 %) = accumulating. Published in the snapshot as `weeksLoad`; muscle hours, groups, readiness and the snapshot id are
  unchanged. The Gym Coach's lighter-week check-in (B5) now also fires on it (its own words, "6 hard weeks in a row …"), and the
  coaches get one line when it builds. Tests: recovery-test (+5), athlete-test (+3).

- C9 done (2026-12-08). RECOVERY+ `exerciseFactors()`: a bounded personal factor per exercise (0.9–1.15, 3 telling pairs needed), from
  the same evidence as the group calibration but relative to it, so nothing is counted twice; group × exercise stays within the
  existing 0.85–1.2 bounds. A head's hours use the load-weighted factor of the exercises that trained it. The exercises that tire
  them more are published as `exerciseFatigue` and reach the coaches as one line ("Back squat +12% recovery time"). Tests:
  recovery-test (+5), athlete-test (+1).

- C10 done (2026-12-08). `AthleteState.experience()`: beginner / intermediate / advanced / unknown, from strength for body weight
  (best estimated 1RM of 90 days against the app's own TIER_STD standards, median over 2+ measured lifts) and calendar months with 4+
  workouts (12+ = at least intermediate). Never "beginner" without strength numbers (a lifter new to the app stays unknown). It sets
  how fast weights go up in `GymIntel.progression()`: a beginner goes up once the top set reaches the top of the range; advanced
  needs every set there and twice in a row (or room logged); intermediate / unknown as before. One line for the coaches (context
  part `experience`) and one on About You (key `exp`); Not Right turns it off everywhere. Tests: athlete-test (+8), gym-coach-test (+5).

- C11 done (2026-12-08). `GymIntel.equipment()`: the equipment types they use AND, for machines, the exact machines, from saved
  workouts + the last 180 days (at least the last 20 workouts). The exercise names a coach may use (`GymIntel.names()`, also the
  exerciseList tool) now offer machines one by one (one chest press logged no longer opens every machine); the workout brief names the
  machines and says to ask before suggesting another. About You shows "Equipment you use: …" (after 5 workouts, key `equip`);
  Not Right removes the filter. Tests: gym-coach-test (+5), athlete-test (+3).

- C12 done (2026-12-08). The foods eaten most and the suggestions skipped already came from `Know.food()`; likes, dislikes and
  cooking time said in a chat are coach notes. New `AthleteState.foodPrefs()` adds, from the last 60 days of the diary (10+ logged
  days): Greek dishes (a word list in Latin and Greek letters, accents ignored; 3+ days and 10%+ of days; "Greek yogurt" is not a
  dish) and how they cook (their saved meals on 30%+ of days = cooks their own; only single ready foods = quick). Context part
  `foodprefs` tells the coaches (and Fill My Macros, which reads the same sheet) to shape meal ideas to fit, never listing them back;
  About You shows both (keys `greek`, `cook`) with Not Right. Tests: athlete-test (+6).

- C13 done (2026-12-08). New Gym Coach action `setStrengthGoal` {exercise, kg, reps, by?}: only when the user states a goal in the
  chat; an Apply card (Undo; kg 0 removes). Saved additively in `profile.strengthGoals` (max 3; store-test case first: in backups,
  old backups import, damaged entries ignored). `AthleteState.strengthEta()`: an honest timeline from their own sessions (best
  estimated 1RM per session of the last 12 weeks, 3+ sessions over 2+ weeks; pace = least-squares slope per week): reached / on /
  behind / far / flat / unknown. The coaches get one line each ("…about 2027-04 at the current +0.9 kg a week (on track). Be honest
  about the timeline: progress usually slows near a goal; never promise a date."), About You shows it (key `sgoal`), the timeline
  has a `strengthGoal` event. Tests: store-test (+5), athlete-test (+11).

- D1 done (2026-12-08). Every coach's instructions (Food Coach, Gym Coach, the workout-start and live coaches) now carry one rule:
  use what you know, never announce it — no "according to your profile / data / history", "based on your logs", "I've noticed
  you…", "I know you…", no lists of what the app knows; a personal fact only when it answers what was asked. coach-eval: the rule is
  in every coach prompt, and the real-key score (now out of 6) marks down a reply that announces the profile (English and Greek).
- D2 done (2026-12-08). Both coaches may end a reply with ONE short question about the user when an unknown fact would really change
  the answer (equipment, cooking, when they can train), after giving their best answer; never what is already known, never in casual
  chat, never about weight or body unprompted. The answer says `"asks": "profile"` → `AthleteCheckins.markAsked()` writes the day to
  `profile.checkins.q` (additive, inside the profile; store-test case). Once a question was asked today (either coach, or the age
  card) the other coach is told to ask nothing more about the user and use sensible defaults; the age card waits for another day.
  Tests: athlete-test +5, store-test +4.
- D3 done (2026-12-08). Learning was already there: when they add a food after saying it, the Quick Log keeps their words for it
  (`logPhr` 'i:<words>' → that food and their amount; next time no guess, no AI estimate). New: `logQPersonal()` sends the AI the
  personal words found in the message ("my usual shake" = Protein Shake, usually 350 ml; never a word that is just the food's own
  name; longest first, at most 4), so it keeps each as ONE item with exactly that text and the app finds the food. No new saved data.
  Tests: food-coach-test +2.
- D4 done (2026-12-08). Every coach's instructions now say: body weight, injuries or pain and the menstrual cycle are never brought
  up unprompted in casual chat (greetings, small talk, jokes, praise, a question about something else); they are used silently where
  they change the advice and talked about only when the user raises them or asks about them. (D2's question rule already never asks
  about weight or body.) Social Hub: it already left out body weight (Refinements #8); a new check proves an open injury and the
  body weight never show there. The planned check-ins about an open injury / a flat weight stay (they are coaching, not small talk).
  Tests: coach-eval +1, ach-e2e +1.
- D5 done (2026-12-08). In the coaches' notes (context part `notes`), a lasting fact or preference told over 6 months ago is marked
  "said over 6 months / over a year ago: may have changed, weigh it less than recent notes and their records" and goes after the
  recent ones (the first left out past the 30-note cap). Never fading (safety): allergies, intolerances, coeliac, vegan / vegetarian,
  halal / kosher, diabetes (English and Greek words). Healed injuries were already out of the notes (in force = open only) and are in
  the timeline (C6) as "healed". Nothing is deleted or rewritten: the fading is only in what the AI reads. Tests: athlete-test +4.
- D6 done (2026-12-08). Already in place and reused (no new owner): usual foods first by time of day (`usuals()`), the last amount of
  each food / meal pre-filled everywhere (`lastEntryOf()`: Log Food rows, the amount sheet, Quick Log items without an amount), the
  Quick Log's remembered words with their amount (D3). New: adding to a PAST day used a fixed 13:00; now it is the time that food is
  usually eaten (`usualTimeOf()`: the middle time of its last 10 entries, 2+ needed; else 13:00) in Log Food, saved combos and the
  Quick Log (one time per message, from its first known food). Fixed on the way: a saved combo's + threw (`day` did not exist there)
  and added nothing. Read from the diary only, no new saved data. Tests: food-coach-test +2, logfood-e2e +2.
- D7 done (2026-12-08). A short reaction about answer length (12 words or fewer; "too long", "shorter please", "tl;dr", "keep it
  short" / "more detail", "go deeper", "in depth", "explain in more detail"; Greek "πιο σύντομα", "πολύ μεγάλο", "πιο αναλυτικά",
  "περισσότερες λεπτομέρειες"; "too long" about rest, sets or a workout does not count) becomes that coach's length preference: a
  preference note `pref:length:food` / `pref:length:gym` (the existing memory, visible and deletable in What You Told the Coaches;
  the newer reaction replaces the older). While that coach answers, its word limit is 0.6 × (shorter) or 1.8 × (more detail)
  (`Persona.words`), and the shared Coach rules say the preference counts only in its own section. This extends the Coaches 2.0
  "more detailed analysis" memory to both coaches. No new saved-data shape (a memory note like any other). Tests: athlete-test +5.

**Part D complete.**

## Reminders
- **Tab restructure (owner, message 9, later project, not part of this list):** Fridge and Shopping will be removed at some point; the
  Food Library tab becomes the general "your database" tab (your foods, what the coaches think of you, "Everything the app knows
  about me", …). Build B4 so it moves there easily.
- **"Everything the app knows about me"** (see / export / fix / delete what the app learned): owner wants it LATER — he has an idea
  where it goes. Do not build until he says where.
- Blender form videos: when delivered, they must also show in the Gym Coach's "Which exercise do you mean?" cards (A7) — listed in
  `docs/blender-manifest.md`.
