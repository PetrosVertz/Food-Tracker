# 06 Link attachments to exercises (saved choice, rules, filter label)

Paste 00-MASTER first. Needs part 05. Notes I, H7, H11, H22. Data: `data/cable-exercises-in-app.csv` (the 50 exercises that carry equipment code `c` in `js/data/gym.js` today).

## Rules (owner, final)
1. Cable exercises (equipment `c`) get the Attachment icon: triceps pushdowns and extensions, seated cable row, lat pulldown, curls, flies, raises, crunches, kickbacks and the rest of the list. Machines get Machine Position. A small DATA flag list gives both icons (start: `lat_pulldown`, `seated_row`). Barbell, dumbbell, bodyweight, kettlebell, band: neither. Custom exercises (`excreate.js`) follow the equipment the user picked.
2. NEVER guess. Not chosen = nothing changes anywhere, the exercise's default numbers, videos and text apply exactly as today. Never infer from weight, reps or history.
3. Saved per exercise: `exAttach[exId] = key` (the last used; one owner, in Store, optional) and on that workout's exercise entry `sessions[].exercises[].att` (optional). "No Attachment" is an explicit key (`none`); removing returns to absent. Changing it later never rewrites old workouts; Edit Past Workout (`openHistEdit`) may show and change `att` for that entry.
4. The attachment name appears in the card's meta line after the equipment ("Triceps · Cable · Rope"); long meta lines scroll with the existing marquee. It is an attachment label, not a picker filter: nothing is added to `expick.js` filters.
5. When the user starts a workout, the exercise entry's `att` starts from `exAttach[exId]` if present (so the pill and recovery use it right away) and the user can change it any time from the icon.
6. Strings: attachment names, "Using ...", "Nothing picked yet", toast, remove text in English + Greek.

## Build
Data table + flag list; Store accessors (never raw settings writes); live card icon wiring; meta line label; menu save/remove; history entries; backup export/import. Failing `tools/store-test.js` cases first: absent field, `none`, old backup import, `exAttach` round trip, `att` on a session entry, history edit.

## Acceptance
Run: open a cable exercise, choose Rope, restart the app, the choice and label persist; remove it, everything returns to default; old backups import with zero changes. `check.js --boot --strict`. Update `contracts.md` persistence inventory.
