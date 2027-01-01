# Page spacing rule (owner rule, 17 Dec 2026)

Applies to every **full page** of the app (Today, Food Library sections, Gym Buddy sections, Profile, Settings, Supplements, and any page added later).
It does **not** apply to pop-up windows (they follow `docs/popup-redesign/RULES.md`) or to the fit-the-screen hub homes (`.bentopg`: Gym Buddy and Food Library homes, which never scroll).

## Top: 12 px under the pinned top
- The pinned top is the title row, plus the tab pills (`.pcar`) when the page has them.
- **At rest:** the first card starts 12 px (`--clrTop`) under the pinned top.
- **While scrolling (owner, 17 Dec 2026: "frosted glass"):** the pinned top is frosted glass. Cards slide up under the title, the pills and the Advanced switch and show through blurred and tinted in the page colour (`--glassTint`, `--glassBlur`); the glass reaches 2 px past the pinned top (`--glassEdge`), then a 10 px soft edge (`--glassFade`): together the 12 px gap, so a card at rest is never blurred (owner, 31 Dec 2026). The title and pill names stay sharp. The tab pills, the Advanced switch and the back button are a milky see-through glass on top (`--glassFill`, `--glassPillBlur`), lighter than the page in dark mode, like the phone's own glass. This replaces the earlier solid band. Hub homes (`.bentopg`) keep their old look; while a window is open the glass is hidden, as before.
- **Pills tuck away while scrolling (owner, 21 Dec 2026):** scrolling down (past the first 56 px, at least 10 px in a row) slides the tab pills up and out under the title and fades them; the frosted top shrinks to the title row. A small scroll up (28 px), the top of the page or a tap on the title brings them back; the bounce at the end of a list never does. A new page starts with them showing. Hidden pills can't be tapped. Only transform and opacity move (css/motion.css), one class (`.pctuck` on the page) set by `pillTuck` in js/ui.js. Pop-up windows with a `.pop-tabs` pill row do the same (`.tuck` on the row; see `docs/popup-redesign/RULES.md` rule 13). The Add Exercise menu's Upper | All Muscles | Lower does the same (`.tuck` on `.pkreg`, `pkTuckHost` in js/expick.js); its frost then shrinks to the title row, and the frost itself never moves (only its mask edge glides: a moving blurred layer flickered on iPhone). Test: `node tools/pill-tuck-e2e.js`.
- The tab pills are one size on every page (52 px, `--pcarh`). A page never adds its own sticky or padding rules for the title or the pills: the shared rule pins them (css/theme.css, "Refinement Patch 02" block).

## Bottom: 12 px above the bar
- Scrolled to the end, the last card stops 12 px above the bottom bar: over the shrunk bar while it is shrunk, over the full bar and its pills (Log Food, Start Workout, coach pill) while they show.
- Done by the shared `var(--clr)` page padding (css/layout.css), measured by `navClear()` in js/ui.js. In the iPhone Home Screen app it measures from the real screen height (`--appH`), not the shorter reported one. Never a fixed bottom padding.

- **Pills sink while scrolling (owner, 24 Dec 2026):** on every page with a pill over the bar, scrolling down sinks the pill(s) into the shrunk bar (`body.pillsunk`); they return at the very top. My Food Log: wire/03; Gym Buddy: wire/04; every Database page: wire/02.

## Where it lives
- Values: `--clrTop`, `--clrFade`, `--pcarh`, `--chromeTop`, and the glass: `--glassTint`, `--glassBlur`, `--glassFill`, `--glassPillBlur`, `--glassEdge`, `--glassFade`, `--veilH` (css/theme.css, "frosted glass" block at the end), `--clr`, `--clr-full`, `--clr-sunk` (css/layout.css, set by `navClear()`).
- Test: `node tools/page-spacing-e2e.js` (plays the iPhone Home Screen app at 375 × 812; every page, bar full and shrunk; checks the glass is there and covers the whole pinned top).
- My Food Log (owner, 31 Dec 2026): the title row holds the full date ("Thursday 31 December", the row's whole width) with its arrows instead of the page name (kept for screen readers, `.vh`).
- Social Hub (owner, 1 Jan 2027): its title row has the date under it, so its `--chromeTop` is 12 px lower (css/social.css); the tabs and the glass follow it.
- Known exception: Today with the pinned food list (`#pgToday.pinned`) scrolls inside its own list under the pinned summary row; its bottom follows the rule, its top is the list's own row.
