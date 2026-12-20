// Workout streak and the Streak Freeze (owner notes #31, #32; refinement Patch 27; replaces Change #13's monthly savers + Consistency Challenge).
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.
//
// The ONE owner of streak numbers. Rules (docs/refinement/OWNER_DECISIONS.md Q1–Q6, OWNER_FINAL_CLARIFICATION.md):
//   • the streak is a count of qualifying workout DAYS: +1 the moment a workout is finished, one per local calendar date (s.date), however many workouts
//   • the weekly planner's Gym Days = the week's target, LOCKED at Monday (a change applies from the next Monday). The target only decides whether
//     the count is kept when the week closes: met → kept; missed with ≥ 1 workout and a freeze held → the freeze protects the week; else → 0
//   • a zero-workout week can never be protected (the freeze is kept); the freeze is used automatically at week end, or as soon as the goal is out of
//     reach (today counts while it is still open) and at least one workout was done; workouts after that still count; one use per week at most
//   • one Streak Freeze at the start, at most one held, never expires; 5 qualifying days in one Monday–Sunday week earn one (once per week, only
//     when none is held: an award with no room is dropped, not saved for later)
//   • a planner with only Rest Days turns streaks off and resets the current streak to 0 at once (best and an unused freeze are kept). Nothing counts
//     until a training plan is set again (from its next Monday); the old count never comes back
// Saved here (Store 'streak', synced, in backups): { v: 1, rules: 2, since, epoch, base, best, plan: [[date, n]…], tg: { monday: n }, rs: [date…],
//   fz: { n0, seal, ev: { monday: { u, e, x } } }, cf: [] }
//   since = first day this system ran on this data · epoch = its Monday (the first week assessed) · base = the old streak carried over
//   plan = Gym-Day count changes ([''] = before since) · tg = the target locked for each week · best = personal best (never goes down)
//   rs = the dates an all-rest planner was switched on (each one a reset, kept for good so a same-day undo cannot bring the count back)
//   fz = the freeze ledger: n0 = freezes held at the start (1, or a migrated balance capped at 1), ev[week] = the date a freeze was used (u),
//        earned (e) or an award dropped because one was already held (x); seal = the last finished week written to the ledger
//   cf = freeze ledger events the replay no longer agrees with after a history change (kept as they happened, never re-awarded: owner decides)
// The streak count is always replayed from sessions (history edits / imports re-judge their week); freeze events, once written, are fixed.
// Device only (ui.stk): which streak messages were already shown, and whether the How Streaks Work intro was seen.

const Streak = (() => {
  // ---------- calendar: date keys 'YYYY-MM-DD' (the date a workout was saved under), arithmetic in UTC so DST / time zone moves never shift a day ----------
  const DK = /^\d{4}-\d{2}-\d{2}$/, DAY = 864e5, EARN_NEED = 5, FREEZE_MAX = 1;
  const ms = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
  const add = (d, n) => new Date(ms(d) + n * DAY).toISOString().slice(0, 10);
  const dow = d => (new Date(ms(d)).getUTCDay() + 6) % 7;   // Monday 0 … Sunday 6
  const monday = d => add(d, -dow(d));
  const monthEnd = m => add(add(m + '-01', 32).slice(0, 7) + '-01', -1);

  // ---------- targets ----------
  // the Gym-Day count in force for the week that starts on Monday w: the last planner change made BEFORE that Monday
  function planTarget(plan, w){ let n = 0; for(const e of plan || []) if(Array.isArray(e) && e[0] < w) n = +e[1] || 0; return n; }
  const targetOf = (rec, w) => rec.tg && rec.tg[w] != null ? +rec.tg[w] || 0 : planTarget(rec.plan, w);

  // ---------- the replay (pure): qualifying days + saved record + today → every week's result, the freeze and this week's state ----------
  // days: Set of date keys with at least one finished workout. Never reads globals; tools/streak-test.js runs it in Node.
  function compute(days, rec, today){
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
    // all-rest reset: said once, only when it actually took a streak away (a new user with an empty planner hears nothing)
    if(v.week.reset){ if(v.week.lost > 0) out.push({ key: 'off:' + v.week.reset, kind: 'off' }); }
    else if(L && L.o === 'off' && L.reset && L.lost > 0) out.push({ key: 'off:' + L.reset, kind: 'off' });
    if(v.week.used) out.push({ key: 'used:' + wk, kind: 'used' });
    else if(L && L.o === 'saved') out.push({ key: 'used:' + L.w, kind: 'saved' });
    if(L && L.o === 'fail' && L.before + L.c > 0) out.push({ key: 'lost:' + L.w, kind: 'lost' });
    if(v.state === 'reset') out.push({ key: 'lost:' + wk, kind: 'lost' });
    if(v.week.earned) out.push({ key: 'earn:' + wk, kind: 'earned' });
    else if(L && L.earned) out.push({ key: 'earn:' + L.w, kind: 'earned' });
    if(v.state === 'saver' && v.kept > 0) out.push({ key: 'saver:' + wk, kind: 'saver' });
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
  // Patch 27 migration (rules 1 → 2), once, keeps everything that was saved: the all-rest switches already in the planner log become resets,
  // the freeze starts at 1 (the first monthly saver was the initial grant; a held bonus saver is not carried: one at most) and every week from the
  // epoch is re-judged by the new rules, so a saver already used under the old rules is used here too and nothing is granted twice.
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
  let memo = null;
  // read + repair the saved record: seed it the first time, note planner changes (an all-rest switch = a reset, kept for good), lock this week's target
  function record(today, dayset){
    let rec = Store.load('streak', null), dirty = false;
    const n = gymDays(g('gymPlan'), g('tpls'));
    if(!valid(rec)){ const L = legacy(dayset, today);
      rec = { v: 1, rules: 2, since: today, epoch: monday(today), base: n > 0 ? L.base : 0, best: L.best, plan: [['', n]], tg: {}, rs: n > 0 ? [] : [today], fz: { n0: FREEZE_MAX, seal: '', ev: {} } };
      dirty = true; }
    if(rec.rules !== 2){ migrate(rec); dirty = true; }
    rec.tg = rec.tg && typeof rec.tg === 'object' ? rec.tg : {};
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
  // write freeze events the replay produced into the ledger (once; later replays follow the ledger) and seal finished weeks
  function commit(rec, v){
    const fz = rec.fz, ev = fz.ev = fz.ev && typeof fz.ev === 'object' ? fz.ev : {}; let dirty = false;
    for(const x of v.freeze.log){ const e = ev[x.w] = ev[x.w] || {}; if(!e[x.kind]){ e[x.kind] = x.at; dirty = true; } }
    for(const w of Object.keys(ev)) if(!Object.keys(ev[w]).length) delete ev[w];
    const lastDone = add(v.week.start, -7);
    if(lastDone >= rec.epoch && (fz.seal || '') < lastDone){ fz.seal = lastDone; dirty = true; }
    if(v.freeze.conflicts.length){ const cf = rec.cf = Array.isArray(rec.cf) ? rec.cf : [];
      for(const x of v.freeze.conflicts){ const key = x.w + x.k + x.at; if(!cf.some(y => y.w + y.k + y.at === key)){ cf.push(x); dirty = true; } }
      if(cf.length > 40) rec.cf = cf.slice(-40); }
    return dirty;
  }
  function view(){
    const today = g('todayKey') ? g('todayKey')() : new Date().toLocaleDateString('en-CA');
    const dayset = qualDays(g('sessions')), key = [...dayset].sort().join(',') + '|' + gymDays(g('gymPlan'), g('tpls'));
    const fp = () => today + '|' + key + '|' + JSON.stringify(Store.load('streak', null));
    if(memo && memo.fp === fp()) return memo.v;
    const { rec, dirty } = record(today, dayset), v = compute(dayset, rec, today);
    const d2 = commit(rec, v);
    if(dirty || d2 || v.best > (+rec.best || 0)){ rec.best = Math.max(+rec.best || 0, v.best); Store.save('streak', rec); }
    v.since = rec.since;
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
      streak: v.total, best: v.best, saversHeld: v.freeze.n, freezeMax: v.freeze.max, kind: 'calculated', src: 'sessions+gymPlan' };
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

  return { compute, notices, planTarget, gymDays, qualDays, view, planNote, summary, pending, markSeen, monday, add, monthEnd, migrate, EARN_NEED, FREEZE_MAX };
})();

// ---------- drawing (Change #13 UI): the flame pill's shields, the warning line, the streak window, once-only messages ----------
const STK_SHIELD = '<path d="M12 3l7 3v5.5c0 4.3-2.9 8-7 9.5-4.1-1.5-7-5.2-7-9.5V6z"/>';
const stkShield = (on, size) => `<svg class="stkshield${on ? ' on' : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${on ? 'currentColor' : 'none'}" fill-opacity="${on ? '.28' : '0'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">${STK_SHIELD}</svg>`;
let STK_ANIM = 0;   // until this time, the shield plays its short "used" pulse (a saver was just used for last week)
// the small shield next to the streak number: filled while the Streak Freeze is held (one at most), an outline when it is not
function saverMini(v){ if(!v || !v.on) return ''; const n = v.freeze.n, cls = Date.now() < STK_ANIM ? ' stkused' : '';
  return `<span class="stksv${cls}">${stkShield(n > 0, 12)}</span>`; }
const streakLabel = v => t('stkAria', { n: v.total, s: v.freeze.n });
const stkDate = d => fmtDate(d + 'T12:00:00');
// the status line. card = true: only the lines you can act on, in their short form (Today's gym card)
function streakLine(v, card){
  const w = v.week, k = v.state;
  if(card) return k === 'last' && v.kept > 0 ? t('stkCLast') : k === 'on' && w.need === 1 && v.kept > 0 ? t('stkCOne') : k === 'saver' && v.kept > 0 ? t('stkCSaver') : k === 'saved' ? t('stkCSaved') : k === 'reset' ? t('stkCLost') : null;
  if(k === 'last' && v.kept > 0) return t('stkLast');
  if(k === 'on' && w.need === 1 && v.kept > 0) return t('stkOne');
  if(k === 'saver') return t(v.kept > 0 ? 'stkSaver' : 'stkMissed');
  if(k === 'saved') return t('stkSavedNow');
  if(k === 'reset') return t('stkLost');
  if(k === 'off') return t(w.next > 0 ? 'stkOffNext' : 'stkOff');
  if(k === 'met') return t('stkMet');
  if(k === 'missed') return t('stkMissed');
  if(k === 'last') return t('stkLastNew');
  return t(w.need === 1 ? 'stkOneNew' : 'stkOn', { n: w.need, d: w.open });
}
// 0.8: the streak bubble in the top left of My Food Log, Food Library and Gym Buddy: the shield with the flame inside, and the number
const STK_BUB_ICON = () => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">${STK_SHIELD}<g transform="translate(7.4 7.6) scale(.38)" fill="currentColor" stroke="none">${ICON.flame}</g></svg>`;
function drawStkBubs(){ const bs = document.querySelectorAll('.stkbub'); if(!bs.length) return; let v; try{ v = Streak.view(); }catch(e){ return; }
  const html = `<span class="stkbi">${flameIcon(v.total, 22)}</span><b class="flnum ${flameCls(v.total)}">${v.total}</b>`, lab = streakLabel(v);
  bs.forEach(b => { if(b.__stk !== html){ b.innerHTML = html; b.__stk = html; } b.setAttribute('aria-label', lab); }); }   // compare with what was drawn (the browser rewrites SVG markup), so the moving flame never restarts for nothing
// 0.8: the streak history: the last four weeks, Monday to Sunday, every day you trained in green (today has a ring)
function stkCalendar(){ const days = Streak.qualDays(sessions), tk = todayKey(), w0 = Streak.add(Streak.monday(tk), -21), wd = t('wdShort').split(' ');
  const head = [1, 2, 3, 4, 5, 6, 0].map(d => `<small>${esc((wd[d] || '').charAt(0))}</small>`).join('');
  const cells = Array.from({ length: 28 }, (_, i) => { const d = Streak.add(w0, i), on = days.has(d), fut = d > tk;
    return `<i class="${on ? 'on' : ''}${d === tk ? ' today' : ''}${fut ? ' fut' : ''}">${+d.slice(8)}</i>`; }).join('');
  return `<div class="stkcard stkcal"><div class="stkrowt"><b>${esc(t('stkCal'))}</b></div><div class="stkcalg">${head}${cells}</div><small>${esc(t('stkCalSub'))}</small></div>`; }
function openStreak(intro){ drawStreak(intro); $('toast').classList.remove('show'); open('ovStreak');
  if(!(ui.stk && ui.stk.intro)){ ui.stk = Object.assign({}, ui.stk, { intro: 1 }); saveUI(); } }
function drawStreak(intro){
  const v = Streak.view(), w = v.week, box = $('stkBody'); if(!box) return;
  const firstTime = intro || !(ui.stk && ui.stk.intro);
  const chip = { on: 'stkStOn', last: 'stkStOn', met: 'stkStMet', saver: 'stkStSaver', saved: 'stkStSaved', off: 'stkStOff', reset: 'stkStReset', missed: 'stkStMissed' }[v.state];
  const cells = v.on ? Array.from({ length: Math.min(7, Math.max(w.target, w.done)) }, (_, i) => `<i class="${i < w.done ? (i < w.target ? 'on' : 'on extra') : ''}"></i>`).join('') : '';
  const fzN = v.freeze.n;   // Streak Freeze: one at most, never expires; 5 training days in one week earn one when none is held
  const savers = `<div class="stkcard stksavers"><span class="stkshields">${stkShield(fzN > 0, 26)}</span>
      <span class="stksv"><b>${esc(t('stkSavers'))}</b><small>${esc(t('stkSaverRule', { n: v.freeze.need }))}</small></span><b class="stkfrac">${fzN}/1</b></div>`;
  const how = `<details class="stkhow"${firstTime ? ' open' : ''}><summary><span>${esc(t('stkHow'))}</span><i class="stkchev" aria-hidden="true">${svgIcon('chevD', 18, 2.4)}</i></summary><ul>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<li>${esc(t('stkHow' + i))}</li>`).join('')}</ul></details>`;
  // layout (0.8): a centred header (flame + number, the label and status under it), Personal Best right under it, then the week, the four-week history,
  // the Streak Freeze and the how-to. The status sentence is shown only when it says something the week card does not (a lost / protected streak, a last chance).
  const line = ['on', 'met'].includes(v.state) ? '' : streakLine(v, false);
  box.innerHTML = `<div class="stkhead stk-${v.state}"><div class="stkbig"><span class="stkfl">${flameIcon(v.total, 48)}</span><b class="stkn flnum ${flameCls(v.total)}">${v.total}</b></div><div class="stksub"><span>${esc(t('pfStreak'))}</span><span class="stkchip stk-${v.state}">${esc(t(chip))}</span></div></div>
    <div class="stkcard stkbest"><span>${esc(t('stkBest'))}</span><b>${v.best}</b></div>
    ${line ? `<p class="stkline">${esc(line)}</p>` : ''}
    ${v.on ? `<div class="stkcard stkweek"><div class="stkrowt"><b>${esc(t('stkWeek'))}</b><span>${esc(t('stkWeekOf', { d: w.done, t: w.target }))}</span></div><div class="stkcells">${cells}</div>
      <small>${esc(w.need ? t(w.open === 1 ? 'stkWeekNeed1' : 'stkWeekNeed', { n: w.need, d: w.open }) : t('stkWeekDone'))}${w.next !== w.target ? ' · ' + esc(t('stkWeekNext', { n: w.next })) : ''}</small></div>` : ''}
    ${stkCalendar()}
    ${savers}
    ${how}`;
}
// once-only messages (a streak lost, protected, a last chance…): shown as one toast when the app opens or comes back; the rest are marked seen
function streakNotify(){
  if(!ui.setupDone || document.querySelector('.overlay.open')) return;
  const all = Streak.pending(); if(!ui.stk || !ui.stk.intro0){ ui.stk = Object.assign({}, ui.stk, { intro0: 1 }); saveUI();
    if(!(ui.stk && ui.stk.intro)){ toast(t('stkIntro'), t('stkIntroBtn'), () => openStreak(true), 'streak'); Streak.markSeen(all.map(x => x.key)); return; } }
  if(!all.length) return; const say = all.find(x => !x.quiet); Streak.markSeen(all.map(x => x.key)); if(!say) return;
  if(say.kind === 'saved' || say.kind === 'used'){ STK_ANIM = Date.now() + 1600; renderTodayRec(); if(typeof renderProfile === 'function') renderProfile(); }
  const msg = { saved: 'stkSavedT', used: 'stkUsedT', lost: 'stkLost', saver: 'stkSaver', last: 'stkLast', one: 'stkOne', earned: 'stkEarnT', off: 'stkOffT' }[say.kind];
  toast(t(msg), t('stkMore'), () => openStreak(), 'streak');
}
if(typeof document !== 'undefined' && document.addEventListener){
  setTimeout(() => { try{ streakNotify(); }catch(e){ console.warn('streak', e); } }, 2600);   // after start-up (a workout left open is asked about first)
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') setTimeout(() => { try{ streakNotify(); }catch(e){} }, 900); });
}
