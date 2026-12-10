# Prompt for a new chat: connect Effort to the app's systems and engines

Paste everything below into a new Claude Code chat on this repository.

---

Read CLAUDE.md, docs/architecture/contracts.md (Planned list), docs/architecture/module-map.md and docs/coaches-v2/PLAN.md first. Work on a new branch, never on main, and do not open a pull request unless I ask.

**Background.** The Finished Workout window now has an Effort slider (Light, Easy, Medium, Hard, Very Hard, Brutal). It is saved as `effort` on the workout (a whole number 1 to 6) in `sessions`. The UI is `effortHtml` / `setEffort` in `js/gym.js` and the slider drag code at the end of `js/wire/10-workout.js`. Nothing reads the value yet. Old workouts have no `effort`; that must keep working and must never be guessed or filled in silently. `tools/store-test.js` already has a case that a backup keeps the value and an old one without it stays without it.

**Your job.** Connect Effort to the app's systems so they use it, one system at a time, each in a small reversible commit:
1. RECOVERY+ and Athlete OS: treat Effort as one more input next to volume, sets, rest and sleep (a Brutal workout should weigh more on recovery than a Light one at the same volume). Find where they read a workout (module-map.md lists the files) and add the input there, with the weight written down in one named constant.
2. Gym Coach and the post-workout note: let the coach mention it when Effort and results disagree (for example a Brutal rating with volume down).
3. Strength by Muscle and the rank engine: do NOT change ranks. Only expose Effort where a later change might want it, and say so in contracts.md.
4. Backup, import and sync: make sure Effort travels in every export, import and cloud sync path, and add a failing store-test case first for any path that drops it.
5. Edit Past Workout (`openHistEdit`): let the user set or change Effort there too, saved in the same single save as the other fields.

**Rules.** Saved-data changes: add a failing test to `tools/store-test.js` first, never wipe or rewrite saved sessions, old backups must still import. Store only, no new owners of the same data. Visible text goes in `js/data/strings.js` in English and Greek, Title Case, no emoji. Update the rows in docs/architecture/module-map.md and contracts.md for anything you add. Before pushing run `node tools/check.js --boot --strict` (the Athlete OS C6 failure already exists on main; anything else is yours to fix).

**Ask me before** changing how any rank, score or recommendation is calculated beyond adding Effort as an input, and before deciding what Effort is worth in numbers. Give me your proposal in plain words first (I am not a programmer), then build it.

End with a list of every item above and whether it is done, not done, or needs my decision.
