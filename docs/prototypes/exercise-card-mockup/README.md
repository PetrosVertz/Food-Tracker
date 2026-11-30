# Exercise card + Exercise Settings + Live Workout mockup (source)

The interactive mockup the owner and Claude built together (published as a private artifact; the page is generated).
Keep this folder in step with `docs/exercise-settings-notes.md`: the notes say WHAT to build, this code shows exactly HOW it looked and moved.

- `gen.js`: builds one HTML page. It inlines the app's own stylesheets (`css/*.css`), copies rank plates from `img/rank/`, copies the owner's
  prototype 17 (`docs/prototypes/17-exercise-card-settings.html`) for the long-press code, and ports the app's own seven-segment clock, hourglass and rest
  bracket (`js/ui.js`, `js/gym.js`, `js/wire/10-workout.js`) by reading them from the source files.
- `live.js`: the card in Workout View: kg / reps boxes, Half Reps / Negatives / RIR, tick, set memory (grey hints), the finish-set and reopen-set animations
  (`tuckThen()`, `untuck()`, `tipAnim()`), Kg Step slider, long-press bottom card.
- `session.js`: the Live Workout board: exercise pager, Add Exercise picker, exercise info / Form / Swap sheets, rest timer, dock (clock, dots, Discard, End Workout).

Run: `node docs/prototypes/exercise-card-mockup/gen.js /some/output/dir` writes `ex-mock.html` there (needs Node only; no installs).
This is NOT part of the app: nothing in js/, css/, sw.js or index.html loads it.
