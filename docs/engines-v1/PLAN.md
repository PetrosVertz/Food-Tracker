# Engines 1.0: the fix plan, with the studies behind it

21 Dec 2026. Approved by the owner the same day, with every recommendation in section 6.

Status: Round 1 in progress (branch `engines-1.0`). What is done is ticked in section 10.

Owner (in chat, verbatim):

> "write all your fixes and analyze each one in detail, so you can make informed decisions and add suggestions. So if you think like a fix has can branch out into many more fixes, then do that as well."

> "Well, we can change rest. […] Muscle rest. Basically, that thing can be another, like, what drives recovery. Tell me, with through scientific studies, give me the three main reasons that recovery is driven by."

> "Yeah, first finish off with the studies so you have a clearer idea of recovery, what drives recovery, and then start doing your analysis on how to make these things way better and your fixes way better."

> "Yes, you can start, but first of all, I want you to tell me what three categories recovery insights will have."

---

## 1. The short version

- **Three things drive recovery: training load, food, sleep.** Rest days by themselves are not one of them, so "Muscle Rest" should become **Training Load**.
- I tried the number-based fixes on a **copy** of the app, with simulated lifters who do exactly what the app tells them.
- That changed my order. The worst weight problem is not the one I told you first: **a lifter who takes light weeks and follows the app gets weaker suggestions every month** (bench 122.5 kg down to 77.5 kg in 24 weeks). It moves to Round 1.
- One thing I had made sound worse than it is: switching rep range is a small fault, not a big one. It moves down.
- 22 fixes in 4 rounds, 10 decisions for you (section 6). Each decision has my recommendation.

---

## 2. What drives recovery

I read study summaries, not the full papers (the paper sites are blocked from here). "How sure" is my own reading of them.

| | Driver | What the studies found | How sure |
|---|---|---|---|
| 1 | **Training load**: how many hard sets, how close to failure, and how long ago | Sets to failure slowed recovery by up to 24–48 hours compared with the same work stopped earlier [1]. 8 sets of 10 left legs weaker for 72 hours; 8 sets of 3 did not [2]. A 2024 review of 24 studies says the same about failure and volume, and adds that leg and multi-joint exercises need longer [3]. | Strongest |
| 2 | **Food**: enough calories and protein | A shortfall of about 500 kcal a day stopped muscle gain, though not strength gain [4]. Protein helped keep strength in the 1–4 days after hard training, but did not reduce soreness [5]. For building muscle, the benefit levels off at about 1.6 g of protein per kg a day [6]. | Good |
| 3 | **Sleep** | Short sleep lowered physical performance by about 7.5% on average, with very mixed results [7]. One night without sleep cut muscle building by 18% [8]. Several short nights in a row hurt big lifts more than one bad night [9]. **But** in one study, losing sleep did not slow the return of strength [10]. | Good for performing and building, weaker for "the muscle recovers slower" |

**Fourth place: stress.** People with more life stress recovered more slowly over 4 days [11]. Your rule stands: the app never asks about daily stress; it waits for a watch.

**What is not a main driver**
- **Rest days and spacing.** With the same weekly work, training on days in a row gave similar results to spreading it out [12][13].
- **Soreness.** It says little about how damaged a muscle is [14]. How a person *feels overall*, though, tracked training load better than many measured numbers [15].
- **A planned week off.** One week with no training in the middle of 9 weeks gave no extra muscle and slightly less strength [16].
- **Age.** The studies disagree [17][18]. The app's small slower start after 40 is fine because it fades as it learns the person.

**A warning that applies to our score too.** A review of 14 readiness scores from watch brands found none was properly proven or explained, and some count the same thing twice [19]. So: show what the score is made of, never count one thing twice, never claim more than we know.

---

## 3. "Muscle Rest" becomes "Training Load"

**What it would measure, using only what the app already knows**
1. **How recovered your muscles are right now** (25 of 40 points). RECOVERY+ already works this out from sets, closeness to failure and hours passed.
2. **This week's hard work against your own usual week** (15 of 40). Up to 15% more costs nothing. Less than usual is never a minus. It needs 3 earlier weeks; until then it says it is still learning.

**Tried on the real engine**

| Situation | Muscle Rest today | Training Load |
|---|---|---|
| 3 days a week, normal | 100% | 90% |
| 6 days a week, used to it | 73% (punished) | 90% |
| Usually 3 days, suddenly 6 hard ones | 73% | **49%** |
| Back and deadlifts 5 days in a row | **100%** (wrong) | 71% |
| Legs to failure yesterday | 100% | 88% |
| 6 weeks off | 100% "Great, train hard" | 100% with "Rested. Ease back in." |

**Points.** Studies do not give exact points; this is our choice. My recommendation: **Training Load 40 · Sleep 35 · Food 25** (today: Sleep 50 · Food 35 · Muscle Rest 15), because training load has the strongest evidence and gets the least today. *Owner, 22 Dec 2026: "I am good with the current split" (40 / 35 / 25).*

**What this branches into**
- **Food should look at the last 3 days, not only yesterday**, because recovery takes 1–4 days.
- **Full protein points from about 1.6 g per kg** [6]. The app's target is 2 to 2.2 g per kg; that stays as the goal, but someone at 1.7 g should not be told food held them back.
- **Sleep should look at the last 3 nights**, last night counting most, because several short nights matter more than one.
- **The words must match the score.** Today one rest day scores badly although the text says 1–2 is best. With the new part this contradiction disappears.
- **An injury must win over the score** (fix 3).
- The gold ring is impossible today, because it needs sleep and the app has no sleep source (fix 19).

---

## 4. The fixes

"Tested" means tried on the copy with simulated lifters, 4 different random ones per type.

### Round 1: wrong or unsafe

**1. Undo on a week plan wipes the plan**
- *Now:* you apply a coach's week plan, press Undo, and it crashes. If saving fails, the same crash happens.
- *Cause:* one line switched off by mistake. I tested the other 15 coach cards; their Undo works.
- *Fix:* switch the line back on.
- *Branches:* (a) an automatic check that catches this kind of slip before every release; run once, it already found another one in the profile report (fix 18). (b) A test that applies and undoes every card.
- *Risk:* very low.

**2. Allergy warnings miss foods**
- *Now:* on 45 hard sentences I wrote, the check got 8 right. Three causes:
  - Any "no" or "don't" in the sentence switches the check off: "**No** worries, have a handful of walnuts" gives no warning.
  - It does not know hidden sources: pesto, Nutella, baklava, hummus, mayo, carbonara, halloumi, pizza, παστίτσιο, σπανακόπιτα.
  - False alarms on safe food: gluten-free bread, oat milk, butter beans.
- *Fix:* "no" only counts when it is about that food; add hidden sources in English and Greek; recognise "free-from" foods.
- *Tested:* 44 of 45. **That number flatters**, because I shaped the rules on the same list. The real test needs new sentences.
- *Branches, and this one matters most:* the check runs **only on coach replies and coach shopping lists**. Meal ideas, Fill My Macros, Fridge ideas and Cook recipes tell the AI about the allergy but nobody checks the answer. One shared check should cover all of them: a strict allergy removes the idea, a food you just avoid gets a note.
- *Limit:* it can never be perfect, so the "always check labels" line stays.

**3. Injuries are not respected everywhere**
- *Now:*
  - The new RECOVERY+ page says "Great 100, a good day to train hard" and "Push A, ready now" with a red chest injury.
  - "Left shoulder and right knee" protects only one of the two.
  - The coaches can keep working from the old list for up to about 10 minutes after you mark an injury.
  - The Gym Coach asks why you skip legs when your legs are the injury.
- *Fix:* one injury list that every screen reads. Red changes the message to "Train around it" and marks the workouts that load it. Two body parts are both caught. A new mark reaches the coaches at once.
- *Branches:* (a) offer a swap or another workout in the same place. (b) When a mark runs out, ask once "is it better?" instead of dropping it silently. (c) "Shoulder is fine now" should offer to clear the mark, never clear it alone.
- *Risk:* medium, many screens read it. Marks already saved stay as they are.

**4. Light weeks push your weights down for good** *(new, and the worst one for good lifters)*
- *Now:* after a light week the app takes the light weights as your new level and climbs only 2.5 kg at a time, so the next light week starts lower still.
- *Tested:* only 26% of its suggestions were usable for a lifter with a light week every 4th week; the other 74% were too light. **After the fix: 100%.**
- *Fix:* recognise a light workout (most exercises clearly lighter *and* weaker than usual) and never treat it as your level. If it lasts longer than 12 days, the app accepts it as the new normal, so a real step back is not ignored.
- *Branches:*
  - RECOVERY+ also learns wrongly from light weeks ("you recover 20% slower"). Same fix.
  - The coach scorecard, the odd-jump question and strength trends should use the same light-workout reading.
  - **A "Light Week" switch**, one tap: sets drop to about 60% and nothing that week is judged. Better than guessing.
- *Risk:* medium. Nothing saved changes; only how it is read.

**5. Sets per muscle are counted four different ways**
- *Now:* one chest day of 14 sets shows as 14 in RECOVERY+ and **6** for the coaches. A pull day shows back as 3 in both, though it had 11 back sets. The coaches then compare those low numbers with "10–20 sets a week is good" and ask for more work.
- *Fix:* one counter for the whole app. The main muscle gets 1, a clear helper gets half. Counting helpers as half predicted growth and strength best in a large analysis (still a preprint) [20]. Chest day becomes chest 14, shoulders 5.5, arms 3.5.
- *Branches:* (a) 83 of 453 exercises, rows and deadlifts among them, count for no muscle at all inside a running workout. (b) Charts and the weekly review will show higher numbers than before, so it needs one line: "Sets are now counted the same everywhere." (c) The 10–20 band should depend on level: beginners grow on less.
- *Risk:* medium. Ranks do not use this count and must not move; a test guards that.

### Round 2: fits every level

**6. Beginners are pushed up too early**
- *Now:* 12, 7 and 5 reps counts as "ready for more", because only the best set is looked at.
- *Tested (together with fix 7):* a beginner woman could not do 60% of the increases it gave her. **After: 13%.** A beginner man: 15% → 5%.
- *Fix:* go up when the best set reaches the top *and* no set falls under the range.
- *Branch:* after two missed increases in a row, slow down by itself. That part exists but never worked (fix 13).

**7. Small weights jump too much**
- *Now:* dumbbells go 4 → 6 kg (+50%). Kettlebells go 8 → 12.5 kg, a weight that hardly exists.
- *Fix:* 1 kg steps under 10 kg, real kettlebell sizes, and when the next step is more than 10%, a few extra reps first.
- *Branches:* (a) **learn the weights your gym has** from what you log. (b) Machines where weight *helps* you (assisted pull-ups) are judged from your easiest set today; that should be the hardest.

**8. "Hasn't moved" and "lighter week" cards fire on healthy progress**

Times the rule fired per lifter over 16–24 weeks (you would see at most one card a day):

| Lifter | "Hasn't moved" | "Lighter week" |
|---|---|---|
| Beginner woman, improving | 13 → **0.3** | 4 → **0** |
| Intermediate, improving | 30 → **1.5** | 5 → **0** |
| Advanced, improving slowly | 46 → **6** | 7 → **0** |
| In a cut, strength held | 26 → **0** | 4 → **0** |
| Really stuck | still found, every time | none |
| Really worn out | also flagged | still found, every time |

- *Fix:* compare longer periods by level (4, 8 or 12 weeks), same kind of reps, no light weeks. In a cut, holding strength is success, and the coach should say so.
- "Lighter week" appears only when lifts really drop twice, or your own ratings stay very hard, never just because you trained steadily.
- *Branch:* the card says a lighter week makes you "come back stronger". The study does not support that [16]. New words: "can take the edge off tiredness".
- *Branch:* the "you trained 1.5× more than usual" card. Researchers advise against using that ratio to predict injury [21]. Keep it as information inside Training Load; drop it as an alarm.
- *Limit:* nobody can tell very slow progress from no progress in under about two months, so advanced lifters will still see it now and then. It should ask, not judge.

**9. Your level is judged too harshly**
- *Now:* an 85 kg man with Platinum lifts is called a beginner, because the check divides strength by body weight, which punishes heavier people. It also misses a workout edited the same day.
- *Fix:* read the level from your rank, which already handles body size: Platinum = intermediate, Diamond = advanced, together with training history and what you typed in the setup.
- *Branches:* level feeds how fast weights go up, the length in fix 8, the sets band in fix 5 and the coaches' tone. So it lands before those are tuned.
- *Risk:* medium. Some people's coaching changes, so the profile shows the reason: "Intermediate, from your lifts".

**10. Switching rep range** *(smaller than I first said)*
- *Now:* going from 5 × 120 kg to sets of 8–12 suggests 112.5 kg; about 100–105 is realistic. In a full simulated block plan, though, 99% of suggestions were still usable.
- *Fix:* work out the new weight from the same strength, slightly on the light side.

**11. The calorie cut ignores body size**
- *Now:* everyone gets −450 on gym days and −650 on rest days.

| Person | Today, weekly average | Proposed |
|---|---|---|
| Woman 50 kg | −564, 31% under, 1.03% of body weight a week | −330, 18%, 0.6% |
| Woman 55 kg | −564, 30% under, 0.93% a week | −360, 19%, 0.6% |
| Man 85 kg | −564, 21% under, 0.6% a week | −550, 20%, 0.59% |
| Man 120 kg | −564, 17% under, 0.43% a week | −650, 20%, 0.49% |

- *Why 0.6%:* athletes who lost about 0.7% a week gained muscle; those at 1.4% did not [22].
- *Fix:* about 0.6% of body weight a week, never more than 20% under maintenance.
- *Risk:* the targets you have now **never change by themselves**. Only a new setup, or when you accept a recalculation.
- *Branch:* the "your targets should change" card has its own copy of −450. Both must use one rule.

**12. Light sets and heavy sets** *(from the studies)*
- *Now:* the app says very light sets tire a muscle 15% less and heavy sets 8% more.
- *Studies:* two small ones (17 and 12 men) point the other way: lighter, longer sets taken near failure recovered *slower* [2][23].
- *Fix:* remove both nudges, so sets done and closeness to failure decide. Two small studies are enough to stop claiming it, not enough to claim the opposite.
- *Effect:* small changes in hours left, mostly for sets of 5 or fewer, or 20 or more.

### Round 3: the app really learns

**13. The coach never learns from its own increases**
- *Now:* it should slow down after two missed increases and speed up after three good ones, but it has **never saved a single increase**, so that part never ran. In my runs: 0 saved. After the fix they are.
- *Branches:* the coach's "how often I'm right" number was missing its hardest calls and will probably drop at first. That is the honest number.

**14. Unfinished food days count as full days**
- *Now:* you answer "No, that wasn't everything", and RECOVERY+ still counts the day.
- *Fix:* one rule for "is this day complete" everywhere, and your answer always wins.

**15. The food message can be wrong**
- *Now:* if you overeat but hit your protein, it says "180 g of 180 g protein… a protein-rich meal helps".
- *Fix:* name the thing that really cost the points.

**16. Your "I recover slower" correction does not reach RECOVERY+**
- *Not proven yet:* from reading the code, not a test. First step is the test.

**17. Logging a food recounts all your workouts**
- *Now:* with 451 workouts, about 40 of every 50 milliseconds is wasted work. You will not feel it yet, but it grows.
- *Fix:* recount workouts only when workouts change.

**18. Two parts of the profile report read the wrong place**
- *Now:* the calorie part and the food-corrections part come out empty. The coaches also lose how sure RECOVERY+ is about a muscle whenever the answer is "moderate" (seen in the code, not tested yet).
- *Fix:* read the right place. Low risk.

### Round 4: what takes us toward 8

**19. Sleep, without nagging.** A small "How long did you sleep?" on the RECOVERY+ page only. One tap, optional, never a pop-up and never a coach question. When a watch is connected later, it takes over. This adds new saved data, so it gets a data test first.

**20. Beginners' ranks and streaks.** Someone who follows a 3-day plan perfectly can never earn a Shield (it needs 5 days), so one missed workout resets everything. Offer a Shield for keeping your *own* plan 3 weeks in a row. This changes rules you approved, so it is your call.

**21. Check it against real life.** Replay your own workout history through old and new. This needs a backup file from you; it is used only for the check and never added to the project. Also a live coach test, which needs your AI key through the secure form.

**22. Keep it fixed.** The simulated lifters become a permanent test, so later changes cannot bring these faults back.

---

## 5. More suggestions (not in the rounds)

1. **"Why this weight?"** One line under each suggestion: "Last time 12, 12, 11 at 60 kg."
2. **"How do you feel today?"** One optional tap on the RECOVERY+ page. How people feel tracks load better than many measurements [15]. Test it only if the sleep tap is used.
3. **Legs and long-stretch exercises** may need more hours than chest or arms [3]. I would let the personal learning find this, not add a fixed number.
4. **Alcohol.** A lot after training cut muscle building by 24%, even with protein [24]. The app already sees it if logged; the Food Coach could mention it once, kindly, only if you ask about recovery.
5. **Amounts in words.** "One and a half cups of rice" is logged as 1 piece, and "a handful" is not understood. Small food fix.

---

## 6. Decisions for you

| | Question | My recommendation |
|---|---|---|
| A | Replace Muscle Rest with Training Load? | Yes |
| B | Points | Training Load 40 · Sleep 35 · Food 25 |
| C | Red injury on the RECOVERY+ page | Keep the score, change the message to "Train around it" |
| D | A one-tap "Light Week" switch? | Yes |
| E | Allergy: remove a meal idea, or show it with a warning? | Remove for allergies, warn for foods you avoid |
| F | Calorie cut by body size, for new or accepted targets only? | Yes |
| G | Stop treating light sets as easier and heavy sets as harder? | Yes |
| H | "Hasn't moved" after 4 / 8 / 12 weeks by level? | Yes |
| I | One-tap sleep on the RECOVERY+ page? | Yes, optional |
| J | A Shield for keeping a 3-day plan? | Yes, after 3 full weeks |

---

## 7. What to expect, honestly

| | Usability | Honesty | Usefulness | Accuracy |
|---|---|---|---|---|
| Today | 8.2 | 6.9 | 6.6 | 5.8 |
| After Rounds 1–3 (estimate) | 8.2 | 8 | 7.4 | 7.4 |
| After Round 4 (estimate) | 8.2 | 8 | about 8 | about 8 |

These are my estimates. I score again at the end with the same strictness, and you get the real number even if it is lower.

**Limits of my tests:** the lifters are simulated, always obey the app, and have simple good and bad days. Real people skip, swap and get ill. That is why fix 21 matters.

---

## 8. For whoever builds it

Rules for every round: one branch, small steps, failing test first, `node tools/check.js --boot --strict` before pushing. VERSION and CACHE stay as they are. New words in English and Greek. Saved data is never wiped or rewritten, and old backups must still import. Update the `module-map.md` and `contracts.md` rows when a public function moves.

| Fix | Files | Tests |
|---|---|---|
| 1 | `js/athlete/actions.js` (setWeekPlan), `tools/check.js` (unknown names) | athlete-test, coach-actions-e2e |
| 2 | `js/athlete/guard.js`, `js/today.js`, `js/meal.js`, `js/food-coach.js`, `js/wire/02-food.js`, `js/wire/05-nav-cook-gym.js` | athlete-test, food-coach-test, fillmacros-e2e, new sentence list |
| 3 | `js/athlete/guard.js`, `js/athlete/events.js`, `js/athlete/checkins.js`, `js/gym.js` (rec* page) | injury-e2e, recovery-e2e, athlete-test |
| 4 | `js/gym-intel.js` (hist, progression), `js/recovery-plus.js` (pairEvidence), `js/athlete/scorecard.js` | gym-coach-test, recovery tests, new lifter simulation |
| 5 | one counter in `RecoveryCore`; readers in state, context, charts, know, checkins, gym.js, gym-intel | muscle-sets-e2e, athlete-test, rank tests unchanged |
| 6, 7, 10 | `js/gym-intel.js`, `r25` in `js/wire/04-gym.js` | gym-coach-test, lifter simulation |
| 8 | `js/athlete/checkins.js`, `js/data/strings.js` | athlete-test, lifter simulation |
| 9 | `js/athlete/state.js` (experience), `js/athlete/profile.js` | athlete-test, profiler-test |
| 11 | `calcTargets` in `js/ui.js`, `OFF` in `js/athlete/checkins.js` | targets-hist test, athlete-test |
| 12 | `CFG.effort`, `CFG.relInt` in `js/recovery-plus.js` | recovery tests |
| 13 | `js/athlete/scorecard.js` | athlete-test with the real `progression()`, not a stand-in |
| 14–17 | `js/recovery-plus.js`, `js/gym.js` (recScoreOf, recScoreSay), `js/athlete/state.js` | recovery tests, recovery-e2e |
| 18 | `js/profiler.js`, `js/athlete/profile.js`, `js/gym-intel.js` (recovery) | profiler-test |
| 19 | new optional saved key through Store; fills the `athleteSleepRecords` slot (decision D14) | store-test first, recovery tests |
| 20 | `js/streak.js` | streak tests |

Order: 9 before 8 · the sets band by level (fix 5, branch c) waits for 9 · 4 before 8 and 13 · 3 before the new Training Load messages. The Training Load part ships with Round 1, because it shares the page with fix 3.

Stop and ask Petros if: a rank moves, a saved target would change by itself, an old backup does not import, or a fix needs a new pop-up.

---

## 9. Sources

1. [Morán-Navarro 2017, recovery after sets to failure or not](https://pubmed.ncbi.nlm.nih.gov/28965198/) (10 men)
2. [Bartolomei 2017, high volume vs heavy](https://pubmed.ncbi.nlm.nih.gov/28447186/) (12 men)
3. [2024 review, recovery between workouts](https://pmc.ncbi.nlm.nih.gov/articles/PMC11057610)
4. [Murphy & Koehler 2022, calorie shortfall](https://www.pubmed.gov/34623696/)
5. [Pearson 2023, protein and recovery](https://pmc.ncbi.nlm.nih.gov/articles/PMC10393778/)
6. [Morton 2018, protein, 49 trials](https://pubmed.ncbi.nlm.nih.gov/28698222/)
7. [Craven 2022, sleep loss, 69 papers](https://pmc.ncbi.nlm.nih.gov/articles/PMC9584849/)
8. [Lamon 2021, one night without sleep](https://pubmed.ncbi.nlm.nih.gov/33400856/) (13 people)
9. [Knowles 2018, sleep and strength](https://pubmed.ncbi.nlm.nih.gov/29422383/)
10. [Dáttilo 2020, sleep loss after muscle damage](https://repositorio.usp.br/item/003120277)
11. [Stress and recovery over 96 hours](https://pubmed.ncbi.nlm.nih.gov/24343323/) (31 students)
12. [Training days in a row vs spaced, 1](https://pubmed.ncbi.nlm.nih.gov/27682004/)
13. [Training days in a row vs spaced, 2](https://pubmed.ncbi.nlm.nih.gov/29216446/)
14. [Soreness does not show the size of the damage](https://pubmed.ncbi.nlm.nih.gov/12453160/)
15. [Saw 2016, how people feel vs measured numbers, 56 studies](https://pmc.ncbi.nlm.nih.gov/articles/PMC4789708)
16. [Coleman 2024, one week off](https://pmc.ncbi.nlm.nih.gov/articles/PMC10809978/) (39 people)
17. [Middle-aged men recovered worse](https://pmc.ncbi.nlm.nih.gov/articles/PMC6628445)
18. [No age difference in recovery](https://pubmed.ncbi.nlm.nih.gov/28859014/)
19. [Doherty 2025, readiness scores in watches](https://www.degruyterbrill.com/document/doi/10.1515/teb-2025-0001/html)
20. [Pelland, how to count sets](https://sportrxiv.org/index.php/server/preprint/view/460) (preprint)
21. [Impellizzeri 2020, problems with the workload ratio](https://pmc.ncbi.nlm.nih.gov/articles/PMC7534938)
22. [Garthe 2011, slow vs fast weight loss](https://www.pubmed.gov/21558571/)
23. [Pareja-Blanco 2019, recovery by weight and closeness to failure](https://pmc.ncbi.nlm.nih.gov/articles/PMC6473797/) (17 men)
24. [Parr 2014, alcohol after training](https://pmc.ncbi.nlm.nih.gov/articles/PMC3922864/) (8 men)

---

## 10. Progress

- [x] 1 Week plan Undo (also: `check.js` now finds names used but defined nowhere)
- [x] 2 Allergy check (sentences written after the rules, first run: 38 of 48, old code 36; after fixing the causes a new unseen list: 45 of 52, old code 32; all 220 read right now)
- [x] 3 Injuries everywhere (RECOVERY+ page, What Next, Swap, weight increases, check-ins, two muscles in one note; also: three more lines a comment had swallowed, among them the Reset button of the rank picks, and `check.js` now finds that kind)
- [x] 4 Light weeks + the one-tap Light Week switch (simulated light-week lifter on the real app: usable next weights 26% → 100%, the other eight lifters unchanged; a workout rated High or harder is a bad day, never a light one)
- [x] 5 One set counter (changed while building: muscles that only share a group, like biceps and triceps, are counted apart and the group shows its best trained one; adding them up would have shown 26 "arm" sets on a normal 6-day split)
- [x] Training Load replaces Muscle Rest (section 3): Training Load 40 · Sleep 35 · Food 25. Food reads the last 3 days, sleep the last 3 nights; eating above the target never costs recovery points; the "1.5x more than usual" card is gone (information only). This also did the food message of fix 15
- [x] 15 The food message (done together with Training Load)
- Round 1 closed 22 Dec 2026: full check 86 of 86 on the version combined with the new RECOVERY+ page; nine simulated lifters, none worse. 22 Dec: the part is called **Muscle Recovery** in the app (it confused the owner as "Training Load"; the text above keeps the old word).
- 22 Dec, owner: "do all the rounds, when you finish 2 check fix and merge then move to round 3 without asking me until all are merged".
- 22 Dec: another session made the set memory and next weights read how tired each muscle already is (decisions.md D31). Combined here: light workouts are left out first, then workouts at a similar tiredness are compared; a lift done clearly more tired never makes a workout "light".

**Round 2** (branch `engines-1.0-r2`, 22 Dec 2026). Numbers: nine simulated lifters on the real app, 2 runs each, before Round 1 → after Round 2.
- [x] 6 Beginners: up only when the best set reaches the top and no set falls under the range (beginner woman: increases she could not do 60% → 4%; beginner man 15% → 2%)
- [x] 7 Weights that exist: 1 kg dumbbell steps under 10 kg, real kettlebells, the steps your own gym has (learned from your logs), extra reps first when the next weight is over 10% heavier; assisted machines read from the set with the least help (also in the set memory)
- [x] 8 "Hasn't moved": beginner woman 13 → 0, intermediate 30 → 1, advanced improving slowly 46 → 3, cut 26 → 0, really stuck still found in every run. "Lighter week": 4-7 → 0 for every healthy lifter; the worn-out one is still found, once, in every run. (Changed while building: the plan's test compared two normal days with one lucky best day and still fired on healthy lifters; now the last two times are compared with what is typical, over all main lifts together.) No card says "come back stronger" any more; in a cut the coach calls held strength a success
- [x] 9 Level from what you lift on one fixed scale (the 2027 ladder and its restart cannot move it) + the weekly set range by level
- [x] 10 Another rep range: the weight comes from the same strength, a little light (5 × 120 kg → 100-105 kg for 8-12)
- [x] 11 Calorie cut by body size, one rule for new targets and the coach's card; saved targets never change by themselves
- [x] 12 Many or few reps no longer change what a set costs. Kept: a set that was clearly far from your best (under 60%, no reps in reserve logged) counts a little less, because that is closeness to failure, not light or heavy

**Round 3** (branch `engines-1.0-r3`, 22 Dec 2026).
- [x] 13 The app learns if its weight increases were right (they were never written down before: not one)
- [x] 14 One rule for "was this food day complete": "No, I missed some" now reaches RECOVERY+ too, and half-logged days are out of every average that still used them (week digest, usual day, protein check-in, profile report)
- [x] 16 Proven by a test (20 → 20 hours), then fixed: "I recover slower" gives about 10% more hours, "faster" about 7% fewer, and their workouts keep counting for half; Undo takes it back
- [x] 17 Logging a food no longer reads every workout again
- [x] 18 The profile report's calorie targets, kcal and protein hit rates and food corrections were empty (its test used the same wrong names, so it never noticed); the coaches now also hear "moderate" sureness. No other part reads targets under a wrong name (searched)

**Round 4** (branch `engines-1.0-r4`, 22 Dec 2026).
- [x] 19 Sleep in one tap: "How Long Did You Sleep?" on the RECOVERY+ page (5 choices, Undo, the same tap takes it back). Never a pop-up, never a coach question; after 4 days without an answer it leaves the page and stays only in Recovery Insights. Only hours are known, so Sleep is worth 35 from the hours alone and no bedtime is made up. In backups; old backups import as before
- [x] 20 A Shield for keeping your own plan 3 weeks in a row (any plan under 5 days, so a 2- or 4-day plan is not left out), on the day the third week's plan is met; never two in one week; finished weeks never earn one afterwards
- [ ] 21 Real history: `tools/replay.js` is ready and tried on a made-up history. It waits for a backup file from Petros. The live coach test (`tools/coach-eval.js`) waits for an AI key through the secure form
- [x] 22 The nine simulated lifters are a permanent test (`tools/lifters-e2e.js`, ~10 s, part of the full check). The app from before this work fails it for 6 of the 9
- 22 Dec, found while re-testing the five RECOVERY+ faults of the first review on the finished version: after a long break the page said "Muscle Recovery: Off" (one word, `off`, meant both "time off training" and "switched off"). Fixed (`longBreak`), with a browser test. The other four hold: a red chest mark recommends another workout and says "Train around it"; six weeks off says "ease back in"; five back days in a row after normal weeks give 55, Fair, with the reason; one rest day costs nothing
- 22 Dec: another session (PRs #401 and #415, merged) recorded the owner's words "I am not a beginner" and "1 extra experience level". Fix 9 and that work are now one rule with four levels (beginner, improving, intermediate, advanced): 2+ lifts, each with its own step (pull-ups and dips have their own); at least half of the lifts there, or the best big lift of at least half of the kinds (push / pull / legs), whichever is higher (before: the middle of every ranked lift, so light legs or curls could pull somebody down). A tie never makes a beginner, one lift at intermediate is at least improving. The kinds only ever lift the level
- 22 Dec: exercise look-ups and histories are faster (an exercise that left the list no longer searches the whole library each time; a workout's row is kept until it is saved again): the coach's prompt over 200 workouts 60 ms before this work, 80 with Rounds 1 and 2, 45 now

---

## 11. Scores again (22 Dec 2026, same strictness, all four rounds)

First review → now. Not tested on real people or with live AI replies (fix 21), so nothing that depends on them gets more than 8 for accuracy.

| Engine | Usability | Honesty | Usefulness | Accuracy | What decided it |
|---|---|---|---|---|---|
| Muscle recovery | 8.5 → 8.5 | 8 → 8.5 | 8 → 8 | 6.5 → 7.5 | light weeks, "I recover slower" and unfinished days now count right; hours are still an estimate |
| Recovery Score | 8.5 → 8.5 | 4 → 8 | 4.5 → 7.5 | 4 → 7 | the five faults hold on re-test; with no sleep tapped and no food logged it rests on one part (it says so) |
| Workout Readiness | 9 → 9 | 5 → 8.5 | 6.5 → 8 | 5 → 7.5 | a hurt muscle now changes what it recommends |
| Next weight | 8.5 → 8.5 | 7.5 → 8.5 | 7.5 → 8.5 | 6 → 8 | 99-100% of weights fit in the permanent test; simulated lifters only |
| Ranks | 8.5 → 8.5 | 8 → 8 | 7 → 7 | 7.5 → 7.5 | not changed by this work |
| Athlete profile and level | 7 → 7 | 6.5 → 8 | 6 → 7.5 | 5 → 7.5 | level from big lifts on a fixed scale; its empty report parts are filled |
| Athlete OS (facts, check-ins) | 7.5 → 8 | 7.5 → 8.5 | 6.5 → 8 | 5 → 8 | false "hasn't moved" 46 → 3 a run, false "lighter week" 4-7 → 0 |
| Learning over time | unseen | 7 → 8 | 4 → 7 | 4 → 6.5 | it works now; it needs months of real workouts to prove itself |
| AI coaches | 8 → 8.5 | 7.5 → 8 | 7.5 → 8 | 6 → 7 | right facts, working Undo; live replies not tested |
| Allergy and injury checks | 8 → 8 | 5 → 8.5 | 7 → 8 | 4.5 → 8 | 220 of 220 known sentences, 45 of 52 on a list it had never seen |
| Calorie targets | 8 → 8 | 8 → 8 | 7.5 → 8 | 6.5 → 7.5 | the cut follows body size |
| Streaks | 8.5 → 8.5 | 9 → 9 | 7 → 8 | 9 → 9 | a Shield for your own plan |
| **Average** | **8.2 → 8.3** | **6.9 → 8.3** | **6.6 → 7.8** | **5.8 → 7.6** | the goal of 8 is reached on two of four |

What would lift the last two: a real history through `tools/replay.js`, a live coach test, a few months of real use, and work on ranks and the profile page (outside these fixes).

