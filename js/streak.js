// Consistency Streak with Streak Shields (owner ruleset "Consistency Streak System — New Ruleset", approved mock-up docs/mockups/streak-interactive.html,
// owner 20 Dec 2026). Replaces the Streak Freeze rules of refinement Patch 27 (those stay below only to move an old record over, once).
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.
//
// The ONE owner of streak numbers. Rules (rules 3):
//   • the weekly plan = the planner's Gym Days, capped at 5, LOCKED at Monday (a change applies from the next Monday)
//   • a workout DAY counts once (one per local calendar date, s.date). Each one adds +1 to the streak at once, up to the plan
//   • the week closes on Sunday: plan met → the week's points stay. Plan missed → the week's points are taken back and a Streak Shield is used by
//     itself: 1 if at least one workout was done, 2 if none. The streak stays at what it was before that week (the flame shows frozen until a plan
//     is met again). Not enough Shields → the streak goes to 0. A streak that was 0 before the week has nothing to protect: no Shield is spent
//   • 5 workout days in one week earn 1 Shield (on the 5th day). At most 4 are held. With 4 held at the start of a week, every workout above the
//     plan (up to 5) adds +1 to the streak instead. A 6th or 7th day adds nothing (5 days = a maximized week)
//   • your own plan (under 5 days) kept 3 weeks in a row earns 1 Shield too, on the day the third week's plan is met (owner decision J, 22 Dec 2026:
//     a 3-day plan kept perfectly could never earn one). Never two Shields in one week; any Shield earned, a missed week or 4 held starts the 3 weeks again
//   • a planner with only Rest Days turns streaks off and resets the current streak to 0 at once (best and Shields are kept). Nothing counts
//     until a training plan is set again (from its next Monday); the old count never comes back
// Saved here (Store 'streak', synced, in backups): { v: 1, rules: 3, since, epoch, base, best, plan: [[date, n]…], tg: { monday: n }, rs: [date…],
//   sh: { n0, seal, ev: { monday: { e, u } } }, cf: [], mig3, e2, fz }
//   since = first day a streak record existed on this data · epoch = the first week judged by these rules · base = the streak carried into it
//   plan = Gym-Day count changes ([''] = before since) · tg = the target locked for each week (raw Gym Days; capped at 5 when judged) · best = never goes down
//   rs = the dates an all-rest planner was switched on (each one a reset, kept for good so a same-day undo cannot bring the count back)
//   sh = the Shield ledger: n0 = Shields held at the epoch, ev[week].e = the date one was earned, ev[week].u = how many were used for that week;
//        seal = the last finished week written to the ledger. Once written, ledger events never change (an edit never mints or refunds a Shield)
//   cf = ledger events the replay no longer agrees with after a history change (kept as they happened: owner decides)
//   mig3 = when and how the record moved to these rules ({ at, base, n0, fresh }) · e2 / fz = the Patch 27 epoch and freeze ledger, kept as they were
// The streak count is always replayed from sessions (history edits / imports re-judge their week); Shield events, once written, are fixed.
// Device only (ui.stk): which streak messages were already shown, the last streak number shown in the window (it counts up from there).

const Streak = (() => {
  // ---------- calendar: date keys 'YYYY-MM-DD' (the date a workout was saved under), arithmetic in UTC so DST / time zone moves never shift a day ----------
  const DK = /^\d{4}-\d{2}-\d{2}$/, DAY = 864e5, EARN_NEED = 5, FREEZE_MAX = 1;   // EARN_NEED / FREEZE_MAX: the old Patch 27 rules (compute2 only)
  const OPT = 5, SHIELD_MAX = 4, PLAN_MAX = 5, KEEP = 3;   // 5 days = a maximized week and a Shield · 4 Shields at most · plans count up to 5
  const ms = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
  const add = (d, n) => new Date(ms(d) + n * DAY).toISOString().slice(0, 10);
  const dow = d => (new Date(ms(d)).getUTCDay() + 6) % 7;   // Monday 0 … Sunday 6
  const monday = d => add(d, -dow(d));
  const monthEnd = m => add(add(m + '-01', 32).slice(0, 7) + '-01', -1);

  // ---------- targets ----------
  // the Gym-Day count in force for the week that starts on Monday w: the last planner change made BEFORE that Monday
  function planTarget(plan, w){ let n = 0; for(const e of plan || []) if(Array.isArray(e) && e[0] < w) n = +e[1] || 0; return n; }
  const targetOf = (rec, w) => rec.tg && rec.tg[w] != null ? +rec.tg[w] || 0 : planTarget(rec.plan, w);

  // ---------- the replay (pure): qualifying days + saved record + today → every week's result, the Shields and this week's state ----------
  // days: Set of date keys with at least one finished workout. Never reads globals; tools/streak-test.js runs it in Node.
  // off(d): an away day (Away Mode, js/away.js; owner 22 Dec 2026). An away week = a missed plan where every missing workout could have fallen on an
  // away day (workouts done + away days ≥ the plan; while they are away now, the days left this week count as away too). It uses ONE Shield at most
  // and never resets the streak, even with no Shield left. Judged from the away days each time, so a trip noted later repairs its week too.
  // gone: the days on which 21 days in a row with nothing recorded at all were reached (UsageProfile.goneDays; owner 31 Dec 2026: "if you hit the 3-week
  // mark, the streak should reset to 0"). It resets even in Away Mode; somebody away who still logs food never reaches it. Workouts after it start a new streak.
  function compute(days, rec, today, off, gone){
    const isOff = d => !!off && off(d), awayNow = isOff(today), offIn = (w, c) => { let n = 0; for(let i = 0; i < 7; i++){ const d = add(w, i); if(!has(d) && (d <= today ? isOff(d) : awayNow)) n++; } return n; };
    const has = d => days.has(d), W0 = monday(today), sh = rec.sh && typeof rec.sh === 'object' ? rec.sh : {};
    const led = sh.ev && typeof sh.ev === 'object' ? sh.ev : {}, seal = DK.test(sh.seal || '') ? sh.seal : '';
    const rs = (Array.isArray(rec.rs) ? rec.rs : []).filter(d => typeof d === 'string' && DK.test(d) && d <= today).sort();
    let inv = Math.min(SHIELD_MAX, Math.max(0, +sh.n0 || 0));
    let total = Math.max(0, +rec.base || 0), best = Math.max(+rec.best || 0, total);
    const weeks = [], log = [], conflicts = []; let run = 0;   // run: weeks in a row the plan was kept, since the last Shield
    const note = (w, k, at, why) => conflicts.push({ w, k, at, why });

    for(let w = rec.epoch, n = 0; w <= W0 && n < 1200; w = add(w, 7), n++){
      const cur = w === W0, sun = add(w, 6), lastI = cur ? dow(today) : 6, t = Math.min(PLAN_MAX, targetOf(rec, w)), gd = (gone || []).find(d => d >= w && d <= sun && d <= today) || null, goneLost = gd ? total : 0;
      if(gd){ total = 0; run = 0; } const before = total;
      const L = led[w] && typeof led[w] === 'object' ? led[w] : {}, sealed = !cur && !!seal && w <= seal;
      const resets = rs.filter(r => r >= w && r <= sun);
      let c = 0; for(let i = 0; i <= lastI; i++) if(has(add(w, i))) c++;
      // all-rest planner (target 0) or switched to all-rest during this week: streak off, current count to 0, no Shield used or earned
      if(t <= 0 || resets.length){ let lost = 0;   // what the reset took away (for the once-only message): the count, plus this week's days before the switch
        if(resets.length){ lost = before; for(let i = 0, k = 0; i <= lastI; i++){ const d = add(w, i); if(d >= resets[0]) break; if(has(d) && ++k <= Math.max(1, t)) lost++; } }
        total = 0; run = 0; weeks.push({ w, t, c, o: 'off', before, after: 0, reset: resets[0] || null, lost }); continue; }
      const full = inv >= SHIELD_MAX;   // Shields full when the week starts: workouts above the plan (up to 5) add to the streak instead of earning one
      let k = 0, gain = 0, bonus = 0, earned = null;
      for(let i = 0; i <= lastI; i++){
        const d = add(w, i); if(!has(d)) continue;
        k++;
        if(k <= t) gain++; else if(k <= OPT && full) bonus++;
        if((k === OPT || (k === t && run === KEEP - 1)) && !earned && !full && !L.e && !sealed){ inv = Math.min(SHIELD_MAX, inv + 1); earned = d; log.push({ w, kind: 'e', at: d }); }
      }
      // a Shield written as earned stays earned, even if an edit later removed days (and a sealed week never earns one after the fact)
      if(L.e && (!cur || L.e <= today)){ earned = L.e; if(inv < SHIELD_MAX) inv++; else note(w, 'e', L.e, 'full'); log.push({ w, kind: 'e', at: L.e }); }
      let byPlan = false; if(earned){ let m = 0; for(let i = 0; i <= lastI; i++){ const d = add(w, i); if(d <= earned && has(d)) m++; } byPlan = m < OPT; }   // which of the two ways (for the message)
      const live = before + gain + bonus; best = Math.max(best, live);
      if(cur){ total = live; weeks.push({ w, t, c, o: 'open', before, after: live, gain, bonus, full, earned, byPlan, run, ...(gd ? { gone: gd, goneLost } : {}) }); break; }
      // the week closes (Sunday is over)
      let o, used = 0;
      const aw = !!off && c < t && c + offIn(w) >= t;
      if(L.u){ used = aw ? 1 : Math.max(1, Math.min(2, +L.u || 1)); if(inv >= used) inv -= used; else { if(!aw) note(w, 'u', used, 'noShield'); inv = 0; } log.push({ w, kind: 'u', at: used }); }
      if(c >= t){ o = 'ok'; total = live; if(used) note(w, 'u', used, 'notNeeded'); }   // a history change made the used Shield unnecessary: kept as used, owner decides
      else if(used) { o = 'saved'; total = before; }
      else if(aw && before > 0){ o = 'saved'; total = before; if(inv > 0 && !sealed){ inv--; used = 1; log.push({ w, kind: 'u', at: 1 }); } }   // no Shield left, or a week already closed: protected for free
      else if(before <= 0 || sealed){ o = 'fail'; total = 0; }   // nothing to protect, or a finished week re-judged after an edit: no Shield spent after the fact
      else { const cost = c > 0 ? 1 : 2;
        if(inv >= cost){ inv -= cost; used = cost; o = 'saved'; total = before; log.push({ w, kind: 'u', at: cost }); }
        else { o = 'fail'; total = 0; } }
      weeks.push({ w, t, c, o, before, after: total, gain, bonus, full, earned, byPlan, used, ...(aw ? { away: true } : {}), ...(gd ? { gone: gd, goneLost } : {}) });
      run = earned || full ? 0 : aw ? run : o !== 'ok' || run + 1 >= KEEP ? 0 : run + 1;   // an away week is no evidence: it neither breaks nor counts towards "3 weeks in a row"
    }

    // this week (not final yet)
    const cw = weeks[weeks.length - 1] || { w: W0, t: 0, c: 0, o: 'off', before: 0 }, t = cw.t, c = cw.c, idx = dow(today), todayDone = has(today);
    if(cw.o === 'off') total = 0;
    const open = 6 - idx + (todayDone ? 0 : 1);   // days left that can still add a workout (today too, if not trained yet)
    const need = Math.max(0, t - c), away = cw.o !== 'off' && c < t && !!off && offIn(W0) > 0 && c + offIn(W0) >= t && (awayNow || c + open < t), cost = away ? Math.min(1, inv) : c > 0 ? 1 : 2, before = Math.max(0, +cw.before || 0);
    let state;
    if(cw.o === 'off') state = 'off';
    else if(c >= t) state = 'met';
    else if(away) state = 'away';
    else if(c + open >= t) state = need === open && !todayDone ? 'last' : 'on';
    else state = before <= 0 ? 'missed' : inv >= cost ? 'saver' : 'reset';   // out of reach: a Shield will save it / it will reset on Sunday
    const finished = weeks.filter(x => x.o !== 'open'), last = finished[finished.length - 1] || null;
    const frozen = cw.o !== 'off' && !!last && last.o === 'saved' && last.w === add(W0, -7) && state !== 'met';
    const shields = { n: inv, max: SHIELD_MAX, need: OPT, log, conflicts };
    return {
      rules: 3, on: cw.o !== 'off', state, total, kept: total, best, weeks, last, frozen,
      week: { start: W0, end: add(W0, 6), target: t, done: c, need, open, todayDone, before, gain: cw.gain || 0, bonus: cw.bonus || 0, full: !!cw.full, away,
        earned: cw.earned || null, byPlan: !!cw.byPlan, run: cw.run || 0, keep: KEEP, cost, maxed: c >= OPT, reset: cw.reset || null, lost: cw.lost || 0, next: Math.min(PLAN_MAX, planTarget(rec.plan, add(W0, 7))) },
      shields, freeze: shields, savers: { n: inv },   // freeze / savers: older names, kept for readers outside this file
    };
  }

  // ---------- the old Patch 27 rules (one Streak Freeze), only to move an old record to the Shield rules once (moveToShields) ----------
  function compute2(days, rec, today){
    const has = d => days.has(d), W0 = monday(today), fz = rec.fz && typeof rec.fz === 'object' ? rec.fz : {};
    const led = fz.ev && typeof fz.ev === 'object' ? fz.ev : {}, seal = DK.test(fz.seal || '') ? fz.seal : '';
    const rs = (Array.isArray(rec.rs) ? rec.rs : []).filter(d => typeof d === 'string' && DK.test(d) && d <= today).sort();
    let inv = fz.n0 == null ? FREEZE_MAX : Math.min(FREEZE_MAX, Math.max(0, +fz.n0 || 0));
    let total = Math.max(0, +rec.base || 0), best = Math.max(+rec.best || 0, total);
    if(rs.some(r => r < rec.epoch)) total = 0;
    const weeks = [], log = [], conflicts = [];
    const note = (w, k, at, why) => conflicts.push({ w, k, at, why });

    for(let w = rec.epoch, n = 0; w <= W0 && n < 1200; w = add(w, 7), n++){
      const cur = w === W0, sun = add(w, 6), lastI = cur ? dow(today) : 6, t = targetOf(rec, w), before = total;
      const L = led[w] && typeof led[w] === 'object' ? led[w] : {}, sealed = !cur && !!seal && w <= seal;
      const resets = rs.filter(r => r >= w && r <= sun);
      let c = 0; for(let i = 0; i <= lastI; i++) if(has(add(w, i))) c++;
      // all-rest planner (target 0) or switched to all-rest during this week: streak off, current count to 0, no freeze used or earned
      if(t <= 0 || resets.length){ let lost = 0;   // what the reset took away (for the once-only message): the count, plus this week's days before the switch
        if(resets.length){ lost = before; for(let i = 0; i <= lastI; i++){ const d = add(w, i); if(d >= resets[0]) break; if(has(d)) lost++; } }
        total = 0; weeks.push({ w, t, c, o: 'off', before, after: 0, reset: resets[0] || null, lost }); continue; }
      let k = 0, used = null, earned = null, drop = null;
      const use = (d, why) => { used = d; if(inv > 0) inv--; else note(w, 'u', d, why); log.push({ w, kind: 'u', at: d }); };
      for(let i = 0; i <= lastI; i++){
        const d = add(w, i);
        if(has(d)){ k++; total++; best = Math.max(best, total); }
        // the 5th qualifying day of the week: one freeze, only if none is held (judged once per week)
        if(!earned && !drop){
          if(L.e){ if(d >= L.e){ earned = L.e; if(inv < FREEZE_MAX) inv++; else note(w, 'e', L.e, 'full'); log.push({ w, kind: 'e', at: L.e }); } }
          else if(L.x){ if(d >= L.x){ drop = L.x; log.push({ w, kind: 'x', at: L.x }); } }
          else if(!sealed && k === EARN_NEED){ if(inv < FREEZE_MAX){ inv++; earned = d; log.push({ w, kind: 'e', at: d }); } else { drop = d; log.push({ w, kind: 'x', at: d }); } }
        }
        // end of day d: the goal can no longer be reached with the days after it → the freeze steps in, once at least one workout is done.
        // Today stays open until a workout is logged on it; on Sunday this is the week-end use.
        if(!used){ if(L.u){ if(d >= L.u) use(L.u, 'noFreeze'); }
          else if(!sealed && inv > 0 && k >= 1 && !(cur && i === lastI && !has(d)) && k + (6 - i) < t) use(d); }
      }
      if(cur){ weeks.push({ w, t, c, o: 'open', before, after: total, used, earned, drop }); break; }
      // the week closes (Sunday is over; a freeze, if one could help, was used in the loop above)
      let o;
      if(c >= t){ o = 'ok'; if(used && L.u) note(w, 'u', used, 'notNeeded'); }   // a history change made the used freeze unnecessary: kept as used, owner decides
      else if(c === 0){ o = 'fail'; if(used) note(w, 'u', used, 'zeroWeek'); }   // a week with no workout is never protected (freeze kept, or already gone)
      else o = used ? 'saved' : 'fail';
      if(o === 'fail') total = 0;
      weeks.push({ w, t, c, o, before, after: total, used, earned, drop });
    }

    // this week (not final yet)
    const cw = weeks[weeks.length - 1] || { w: W0, t: 0, c: 0, o: 'off' }, t = cw.t, c = cw.c, idx = dow(today), todayDone = has(today);
    const open = 6 - idx + (todayDone ? 0 : 1);   // days left that can still add a workout (today too, if not trained yet)
    const reach = c + open, need = Math.max(0, t - c);
    let state;
    if(cw.o === 'off') state = 'off';
    else if(c >= t) state = 'met';
    else if(cw.used) state = 'saved';                                   // the freeze protects this week; every workout still counts
    else if(reach >= t) state = need === open && !todayDone ? 'last' : 'on';
    else if(inv > 0) state = 'saver';                                   // out of reach, no workout yet: one workout and the freeze protects the week
    else state = total > 0 ? 'reset' : 'missed';
    const finished = weeks.filter(x => x.o !== 'open'), last = finished[finished.length - 1] || null;
    return {
      on: cw.o !== 'off', state, total: state === 'reset' ? 0 : total, kept: total, best, weeks, last,
      week: { start: W0, end: add(W0, 6), target: t, done: c, need, open, todayDone, used: cw.used || null, earned: cw.earned || null, drop: cw.drop || null,
        reset: cw.reset || null, lost: cw.lost || 0, next: planTarget(rec.plan, add(W0, 7)) },
      freeze: { n: inv, max: FREEZE_MAX, need: EARN_NEED, log, conflicts },
      savers: { n: inv },   // older name, kept for readers outside this file
    };
  }

  // ---------- notices (pure): what is worth saying once, with a key so it is never repeated ----------
  function notices(v){
    const out = [], wk = v.week.start, L = v.last;
    if(v.mig3 && !v.mig3.fresh) out.push({ key: 'rules3', kind: 'new3' });   // once: the streak now has Shields (existing users)
    // all-rest reset: said once, only when it actually took a streak away (a new user with an empty planner hears nothing)
    if(v.week.reset){ if(v.week.lost > 0) out.push({ key: 'off:' + v.week.reset, kind: 'off' }); }
    else if(L && L.o === 'off' && L.reset && L.lost > 0) out.push({ key: 'off:' + L.reset, kind: 'off' });
    v.weeks.slice(-6).filter(x => x.gone && x.goneLost > 0).forEach(x => out.push({ key: 'gone:' + x.gone, kind: 'gone', n: x.goneLost, best: v.best }));   // back after a long silence: said once, also when it happened weeks ago
    if(L && L.o === 'saved' && !L.gone) out.push({ key: 'used:' + L.w, kind: L.away ? 'savedAway' : 'saved', n: L.used });
    if(L && L.o === 'fail' && L.before + (L.gain || 0) + (L.bonus || 0) > 0) out.push({ key: 'lost:' + L.w, kind: 'lost' });
    if(v.week.earned) out.push({ key: 'earn:' + wk, kind: 'earned', by: v.week.byPlan ? 'plan' : 'days' });
    else if(L && L.earned) out.push({ key: 'earn:' + L.w, kind: 'earned', by: L.byPlan ? 'plan' : 'days' });
    if(v.state === 'reset') out.push({ key: 'risk:' + wk, kind: 'risk' });
    if(v.state === 'saver') out.push({ key: 'saver:' + wk, kind: 'saver', n: v.week.cost });
    if(v.kept > 0 && v.state === 'last') out.push({ key: 'last:' + wk + ':' + v.week.need, kind: 'last', need: v.week.need });
    else if(v.kept > 0 && v.state === 'on' && v.week.need === 1) out.push({ key: 'one:' + wk, kind: 'one' });
    return out;
  }

  // ---------- the app side: read the live data, keep the saved record up to date, cache the replay ----------
  // the app's top-level let/const are shared between scripts but are not on window: looked up by name at call time (as in js/athlete/state.js)
  const G = {
    sessions: () => typeof sessions !== 'undefined' ? sessions : undefined, gymPlan: () => typeof gymPlan !== 'undefined' ? gymPlan : undefined,
    tpls: () => typeof tpls !== 'undefined' ? tpls : undefined, days: () => typeof days !== 'undefined' ? days : undefined,
    planFor: () => typeof planFor !== 'undefined' ? planFor : undefined, todayKey: () => typeof todayKey !== 'undefined' ? todayKey : undefined,
    ui: () => typeof ui !== 'undefined' ? ui : undefined,
  };
  const g = n => G[n] ? G[n]() : undefined;
  const AW = () => typeof Away !== 'undefined' ? Away : null;
  // Gym Days in the planner: a weekday set to Gym or to a saved workout that still exists (the same rule as planFor in gym.js)
  function gymDays(plan, tp){ let n = 0; for(let wd = 0; wd < 7; wd++){ const p = plan && plan[wd]; if(!p || !p.tpl || p.tpl === 'rest') continue;
    if(p.tpl === 'gym' || (tp || []).some(x => x && x.id === p.tpl)) n++; } return n; }
  const qualDays = list => { const s = new Set(); for(const x of list || []) if(x && typeof x.date === 'string' && DK.test(x.date) && Array.isArray(x.exercises)) s.add(x.date); return s; };

  // the old streak (0.7.7: workouts on planned days, a missed planned day broke it) carried over once: its workout DAYS before this week
  function legacy(dayset, today){
    const ep = monday(today), planFor_ = g('planFor'), dd = g('days') || {};
    const planned = d => { const o = dd[d]; if(o) return o.type === 'gym' || !!o.skipped; const pl = planFor_ ? planFor_(d) : null; return !!(pl && pl.type === 'gym'); };
    const first = [...dayset].sort()[0]; let base = 0;
    if(first) for(let d = today, i = 0; d >= first && i < 800; d = add(d, -1), i++){
      if(dayset.has(d)){ if(d < ep) base++; continue; }
      if(d === today) continue;
      if(planned(d) && !(dd[d] && dd[d].frozen)){ if(d >= ep) base = 0; break; }
    }
    // the old Longest Streak stat (workout days with at most 2 days off between them), so the personal best does not drop on update
    let run = 0, best = 0, prev = null; [...dayset].sort().forEach(d => { run = prev && (ms(d) - ms(prev)) / DAY <= 3 ? run + 1 : 1; best = Math.max(best, run); prev = d; });
    return { base, best: Math.max(base, best) };
  }

  const valid = r => !!r && typeof r === 'object' && r.v === 1 && DK.test(r.since || '') && DK.test(r.epoch || '') && Array.isArray(r.plan);
  const lastN = rec => { const e = rec.plan[rec.plan.length - 1]; return e ? +e[1] || 0 : null; };
  // Patch 27 migration (rules 1 → 2), kept so a very old record can still move through it on its way to the Shield rules
  function migrate(rec){
    rec.rules = 2;
    rec.rs = Array.isArray(rec.rs) ? rec.rs.filter(d => DK.test(d)) : [];
    let prev = null;
    for(const e of rec.plan){ if(!Array.isArray(e)) continue; const n = +e[1] || 0, d = e[0] === '' ? rec.since : e[0];
      if(n <= 0 && prev !== 0 && DK.test(d) && !rec.rs.includes(d)) rec.rs.push(d); prev = n; }
    rec.rs.sort();
    if(!rec.fz || typeof rec.fz !== 'object') rec.fz = { n0: FREEZE_MAX, seal: '', ev: {} };
    return rec;
  }
  // the move to the Shield rules (rules 2 → 3), once, and nothing is lost: the streak as it stood before this week carries over (this week is
  // counted again by the new rules, so nothing counts twice), a held Streak Freeze becomes a Shield (one used this week is handed back, because
  // this week is judged again), the best is kept, and the old freeze ledger stays in the record untouched (fz).
  function moveToShields(rec, dayset, today){
    if(rec.rules !== 2) migrate(rec);
    const old = compute2(dayset, rec, today), cw = old.weeks[old.weeks.length - 1];
    const base = old.on && cw ? Math.max(0, +cw.before || 0) : 0;
    const n0 = Math.min(SHIELD_MAX, Math.max(0, (+old.freeze.n || 0) + (cw && cw.used ? 1 : 0)));
    rec.e2 = rec.epoch; rec.epoch = monday(today); rec.base = base; rec.best = Math.max(+rec.best || 0, +old.best || 0);
    rec.sh = { n0, seal: '', ev: {} }; rec.rules = 3; rec.mig3 = { at: today, base, n0 };
    return rec;
  }
  let memo = null; const GONE_FROM = '2026-12-31';   // the day the 3-week rule was made: older silences keep the streak they had
  const goneOf = rec => { try{ return typeof UsageProfile !== 'undefined' ? UsageProfile.goneDays([GONE_FROM, rec && DK.test(rec.epoch || '') ? rec.epoch : GONE_FROM].sort()[1]) : []; }catch(e){ return []; } };
  // read + repair the saved record: seed it the first time, note planner changes (an all-rest switch = a reset, kept for good), lock this week's target
  function record(today, dayset){
    let rec = Store.load('streak', null), dirty = false;
    const n = gymDays(g('gymPlan'), g('tpls'));
    if(!valid(rec)){ const L = legacy(dayset, today), base = n > 0 ? L.base : 0;
      rec = { v: 1, rules: 3, since: today, epoch: monday(today), base, best: L.best, plan: [['', n]], tg: {}, rs: n > 0 ? [] : [today],
        sh: { n0: 0, seal: '', ev: {} }, mig3: { at: today, base, n0: 0, fresh: 1 } };
      dirty = true; }
    if(rec.rules !== 3){ moveToShields(rec, dayset, today); dirty = true; }
    rec.tg = rec.tg && typeof rec.tg === 'object' ? rec.tg : {};
    rec.rs = Array.isArray(rec.rs) ? rec.rs : [];
    const was = lastN(rec);
    if(n <= 0 && was !== 0 && !rec.rs.includes(today)){ rec.rs.push(today); dirty = true; }   // switched to all-rest: reset now (before the log entry below can merge)
    if(was === null || was !== n){
      const lastE = rec.plan[rec.plan.length - 1];
      if(lastE && lastE[0] === today){ lastE[1] = n; const pr = rec.plan[rec.plan.length - 2]; if(pr && +pr[1] === n) rec.plan.pop(); }   // changed twice today: keep one entry
      else rec.plan.push([today, n]);
      dirty = true; }
    for(let w = rec.epoch, i = 0; w <= monday(today) && i < 1200; w = add(w, 7), i++) if(rec.tg[w] == null){ rec.tg[w] = planTarget(rec.plan, w); dirty = true; }
    return { rec, dirty };
  }
  // write Shield events the replay produced into the ledger (once; later replays follow the ledger) and seal finished weeks
  function commit(rec, v){
    const sh = rec.sh = rec.sh && typeof rec.sh === 'object' ? rec.sh : { n0: 0, seal: '', ev: {} };
    const ev = sh.ev = sh.ev && typeof sh.ev === 'object' ? sh.ev : {}; let dirty = false;
    for(const x of v.shields.log){ const e = ev[x.w] = ev[x.w] || {}; if(!e[x.kind]){ e[x.kind] = x.at; dirty = true; } }
    for(const w of Object.keys(ev)) if(!Object.keys(ev[w]).length) delete ev[w];
    const lastDone = add(v.week.start, -7);
    if(lastDone >= rec.epoch && (sh.seal || '') < lastDone){ sh.seal = lastDone; dirty = true; }
    if(v.shields.conflicts.length){ const cf = rec.cf = Array.isArray(rec.cf) ? rec.cf : [];
      for(const x of v.shields.conflicts){ const key = x.w + x.k + x.at; if(!cf.some(y => y.w + y.k + y.at === key)){ cf.push(x); dirty = true; } }
      if(cf.length > 40) rec.cf = cf.slice(-40); }
    return dirty;
  }
  function view(){
    const today = g('todayKey') ? g('todayKey')() : new Date().toLocaleDateString('en-CA');
    const dayset = qualDays(g('sessions')), key = [...dayset].sort().join(',') + '|' + gymDays(g('gymPlan'), g('tpls')) + '|' + JSON.stringify(AW() ? AW().list() : 0);
    const gone = goneOf(Store.load('streak', null)), fp = () => today + '|' + key + '|' + gone.join() + '|' + JSON.stringify(Store.load('streak', null));
    if(memo && memo.fp === fp()) return memo.v;
    const { rec, dirty } = record(today, dayset), v = compute(dayset, rec, today, AW() && AW().list().length ? AW().isOff : null, gone);
    const d2 = commit(rec, v);
    if(dirty || d2 || v.best > (+rec.best || 0)){ rec.best = Math.max(+rec.best || 0, v.best); Store.save('streak', rec); }
    v.since = rec.since; v.mig3 = rec.mig3 || null;
    memo = { fp: fp(), v };
    return v;
  }

  // what the planner change means for the streak (shown when the user edits the planner): null when the target did not change
  function planNote(){
    const v = view(), now = v.on ? v.week.target : 0, next = v.week.next;
    if(next <= 0) return v.week.reset ? { k: 'stkPlanOff', p: {} } : null;   // all-rest: the streak was reset just now
    if(next === now) return null;
    return now <= 0 ? { k: 'stkPlanOn', p: { m: next } } : { k: 'stkPlanNext', p: { n: now, m: next } };
  }
  // for the coaches (Athlete OS training slice): the deterministic summary only, never the history
  function summary(){
    const v = view();
    return { tracking: v.on, state: v.state, weeklyTarget: v.week.target, doneThisWeek: v.week.done, stillNeeded: v.week.need, daysLeft: v.week.open,
      streak: v.total, best: v.best, shieldsHeld: v.shields.n, shieldMax: v.shields.max, ...(v.on && v.week.target < OPT && !v.week.full ? { planWeeksKept: v.week.run, planWeeksForShield: KEEP } : {}), protectedLastWeek: v.frozen, ...(v.week.away ? { awayWeek: true } : {}),
      saversHeld: v.shields.n, freezeMax: v.shields.max, kind: 'calculated', src: 'sessions+gymPlan' };
  }
  // device-only memory of messages already shown
  const seenGet = () => { const u = g('ui'); return (u && u.stk && typeof u.stk === 'object') ? u.stk : {}; };
  function pending(){ const s = seenGet().seen || {}; return notices(view()).filter(x => !s[x.key]); }
  function markSeen(keys){ const u = g('ui'); if(!u) return; const st = u.stk = Object.assign({}, seenGet()), s = st.seen = Object.assign({}, st.seen || {});
    keys.forEach(k => { s[k] = 1; }); const ks = Object.keys(s); if(ks.length > 40) ks.slice(0, ks.length - 40).forEach(k => delete s[k]); Store.save('ui', u); }

  // a planner edit that changes the number of Gym Days: say what it means (this week's goal stays, the new one starts Monday;
  // only Rest Days: the streak is reset to 0 now). The replay runs here too, so an all-rest switch is recorded at once.
  // (compared with the last count the saved record knows, so it works whether or not the streak was drawn yet in this session)
  if(typeof Store !== 'undefined' && Store.onChange) Store.onChange((name, ch, how) => {
    if(name !== 'gymPlan' || how !== 'save' || typeof toast !== 'function') return;
    const r = Store.load('streak', null), last = valid(r) && r.plan.length ? +r.plan[r.plan.length - 1][1] : null;
    if(last === null || last === gymDays(g('gymPlan'), g('tpls'))) return;
    setTimeout(() => { const note = planNote(); if(note) toast(t(note.k, note.p), undefined, undefined, 'streak'); }, 0);   // after the planner's own "saved" toast
  });

  return { compute, compute2, notices, planTarget, gymDays, qualDays, view, planNote, summary, pending, markSeen, monday, add, monthEnd, migrate, moveToShields,
    OPT, SHIELD_MAX, PLAN_MAX, KEEP, EARN_NEED, FREEZE_MAX };
})();

// ---------- drawing (Streak Shields, owner mock-up 20 Dec 2026): the streak bubble, the streak window, once-only messages ----------
const streakLabel = v => t('stkAria', { n: v.total, s: v.shields.n });
// the frozen flame: an ice crystal shown while a Shield is protecting the streak (last week was saved, this week's plan not met yet)
const STK_ICE = (size, gid) => `<svg class="stkice" width="${Math.round(size * .8)}" height="${size}" viewBox="0 0 64 80" style="overflow:visible" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${gid ? `<defs><linearGradient id="${gid}" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#a5ecff"/><stop offset=".45" stop-color="#38bdf8"/><stop offset="1" stop-color="#1763b0"/></linearGradient></defs>` : ''}<path fill="${gid ? `url(#${gid})` : '#38bdf8'}" stroke="#251e32" stroke-width="6.4" paint-order="stroke" d="M32 4 50 34 46 66 32 76 18 66 14 34Z"/><path fill="#0c3f7d" opacity=".42" d="M32 4 50 34 46 66 32 76 37 36Z"/><path fill="#e6faff" opacity=".8" d="M32 4 38 36 32 76 26 36Z"/><path fill="none" stroke="#e6faff" stroke-width="1.6" opacity=".8" d="M14 34h12M38 36l12-2M18 66l12-6M46 66l-12-6"/><path fill="none" stroke="#fffdf3" stroke-width="3.3" d="M19.5 36.5 25.5 23"/><path fill="#fffdf3" stroke="#251e32" stroke-width="3" paint-order="stroke" d="m50 8 2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4Z"/></svg>`;
// gradients shared by every shield and the crystal (drawn once per window / bubble; ids are page-wide)
const STK_DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'
  + '<linearGradient id="stkShG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bae6fd"/><stop offset="1" stop-color="#0284c7"/></linearGradient>'
  + '<linearGradient id="stkShAcc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--stk-acc-hi)"/><stop offset="1" style="stop-color:var(--t-accent)"/></linearGradient>'
  + '<linearGradient id="stkShGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e1a0"/><stop offset=".5" stop-color="#d4af37"/><stop offset="1" stop-color="#9c7a1a"/></linearGradient>'
  + '</defs></svg>';
// one shield badge, `frac` of it filled from the bottom as one smooth level; o: { edge, eo (outline strength), ew (outline width), cls, breathe }
const STK_SH = 'M12 1.8c2.9 1.7 5.9 2.6 9 2.9v8.1c0 6.1-3.8 10.6-9 12.9C6.8 23.4 3 18.9 3 12.8V4.7c3.1-.3 6.1-1.2 9-2.9Z';
let STK_CLIP = 0;
function stkBadge(frac, fill, o = {}){
  const id = 'stkc' + (++STK_CLIP), done = frac >= 1, top = 1.8, bot = 25.7;
  const lvl = frac > 0 ? `<g class="stklvl${!done && o.breathe ? ' stkbr' : ''}" style="--f:${frac}"><rect x="0" y="${top}" width="24" height="${(bot - top).toFixed(1)}" style="fill:${fill}"/></g>` : '';
  return `<svg class="stkbdg ${o.cls || ''}" viewBox="0 0 24 28" aria-hidden="true"><defs><clipPath id="${id}"><path d="${STK_SH}"/></clipPath></defs><g clip-path="url(#${id})">`
    + `<rect width="24" height="28" class="stkbg"/>${lvl}<rect x="12" width="12" height="28" fill="#000" opacity="${frac ? .14 : .06}"/>`
    + `<path d="${STK_SH}" fill="none" stroke="#fff" stroke-opacity="${frac ? .35 : 0}" stroke-width="1.6" transform="translate(12 13.5) scale(.8) translate(-12 -13.5)"/></g>`
    + `<path class="stkedge" d="${STK_SH}" fill="none" style="stroke:${o.edge || 'currentColor'}" stroke-opacity="${o.eo != null ? o.eo : frac ? 1 : .5}" stroke-width="${o.ew || 1.5}" stroke-linejoin="round"/></svg>`;
}
// 0.8: the streak bubble in the top left of Database (Food Library) and Gym Buddy (not My Food Log, owner 31 Dec 2026): the flame (the crystal while protected) and the number
function drawStkBubs(){ const bs = document.querySelectorAll('.stkbub'); if(!bs.length) return; let v; try{ v = Streak.view(); }catch(e){ return; }
  const html = `<span class="stkbi">${v.frozen ? STK_ICE(28) : flameIcon(v.total, 28)}</span><b class="flnum ${v.frozen ? 'stkfrz' : flameCls(v.total)}">${v.total}</b>`, lab = streakLabel(v);
  bs.forEach(b => { if(b.__stk !== html){ const up = b.__n != null && v.total > b.__n && !v.frozen; b.innerHTML = html; b.__stk = html; if(up) b.querySelector('.stkbi').classList.add('up'); } b.__n = v.total; b.classList.toggle('long', v.total > 99); b.setAttribute('aria-label', lab); }); }   // compare with what was drawn (the browser rewrites SVG markup), so the moving flame never restarts for nothing; one workout more = the flame flares up once (.up)
// Training Activity: the last four weeks, Monday to Sunday. Lime = a workout that counts for the streak, blue = one that counts towards a Shield,
// gold = every workout of a week with 5 or more, grey = a 6th / 7th workout (no reward). Today has a ring; days still to come are faded.
function stkCalendar(v){ const days = Streak.qualDays(sessions), tk = todayKey(), w0 = Streak.add(Streak.monday(tk), -21), wd = t('wdShort').split(' ');
  const head = [1, 2, 3, 4, 5, 6, 0].map(d => `<small>${esc((wd[d] || '').charAt(0))}</small>`).join('');
  let cells = '';
  for(let r = 0; r < 4; r++){ const w = Streak.add(w0, r * 7), wk = v.weeks.find(x => x.w === w), tg = wk && wk.o !== 'off' ? wk.t : null;
    let c = 0; for(let i = 0; i < 7; i++) if(days.has(Streak.add(w, i))) c++;
    let k = 0; for(let i = 0; i < 7; i++){ const d = Streak.add(w, i), on = days.has(d);
      let cls = '';
      if(on){ k++; cls = c >= Streak.OPT ? 'g' : tg == null || k <= tg ? 'w' : k <= Streak.OPT ? (wk.full ? 'w' : 'x') : 'z'; }
      cells += `<i class="${cls}${d === tk ? ' today' : ''}${d > tk ? ' fut' : ''}">${on ? svgIcon('check', 12, 3) : ''}</i>`; } }
  return `<div class="stkcard"><div class="stkrowt"><b>${esc(t('stkActivity'))}</b><small>${esc(t('stkLast4'))}</small></div><div class="stkcalg">${head}${cells}</div></div>`; }
function openStreak(){ drawStreak(); $('toast').classList.remove('show'); open('ovStreak');
  if(!(ui.stk && ui.stk.intro)){ ui.stk = Object.assign({}, ui.stk, { intro: 1 }); saveUI(); } }
// the number counts up (or down) from the last one this window showed, once per change
function stkCount(el, to){ const from = ui.stk && ui.stk.shown != null ? +ui.stk.shown : to;
  ui.stk = Object.assign({}, ui.stk, { shown: to }); saveUI();
  if(from === to || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)){ el.textContent = to; return; }
  const t0 = performance.now(), d = Math.min(900, 250 + Math.abs(to - from) * 60); el.textContent = from;
  const step = n => { const p = Math.min(1, (n - t0) / d), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(from + (to - from) * e); if(p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step); }
function drawStreak(){
  const v = Streak.view(), w = v.week, box = $('stkBody'); if(!box) return;
  const L = v.last, ok = w.done >= w.target, gold = w.maxed, OPT = Streak.OPT;
  // header: the flame (the ice crystal while a Shield protects the streak) and the number
  const head = `<div class="stkhead"><div class="stkbig"><span class="stkfl">${v.frozen ? STK_ICE(76, 'stkIceG') : flameIcon(v.total, 76) + flameBurst(v.total)}</span><b class="stkn flnum ${v.frozen ? 'stkfrz' : flameCls(v.total)}">${v.total}</b></div></div>`;
  // Avg Week: workout days per week over the last 4 finished weeks that had any training (from the workouts, so it is there from day one)
  const qd = Streak.qualDays(sessions), wk4 = [1, 2, 3, 4].map(i => { const m = Streak.add(w.start, -7 * i); let c = 0; for(let j = 0; j < 7; j++) if(qd.has(Streak.add(m, j))) c++; return c; });
  const first = wk4.findLastIndex ? wk4.findLastIndex(c => c > 0) : -1, used = first < 0 ? [] : wk4.slice(0, first + 1), avg = used.length ? (used.reduce((a, c) => a + c, 0) / used.length).toFixed(1).replace(/\.0$/, '') : '–';
  const stats = `<div class="stkcard stkstats"><div><small>${esc(t('stkLongest'))}</small><b>${v.best}</b></div><div><small>${esc(t('stkAvgWeek'))}</small><b>${avg}<em>${esc(t('stkWorkouts'))}</em></b></div>`
    + `<div><small>${esc(t('stkShieldsT'))}</small><b class="stkice-ink">${v.shields.n}<em>/ ${v.shields.max}</em></b></div></div>`;
  // last week: saved by a Shield, or the streak ended (shown during the week after)
  let banner = '';
  if(v.on && L && L.w === Streak.add(w.start, -7)){
    if(L.o === 'saved' && v.frozen) banner = `<div class="stkcard stkban saved"><b>${svgIcon('snow', 16, 2)}${esc(t('stkSavedB'))}</b><small>${esc(t(L.away ? (L.used ? 'stkSavedAw1' : 'stkSavedAw0') : L.used === 2 ? 'stkSavedB2' : 'stkSavedB1'))}</small></div>`;
    else if(L.o === 'fail' && L.before + (L.gain || 0) + (L.bonus || 0) > 0) banner = `<div class="stkcard stkban lost"><b>${svgIcon('x', 14, 2.6)}${esc(t('stkLostB', { n: L.before + (L.gain || 0) + (L.bonus || 0) }))}</b><small>${esc(t('stkLostBSub'))}</small></div>`;
  }
  // this week: the count, one bar per workout (lime = the plan, blue = towards a Shield, all gold at 5), Week Safe and the Shield box
  let week = '';
  if(v.on){
    const keep = w.target < OPT && !w.full && !w.earned ? w.run + (ok ? 1 : 0) : 0;   // the other way to a Shield: your own plan, 3 weeks in a row (said once it is on its way)
    const need = OPT - w.target, ex = Math.max(0, Math.min(w.done, OPT) - w.target);
    const bars = Array.from({ length: Math.max(OPT, w.target) }, (_, i) => { const plan = i < w.target, on = plan ? i < w.done : i - w.target < ex;
      return `<i class="${plan ? '' : 'ex'}${w.full ? ' fl' : ''}${on ? ' on' : ''}" style="--i:${i}"><b></b></i>`; }).join('');
    const safe = `<div class="stkbox col ${gold ? 'max' : ok ? 'ok' : w.away ? '' : 'risk'}">${svgIcon(ok ? 'check' : w.away ? 'shield' : 'x', 24, 2.6)}<small>${esc(t(gold ? 'stkMaxed' : w.away ? 'stkAwSafe' : 'stkSafe'))}</small></div>`;
    let right = '';
    const atRisk = !ok && !w.away && w.before > 0 && v.shields.n < w.cost;
    if(!ok && w.away) right = `<div class="stkbox col">${svgIcon('pause', 24, 2)}<small>${esc(t('awShort'))}</small></div>`;   // Away Mode: protected, nothing to warn about
    else if(!ok && w.before > 0){
      if(v.shields.n === 0) right = `<div class="stkbox col risk">${svgIcon('x', 24, 2.6)}<small>${esc(t('stkNoShields'))}</small></div>`;
      else { // the Shields this week would cost: red outline that grows stronger as the week runs out, flashing once the plan can't be reached
        const u = Math.min(1, w.need / Math.max(1, w.open)), flash = w.need >= w.open, short = v.shields.n < w.cost;
        const one = stkBadge(1, short ? 'var(--stk-red-soft)' : 'url(#stkShG)', { edge: 'var(--t-danger)', eo: (.25 + .75 * u).toFixed(2), ew: (1.2 + 1.4 * u).toFixed(2) });
        right = `<div class="stkbox"><span class="stkcost${flash ? ' flash' : ''}" style="--u:${u.toFixed(2)}" aria-label="${esc(t('stkCostA', { n: w.cost }))}"><span class="stkminus">−</span>${one.repeat(w.cost)}</span></div>`; }
    } else if(!w.full){   // the Shield being earned: fills as one smooth level with each workout above the plan; green when earned, gold in a maximized week
      const got = need ? Math.min(ex, need) : ok ? 1 : 0, frac = w.earned ? 1 : need ? got / need : got, done = frac >= 1;
      right = `<div class="stkbox" aria-label="${esc(done ? t('stkEarnedA') : t('stkEarnA', { n: got, m: need || 1 }))}">${got || done ? '' : '<span class="stkplus">+</span>'}`
        + stkBadge(frac, done ? (gold ? 'url(#stkShGold)' : 'url(#stkShAcc)') : 'var(--stk-ice)', { edge: done ? (gold ? 'var(--stk-gold)' : 'var(--t-accent)') : frac ? 'var(--stk-ice)' : 'var(--t-muted)', breathe: true, cls: done ? 'stkdone' : '' }) + '</div>'; }
    week = `<div class="stkcard stkweek"><div class="stkrowt"><div><b>${esc(t('stkWeek'))}</b><small>${esc(t('stkTotalSub'))}</small></div>`
      + `<span class="stkcnt${gold ? ' max' : ok ? ' ok' : ''}"><b>${w.done}</b><em> / ${w.target}</em></span></div>`
      + `<div class="stkbars${gold ? ' gold' : ''}">${bars}</div><div class="stktw${right ? '' : ' one'}">${safe}${right}</div>`
      + (atRisk ? `<div class="stkwarnbox">${svgIcon('warn', 22, 2)}<p>${esc(t('stkWarn'))}</p></div>` : '')
      + (keep ? `<small class="stknext">${esc(t('stkKeep', { n: keep, m: w.keep }))}</small>` : '')
      + (w.next !== w.target ? `<small class="stknext">${esc(t('stkWeekNext', { n: w.next }))}</small>` : '') + '</div>';
  } else week = `<div class="stkcard"><small class="stkoff">${esc(t(w.next > 0 ? 'stkOffNext' : 'stkOff'))}</small></div>`;
  const rules = `<button type="button" class="stkrulesb" data-stkrules>${esc(t('stkRules'))}${svgIcon('chevR', 14, 2.4)}</button>`;
  box.innerHTML = STK_DEFS + head + stats + banner + week + stkCalendar(v) + rules;
  stkCount(box.querySelector('.stkn'), v.total);
}
// Streak Rules: its own window, a deeper page of the streak window. The words follow compute() above: change them together
function openStreakRules(){ const box = $('stkRulesBody'), ic = n => svgIcon(n, 20, 2.1), sh = stkBadge(1, 'var(--stk-ice)', { edge: 'var(--stk-ice)' }), p = (k, c) => `<p${c ? ` class="${c}"` : ''}>${esc(t(k))}</p>`;
  const card = (icon, title, body, cls) => `<section class="srcard"><h3><span class="sric${cls ? ' ' + cls : ''}" aria-hidden="true">${icon}</span>${esc(t(title))}</h3>${body}</section>`;
  const row = (k, v, n) => `<div><dt>${esc(t(k))}</dt><dd${n ? '' : ' class="risk"'}>${n ? sh.repeat(n) : ''}<span>${esc(t(v))}</span></dd></div>`;
  box.innerHTML = card(ic('calendar'), 'stkRPlan', p('stkRPlan1') + p('stkRPlan2', 'srm') + p('stkRPlan3', 'srm'))
    + card(ic('flame'), 'stkRGrow', p('stkRGrow1') + p('stkRGrow2'))
    + card(sh, 'stkRShield', p('stkRShield1') + p('stkRShield1b') + p('stkRShield2') + p('stkRShield3', 'srm'))
    + card(ic('warn'), 'stkRMiss', `<dl>${row('stkRMissA', 'stkRUse1', 1)}${row('stkRMissB', 'stkRUse2', 2)}${row('stkRMissC', 'stkRReset', 0)}</dl>` + p('stkRMiss1'), 'risk')
    + card(ic('pause'), 'awTitle', p('stkR9'));
  open('ovStkRules'); }
// once-only messages (Shield used, streak lost, Shield earned, last chance…): shown as one toast when the app opens or comes back; the rest are marked seen
function streakNotify(){
  if(!ui.setupDone || document.querySelector('.overlay.open')) return;
  try{ if(Away.notify()) return; }catch(e){ console.warn('away', e); }   // the Gym Coach's "are you away?" goes first; the streak message waits for the next opening
  const all = Streak.pending(); if(!ui.stk || !ui.stk.intro0){ ui.stk = Object.assign({}, ui.stk, { intro0: 1 }); saveUI();
    if(!(ui.stk && ui.stk.intro)){ toast(t('stkIntro'), t('stkIntroBtn'), () => openStreak(), 'streak'); Streak.markSeen(all.map(x => x.key)); return; } }
  if(!all.length) return; const say = all[0]; Streak.markSeen(all.map(x => x.key));
  const msg = { new3: 'stkNew3', saved: say.n === 2 ? 'stkSavedT2' : 'stkSavedT', savedAway: say.n ? 'stkSavedAwT' : 'stkSavedAwT0', lost: 'stkLost', gone: 'stkGone', saver: 'stkSaverT', risk: 'stkRiskT', last: 'stkLast', one: 'stkOne', earned: say.by === 'plan' ? 'stkEarnP' : 'stkEarnT', off: 'stkOffT' }[say.kind];
  toast(t(msg, { n: say.best }), t('stkMore'), () => openStreak(), 'streak');
}
if(typeof document !== 'undefined' && document.addEventListener){
  setTimeout(() => { try{ streakNotify(); }catch(e){ console.warn('streak', e); } }, 2600);   // after start-up (a workout left open is asked about first)
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') setTimeout(() => { try{ streakNotify(); }catch(e){} }, 900); });
}
// the small shield next to the streak number on the profile: the Shields held (n of 4), drawn in ice blue while any is held
function saverMini(v){ if(!v || !v.on) return ''; const n = v.shields.n;
  return `<span class="stksv${n ? ' on' : ''}">${stkBadge(n ? 1 : 0, 'var(--stk-ice)', { edge: n ? 'var(--stk-ice)' : 'currentColor' })}<b>${n}</b></span>`; }
