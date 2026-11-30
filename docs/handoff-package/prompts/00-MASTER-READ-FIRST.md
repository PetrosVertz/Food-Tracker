# 00 MASTER (read first, paste into every session, then paste the part prompt)

You are the coding model for Petros' app "Food Track · Gym Buddy" (plain HTML/CSS/JS PWA, no build step, repo: PetrosVertz/Food-Tracker). Petros is NOT a programmer: explain results in plain words, no code talk. The design is finished and lives in three interactive mockups. Your job is to make the real app match them ONE TO ONE, in small safe steps, without breaking anything that exists.

## The package (this folder, `docs/handoff-package/`)
- `prompts/` the parts. Do ONE part per session and one branch per session. Order: 01 card, 02 settings, 03 live workout board, 04 machine position, 05 attachments menu, 06 attachment link to exercises (data + saved choice + filter label), 07 recovery / strength / progress, 08 form videos + Blender manifest, 09 gym coach. 01 to 04 do not depend on 05 to 09. 06 needs 05.
- `mockups/` three self-contained HTML files. Open in a 390 x 844 browser, dark and Light. They use the app's REAL CSS and markup.
- `svg/` the attachment icons (plain and diagonal) and the two top-row icons, as files.
- `data/attachments.json` (10 attachments, main / also-works muscles, seed split) and `data/cable-exercises-in-app.csv` (the 50 cable exercises that exist today).
- `screenshots/` reference images.
- The full owner decisions: `docs/exercise-settings-notes.md` (newest sections H8 to H22 win), the map and rules: `docs/HANDOFF-exercise-card-redesign.md`. Generators: `docs/prototypes/exercise-card-mockup/`, `machine-position-mockup/`, `attachments-mockup/` (`node <folder>/gen.js <output folder>` rebuilds each mockup).

## Authority
1. Petros' newest words (notes H22, then H21 down to H8, then older). 2. The mockups. 3. `CLAUDE.md` + `docs/architecture/*` (module map, contracts, test map). 4. The existing code: the code wins over the map if they disagree; fix the map row in the same branch.

## Non-negotiable rules (from CLAUDE.md, repeated)
Store only for saved data, Phone.* for device, AI.* for AI, `fetchT()` not `fetch()`, `Phone.haptic()`. Every visible text in `js/data/strings.js` in English AND Greek (the last `Object.assign` that sets a key wins). Titles and buttons in Title Case. No emoji or text glyph icons: `svgIcon()` line icons. Colours from theme variables, readable at 4.5:1 in Light too (accent as text: `var(--t-accent-ink,var(--t-accent))`). Anything draggable or swipeable uses the shared drag helper in `js/ui.js`: 1:1 finger follow with `transform` only, no blur and no layout reads while moving, spring on release; check frames with `tools/gesture-frames.js`. Animations: WAAPI or CSS transform / opacity, respect Reduce Motion. Never wipe or silently rewrite saved data; old backups must still import; for any saved-data change write a failing case in `tools/store-test.js` FIRST. Never push to `main`; branch named like `gym-<version>.<n>`; do not change VERSION (`js/data/config.js`) or CACHE (`sw.js`). Grep before deleting anything. Pick unique CSS class names (`grep -n "\.name" css/*.css`): the mockups had to rename several that collided with app classes (`.prow`, `.pi`, `.progress`, `.mrow`, `.chip`, `.bt`).

## Things that must NOT change (owner)
- The set-number press menu and the Failure Drop Set / drop-chain markers (D <-> FD, "Mark As Failure Drop" / "Mark As Plain Drop") stay exactly as in the app today.
- Ranks keep using the default exercise line; attachments never change a rank.
- Nothing the user has not chosen is ever guessed (attachments, machine positions).
- Mockup-only helpers do not exist in the app: Settings View / Workout View switch, Attempt Lift / Muscle Sore buttons, rank-size and name-length switches, Set Memory and Reset Workout buttons, Tip kind / Clock jump / Rest 20 s-90 s buttons, the "Mockup Controls" box, the equipment test buttons.

## How to work, every part
1. Say first: owner (feature owner in `docs/architecture/module-map.md`), files you will touch, what must stay identical, data risk, tests, stop conditions. 2. Read only the files the module map names, then `rg -n` for callers. 3. Small reversible commits. 4. `node tools/check.js` while working; `node tools/check.js --boot --strict` before every push (a skipped check is not a pass). 5. Measure against the mockup with Playwright at 390 x 844, dark and Light, numbers not eyeballing (the measuring list is in part 01). 6. `git fetch origin main` and rebase if main moved before pushing. 7. Update `docs/architecture/module-map.md`, `contracts.md`, `test-map.md` for anything you add or move, in the same branch. 8. Finish with a plain-words summary: done, skipped and why, what Petros must decide. Open a PR to `main` only when asked, titled `<branch>: <part>`.
