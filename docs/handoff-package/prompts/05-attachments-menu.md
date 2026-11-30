# 05 Attachments menu (the window)

Paste 00-MASTER first. Mockup: `mockups/attachments-menu.html`. Notes: I, I3, H9, H14, H20, H22. Source `docs/prototypes/attachments-mockup/gen.js`. Assets: `svg/attachment-*.svg` (plain) and `svg/attachment-*-diagonal.svg` (as shown in tiles), `data/attachments.json`.

## Build exactly this
Opens from the Attachment icon in the card (cable exercises, flagged both-icon exercises). Window: back arrow, centred title "Attachments", name card ("Rope Pushdown", `Cable · Triceps` coloured with `gymInk`, on the right "Using <name>" in theme colour or "Nothing picked yet" grey).
**Grid:** exactly 10 tiles in a symmetric 2-column grid, dense flow: No Attachment, Rope, V-Bar, Straight Bar, EZ Bar, Lat Bar, Single Handle, Close-Grip Handle, Ankle Strap, Wide Row Bar. Each tile: a picture area with the detailed line icon tilted -38 degrees (use the diagonal SVGs; 74px) on a card2 -> sel gradient, a small "Icon" label placeholder (remove when real art arrives), the name below, a theme tick circle when it is the chosen one. Selected tile: accent border.
**Detail tile:** tapping a tile makes it keep its place and opens a tall tile (two rows) on the OPPOSITE column: the name, a picture box with the spinning model (`rotateY` 5 s loop; real 3D from Blender later, poster/line icon until then, no spin with Reduce Motion), then "Main Muscle" (one chip, outlined in the muscle colour) and "Also Works" (chips); NO percentages anywhere; for No Attachment the text "Plain cable end. Nothing shifts, this is the baseline." Button "Use This" (theme) or "Remove" (neutral). Other tiles move with a FLIP animation (360 ms, `cubic-bezier(.32,0,.12,1)`, transform only); the detail tile scales in from the side.
**Behaviour:** Use This saves for this exercise, shows a toast "<name> saved for this exercise" and closes the detail; Remove returns the exercise to "not set" (distinct from No Attachment, which is an explicit choice); the card's meta line immediately shows the name next to the equipment (part 01 / 06).
**NOT in the picker:** the attachment is never a filter in the exercise picker or exercise menu (owner H22).

## Data
Table in `js/data/gym.js` from `data/attachments.json`: key, English + Greek name, main muscle, also-works muscles (use the app's muscle ids from `GROUPS` / exercise `mu`), approximate split (hidden, used by part 07), colours by muscle group (`GROUPS`). Final names are approved; muscle assignments are good-enough estimates, ask Petros to review the table once.

## Acceptance
Screenshots of grid and a detail tile in dark + Light vs the mockup; tile glide frames; keyboard/VoiceOver labels ("Rope, selected"); strings English + Greek; `check.js --boot --strict`.
