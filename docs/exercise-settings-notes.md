# Exercise Settings + Exercise Card redesign: owner notes (Petros)

Working notes from the mockup sessions. This file is the list to build from; the mockup alone is not enough.
Mockup (private artifact, may be re-published): https://claude.ai/artifact/WVYkJC1aK1PjCKbFGgCPqZ
Mockup source is generated from the app's own CSS and card markup (`css/*.css`, `docs/prototypes/17-exercise-card-settings.html`, `cardHtml()` in `js/gym.js`), so spacing and classes match the real card.
Status: DESIGN ONLY. Nothing here is built in the app yet. Latest owner message wins if two notes disagree.

## A. Exercise Settings screen (replaces today's list of 5 sub-pages + "Settings Set Individually" switch + first-time question)
1. Header: plain back arrow on the left (no circle, no X), title "Exercise Settings" centred.
2. Under it: the app's own tab pill with its sliding animation: `All Exercises` | `This Exercise Only`. Opens on All Exercises.
3. Note line under the pill: "Changes apply to every exercise." / for one exercise: it follows All Exercises until something is changed.
   - In "This Exercise Only" a reset button "Use All Exercises" appears once the exercise has its own choices.
   - Rank, leaderboard Attempt, Suggestion (tip) and Workout Sounds are shared by all exercises today (see `GX_EACH` in `js/gym.js`): they keep applying to all, and the screen says so when tapped. (Assumed; owner has not objected.)
4. Under that: "Live Preview" = the real card of the exercise whose gear was pressed, with EVERY optional item switched on and in its real place. Tap an item to turn it off, tap again to turn it back on. Press and hold explains what it is.
5. Turned-off item look: greyed AND shaded (darker), NO X, no line through it. (Earlier idea of an X was dropped.)
5b. Items that are only an icon (rank plate, leaderboard Attempt trophy, sore-muscle warning): grey the icon itself and darken it a little. Do NOT draw a grey square or box behind it. Pills, boxes and chips with a background get the shading over their own shape.
6. A turned-off item is removed from the card in the live workout.
7. Items that are always on (set number, kg, reps, tick, name, gear, New Set, End Exercise): tapping gives a small shake, never turns off.
8. Preview has two helper switches (mockup only, optional for the app): Settings View / Workout View (shows the card as the workout would, off items hidden), and Short Name / Long Name.

## B. Under the preview card: Set Markers section (same tab, below the card)
1. Title "Set Markers" and its line are centred. Every pill inside is centred.
2. Four pills in 2 x 2: Warm-Up (W), Failure (F), Drop Set (D), Failure Drop Set (FD). Tap = off/on. Off = not offered when tapping a set number.
3. A thin divider, then two pills side by side: `Workout Sounds` and `Unilateral Set Finishing`.
4. Small note under: Unilateral Set Finishing combines the two ticks into one tick that finishes both sides.
5. The set rows W / D / FD are NOT drawn on the preview card any more (card is shorter).
6. Unilateral Set Finishing off = Left and Right show two separate normal ticks. On = one tall tick spanning both.
7. OPEN QUESTION (ask owner): Failure Drop Set has no setting today (only W, D, F exist as `mkW`, `mkD`, `mkF`). A new key `mkFD` would be a new saved setting. Needs owner OK (saved-data rule) or make FD follow Drop Set.
6. Directly under Workout Sounds and Unilateral Set Finishing (8px gap, same pill style, full width): ONE long pill with the title inside it on the left, a small plus-over-minus icon and the words "Kg Step" (capital K, lower-case g), then the choices on the right inside the same pill: Auto, 1, 2.5, 5, 10 (the unit is in the title). The picked choice is filled with the theme colour. It sets how much the minus and plus on the kg box add or take away. Follows the All Exercises / This Exercise Only switch like the other settings. NEW SAVED SETTING (needs the owner's OK like `mkFD`): suggested key `kgStep` in `settings.gx` / `settings.gxEx[exId]`, values 'auto' | 1 | 2.5 | 5 | 10; unset = Auto. Auto keeps today's rule exactly: `stepOf()` in js/wire/06-launcher-logging-shop.js (dumbbell 2, kettlebell 4, bodyweight 2.5, band 1, everything else 2.5; cardio and holds unchanged; the reps box always steps by 1). The owner listed the choices as 2.5, 5, 1 ... 10 (voice text was unclear): the mockup uses 1, 2.5, 5, 10 plus Auto. Confirm the list. The first plus on an empty box still takes the suggestion before stepping.

## C. Exercise card layout (live workout card AND preview; the same change applies to the real card)
1. Top row: rank plate top-left, gear top-right. Rank plate centre and gear centre sit the same distance from the top edge and from their side edge (equal inset, about 8px plus half the icon). Owner wording: centre the plate on the point where the card's corner curves stop.
1b. Rank plate size: the 15 plates are different sizes by design (Bronze III 5 kg is the smallest, Diamond I 25 kg the biggest, all in a 64x64 viewBox; `img/rank/README.md`). The card must work for all of them. Checked in the mockup with Bronze III, Gold II and Diamond I (use the Smallest / Gold II / Biggest switch). With the 52px plate, Diamond I almost touched a long title, so the plate is drawn at 46px inside a 50px button and the top row is inset 9px (was 56px button, 52px plate). The gear mirrors the plate: same distance from the top and from its side edge. Check Diamond I against a long title and the card's rounded corner when building.
2. Between them, centred: leaderboard Attempt (trophy) button, and to its right the sore-muscle warning. If only one of the two is on, it moves to the exact centre. If both are off, the row is empty.
3. Exercise title sits directly under this row (much higher than today) to give room to the useful parts.
4. Long title: fades out at the left and right edges and scrolls slowly like other titles in the app (`mqHtml` / `mqFit`, `.mq` in css/layout.css). Fade only when it does not fit. The fade only exists on a side that has hidden text: at the start the first letter on the left is crisp (no fade) and the left fade grows as it scrolls; at the end the last letter on the right is crisp (no fade). Mockup does this with two animated variables `--fl` / `--fr` (registered with `@property`) driven by the same timing as the scroll in `mqFit`; the real `mqFit` / `.mq` in js/ui.js and css/layout.css would need the same change, and it is shared by other titles (Food Library cards, Shopping rows, RECOVERY+ tiles), so apply it only to the exercise title unless the owner says otherwise.
5. Tip line: a smaller, faint rounded pill (accent tint, thin outline) so it looks pressable. Shown only on the first set, only for an exercise done for the first time, and gone once the first set is finished. The app already does this (`gOn('tips') && !x.ended && sug && sug.est && !x.sets.some(s => s.done)` in `cardHtml()`); only the look changes.
6. Set 1 block, columns: set number | kg | reps | finish tick.
   - Under kg and reps, when enabled: Half Reps (under kg) and Negatives (under reps) pills, then a RIR pill on its own row.
   - Half Reps / Negatives pills: full width of the box above them (same left/right edges), height about 34px, a minus on the left and a plus on the right (like the kg/reps boxes), label and number in the middle. Number is grey at 0 and the user's theme colour above 0. Whole pill can be turned off in settings.
   - RIR: one slim big pill (about 24px high), same width as the kg+reps boxes together, "RIR" label then 0 to 5. Starts on 0. The marker is grey at 0 and the user's theme colour on 1 to 5. In the live workout a number can be tapped, or the marker slid with the finger (use the shared drag helper in js/ui.js: follow the finger 1:1 with transform only, spring on release).
   - In the SETTINGS preview the RIR pill is one big button: tapping any part of it (label, numbers) only turns RIR off/on. No sliding, no selecting a number, no plus/minus counting there. Those only work in the live workout.
   - RIR enabled while Half Reps and Negatives are disabled: in the live workout RIR takes the place of the Half Reps / Negatives row (no gap) and the finish tick is sized for the rows that exist. (Settings preview may keep the fixed layout.)
7. Finish tick height follows what is open: only kg and reps = the normal small rounded square; Half Reps and/or Negatives = tall enough for kg row + that row; plus RIR = taller again. Same idea as the existing Left/Right tall tick (`.setrow.lmerge .sok`).
8. All tall ticks (set 1 and the Left/Right merged tick) share the same corner curve as the normal tick (`--r-input`) and the same check icon size (22px for tall ones, 18px for normal). Today the Left/Right tick has a rounder 14px corner and a 24px icon (`.exc.unib .setrow.lmerge .sok` in css/workout.css): make it match.
9. Set markers (W / D / FD) rows are shown in the workout only when used; they are no longer part of the settings preview card.

## C2. This is also the live workout card
The card in the mockup (Workout View) is exactly how the card should look and behave inside the real workout. The Settings View differs only in that off items stay visible (greyed) and nothing can be slid or counted. The same card markup and CSS serve both, so the settings preview must be built from the same card function as the workout, not a copy.

## C3. How the Workout View demo behaves (copies what the app already does; do not change the logic)
- kg and reps boxes: grey dim placeholder = suggestion; typed or stepped value = opaque grey italic; a finished set = green boxes and a green tick.
- Steps: kg 2.5, reps 1; the first plus on an empty box takes the suggestion itself (`stepSet()` in js/wire/06).
- Ticking a set with empty boxes uses the suggestions; ticking again reopens it (`tickSet()` in js/gym.js). A finished set hides its Half Reps / Negatives / RIR row, so its tick shrinks back to one row (`extrasHtml()` returns '' when the set is done). The draft values are kept with the set.
- With the merged Left/Right tick one tap finishes both sides; with Unilateral Set Finishing off each side has its own tick.
- New Set adds a set whose suggestion is the last set's values. End Exercise turns the card into the "Exercise Done" line; Reopen undoes it.
- The tip pill disappears as soon as any set is finished.
- Not in the demo: the rest timer, warm-up / drop / failure marker cycling on the set number, PR celebrations.

## C4. Micro adjustments (latest)
- Plus and minus on the kg, reps, Half Reps and Negatives boxes are NOT faint: full text colour, full opacity (today `.gymsbox button` is muted at opacity .7), and exactly centred in the box. Draw them as small line icons (svgIcon style, 13px, stroke 2.6), not "+" and "-" text glyphs, so they centre properly. On a finished (green) set they take the green.
- Half Reps / Negatives pill: label and number are spaced apart (about 7px) with the label shrinking with an ellipsis if needed, never the number.
- Symmetry: the gap from the card's left edge to the set-number badge equals the gap from the finish tick's right edge to the card's right edge, and the New Set / End Exercise buttons use the same two edges. Measured in the mockup at 390px: 17px on both sides (card padding 16 + 1). The set number badge is left-aligned in its column (not centred in 40px) and the "Set" header is centred over it. Re-measure after building.

- Kg and reps numbers: a value the user typed or stepped (not the dim suggestion) is drawn in the user's theme colour (`--t-accent-ink`, readable in Light too); the suggestion stays dim grey; a finished set is green as before. (Mockup: `input:not(:placeholder-shown)`.)
- Column widths: the set-number column is 30px (the badge width) instead of 40px, so the gap between the set number and the kg box is the same 8px as between kg and reps and between reps and the tick. The kg, reps, Half Reps, Negatives and RIR boxes therefore grow about 5px each and start further left. Applies to the Set header too. Row template: `30px 1fr 1fr 48px`, gap 8px. Replaces the 40px column in `.exc.unib .setrow` / `.sethead` in css/workout.css.

## C5. Finish-set and reopen-set animation (set 1 style block with Half Reps / Negatives / RIR open)
Finish (tick a set), about 700ms in two steps. The boxes turn green at once.
 1. RIR goes first (about 280ms): the numbers fade and the pill narrows around the middle of the reps / Negatives column (roughly where the 4 is) into a small "RIR" pill (about 56 x 20, with the picked number if above 0).
 2. Then (about 420ms) the small RIR pill, Half Reps and Negatives all move up TOGETHER and disappear behind the kg and reps boxes, while the extra rows close upwards so the card and the tall tick shrink smoothly. If there is no RIR, only step 2 plays; if there are no Half Reps / Negatives, the small RIR pill goes up alone.
 3. Nothing fades and nothing is cut: the pills are hidden by the boxes being in front of them. So the kg and reps boxes must be OPAQUE while this plays (a finished set's green is `--t-done-soft`, which is see-through: draw it as a solid card colour first, then the green on top) and sit above the pills (z-index). The small RIR pill and the two pills sit below the boxes in stacking order.
 4. The RIR value stays saved with the set. No chip is left on the finished card (owner changed this: it goes behind the reps box together with Negatives).
Reopen (tick a finished set again): the exact reverse. First the rows open downwards and Half Reps, Negatives and the small RIR pill come down from behind the boxes together; then the RIR pill opens up into the full pill and its numbers fade in. Picked RIR and counts are kept.
Stop points are centres, not fixed distances (owner request): each pill and the small RIR pill ends where its own centre meets the kg / reps box centre once the rows have closed (translate = -(box height / 2 + its height / 2) from the closed row's start). Nothing may end above the boxes. The tip pill (if shown, first set only) collapses by height, margin and padding during step 1 so the boxes reach their final place BEFORE everything goes behind them; no jump at the end. On reopen it is the reverse: pills come down, then the tip opens and RIR opens.
Spacing (owner: it was wrong, now measured): 8px between the kg / reps boxes and the Half Reps / Negatives pills, 8px between those and the RIR pill, 8px between the last of them and the next set row (the pills had 0px above them until the margin rule got enough weight to beat `.sxb`). Timing after the owner asked for smoother: step 1 about 320ms, step 2 about 500ms, easing cubic-bezier(.4,0,.15,1).
Build traps found while testing (all measured in the mockup, check again in the app): (1) `.setrow{gap:var(--s2)!important}` in css/workout.css stops any animation of the row gap, so the extra rows must not use the grid row gap: set the row gap to 0 for this block and give Half Reps / Negatives / RIR `margin-top: 8px` and `align-self: start` instead, then animate only `grid-template-rows` (the tracks include the margin). (2) A pill in a 0px-high row is centred by `align-items:center` and pokes out above the boxes: that was the "small line above the brackets". With `align-self:start` the final translate is -(margin + box height / 2 + pill height / 2) and each pill ends fully inside the box (checked: pill ends 2px inside top and bottom, RIR chip 9px). (3) The tip pill sits in a flex column with a gap, so collapse it to height 0 with `margin-bottom: -gap`, otherwise the card jumps by the gap when the tip is removed. Verified: no jump in height or box position at the end of finishing or reopening a set.
Rules: transform only for the pills (no blur, no clip, no opacity change), grid-row sizes animate for the card height, easing in/out (about cubic-bezier(.45,0,.15,1)), respect Reduce Motion (no animation, instant), ignore taps while it plays (about three quarters of a second). Use the shared drag/animation helpers where they exist in js/ui.js. Mockup code: `tuckThen()`, `untuck()`, `pillsOut()` in the generator's live script.

## D. Things that must not change
- Saved workouts and sets (`sessions`, `gymPlan`): nothing about logged sets changes. Hiding a control only hides it; anything logged earlier with it stays saved.
- Existing settings keys keep their meaning: `settings.gx`, `settings.gxMode`, `settings.gxEx[exId]`. Adding `mkFD` needs the owner's OK first (see B7). `settings.gxMode` ('all' / 'each') becomes the All Exercises / This Exercise Only choice; old values must still read correctly.
- Drag/slide: shared drag helper only. Haptics: `Phone.haptic()`. Visible text in `js/data/strings.js` (English + Greek), Title Case, no emoji or text glyph icons (the mockup's "−" and "+" must use the same glyphs/icons as the kg boxes in the real card).
- Workflow: one branch, tests (`node tools/check.js --boot --strict`), change the module-map row for Exercise Settings in `docs/architecture/module-map.md` in the same branch.

## E. Not started: Food Library tabs
Rough mockup exists on the first artifact page (pill strip with counts, or icon tab bar). The owner has not given direction yet. Do not build.
