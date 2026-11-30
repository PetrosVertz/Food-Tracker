> The ready-to-use package with a prompt per part, mockups, SVGs and data is in `docs/handoff-package/` (start at its README). Notes H22 are the newest owner answers.

# HANDOFF: build the new exercise card, Exercise Settings, Live Workout, Machine Position and Attachments

Written for the model that will do the coding (a stronger model than the one that made the mockups). The owner (Petros) is not a programmer: explain results in plain words, no code talk. The owner's rule: **everything must be perfect on the mockups first, then the app must match them one to one.** Nothing in this package is built in the app yet. The mockups are the design; the app code is yours.

## 0. Paste-ready dispatch prompt

> Read `CLAUDE.md`, then `docs/HANDOFF-exercise-card-redesign.md` (this file), then `docs/exercise-settings-notes.md` (every owner decision, newest wins), then open the mockups listed in section 2 and the generators in `docs/prototypes/`. Work on ONE branch (`gym-<version>.<n>` style, never `main`). Build in the order of section 5, one phase per pull request if the owner prefers; stop at every "ask the owner" point in section 8. Before each phase say: owner, files, what must stay identical, data risk, tests, stop conditions (CLAUDE.md change workflow). Add a failing test first for any saved-data change. Run `node tools/check.js --boot --strict` before every push. Compare your result with the mockup with the measuring recipe in section 6, not by eye. Do not change `VERSION` or `CACHE`.

## 1. Order of authority

1. The owner's latest message (the newest notes sections H8 to H21 are the final state of the screens and win over older sections) (verbatim ones are in `docs/exercise-settings-notes.md`, which has a contents list at the top). If two notes disagree, the later section wins (A2 over A, H5 over C6, H7 over H6, G2 over G).
2. The mockups (they use the app's own CSS and markup, so spacing, classes and colours are real).
3. `CLAUDE.md` and `docs/architecture/*` (Store only, Phone.* only, AI.* only, strings in `js/data/strings.js` English + Greek, no emoji or text-glyph icons, shared drag helper for anything draggable, `fetchT()` not `fetch()`, colours from theme variables at 4.5:1 in Light too).
4. The existing code: **the code wins over the module map if they disagree**; fix the map row in the same branch.

## 2. The mockups (private artifacts of the owner; regenerate from source if a link is not available)

| Screen | Link | Source in the repo |
|---|---|---|
| Exercise card, Exercise Settings (tab 1), Live Workout (tab 2) | https://claude.ai/artifact/WVYkJC1aK1PjCKbFGgCPqZ | `docs/prototypes/exercise-card-mockup/` (`gen.js`, `live.js`, `session.js`, README) |
| Machine Position window | https://claude.ai/artifact/NmPuAw1FdsTTAjir7MSD6M | `docs/prototypes/machine-position-mockup/gen.js` |
| Attachments menu | https://claude.ai/artifact/76BsDYLLTUFESBbRm1tG69 | `docs/prototypes/attachments-mockup/gen.js` |

Regenerate: `node docs/prototypes/exercise-card-mockup/gen.js <folder>` writes `ex-mock.html` (same for the other two, which write `machine-mock.html` and `attach-mock.html`). Open them in a 390 x 844 browser (Playwright is installed in the cloud image) in dark and Light. The mockups use real app CSS, and several class names of the mockups were collided with app classes during design (`.prow`, `.pi`, `.progress`, `.mrow`, `.chip`): **pick unique names in the app and `grep -n "\.name" css/*.css` before naming anything.**

The Live Workout tab contains code that was ported from the app (seven-segment clock `segSvg`, `hourglass`, `restBracket`, `restFit`, `restLoop`). Do not copy the mockup for those: they already exist in the app; change them only where the notes say (section H, H2, H4).

## 3. What changes, by area (details are in the notes; this is the map to the real code)

| Area | Notes section | Real code to change (from `docs/architecture/module-map.md`) |
|---|---|---|
| Exercise card layout, tick that grows, Half Reps / Negatives / RIR pills, tip pill, top row, set labels "2L" "2R" | C, C2, C3, C4, H3, H6, H7 | `js/gym.js` `cardHtml()`, `extrasHtml()`, `setDrafts()`, `setAdopt()`; `css/workout.css` |
| Finish-set and reopen-set animation, rest timer arrival, tip collapse | C5, H4 | `js/gym.js` `tickSet()`, `renderSession()`, `restBracket()`; `js/wire/10-workout.js` `restLoop()`; use WAAPI transform only, respect Reduce Motion |
| Exercise Settings screen (final layout A2, set markers and sounds B, Kg Step B6) | A, A2, B | `js/gym.js` `openExSet()`, `drawExSet()`, `exSetBack()`, `gOn()`, `hideM()`; `index.html` `#ovExSet`; `js/wire/10-workout.js` |
| Set memory in the new pills, drop sets and failure marks remembered | C6, H5 | `js/gym.js` `setMemory()`, `setSlots()`, `memTypes()`, `memDrop()`; test `tools/set-memory-e2e.js` |
| Live Workout scrolling, exercise menu on swipe up, bottom card | H, H2 | `js/gym.js` `renderSession()`, `showCard()`; `js/wire/04-gym.js` (`[data-endex]` must stop jumping to the picker); `js/wire/10-workout.js`; `js/expick.js` |
| Machine Position window and icon | G2, H6, H7 | new owner for the data (see section 4); `js/gym.js` card |
| Attachments menu, icon and integration with RECOVERY+, strength, progress | H6, H7, I and section 7 here | new owner for the data; `js/recovery-plus.js`, `js/gym.js` (`e1rm`, `tierFor`), `js/progress.js`, `js/rank-v04.js` |

## 4. Saved data and settings (new). The golden rules: never wipe or silently rewrite saved data; old backups must still import; failing test in `tools/store-test.js` first; every new field is optional and "absent = today's behaviour".

Proposed, flagged where the owner has not answered:

- `settings.gx` / `settings.gxEx[exId]` new keys: `kgStep` (`'auto'|1|2.5|5|10`, per exercise, absent = Auto = today's `stepOf()`); `machine` and `attach` (global yes/no for the two icons: **global, never per exercise**, owner decision H7.3); `mkFD` (Failure Drop Set marker on/off). **Owner answered: `mkFD` is its own switch (notes H12).** The owner said Kg Step keeps "Auto".
- `sessions[].exercises[].att` (optional): the attachment used for that exercise in that workout. Absent = default. Never inferred from weights or history.
- Per-exercise remembered choices (a new small map, one owner, in Store): `exAttach[exId] = key` (last attachment) and `exPos[exId] = { pos: [{ n, v }], note }` (Machine Position). Absent = nothing set, and then the app shows no guess.
- `rested` on a live set (screen/live state only, like `dx`), removed on finish: the rest timer rule H4 (a set's rest comes once).
- Nothing else changes in saved workouts. `settings.gxMode` becomes the All Exercises / This Exercise Only pill: old values must still read correctly (read `gxMode` exactly as today).

## 5. Build order (each phase ends with: tests green, `check.js --boot --strict` green, screenshots compared with the mockup)

1. **Card layout and look** (no new data): top row (rank left, Attempt + sore warning centred, gear right; icons for machine / cable placed left of the gear, see H7), title padding, tip pill kinds (progress theme colour, recover = warning red, plain grey; needs a `kind` on the Gym Coach suggestion, `suggestFor()` / `js/gym-intel.js`), opaque kg / reps boxes, grey = hint / theme colour = the user's value rule, 17px symmetric edges, 30px set-number column, "2L"/"2R" labels, equal 8px vertical gaps (the row gap is `!important` in `css/workout.css`: use margins and animate `grid-template-rows`, see C5 build traps).
2. **Half Reps / Negatives / RIR pills, tall tick, Left / Right tick** (C, C4).
3. **Set memory in the new pills, failure and drop set memory (automatic drop stage rows)** (C6, H5). New sets start empty: kg from the set above, reps 0 (this changes the existing "copy the set before" rule and its test).
4. **Finish / reopen animation, tip collapse, rest arrival, green after the collapse** (C5, H4).
5. **Exercise Settings screen** built from the SAME card function as the workout (A2: fixed header and pill, gear opens "All Exercises", preview shows the biggest rank, no helper pills, set markers section, sounds, unilateral, Kg Step slider, long-press bottom card C5b, small blur under the fixed band H3).
6. **Live Workout polish** (H2): End Exercise never jumps; swipe up opens the exercise menu (card follows the finger, spring on release); closing animates the card back to centre; scrolling set list with the fade.
7. **Machine Position window** (G2) and **Attachments menu** (I), the icon rules (H7), after the owner confirms the open points in section 8.
8. **Attachments in RECOVERY+, strength estimates and progress** (section 7), after the owner confirms section 8.

## 6. How to match the mockup exactly (do this, do not eyeball)

Measure with Playwright in both apps at 390 x 844 and compare numbers. Values measured in the mockup (dark): card side padding 16; row template `30px 1fr 1fr 48px`, 8px column gap; set-number badge left edge 17px from the card edge, same as the tick's right edge; Half Reps / Negatives 34px high, RIR pill 24px high, all vertical gaps 8px; the pills end 2px inside the boxes (centre points meet, translate = -(margin + box height / 2 + pill height / 2)); dock clock box 9px from the left and 9px from the top, corner radius `calc(var(--r-card) - 9px)` (11px); rest bracket corner radius 20px, fuse centre line radius 18.5px; bottom card 8px wider each side, glow only along the top (`0 -12px 22px -14px` at 30%). Timings: finish step 1 about 320ms, step 2 about 500ms, easing `cubic-bezier(.4,0,.15,1)`; rest arrival 380ms drop + 960ms growth to the left, `cubic-bezier(.32,0,.12,1)`; clock past one hour 760ms. Use `tools/gesture-frames.js` for frame pacing and write one new e2e per phase (pattern: `tools/workout-card-e2e.js`, `tools/set-memory-e2e.js`, `tools/uni-e2e.js`, `tools/drop-fd-e2e.js`, `tools/timer-seg-e2e.js`).

## 7. Attachments in RECOVERY+, strength estimates and progress (owner rules + proposed design)

Owner rules (final): the chosen attachment plays a role in RECOVERY+, in strength estimates and ranks, and in progress. **If the user has not set anything, nothing changes: the app never guesses what was used and uses the exercise's default exactly as today.** The attachment is saved per exercise (and on the workout's exercise entry).

Proposed design (confirm the product questions in section 8 first):

1. **Data.** `js/data/gym.js` gets an attachment table: for an exercise id, the allowed attachments and, for each, an optional muscle split override (the same shape as the exercise's own muscle percentages `mu`; absent = the exercise's default split). The Attachments menu shows only labels (Main Muscle, Also Works), never percentages (owner, H14). The percentages exist only inside the table that feeds RECOVERY+ and growth as a small, approximate shift; the owner accepts a good-enough estimate. The mockup's numbers are placeholders to seed that table.
2. **RECOVERY+** (`js/recovery-plus.js`, read `docs/architecture/recovery-plus.md`): each counted set adds `exercise muscle % x effort` to each head. With an attachment on that exercise entry, use the attachment's split instead of the default; with none, the default (identical numbers to today, prove it with a test that replays existing saved workouts and compares snapshots). The live sore warning (`exSore`) and next-workout check read the heads of the exercise: they must use the same split. Keep the engine pure (`RecoveryCore`) and add the split as an input, never read the UI. Unmapped custom exercises stay unchanged.
3. **Strength estimates and ranks** (`e1rm()` in `js/progress.js`, `tierFor()` / `rank4For()` in `js/gym.js` and `js/rank-v04.js`): different attachments allow different loads, so a record on one attachment must not silently compare with another. Recommended: when an attachment is set, history, records and the e1RM line for that exercise are kept per attachment (a set with no attachment belongs to the default line exactly as today). Ranks for exercises that have standards keep using the default line unless the owner says otherwise. **Ask the owner** (section 8) before choosing between per-attachment lines and one merged line with a mark.
4. **Progress** (`js/progress.js` `renderProgress()`, Strength by Muscle `sbmSeries()`): Strength by Muscle uses primary movers only; with an attachment set, use its split for the muscle share. Everything else stays as is when unset.
5. **Gym Coach / Athlete OS** read RECOVERY+ through `RecoveryPlus.snapshot()` and `GymIntel.recovery()`: do not add a second reader. If the coach text should mention the attachment, add it to the snapshot / context, never to the prompt directly.
6. Never infer an attachment from weight, rep pattern or history. Changing the attachment later never rewrites old workouts.
7. **Form window and form videos follow the attachment** (owner, for the Blender production): `openDemo(exId)` in `js/gym.js` must take the attachment chosen for that exercise (`exAttach[exId]`, else the one on the workout entry) and load the variant: video / picture `form/<exerciseId>/<attachmentKey>`, falling back to `form/<exerciseId>/default` (today's) when no attachment is set or no variant exists; the how-to steps and mistakes (`CUES`, `SPECIFIC`, `MISTAKES` in `js/data/gym.js`) may carry a per-attachment text, falling back to the default text; the muscle body map in that window uses the attachment's muscle split (point 1). Give the owner a manifest of every exercise x attachment that needs a render, and keep the app working with only the default videos present (graceful fallback, no broken image). Full note: `docs/exercise-settings-notes.md` section I2.
9. **The Gym Coach uses attachments** (owner): it may suggest which attachment to use on an exercise and how to use it, offline first (rule + table), AI only rewords; the user's tap or a clear chat instruction (existing `gcCommand()` / `gcOrder()` with Undo) is the only thing that saves it; never silent. Feed it through `GymIntel` / `AthleteContext` as structured data. Full note: `docs/exercise-settings-notes.md` section I4.
8. **Attachment icons and the spinning 3D model** (owner): every attachment has its own line icon; the tall tile of the Attachments menu shows a slowly spinning 3D model made in Blender instead of a photo. Build the tile so it loads `attach/<key>.webm` (MP4 / poster fallback, poster for Reduce Motion, icon if the file is missing) and keep the delivery list for the owner: `docs/exercise-settings-notes.md` section I3 (turntable loop, transparent background, size and naming).

## 8. Open points: ask the owner before you build these

Answered by the owner (all closed, details in the notes H5, H7, H11, H12, H14, H15): Kg Step keeps Auto; drop sets appear automatically when last time had them; icons by equipment (machines: positions, cables: attachments, both only on flagged exercises such as Lat Pulldown and Seated Cable Row, bench / dumbbell / bodyweight: none); both icons are global switches and ALWAYS show in Exercise Settings; attachments change RECOVERY+, strength and progress and are never guessed; Machine Position = whole numbers, saved per exercise per machine; Failure Drop Set has its own switch (`mkFD`); attachment muscles are shown as Main Muscle / Also Works labels, no percentages (percentages only run quietly inside RECOVERY+ and growth as a tiny shift).

Still open (ask or take the stated default, then tell the owner):
1. Final attachment list and names (current 10 tiles: No Attachment, Rope, V-Bar, Straight Bar, EZ Bar, Lat Bar, Single Handle, Close-Grip Handle, Ankle Strap, Wide Row Bar), the real pictures (Blender) and the exact main / also-works muscles per attachment.
2. Per-attachment records and strength lines, or merged with a mark.
3. Tip pill: an ordinary suggestion is a plain grey pill (assumption); progress = theme colour; recovery / injury = warning red.
4. Dock clock box and card curvature are concentric (11px inside 20px); confirm if "exactly equal radius" was meant.

## 9. Do and do not

- One branch per session, named like `gym-0.7.4.0.5`; never push to `main`; open a PR to `main` only when the owner asks, titled `<branch>: <round> fixes`; list what was done, skipped and what the owner must decide.
- Do not edit `ORIGINAL_NOTES.md` or any refinement package file; record progress only in `docs/refinement/REFINEMENT_TRACKER.md` if a refinement patch applies.
- Do not change `VERSION` (`js/data/config.js`) or `CACHE` (`sw.js`); the last branch of a round bumps both.
- Titles and buttons in Title Case, no emoji, line icons from `svgIcon()`, English and Greek strings together, `fetchT()`, `Phone.haptic()`.
- Anything draggable or swipeable (the exercise swipe, the picker drag, RIR and Kg Step sliders, the Attachment tile glide) uses the shared drag helper in `js/ui.js`: transform only, no blur and no layout reads while moving, spring on release; check frames with `tools/gesture-frames.js`.
- Update `docs/architecture/module-map.md` (Exercise Settings row, card rows, new rows for Machine Position and Attachments), `contracts.md` for any new saved key and `test-map.md` for new tests, in the same branch.
- Known mockup-only helpers that do NOT exist in the app: Settings View / Workout View switch, Attempt Lift / Muscle Sore buttons, rank size switch, name length switch, Set Memory and Reset Workout buttons, Tip kind button, Clock jump button, Rest 20 s / 90 s switch, the Mockup Controls boxes, the simplified Add Exercise picker and the info / Form / Swap / Coach sheets of the Live Workout tab (the app already has real ones).

## 10. Final-state checklist (read last; these are the things most easily missed)

- **Failure Drop Set markers and the set-number press menu stay exactly as in the real app today** (owner, 2026-11-30: "those should stay as they are"). Pressing a set number still opens the existing marker choices (Warm-Up W, Failure F, Drop Set D, and in a drop chain D <-> FD via "Mark As Failure Drop" / "Mark As Plain Drop"; Patch 08 logic in `js/gym.js`: `heLbl()`, the drop-chain code around "a drop chain is the rows flagged drop:true"). The mockup does not redraw that menu. Do not restyle, move or remove it. Only the Exercise Settings Set Markers section keeps its own switch for FD (`mkFD`).
- Set list in the card: no Set / Kg / Reps header; units live inside the boxes ("60 Kg", "8 Reps": upright capitalised unit, only the number slanted; unit grey, faint green on a finished set); Half Reps / Negatives pills show the number first, then the label; only a top and bottom soft blur (20 px, 1 px blur); the list scrolls freely and NEVER snaps by hand; the only snap runs after the rest timer ends or is skipped, gliding (eased, 650 to 1100 ms, touch cancels it) so the bottom of the next set is the bottom of the visible area (H13, H16, H19).
- Top row: rank left; Attempt and sore centred; Machine Position and Attachment icons left of the gear (equipment rule in the live card, always both in Exercise Settings); icon-only grey when off, no box (H17, H20).
- Machine Position: "Set At:" is the only faint text; numbers theme colour starting at 0, whole numbers (G2, H11). Attachments: 10 tiles, diagonal detailed icons, "No Attachment" is a real saved choice and is not the same as "not set" (H9, H14).
- Greek strings for every new visible text; Title Case; no emoji; Light mode contrast 4.5:1.
- Final proof: build each phase, then compare 1:1 against the three mockups with Playwright at 390 x 844 (dark and Light), and run `node tools/check.js --boot --strict`.
