# Prompt: Rank recalibration (barbell ranks are too generous)

Paste everything below the line into a new chat. It is written for Claude Code working in this repo.

---

You are working in the Food Track · Gym Buddy repo (plain HTML/CSS/JS PWA, no build step). Read `CLAUDE.md` first. The owner (Petros) is not a programmer: explain results in plain words. **Do not change anything until the owner has seen the before/after tables below and said yes.** Any UI change (for example a bubble) also needs the owner's confirmation first.

## The problem (owner report, 7 Dec 2026)

The owner did **incline bench press, 70 kg × 8 reps**. The kg he typed is the TOTAL (50 kg of plates + the 20 kg bar), which is what the app expects. The app gave him **Platinum II**. He says Platinum II should be about the top 15% of users, so it should need something like **100 kg × 7** on incline bench, not 70 × 8. His body weight was not stated; ask him.

## What I (the previous chat) already established

- The rank code does NOT add the bar anywhere. The typed kg is compared as-is against the tables. (Checked: `js/rank-v04.js`, `js/gym.js` `tierFor()` / `rank4For()` / `rank4Raw()`, `js/gym-lat.js`. The `LAT` table says `bar` exercises mean "weight is the bar total".) So this is **not a bar double-count bug; it is calibration**: the targets are too easy.
- Measured through the real app (male, one saved set, body weight set per row), `tierFor()` gave:

| Body weight | incline 70×8 | incline 90×8 | incline 100×7 | bench 70×8 | bench 100×7 |
|---|---|---|---|---|---|
| 70 kg | Platinum I | Diamond II | Diamond I | Gold I | Diamond III |
| 80 kg | Platinum III | Diamond III | Diamond II | Gold II | Platinum I |
| 90 kg | Gold I | Platinum I | Diamond III | Gold III | Platinum II |

  Flat bench 100 × 7 at 90 kg body weight giving Platinum II is also too generous by real-world standards, so the **flat bench anchor itself is probably too easy**, not only incline. Everything in the `bench` family inherits it.
- Incline is rated 0.85 × bench (`RANK04.load.incline_bench = ['bench', 0.85, 'upper', 'bar']`). Do not "fix" incline alone by guessing a new factor; fix the anchor first, then review each factor.
- The data file says the tables are **provisional design values, not observed percentiles** (`js/data/rank-v04.js` line 4 and 9). Only `bench`, `ohp`, `squat`, `deadlift` are marked `sourced`.

## Files to read (open only these, then grep for callers)

- `js/data/rank-v04.js` : `RANK04` (`load`, `repTable`, `bw`, `bwVar`, `holdVar`, `holdBw`, `prOnly`, `excluded`, `refBw`, `season`)
- `js/rank-v04.js` : `RankV4Core` (`classify`, `evaluate`, `seasonStep`, `loadTarget`, `refMax`)
- `js/rank-engine.js` and `js/data/rank-bench.js` (generated: do not hand-edit; regenerate with `tools/rank/build-bench.js` from `data/rank/rank-config.json` and `data/rank/sources/*`)
- `js/gym.js` : `tierFor()`, `rank4For()`, `rank4Raw()` (wrappers used by the card, rank bubble, Profile, Rank Up)
- Docs: `docs/RANKING_ALGORITHM.md`, `docs/RANKING_EXERCISES.md`, `docs/RANKING_REPORT.md`, `docs/RANKING_RESEARCH.md`, `docs/prompts-ranking.md`, `docs/architecture/module-map.md` rows "Rank (live)" and "Athlete Rank v0.4"
- Tools: `tools/rank-v04-test.js`, `tools/rank-table.js`, `tools/rank-e2e.js`, `docs/rank-simulator.html`

## What to do

1. **Define what each tier means.** There are 5 metals (Bronze, Silver, Gold, Platinum, Diamond) × 3 levels (III lowest, I highest) = 15 levels. Ask the owner, or propose and get approval: what share of lifters should each level represent? He expects **Platinum II ≈ top 15%** of users. Write the mapping down (for example in `docs/RANKING_ALGORITHM.md`) before touching numbers.
2. **Find out where the anchors come from.** Read how `bench`, `ohp`, `squat`, `deadlift` curves were built (`tools/rank/build-bench.js`, `data/rank/sources/*`, `RANKING_RESEARCH.md`). Is the source "all lifters who log in an app" (inflated, mostly strong users), a powerlifting population, or something else? Is the population mismatch the cause? Say it plainly.
3. **Check EVERY ranked exercise, not just incline.** Ranked right now (from `RANK04`):
   - `load` rows: **84** exercises: bench family (43), ohp family (12), squat family (15), deadlift family (14). The full list with each factor is in `RANK04.load`. Example rows: incline_bench 0.85, decline_bench 1, close_bench 0.9, bb_row 0.8, tbar_row 0.9, bb_curl 0.45, ez_curl 0.43, skullcrusher 0.4, db_bench 0.4 per hand, incline_db 0.34, hip_thrust 1.25 (squat anchor), rdl 0.75, trap_bar_dl 1.05, goblet 0.45, lunges 0.3, and so on. Print the whole list from the file; do not rely on this summary.
   - Bodyweight rows: `bwVar` **13** (pullup, chinup, wide_pullup, neutral_pullup, dips, dip_bar_triceps, pushup, decline_pushup, diamond_pushup, close_pushup, deficit_pushup, incline_pushup, inverted_row) and timed holds `holdVar` **11** (dead_hang, active_hang, towel_hang, flexed_arm_hang, plank, reverse_plank, side_plank, hollow_hold, lsit, tuck_lsit, wall_sit).
   - Not ranked (shows "Ranking not available"): machines, cables, bands (`excluded`), and 13 `prOnly` ids. Leave those as they are.
   For each ranked exercise, produce a row: exercise, anchor, factor, and the kg × reps needed for **Gold I, Platinum II, Diamond III** at body weights **60, 70, 80, 90, 100 kg** (male) and **50, 60, 70, 80 kg** (female). Use the real engine (`RankV4Core` / `tierFor`), for example through Playwright like `tools/rank-e2e.js`, not a re-implementation.
4. **Sanity-check each row against well-known strength standards** (for example the usual "intermediate / advanced" body-weight multiples for bench, squat, deadlift, overhead press, and common rep-max tables). Flag every row where Platinum II needs **less than** what a typical intermediate lifter does. Pay special attention to: incline_bench, decline_bench, bb_row, ez_curl / bb_curl, skullcrusher, db presses (kg is **per hand**), hip_thrust (1.25 × squat looks high), lunges / bulgarian / step_up (factor 0.28 to 0.3), rdl, shrugs, and the push-up / pull-up / dip tables.
5. **Propose the fix**, smallest first:
   - (a) shift the four sourced anchors so the tier ladder matches the agreed percentiles;
   - (b) review each family factor so related lifts keep sensible ratios (incline is normally about 80 to 85% of flat; check each one);
   - (c) keep the season protection rules working (`RANK04.season`): ranks should not suddenly drop people's shown tier on update. Decide with the owner whether existing users keep their protected tier this season (the code already has `protect`); do not silently wipe saved ranks.
   Anything that changes `profile.rankSeason` or saved data needs a failing case in `tools/store-test.js` first (see `CLAUDE.md`, "Saved-data changes").
6. **Show the owner before / after tables** (old tier vs new tier for the same sets, for 8 to 10 typical lifters: for example 70 kg man doing bench 60×8, 80 kg man doing incline 70×8, 80 kg man doing incline 100×7, 60 kg woman doing squat 60×5, 90 kg man doing deadlift 140×5). Stop and wait for his yes.
7. After a yes: implement, update `tools/rank-v04-test.js` and `tools/rank-e2e.js` expectations only where the owner approved the new numbers, update `docs/RANKING_*.md`, and run `node tools/check.js` and `node tools/check.js --boot --strict`. Known unrelated failure on the original code: the Food Coach e2e "restart: chat not restored (46/49 messages, 8 cards)". The Log Food quantity e2e can fail once under load and passes alone.

## Second part (UI: ask the owner to confirm the wording and place first)

A one-time bubble the first time kilograms are typed on a barbell-type exercise (barbell, EZ bar, trap bar, Smith, landmine): *"Enter the total, bar included (plates + bar)."* Shown once per phone, dismisses itself or on tap, no buttons. The ranks already read the typed number as the total, so people who type only plates get ranks that are too LOW; the bubble prevents that. Use the shared helpers in `js/ui.js`, strings in `js/data/strings.js` (English + Greek, Title Case for titles and buttons), no emoji, saved flag via `ui` (device only, not in backups). Follow the motion rules in `CLAUDE.md` if it animates.

## Rules that still apply

One branch for this work, name like `rank-recal-0.8.x`; never push to `main`; do not change `VERSION` or `CACHE`; PR title `<branch>: rank recalibration`; list in the PR what was done, what was skipped, and what the owner must decide.
