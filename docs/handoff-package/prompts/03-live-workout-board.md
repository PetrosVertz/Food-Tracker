# 03 Live Workout board (the session around the card)

Paste 00-MASTER first. Mockup tab 2 "Live Workout". Notes H, H2, H3, H4, H13, H16, H19, C3. Real code: `js/gym.js` `startSession()`, `tickSet()`, `renderSession()`; `js/wire/04-gym.js` `checkAbandoned()`, `saveG()`; `js/wire/10-workout.js` `restLoop()`; picker `js/expick.js`. Use the app's REAL existing sheets (info, Form window, Swap, End Workout); the mockup's versions are placeholders.

## Build exactly this
**Session board:** the card for the current exercise; swipe left/right between exercises with the shared drag helper (transform only, spring on release); an exercise menu / list (`showBoard`, `goEx` in the mockup) with a full-screen picker that opens with a swipe up and closes with an animation; Add Exercise at the end of the list; End Workout / Discard Workout (discard only if nothing was ticked: message "Workout discarded (nothing was ticked)").
**Bottom dock:** workout clock box (9px inset, radius 11, expands past 1 hour), rest timer bracket, sets done counter; stays above the home bar.
**Scrolling and smoothness (H2):** "as smooth as possible": no layout reads during gestures, transform only, frame-check with `tools/gesture-frames.js`.
**Set list behaviour:** exactly as part 01 (no snap by hand; one eased snap after the rest timer).
**Gym Coach suggestion:** for cable exercises with no attachment chosen the coach may suggest one ("Use Rope"); only the user's tap saves it (part 09).
**Equipment rule** for the top-row icons as in part 01.

## Acceptance
Run a full 3-exercise session in Playwright: add sets, finish sets (green, rest bracket, snap), swap an exercise, end the workout; compare frames with the mockup; old unfinished sessions (`active`) must still restore. `check.js --boot --strict`.
