# Athlete Tree: Athlete OS as a tree the coaches open branch by branch

Status: APPROVED 1 Jan 2027. Build steps 0 to 8 in order, each one merged and checked before the next; a short message to the owner after each step.

## Owner's words (1 Jan 2027, verbatim; never edit)

> "Make the available info have no limit as the user uses more of the app more stuff get added but not duplicates"

> "when I said no duplicates, I mean, for example, if a user does like 10 kilograms on an exercise and then 2 weeks later he does 20 kilograms, the app should not have on the info sheet that he did 10 kilograms and then he did 20 kilograms. It should delete the 10 kilograms. It should have 20 kilograms as its main one, but have a sub info for that exercise that he used to do 10 kilograms, and in a time span of, for example, 2 or 3 weeks, he climbed to 20, so he doubled the weight basically. [...] every section has a subsection."

> "Instead of having like a Word doc, can we make like a tree branch basically of the user, so the AI can open different branches and can see different information when needed, and make like multiple categories where it can pick and choose information from."

> "can you incorporate everything from recovery, progress, the recorder we made for active workout, the athlete OS, the athlete profiler, everything needs to be inside of there, basically. Maybe we should actually make it how athlete OS [works]"

> "Quality is above everything, so above all we need quality answers. So if it takes 1 or 2 seconds more, it doesn't matter. If it's a bit more expensive, it doesn't matter, but not extremely. Like it shouldn't take like 2 minutes for an answer, for example."

> "make the graphs a bit better, link them to different parts of the app so you have more usability, and maybe make them more interactive in general so the user can have a better time texting with the actual AIs."

> "think about what the user can tell the actual AIs and what the AIs can provide as well to the branches. So if there is a correction or if there is something the user is told the AIs while they're texting or anything else. I think I didn't see the away mode as well inside the branches, so put that in the branches as well."

> "friend posts and social in general, I think should be let out. Even the leaderboards should be let out. [...] the AIs don't have to know about your socializing in the app."

> "start on step 0 and go from step 0 to doing every single step. [...] you make a pull merge request, you watch it merge. If it's something needs fixing, you fix it and then you remerge again, and then you move to the next step without me telling you anything."

> "if once, for example, a branch is open and the user asks the same question many times, for example, and it opens 6 branches, and out of the 6 branches, the 5th one, for example, is never used in the answer, then it should not open it, or it should, how can I say it? I don't want you to refuse information, but I want the opening of the branches to be more smart, either getting more information or less information when needed, depending on how the user, what the user asks and what the answers are, basically. So if the AI can provide a map for the app to open branches as the user uses more of it"

(The coaches' personality, asked for in the same message: `docs/coach-personality.md`.)

## What was measured (1 Jan 2027, a pretend person with 5 months of daily records, this branch)

| | Today |
|---|---|
| One Gym Coach question | about 46,600 letters: 25,300 prompt (12,300 of them facts) + 21,300 fixed rules |
| Facts for "how is my strength" and for "what do I eat tonight" | the same 12,300 letters, both coaches |
| What Claude can reuse at a tenth of the price | the fixed rules and the chat so far. NOT the facts: they sit in the last message, after the chat |
| A look-up ("need") | a whole new request; the facts are sent and paid for again; at most 2 per answer |
| Longest wait the limits allow | each request has its own limit (up to 45 s on a hard question) and there can be 4 in a row (answer + 2 look-ups + 1 retry): about 3 minutes |
| Cards that change something | 22; none for a weigh-in, hours slept or a workout's effort |
| Charts | 43 kinds; 12 have something to tap that opens another window |
| Away Mode | the current trip and one that ended in the last 14 days; older trips never reach the coaches |
| Corrections | food portions are remembered; Corrections For Review (`FixLog`) never reaches the coaches |

Cost, ESTIMATED from letters (about 4 letters a token, 2,000 tokens out; not a measured bill), prices in `server/src/ai.js`:
Haiku about $0.002-0.003 an answer, about double with a look-up; Sonnet about $0.045. Shared AI defaults: $0.50 a person a month, 50 requests a day
(every look-up counts as one request).

## Design

1. **Athlete OS stays the one reader; owners stay owners.** A branch is a small reader over functions that exist (`AthleteState`, `RecoveryPlus`,
   `CoachCharts.facts`, `WorkoutFlow`, `LiveLearn`, `AthleteProfile`, `Away` …). Nothing is copied or saved twice. New file: `js/athlete/tree.js`.
2. **A branch has four layers:** `now` (one current line) · `story` (turning points: start, jumps, stalls, breaks) · `detail` (every record, by date) ·
   `links` (other branches that explain it). Each fact says measured / told / estimated, and its age.
   "Now" is the recent normal level, not the last workout, so one light day or a typo does not become the current weight.
3. **What one request holds:** Always Open (today, Away Mode, injuries, allergies, goals, open notes) + the Map (every branch's `now` line) +
   the branches this question opens, with their links.
4. **Who opens branches:** the phone first (plain code: words, exercise and muscle names, the chat so far); the AI when something is missing
   (one `open` look-up replaces the long tool list; the old tools become branches).
5. **Cost:** the Map is put where Claude can reuse it during a chat; the changing part (today, open branches) stays last. No growth with years of use:
   only the branches that are opened get longer, never the whole.
6. **Time:** ONE limit for the whole answer (look-ups and retry included), 45 s, instead of one per request. Normal: one request. When time runs out the
   coach answers with what it has. The chat says what it is doing ("Checking your bench…").
7. **Trust order:** measured beats told, told beats estimated, the newest told beats the older. When told and measured disagree, the coach asks.

8. **Learning which branches to open** (step 7). Per KIND of question (not per wording), kept on the phone: how often each branch was opened, used and missed.
   Used = the AI names it in its answer AND / OR plain code finds its facts in the reply; missed = the AI had to ask for it.
   - It only changes what is open FIRST. Every branch keeps its line on the Map and the AI can always open it: nothing is ever refused.
   - Adds fast (missed about 2 times), shrinks slowly (unused about 8 times), and one request for a shrunk branch opens it again.
   - Always Open is never touched. Now and then the full set is opened for that kind of question, to check what was learned.
   - It starts silent (only counting) and acts when its choices would have been right.

### What the chat gives back to the tree

| They say | Goes to | How |
|---|---|---|
| a fact about themselves | About You (`AthleteMemory`, `saveToProfile`) | quietly; a changed fact keeps the old one as its story |
| something that belongs in a log (weight, sleep, effort, a wrong set, a food) | Body / Training / Food | a card with Apply and Undo; NEW cards: weigh-in, hours slept, workout effort |
| a correction of the coach | that branch + "How Right the App Is" | fixed now; the lesson is given to both coaches so it is not repeated |
| travelling, sick, back home | Away Mode | the card that exists; offered by itself when they mention it |
| what the coach advised | History › Ideas | kept with what happened next (followed? did it work?) |

Never: a guess of the AI saved as a fact; a log changed without a tap; removing an allergy.

## Steps (each one is tested and shown to the owner before the next)

0. **Finish what is saved:** the review fixes of 1 Jan (this branch): update the checks, the whole check green, PR.
1. **Starting score:** the nine questions of the owner's recording + the app's own coach exam (Settings › AI › Test The Coaches) on the owner's phone, before any change.
2. **The tree + Training:** exercises with now / story / detail, muscles, progress, rank, records, achievements, the recorder. Works next to the old sheet, off for the coaches.
3. **Opening branches:** the phone opens them, the AI may open one more; one time limit; the Map where Claude can reuse it. Gym Coach first, with a switch back to the old sheet.
4. **The chat writes back:** the table above, corrections that stick, the three new cards, Away Mode as its own branch with older trips.
5. **All other branches:** Recovery, Food, Body, Supplements, About You, History, How Right the App Is. Food Coach moves over.
6. **Graphs:** mock-up first. Touch a point for its value and day, change the period (no AI, free), every graph opens its page, "Ask About This" sends the touched
   point to the coach.
7. **Smarter:** what changed since the last chat, links between branches, learning which branches a kind of question needs (design point 8), the profiler export reads the tree.
8. **Compare and switch:** the questions of step 1 again, old against new. The tree becomes the only way only if it wins; then the old sheet code goes.
9. **The weak points** (agreed with the owner, 1 Jan 2027: "yeah, do the fixes as well"): what stands out opens by itself and the answer is checked against what was closed (redone once);
   unclear wording = a small AI step picks the branches, "that's not what I asked" opens wider and is remembered; why / how much / what to do learn apart; the branches the
   coach names count first, numbers are the backup; what was learned is in the backup; Test The Coaches shows what was opened and what was missing.

**Status (1 Jan 2027):** steps 0 to 9 built, each in its own pull request; what the tree knows against the old sheet: `SCORE.md`. Not measured here: how well the real AI writes
with it (no AI key on the build machine): Settings › AI › Test The Coaches, on the owner's phone.

Stop conditions: an answer gets worse than in step 1, a normal answer needs more than one look-up, saved data would have to change shape (then: a failing case in
`tools/store-test.js` first, old backups must still import).

## Decided by the owner
1. Nothing social goes to the AI: no friends, posts, comments or leaderboards. The Social branch is gone.
2. Order: personality, then step 0 to step 8.
