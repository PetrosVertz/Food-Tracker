// Coaches 2.0 step 6 · check-ins: the coaches speak first, rarely. Plain-code rules over the app's records spot something worth saying; the
// coach shows it as a small message when its chat is opened (no AI call: the user taps "Ask" to talk about it, or Dismiss).
// Food Track · Gym Buddy — plain browser script, after charts.js.
// Rules: at most ONE check-in per coach per day; a dismissed one never comes back (per key); missing data never triggers one (unknown ≠ bad).
// Kinds (key → coach): protein low 4 logged days (food) · no leg work for 10+ days while training (gym) · weight flat 3 weeks on a cut / bulk (food)
//   · a lift standing still for 4 / 8 / 12 weeks by level (gym) · (part 3: many caution days in RECOVERY+'s history are one more reason for the lighter-week check-in, not a check-in of their own) · an open injury not
//   mentioned for 14 days (gym) · the weekly review on Mondays (both: food = calories / protein vs target, gym = sets and workouts).
// Coaches 3.0 B1: "Was yesterday complete?" (food) comes first when yesterday's log looks half-logged; the answer goes to profile.dayFull.
// Coaches 3.0 B2: a target change from the real maintenance (about every 2 weeks; shown as an Apply card) · the age, asked once.
// Athlete Profile part 7: after a hard workout with little food logged so far → one line about eating (food, at once).
// Coaches 3.0 D2: at most ONE question about the user a day across both coaches (the age card or a question inside a chat): profile.checkins.q.
// Saved in profile.checkins (synced, in backups; yours win): { day: { food, gym }, off: { <key>: 'YYYY-MM-DD' }, q: 'YYYY-MM-DD', sore?: { <group>: 'YYYY-MM-DD' },
//   pages?: { <page>: 'YYYY-MM-DD' } (page tips shown, owner 22 Dec 2026), wk?: { food | gym: { d, h: { <About You key>: text } } } (the Monday review's last "what I learned"), hints?: [tip key] (tips shown once) }
// (sore, Learning 1.0 batch 2: the day each muscle group was last asked how it feels; old profiles have none).

const AthleteCheckins = (() => {
  const DAY = 864e5;
  const dk = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const today = () => typeof todayKey === 'function' ? todayKey() : dk(new Date());
  const back = n => { const d = new Date(today() + 'T12:00:00'); d.setDate(d.getDate() - n); return dk(d); };
  const T_ = (k, o) => typeof t === 'function' ? t(k, o) : k;
  const P = () => (typeof profile !== 'undefined' && profile) ? profile : null;
  const rec = () => { const p = P(); if(!p) return null; if(!p.checkins || typeof p.checkins !== 'object') p.checkins = { day: {}, off: {} }; p.checkins.day = p.checkins.day || {}; p.checkins.off = p.checkins.off || {}; return p.checkins; };
  const save = () => { try{ if(typeof saveProfile === 'function') saveProfile(); }catch(e){} };
  // Coaches 3.0 B2: the goal's daily average against real maintenance, as calcTargets does it (a cut goes by body size: cutOff in js/ui.js, Engines 1.0 fix 11)
  const OFF = { bulk: () => 250, recomp: () => 0, cut: (bw, m) => -cutOff(bw, m) };
  const offBw = tg => { let w = null; try{ const tw = AthleteState.trendWeight && AthleteState.trendWeight(weights, 30); w = tw && tw.pts && tw.pts.length ? tw.pts[tw.pts.length - 1].kg : null; }catch(e){} return +w > 30 ? +w : +tg.bw > 30 ? +tg.bw : typeof bodyW === 'function' ? bodyW() : 75; };
  const S = () => typeof sessions !== 'undefined' && Array.isArray(sessions) ? sessions : [];
  const sday = s => s.date || String(s.start || '').slice(0, 10);

  const easy = () => { try{ return typeof GymIntel !== 'undefined' && GymIntel.light ? GymIntel.light() : new Set(); }catch(e){ return new Set(); } };   // Engines 1.0 fix 4: light workouts
  let AT = null; const clock = () => AT || new Date();   // the time a rule is judged at (next(coach, at); tests and the right-time nudge)
  const AW = () => typeof Away !== 'undefined' ? Away : null, away = d => { const A = AW(); return !!A && A.isOff(d); };
  const RULES = [
    // Away Mode (owner, 22 Dec 2026: "the gym coach should give a notification when he sees a routine broken through multiple days and suggest a
    // pause"): 2+ days with the usual routine broken → "Are you away?" with Travelling / Sick / Just A Break; the same card after 14 days away asks
    // whether they still are. It is the day's one question about them. The notification itself: Away.notify().
    { key: 'away', coach: 'gym', now: true, alert: true, test(){ const A = AW(); if(!A || asked()) return null; const s = A.suspect(), h = s ? null : A.home(), v = s || h ? null : A.review(); if(!s && !h && !v) return null;
      if(h) return { key: h.key, away: { from: h.from, days: h.days, rev: 1, last: h.last }, text: T_(h.any ? 'awHomeAnyQ' : 'awHomeQ'), ask: T_('awTitle') };
      return s ? { key: s.key, away: { from: s.from, days: s.days }, text: T_('awAskQ', { n: s.days }) + ' ' + T_('awSub'), ask: T_('awTitle') }
        : { key: v.key, away: { from: v.from, days: v.days, rev: 1 }, text: T_('awReviewQ', { n: v.days }), ask: T_('awTitle') }; } },
    // owner 8 Dec 2026 (items 5-6): an odd jump in a workout finished today (GymIntel.odd) → asked once: Recalibrate / Keep As Is; comes first, with a "!" on the coach
    { key: 'odd', coach: 'gym', now: true, alert: true, test(){ if(typeof GymIntel === 'undefined' || !GymIntel.odd) return null; const td = today(), r = rec();
      const ss = S().filter(s => sday(s) === td).sort((a, b) => String(b.start || '').localeCompare(String(a.start || '')));
      for(const s of ss){ const o = GymIntel.odd(s).find(x => !(r && r.off['odd:' + s.id + ':' + x.exId])); if(!o) continue;
        const n = typeof exName === 'function' ? exName(o.exId) : o.exId, f = v => (typeof fmt === 'function' ? fmt(+v.w) : +v.w) + ' kg × ' + v.r;
        return { key: 'odd:' + s.id + ':' + o.exId, text: T_(o.up ? 'ciOddUp' : 'ciOddDown', { n, p: o.pct, a: f(o.from), b: f(o.to) }), odd: { exId: o.exId, day: o.day, n } }; }
      return null; } },
    // Coaches 3.0 C2: short comments right after things happen (they take that coach's one check-in of the day; now: true → the dot shows
    // at once, not only at the usual hour). A workout finished today with a new best weight (or volume) → one line about it.
    { key: 'pr', coach: 'gym', now: true, test(){ const td = today(), ss = S().filter(s => sday(s) === td && Array.isArray(s.prs) && s.prs.length); if(!ss.length) return null;
      const s = ss[ss.length - 1], p = s.prs.find(x => x && x.kind === 'w' && +x.w > 0) || s.prs.find(x => x && x.kind === 'v'); if(!p) return null;
      const n = typeof exName === 'function' ? exName(p.exId) : p.exId;
      return { key: 'pr:' + s.id, text: p.kind === 'w' ? T_('ciPrW', { n, w: typeof fmt === 'function' ? fmt(+p.w) : +p.w, r: +p.r || 1 }) : T_('ciPrV', { n }), ask: T_('ciPrAsk', { n }), chart: { kind: 'strength', exercise: (typeof exById === 'function' && exById(p.exId) && exById(p.exId).en) || n } }; } },
    // Learning 1.0 batch 2 (owner, 16 Dec 2026): the soreness check-in. YESTERDAY's workout gave one muscle group clearly more work than usual
    // (1.5x its usual hard sets and 3+ more; usual = the middle of its last 8 weeks, 4+ workouts needed) or trained it again after 10+ days
    // off → today the Gym Coach asks how that muscle feels (a dot on the coach, a sets graph and the slider in the chat). It is today's one
    // question about the user; the same group at most every 14 days (28 once RECOVERY+ has learned that group well); ignored = gone tonight.
    { key: 'sorevol', coach: 'gym', now: true, test(){ const C = typeof RecoveryCore !== 'undefined' ? RecoveryCore : null; if(!C || !C.groupSetsOf || typeof exById !== 'function' || asked()) return null;
      const y = back(1), r = rec() || {}, last = r.sore && typeof r.sore === 'object' ? r.sore : {}, exf = id => { try{ return exById(id); }catch(e){ return null; } };
      const all = S().filter(s => s && Array.isArray(s.exercises)).sort((a, b) => sday(a).localeCompare(sday(b))), ys = all.filter(s => sday(s) === y); if(!ys.length) return null;
      let pg = {}; try{ pg = ((typeof RecoveryPlus !== 'undefined' ? RecoveryPlus.snapshot() : {}).personal || {}).groups || {}; }catch(e){}
      const tot = {}; ys.forEach(s => Object.entries(C.groupSetsOf(s, exf, typeof attShift === 'function' ? attShift : null)).forEach(([g, n]) => { tot[g] = (tot[g] || 0) + n; }));
      const cands = [];
      Object.entries(tot).forEach(([g, n]) => { const wait = pg[g] && pg[g].basis !== 'start' && (pg[g].n || 0) >= 8 ? 28 : 14; if(last[g] && last[g] > back(wait)) return;
        const prior = all.filter(s => sday(s) < y).map(s => ({ d: sday(s), n: C.groupSetsOf(s, exf, typeof attShift === 'function' ? attShift : null)[g] || 0 })).filter(o => o.n > 0);
        const win = prior.filter(o => o.d >= back(57)), lastD = prior.length ? prior[prior.length - 1].d : null, off = lastD ? Math.round((new Date(y + 'T12:00:00') - new Date(lastD + 'T12:00:00')) / DAY) : null;
        if(win.length >= 4){ const v = win.map(o => o.n).sort((a, b) => a - b), u = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
          if(n >= u * 1.5 && n - u >= 3) cands.push({ g, n, u: Math.round(u), x: n / u, back: off != null && off >= 10 ? off : null }); }
        if(!cands.some(c => c.g === g) && off != null && off >= 10 && n >= 3 && prior.length >= 2) cands.push({ g, n, u: null, x: 1.5, back: off }); });
      const c = cands.sort((a, b) => b.x - a.x)[0]; if(!c) return null;
      const nm = typeof ML === 'function' ? ML(c.g) : c.g, low = String(nm).toLowerCase();
      return { key: 'sorevol:' + y + ':' + c.g, sore: { g: c.g, x: Math.round(c.x * 100) / 100, n: c.n, u: c.u }, chart: { kind: 'musclesets', muscle: c.g },
        text: c.u ? T_('ciSoreVol', { g: low, n: c.n, u: c.u }) : T_('ciSoreBack', { g: low, d: c.back }), ask: T_('ciSoreAsk', { g: low }) }; } },
    // C2: in the evening, after a meal is logged, a clear protein gap today → one line with how much, and a food they often log that covers it
    // Athlete Profile part 7 (#17): a hard workout today (16+ working sets, ended 45+ min ago) and the food logged so far is light (under 45% of today's
    // calories) → one line about eating; nothing logged at all = unknown, never "ate nothing"
    { key: 'hardfuel', coach: 'food', now: true, test(){ if(typeof dayLog === 'undefined' || typeof targetFor !== 'function') return null;
      const td = today(), now = clock(); if(now.getHours() >= 23) return null; const main = z => z && z.done && z.type !== 'W' && !z.drop && !z.skip;
      const ss = S().filter(s => sday(s) === td && s.end && now - new Date(s.end) >= 45 * 6e4).map(s => ({ s, n: (s.exercises || []).reduce((a, x) => a + (x.sets || []).filter(main).length, 0) })).filter(o => o.n >= 16);
      const l = dayLog[td] || []; if(!ss.length || !l.length) return null; let tg = null; try{ tg = targetFor(td); }catch(e){} if(!tg || !(+tg.k > 0)) return null;
      const k = l.reduce((a, e) => a + (+e.kcal || 0), 0), p = l.reduce((a, e) => a + (+e.p || 0), 0); if(k >= tg.k * .45) return null;
      return { key: 'hardfuel:' + td, text: T_('ciHardFuel', { n: ss[ss.length - 1].n, k: Math.round(k), p: Math.round(p) }), ask: T_('ciHardFuelAsk'), chart: { kind: 'protein', days: 7 } }; } },
    { key: 'protgap', coach: 'food', now: true, test(){ if(away(today()) || typeof dayLog === 'undefined' || typeof targetFor !== 'function' || clock().getHours() < 17) return null;
      const td = today(), l = dayLog[td] || []; if(l.length < 2) return null; let tg = null; try{ tg = targetFor(td); }catch(e){} if(!tg || !(+tg.p > 0)) return null;
      const p = l.reduce((a, e) => a + (+e.p || 0), 0), gap = Math.round((+tg.p - p) / 5) * 5; if(p >= tg.p * .75 || gap < 30) return null;
      const wait = typeof MealFlow !== 'undefined' ? MealFlow.lateProtein() : null; if(wait && clock().getHours() * 60 + clock().getMinutes() < wait) return null;   // Meal Rhythm: they always catch up at dinner, so not before it
      const cnt = {}; for(let i = 1; i <= 28; i++) (dayLog[back(i)] || []).forEach(e => { if(e && e.name && +e.p >= 20){ const k = String(e.name).trim(); (cnt[k] = cnt[k] || { n: 0, p: 0 }).n++; cnt[k].p += +e.p; } });
      const best = Object.entries(cnt).filter(([, v]) => v.n >= 2 && v.p / v.n >= gap * .5).sort((a, b) => b[1].n - a[1].n)[0];
      return { key: 'protgap:' + td, text: T_('ciProtGap', { g: gap }) + (best ? ' ' + T_('ciProtGapF', { f: best[0], g: Math.round(best[1].p / best[1].n) }) : ''), ask: T_('ciProtGapAsk', { g: gap }), chart: { kind: 'protein', days: 7 } }; } },
    // Coaches 3.0 C5: the shared day plan — from 15:00, a big leg / full-body day tomorrow and few carbs so far → one line about dinner
    { key: 'carbtmr', coach: 'food', test(){ if(away(today()) || clock().getHours() < 15 || typeof AthleteState === 'undefined' || typeof dayLog === 'undefined' || typeof targetFor !== 'function') return null;
      let s = null; try{ s = AthleteState.get('schedule'); }catch(e){} const tm = s && s.tomorrow; if(!tm || tm.type !== 'gym' || (tm.work !== 'legs' && tm.work !== 'full')) return null;
      const td = today(), l = dayLog[td] || []; if(!l.length) return null; let tg = null; try{ tg = targetFor(td); }catch(e){} if(!tg || !(+tg.c > 0)) return null;
      if(l.reduce((a, e) => a + (+e.c || 0), 0) >= tg.c * .6) return null;
      return { key: 'carbtmr:' + td, text: T_(tm.work === 'legs' ? 'ciCarbLegs' : 'ciCarbFull', { n: tm.name ? ` (${tm.name})` : '' }), ask: T_('ciCarbAsk') }; } },
    // Coaches 3.0 B1: yesterday's log is well under its target and nobody said whether it was everything → ask once (Yes / No buttons)
    // Learning 1.0 batch 4: only when the app cannot tell by itself (AthleteState.dayDoubt)
    { key: 'dayfull', coach: 'food', test(){ if(typeof AthleteState === 'undefined' || !AthleteState.dayStatus || typeof dayLog === 'undefined') return null;
      const y = back(1); if(away(y) || AthleteState.dayStatus(y) !== 'low' || (AthleteState.dayDoubt && !AthleteState.dayDoubt(y))) return null;
      const k = Math.round((dayLog[y] || []).reduce((a, e) => a + (+e.kcal || 0), 0));
      return { key: 'dayfull:' + y, day: y, text: T_('ciDayLight', { k: typeof fmt === 'function' ? fmt(k) : k }), ask: T_('ciDayAsk') }; } },
    // Meal Rhythm step 5: they tried the coach's small change for a while → how did it go? Once per trial, from either coach
    { key: 'mealtry', coach: 'both', test(){ const x = typeof MealFlow !== 'undefined' ? MealFlow.trial() : null; if(!x || (x.gym ? x.of < 4 : x.of < 7)) return null; const p = { a: x.did, b: x.of, w: T_('tryW_' + x.what) };
      return { key: 'mealtry:' + x.id, text: T_(x.did ? (x.gym ? 'ciTryGym' : 'ciTryDay') : 'ciTryNone', p), ask: T_(x.did ? 'ciTryAsk' : 'ciTryNoneAsk', p) }; } },
    // Meal Rhythm step 4: a supplement they really take at another hour than the one set → offer that hour (a card to look at, then Apply / Discard); never changed by itself
    { key: 'supptime', coach: 'food', test(){ const o = typeof MealFlow !== 'undefined' ? MealFlow.suppOffer() : null; if(!o) return null; const c = h => typeof fmtClock === 'function' ? fmtClock(h) : h, p = { n: o.name, a: c(o.to), b: c(o.from) };
      return { key: `supptime:${o.id}:${o.from}`, text: T_('ciSuppTime', p), ask: T_('ciSuppTimeAsk', p), act: { id: 'setSuppTime', args: { id: o.id, time: o.to }, why: T_('ciSuppTimeWhy', p), coach: 'food' } }; } },
    // Coaches 3.0 B6: a monthly look back with one focus — the first 3 days of a month, when last month has 8+ logged food days (Food Coach)
    // or 4+ workouts (Gym Coach); the answer comes from the AI with the app's records (weeklyDigest and the rest)
    { key: 'monthly', coach: 'both', test(coach){ const td = today(), dd = +td.slice(8, 10); if(dd > 3) return null; const pm = back(dd).slice(0, 7);
      const n = coach === 'gym' ? new Set(S().filter(s => sday(s).startsWith(pm)).map(sday)).size : typeof dayLog === 'undefined' ? 0 : Object.keys(dayLog).filter(d => d.startsWith(pm) && (dayLog[d] || []).length).length;
      if(n < (coach === 'gym' ? 4 : 8)) return null;
      const m = new Date(pm + '-15T12:00:00').toLocaleDateString(typeof lang !== 'undefined' && lang === 'el' ? 'el-GR' : 'en-GB', { month: 'long' });
      return { key: 'monthly:' + coach + ':' + pm, text: T_(coach === 'gym' ? 'ciMonthGym' : 'ciMonthFood', { m }), ask: T_(coach === 'gym' ? 'ciMonthGymAsk' : 'ciMonthFoodAsk', { m }),
        chart: coach === 'gym' ? { kind: 'sets' } : { kind: 'kcal', days: 30 } }; } },
    // Coaches 3.0 B2: the real maintenance says the targets are off for the goal → offer the change (a card to look at, then Apply / Discard);
    // about every 2 weeks at most, never within 2 weeks of a target change, at most 400 kcal at a time, carbs take the change
    // Coaches 3.0 C7: a phase that has run long (a cut 16+ weeks, a bulk 24+ weeks) → one line to review it (again every 8 weeks)
    { key: 'phase', coach: 'food', test(){ let ph = []; try{ ph = typeof AthleteTimeline !== 'undefined' ? AthleteTimeline.phases() : []; }catch(e){} const c = ph[0];
      const lim = c && !c.to ? { cut: 16, bulk: 24 }[c.goal] : null; if(!lim || c.weeks < lim) return null;
      const d = typeof fmtDay === 'function' ? fmtDay(c.from) : c.from;
      return { key: `phase:${c.goal}:${c.from}:${Math.floor((c.weeks - lim) / 8)}`, text: T_(c.goal === 'cut' ? 'ciPhaseCut' : 'ciPhaseBulk', { w: c.weeks, d }), ask: T_(c.goal === 'cut' ? 'ciPhaseCutAsk' : 'ciPhaseBulkAsk'), chart: { kind: 'weight' } }; } },
    { key: 'targets', coach: 'food', test(){ if(away(today())) return null; const tg = typeof targets !== 'undefined' ? targets : null; if(!tg || !OFF.hasOwnProperty(tg.goal) || !tg.gym || !tg.rest || typeof AthleteState === 'undefined' || !AthleteState.maintenance) return null;
      // the last real change: the targets' own history (targetsStamp keeps the day before each change; a weigh-in re-saves targets, so the save time does not tell)
      const last = [...(Array.isArray(tg.hist) ? tg.hist.map(x => x && x.before) : []), tg.goalAt].filter(d => typeof d === 'string').sort().pop(); if(last && last > back(14)) return null;
      if(typeof CoachThinks !== 'undefined' && CoachThinks.off().includes('maint')) return null;   // B4: the user said the maintenance is not right
      if(typeof AthleteCycle !== 'undefined' && AthleteCycle.quiet()) return null;   // B7: around a period a weigh-in can read high from water: wait
      const mt = AthleteState.maintenance(); if(!mt) return null;
      const gd = typeof gymPlan !== 'undefined' && gymPlan ? [0, 1, 2, 3, 4, 5, 6].filter(d => gymPlan[d] && gymPlan[d].tpl && gymPlan[d].tpl !== 'rest').length || 3 : 3;
      const avg = (gd * +tg.gym.k + (7 - gd) * +tg.rest.k) / 7; let sh = Math.round((mt.kcal + OFF[tg.goal](offBw(tg), mt.kcal) - avg) / 50) * 50; if(Math.abs(sh) < 150) return null;
      // Learning 1.0 batch 4: only when the maintenance range is narrow enough (not 'learning', ±300 or less) and the change is bigger than its doubt
      if(mt.sure === 'learning' || (mt.hi != null && Math.abs(sh) < mt.hi - mt.kcal)) return null; sh = Math.max(-400, Math.min(400, sh));
      const nx = x => ({ k: Math.round((+x.k + sh) / 50) * 50, p: +x.p, c: Math.max(0, Math.round((+x.c + sh / 4) / 5) * 5), f: +x.f }), fm = v => typeof fmt === 'function' ? fmt(v) : v;
      const per = Math.floor(new Date(today() + 'T12:00:00').getTime() / (14 * DAY));
      return { key: 'targets:' + per, tgt: { gym: nx(tg.gym), rest: nx(tg.rest) }, text: T_(sh > 0 ? 'ciTgtUp' : 'ciTgtDown', { n: mt.days, m: fm(mt.kcal), s: fm(Math.abs(sh)) }), ask: T_('ciTgtAsk') }; } },
    // Coaches 3.0 B2: the age, once (it makes the calculated targets fit); only after a few logged days, and never again once answered or skipped
    { key: 'age', coach: 'food', test(){ const p = P(); if(!p || +p.age > 0 || typeof dayLog === 'undefined' || asked()) return null;   // D2: one question about them a day
      return Object.keys(dayLog).filter(d => d < today() && (dayLog[d] || []).length).length >= 5 ? { key: 'age', age: true, text: T_('ciAge'), ask: T_('ciAgeAsk') } : null; } },
    { key: 'protein', coach: 'food', test(){ if(typeof dayLog === 'undefined' || typeof targetFor !== 'function') return null;
      const ds = Object.keys(dayLog).filter(d => d < today() && !away(d) && (dayLog[d] || []).length >= 3 && (typeof AthleteState === 'undefined' || !AthleteState.counts || AthleteState.counts(d))).sort().slice(-4); if(ds.length < 4 || ds[0] < back(7)) return null;
      const low = ds.filter(d => { const tg = targetFor(d), l = dayLog[d], k = l.reduce((a, e) => a + (+e.kcal || 0), 0), p = l.reduce((a, e) => a + (+e.p || 0), 0); return tg && k >= tg.k * .6 && p < tg.p * .8; });
      return low.length === 4 ? { key: 'protein:' + ds[3], text: T_('ciProtein'), ask: T_('ciProteinAsk'), chart: { kind: 'protein', days: 7 } } : null; } },
    { key: 'legs', coach: 'gym', test(){ if(typeof AthleteGuard !== 'undefined' && AthleteGuard.hurt(['quads', 'hamstrings', 'glutes', 'calves', 'adductors'])) return null;   // Engines 1.0 fix 3: never "you skipped legs" to someone whose leg hurts
      const ss = S().filter(s => sday(s) >= back(28)); if(ss.length < 4) return null;
      let legs = null; try{ legs = S().filter(s => (s.exercises || []).some(x => { const e = typeof exById === 'function' ? exById(x.exId) : null; return e && ['quads', 'hamstrings', 'glutes', 'legs'].includes(e.m); })).map(sday).sort().pop() || null; }catch(e){ return null; }
      if(away(today())) return null; const ago = legs ? Math.round((new Date(today()) - new Date(legs)) / DAY) - (AW() ? AW().count(legs, today()) : 0) : 99; return ago >= 10 ? { key: 'legs:' + (legs || 'never'), text: T_('ciLegs', { n: ago >= 99 ? '10+' : ago }), ask: T_('ciLegsAsk') } : null; } },
    { key: 'weight', coach: 'food', test(){ const tg = typeof targets !== 'undefined' ? targets : null; if(!tg || (tg.goal !== 'cut' && tg.goal !== 'bulk') || typeof weights === 'undefined') return null;
      if(typeof AthleteCycle !== 'undefined' && AthleteCycle.quiet()) return null;   // Coaches 3.0 B7: not around a period (water weight)
      const ds = Object.keys(weights).filter(d => d >= back(21) && +(weights[d]) > 30).sort(); if(ds.length < 4 || ds[0] > back(17)) return null;
      // Coaches 3.0 B1: the change of the smoothed trend weight when there is one (a single light or heavy weigh-in does not decide it)
      const tw = typeof AthleteState !== 'undefined' && AthleteState.trendWeight ? AthleteState.trendWeight(weights, 30) : null, at = d => { const p = tw && tw.pts.find(x => x.d === d); return p ? p.kg : null; };
      const ch = at(ds[0]) != null && at(ds[ds.length - 1]) != null ? at(ds[ds.length - 1]) - at(ds[0]) : +weights[ds[ds.length - 1]] - +weights[ds[0]]; return Math.abs(ch) < .3 ? { key: 'weight:' + ds[ds.length - 1].slice(0, 7), text: T_(tg.goal === 'cut' ? 'ciFlatCut' : 'ciFlatBulk'), ask: T_('ciFlatAsk'), chart: { kind: 'weight' } } : null; } },
    // Engines 1.0 fix 8: a lift standing still for 4 / 8 / 12 weeks by level (GymIntel.flat: never in a cut, never from a light week or one tired day)
    { key: 'stuck', coach: 'gym', test(){ if(typeof GymIntel === 'undefined' || !GymIntel.flat) return null;
      // what their own sets show next to it: nearly every set to failure, or reps lost after short rests (AthleteState.lifts; not when they said it is not right)
      const why = id => { try{ const v = AthleteState.lifts()[id] || {}, o = CoachThinks.off(); return v.failPct >= 80 && !o.includes('fail') ? 'ciStuckFail' : v.restCost && !o.includes('rest') ? 'ciStuckRest' : 'ciStuck'; }catch(e){ return 'ciStuck'; } };
      const ids = [...new Set(S().slice(-20).flatMap(s => (s.exercises || []).map(x => x.exId)))];
      for(const id of ids){ const f = GymIntel.flat(id); if(!f) continue; const n = typeof exName === 'function' ? exName(id) : id;
        return { key: 'stuck:' + id + ':' + Math.floor(new Date(today() + 'T12:00:00').getTime() / (f.weeks * 7 * DAY)), text: T_(why(id), { n, w: f.weeks }), ask: T_('ciStuckAsk', { n }), chart: { kind: 'strength', exercise: (typeof exById === 'function' && exById(id).en) || n } }; }
      return null; } },
    // Coaches 3.0 B5: a lighter week — 5 weeks in a row with 2+ workouts each, and 2+ of the 4 most-done lifts clearly under what is typical
    // for them the last TWO times (GymIntel.drops, fix 8) → Show Me puts the Light Week switch as an Apply card (Engines 1.0 fix 4; before: a lighter copy of one workout)
    { key: 'lighter', coach: 'gym', test(){
      // Engines 1.0 fix 4: not in a Light Week, nor in the three weeks after one (the switch, or two clearly easier workouts)
      const LS = easy(), li = S().filter(s => LS.has(s.id) && sday(s) >= back(21)); if((typeof lightWk === 'function' && lightWk()) || li.length >= 2 || li.some(s => s.light === true)) return null;
      const ss = S().filter(s => sday(s) >= back(42) && sday(s) < today());
      for(let w = 0; w < 5; w++) if(ss.filter(s => sday(s) >= back(7 * w + 7) && sday(s) < back(7 * w)).length < 2) return null;
      const D = typeof GymIntel !== 'undefined' && GymIntel.drops ? GymIntel.drops() : { n: 0, level: '' };
      // Coaches 3.0 C8: or RECOVERY+ says fatigue has built up over weeks (5+ hard weeks in a row, no lighter week).
      // Fix 8: training steadily is not a reason by itself: hard weeks or caution days count only with a lift that is down, or when their own ratings stay very hard
      let wl = null; try{ wl = typeof RecoveryPlus !== 'undefined' && RecoveryPlus.snapshot ? RecoveryPlus.snapshot().weeksLoad : null; }catch(e){}
      // Athlete Profile part 3 (one lighter-week signal): the recovery history (10+ of the last 14-21 recorded days with a caution verdict) is a third
      // reason for the SAME check-in, with the same Apply card; there is no separate "deload" check-in any more
      const H = typeof AthleteRecHist !== 'undefined' ? AthleteRecHist.list(21) : [], hc = H.length >= 14 ? H.filter(r => r.overall === 'caution').length : 0, hist = hc >= 10;
      // (a jump against the usual week is no longer a reason: it does not predict injury; it is information inside Muscle Recovery (Recovery Insights), engines-v1 section 3)
      const built = !!(wl && wl.status === 'accumulating') && (!!wl.byEffort || !!D.level), lifts = D.level === 'clear'; if(!lifts && !built && !(hist && D.level)) return null;
      return { key: 'lighter:' + Math.floor(new Date(today() + 'T12:00:00').getTime() / (21 * DAY)), text: lifts ? T_('ciLight', { n: D.n }) : built ? T_(wl.byEffort ? 'ciLightEff' : 'ciLightWk', { n: wl.hardWeeksInRow, e: wl.effortRun }) : T_('ciDeload', { n: hc, d: H.length }), ask: T_('ciLightAsk'),
        act: { id: 'lightWeek', args: { on: true }, why: T_('ciLightWhy'), coach: 'gym' } }; } },
    // Recorder 1.0 step 4 (owner, 24 Dec 2026): the same swap in each of the last 3 workouts from a saved workout → offer to put it in (Apply card); never again for that pair once turned down
    { key: 'swapplan', coach: 'gym', test(){ if(typeof WorkoutFlow === 'undefined' || (typeof active !== 'undefined' && active)) return null; const w = WorkoutFlow.swaps()[0]; if(!w) return null; const n = id => typeof exName === 'function' ? exName(id) : id, p = { a: n(w.from), b: n(w.to), n: w.n, w: w.name };
      return { key: `swapplan:${w.tpl}:${w.from}:${w.to}`, text: T_('ciSwapPlan', p), ask: T_('ciSwapPlanAsk', p), act: { id: 'swapInPlan', args: { tpl: w.tpl, from: w.from, to: w.to }, why: T_('ciSwapPlanWhy', p), coach: 'gym' } }; } },
    // Engines 1.0 fix 3: a red mark ran out in the last 3 days (nobody tapped Mark As Healed) → ask once how it feels, instead of quietly calling it safe
    { key: 'markend', coach: 'gym', test(){ let F = []; try{ F = typeof injFlags !== 'undefined' ? injFlags : []; }catch(e){}
      const end = x => x.at + x.days * DAY, f = (Array.isArray(F) ? F : []).filter(x => x && x.level === 'red' && end(x) <= Date.now() && end(x) > Date.now() - 3 * DAY).sort((a, b) => end(b) - end(a))[0]; if(!f) return null;
      const m = typeof injName === 'function' ? injName(f) : f.head || f.group; return { key: 'markend:' + f.id, text: T_('ciMarkEnd', { m }), ask: T_('ciMarkEndAsk', { m }) }; } },
    { key: 'injury', coach: 'gym', test(){ if(typeof AthleteMemory === 'undefined') return null;
      const i = AthleteMemory.list().filter(x => x.kind === 'injury' && x.open !== false && Date.now() - (x.last || x.at) > 14 * DAY)[0];
      return i ? { key: 'injury:' + i.id, text: T_('ciInjury', { x: i.text }), ask: T_('ciInjuryAsk', { x: i.text }) } : null; } },
    { key: 'weekly', coach: 'both', test(coach){ if(new Date(today() + 'T12:00:00').getDay() !== 1) return null;
      if(typeof AthleteTools === 'undefined') return null;
      const lw = learnedWeek(coach), hint = hintFor(coach);
      return { key: 'weekly:' + coach + ':' + today(), text: T_(coach === 'gym' ? 'ciWeekGym' : 'ciWeekFood'), ask: T_(coach === 'gym' ? 'ciWeekGymAsk' : 'ciWeekFoodAsk'), chart: coach === 'gym' ? { kind: 'sets' } : { kind: 'kcal', days: 7 },
        ...(lw.lines.length ? { learned: lw.lines } : {}), wkSnap: lw.snap, ...(hint ? { hint } : {}) }; } },
    // owner 22 Dec 2026: a page they do not use yet → one line about it and a button that opens it. Always the LAST rule: anything about their
    // own training or food comes first. See PAGES below for when.
    { key: 'page', coach: 'both', test(coach){ const p = pageFor(coach); return p ? { key: 'page:' + p, page: p, text: T_('ciPg_' + p), ask: T_('ciPgAsk', { n: T_(PAGES[p].name) }) } : null; } },
  ];
  // Page tips: each page once ever (profile.checkins.pages = { <page>: the day it was shown }), one a week per coach, never in a running workout or in Away Mode.
  // Only a page not opened in the last 21 days (ui.seen, written by pageSeen() in ui.js; this device), and only once this phone has watched for
  // 7 days (so nobody is sent to a page they open daily), and only when the records give that page something to show.
  const PAGES = {
    'gym-prog': { coach: 'gym', name: 'hubProg', ok: () => S().length >= 4 },
    'gym-rec': { coach: 'gym', name: 'hubRec', ok: () => S().filter(s => sday(s) >= back(14)).length >= 2 },
    'gym-week': { coach: 'gym', name: 'hubWeek', ok: r => S().filter(s => sday(s) >= back(28)).length >= 3 && !hasPlan() && !(Array.isArray(r.hints) && r.hints.includes('plan')) },
    'gym-lib': { coach: 'gym', name: 'hubLib', ok: () => S().filter(s => sday(s) >= back(28)).length >= 3 },
    mymeals: { coach: 'food', name: 'tabMyMeals', ok: () => logged() >= 5 },
    knows: { coach: 'food', name: 'tabKnows', ok: () => logged() >= 10 },
    supps: { coach: 'food', name: 'tabSupps', ok: () => logged() >= 7 } };
  const hasPlan = () => !!(typeof gymPlan !== 'undefined' && gymPlan && Object.values(gymPlan).some(p => p && p.tpl && p.tpl !== 'rest'));
  const logged = () => typeof dayLog === 'undefined' ? 0 : Object.keys(dayLog).filter(d => d >= back(28) && (dayLog[d] || []).length).length;
  function pageFor(coach){ const r = rec(), sn = typeof ui !== 'undefined' && ui && ui.seen; if(!r || away(today()) || !sn || !sn.from || sn.from > back(7) || (typeof active !== 'undefined' && active)) return null;
    const was = r.pages && typeof r.pages === 'object' ? r.pages : {}, op = sn.p || {}, mine = Object.keys(PAGES).filter(p => PAGES[p].coach === coach);
    if(mine.some(p => was[p] > back(7))) return null;
    return mine.find(p => !was[p] && !(op[p] > back(21)) && (typeof libShown !== 'function' || libShown(p)) && PAGES[p].ok(r)) || null; }
  // Learning 1.0 batch 5: the Monday review's "what I learned" — the About You conclusions (CoachThinks) for this coach that are new or changed
  // since the last review it showed (profile.checkins.wk[coach] = { d, h: { <key>: text } }, written by shown()); at most 3. Nothing is said
  // about lines the user marked Not Right. → { lines: [text], snap: { <key>: text } }
  const LG = { food: ['food', 'body'], gym: ['gym', 'body'] };
  function learnedWeek(coach){ let L = []; try{ L = typeof CoachThinks !== 'undefined' ? CoachThinks.lines().filter(l => (LG[coach] || []).includes(l.group)) : []; }catch(e){ L = []; }
    const snap = {}; L.forEach(l => { snap[l.key] = String(l.text).slice(0, 160); });
    const r = rec(), was = r && r.wk && r.wk[coach] && r.wk[coach].h && typeof r.wk[coach].h === 'object' ? r.wk[coach].h : {};
    const lines = L.filter(l => was[l.key] !== snap[l.key]).map(l => snap[l.key]);
    // Learning 1.0 batch 6: and what the Athlete Picture became SURE of since the last review (h['p:<key>'] = how sure it was then). The first
    // review only writes the picture down; a line comes when a fact moves from learning / fair to sure.
    try{ if(typeof AthletePicture !== 'undefined'){ const ps = AthletePicture.snap(), prev = {}; Object.keys(was).forEach(k => { if(k.startsWith('p:')) prev[k.slice(2)] = was[k]; });
      Object.entries(ps).forEach(([k, v]) => { if(PG[coach] && PG[coach](k)) snap['p:' + k] = v; });
      AthletePicture.nowSure(prev).filter(k => PG[coach] && PG[coach](k)).forEach(k => { const x = sureLine(k); if(x) lines.unshift(x); }); } }catch(e){}
    return { lines: lines.slice(0, 3), snap }; }
  // which picture facts each coach talks about, and the plain line for one that became sure
  const PG = { food: k => ['maintenanceKcal', 'weightTrendKgWeek', 'fuelLift'].includes(k), gym: k => /^(recovery|tolerance):/.test(k) || ['experience', 'trainsPerWeek', 'recoverySpeed', 'weightSuggestions', 'recoveryModel'].includes(k) };
  function sureLine(k){ const f = AthletePicture.get(k), v = f && f.value; if(!f) return null;
    if(k === 'maintenanceKcal' && v && v.kcal) return T_('ciSureMaint', { lo: Math.round((v.lo || v.kcal) / 10) * 10, hi: Math.round((v.hi || v.kcal) / 10) * 10 });
    if(k.startsWith('recovery:')) return T_('ciSureRecov', { g: typeof ML === 'function' ? ML(k.slice(9)) : k.slice(9) });
    if(k.startsWith('tolerance:')) return T_('ciSureTol', { g: typeof ML === 'function' ? ML(k.slice(10)) : k.slice(10) });
    return ['weightTrendKgWeek', 'experience', 'trainsPerWeek', 'recoverySpeed', 'weightSuggestions', 'recoveryModel', 'fuelLift'].includes(k) ? T_('ciSure_' + k) : null; }
  // ... and at most ONE tip about a feature they do not use yet, each shown once ever (profile.checkins.hints = [key]); only when the records
  // say it would help: no weigh-ins in 14 days (food) · no Effort ratings in 4 weeks with 3+ workouts · no training days in the Week Planner (gym)
  function hintFor(coach){ const r = rec(), seen = r && Array.isArray(r.hints) ? r.hints : [];
    const H = coach === 'food' ? [['weigh', () => { const w = typeof weights !== 'undefined' && weights ? weights : {}; return !Object.keys(w).some(d => d >= back(14)); }, 'ciHintWeigh']]
      : [['effort', () => { const ss = S().filter(s => sday(s) >= back(28)); return ss.length >= 3 && !ss.some(s => +s.effort > 0 || +s.effort10 > 0); }, 'ciHintEffort'],
         ['plan', () => S().filter(s => sday(s) >= back(28)).length >= 2 && !hasPlan() && !(r && r.pages && r.pages['gym-week']), 'ciHintPlan']];
    for(const [k, test, str] of H){ if(seen.includes(k)) continue; let ok = false; try{ ok = test(); }catch(e){} if(ok) return { k, text: T_(str) }; }
    return null; }
  // Coaches 3.0 B3: a kind turned down 3 times in 60 days rests 30 days from the last time
  // Learning 1.0 batch 4: also 2 turned down within 3 weeks → that kind stays quiet 2 weeks (a gentler, earlier step)
  const rests = (r, k) => { const l = ((r.no && r.no[k]) || []).filter(d => d >= back(60)); if(l.length >= 3 && l[l.length - 1] >= back(29)) return true;
    return l.length >= 2 && l[l.length - 2] >= back(21) && l[l.length - 1] >= back(13); };
  // the one check-in for this coach today, or null (does not mark it shown)
  function next(coach, at){ AT = at || null; try{ return next_(coach); }finally{ AT = null; } }
  function next_(coach){
    const r = rec(); if(!r || r.day[coach] === today()) return null;
    for(const R of RULES){ if(R.coach !== coach && R.coach !== 'both') continue; if(rests(r, R.key)) continue; let c = null; try{ c = R.test(coach); }catch(e){ c = null; }
      if(c && !r.off[c.key]) return { ...c, coach, ...(R.now ? { now: true } : {}), ...(R.alert ? { alert: true } : {}) }; }
    return null;
  }
  // Coaches 3.0 B1: the user's answer to "Was that everything?" — 1 complete, 0 not; profile.dayFull (in backups, inside profile), 120 days kept
  function markDay(d, full){ const p = P(); if(!p || !/^\d{4}-\d{2}-\d{2}$/.test(String(d || ''))) return false;
    const m = p.dayFull && typeof p.dayFull === 'object' && !Array.isArray(p.dayFull) ? p.dayFull : (p.dayFull = {}); m[d] = full ? 1 : 0;
    const ks = Object.keys(m).sort(); if(ks.length > 120) ks.slice(0, ks.length - 120).forEach(k => delete m[k]); save(); return true; }
  // Coaches 3.0 B2: the age from the check-in card (13-100), into the profile (in backups)
  function setAge(n){ const p = P(), a = Math.round(+n); if(!p || !(a >= 13 && a <= 100)) return false; p.age = a; save(); return true; }
  function shown(coach, ci){ const r = rec(); if(!r) return; r.day[coach] = today(); if(ci && (ci.age || ci.sore || ci.away)) r.q = today();   // D2: the age card (and the soreness check-in) is today's question
    if(ci && ci.sore && ci.sore.g){ r.sore = r.sore && typeof r.sore === 'object' && !Array.isArray(r.sore) ? r.sore : {}; r.sore[ci.sore.g] = today(); }   // Learning 1.0: when that group was last asked
    if(ci && ci.wkSnap && typeof ci.wkSnap === 'object'){ r.wk = r.wk && typeof r.wk === 'object' && !Array.isArray(r.wk) ? r.wk : {}; r.wk[coach] = { d: today(), h: ci.wkSnap }; }   // batch 5: what the review said
    if(ci && ci.hint && ci.hint.k){ r.hints = [...(Array.isArray(r.hints) ? r.hints : []).filter(k => k !== ci.hint.k), ci.hint.k].slice(-10); }
    if(ci && PAGES[ci.page]){ r.pages = r.pages && typeof r.pages === 'object' && !Array.isArray(r.pages) ? r.pages : {}; r.pages[ci.page] = today(); }   // a page tip: once ever
    save(); }
  // Coaches 3.0 D2: a coach asked a question about the user today (the age card or one inside a chat) → no other one until tomorrow
  function asked(){ const p = P(); return !!(p && p.checkins && p.checkins.q === today()); }
  function markAsked(){ const r = rec(); if(!r || r.q === today()) return; r.q = today(); save(); }
  // no = true: the user turned it down (Dismiss / Not Now / Skip), not answered it → profile.checkins.no[kind] keeps the last 5 dates (Coaches 3.0 B3)
  function dismiss(key, no){ const r = rec(); if(!r) return; r.off[key] = today();
    if(no){ const k = String(key).split(':')[0]; r.no = r.no && typeof r.no === 'object' ? r.no : {}; r.no[k] = [...(Array.isArray(r.no[k]) ? r.no[k] : []), today()].slice(-5); } const ks = Object.keys(r.off).filter(k => k !== 'age'); if(ks.length > 80) ks.sort((a, b) => r.off[a].localeCompare(r.off[b])).slice(0, ks.length - 80).forEach(k => delete r.off[k]); save(); }
  // Coaches 3.0 B6: the hour this person usually eats (the busiest logging hour of the last 28 days, 10+ entries) or starts training
  // (the middle start time of the last 8 weeks, 4+ workouts mostly within 1.5 h of it); null when unknown. Read on the device only.
  function usual(coach){
    if(coach === 'gym'){ if(typeof CoachThinks !== 'undefined' && CoachThinks.off().includes('time')) return null;
      const hrs = S().filter(s => sday(s) >= back(56) && sday(s) < today() && !away(sday(s))).map(s => { const x = new Date(s.start || ''); return isNaN(x) ? null : x.getHours() + x.getMinutes() / 60; }).filter(v => v != null).sort((a, b) => a - b);
      if(hrs.length < 4) return null; const m = hrs[Math.floor(hrs.length / 2)]; return hrs.filter(h => Math.abs(h - m) <= 1.5).length >= hrs.length * .6 ? Math.round(m * 2) / 2 : null; }
    if(typeof dayLog === 'undefined') return null; const by = new Array(24).fill(0); let n = 0;
    for(let i = 1; i <= 28; i++) if(!away(back(i))) (dayLog[back(i)] || []).forEach(e => { const h = /^(\d{1,2}):/.exec(String(e && e.time || '')); if(h && +h[1] < 24){ by[+h[1]]++; n++; } });
    if(n < 10) return null; const top = by.indexOf(Math.max(...by)); return by[top] >= n * .2 ? top : null; }
  // a check-in is waiting and it is about that hour (Food Coach: from 30 min before to 1 h after; Gym Coach: the hour before, on a planned day
  // when there is a plan) → coach.js puts a quiet dot on the coach's pill (once a day)
  function due(coach, at){ const n = at || new Date(), c = next(coach, n); if(!c) return false; if(c.now) return true;   // C2: a comment on what just happened: at once
    if(c.page) return n.getHours() >= 9 && n.getHours() < 22;   // a page tip is not about a meal or a workout: any time of the day
    const h = usual(coach); if(h == null) return false; const x = n.getHours() + n.getMinutes() / 60;
    if(!(coach === 'gym' ? x >= h - 1 && x <= h + .25 : x >= h - .5 && x <= h + 1)) return false;
    if(coach === 'gym' && typeof gymPlan !== 'undefined' && gymPlan && Object.values(gymPlan).some(p => p && p.tpl && p.tpl !== 'rest')){ const p = gymPlan[n.getDay()]; if(!p || !p.tpl || p.tpl === 'rest') return false; }
    return true; }
  return { PAGES, next, shown, dismiss, markDay, setAge, usual, due, asked, markAsked, learnedWeek, hintFor, rules: () => RULES.map(r => r.key), _rule: k => RULES.find(r => r.key === k) };
})();
