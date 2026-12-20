# Prompt: build the new Add Supplement list window

Paste this into a new Claude session (one branch). The data is ready: `js/data/supplements.js` holds all 100 supplements. `docs/supplements-list.md` is the readable copy. This job is the window only.

**Owner design (20 Dec 2026), replaces the window-only plan below where they differ.** The agreed look is the clickable mock-up `mockups/supps-new.html` (open it first): the Supplements page becomes "My Day" (a ring with taken / total, the date and what is next, no day strip; supplements grouped Morning / Before Training / Evening / Before Bed; each row has the app's pill icon with its coloured half in the category colour, no box behind any icon, and 7 small bars for Monday to Sunday: purple taken, red missed, outline today, grey not on the list yet). Not taken = greyed out, ticked = normal colour, never crossed out. All taken = the ring and every tick turn gold (CLAUDE.md rule), no glow on the card. Purple (`--t-supp`) wherever the mock-up first had green. Add Supplement opens the Library as a pop-up (search, category chips, + on each row; no proof tag in the list, proof shows only in the info window as a label (Strong Evidence / Moderate Evidence / Limited Evidence) next to the category label); tapping a supplement opens the info window (big floating pill with its category glow, Dose / When / Form tiles; every icon in it grey with thick lines, no colour; What It Does with a ! icon, How To Take It with a ? icon and one short line each, This Week, Good To Know); Add To My Day opens a second window for the amount (+ / - with the catalogue `step`, unit) and the time. Every window follows `docs/popup-redesign/RULES.md` (no lone Close pill). The mock-up uses 9 sample categories: use the real 16 (`SUPP_CATS`) and their colours below.

---

**Task.** Rebuild the Add Supplement window so the user sees **every one of the 100 supplements** (today the picker is hidden, and the code shows only 13 "top" ones), colour coded, with a dose that has + and - buttons.

**Each catalogue row already has** (in its last object, `need`): `cat` (16 categories, order in `SUPP_CATS`), `kind` (`pre` / `during` / `post` / `workout` / `health`, order in `SUPP_KINDS`), `step` (how much one + or - press changes the dose, in the supplement's own unit), `tip` (`[English, Greek]`: when in the day, with food or not, before / during / after the workout, extra water), plus the older `water`, `with`, `apart`, `late`, `wo`.

**Owner's asks (verbatim intent):**
1. Show every single supplement, not only the most used.
2. More categories, **colour coded**. A second tag for the type (Pre-Workout, During Workout, Post-Workout, Workout, Health), **also colour coded**.
3. Do not show "workout" or "food does not matter" lines; that information is already inside the tip.
4. Keep the dose and everything else the window has today.
5. Dose: the user types it, or uses a **+ and -** next to it. The step is per supplement (`step`); a supplement typed by hand uses a step by unit.
6. The tip shows when a supplement is picked.

**Where things are:**
- Window markup: `index.html` › `#ovSupp`. Code: `js/supplements.js` › `openSupp()`, `drawSupQuick()`, `drawSupNeed()`; clicks and save in `js/wire/02-food.js` (`#supQuickList`, `#supName`, `#supSave`); `QUICK` / `QBY` are built from `SUPP_DATA` there.
- **Hidden on purpose today:** `css/layout.css` has `#supQuick, …{display:none!important}` ("name + dose only"). Remove `#supQuick` from that rule; leave the others hidden unless Petros says otherwise.
- Existing note under Name = `drawSupNeed()` (water / with food / keep apart / late lines). Show the tip instead when the row has one; keep the lines as the fallback.
- Saved supplements keep their `qid` (catalogue id) and `dose`; do not change their shape. A supplement already on the user's list stays out of the picker.

**Things learned (save yourself the time):**
- 100 rows in one long list is hard to use. What worked: two single-line chip rows that slide sideways (type, category), then one fixed-height scrolling list grouped by category with a coloured header and a coloured left bar, a small coloured type tag on each row. Fixed height means the window does not resize while filtering.
- Colour only as a dot, a bar or a soft tint behind normal text, so every word reads at 4.5:1 in Light mode. Suggested category colours, dark / light: power `#f87171/#b91c1c`, energy `#fde047/#a16207`, focus `#a78bfa/#6d28d9`, protein `#fb923c/#c2410c`, amino `#f9a8d4/#be185d`, hydration `#38bdf8/#0369a1`, vitamins `#a3e635/#4d7c0f`, minerals `#94a3b8/#475569`, omega `#22d3ee/#0e7490`, sleep `#818cf8/#4338ca`, stress `#2dd4bf/#0f766e`, joints `#4ade80/#15803d`, gut `#d6a77a/#8a5a2b`, hormone `#e879f9/#a21caf`, metabolic `#f43f5e/#be123c`, antiox `#34d399/#047857`. Types: pre `#facc15/#a16207`, during `#38bdf8/#0369a1`, post `#4ade80/#15803d`, workout `#f87171/#b91c1c`, health `#a78bfa/#6d28d9`. Put them in theme vars (`--sc-*`, `--sk-*`) in the theme block.
- `.tchips button` styles are forced with `!important` in `css/theme.css`; use your own class names for the new chips and rows.
- `js/ui.js` puts the caret after the last character on the first focus of a text box. A test that uses Playwright `fill()` on those boxes appends instead of replacing; set the value directly in tests.
- After a pick, scroll the window so the Name, tip and dose come into view (the list is above them).
- Typing a name still searches English, Greek and Greeklish across all 100.

**Rules that apply:** `docs/popup-redesign/RULES.md` (open / close only, motion only in `css/motion.css`, no lone Cancel); all words in `js/data/strings.js` in English and Greek, Title Case for titles and buttons (new keys: 16 category names, 5 type names, All, nothing found, increase / decrease dose, "How to Take It"); no emoji, line icons from `svgIcon()` (`plus`, `minus`); `Phone.haptic()` on the +/-; no raw `fetch`.

**Before editing, state:** owner (log), files, what must stay identical (saved supplements, Supplements page, Log Food reminders), data risk (none: no saved-data change), tests.

**Tests:** `node tools/supp-data-test.js`, `node tools/supp-log-e2e.js`, a Playwright pass on the window (100 rows, both chip rows filter, search, pick fills name + dose + unit + tip, + and - use the step and never go below 0, save works, English / Greek / Light), then `node tools/check.js --boot --strict` (it is slow, about 10 minutes). Add the new test to `docs/architecture/test-map.md` and fix the Supplements row in `docs/architecture/module-map.md`.

**Finish with:** every agreed item and its status (done / not done + why).

## Status (20 Dec 2026)
Built: the Supplements page "My Day" and the Library / info / Add windows (js/supplements.js, index.html #ovSuppLib #ovSuppInfo #ovSuppAdd, css/theme.css owner 20 Dec block, strings.js). Test: `node tools/supp-page-e2e.js`. The old Add / Edit Supplement form (#ovSupp) stays for Add Your Own and for supplements not in the catalogue.
