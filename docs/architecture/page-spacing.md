# Page spacing rule (owner rule, 17 Dec 2026)

Applies to every **full page** of the app (Today, Food Library sections, Gym Buddy sections, Profile, Settings, Supplements, and any page added later).
It does **not** apply to pop-up windows (they follow `docs/popup-redesign/RULES.md`) or to the fit-the-screen hub homes (`.bentopg`: Gym Buddy and Food Library homes, which never scroll).

## Top: 12 px under the pinned top
- The pinned top is the title row, plus the tab pills (`.pcar`) when the page has them, plus the Week Planner's Advanced switch (`.wpadv`).
- **At rest:** the first card starts 12 px (`--clrTop`) under the pinned top.
- **While scrolling:** cards going up are hidden from 12 px under the pinned top (solid page colour), then an 8 px soft edge (`--clrFade`). Content never shows right against the pills.
- The tab pills are one size on every page (52 px, `--pcarh`). A page never adds its own sticky or padding rules for the title or the pills: the shared rule pins them (css/theme.css, "Refinement Patch 02" block).

## Bottom: 12 px above the bar
- Scrolled to the end, the last card stops 12 px above the bottom bar: over the shrunk bar while it is shrunk, over the full bar and its pills (Log Food, Start Workout, coach pill) while they show.
- Done by the shared `var(--clr)` page padding (css/layout.css), measured by `navClear()` in js/ui.js. In the iPhone Home Screen app it measures from the real screen height (`--appH`), not the shorter reported one. Never a fixed bottom padding.

## Where it lives
- Values: `--clrTop`, `--clrFade`, `--pcarh`, `--chromeTop` (css/theme.css), `--clr`, `--clr-full`, `--clr-sunk` (css/layout.css, set by `navClear()`).
- Test: `node tools/page-spacing-e2e.js` (plays the iPhone Home Screen app at 375 × 812; every page, bar full and shrunk).
- Known exception: Today with the pinned food list (`#pgToday.pinned`) scrolls inside its own list under the pinned summary row; its bottom follows the rule, its top is the list's own row.
