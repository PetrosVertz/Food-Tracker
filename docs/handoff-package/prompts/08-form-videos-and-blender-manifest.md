# 08 Form window follows the attachment + Blender manifest (app side only)

Paste 00-MASTER first. Needs part 06. Notes I2, I3, H22. Blender work is done LATER by Petros in a dedicated month after the app runs: the app must work today with the existing (default) videos and line icons only.

## Build
- `openDemo(exId)` in `js/gym.js`: chosen attachment for that exercise = `exAttach[exId]` or the entry's `att`. Load `form/<exerciseId>/<attachmentKey>`; fall back to `form/<exerciseId>/default` (today's file names) when none is chosen OR the variant file does not exist. Never show a broken image or an empty window.
- Per-attachment how-to text and mistakes (`CUES`, `SPECIFIC`, `MISTAKES` in `js/data/gym.js`) may be overridden per attachment with fallback to the default text. The muscle body map in the Form window uses the attachment's main / also-works muscles.
- Attachment tile model: load `attach/<key>.webm` (MP4 or poster fallback, poster for Reduce Motion, the line icon when the file is missing).
- Generate the render manifest `docs/blender-manifest.md` and `docs/blender-manifest.csv`: one row per exercise x allowed attachment (use `data/cable-exercises-in-app.csv` and the attachment table; mark `default` rows as already existing), plus the 10 attachment turntable renders. Format rules: turntable loop, transparent background, square, webm + poster png, names exactly `attach/<key>.webm`, `form/<exerciseId>/<attachmentKey>.<ext>`.
- Service worker cache list (`sw.js` CACHE): do NOT bump; list new asset folders for the shell branch to include.

## Acceptance
With zero attachment files present the app behaves exactly as today; with one sample variant present it is used only when that attachment is chosen. `check.js --boot --strict`.
