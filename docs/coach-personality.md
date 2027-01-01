# The coach's personality (owner, 1 Jan 2027)

> "They're really blunt right now. They never make jokes. They never are playful with the user. [...] It needs to be a bit more organic, like they're talking to a human being that coaches them. So maybe check up on some scientific studies about how people interact and how are the best speakers and best coaches interacting with their clientele. So you mimic that basically with a bit more humor and playfulness."

Lives in `js/athlete/persona.js` (`COACH`, `SHARED`, `line()`), one character for both sections (decision D21). This page says why each rule is there.

## What the studies say, and the rule made from it

Read as search summaries and abstracts on 1 Jan 2027, not as full papers. Most are correlations or single experiments: good reasons, not proof.

| Finding | Rule |
|---|---|
| Friendly (affiliative) humour from coaches goes with more enthusiastic commitment and liking; aggressive humour with less ([341 athletes, 2025](https://ojs.srce.hr/kinesiology/article/view/37967); [278 athletes, 36 coaches, thesis](https://ir.lib.uwo.ca/etd/6895)) | laugh with them about the moment, never at them; no sarcasm about effort |
| A chatbot's fitting humour raised satisfaction, aggressive humour did not ([2022](https://digitalcommons.kennesaw.edu/facpubs/6698), [2024](https://ideas.repec.org/a/eee/joreco/v76y2024ics0969698923003508.html)) | one playful line in most light replies, out of what was just said |
| An exercise coach program with small talk and empathy was liked and trusted more after 4 weeks than the same one without ([Bickmore & Picard](https://www.media.mit.edu/publications/establishing-and-maintaining-long-term-human-computer-relationships)) | react first, pick up earlier threads, say you got it |
| People who ask follow-up questions are liked more, because they seem to listen ([Huang 2017](https://pubmed.ncbi.nlm.nih.gov/31714109/)) | now and then ONE short question about what they just said |
| Support for a person's own choice had the largest effect across health programs ([2019](https://research-information.bris.ac.uk/en/publications/a-meta-analysis-of-techniques-to-promote-motivation-for-health-be/)) | give the reason, leave the choice, offer an option |
| Half of what coach John Wooden said was concrete instruction; about 7 % was praise ([Tharp & Gallimore](https://www.theartofcoachingvolleyball.com/what-a-coach-can-teach-a-teacher/)) | mostly useful coaching; praise the exact thing, not "great job" |

## What does not change
No jokes when they are frustrated, hurting, worried, tired or asking about health; never about their body, insecurities or injuries; never about skipped workouts or food as a fault; no emojis; the red-flag rules; facts never bent for a joke. Coach Style (Settings › AI) still works on top.

## How it is checked
`tools/athlete-test.js` (persona section) checks the rules reach both coaches. Whether he is really funny can only be judged by reading real answers.
