# Prompt 1 for the coding model: build the new Live Workout card, Exercise Settings and Machine Position exactly like the mockups

Paste everything below the line into a fresh Claude Code session on this repo (use the strongest model). The owner, Petros, is not a programmer: explain results in plain words, no code talk.

---

You are going to make the real app match three finished mockups ONE TO ONE. The mockups are the design; the app code is yours. Nothing is built in the app yet.

## Read first, in this order (and nothing else big until you need it)
1. `CLAUDE.md` (rules: Store only, Phone.* only, AI.* only, strings in `js/data/strings.js` English + Greek, Title Case, no emoji or text-glyph icons, `svgIcon()` line icons, shared drag helper for anything draggable, `fetchT()`, theme colours at 4.5:1 in Light too).
2. `docs/HANDOFF-exercise-card-redesign.md` (map from area to real code, saved-data proposals, build order, measuring recipe, final checklist in section 10).
3. `docs/exercise-settings-notes.md`: every owner decision. Newest wins: sections H8 to H21 are the final state and win over older sections (A2 over A, H5 over C6, H7 over H6, G2 over G, H13 over H8 and H10, H16 over H13's snap, H14 over H9's percentages).
4. `docs/architecture/module-map.md`, `contracts.md`, `test-map.md` only for the rows you touch.
5. The mockups and their generators: `docs/prototypes/exercise-card-mockup/` (`gen.js`, `live.js`, `session.js`) and `docs/prototypes/machine-position-mockup/gen.js`. Private artifact links: exercise card https://claude.ai/artifact/WVYkJC1aK1PjCKbFGgCPqZ, Machine Position https://claude.ai/artifact/NmPuAw1FdsTTAjir7MSD6M. Regenerate with `node <generator> <folder>` and open in a 390 x 844 Playwright page, dark and Light. Mockup code uses the app's real CSS and markup. Do NOT copy mockup-only helpers (Settings View / Workout View switch, Mockup Controls, Attempt / Sore buttons, size switches, the simplified picker and info / Form / Swap sheets): the list is in handoff section 9. Several mockup class names were renamed to dodge app classes; pick unique names and `grep -n "\.name" css/*.css` first.

## Scope (what to build)
A. **Exercise card** (live workout and the preview): top row (rank left; Attempt and sore centred; Machine Position and Attachment icons left of the gear by equipment rule; gear), centred title, meta line, Form / Swap pills, tip pill (shrinks and slides behind on first set; grey plain, theme-colour progress, warning-red recovery), set rows `30px 1fr 1fr 48px` with opaque boxes, units INSIDE the boxes ("60 Kg", "8 Reps": capital K / R, only the numbers slanted, unit grey, faint green when the set is finished), NO Set / Kg / Reps header, Half Reps and Negatives pills with the number first then the label between − and +, RIR slider pill (only in Workout View, tap or drag), tall growing tick, grey = hint or memory, theme colour = the user's own value, green = finished.
B. **Set memory** (C6): each set remembers Half Reps / Negatives / RIR / failure / drop sets, grey until touched; a new set starts empty (kg from the set above, reps 0, extras 0); drop sets appear automatically if last time had them.
C. **Finish and reopen animations** (C5), **rest timer arrival** (drop then grow), **rest memory** (`rested` per set: untick keeps the timer running, retick does not restart, a finished rest never returns for that set), **dock clock expansion** past one hour (H4).
D. **Set list scrolling**: freely scrollable, soft top and bottom blur only on the side with more content (20 px, 1 px blur), NO snapping by hand. The ONLY snap: when the rest timer ends or is skipped, if the next set is not whole, the list glides (eased, 650 to 1100 ms, touch cancels) so the bottom of that set is the bottom of the visible area; if it fits, nothing moves (H13, H16, H19).
E. **Exercise Settings screen** (A2 final layout, B, Kg Step with Auto, Set Markers and Sounds, Unilateral Set Finishing): fixed header and pill, live preview is the real card, tap items to grey (icon-only grey, no box), both Machine Position and Attachment icons ALWAYS visible here so they can be switched off (global switches), `mkFD` Failure Drop Set has its own switch (H12), pill "All Exercises / This Exercise Only".
F. **Live Workout board** (H, H2): the session around the card: swipe between exercises, exercise menu, picker full-screen with swipe-up open and animated close, add exercise, End Workout / Discard, info / Form / Swap sheets use the app's REAL ones.
G. **Machine Position window** (G2, H7, H11): first-time edit mode, pills add rows (icon, name, "Set At:" faint label, stepper in one pill), numbers theme colour starting at 0, whole numbers only, saved per exercise per machine, saved read-only view with an Edit pill, note box, full-width Save, long names scroll with edge fades.

## Hard rules
- **The set-number press menu and the Failure Drop Set / drop-chain markers in the real app stay exactly as they are** (H21). Do not restyle, move or remove them.
- Never wipe or silently rewrite saved data; old backups must still import; for any saved-data change add a failing case to `tools/store-test.js` FIRST. New fields optional, absent = today's behaviour. Proposed keys are in handoff section 4 (`kgStep`, `machine`, `attach` as global switches, `mkFD`, `exAttach`, `exPos`, `sessions[].exercises[].att`, `rested` is live state only).
- Anything draggable (RIR and Kg Step sliders, picker pull, exercise swipe) uses the shared drag helper in `js/ui.js`: follow the finger 1:1 with `transform` only, no blur and no layout reads while moving, spring on release. Verify frames with `tools/gesture-frames.js`. Animations are WAAPI transform / opacity, respect Reduce Motion.
- Strings: every visible text in `js/data/strings.js`, English + Greek, last `Object.assign` that sets the key wins.
- Branch `gym-<version>.<n>` style, never `main`, never change VERSION or CACHE. One phase per commit group.

## Before each phase say
owner, files, what must stay identical, data risk, tests, stop conditions. After each phase: `node tools/check.js` while working; `node tools/check.js --boot --strict` before pushing; screenshots at 390 x 844 (dark and Light) compared with the mockup using the measuring recipe (handoff section 6: padding 16, 8 px vertical rhythm, 17 px symmetric edges, 9 px dock clock inset, 11 px inside 20 px curves, 34 px pills, 24 px RIR). Do not eyeball.

## Stop and ask the owner when
the handoff section 8 "Still open" list applies to what you are building, when a mockup and the real app logic disagree, or when anything would change saved data in a way not listed. Finish with a plain-words summary: what was done, what was skipped and why, what Petros must decide. Open a pull request only if asked.
