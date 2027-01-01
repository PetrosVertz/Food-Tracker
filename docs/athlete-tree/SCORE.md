# Athlete Tree: the coaches' score, step by step

Measured with `LIST=1 node tools/coach-know-e2e.js`: a made-up person who logged everything for five months, 40 everyday questions (24 Gym Coach, 16 Food Coach),
90 facts a right answer needs, each worked out from the app's own records. The score is the share of those facts the AI already holds when it starts to
answer, without asking for more.

What it is NOT: how well the answer is written. That needs the real AI: Settings › AI › Test The Coaches, on the owner's phone (this build machine has no AI key).

| When | Score | Questions complete | Letters, Gym Coach | Letters, Food Coach |
|---|---|---|---|---|
| Step 1, 1 Jan 2027 (the fact sheet, before the tree) | **77%** (69 of 90) | 27 of 40 | 27,640 | 35,020 |
| Step 3, 1 Jan 2027, old sheet (the questions' own checks made fairer) | 78% (70 of 90) | 28 of 40 | 27,640 | 35,020 |
| Step 3, 1 Jan 2027, **the tree** (Gym Coach uses it; Food Coach measured, switches in step 5) | **100%** (90 of 90) | 40 of 40 | 26,259 | 12,918 |
| Step 5, 1 Jan 2027, both coaches on the tree | **100%** (90 of 90) | 40 of 40 | 26,400 | 23,400 |
| Step 8, 1 Jan 2027, the last comparison | tree **100%** (90 of 90), fact sheet 78% (70 of 90) | 40 against 28 of 40 | 26,609 | 23,613 |

The tree won, so step 8 removed the old way: both coaches, and Test The Coaches, use the tree only.

Correction (step 5): the Food Coach's 35,020 letters above were counted wrong, the fact sheet was in there twice. His whole request was about 23,100 before the tree and is
about 23,400 with it: the same size, with all the facts in it instead of 78%. His 12,918 in step 3 was only the opened branches and the Map, without his rules.

The Gym Coach's letters include his voice and rules (about 11,000). 100% here means: these 90 facts, for these 40 questions. It is not a promise about every question.

## What was missing at the start
| Question | Not in the AI's hands |
|---|---|
| Is my bench stuck? | where it began |
| What about my biceps? | the biceps' own recovery |
| How much did I curl when I started? | the first weight and its day |
| Check my last pull workout | the sets of all four exercises |
| My seat setting on the hack squat | the saved machine positions |
| Was I away this summer? | the July trip |
| What achievements do I have? | their names |
| Did the changes you gave me work? | what those changes were |
| What can I cook with what I have? | the Kitchen list |
| What is on my shopping list? | the list |
| How did I sleep this week? | the nights one by one |
| Did I miss any supplements? | which ones, on which days |
| How much rice did I correct you on? | the correction |

Some of these the AI could look up today, but each look-up is a whole new request (slower, paid again, at most two).
