# 02 Exercise Settings screen

Paste 00-MASTER first. Mockup tab 1 "Exercise Settings". Notes A, A2, B, B6, D, H5, H11 to H12, H17, H20, H22. Real code: `js/gym.js` `openExSet()`, `drawExSet()`, `exSetBack()`, `gOn()`, `hideM()`; `index.html` `#ovExSet`; `js/wire/10-workout.js`. Saved data: `settings.gx`, `settings.gxEx[exId]`, `settings.gxMode`. Today's screen has 5 sub-pages + "Settings Set Individually" + a first-time question: replace them with the new single screen, read old values exactly as before.

## Build exactly this
**Header (fixed, never scrolls):** back arrow (no circle), centred title "Exercise Settings", under it a two-option pill "All Exercises | This Exercise Only" with the app's tab-pill sliding animation. Everything below scrolls behind a solid page-colour band with a tiny see-through blur (6px) and a soft 3px fade under the header (static blur only).
**Live preview card = the real card (part 01)** in Settings View (no live ticking). Tap any item on it to grey it out (icon-only grey, no square; number boxes and pills grey out as a whole); tapping again re-enables. Core items (set number, boxes, tick, gear, set number) cannot be switched off and show no X. The Machine Position and Attachment icons are ALWAYS visible here (global switches). Greying an item in "All Exercises" applies to every exercise; in "This Exercise Only" the exercise gets its own choices; first change copies from All; "Rank, Attempt, Suggestion and Sounds always apply to all" (note text in the mockup).
**Set Markers section under the card:** title "Set Markers" centred with its line, then centred pills: Warm-Up (W), Failure (F), Drop Set (D) and Failure Drop Set (FD, its OWN switch `mkFD`, owner H12). Tapping a pill stops offering that marker when the user taps a set number. This does NOT change the set-number press menu itself (H21).
**Sounds + Unilateral:** a divider, then Workout Sounds and "Unilateral Set Finishing" chips, then the Kg Step slider pill (Auto, 1, 2.5, 5, 10; per exercise; absent = Auto = today's `stepOf()`), and the small note "Unilateral Set Finishing combines the two ticks into one that finishes both sides."
**Back behaviour:** back from Settings returns to wherever it opened (workout or page).

## Saved data (failing test first)
`gx.kgStep` (per exercise), `gx.machine`, `gx.attach` (global booleans), `gx.mkFD`; old backups import unchanged; absent = today's behaviour. All strings English + Greek.

## Acceptance
Screenshots of Settings in All and This-Exercise modes, dark + Light, match the mockup; greyed items keep layout; both icons switch off and the live card follows. `check.js --boot --strict`.
