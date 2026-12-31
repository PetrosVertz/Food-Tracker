// Usage Profile (owner, 31 Dec 2026): how THIS person records things in the app, so "nothing logged" can be read against their own way of using it.
// Food Track · Gym Buddy — plain browser script, after away.js. Read-only: nothing is saved, everything is worked out from the records themselves, so
// it works on old history at once and a corrected diary corrects it. In the background only (Settings › User Profile (Beta) › Export shows it).
//   used(d)        anything recorded on day d (workout, food, supplement, weigh-in)
//   profile()      the full picture: food, workouts, supplements, weigh-ins + how long they normally go without recording anything
//   silent()       how many days in a row up to yesterday have nothing at all (null: never recorded anything); stops at an away day
//   unusual()      are the last days out of the ordinary for them? → { from, days, score, need, quiet, known } | null
//   goneDays(a)    the days on which 21 empty days in a row were reached, from day a on (streak rule, js/streak.js)
// How "unusual" works: for each kind of record the chance that they record it on that weekday is learned from the 8 weeks at home before (recent weeks
// weigh more; a weekday with little history leans on their average). Each day then speaks for "away" or for "at home" (log likelihood ratio: a daily
// food logger's empty day says a lot, an occasional one's says little, anything recorded speaks against). The run of days ending yesterday with the
// highest sum is compared with the highest sum their normal weeks ever reached, so a person with ragged habits is asked later than a steady one.
// Somebody who records on under 4 days in 10 is never asked before a week.
// Not known yet (under 14 days at home or 8 days with records): plainly 7 days with nothing.

const UsageProfile = (() => {
  const DAY = 864e5, DK = /^\d{4}-\d{2}-\d{2}$/, LOOK = 56, HALF = 21, SCAN = 21, NEW_DAYS = 7, GONE = 21, KINDS = ['food', 'gym', 'supp', 'weigh'];
  const AWAY_P = .15, SURE = 4.6, SURE_MAX = 10;   // away = they record about a seventh of the usual · 4.6 = 100 to 1 · the bar never rises above 10
  const today = () => typeof todayKey === 'function' ? todayKey() : new Date().toLocaleDateString('en-CA');
  const ms = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)), add = (d, n) => new Date(ms(d) + n * DAY).toISOString().slice(0, 10), diff = (a, b) => Math.round((ms(b) - ms(a)) / DAY), wdOf = d => new Date(ms(d)).getUTCDay();
  const off = d => typeof Away !== 'undefined' && Away.isOff(d);
  const V = { log: () => typeof dayLog !== 'undefined' && dayLog || {}, supp: () => typeof suppLog !== 'undefined' && suppLog || {}, w: () => typeof weights !== 'undefined' && weights || {},
    ses: () => (typeof sessions !== 'undefined' && Array.isArray(sessions) ? sessions : []).filter(s => s && DK.test(s.date || '')) };
  const r1 = v => v == null || !isFinite(v) ? null : Math.round(v * 10) / 10, avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null, med = a => { if(!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
  const took = d => Object.values((V.supp()[d] || {}).takes || {}).reduce((n, l) => n + (l && l.length ? 1 : 0), 0);
  // what was recorded, day by day → { food, gym, supp, weigh } true / false
  const reader = () => { const tr = new Set(V.ses().map(s => s.date)), L = V.log(), W = V.w(); return d => ({ food: (L[d] || []).length > 0, gym: tr.has(d), supp: took(d) > 0, weigh: W[d] != null }); };
  const any = o => KINDS.some(k => o[k]);
  const used = (d, R) => any((R || reader())(d));
  const firstDay = () => { const c = [...V.ses().map(s => s.date), ...Object.keys(V.log()).filter(d => DK.test(d) && (V.log()[d] || []).length), ...Object.keys(V.supp()).filter(d => DK.test(d) && took(d)), ...Object.keys(V.w()).filter(d => DK.test(d))]; return c.reduce((a, d) => !a || d < a ? d : a, null); };

  // the days at home before `end`, newest first (at most n of them, never before their first record)
  function home(end, n, R, first){ const out = []; for(let i = 1, d = add(end, -1); out.length < n && i < n + 120 && first && d >= first; i++, d = add(end, -i)) if(!off(d)) out.push({ d, wd: wdOf(d), o: R(d) }); return out; }
  // the chance of each kind of record per weekday, learned from the days at home before `end`
  function learn(end, R, first){ const rows = home(end, LOOK, R, first), p = {};
    KINDS.forEach(k => { let W = 0, Y = 0; const w7 = Array(7).fill(0), y7 = Array(7).fill(0);
      rows.forEach((x, i) => { const w = Math.pow(.5, i / HALF); W += w; w7[x.wd] += w; if(x.o[k]){ Y += w; y7[x.wd] += w; } });
      const all = W ? Y / (W + 1) : 0; p[k] = w7.map((w, i) => Math.max(.01, Math.min(.92, (y7[i] + 2 * all) / (w + 2)))); });
    return { rows, p, known: rows.length >= 14 && rows.filter(x => any(x.o)).length >= 8 }; }
  const say = (M, wd, o) => KINDS.reduce((s, k) => { const p = M.p[k][wd]; return s + (o[k] ? Math.log(AWAY_P) : Math.log((1 - AWAY_P * p) / (1 - p))); }, 0);
  // the highest sum their own normal weeks reached: the bar an absence has to clear
  function bar(M){ let s = 0, top = 0; M.rows.slice().reverse().forEach(x => { s = Math.max(0, s + say(M, x.wd, x.o)); top = Math.max(top, s); }); return Math.min(SURE_MAX, Math.max(SURE, top + 2) + Math.max(0, 42 - M.rows.length) / 14); }   // under 6 weeks known: up to 2 more
  function best(M, R, first){ const td = today(); let s = 0, out = null; for(let i = 1; i <= SCAN; i++){ const d = add(td, -i); if(off(d) || d < first) break; s += say(M, wdOf(d), R(d)); if(!out || s > out.score) out = { from: d, days: i, score: s }; } return out; }

  const longest = rows => { let g = 0, G = 0; rows.slice().reverse().forEach(x => { if(any(x.o)) g = 0; else G = Math.max(G, ++g); }); return G; };   // days in a row with nothing at all
  function silent(R, first){ R = R || reader(); first = first || firstDay(); if(!first) return null; const td = today(); let n = 0; while(n < 800){ const d = add(td, -n - 1); if(d < first || off(d) || used(d, R)) break; n++; } return n; }
  function unusual(){ const R = reader(), first = firstDay(), td = today(); if(!first || first >= td) return null;
    const q = silent(R, first), cands = [];
    // learned from the days before the look-back (a long absence must not become the new normal), else from what there is before a week ago
    [learn(add(td, -SCAN), R, first), learn(add(td, -7), R, first)].filter(M => M.known).forEach(M => { const b = best(M, R, first); if(b) cands.push(b.from); });
    if(q >= 3) cands.push(add(td, -Math.min(q, SCAN)));
    let out = null, known = false;
    [...new Set(cands)].forEach(from => { const M = learn(from, R, first); if(!M.known) return; known = true; let s = 0; const quiet = new Set();   // judged with the days before it all began
      for(let d = from; d < td; d = add(d, 1)){ const o = R(d), wd = wdOf(d); s += say(M, wd, o); KINDS.forEach(k => { if(!o[k] && M.p[k][wd] >= .4) quiet.add(k); }); }
      const need = bar(M), days = diff(from, td); if(days >= (M.rows.filter(x => any(x.o)).length < M.rows.length * .4 ? NEW_DAYS : 3) && days > longest(M.rows) && quiet.size && s >= need && (!out || s > out.score)) out = { from, days, score: r1(s), need: r1(need), quiet: [...quiet], known: true }; });
    if(out || known) return out;
    return q >= NEW_DAYS ? { from: add(td, -q), days: q, score: null, need: null, quiet: ['all'], known: false } : null; }

  function goneDays(from){ const R = reader(), first = firstDay(), td = today(), out = []; if(!first) return out; let n = 0;
    for(let d = [first, add(from, -GONE)].sort()[1], i = 0; d < td && i < 1200; d = add(d, 1), i++){ if(used(d, R)) n = 0; else if(++n === GONE && d >= from) out.push(d); } return out; }

  // ---------- the whole picture (background only) ----------
  const hm = m => m == null ? null : String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.round(m % 60)).padStart(2, '0');
  const minOf = t => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m && +m[1] < 24 ? +m[1] * 60 + +m[2] : null; };
  function kind(k, rows, M){ const ds = rows.filter(x => x.o[k]); if(!ds.length) return { days: 0 }; let run = 0, top = 0, gap = 0, gaps = [];
    rows.slice().reverse().forEach(x => { if(x.o[k]){ run++; top = Math.max(top, run); if(gap && run === 1) gaps.push(gap); gap = 0; } else { run = 0; gap++; } });
    let now = 0; while(now < rows.length && rows[now].o[k]) now++;
    const rate = l => l.length ? r1(l.filter(x => x.o[k]).length / l.length * 7) : null, a = rate(rows.slice(0, 14)), b = rate(rows.slice(14, 42));
    const pct = Math.round(100 * ds.length / rows.length);
    return { days: ds.length, daysPerWeek: rate(rows), longestRun: top, runNow: now, usualGap: med(gaps) || 0, longestGap: Math.max(0, ...gaps), last: ds[0].d,
      chanceByWeekday: Object.fromEntries(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((n, i) => [n, Math.round(M.p[k][i] * 100)])),
      habit: pct >= 85 ? 'every day' : pct >= 55 ? 'most days' : pct >= 25 ? 'some days' : 'now and then', trend: a == null || b == null || rows.length < 28 ? null : a - b >= 1 ? 'more than before' : b - a >= 1 ? 'less than before' : 'steady' }; }
  function profile_(){ const R = reader(), first = firstDay(); if(!first) return { known: false, daysAtHome: 0 }; const M = learn(today(), R, first), rows = M.rows, L = V.log(), out = { known: M.known, since: first, daysAtHome: rows.length };
    KINDS.forEach(k => { out[k] = kind(k, rows, M); });
    if(out.food.days){ const per = [], meals = [], f = [], l = []; rows.filter(x => x.o.food).forEach(x => { const e = L[x.d], m = e.map(z => minOf(z && z.time)).filter(v => v != null).sort((a, b) => a - b); per.push(e.length);
        if(m.length){ let n = 1; for(let i = 1; i < m.length; i++) if(m[i] - m[i - 1] > 45) n++; meals.push(n); f.push(m[0]); l.push(m[m.length - 1]); } });
      const st = typeof AthleteState !== 'undefined' && AthleteState.dayStatus ? rows.filter(x => x.o.food).map(x => AthleteState.dayStatus(x.d)) : [];
      Object.assign(out.food, { entriesPerDay: med(per), timesPerDay: med(meals), firstAt: hm(med(f)), lastAt: hm(med(l)), completeDaysPct: st.length ? Math.round(100 * st.filter(s => s === 'full' || s === 'ok').length / st.length) : null }); }
    if(out.gym.days){ const S = new Set(rows.map(x => x.d)), ss = V.ses().filter(s => S.has(s.date)), pl = ss.filter(s => Array.isArray(s.planned) && s.planned.length); let P = 0, D = 0, main = z => z && z.done !== false && z.type !== 'W' && !z.drop && z.side !== 'R';
      pl.forEach(s => s.planned.forEach(e => { if(!Array.isArray(e)) return; const n = +e[1] || 0, x = (s.exercises || []).find(y => y && y.exId === e[0]); P += n; D += Math.min(n, x ? (x.sets || []).filter(main).length : 0); }));
      const sets = ss.flatMap(s => (s.exercises || []).flatMap(x => (x.sets || []).filter(main))), live = ss.filter(s => s.rec && s.rec.live != null).map(s => +s.rec.live);
      Object.assign(out.gym, { workouts: ss.length, setsPerWorkout: r1(sets.length / Math.max(1, ss.length)), plannedSetsLoggedPct: P ? Math.round(100 * D / P) : null, setsWithRepsPct: sets.length ? Math.round(100 * sets.filter(z => +z.r > 0).length / sets.length) : null, tickedLivePct: live.length ? Math.round(avg(live)) : null,
        logsEverySet: P ? D / P >= .9 : null }); }
    if(typeof supps !== 'undefined' && Array.isArray(supps) && typeof suppDueOn === 'function'){ let due = 0, ok = 0, full = 0, dd = 0; rows.forEach(x => { const l = supps.filter(s => { const b = typeof suppBorn === 'function' ? suppBorn(s) : null; return (!b || b <= x.d) && suppDueOn(s, x.d); }); if(!l.length) return; dd++;
        const n = l.filter(s => (((V.supp()[x.d] || {}).takes || {})[s.id] || []).length).length; due += l.length; ok += n; if(n >= l.length) full++; }); if(due) Object.assign(out.supp, { dueTakenPct: Math.round(100 * ok / due), allTakenDaysPct: Math.round(100 * full / dd) }); }
    out.anything = { daysPerWeek: r1(rows.filter(x => any(x.o)).length / Math.max(1, rows.length) * 7), longestGap: longest(rows), silentNow: silent(R, first), asksAt: M.known ? r1(bar(M)) : null };
    return out; }
  return { used, silent, unusual, goneDays, profile: profile_, GONE };
})();
