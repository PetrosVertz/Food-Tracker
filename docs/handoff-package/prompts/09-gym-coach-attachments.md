# 09 Gym Coach and attachments

Paste 00-MASTER first. Needs parts 05 to 07. Notes I4, H7, H22. Real code: `js/gym.js` `gymCoachSend()`, `gcPrompt()`, `gcChangeCard()`, `gcNudgeCheck()`, `gcCommand()`, `gcOrder()` (clear instructions done at once with Undo); `GymIntel`; `AthleteContext`. Coach rules: offline first (rules + tables); AI only rewords; AI via `AI.*` only.

## Build
- The coach may SUGGEST an attachment for a cable exercise with none chosen and explain how to use it (e.g. "For Rope Pushdown the Rope works well: split the ends at the bottom, keep your elbows pinned and squeeze the triceps"), shown as a card with "Use Rope" / "Not Now". ONLY the user's tap, or a clear instruction typed in the chat (through `gcCommand()` / `gcOrder()` with Undo), saves it. Never silently set. Never suggest twice after "Not Now" in the same workout.
- Feed attachment data to the coach as structured fields (chosen key, allowed list, main / also-works muscles) through `GymIntel` / `AthleteContext`; no raw prompt hacks. Recovery only via `RecoveryPlus.snapshot()`.
- English + Greek strings for every coach sentence; the offline rule table lives in `js/data/gym.js`.

## Acceptance
A cable exercise with nothing chosen shows the suggestion; tapping saves and the meta line updates; Not Now does not save; chat "use the rope" saves with Undo; no AI call needed for the suggestion text. `check.js --boot --strict`.
