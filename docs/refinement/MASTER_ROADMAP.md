# Fitness app refinement — standing master roadmap (V4.1 verified workflow, V3 owner requirements)

This is the standing roadmap for Claude Code. It is an index and execution contract, not an instruction to implement the entire backlog. The 76 original owner notes, 38 answers, final clarification, detailed patch specifications and two visual references from V3 remain preserved. V4.1 corrects stale derived reference and pause-state instructions without changing owner wording or decisions. Use one explicit numbered patch dispatch at a time. 44 feature patches (43 in current scope, one deferred) plus two audits.

## Setup and authority

Place the complete extracted package at `docs/refinement/` in the repository, or use the owner-specified equivalent path. Do not replace existing `CLAUDE.md`. Read `SHARED_CONTRACT.md` once and follow it in each patch. The immutable source files are `ORIGINAL_NOTES.md`, `OWNER_CLARIFICATION_ANSWERS.md`, `OWNER_CLARIFICATION_MEDIA.md`, and `OWNER_FINAL_CLARIFICATION.md`. The derived `OWNER_DECISIONS.md` and the latest binding clarification blocks in each patch express the approved engineering interpretation. Latest explicit owner clarification overrides conflicting earlier requirements; never edit original wording. Ask only for unresolved material decisions. Read the relevant patch specification in `patches/` and references as needed; do not load all 44 detailed specifications into context for each task.

## Execution protocol

1. On initial setup only, acknowledge the roadmap and wait for a numbered patch dispatch. Patch 00 must be dispatched first; it is an audit, not a feature implementation.
2. For a dispatch, locate its exact specification in `patches/`; read the shared contract, relevant owner decisions and prerequisite tracker entries. Check repository state, actual live paths, and prior work. Do not assume prior patches were completed just because their files exist.
3. Execute only the requested patch and its approved scope. If a prerequisite is missing, report the blocker and do unblocked work within this patch; do not silently implement another patch. Preserve working code and user data. Ask before crossing a prototype/approval gate. Patch 42 remains deferred unless explicitly reopened.
4. Run targeted tests, real wiring checks, applicable build/lint and manual/visual tests. Maintain a durable `REFINEMENT_TRACKER.md` in the repository with per-original-ID evidence and status, including approval gates and known failures. Never count a prototype as a production implementation. Keep the roadmap and original files immutable; update the tracker, not the specifications, when reporting progress.
5. Return the patch ID, original note IDs, actual changed files, verification evidence, unresolved questions, and next eligible patch. Stop after this patch. No auto-advance, deployment or merge without approval.

## Status and model conventions

Use the recommended available Claude model family (Sonnet or Opus), not an assumed account-specific model version. The owner selects the model before sending the dispatch. Active patches may be reordered where dependencies permit. Prioritize core workouts, food logging and gamification. The final audit is separately dispatched after approved work is ready; report unshipped experiments/deferred work explicitly. A completed prototype means its assigned prototype scope is delivered, not that the feature is live. The repository tracker is authoritative; any external checklist is a convenience only.

## Patch roadmap

| Patch | Category | Name | Original IDs | Model | Mode | Dependencies |
|---|---|---|---|---|---|---|
| 00 | Foundation | Baseline audit | All | Opus | Audit only | — |
| 01 | Foundation | Navigation collapse & safe areas | 35, 56, 57 | Sonnet | Implementation | 00 |
| 02 | Foundation | Fixed headers & planner chrome | 26, 62 | Sonnet | Implementation | 01 |
| 03 | Foundation | Input caret & clear search | 53, 55 | Sonnet | Implementation | 00 |
| 04 | Foundation | Exercise picker gestures & selection search | 14, 20, 54 | Sonnet | Implementation | 03 |
| 05 | Foundation | Food Coach bubble docking | 1, 2, 3 | Sonnet | Implementation | 01,02 |
| 06 | Training | Per-set memory | 7, 9 | Opus | Implementation | 00 |
| 07 | Training | Unilateral controls & memory | 11, 12 | Sonnet | Implementation | 06 |
| 08 | Training | Failure & drop-set state | 21, 34 | Sonnet | Implementation | 06,07 |
| 09 | Training | Active workout restart & restoration | 8 | Opus | Implementation | 06,07,08 |
| 10 | Training | Historical workout editing | 25 | Opus | Implementation | 06,07,08,09 |
| 11 | Training | Strength data integrity | 29, 30 | Opus | Audit then implementation | 00,10 |
| 12 | Training | Muscle set range & compact stats | 5, 28 | Sonnet | Implementation | 11 |
| 13 | Training | Active exercise layout sandbox | 16 | Sonnet | Prototype only | 00 |
| 14 | Training | Timer visual exploration | 15 | Sonnet | Prototype only | 13 |
| 15 | Training | Timer card and digital display | 40, 41, 44 | Sonnet | Approval-gated implementation | 09,13,14 |
| 16 | Training | Active workout title & labels | 13, 17 | Sonnet | Implementation | 09,13 |
| 17 | Training | Exercise card settings experiment | 18, 45 | Sonnet | Prototype then approval-gated implementation | 06,07,08,13 |
| 18 | Training | Workout QR actions & template deletion | 24, 27 | Sonnet | Implementation | 01,02,10 |
| 19 | Training | Template editor | 58 | Sonnet | Implementation | 18 |
| 20 | Training | Saved template icon exploration | 59 | Sonnet | Prototype only | 18 |
| 21 | Training | Workout library & template rows | 60, 61 | Sonnet | Implementation | 01,02,18,19,20 |
| 22 | Nutrition | Food logging layout & quick add | 6, 46, 47, 48 | Sonnet | Implementation | 01,02,03,04 |
| 23 | Nutrition | Expanded food quantity editor | 49, 50 | Sonnet | Implementation | 22 |
| 24 | Nutrition | Food selections & floating bubbles | 51, 52 | Sonnet | Implementation | 22,23,04 |
| 25 | Nutrition | Food log top inset | 37 | Sonnet | Implementation | 01,02,22 |
| 26 | Nutrition | Pending macro suggestion rollover | 63 | Opus | Implementation | 22,24 |
| 27 | Gamification | Planner completion & streak engine | 4, 31, 32 | Opus | Implementation — confirmed rules | 10 |
| 28 | Gamification | Streak screen | 33 | Sonnet | Implementation | 02,27 |
| 29 | Gamification | Earned rank display & detail | 72, 76 | Sonnet | Implementation | 10,11 |
| 30 | Gamification | Social Hub pill layout & sharing | 73, 74, 75 | Sonnet | Implementation | 02,29 |
| 31 | Nutrition | Shared overflow text | 68, 36 | Sonnet | Implementation | 02 |
| 32 | Nutrition | Food Library categories and cards | 66, 67 | Sonnet | Implementation | 01,05,31 |
| 33 | Nutrition | Fridge and scan pill alignment | 65 | Sonnet | Implementation | 01,05,32 |
| 34 | Nutrition | Supplements pill clarification | 70 | Sonnet | Audit then implementation | 00 |
| 35 | Nutrition | Shopping UI & Shopping Coach | 64, 71 | Sonnet | Implementation | 01,03,31,33 |
| 36 | Intelligence | Gym Coach preference memory | 22 | Sonnet | Implementation | 00,06 |
| 37 | Intelligence | Gym Coach contextual reasoning | 23 | Opus | Implementation | 09,10,11,26,36 |
| 38 | Intelligence | Coach chart mockups | 38 | Sonnet | Prototype only | 11,37 |
| 39 | Intelligence | Coach action tools & undo | 43 | Opus | Implementation | 10,11,24,26,37 |
| 40 | Intelligence | Recipe tiles & AI suggestion | 69 | Sonnet | Implementation | 24,32,36 |
| 41 | Visual polish | Theme-bound Gym Coach sweatband | 42 | Sonnet | Implementation | 00 |
| 42 | Experiments | Coach face and animation lab | 39 | Sonnet | DEFERRED — do not run | 41 |
| 43 | Experiments | Machine attachment & recovery lab | 19 | Opus | Prototype only | 11,37 |
| 44 | Experiments | Adaptive Spotify / Apple Music controls | 10 | Opus | Prototype & feasibility only | 09,15,16 |
| 99 | QA | Cross-patch integration audit | All | Opus | Verification | All approved patches |


## Binding gates and reference notes

- #11 and #15/#44: owner supplied screenshot and digital clock reference in chat. Both are bundled in `references/` and must be inspected during the relevant patches. The selected style is seven-segment for both timers, with inactive segments, theme lighting and faint rounded surround.
- #29–30: audit and remove misleading data now; ask owner at Patch 11 before choosing replacement strength metric.
- #34: D/FD toggle resolved; only those two types inside a drop chain.
- #63: mandatory grey macro projection, confirmed-only actual totals, cleanup of all earlier pending suggestions on first later-day confirmed log.
- #31–32: all-rest opt-out disables streaks and resets current counter immediately. Freeze reconciliation on historical corrections must not mint awards silently.
- #38: radar chart prototype added; metric, axes and normalization need approval before production. Separate Workouts radar version is a future item.
- #39: coach appearance deferred; leave it alone. Other experiments still require approval and media remains subject to platform feasibility.

These are implementation prompts, not verified fixes. The repository and actual test results still need inspection.

## Patch dispatch pattern

```text
Execute PATCH <ID> only. Read docs/refinement/MASTER_ROADMAP.md, SHARED_CONTRACT.md, the exact patch specification and relevant owner decisions. Verify prerequisites in REFINEMENT_TRACKER.md; honor the mode/approval gates. Preserve original wording, verify actual runtime behavior, update tracker with evidence and stop after handoff.
```
