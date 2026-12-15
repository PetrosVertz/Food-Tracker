# Coaches 4.0: a real conversation

Owner, 15 Dec 2026 (in chat, verbatim):

> "Coaches are still pretty dumb. How can we make them smarter? Because I want them how we chat, how I chat with ChatGPT, how I chat with you,
> how I chat with every single AI on the browser. I want it to feel like that. I need it to feel like it's an actual helper instead of me trying
> to get it to say what I want. […] we need to make it a premium experience that they can hold a conversation with it, even if it means using a
> bit more tokens."

> "Yes, do whatever is needed to make it a good conversation. So it needs to actually have a structure of how it answers, but it can have the
> freedom to answer as a human would. So it's more like an actual coach and less like a robot that reads a transcript. So give it freedom, give
> both of them freedom with some guidelines, but give them freedom. […] if I send them a food and I tell them, okay, you've picked the wrong
> amount, it's not 100 grams, it's 200 grams, it should re-give me the same food card, but with 200 grams, for example, or fix a graph when I see
> something that doesn't apply, and my fix or what I say that is wrong aligns with the stats and the information given by the engines. […] how
> much more expensive would the Sonnet be if we use that? And are there any other APIs that we can use that can do the Sonnet work cheaper?"

## Why they felt dumb (diagnosis, 15 Dec 2026)
1. The chat went to the AI as one long letter (rules + facts + a pasted transcript, only the last 20 messages, cut to 400 letters), not as a
   conversation.
2. Every answer had to be a JSON form with ~10 fields; a slip became "I didn't catch that".
3. The smallest model (Claude Haiku) answered; Sonnet was only a retry.
4. No words appeared until the whole answer was done.
5. Rules had piled up into a strict rulebook; the Food Coach reply was cut to 400 letters and flattened to one line.

## What was built (branch `claude/tender-clarke-knsd92`)
- [x] **Real turns.** On Claude, OpenAI and OpenRouter the chat goes as user / assistant turns, full text, cards and charts in words; the newest
      earlier turn is marked for the cache. The prompt no longer pastes a transcript. Gemini keeps the old JSON way (it cannot take this shape here).
- [x] **Talk first.** The coach writes its message as text, then one `<app>{…}</app>` block only when the app must do something. Old JSON answers
      and plain words still work (`aiTalk()`).
- [x] **Streaming.** On Claude the words appear while they are written (`claudeStream()` → `liveText()`); the block is never shown.
- [x] **Coach Model** (Settings › AI): Fast (default) = the everyday model (Claude Haiku 5.5); Smart (opt-in) = the "Model for Hard Jobs"
      (Claude Sonnet 5.5) at low effort. Device-only setting `settings.coachModel` (absent = Fast; only `'smart'` is saved).

Owner, 15 Dec 2026 (verbatim): "okay we keep haiku but we need to make it more sophosticated and better at anwsering"

- [x] **Haiku answers better** (supervisor.js): medium effort for a quick message, high effort + room for ~2,500 tokens when the
      message asks for a plan / why / explain / compare / advice (English and Greek, or a long or multi-question message: `Supervisor.deep`).
- [x] **Answer-quality rules** in the cached fixed rules: answer first, use their own numbers, be concrete (grams, sets x reps, weights),
      give the reason, notice what matters, one next step, never invent numbers; plus one weak-vs-strong example answer.
- [ ] Not yet measured on the real Haiku (no API key in the build session); checked with the pretend AI in the tests only.
- [x] **Guidance, not a script.** New first rule (GUIDE): follow the thread, talk like a person, length follows the question, own mistakes. Softer
      formatting rule (the takeaway leads only when there is one). Food Coach replies keep paragraphs / bullets / bold, up to 3000 letters.
- [x] **Corrections bring the card back.** "it's not 200 grams, it's 300 grams" is read on the phone and the same card comes back at the bottom
      with 300 g; the old card says Updated Below and has no Add. When the AI sends a corrected list, the old card is retired the same way.
      Chart cards carry what they showed, and the coaches are told to check a "this chart is wrong" against the records and redraw or offer the fix.
- [x] A words-only answer (maybe with a chart) is never treated as an empty food log (it used to fall back to a canned line).
- Tests: `tools/coach-talk-e2e.js` (23), new checks in `tools/athlete-test.js` and `tools/store-test.js`.

## Cost (Anthropic list prices, per million tokens)
| Model | Input | Output | Cache read |
|---|---|---|---|
| Claude Haiku 5.5 (Fast) | $0.10 | $0.50 | — |
| Claude Sonnet 5.5 (Smart) | $2.00 | $10.00 | $0.10 |

Rough estimate for one chat message (≈2,500 new input tokens, ≈5,000 cached, ≈600 output incl. thinking): Haiku ≈ $0.001 (no cache discount
counted), Sonnet ≈ $0.012 (about 10–12×; per token Sonnet is 20×). 20 messages a day ≈ $0.24/day ≈ $7/month per very active user on Sonnet;
≈ $0.60/month on Haiku. Real numbers: Settings › AI › Usage.

## Open questions for the owner
1. Smart for everyone, or Smart for paying users and Fast for free users? (Built as one switch; the default is Fast / Haiku, owner 15 Dec 2026.)
2. A cheaper "Sonnet-class" model from another company (Gemini Flash, GPT mini) works with the OpenRouter / OpenAI setting, but needs testing
   against our coach tests before we trust it.
3. Safety notes (allergy / numbers / recovery) are still added under a reply; a quiet rewrite instead would cost a second request. Decide later.
