# PATCH 44 — Adaptive Spotify / Apple Music controls

**Category:** Experiments  
**Recommended Claude model:** Opus  
**Mode:** Prototype & feasibility only  
**Dependencies:** 09,15,16  
**Original change IDs:** 10

**Scope boundary:** Lightweight control only; exact owner follow-up included.

Read `SHARED_CONTRACT.md` (or the contract at the beginning of the master specification). Execute only this patch.

## Latest owner clarifications — binding

These override any conflicting earlier instruction or acceptance criterion in this patch. The quoted answers are verbatim; technical requirements are separate.

### Q14 — Paused media

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Show media pill when supported external playback actively starts, keep it while paused if session remains available so user can resume; restore workout header when session ends/unavailable. Do not display idle music integration or invent playback state.

### Q15 — Disc

**Owner answer — verbatim**

```text
Agree with recommendation
```

**Implementation / verification:** Prototype subtle continuous rotation during playing and manual rotation to seek, only where supported. Pause rotation when paused; honor reduced motion. Fall back to conventional controls if seeking unavailable. No full music service integration.

## Change 10

**Owner’s original note — verbatim**

```text
10. Spotify implementation? On the top of the live workout instead of the workout name ( like a big pill on top that stays always in sight with pause next previous and the song cover maybe Mae it be a acrylic disk that you rotate to fast forward ) ( experiment ) 
```

**Owner’s later clarification — verbatim**

```text
Spotify / Apple Music takes the place of the title only if it is playing music actively it’s just a way to make switching songs faster not full integration takes the place of the 
```

**Claude implementation instructions (separate from original note)**

PROTOTYPE ONLY. Use the owner clarification: this is a lightweight adaptive media control, not a full integration. Replace the live workout title only when supported active Spotify or Apple Music playback is detected; keep controls fixed above content, retain workout name above exercise dots per #13, and restore header when the media session stops or becomes unavailable; a paused but still available session retains the media pill per confirmed Q14. Provide previous, pause/resume, next, artwork and optional rotating acrylic-disc seek experiment. For pause/resume, implement the confirmed Q14 prototype behavior: retain the pill during a paused available session, without asking the owner to confirm this already-settled choice again. Investigate official platform-specific API/permission and policy limits (PWA, Capacitor, iOS, Android, Spotify, Apple Music), background playback and permitted artwork/seek behavior. No fake system APIs, streaming, playlist management or broad OAuth scopes.

**Acceptance criteria / verification**

Mock supported playing/paused/stopped/unavailable states and controls with simulated data. Present a platform feasibility matrix, costs/permissions if applicable, fallback normal title and approval gate. Do not ship actual playback integration without approval and verified API availability.

## Patch handoff

Follow the shared contract. Report per-ID status, actual changed files or mockup, verified live call sites, tests and limitations. Stop after this patch; leave unapproved experiments unshipped.
