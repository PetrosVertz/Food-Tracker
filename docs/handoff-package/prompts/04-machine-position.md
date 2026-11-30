# 04 Machine Position window

Paste 00-MASTER first. Mockup: `mockups/machine-position.html`. Notes: G2 (final), H5, H7, H11, H17. Source: `docs/prototypes/machine-position-mockup/gen.js`.

## Build exactly this
Opens from the Machine Position icon (machines; also the flagged cable exercises Lat Pulldown and Seated Cable Row). A window in the app's window style.
- **Name card** at the top: the machine / exercise name (long names scroll with edge fades), colour-coded sub line "Machine · Chest" with `gymInk`; in the saved read-only view an Edit pill sits in the name card.
- **First time (nothing saved) = edit mode:** pills for the position names the machine needs (seat height, back pad, lever, handle, foot plate...; suggested names per machine in the mockup) add rows when tapped. Each row is ONE pill: a small WHITE icon (not theme colour), the position name, then the faint label "Set At:" (ONLY that label is faint) and a stepper [minus] number [plus] where the number is ALWAYS theme colour, starts at 0, WHOLE NUMBERS only.
- Note box (free text), full-width Save button. After Save: read-only view; Edit returns to edit mode.
- **Saved per exercise, per machine. It always keeps the user's LATEST saved positions.** Never guess or pre-fill from other users or history. Saved key proposal: `exPos[exId] = { pos: [{ n, v }], note }` (one owner in Store, optional; absent = nothing saved).
- Opens from the icon with nothing saved straight into edit mode.

## Saved data and tests
Failing `tools/store-test.js` case first; export/import round-trip; strings English + Greek. Acceptance: screenshots match, numbers whole only, latest save wins, `check.js --boot --strict`.
