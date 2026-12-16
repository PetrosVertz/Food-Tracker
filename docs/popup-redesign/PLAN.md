# Pop-up redesign — implementation plan (Petros approved the designs; code starts here)

Designs (hand-built, not app code): Design board https://claude.ai/artifact/QU9WVRUzWX7NGGtgCkQ8uX · Review Deck https://claude.ai/artifact/KHcKxv8ZLZZAFYJxegTvXm.
Owner scope (Petros, Dec 2026): ONLY the windows reviewed together + the Food and Supplements windows. **Touch nothing else.**
Everything below keeps the app rules: Store only, Phone.* only, AI.* only, strings EN + GR in `js/data/strings.js`, no emoji icons (`svgIcon()`), shared drag helper for anything draggable, theme colours with 4.5:1 in Light mode, `check.js --boot --strict` before any push, never push to `main`, no VERSION / CACHE change.

## The one look (shared foundation, built first, used by every window below)
Frosted sheet · fixed heights S 270 / M 470 / L 700 / T tall (Finished Workout) / Full · 16 px side margin · back arrow on the left only (never an X) · centred Title Case title with an optional line icon on its left · mostly pills · no hint text · big numbers with a small unit · windows that fit never scroll (only real lists, with a fade) · accent = the user's theme colour (Records + post-workout window = fixed green, stars = fixed gold).
Shell owner (`css/glass.css` / `css/base.css` / `css/theme.css` sheet block, `js/ui.js` sheet helpers). Foundation = classes only (`.sheet.s/.m/.l/.t`, `.hd` title row, `.pillrow`, `.dl` centred section title with fading lines) — no window is changed by it until it opts in.

## Reviewed windows (14) → where they live today
| Design | Real window (index.html id) | Code | Notes / data risk |
|---|---|---|---|
| Rank Up cards (button "Next", before Finished Workout; ranks never change during a live workout) | `#ovRank` | `js/rank-fx.js`, `js/wire/04-gym.js` `endWorkout` | Real app already plays Rank Ups first; check the Rank Down order (plays after the summary today) — **ask Petros**. No data. |
| Finished Workout (flag icon, name + date line, Highlights, Records, Gym Coach card, Effort slider) | `#ovSummary` / `#ovSum…` | `js/gym.js` `showSummary`, `js/wire/10-workout.js` | **Effort = new saved data** (`docs/architecture/contracts.md` › Planned). Failing case in `tools/store-test.js` FIRST; old backups must still import; never silently rewrite sessions. Quiet data for Athlete OS / RECOVERY+ / Athlete profile (connect when built). |
| Save As New Workout (changed version with What Changed; empty-workout version) | `#ovSaveTpl` | `js/gym.js` `askSaveTpl`, `tplChangeOf` | Today it only asks after empty workouts → must also ask after a changed established workout. Saves a new `tpls` record only (never edits the old one). |
| Workout Streak | `#ovStreak` | `js/streak.js` `drawStreak` | Display only. "Best Streak", "This Week" tiles, weekday letters blue, Streak Freeze `1/1` + "Complete 5 workouts in a week to earn 1". |
| Achievements (44, sorted by difficulty, gold stars) | `#ovAch` | `js/ach-ui.js` `collectionHtml` | Difficulty ratings per achievement (11 easy / 19 medium / 14 hard) live in code, not saved. Summit Meeting flagged (≈1.4 M kg). |
| Achievement banner + details | banner in `js/ach-ui.js` `announce` | tap opens details **rising from the bottom** | Display only. |
| Exercise Settings (gear icon; no "same for all" ask window; Set Markers / Set Extras / Auto Steps (unit shown) / Gym Coach Tips; no Leaderboard Attempts pill; Reset) | `#ovExSet`, remove `#ovExSetAsk` | `js/gym.js` `openExSet`, `drawExSet` | Reset writes the same saved keys back to defaults (no new keys). Removing the ask window: its saved choice (if any) must still be read. |
| Machine Position (icon title; first time = only suggested Add Positions; saved = "4th Pin" rows, Edit pill inside the bracket) | `#ovMachPos` | `js/gym.js` `openMachPos`, `drawMachPos`, `mpSave`, `gearSave` | **No data change**: pins stay whole numbers 0–99 in `exGear`. "4th Pin" is only how it is drawn. Own position + Note kept as today unless Petros says drop. |
| Attachments (icon in title, cable icon + colour-coded filters on the exercise card) | `#ovAttach` | `js/gym.js` `openAttach` | Tiles unchanged until the Blender icons arrive. |
| Swap Exercise (swap icon title, search bar at the bottom) | `#ovSwap` | `js/gym.js` `openSwap` | Display only. |
| Set Value wheel (smaller S window, neighbours visible, quiet transparent selector, no glow) | `#ovSx` | `js/gym.js` wheel code | Display only. Must stay as smooth as the other drag helpers (transform only). |
| Start Workout (play icon; today's planned workout first if the advanced week planner is on, then Saved Workouts, then Start Empty Workout with a dashed empty icon) | `#ovStart` | `js/wire/04-gym.js` `fillStartList` | Reads `gymPlan` / `tpls` only. |
| Saved Workouts (the templates list, search at the bottom, tap starts) | `#ovStart` list / `#ovTpl` | `js/gym.js` `renderTpls` | Swipe-to-delete stays (Patch 18). |
| Add Workout (plus icon in the title) | `#ovTplNew` | `js/gym.js` | Title only. |

Not touched: Load Convention (`#ovCv`) and Exercise Info / Correct Form (`#ovExInfo`, `#ovDemo`) — waiting for Petros.

## Food and Supplements windows (11, same look; list in the deck's "Food And Supplements" group)
Add Food (`#ovAdd`), Add Food Details (`#ovForm`), Check My Foods (+ working, + All Good) (`#ovCheck`), Log Food amount (`#ovAmt`), Add Ingredient (`#ovIng`) (+ searching, + no results), Create A Meal (`#ovMeal`), Supplement (`#ovSupp`). Owners: foods / log / shop — **read each window's current code first and write its row here before editing it.**

## Order of work (small, reversible commits; one window per commit)
1. Foundation classes (shell) + a pilot with no saved data: Add Workout → Start Workout → Saved Workouts.
2. Display-only gym windows: Swap, Set Value wheel, Attachments, Machine Position, Exercise Settings, Streak, Achievements, Rank Up.
3. Windows that touch behaviour: Save As New Workout (new trigger), Finished Workout.
4. **Effort slider data** last, behind the store-test case.
5. Food and Supplements windows, one at a time.
Stop conditions: a saved-data change without a failing store-test first · an old backup that no longer imports · a check.js failure I cannot explain · any request to touch a window outside this list.
Tests per commit: `node tools/check.js`; before pushing `node tools/check.js --boot --strict`; saved-data steps also `node tools/store-test.js`; motion windows: Playwright frame check.

## Status (end of this round)
| Window | Result |
|---|---|
| Add Workout, Start Workout, Saved Workouts | Rebuilt on the new foundation (pop sheet, auto-fit, see-through). |
| Swap Exercise | Title "Swap Exercise" + swap icon, back arrow on the same row; cards/search unchanged. |
| Set Value wheel (`#ovSx`) | Rebuilt as a small pop sheet; neighbours visible, quiet selector, no glow. |
| Attachments | Attachment icon in title; exercise card shows its equipment icon/colour. Tiles untouched (waiting for Blender icons). |
| Machine Position | Title icon, bracket with Edit/Done inside, "4th Pin" display, +/- only while editing. Own position and Note kept (open question). |
| Exercise Settings | Gear title, centred section titles with faint lines, Auto Steps with units, Reset pill, ask window removed, no Leaderboard Attempts pill. |
| Workout Streak | Best Streak tile, blue weekday letters, Freeze row `n/1` with rule line. |
| Achievements / details / banner | Gold difficulty stars (11/19/14), easy-to-hard order; details are a pop sheet rising from the bottom. |
| Rank Up | Already full screen with "Next" (refinement #8); unchanged. Rank Down order is still an open question. |
| Save As New Workout | Pop sheet with name + "What Changed" (swap / removed / added); offered after a changed workout too. Saves a new record only. |
| Finished Workout | Flag icon in title and Effort slider (`ses.effort` 1-6, optional; store-test case added, backups keep it). Highlights/Records carousels and the Gym Coach card were NOT rebuilt. |
| Food and Supplements (7 overlays) | See-through skin and centred titles only (`popskin`); structure unchanged. Working/All Good/searching/no-results states untouched. |

## Update (one-to-one pass)
All reviewed windows and the seven Food and Supplements windows now sit on the pop frame (grab line, swipe down to close, centred title, back arrow left, footer buttons): Swap Exercise, Attachments, Machine Position, Exercise Settings, Workout Streak, Achievements list (`#ovAchList`, new), Achievement details, Finished Workout (`#ovSummary`, size T), Add Food, Add Food Details, Check My Foods (loading + All Good), Add Ingredient (searching + Nothing Found), Create A Meal (`#ovCook`), Supplement, Log Food amount. `#ovMeal` is the meal details window and was also put on the frame.
Still open: Load Convention and Exercise Info / Correct Form (waiting for Petros), the iPhone blur check.

## Round: one motion for every pop-up (Dec 2026) — WAITING FOR PETROS
Owner asks (verbatim): "refine the scroll wheel animations opening up closing and everything, also check the pop up windows animation when opening and closing it … make a batch of animations for the pop-up windows and have a specific rules made for any new pop-up window being made, so all the pop-up windows are exactly the same. And this also applies to the current ones." · "flag all the pop-up windows as pop-up windows, so they follow this rule basically, that they come from the bottom to the top, and they are draggable down and up basically with their animation, and they are a bit transparent." · "Before you continue, I need to see a mock-up of the windows."
Mock-up (architecture, all 75 windows by group, motion timings, before/after, draft rules, open questions): `docs/popup-redesign/architecture-mockup.html` · https://claude.ai/artifact/MeivanUpTU94DYWP42hv2r
Built on the branch so far (not merged): motion set at the top of `css/motion.css` (kinds: Sheet / Float / Search / Page / Cover; one close time `--m-out-ms`), `js/ui.js` › `close()` + `exitPose()` + `outMs()`, `popPull()` (pull leaves at the finger's speed, dim follows, no jump back — bug found: the window jumped back up after a pull), `open()` flags the 32 older windows `.popany` (`POP_FULL` / `POP_OWN` = the exceptions), `.overlay.popany` block at the end of `css/layout.css`; tools wheel `js/gym.js` › `wheelOpen()`, `wheelClose()`, `wheelAct()` + `.exwheel` in `css/workout.css`.
Still to do after the OK: drag up (gives a little, springs back), the number wheel (smooth grow / fade while rolling), `RULES.md` + a `check.js` rule for new windows, speed trim if wanted, Playwright frame check per kind.

Later owner asks the same day (verbatim): "make the save and cancel and the done every button a pill instead of brackets" · "all stats, the pop-up window is way too big. It should be smaller, and if something makes it larger, it should expand, animated … expand and collapse depending on … the amount of content displayed … all the titles in the pop-up window should be centered" · "check if the current pop-up windows also abide these rules … give me more suggestions" · "add the already existing windows to the pop-ups so I can see them how they're gonna look, and animate me one window".
Done on the branch: every `.btn` is a pill (`css/theme.css` `.btn` radius `--r-pill`); every pop-up fits its content and glides taller / shorter when it changes (`js/ui.js` › `popWatch()`, `popResize()`; `popFit()` now also fits list windows, the size class is the most they grow to); a pop-up sits above the keyboard (`--kb`); pull up gives ≤ 24 px and springs back; titles centred (`.overlay.popany` title block at the end of `css/layout.css`, Log Food `#ovLog .lwtl`); Title Case fixed for `nxT`, `blNextT`, `sgT`, `tableT`, the language title; Log Food amount Save pill. Audit (53 pop-ups), refinement ideas, a screen recording of every animation and a gallery of all 53 windows: in the mock-up (`mockup-files/`).
Note: `tools/card-anim-e2e.js` "frames while it collapses" sits right on its 16.7 ms budget with and without this branch (16.7–16.8 alone); inside the full parallel check it reads 33 ms. Not caused by this branch.

## Round: every window on one frame (Dec 2026)
Owner asks (verbatim): "change the 4 windows that float and make them like the rest of the designs. Give every single window needs to have a back arrow as well. And please make the 32 old windows pop-ups fix them, basically, the 32 old windows that are pop-ups on the outside only." · "When I need to actually see a search bar pop up where it expands as more things pop in it. I need to see the animation for that, please." · "Yes, small questions. I agree. Can we also do the exercise menu to have the same pop-out animation and everything, and follow the pop-out window animations, and have its usability stay the same, just with better animations?" · "don't use tokens on Windows that are pop-ups and they're not right now in the app. For example, the recipes, fridge, shopping, they have been taken out of the app. So forget those."
Done on the branch:
- The 4 floating windows (Machine Position, Attachments, Exercise Settings, Finished Workout) sit on the bottom edge like every other (`css/layout.css`).
- The older windows were rebuilt on the pop frame in `index.html` (`.pop-hd` back arrow + centred `h2.pop-t`, `.pop-bd scrl fade`, `.pop-ft actions`): Ask, Pick, Sbm, Bulb, Quick, Lang, Type, Own, Next, Rank, Stats, 1RM, Cv, Workout Scan, Template editor, Template Name, Edit Past Workout, Suggest, Calendar Pick, Quick Recipe, Exercise Info (title `#eiTitle`, filled in `js/gym.js`), Day Sessions (date title `#dsTitle`, `js/today.js`), Setup (`drawSetup()` draws the frame; Back goes one step back, closes on the first step). The hidden features' windows (Shop, Shop Review, Table, Shop Edit, Scan, Recipe, Fridge Add) were converted in the same pass but not checked further (owner: not in the app now).
- Back arrow everywhere: question box Back / pull down = "No" (`close()` answers a waiting `ask()`), language Back keeps the current language, Calendar X became a back arrow (month arrows moved right).
- The bottom fade only shows when the body really scrolls (`popFit()` toggles `.canscroll`).
- Exercise menu (`#ovExPick`) opens/closes with the Sheet motion; its finger gestures are unchanged.
- Rows fade up one after another as a window grows (`popRowsIn()`); search-grow videos in `mockup-files/`.
Left as is: Today's log window (`#ovLog`, own layout, already has back + centred title + glass + grab line).
Owner decision (verbatim): "about shorter timings, I would like to keep latency low, but if timings are more premium for longer time, then we keep that. Okay." → timings stay as they are (open 0.44 s, close 0.26 s); the window starts moving on the first frame after the tap, so there is no wait before it moves.

## Rules + check (Dec 2026)
Owner ask (verbatim): "add  the rules with file check"
Done: `docs/popup-redesign/RULES.md` (12 rules, motion set table, listed exceptions). `tools/check.js` section 5c "pop-up rules" checks rules 1–3 on all 75 windows (frame + back arrow + centred title + size, open()/close() only, no open/close animation outside `css/motion.css`) and proves itself on a bad test window. Two windows had gained their own slide since the last merge (Finished Workout `smUp`, exercise menu `pkUp`); both now use the Sheet kind of the motion set (same slide from the bottom, same timing as every pop-up). The settings-page slide (`spIn` / `spOut`) moved from `css/theme.css` into `css/motion.css`.

## Round: Log Food on the pop-up rules (Dec 2026)
Owner asks (verbatim): "can you do the same style of window for the food logging when you press log food?" · "Add the new log food menu, please, the pop-up window, and it should follow the new rules as well." · "Don't forget to add AI estimates for AI estimated saved foods, and also make big title of foods scrollable" · "and give everything smooth animations as per the rules, please."
Approved mock-up: https://claude.ai/artifact/SqBqtCyk2GfdezeNcuCtXF (6 screens).
Done (`#ovLog`, behaviour unchanged): rises from the bottom (Sheet motion), flat bottom, shared grab line, pull down on the title = Back (`popPull(sh, onClose)`, drafts dropped with the same note); see-through like every pop-up; plus icon beside the centred title; rows grouped in one rounded card per section, no food icons (combos keep small food squares), amount · coloured P/C/F under the name, calories on the right, plain + / tick (no circle); long names scroll sideways (`.mq mqfade`); AI-estimated saved foods (`source: 'estimate'` or `via: 'coach'`) show ESTIMATE + `AI.badge()`; opened row: big amount between plain − / +, unit pill, four boxes (kcal + P/C/F in colour), Add pill; Adding totals over the green chips; 64 px grey scan button with a theme-colour icon left of a full-width search bar, Done inside the bar; Search Online with a globe, Ask Coach with the Food Coach face (no sub line), Nothing Matches state, loading rows; no "Start typing" hint. Motion (transform + opacity only): new rows fade up (`popRowsIn`), a picked food's tick pops, new chips and the first totals glide in, Done grows in, the macro boxes stagger in. Also: the clear X on every search bar is plain and faded; the coach camera / scan buttons are grey with a theme-colour icon (Food Coach and Gym Coach).
Tests: `logfood-e2e` (bottom edge, pull-down closes = Back, big scan button, rows), `foodqty-e2e`, `caret-e2e`, `selection-e2e` updated to the new look.
