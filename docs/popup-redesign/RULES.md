# Pop-up rules (every window, new or old)

Owner ask (verbatim, Dec 2026): "make a batch of animations for the pop-up windows and have a specific rules made for any new pop-up window being made, so all the pop-up windows are exactly the same. And this also applies to the current ones." · "add the rules with file check"

`node tools/check.js` checks rules 1–3, 13 and 14 on every window in `index.html` and every stylesheet (section "pop-up rules"). The rest are checked by eye and in Playwright.

## The rules

1. **Use the frame.** A window is
   ```html
   <div class="overlay" id="ovName"><div class="sheet pop pm">
     <div class="pop-hd"><button class="pbk" type="button" data-close data-ta="back"></button><h2 class="pop-t" data-t="nameT"></h2></div>
     <div class="pop-bd scrl fade"> … </div>
     <div class="pop-ft actions"> pill buttons </div>
   </div></div>
   ```
   Size class `ps` 270 · `pm` 470 · `pl` 700 · `pt` 774 · `pf` full: the most it may grow to. A window drawn by script uses `popHead()` (js/ui.js) and still starts with `.pop-hd`. No hand-made header.
2. **Open and close only with `open(id)` / `close(id)`** (js/ui.js). Never add or remove `open` / `closing` on a window yourself.
3. **No motion of its own.** Every window animation lives in `css/motion.css` (the motion set). No other stylesheet gives an open or closing window an `animation`. A new feel is changed there, for all windows at once.
4. **From the bottom.** Every pop-up docks at the bottom and slides the whole way up and down (`popUp` / `popDown`, open 0.44 s, close 0.26 s: owner kept these). It never fades its glass. It closes the way it opened.
5. **Draggable.** The grab line and title row follow the finger 1:1 with the shared drag helper (`popPull()`). Down past 28 % or a flick closes, from the finger, no jump back; up gives a little and springs back. Every size shows the grab line, full-height `pf` windows too (owner, 24 Dec 2026).
6. **See-through.** One knob, `--pop-a` (52 %), with blur. Text on it reads at 4.5 : 1 in Light mode.
7. **Back arrow on the left, never an X.** A question closed with Back or a pull is a No.
8. **Title in the exact middle**, Title Case, optional `svgIcon()` line icon, no emoji.
9. **Fits its content.** As small as what is in it, never taller than the screen; it grows and shrinks with a glide when the content changes (`popFit()` / `popWatch()` / `popResize()`), new rows fade in. The bottom fade shows only when the body scrolls. The body never scrolls sideways.
10. **Every button is a pill.** Main action on the right in the theme colour. No Close / Done / lone Cancel pill: the back arrow and the pull already close the window (owner, Dec 2026). Cancel stays only next to a Save-type action.
11. **All words in `js/data/strings.js`**, English and Greek.
12. **Exceptions are listed, not made up** (below). Check frames in Playwright when opening, closing and pulling.
13. **Title and tab pill stay put.** A window with a title and a tab pill (sections the user flips between: a pill carousel, an `.mpill`, a `role="tablist"` row) keeps the pill in its own `.pop-tabs` row right under `.pop-hd`, outside `.pop-bd`. Only the body scrolls, behind the title and the pill, never the whole window (the same feel as the RECOVERY+ page, where the title and carousel stay and the content scrolls under them). Owner, 21 Dec 2026: while the body scrolls down the pill tucks away (slides up and fades) and a small scroll up, the top or a tap on the title brings it back; the row floats over the top of the body (`--ptH`, set by `popFit`), so the body gets the freed space and nothing moves at rest. While scrolled the row is frosted glass. The title always stays.
   ```html
   <div class="pop-hd"> … </div>
   <div class="pop-tabs"> the tab pill </div>
   <div class="pop-bd scrl fade"> … </div>
   ```
   `popFit()` counts the `.pop-tabs` row. A pill that is a form choice inside the content (a size, a unit) is not a tab pill and stays in the body. Owner ask (verbatim, Dec 2026): "add a new rule where window that have a title and a carousel pill screoll behind both of them insetad of scrolling all the page please liek we did in recovery+" · "exept the social hub". The Social Hub keeps its lift carousel inside its list as it is.

14. **Two windows at once.** A pop-up opened from inside another pop-up moves in one of two ways, picked by `open()` (`stackIn()` in js/ui.js), never by the window itself:
    - **Slide Inside** (the default): the new window is a deeper step of the same thing (settings inside settings, picking a value, a sub-list). Its page slides in from the right inside the same glass frame, which glides to the new height; the first page is hidden under it, so glass never sits on glass and there is one dark layer. Back, the back arrow or a tap on the dark area slide it back out. Pulling it down closes it together with the window it is in.
    - **Step Back**: the new window is a separate thing: a question (`ask()`), a scanner, a celebration. The first window steps back (a little smaller, darker, all four corners round) and the new one slides up in front; one dark layer only. Closing it brings the first window forward on the same beat, and pulling it down brings it forward with the finger.
    A new window that is a separate thing goes in `POP_SEPARATE` (js/ui.js); every other window slides inside without any code of its own. Nothing else to do: open it with `open(id)` from the first window, close it with `close(id)`. To close both (Save), close the inner one, then the outer one. Owner ask (verbatim, Dec 2026): "Yes, I like it, and I like the animations as well. So add it." · "Don't forget to add this into the rules for pop-up windows. So when I make a new pop-up window, you already know how to make it." Approved mock-up: the "Two pop-up windows: motion mock-up" artifact. Test: `node tools/stack-e2e.js`.

## Motion set (css/motion.css)

| Kind | Who | Open | Close |
|---|---|---|---|
| 1 Sheet | every pop-up (`.pop`, `.popany`) and the exercise menu opened or closed with a tap | slides up from the bottom, 0.44 s | slides down, 0.26 s |
| 2 Float | nothing left uses it (kept for a window that must sit in the middle) | rises and fades in, 0.3 s | fades, 0.18 s |
| 3 Search | nothing left uses it | drops in from the top | lifts out |
| 4 Page | settings pages (`.setpage`) | slides in from the right | leaves to the right |
| 5 Cover | full-screen sheets (`.session`, `.formpage`, `.themepage`, `.wqsheet`, `.rcptsheet`) | rises 36 px and fades in | the same backwards |
| 6 Step Back | the window behind a separate window (rule 14) | shrinks to 93 %, moves up 10 px, darkens, corners round, 0.44 s with the front window | comes forward, 0.3 s (or with the finger) |
| 7 Slide Inside | a deeper window opened from a pop-up (rule 14) | pages slide sideways inside one glass frame that glides to the new height, 0.44 s | slides back out to the right, 0.3 s |

## Listed exceptions

| Window | Why | Where it is listed |
|---|---|---|
| Full-screen pages: `.setpage`, `.formpage`, `.themepage`, `.session`, `.pksheet`, `.wqsheet`, `.rcptsheet`, `.cxsheet`, `.supage`, `.tourpage` | they cover the whole screen (Page / Cover kind). `.supage` (first setup `#ovSetup`) and `.tourpage` (app tour `#ovTour`), owner (Dec 2026): "one time setup pages after the logo loading screen", "full screen", the tour "like a short form video tutorial" | `POP_FULL` in js/ui.js |
| `#ovCoach` | the coach chat grows out of its bubble | `POP_OWN` in js/ui.js |
| `#ovRankFx` | the rank banner has its own show | `POP_OWN` |
| `#ovSession` | the live workout | `POP_OWN` |
| `#ovExPick` | the exercise menu is pulled up and down by the finger (tap open/close uses the Sheet kind) | `POP_OWN` |
| `#ovLog` | Today's log keeps its own layout; it already has the back arrow, centred title, glass and grab line | `POP_LAYOUT` in tools/check.js |
| `#ovCal` | the calendar header holds the month arrows; back arrow on the left | `POP_LAYOUT` in tools/check.js |
| `#ovAdv` (Full Breakdown) | owner (Dec 2026): "dont have a done button since you have the go back arrow just make it fill the screen and be not scrollable" — no footer, class `pfill` (always full height, `popFit()` skips it), body does not scroll, kept compact to fit a small phone | `pfill` in js/ui.js `popFit()`, css/theme.css `#ovAdv` |

To add an exception: put it in one of these lists with its reason, here and in the code, in the same branch. Ask Petros first.
