// Gym Buddy: workouts, sessions, library, picker, recovery, progress, form demos. (functions only)
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

// ran out (or below your level) → onto the grocery list by itself
function checkRestock(foodId){
  if(!kitchenOn()) return false;   // Refinements #4: Kitchen off = the Groceries top-up never runs
  const f = foods.find(x => x.id === foodId); if(!f || f.noAutoGrocery) return false;
  const have = stockOf(foodId), min = f.minStock || 0;
  const low = min > 0 ? have < min : have <= 0;
  if(!low || groc.some(g => g.foodId === foodId && !g.done)) return false;
  groc.push({ id: uid(), foodId, name: foodName(f), count: f.usualCount || 1, size: f.usualPack || null, unit: f.unit, why: have <= 0 ? 'out' : 'low', done: false, addedAt: new Date().toISOString() });   // the usual pack × the usual count
  saveGroc(); return true;
}

function setDay(patch){ days[curDay] = { ...dayInfo(curDay), ...patch }; delete days[curDay].guessed; saveDays(); renderToday(); }

function parseMu(s){ const o = {}; s.split(' ').forEach(p => { const [k, v] = p.split(':'); o[k] = +v; }); return o; }

function topHead(mu){ return Object.entries(mu).sort((a, b) => b[1] - a[1])[0][0]; }

// custom (and v1.6) exercises get muscle data from their old single-muscle field
function normEx(x){ if(x.mu) return x; const h = LEGACY_HEAD[x.m] || 'chest_mid'; return { ...x, mu: { [h]: 100 }, h, m: HEADS[h] ? HEADS[h][2] : 'other', p: x.m === 'cardio' ? 'cardio' : (x.p || 'press_h') }; }

function exIcon(x, size){
  x = typeof x === 'string' ? exById(x) : x; const f = ICON_FIG[x.id === 'treadmill' ? 'treadmill' : x.p] || ICON_FIG.press_h, col = (GROUPS[x.m] || GROUPS.other)[3];
  return `<svg class="exicon" viewBox="0 0 48 48" width="${size || 40}" height="${size || 40}" aria-hidden="true"><rect x="1" y="1" width="46" height="46" rx="12" fill="${col}" opacity=".16"/>
    <path d="${f[2]}" stroke="${col}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${f[0]}" cy="${f[1]}" r="3.6" fill="${col}"/></svg>`;
}

// ---------- Light Week (Engines 1.0 fix 4, owner 21 Dec 2026) ----------
// One tap: 7 days with about 60% of the sets and about 10% less weight. Saved as profile.lightWk = its first day ('YYYY-MM-DD'); every workout started in it
// carries light: true, so nothing it did is ever judged (GymIntel.light() is the one reader). → { day: 1-7, left } | null
function lightWk(){ const d = profile && profile.lightWk; if(typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return null; const n = 1 - daysUntil(d); return n >= 1 && n <= 7 ? { day: n, left: 7 - n } : null; }
function setLightWk(on){ const was = profile.lightWk; if(on) profile.lightWk = todayKey(); else delete profile.lightWk; if(saveProfile() === false){ if(was) profile.lightWk = was; else delete profile.lightWk; return false; } return true; }
const lwSets = n => Math.max(1, Math.round(n * .6));
const lightSes = id => GymIntel.light().has(id);   // a light workout (Light Week, or clearly easier than usual)

// ---------- history helpers ----------
function exHistory(exId, excludeId){
  return sessions.filter(s => s.id !== excludeId && exCalibOk(exId, s)).map(s => { const x = s.exercises.find(e => e.exId === exId); if(!x) return null;
    const work = x.sets.filter(st => st.done && !st.skip && st.type !== 'W' && (st.w !== '' || gymBwDash(exId)) && st.r !== '').map(st => x.cv && x.cv.l === 'total' && !st.side ? { ...st, w: String(Lat.unitW(x, st)) } : st);   // a typed total is read per implement; the saved set is untouched
    if(!work.length) return null;
    const top = work.reduce((b, st) => { const d = (+st.w - +b.w) * (gymIsAssist(exId) ? -1 : 1); return d > 0 || (d === 0 && +st.r > +b.r) ? st : b; }, work[0]);
    return { date: s.date, start: s.start, ...(lightSes(s.id) ? { light: true } : {}), cv: x.cv, sets: work, top, e1: Math.max(...work.map(st => e1rm(+st.w, +st.r, exId))), tired: exTired(s, s.exercises.indexOf(x)) }; }).filter(Boolean).sort((a, b) => a.start.localeCompare(b.start));
}

// a working set that counts as work done: no warm-up, drop stage, Right half of a pair or skipped side
function exMain(s){ return !!s && s.type !== 'W' && s.side !== 'R' && !s.drop && !s.skip; }
// Owner 22 Dec 2026: how TIRED an exercise's own muscles were when it was started, as an estimated % of strength lost. Two parts:
//   muscle   every working set done before it, by how much it works the same muscles (a curl fully, a pull-up partly, a bench press not at all
//            for biceps), fading with the time since that set (half after 45 min); up to 18 %
//   general  the minutes already trained: .04 % a minute, up to 4 %
// So chest, chest, chest, then curls = mostly fresh; curls after two other curls or after pull-ups = tired. The numbers are careful estimates
// from exercise-order studies (sources and reasoning: decisions.md D31), not measurements. Real order and time come from each set's tick time (s.at), not from the card order; a set without a usable time is placed
// 3 min after the one before it. Read-only, nothing new is saved, so old workouts have it too.
// weak / helper: the most tired muscle doing 15 %+ of the lift counts half of the answer (tired triceps hold a bench press back, not only their 25 %)
// full: a muscle share of 50 %+ = one full set for it · sib: how much a set for another part of the same area counts (upper chest for mid chest)
const TIRE = { full: 50, max: 18, per: 6, half: 45, perMin: .04, minMax: 4, weak: .5, helper: 15, setMin: 3, tol: 3, rel: 1 / 3, staleD: 56, sib: { chest: .7, back: .4, shoulders: .3 } };
const tireMu = x => (x.att && typeof attShift === 'function' && attShift(x.exId, x.att)) || exById(x.exId).mu || {};
// what one set of a counts as for b's muscles: 0 (nothing shared) … 1 (the same muscles)
function tireShare(a, b){ const on = {}; Object.entries(a).forEach(([h, v]) => { on[h] = Math.min(1, v / TIRE.full); }); let sum = 0, all = 0, top = 0;
  Object.entries(b).forEach(([h, v]) => { all += v; const g = HEADS[h] && HEADS[h][2], k = TIRE.sib[g] || 0;
    const near = k ? Math.max(0, ...Object.keys(on).filter(q => q !== h && HEADS[q] && HEADS[q][2] === g).map(q => on[q])) * k : 0;
    const k1 = Math.max(on[h] || 0, near); sum += v * k1; if(v >= TIRE.helper) top = Math.max(top, k1); }); return all ? Math.max(sum / all, (1 - TIRE.weak) * sum / all + TIRE.weak * top) : 0; }
// the finished working sets of a workout with their minute: [{ xi, m }] in the order they were really done
function tireSets(ses){ const t0 = +ses.clock0 || Date.parse(ses.start || '') || 0, out = [], same = {};
  (ses.exercises || []).forEach((z, xi) => (z.sets || []).forEach(s => { if(!s || !s.done || !exMain(s)) return; const m = t0 && s.at ? (+s.at - t0) / 6e4 : NaN; out.push({ xi, at: s.at, m: m >= -1 && m <= 720 ? Math.max(0, m) : null }); }));
  // typed sets that Finish ticked all at once share one time: that is not when they were done
  out.forEach(o => { const k = Math.round(o.at / 1000); (same[k] = same[k] || new Set()).add(o.xi); }); let last = -TIRE.setMin;
  out.forEach(o => { if(o.m !== null && same[Math.round(o.at / 1000)].size > 1) o.m = null; if(o.m === null) o.m = last + TIRE.setMin; last = o.m; });
  return out.sort((a, b) => a.m - b.m || a.xi - b.xi); }
// xi = the exercise's place in ses.exercises; live = the running workout: an exercise not started yet is placed after the open sets above it
// (a saved workout's answers are kept until workouts or custom exercises are saved again; the running one is always worked out fresh)
let TIRE_C = new WeakMap(); if(typeof Store !== 'undefined' && Store.onChange) Store.onChange(n => { if(n === 'sessions' || n === 'exCustom') TIRE_C = new WeakMap(); });
function exTired(ses, xi, live){ if(live || !ses) return exTired0(ses, xi, live); let c = TIRE_C.get(ses); if(!c) TIRE_C.set(ses, c = {}); return c[xi] === undefined ? (c[xi] = exTired0(ses, xi)) : c[xi]; }
function exTired0(ses, xi, live){ const xs = ses && ses.exercises || [], x = xs[xi]; if(!x) return 0; const ev = tireSets(ses), own = ev.find(o => o.xi === xi); let from, before;
  if(own){ from = own.m; before = ev.slice(0, ev.indexOf(own)); }
  else { before = ev.slice(); from = Math.max(live && ses.clock0 ? (Date.now() - ses.clock0) / 6e4 : 0, ev.length ? ev[ev.length - 1].m : 0);
    const begun = (x.sets || []).some(s => s.type !== 'W' && (s.w !== '' || s.r !== ''));   // numbers typed here: it is being done now, whatever is still open above
    if(live && !begun) xs.slice(0, xi).forEach((z, i) => { if(!z.ended) (z.sets || []).filter(s => exMain(s) && !s.done).forEach(() => { before.push({ xi: i, m: from }); from += TIRE.setMin; }); }); }
  const mu = tireMu(x), sh = {}; let n = 0;
  before.forEach(o => { if(sh[o.xi] === undefined) sh[o.xi] = tireShare(tireMu(xs[o.xi]), mu); n += sh[o.xi] * Math.pow(.5, (from - o.m) / TIRE.half); });
  return TIRE.max * (1 - Math.exp(-n / TIRE.per)) + Math.min(TIRE.minMax, TIRE.perMin * from); }
const liveTired = x => { const xi = active && active.exercises ? active.exercises.indexOf(x) : -1; return xi < 0 ? null : exTired(active, xi, true); };
// about as tired: within 3 points, or within a third of the bigger one
function tiredNear(a, b){ return Math.abs(a - b) <= Math.max(TIRE.tol, TIRE.rel * Math.max(a, b)); }
// Strength by Muscle (0.7.11 #16, owner; by muscle since 22 Dec 2026): a lift done tired counts a little more. Only HALF of the estimate and at
// most +6 %, so a wrong estimate cannot draw a gain or a loss that never happened.
const TIRE_SBM = { part: .5, max: .06 };
function tiredFactor(v){ return 1 + Math.min(TIRE_SBM.max, TIRE_SBM.part * Math.max(0, +v || 0) / 100); }
// how much of the general estimate fits this lifter: 1, or their own share once it has proved better (LiveLearn, js/athlete/livelearn.js)
const tireX = () => { try{ return typeof LiveLearn !== 'undefined' ? LiveLearn.tire() : 1; }catch(e){ return 1; } };
// a set done at tiredness `was`, careful for tiredness `now`: a little less weight (or fewer reps when the weight cannot go down by so little).
// Only ever lighter: tired numbers are never raised to guess a fresh set.
function tiredSet(exId, w, r, was, now){ w = +w || 0; r = +r || 0; if(!(now > was) || tiredNear(was, now) || !(r > 0)) return { w, r }; const own = tireX(), f = (1 - now * own / 100) / (1 - was * own / 100);
  if(isHold(exId)) return { w, r: Math.max(1, Math.round(r * f)) };
  const w2 = w > 0 && !gymBwDash(exId) ? Math.min(w, r25(w * f, exById(exId).e)) || w : w, k = w > 0 && !gymBwDash(exId) ? w / w2 : 1;
  return { w: w2, r: Math.max(1, Math.min(r, Math.round(30 * ((1 + r / 30) * f * k - 1)))) }; }
// ---------- the comeback note and its window (owner, 31 Dec 2026: "a small warning on the top … if you press on it, a pop-up explains how far down your
// weight has been taken and how many less sets you have, and you can either revert back to your normal one or keep the suggestion") ----------
// Live only: x.cbn = the sets the saved workout asks for (on an exercise that got fewer), active.cbSeen = Keep was tapped in this workout; neither is saved with it.
// lowest and highest part of the usual weight on screen (exercises build back at their own pace) → { p: '87' | '87–92', d: '13' | '8–13' } | null
const cbSpan = () => { const f = cbIds().map(id => Math.round(comebackFactor(id) * 100)).filter(p => p < 100); if(!f.length){ if(comebackFactor() >= 1) return null; f.push(Math.round(comebackFactor() * 100)); }
  const a = Math.min(...f), b = Math.max(...f); return { p: a === b ? '' + a : `${a}–${b}`, d: a === b ? '' + (100 - a) : `${100 - b}–${100 - a}` }; };
const cbFewer = () => !!(active && !(comeback && comeback.own) && active.exercises.some(x => x.cbn));   // this workout was started with fewer sets
const cbShow = () => comebackFactor() < 1 || (cbFewer() && !!comeback);
const cbNote = () => `<button type="button" class="alert slim cbnote" data-cbopen>${svgIcon('warn', 22, 2)}<span><b>${esc(t('cbNoteT'))}</b><small>${esc(t(!cbSpan() ? 'cbNoteS3' : (active ? cbFewer() : cbEasy()) ? 'cbNoteS2' : 'cbNoteS', cbSpan() || {}))}</small></span>${svgIcon('chevR', 18, 2.2)}</button>`;
const cbRows = x => x.sets.filter(s => s.type !== 'W' && !s.drop && s.side !== 'R').length;
function openComeback(){ if(!cbShow()) return; const sp = cbSpan(), few = active ? cbFewer() : cbEasy(), rows = !active ? '' : active.exercises.map(x => { if(isCardio(x.exId)) return ''; const s = suggestFor(x.exId, x.reps), was = comeback.ref && +comeback.ref[x.exId], bits = [];
    if(s && s.cb && was > 0 && +s.w > 0 && +s.w !== was && !(exById(x.exId) || {}).bw && (exById(x.exId) || {}).e !== 'bodyweight') bits.push(t('cbRowW', { a: fmt(was), b: fmt(+s.w) })); if(x.cbn > cbRows(x)) bits.push(t('cbRowS', { a: x.cbn, b: cbRows(x) }));
    return bits.length ? `<div class="apro cbrow"><span>${esc(exName(x.exId))}</span><b>${bits.map(esc).join('<br>')}</b></div>` : ''; }).join('');
  $('cbBody').innerHTML = `<p class="awlead">${esc(t(comeback.sick ? 'cbWinLeadS' : 'cbWinLead', { n: comeback.gap }))}</p>${sp ? `<div class="apro cbrow"><span>${esc(t('cbWinW'))}</span><b>${esc(t('cbWinWv', sp))}</b></div>` : ''}`
    + (few ? `<div class="apro cbrow"><span>${esc(t('cbWinS'))}</span><b>${esc(t('cbWinSv'))}</b></div>` : '') + (rows ? `<h3 class="sect">${esc(t('cbWinToday'))}</h3>${rows}` : '') + `<p class="hint">${esc(t('cbWinHint') + (few ? ' ' + t(comeback.gap >= 21 ? 'cbWinHint2' : 'cbWinHint3') : ''))}</p>`;
  open('ovCb'); }
// back to the normal weights and sets, for this comeback; finished sets stay as they are. → an undo function
function cbOwn(){ if(!comeback) return null; const added = [], plan = active && active.planned ? JSON.stringify(active.planned) : null; comeback.own = 1;
  if(active) active.exercises.forEach(x => { const n = x.ended ? 0 : (x.cbn || 0) - cbRows(x); for(let i = 0; i < n; i++){ const a = x.uni ? uniPair() : [newSet()]; x.sets.push(...a); memTypes(x, a); a.forEach(z => added.push(z.id)); }
    if(x.cbn && active.planned) active.planned.forEach(e => { if(e[0] === x.exId) e[1] = Math.max(e[1], x.cbn); }); });
  const done = () => { saveG('cb'); if(active){ saveG('act'); renderSession(); } renderGym(); }; done();
  return () => { if(!comeback) return; delete comeback.own; if(active){ if(plan) active.planned = JSON.parse(plan); active.exercises.forEach(x => { x.sets = x.sets.filter(z => z.done || !added.includes(z.id)); }); } done(); }; }

function lastSessionDate(){ const s = sessions.slice().sort((a, b) => b.start.localeCompare(a.start))[0]; return s ? s.date : (profile.gymLast || null); }

// comeback.own: they chose their normal weights and sets in the comeback window (cbOwn below)
// Owner, 31 Dec 2026 ("do all the changes you recommend"): every exercise builds back on its own: +5 % each time IT was done since, at most 10 % a week (tendons and joints
// need longer than muscle), so legs are not made heavier by push days. An exercise first done after the break has nothing to build back. Over after CB_DAYS.
// No id = the lowest of the exercises in this workout (no workout open: of those done since the break; none yet = the start).
const CB_DAYS = 42, cbAge = () => (Date.now() - new Date(comeback.at)) / 864e5;
const cbIds = () => [...new Set(active ? active.exercises.map(x => x.exId) : sessions.filter(s => comeback && s.start >= comeback.at).flatMap(s => s.exercises.map(x => x.exId)))].filter(id => !isCardio(id));
function comebackFactor(exId){ if(!comeback || comeback.own || cbAge() >= CB_DAYS) return 1;
  if(!exId){ const ids = cbIds(); return ids.length ? Math.min(...ids.map(comebackFactor)) : active ? 1 : comeback.base; }
  if(comeback.ref && comeback.ref[exId] === undefined) return 1;
  const k = sessions.filter(s => s.start >= comeback.at && s.exercises.some(x => x.exId === exId && x.sets.some(z => z.done))).length;
  return Math.min(1, Math.round((comeback.base + Math.min(.05 * k, .1 * Math.max(0, cbAge()) / 7)) * 100) / 100); }

// owner 31 Dec 2026: how much weight to come back with, by days without a workout: strength mostly holds for about 3 weeks, then goes slowly (trained
// lifters: about 14% after 7 weeks, McMaster 2013), so a smooth line between these points, a little under what the studies found. Whole percent.
const CB_PTS = [[14, 95], [21, 90], [42, 80], [84, 70]];
function cbBase(gap){ const P = CB_PTS, n = P.length - 1; if(!(gap > P[0][0])) return P[0][1] / 100; if(gap >= P[n][0]) return P[n][1] / 100;
  const i = P.findIndex(p => gap <= p[0]), a = P[i - 1], b = P[i]; return Math.round(a[1] + (b[1] - a[1]) * (gap - a[0]) / (b[0] - a[0])) / 100; }
// ... and about a third fewer sets in the first 7 days back after 3+ weeks off: too much too soon is what hurts, not only the kilos
// (sick, a shorter break: the first 4 days)
const cbEasy = () => !!(comeback && !comeback.own && cbAge() < (comeback.gap >= 21 ? 7 : comeback.sick ? 4 : 0)), cbSets = n => Math.max(1, Math.round(n * 2 / 3));

// Gym Coach intelligence: the next-session weight comes from js/gym-intel.js (double progression over comparable sessions, one weak day is not a
// trend, breaks measured against your own rhythm), so the live workout hints and the coach always agree. Same fields as before: { w, r, last, first, est, cb, p }.
function suggestFor(exId, reps){ return GymIntel.progression(exId, reps); }

// a brand-new exercise: estimate a safe start from your lifts on related exercises (same movement, same muscles), with equipment ratios.
// Conservative on purpose (about 85% of the estimate); after the first session your real numbers take over.
const EQF = { barbell: 1, machine: 1.1, cable: .65, dumbbell: .4, kettlebell: .35, band: .3 };   // dumbbell / kettlebell = per hand
function estimateNew(exId, reps){
  const ex = exById(exId); if(!ex || isCardio(exId) || gymIsAssist(exId) || !(ex.e in EQF)) return null;
  const cos = (a, b) => { let d = 0, na = 0, nb = 0; Object.keys({ ...a, ...b }).forEach(k => { d += (a[k] || 0) * (b[k] || 0); na += (a[k] || 0) ** 2; nb += (b[k] || 0) ** 2; }); return na && nb ? d / Math.sqrt(na * nb) : 0; };
  const ids = [...new Set(sessions.flatMap(s => s.exercises.map(x => x.exId)))].filter(id => id !== exId && !isCardio(id));
  const rel = ids.map(id => { const o = exById(id); if(!(o.e in EQF)) return null; const sim = cos(ex.mu, o.mu) * (o.p === ex.p ? 1 : .7); if(sim < .55) return null;
      const h = exHistory(id); if(!h.length) return null; const top = h[h.length - 1].top, e1 = e1rm(+top.w, +top.r, id); if(!(e1 > 0)) return null;
      let e = e1 * EQF[ex.e] / EQF[o.e]; if(isUni(exId) && !isUni(id) && ex.e === o.e) e *= .5;
      return { sim, e }; }).filter(Boolean).sort((a, b) => b.sim - a.sim).slice(0, 3);
  if(!rel.length) return null;
  const e1 = rel.reduce((a, r) => a + r.e * r.sim, 0) / rel.reduce((a, r) => a + r.sim, 0);
  const w = r25(e1 / (1 + reps / 30) * .85, ex.e); return w > 0 ? w : null;
}

// the reps you usually do (0.6.9): median of your finished working sets over the last ~2 months, same movement first, else all lifts
function usualReps(exId){
  const ex = exById(exId), since = Date.now() - 60 * 864e5, same = [], all = [];
  sessions.forEach(s => { if(new Date(s.start).getTime() < since) return; s.exercises.forEach(x => { if(isCardio(x.exId)) return; const o = exById(x.exId); if(!o) return;
    x.sets.forEach(z => { if(z.done && isMainSet(z) && +z.r > 0){ all.push(+z.r); if(o.p === ex.p) same.push(+z.r); } }); }); });
  const pick = same.length >= 4 ? same : all; if(pick.length < 4) return null;
  const v = pick.sort((a, b) => a - b), m = v[Math.floor(v.length / 2)]; return Math.max(3, Math.min(20, Math.round(m)));
}

// the colour of a muscle (a group, or one head of it) for the small line under an exercise's name
const muCol = k => (typeof HEAD_COL !== 'undefined' && HEAD_COL[k]) || (GROUPS[k] && GROUPS[k][3]) || (HEADS[k] && GROUPS[HEADS[k][2]] && GROUPS[HEADS[k][2]][3]) || null;
// warm-up sets for a working weight: 3 by default; the Gym Coach asks for 2 (about half, then three quarters)
function warmupFor(exId, w, two){
  const ex = exById(exId); if(!(w >= 20) || ex.e === 'bodyweight' || isCardio(exId)) return [];
  return (two ? [[.5, 8], [.75, 4]] : [[.4, 8], [.6, 5], [.8, 3]]).map(([p, r]) => ({ w: Math.max(ex.e === 'barbell' ? 20 : 0, r25(w * p, ex.e)), r })).filter((x, i, a) => x.w > 0 && (i === 0 || x.w > a[i - 1].w));
}

// ---------- live session ----------
// 0.7.7: Exercise Settings (one global menu, saved with the device settings): both sides together, hidden markers, per-set extras, sounds
const gx = () => settings.gx || (settings.gx = {});
// 0.7.9.1: Hide Set Markers is a drop-down of three: Warm-Up (W), Drop Set (D), Failure (F). gx().hideM = { W:true, … } = not offered on sets any more.
// The old single switch (hideMarks) becomes all three hidden.
// 0.7.9.6: ONE place for the Exercise Settings defaults: only the three pills are on; a switch someone has changed keeps their choice
const GX_DEF = { rank: true, uniPill: true, formPill: true, swapPill: true, lbAtt: false, warnSore: false, tips: false, uniBoth: true, half: false, neg: false, rir: false, sound: false, machine: true, attach: true };   // machine / attach: the two top-row icons (part 02, global switches, owner H7.3)
// Petros: Exercise Settings for all exercises at once ('all') or for each exercise on its own ('each'): settings.gxMode (unset = not asked
// yet: the first tap on a card's gear asks). In 'each' mode an exercise's own choices live in settings.gxEx[exId] ({ key: bool, hideM });
// anything it has not changed reads the general settings (gx()), so a new exercise starts from them, and switching back to 'all' keeps
// every exercise's own choices for later. Ranking, Leaderboards, Tips and Sounds are always shared (not in GX_EACH). Device only, like gx.
const GX_EACH = ['uniPill', 'formPill', 'swapPill', 'uniBoth', 'half', 'neg', 'rir', 'warnSore'];
const gxEach = () => settings.gxMode === 'each';
const gxOwn = (id, make) => { if(!id || !gxEach()) return null; const E = settings.gxEx || (make ? (settings.gxEx = {}) : null); if(!E) return null; return E[id] || (make ? (E[id] = {}) : null); };
const gOn = (k, id) => { const o = GX_EACH.includes(k) ? gxOwn(id) : null; if(o && o[k] != null) return !!o[k];
  const v = gx()[k]; return v === undefined || v === null ? !!GX_DEF[k] : !!v; };
function hideM(k, id){ const G = gx(); if(G.hideMarks){ G.hideM = { W: true, D: true, F: true }; delete G.hideMarks; Store.save('settings', settings); }
  const o = gxOwn(id); if(o && o.hideM) return !!o.hideM[k]; return !!(G.hideM && G.hideM[k]); }
let EXS_MK = false;   // the Hide Set Markers list is open
// Kg Step (owner B6): how much - / + on the kg box move. Per exercise (follows All Exercises / This Exercise Only); unset = 'auto' = today's stepOf() rule
const KG_STEPS = ['auto', 1, 2.5, 5, 10];
function kgStepOf(id){ const o = gxOwn(id); const v = o && o.kgStep != null ? o.kgStep : gx().kgStep; return KG_STEPS.includes(v) ? v : 'auto'; }
// Exercise Settings preview (part 02): the live card drawn by cardHtml() in Settings View: every optional item shown, the ones switched off greyed (.gxoff).
// GXPV = { id, scope: 'all' | 'one' } while it draws; null in the workout.
let GXPV = null;
const pvOn = k => GXPV.scope === 'one' ? gOn(k, GXPV.id) : gOn(k);
const gShow = (k, id) => GXPV ? true : gOn(k, id);
const gOff = k => GXPV && !pvOn(k) ? ' gxoff' : '';
function setGx(k, v, id){ const o = GX_EACH.includes(k) ? gxOwn(id, true) : null; (o || gx())[k] = v; Store.save('settings', settings); }
function toggleHideM(k, id){ hideM(k); const o = gxOwn(id, true), G = gx();
  const box = o ? (o.hideM = o.hideM || { ...(G.hideM || {}) }) : (G.hideM = G.hideM || {});   // an exercise's own list starts from the general one
  if(box[k]) delete box[k]; else box[k] = true; Store.save('settings', settings); }
function setGxMode(m){ settings.gxMode = m === 'each' ? 'each' : 'all'; Store.save('settings', settings); }
// 0.7.7 cardio: no sets / reps. Time (min, stored in r) and distance (km, stored in w) like before, plus calories and level where the machine has them (optional fields cal, lvl).
const CARDIO_NODIST = /^(burpee|jumping_jacks|jump_rope|battle_ropes)$/, CARDIO_LVL = /bike|elliptical|stair|rower|ski_erg|spin|treadmill|incline/;
const cardioFields = id => { const ex = exById(id); return ['r', ...(CARDIO_NODIST.test(id) ? [] : ['w']), ...(ex.e === 'm' ? ['cal'] : []), ...(CARDIO_LVL.test(id) && ex.e === 'm' ? ['lvl'] : [])]; };
const CARDIO_LBL = { r: 'cardTime', w: 'cardDist', cal: 'cardCal', lvl: 'cardLvl' };
function cardioRow(x, s, j){
  const box = k => `<div class="cardf"><span>${t(CARDIO_LBL[k])}</span><div class="gymsbox"><button data-step="${k}" data-d="-1" aria-label="${t('gMinusL')}">−</button><input data-${k} inputmode="${k === 'w' ? 'decimal' : 'numeric'}" value="${s[k] ?? ''}" aria-label="${t(CARDIO_LBL[k])}"><button data-step="${k}" data-d="1" aria-label="${t('gPlusL')}">+</button></div></div>`;
  return `<div class="cardrow ${s.done ? 'done' : ''} ${s.pr ? 'pr' : ''}" data-s="${j}">${cardioFields(x.exId).map(box).join('')}<button class="sok" data-ok aria-label="${s.done ? t('setDoneL') : t('markDoneL')}">${ICO_TICK}</button></div>`; }

function newSet(type){ return { id: uid(), type: type || 'N', w: '', r: '', done: false }; }

// ---------- Refinements #7 / #9: each set remembers its own last completed values (kg, reps, RIR, negatives, half reps, failure mark) ----------
// A row's slot = warm-up / main set / drop stage, its number among those, and its side (L / R). The memory of a slot: see setMemory (best while
// training regularly, most recent after a break). Read only from saved workouts (never written back) and shown as grey draft
// hints: nothing counts until the set is ticked, and an untouched hint is never saved. No memory for a slot: the set before it in this exercise
// (as typed, or its own hint); the first set with no memory keeps the old hints (Gym Coach's suggestion). RIR 0 stays 0, a missing RIR stays missing.
// Typed numbers only carry over with the same meaning (a typed total of two bells is not a per-hand weight). On the set while it is a draft:
// dx = { rir|hr|ng: 1 } "this hint was cleared" (removed when the set is ticked or saved).
const SX_KEYS = ['rir', 'hr', 'ng'], SX_ON = { rir: 'rir', hr: 'half', ng: 'neg' };
const sxHas = (s, k) => k === 'rir' ? s.rir != null && s.rir !== '' && isFinite(+s.rir) : +s[k] > 0;
function setSlots(sets){ let w = 0, m = 0, dc = {}; return sets.map(s => { const sd = s.side || '';
  if(s.drop){ dc[sd] = (dc[sd] || 0) + 1; return `M${m}.${dc[sd]}${sd}`; }
  if(s.type === 'W'){ if(sd !== 'R') w++; return `W${w}${sd}`; }
  if(sd !== 'R') m++; dc = {}; return `M${m}${sd}`; }); }
const memCvOk = (a, b) => { const ta = !!a && a.l === 'total', tb = !!b && b.l === 'total'; return ta === tb && (!ta || (a.n || 1) === (b.n || 1)); };
// owner 8 Dec 2026 (item 1): while you train an exercise regularly each slot remembers your BEST set (highest estimated strength since your last
// long break); after MEM_BREAK_D days or more without it (strength and feel fade from about three weeks: detraining studies) each slot comes from
// your MOST RECENT session instead, so old PRs are not asked of every set. Gym Coach's comeback weight still applies on top (setDrafts).
const MEM_BREAK_D = 21, memDay = ses => Date.parse(String(ses.start || ses.date || '').slice(0, 10)) || 0;
const memScore = (s, id) => { const w = gymBwDash(id) ? loadOf(id, s.w) : +s.w || 0, r = +s.r || 0; return w > 0 ? w * (1 + r / 30) : r; };   // assisted: less help = the better set (fix 7)
// at = as of an earlier day { ses: the workouts before it, tired, day }: only for the silent test of LiveLearn (js/athlete/livelearn.js), which asks what the grey numbers were then
function setMemory(x, exclId, at){ const out = {}, all = at ? at.ses : sessions; if(!x || isCardio(x.exId)) return out;
  const LS = GymIntel.light(), some = all.some(s => s.id !== exclId && !LS.has(s.id) && (s.exercises || []).some(z => z.exId === x.exId && (z.sets || []).some(q => q && q.done)));   // easy workouts are not remembered as your numbers
  const list = all.filter(s => s.id !== exclId && !(some && LS.has(s.id)) && exCalibOk(x.exId, s)).sort((a, b) => String(b.start || b.date || '').localeCompare(String(a.start || a.date || '')))
    .map(ses => ({ ses, z: (ses.exercises || []).filter(z => z.exId === x.exId && !z.attempt && memCvOk(z.cv, x.cv) && (z.sets || []).some(s => s && s.done)) })).filter(e => e.z.length);
  if(!list.length) return out;
  // #13 (finer since 22 Dec 2026, exTired): when some past workouts had this exercise about as tired as today, only those are remembered.
  // None like it (or only ones 8+ weeks older than the newest) = every workout, and fresher numbers are made a little lighter (tiredSet)
  const now = at ? at.tired : liveTired(x), was = new Map();
  if(now != null){ list.forEach(e => e.z.forEach(z => was.set(z, exTired(e.ses, e.ses.exercises.indexOf(z)))));
    const near = list.map(e => ({ ses: e.ses, z: e.z.filter(z => tiredNear(was.get(z), now)) })).filter(e => e.z.length);
    if(near.length && (memDay(list[0].ses) - memDay(near[0].ses)) / 864e5 <= TIRE.staleD) list.splice(0, list.length, ...near); }
  const today = Date.parse(at ? at.day : todayKey()) || Date.now(), away = (today - memDay(list[0].ses)) / 864e5 >= MEM_BREAK_D;
  // the run of sessions since the last long gap (newest first)
  let run = list.length; for(let i = 1; i < list.length; i++){ if((memDay(list[i - 1].ses) - memDay(list[i].ses)) / 864e5 >= MEM_BREAK_D){ run = i; break; } }
  const best = {}, bySes = {};   // bySes[session id][slot]: every remembered row of that workout (its first copy of the exercise)
  list.slice(0, away ? list.length : run).forEach(({ ses, z: zs }) => zs.forEach(z => { const sets = z.sets || [], sl = setSlots(sets), mine = bySes[ses.id] = bySes[ses.id] || {};
    sets.forEach((s, j) => { if(!s || !s.done || s.skip || s.w == null || s.r == null || s.w === '' || s.r === '') return; const k = sl[j];
      const a = now != null && s.type !== 'W' ? tiredSet(x.exId, s.w, s.r, was.get(z), now) : null, o = { w: a && a.w !== +s.w ? String(a.w) : String(s.w), r: a && a.r !== +s.r ? String(a.r) : String(s.r) }; SX_KEYS.forEach(q => { if(sxHas(s, q)) o[q] = +s[q]; }); if(s.type === 'F' && !s.drop) o.f = 1; if(s.drop && s.fd) o.fd = 1; if(s.side === 'L' && s.ul === 1) o.ul = 1; Object.defineProperty(o, 'sid', { value: ses.id }); Object.defineProperty(o, 'zid', { value: s.id });
      if(!mine[k]) mine[k] = o;
      if(away ? out[k] : best[k] != null && memScore(s, x.exId) <= best[k]) return;   // back after a break: newest wins · training regularly: best wins (ties: newest)
      out[k] = o; best[k] = memScore(s, x.exId); }); }));
  // Recorder 1.0 step 3 (owner, 24 Dec 2026): a best set they did not come near (6 % = about 2 reps under it) in each of the last three RECORDED workouts is no longer a number for today: the best of
  // those three is shown until they beat it again. Sets done after a rushed rest say nothing here; the real best stays in the records.
  if(!away) Object.keys(out).forEach(k => { if(/\./.test(k) || k[0] === 'W') return; const L3 = list.slice(0, run).filter(e => (bySes[e.ses.id] || {})[k]).slice(0, 3); if(L3.length < 3 || !L3.every(e => e.ses.rec)) return;
    const c = L3.map(e => bySes[e.ses.id][k]), top = memScore(out[k], x.exId); if(!(top > 0) || c.some(o => memScore(o, x.exId) > top * .94) || (typeof LiveLearn !== 'undefined' && L3.some((e, i) => LiveLearn.rushed(e.ses, x.exId, c[i].zid)))) return;
    out[k] = c.reduce((b, o) => memScore(o, x.exId) > memScore(b, x.exId) ? o : b); });
  // 0.7.11 #15: a drop chain is remembered whole, from the same workout as the set it hangs from (picking each stage's best on its own
  // mixed workouts, so the chain broke after its first stage). Stages of a set with no memory of its own are left as they were.
  Object.keys(out).forEach(k => { const mm = /^M(\d+)([LR]?)$/.exec(k); if(!mm) return; const src = bySes[out[k].sid] || {}, re = new RegExp(`^M${mm[1]}\\.\\d+${mm[2]}$`);
    Object.keys(out).forEach(q => { if(re.test(q)) delete out[q]; }); Object.keys(src).forEach(q => { if(re.test(q)) out[q] = src[q]; }); });
  return out; }
// the reps hint from a suggestion: a range ('12-20') is never shown as its top (owner 8 Dec 2026: cable laterals always said 20) — after a weight
// increase or a lighter weight it is the bottom of the range, otherwise the last session's top-set reps kept inside the range
function sugReps(sug){ const r = String(sug.r); if(!/-/.test(r)) return r; const [lo, hi] = r.split('-').map(Number), last = sug.last && sug.last.top ? +sug.last.top.r : 0;
  return String(sug.act === 'increase' || sug.act === 'lighten' || !last ? lo : Math.max(lo, Math.min(hi, last))); }
// Recorder 1.0 step 3 (owner, 24 Dec 2026: "this could merge with the new smart memory set"): the rest before the set that comes now: Skip = the time it really took, else the timer (±15 s in it);
// they are still standing there 90 s later = that wait. z = the set just done
function restNow(x, z){ const xi = active && active.exercises ? active.exercises.indexOf(x) : -1, at = +z.at || 0; if(xi < 0 || !at || x.ss) return null; const now = (Date.now() - at) / 1000, sk = typeof WorkoutLog !== 'undefined' ? WorkoutLog.skipped(at) : null;
  const plan = sk != null ? sk : typeof REST !== 'undefined' && REST && REST.xi === xi ? (REST.end - at) / 1000 : +x.rest || 0; return now > plan + 90 ? now : plan; }
// the grey reps of the open sets once today's first set is done: what this lifter really gets back after that rest (LiveLearn.next: null until it has beaten the remembered numbers in its silent
// test). A little on the ambitious side, at most 2 over the remembered set, and only when it differs by a whole rep. Sets without a memory keep no reps (owner C6.1)
function restReps(x, rows){ if(typeof LiveLearn === 'undefined' || !active || x.ss || x.attempt || isHold(x.exId)) return; const prev = {};
  x.sets.forEach((s, j) => { if(!exMain(s) && s.side !== 'R' || s.type === 'W' || s.drop || s.skip) return; const sd = s.side || '', a = prev[sd]; if(s.done){ prev[sd] = { w: s.w, r: +s.r, z: s }; return; } if(!a) return; const d = rows[j], w = s.w !== '' ? s.w : d.ph.w; if(w == null || w === ''){ delete prev[sd]; return; }
    const T = a.z ? restNow(x, a.z) : +x.rest || 0, p = LiveLearn.next(x.exId, a, w, T); if(p == null) return; prev[sd] = { w, r: s.r !== '' ? +s.r : p }; const m = +d.ph.r, q = Math.max(1, Math.round(p + .3)); if(!d.mem || !(m > 0)) return; if(+w !== +d.ph.w) d.ph.r = String(Math.min(q, 30)); else if(q !== m) d.ph.r = String(Math.min(q, m + 2)); }); }   // another weight typed: the reps for that weight
// the draft of every row of a live exercise card: { ph: { w, r } grey hints, xd: { rir, hr, ng } draft extras, mem: from memory }
function setDrafts(x, sug){ const at = typeof atOn === 'function' && atOn(x), mem = at ? {} : setMemory(x, active && active.id), sl = setSlots(x.sets), hold = isHold(x.exId), lite = !!sug && sug.act === 'light';
  let prev = null;
  const rows = x.sets.map((s, j) => { const m = mem[sl[j]];
    // owner C6.1 / H24: a set with no memory of its own gets only the kg of the set above (never its reps or extras); a never-done exercise starts at a grey 0 / 0
    let ph = m ? { w: m.w, r: m.r } : s.type === 'W' ? {} : prev ? { w: prev.w } : (sug && !sug.first ? { w: sug.w, r: sugReps(sug) } : sug && sug.last ? { w: sug.last.top.w, r: sug.last.top.r } : {});
    if(m && sug && sug.act === 'convert' && s.type !== 'W' && !s.drop){ ph.w = String(sug.w); ph.r = sugReps(sug); }   // another rep range than last time: the weight for these reps, not last time's
    if(m && sug && (sug.cb || lite) && s.type !== 'W' && !s.drop && sug.w != null) ph.w = String(sug.w);   // back after a break: the kg hint stays the Gym Coach's lighter comeback weight
    if(hold && !m && s.type !== 'W') ph = { ...ph, r: String((prev && +prev.r) || (sug && sug.last && +sug.last.top.r) || 30) };   // a hold: seconds, never the rep range
    if(m && lite && s.type !== 'W' && !s.drop && !hold) ph.r = sugReps(sug);   // Light Week: easy reps, and none of last time's extras (reps in reserve, negatives, half reps)
    const xd = {}; if(s.type !== 'W' && m && !lite) SX_KEYS.forEach(k => { if(m[k] !== undefined) xd[k] = m[k]; });
    if(s.type !== 'W' && !s.drop && (s.w !== '' || s.r !== '' || m)){ const xo = {}; SX_KEYS.forEach(k => { const v = sxHas(s, k) ? +s[k] : s.dx && s.dx[k] ? undefined : xd[k]; if(v !== undefined) xo[k] = v; });
      prev = { w: s.w || ph.w, r: s.r || ph.r, x: xo }; }
    return { ph, xd, mem: !!m }; });
  if(!at && !lite && !(sug && (sug.cb || sug.act === 'convert'))) try{ restReps(x, rows); }catch(e){ console.warn('rest reps', e); }
  return rows; }
// a draft extra still showing on this row (not typed, not cleared)
const sxDraft = (s, d, k) => !sxHas(s, k) && !(s.dx && s.dx[k]) && d && d.xd[k] !== undefined ? d.xd[k] : undefined;
// ticking a set: the draft extras that are on screen become the set's values (like the grey kg / reps); hidden extras never invent data
function setAdopt(x, j){ const s = x.sets[j]; if(!s) return; if(s.type !== 'W' && !isCardio(x.exId)){ const d = setDrafts(x, suggestFor(x.exId, x.reps))[j];
    SX_KEYS.forEach(k => { const v = sxDraft(s, d, k); if(v !== undefined && gOn(SX_ON[k], x.exId)) s[k] = v; }); }
  delete s.dx; }
function sxDismiss(s, k){ s.dx = { ...(s.dx || {}), [k]: 1 }; }
// new rows: a set that was a failure set last time starts with its F mark again (a draft until ticked; one tap changes it)
function memTypes(x, rows){ if(!x || isCardio(x.exId) || atOn(x) || (active && active.light)) return;   // Light Week: no set starts as a failure set
  const mem = setMemory(x, active && active.id), sl = setSlots(x.sets);
  rows.forEach(z => { const m = mem[sl[x.sets.indexOf(z)]]; if(m && m.f && z.type === 'N' && !z.drop && !z.done) z.type = 'F'; if(m && m.ul && z.side === 'L' && !z.done && z.ul == null) z.ul = 1; });   // 0.7.11 #10: a pair unlinked last time starts unlinked
  memDropRows(x, rows, mem, sl); }
// owner C6.4 / H5.2: a set that had a drop set last time shows its remembered drop stages again, automatically, as grey draft rows under it
// (dm = a remembered draft stage; dmo on the main row = already offered once, so a stage swiped away does not come back). Live state only: unfinished rows are
// never saved and both flags are removed when the workout is saved. Left / Right pairs keep the drop button (a remembered stage there is added by hand).
function memDropRows(x, rows, mem, sl){ if(hideM('D', x.exId)) return;
  [...rows].reverse().forEach(z => { const j = x.sets.indexOf(z); if(j < 0 || z.done || z.drop || z.type === 'W' || z.side || z.dmo) return;
    const base = sl[j]; z.dmo = 1; if(x.sets[j + 1] && x.sets[j + 1].drop) return;
    const m0 = mem[base], add = []; if(!m0) return;   // "had a drop set LAST time": only stages from the same workout as this set's own memory
    for(let k = 1; mem[`${base}.${k}`] && mem[`${base}.${k}`].sid === m0.sid; k++) add.push({ ...newSet('D'), drop: true, dm: 1, ...(mem[`${base}.${k}`].fd && !hideM('FD', x.exId) ? { fd: true } : {}) });
    if(add.length) x.sets.splice(j + 1, 0, ...add); }); }
// a new drop stage with a remembered stage: its kg comes from memory (grey hint) instead of the computed lighter weight
function memDrop(x, rows){ if(atOn(x)) return; const mem = setMemory(x, active && active.id), sl = setSlots(x.sets);
  rows.forEach(z => { if(!z.done && mem[sl[x.sets.indexOf(z)]]) z.w = ''; }); }

// the start after `gap` days off → { base, sick, easy } | null. Sick for 3+ of those days (Away Mode): 5 % lighter than the same break in good health, and already after a week off
function cbPlan(gap){ if(gap === null || gap < 7) return null; const td = todayKey(), from = addDays(td, -gap);
  const sick = typeof Away !== 'undefined' && Away.list().some(e => { if(e.why !== 'sick') return false; const a = e.from > from ? e.from : from, b = e.to && e.to < td ? e.to : td; return (Date.parse(b) - Date.parse(a)) / 864e5 >= 2; });
  return gap >= 14 || sick ? { base: Math.round(((gap >= 14 ? cbBase(gap) : 1) - (sick ? .05 : 0)) * 100) / 100, sick, easy: gap >= 21 || sick } : null; }
function startSession(tpl){
  const now = new Date(), gap = gapDays(), lw = lightWk(), cp = cbPlan(gap);
  if(cp){   // also when an earlier comeback was not over yet, or its first workout was thrown away: this break counts, from the weights they last used
    const ref = {}; sessions.forEach(s => s.exercises.forEach(x => { const h = exHistory(x.exId), n = h.filter(z => !z.light); if(h.length) ref[x.exId] = +(n.length ? n : h).pop().top.w; }));
    comeback = { at: now.toISOString(), base: cp.base, gap, ref, ...(cp.sick ? { sick: 1 } : {}) }; saveG('cb');
  }
  const eb = cbEasy(), nSets = e => isCardio(e.exId) ? +e.sets || 3 : lw ? lwSets(+e.sets || 3) : eb ? cbSets(+e.sets || 3) : +e.sets || 3;   // Light Week already asks for fewer: never both cuts
  active = { id: uid(), date: todayKey(), start: now.toISOString(), clock0: tpl && tpl.exercises.length ? now.getTime() : null, tplId: tpl ? tpl.id : null, name: tpl ? tpl.name : '', type: tpl ? tpl.type : 'full', prs: [], ...(lw ? { light: true } : {}),
    // what the saved workout asked for that day (a Light Week asks for fewer sets), so a skip or a set less is known, not guessed (AthleteState.habits)
    ...(tpl && tpl.exercises.length ? { planned: tpl.exercises.map(e => [e.exId, nSets(e)]) } : {}),
    exercises: tpl ? tpl.exercises.map(e => ({ exId: e.exId, reps: e.reps, rest: e.rest ?? exById(e.exId).rest, sets: Array.from({ length: nSets(e) }, () => newSet()), ...(eb && !lw && nSets(e) < (+e.sets || 3) ? { cbn: +e.sets || 3 } : {}), ...(e.ss ? { ss: e.ss } : {}) })) : [] };
  normalizeSS(active.exercises);   // only neighbours stay linked
  active.exercises.forEach((x, i) => { const e = tpl && tpl.exercises[i]; cvInit(x); if(e && e.uni !== undefined ? e.uni : wantUni(x.exId)) makeUni(x, true); });   // one side at a time: L / R sets
  active.exercises.forEach(x => { memTypes(x, x.sets); attInit(x); });   // Refinements #7 (+ the attachment remembered for the exercise, part 06): a set that was a failure set last time starts marked F (draft)
  saveG('act');
  // today becomes a gym day; discarding the workout puts the day back as it was
  const tk = todayKey(), di = dayInfo(tk); active.dayBefore = days[tk] ? { ...days[tk] } : null;
  days[tk] = { ...di, type: 'gym', work: workKind(active.type), time: fromMin(now.getHours() * 60 + now.getMinutes()) };   // Dec 2026 (owner): the real start time is the default (the old switch is gone)
  delete days[tk].guessed; saveDays();
  close('ovTplPick'); close('ovStart'); renderAll(); openSession(); setTimeout(gcNudgeCheck, 900);   // 0.7.11 #3: a skipped-3-times exercise gets its swap offer (a dot on the coach) from the start
  if(tpl && active.exercises.length) gcWarmupHint();
  if(lw && active.exercises.length) toast(t('lwStart'), undefined, undefined, 'workout');
  if(!active.exercises.length){ EMPTY_START = true; $('sesAddEx').click(); }   // an empty workout goes straight to the exercise list; picking one starts it
}
// Gym Coach, when a saved workout is started: "I would suggest warm-ups for these", 1-2 light sets (kg x reps) for each lift that has a known working weight.
// Plain rules, no AI. It waits in the live chat (a dot on the robot) and never sits on an exercise card. Add puts the sets in at the top, with Undo.
function gcWarmupHint(){
  if(!active) return;
  const wid = active.id, list = active.exercises.map((x, i) => { if(hideM('W', x.exId) || x.sets.some(s => s.type === 'W' || s.done)) return null;
    const sug = suggestFor(x.exId, x.reps); if(!sug || !(!sug.first || sug.est)) return null;
    const wu = warmupFor(x.exId, sug.w, true); return wu.length ? { x, wu } : null; }).filter(Boolean);
  if(!list.length) return;
  const line = o => `${esc(exName(o.x.exId))}: <b>${o.wu.map(w => `${fmt(w.w)} kg × ${w.r}`).join(' · ')}</b>`;
  const card = { title: t('gcWarmT'), sub: t('gcWarmSub'), body: `<ul class="gcwu">${list.map(o => `<li>${line(o)}</li>`).join('')}</ul>`,
    actions: [
      { label: t('gcWarmAdd'), primary: true, run(cd, ch){ if(cd.done) return;
        if(!active || active.id !== wid){ ch.update(cd, { done: t('gciStale') }); return; }
        const added = []; list.forEach(o => { if(!active.exercises.includes(o.x) || o.x.sets.some(s => s.type === 'W' || s.done)) return;
          const sets = o.wu.map(w => ({ id: uid(), type: 'W', w: String(w.w), r: String(w.r), done: false })); o.x.sets.unshift(...sets); added.push([o.x, sets]); });
        saveG('act'); renderSession();
        ch.update(cd, { done: t('gcWarmDone'), undo(){ if(active && active.id === wid){ added.forEach(([x, sets]) => { x.sets = x.sets.filter(s => !sets.includes(s)); }); saveG('act'); renderSession(); } } }); } },
      { label: t('gciNotNow'), run(cd, ch){ if(cd.done) return; ch.update(cd, { done: t('gciKept') }); } } ] };
  Coach.post('gymlive', t('gcWarmIntro'), [card]);
  const b = $('sesCoach'); if(b) b.classList.add('nudge');
}
// backing out of that first exercise list: no workout is started, back to the Gym Hub with Start Workout
let EMPTY_START = false;
function gymEmptyBack(){ if(!EMPTY_START) return; EMPTY_START = false;
  setTimeout(() => { if(!active || active.exercises.length) return; gymDropEmpty(); close('ovSession'); renderAll(); }, 0); }

let PK_WARM = false;   // the exercise menu has been built once in the background (phone smoothness)
function warmPicker(){ if(PK_WARM || typeof pkPrewarm !== 'function') return; const b = $('sesBody');
  if(b && b.classList.contains('moving')){ setTimeout(warmPicker, 800); return; }   // never while the finger moves the page
  PK_WARM = true; pkPrewarm(); }
function openSession(){ if(!PK_WARM) (window.requestIdleCallback || (f => setTimeout(f, 600)))(warmPicker, { timeout: 2500 }); if(!active) return; renderSession(); open('ovSession'); fitPages(); revealLists(); keepAwake(true); }   // fitPages after open: the window only has a height once it is showing

// the sweatband robot in a title bar (live workout header, Start Workout window)
function gymHeadRobot(id){ const cb = $(id); if(id === 'sesCoach' && cb.querySelector('svg.robot')) return; cb.innerHTML = AI.robot('gym', id === 'sesCoach' ? 54 : 30); if(id === 'sesCoach') cb.dataset.mood = 'work';   // owner 2026-12-15: in a live workout he pants and sweats
  cb.setAttribute('aria-label', t('coachBubA', { n: t('coachMy') })); }
function renderSession(){
  if(!active) return;
  { const nm = active.name && active.name !== t('emptyWorkout') ? active.name : ''; $('sesName').textContent = nm; $('sesDkTitle').textContent = nm; $('sesDkTitle').title = nm; } tickClock();   // #13: the same name, faint, over the dots   // 0.7.3: blank until the workout has a name
  gymHeadRobot('sesCoach');   // 0.7.7: the Gym Coach robot, top right of the header
  const day = suppLog[todayKey()] || {}, sp = supps.filter(s => s.often === 'training' || (s.times || []).some(x => x === 'pre' || x === 'post'));
  $('sesSupps').innerHTML = (cbShow() && !active.cbSeen ? cbNote() : '') +
    (sp.length ? `<div class="slots" style="margin:0 0 10px"><small class="rmeta" style="align-self:center">${t('suppsNow')}</small>${sp.map(s => { const sl = (s.times || []).find(x => x === 'pre' || x === 'post') || (s.times || [])[0] || 'any'; const k = `${s.id}|${sl}`;
      return `<button class="slot ${day[k] ? 'taken' : ''}" data-ssup="${k}">${day[k] ? svgIcon('check', 14, 2.6) + ' ' : ''}${suppIcon(s)} ${esc(suppName(s))}</button>`; }).join('')}</div>` : '');
  if(active.clock0 === undefined) active.clock0 = active.exercises.length ? new Date(active.start).getTime() : null;   // workouts started before 0.6.0
  if(!active.clock0 && active.exercises.length){ active.clock0 = Date.now(); saveG('act'); }   // 0.6.0: the clock starts with the first exercise
  normalizeSS(active.exercises);
  const shown = active.exercises.map((x, i) => cardHtml(x, i)).join(''), body = $('sesBody'), st = body.scrollTop;
  const lst = {}, cst = {}; body.querySelectorAll('.setlist').forEach(l => { lst[l.dataset.sl] = l.scrollTop; cst[l.dataset.sl] = l.parentElement.scrollTop; });   // each card's own set list (and a card scrolling inside itself) keeps where it was
  body.innerHTML = shown || `<div class="empty">${t('noExYet')}</div>`;
  SES_ADD = SES_ADD || $('sesAddEx'); body.appendChild(SES_ADD);   // Add Exercise is the last page, under the last exercise
  body.scrollTop = st; fitUniTicks(); fitPages();
  body.querySelectorAll('.setlist').forEach(l => { if(lst[l.dataset.sl] !== undefined){ l.scrollTop = lst[l.dataset.sl]; l.parentElement.scrollTop = cst[l.dataset.sl]; } });
  revealLists(); markPages(); gcTipDot(); attDialMount();
}
// a set was added, finished or removed (or the workout was just opened / resumed): bring the set you work on next into its list's view.
// Never when only a value changed, so reading old sets is not interrupted. A list with no size yet (window still closed) does not count as seen.
function revealLists(){ if(!active) return; $('sesBody').querySelectorAll('.setlist').forEach(l => { const x = active.exercises[+l.dataset.sl]; if(!x || !l.clientHeight) return;
  const sig = x.sets.length + ':' + x.sets.filter(s => s.done).length + ':' + ['half', 'neg', 'rir'].map(k => +gOn(k, x.exId)).join('');   /* switching set extras on also re-shows the working set */ if(SET_SIG.get(x) !== sig){ SET_SIG.set(x, sig); listReveal(l); } }); }
// the pages: room under the last card so the Add Exercise page can reach the top like every other page (the card sizes are natural; only the peek above is fixed)
// Active Exercise card cap: a card rests centred between the top gap and DOCKGAP above the bottom card (room for the Swipe tip and the timer);
// it grows both ways until it reaches either edge and then stops there (--cardmax). Past that, its set list scrolls inside the card and the older
// finished sets are drawn compact (.capped), so the title, the set you are working on and New Set / End Exercise always stay on screen, apart from the timer.
// A page too short for that (a phone on its side) scrolls the whole card inside itself with the buttons pinned (.short); only an absurdly short one (< 96 px) lets the card run past the screen (.tall).
const PEEK = 64, DOCKGAP = 40, CARDTOP = 8, CARDMIN = 240, LISTMIN = 112;
const SET_OPEN = new WeakSet(), SET_SIG = new WeakMap();   // screen state only: finished sets reopened from compact, last set count / done count per exercise
function fitPages(){ const body = $('sesBody'), add = $('sesAddEx'); if(!body || !add.isConnected) return;
  body.style.setProperty('--peek', PEEK + 'px'); body.style.setProperty('--dockgap', DOCKGAP + 'px'); body.style.setProperty('--cardtop', CARDTOP + 'px');
  const H = body.clientHeight, room = H - DOCKGAP - CARDTOP, cards = body.querySelectorAll(':scope>.exc'), capOk = room >= CARDMIN, tiny = room < 96;
  body.style.setProperty('--cardmax', tiny ? 'none' : room + 'px');
  // read the natural height with nothing compact (one read per card per fit, never per frame), then write the classes
  cards.forEach(c => c.classList.remove('capped', 'short'));
  const nat = [...cards].map(c => { const l = c.querySelector(':scope>.setlist'); return l ? c.offsetHeight - l.clientHeight + l.scrollHeight : c.offsetHeight; });
  // too short even for the title + one set + the buttons (a phone on its side): the whole card scrolls inside itself, New Set / End Exercise stay pinned at its foot (.short)
  cards.forEach((c, i) => { const over = nat[i] > room; c.classList.toggle('capped', !tiny && over); c.classList.toggle('short', !tiny && !capOk && over); c.classList.toggle('tall', tiny && over); c.classList.remove('tight'); });
  // a short page: when the capped list cannot show one whole set, the card's header and footer pack tighter (.tight); one more read, then writes
  const lists = [...cards].map(c => c.classList.contains('capped') ? c.querySelector(':scope>.setlist') : null), lh = lists.map(l => l ? l.clientHeight : 1e9);
  cards.forEach((c, i) => { if(lh[i] < LISTMIN || c.classList.contains('short')) c.classList.add('tight'); });
  const h0 = cards[0] ? cards[0].offsetHeight : 0;
  body.style.setProperty('--lead', (cards[0] && !cards[0].classList.contains('tall') ? Math.max(0, (room - h0) / 2) : 0) + 'px');   // room above the first card so it can rest centred too (a margin: padding would stretch the page)
  body.style.paddingBottom = Math.max(0, H - add.offsetHeight - PEEK) + 'px'; listFades(); fldFit(); }
// a long number on a narrow phone ("102.5 Kg"): first the unit word and the gap get smaller, then the number; never clipped, never over the - / +
function fldFit(root){ (root || document).querySelectorAll('#sesBody .gymsbox .fld, #exsPrev .gymsbox .fld').forEach(f => { f.classList.remove('tight', 'tighter', 'nounit'); const over = () => f.scrollWidth > f.clientWidth + .5;
  if(over()){ f.classList.add('tight'); if(over()){ f.classList.add('tighter'); if(over()) f.classList.add('nounit'); } } }); }   // last resort on a tiny phone: the unit word hides in that one box (the box is still labelled Kg / Reps for screen readers)
// a set list that scrolls inside its card gets a soft blur strip (20px, 1px blur) at the top once scrolled down and at the bottom until the end (owner H3, H16);
// static blur only, it fades in and out; nothing changes while the finger drags
function listFades(){ document.querySelectorAll('#sesBody .exc>.setlist').forEach(l => { const on = l.scrollHeight > l.clientHeight + 2;
  if(on && !l.querySelector(':scope>.slfade')){ l.insertAdjacentHTML('afterbegin', '<i class="slfade top" aria-hidden="true"></i>'); l.insertAdjacentHTML('beforeend', '<i class="slfade bot" aria-hidden="true"></i>'); }
  if(!on) l.querySelectorAll(':scope>.slfade').forEach(e => e.remove()); listFadeUpd(l); }); }
function listFadeUpd(l){ const on = l.scrollHeight > l.clientHeight + 2; l.classList.toggle('st', on && l.scrollTop > 2); l.classList.toggle('sb', on && l.scrollTop + l.clientHeight < l.scrollHeight - 2); }
// scroll a card's own set list (never the page) so `row` (default: the first unfinished set, else the last) is fully in view
// (on a phone on its side the whole card is the scroller and its pinned buttons cover the foot)
function listReveal(list, row){ if(!list) return; const card = list.closest('.exc'), sc = card.classList.contains('short') ? card : list; if(sc.scrollHeight <= sc.clientHeight + 1) return;
  row = row || list.querySelector('.setrow:not(.done)') || [...list.querySelectorAll('.setrow')].pop(); if(!row) return;
  // layout offsets (the card is the rows' offsetParent), not screen boxes: the window's opening animation scales the sheet
  const head = sc === list ? list.querySelector('.sethead') : null, foot = sc === card ? card.querySelector(':scope>.exfoot') : null, top0 = head ? head.offsetHeight : 0, bot0 = foot ? foot.offsetHeight : 0;
  const base = sc === card ? 0 : list.offsetTop + list.clientTop, top = row.offsetTop - base;
  let bot = top + row.offsetHeight, tgt = row.nextElementSibling; while(tgt && !tgt.matches('.setrow')){ bot = Math.max(bot, tgt.offsetTop - base + tgt.offsetHeight); tgt = tgt.nextElementSibling; }   // its half reps / rest timer underneath come along
  const v0 = sc.scrollTop + top0, v1 = sc.scrollTop + sc.clientHeight - bot0;
  if(top < v0) sc.scrollTop = top - top0; else if(bot > v1) sc.scrollTop += Math.min(bot - v1, top - v0); }
// bring an exercise (or the Add page) to where it rests
function showCard(el, smooth){ if(!el) return; el.scrollIntoView({ behavior: smooth === false ? 'auto' : 'smooth', block: el.matches('.exc:not(.tall)') ? 'center' : 'start' }); }
const DOTS_SHOWN = 5, DOT_W = 16;   // five dots in view; each dot's slot is 16px wide (14 + the 2px gap), the one you are on is 10px wider
function dotsDraw(box, done, cur){ const n = done.length; if(!box) return;
  if(n < 2){ box.innerHTML = ''; box._n = 0; return; }
  let tr = box.firstElementChild; if(!tr || box._n !== n){ box.innerHTML = `<div class="dktrack">${done.map((_, i) => `<button type="button" class="dkdot" data-dot="${i}" aria-label="${i + 1} / ${n}"></button>`).join('')}</div>`; tr = box.firstElementChild; box._n = n; }
  const dots = tr.children, start = Math.max(0, Math.min(cur - (DOTS_SHOWN >> 1), n - DOTS_SHOWN)), more = n > DOTS_SHOWN;
  for(let i = 0; i < n; i++){ const d = dots[i]; d.classList.toggle('on', i === cur); d.classList.toggle('done', !!done[i]);
    d.classList.toggle('far', more && (i < start || i >= start + DOTS_SHOWN)); }   // outside the five in view: out of sight
  box.classList.toggle('dkmore', more); box.classList.toggle('fl', more && start > 0); box.classList.toggle('fr', more && start + DOTS_SHOWN < n);
  box.style.setProperty('--dkw', (Math.min(n, DOTS_SHOWN) * DOT_W + 10) + 'px'); tr.style.transform = more ? `translateX(${-start * DOT_W}px)` : ''; }
// at rest only the card you are on shows (owner 2026-12-07: not even the bottom of the one above); its neighbours fade in while you swipe (opacity only),
// and the ones further away stay hidden even then, so the card after the next never shows behind a snap (.far).
// The tip above the bottom card says Swipe For Next when there is another exercise below, else Swipe To Add.
function markPages(){ const body = $('sesBody'); if(!body) return; const r = body.getBoundingClientRect(), line = r.bottom - DOCKGAP - 24, cards = [...body.querySelectorAll(':scope>.exc')];
  // the card you are on = the one filling most of the resting area (between the top gap and the timer); the next card's top peeking under the timer
  // no longer counts. Past the last card (the Add page) nothing fills it: then the lowest one that has come up past the line near the bottom.
  const a0 = r.top + CARDTOP, a1 = r.bottom - DOCKGAP; let cur = 0, best = 0;
  cards.forEach((c, i) => { const b = c.getBoundingClientRect(), o = Math.min(b.bottom, a1) - Math.max(b.top, a0); if(o > best + 1){ best = o; cur = i; } });
  if(best < 48) cards.forEach((c, i) => { if(c.getBoundingClientRect().top <= line) cur = i; });
  cards.forEach((c, i) => { c.classList.toggle('after', i > cur); c.classList.toggle('before', i < cur); c.classList.toggle('far', Math.abs(i - cur) > 1); });
  const tip = $('sesTip').querySelector('span'), k = cur < cards.length - 1 ? 'swipeNext' : 'swipeAdd'; if(tip.dataset.t !== k){ tip.dataset.t = k; tip.textContent = t(k); }
  // where you are: one small dot per exercise in the bottom card (the one you're on is a longer accent pill, finished ones green). Five dots show at a time:
  // with more exercises the row slides like a carousel to keep your dot in view, and the dots at the cut-off ends fade away
  const ex = active ? active.exercises : [];
  dotsDraw($('sesDots'), cards.map(c => !!(ex[+c.dataset.x] && ex[+c.dataset.x].ended)), cur);
  body.dataset.cur = cur; return cur; }
// press and hold (End Workout, Discard, Skip / Workout on the Gym Day pill): a fill sweeps across the button and the action runs when it is full. Letting go early does nothing
// (a quick tap shows how it works). Enter / Space still work for keyboards.
function holdButton(btn, ms, hint, fn){
  const fill = document.createElement('i'); fill.className = 'hfill'; fill.setAttribute('aria-hidden', 'true'); btn.prepend(fill); btn.classList.add('holdbtn'); btn.style.setProperty('--hold', ms + 'ms');
  let tm = 0, t0 = 0;
  const stop = () => { if(!tm) return; clearTimeout(tm); tm = 0; btn.classList.remove('holding'); if(Date.now() - t0 < ms * .5) toast(t(hint), undefined, undefined, 'hold'); };
  btn.addEventListener('pointerdown', e => { if(e.button > 0 || tm) return; t0 = Date.now(); btn.classList.add('holding'); Phone.haptic();
    tm = setTimeout(() => { tm = 0; btn.classList.remove('holding'); if(!btn.isConnected) return; Phone.haptic(); fn(); }, ms); });   // redrawn away while held: do nothing
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => btn.addEventListener(k, stop));
  btn.addEventListener('click', e => { if(e.detail === 0) fn(); });
  btn.addEventListener('contextmenu', e => e.preventDefault()); }
// one tall tick spans both hands (and their extras) of a unilateral set: size it from the real rows after each draw
function fitUniTicks(){ document.querySelectorAll('#sesBody .setrow.lmerge').forEach(row => { const ok = row.querySelector('.sok'); if(!ok) return;
  let last = row.nextElementSibling; while(last && !last.classList.contains('rmate')) last = last.nextElementSibling;   // the R row
  if(!last) return; const after = last.nextElementSibling; if(after && after.classList.contains('setx')) last = after;
  const h = Math.round(last.getBoundingClientRect().bottom - row.getBoundingClientRect().top), own = Math.round(row.getBoundingClientRect().height);
  if(h > own){ ok.style.height = h + 'px'; ok.style.marginBottom = -(h - own) + 'px'; } }); }
let SES_ADD = null;
const sesMs = () => active && active.clock0 ? Date.now() - active.clock0 : 0;

const clk = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`; };

// the Gym Coach robot cheers when a set is finished (bigger when it is a record or the last set of the exercise); transform only
function coachCheer(kind){ const b = $('sesCoach'); if(!b || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  b.classList.remove('cheer1', 'cheer2', 'cheer3'); void b.offsetWidth; b.classList.add(kind === 'pr' ? 'cheer3' : kind === 'last' ? 'cheer2' : 'cheer1');
  clearTimeout(b._ct); b._ct = setTimeout(() => { b.classList.remove('cheer1', 'cheer2', 'cheer3'); b.dataset.mood = 'work'; }, 1300);
  if(kind === 'pr') b.dataset.mood = 'star'; }   // owner 2026-12-15: a record gets star eyes, then back to the workout face
function tickClock(){ if(!active || !$('ovSession').classList.contains('open')) return;
  setDigits($('sesClock'), clk(sesMs())); }

function focusSet(xi, si){ setTimeout(() => { const el = document.querySelector(`.exc[data-x="${xi}"] .setrow[data-s="${si}"] [data-w]`); if(!el) return;
  if(el.closest('.exc.capped')) listReveal(el.closest('.setlist'), el.closest('.setrow')); else el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); }   // a card at its height limit scrolls only its own set list

// records: a WEIGHT record (heaviest set) and a VOLUME record (total kg moved across all sets) — volume counts more
// ---------- Exercise card redesign, phase 4 (owner notes C5, H4, H16, H19; mockup tuckThen() / untuck() / tipAnim() / snapNext() / animateRestIn()) ----------
// Finishing a set that has Half Reps / Negatives / RIR open: step 1 (320 ms) the tip pill shrinks behind the line above and RIR narrows into a small
// "RIR n" pill over the reps box; step 2 (500 ms) everything slides up behind the kg / reps boxes together while the rows close (grid-template-rows);
// the boxes turn green only after that (300 ms), then the set is saved as before (tickSet). Reopening is the reverse. Transform for the pills, nothing is
// clipped or faded except the RIR digits; taps are ignored while it plays; Reduce Motion = instant.
const CA = { T1: 320, T2: 500, E1: 'cubic-bezier(.4,0,.2,1)', E2: 'cubic-bezier(.4,0,.15,1)', CW: 56, CH: 20, TIP: 560 };
let CARDANIM = 0;   // > Date.now(): an animation is playing, taps wait
const caOff = () => !document.body.animate || matchMedia('(prefers-reduced-motion: reduce)').matches;
function caTip(tip, reverse, delay){   // the tip pill shrinks to the width of the line above it, slides up behind it and fades; the space it held closes
  const cs = getComputedStyle(tip), H = tip.offsetHeight, W0 = tip.offsetWidth, gap = parseFloat(getComputedStyle(tip.parentElement).rowGap) || 0, mt = parseFloat(cs.marginTop) || 0, mb0 = parseFloat(cs.marginBottom) || 0;
  const sub = tip.parentElement.querySelector('.exsub'), items = sub ? [...sub.querySelectorAll('.exmeta, .pill2')].filter(e => e.offsetWidth > 0) : [];
  const Wt = items.length ? Math.max(48, Math.min(W0, Math.max(...items.map(e => e.getBoundingClientRect().right)) - Math.min(...items.map(e => e.getBoundingClientRect().left)))) : W0, mbE = -(mt + H + gap);
  tip.style.overflow = 'hidden'; tip.style.whiteSpace = 'nowrap'; tip.style.boxSizing = 'border-box';
  const fr = (w, y, o, m, off) => ({ width: w + 'px', transform: `translateY(${y}px)`, opacity: o, marginBottom: m + 'px', offset: off });
  let kf = [fr(W0, 0, 1, mb0, 0), fr(W0 + (Wt - W0) * .65, 0, 1, mb0, .28), fr(Wt, -H * .2, .85, mb0 + (mbE - mb0) * .3, .5), fr(Wt, -(H + 6), 0, mbE, 1)];
  if(reverse) kf = kf.map(k => ({ ...k, offset: 1 - k.offset })).reverse();
  const a = tip.animate(kf, { duration: CA.TIP, delay: delay || 0, easing: CA.E2, fill: reverse ? 'backwards' : 'forwards' });
  if(reverse) a.onfinish = () => { tip.style.overflow = ''; tip.style.whiteSpace = ''; tip.style.boxSizing = ''; }; return a; }
function caPills(row, reverse, delay){   // Half Reps / Negatives end where their centre meets the box centre: -(margin + box height / 2 + pill height / 2)
  const bh = row.querySelector('.gymsbox').offsetHeight;
  row.querySelectorAll('.hn').forEach(p => { const hide = `translateY(-${parseFloat(getComputedStyle(p).marginTop) + bh / 2 + p.offsetHeight / 2}px)`, show = 'translateY(0)';
    p.animate(reverse ? [{ transform: hide }, { transform: show }] : [{ transform: show }, { transform: hide }], { duration: CA.T2, delay: delay || 0, easing: CA.E2, fill: reverse ? 'backwards' : 'forwards' }); }); }
function caChip(row, rp, s){   // RIR turns into a small "RIR n" pill (n grey at 0 / untouched, theme colour above 0) sitting over the reps box
  const bb = row.querySelectorAll('.gymsbox')[1].getBoundingClientRect(), rr = rp.getBoundingClientRect(), n = s.rir != null ? +s.rir : 0;
  rp.classList.add('chip'); rp.insertAdjacentHTML('beforeend', `<b class="rv${n > 0 ? '' : ' z'}" aria-hidden="true">${n}</b>`);
  return { W: rp.offsetWidth, tx: bb.left + bb.width / 2 - (rr.right - CA.CW / 2), rv: rp.querySelector('.rv'), tk: rp.querySelector('.rtrack'), rm: parseFloat(getComputedStyle(rp).marginTop) || 0 }; }
// finish: plays, then calls fin() (which saves the set); false = nothing to animate (fin() is not called)
function cardTuck(row, s, fin){
  const tr = getComputedStyle(row).gridTemplateRows.split(' '), rp = row.querySelector('.rirp'), card = row.closest('.exc'), tip = card && card.querySelector('.tippill');
  if(caOff() || !row.matches('.setblk') || tr.length < 2) return false;
  const to = tr.map((v, i) => i ? '0px' : v).join(' '), lead = Math.max(tip ? CA.TIP : 0, rp ? CA.T1 : 0), bh = row.querySelector('.gymsbox').offsetHeight;
  CARDANIM = Date.now() + lead + CA.T2 + 400; row.classList.add('tucking');
  if(tip) caTip(tip, false, 0);
  if(rp){ const g = caChip(row, rp, s); rp.style.width = g.W + 'px';
    g.rv.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: CA.T1, easing: CA.E1, fill: 'both' });
    if(g.tk) g.tk.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CA.T1 * .55, fill: 'forwards' });
    rp.animate([{ width: g.W + 'px', height: '24px', transform: 'translate(0,0)' }, { width: CA.CW + 'px', height: CA.CH + 'px', transform: `translate(${g.tx}px,0)` }], { duration: CA.T1, easing: CA.E1, fill: 'forwards' });
    rp.animate([{ transform: `translate(${g.tx}px,0)` }, { transform: `translate(${g.tx}px,-${g.rm + bh / 2 + CA.CH / 2}px)` }], { duration: CA.T2, delay: lead, easing: CA.E2, fill: 'forwards', composite: 'replace' }); }
  caPills(row, false, lead);
  row.animate([{ gridTemplateRows: tr.join(' ') }, { gridTemplateRows: to }], { duration: CA.T2, delay: lead, easing: CA.E2, fill: 'forwards' });
  setTimeout(() => { row.querySelectorAll('.hn, .rirp').forEach(e => { e.style.visibility = 'hidden'; }); row.classList.add('done'); setTimeout(fin, 300); }, lead + CA.T2);   // green only once it has collapsed (the green is see-through, so the pills are hidden first)
  return true; }
// reopen: the row was just drawn open again (grey at once); play the collapse backwards
function cardUntuck(row, s){
  if(caOff() || !row || !row.matches('.setblk')) return;
  const tr = getComputedStyle(row).gridTemplateRows.split(' '); if(tr.length < 2) return;
  const rp = row.querySelector('.rirp'), card = row.closest('.exc'), tip = card && card.querySelector('.tippill'), from = tr.map((v, i) => i ? '0px' : v).join(' '), tail = Math.max(tip ? CA.TIP : 0, rp ? CA.T1 : 0), totR = CA.T2 + CA.T1, bh = row.querySelector('.gymsbox').offsetHeight;
  CARDANIM = Date.now() + CA.T2 + tail + 60;
  row.animate([{ gridTemplateRows: from }, { gridTemplateRows: tr.join(' ') }], { duration: CA.T2, easing: CA.E2, fill: 'backwards' });
  caPills(row, true, 0);
  if(tip) caTip(tip, true, CA.T2);
  if(rp){ const g = caChip(row, rp, s), f2 = CA.T2 / totR;
    g.rv.animate([{ opacity: 1 }, { opacity: 1, offset: f2 }, { opacity: 0, offset: f2 + (1 - f2) * .3 }, { opacity: 0 }], { duration: totR, fill: 'both' });
    if(g.tk) g.tk.animate([{ opacity: 0 }, { opacity: 0, offset: f2 + (1 - f2) * .3 }, { opacity: 1 }], { duration: totR, fill: 'both' });
    rp.animate([{ width: CA.CW + 'px', height: CA.CH + 'px', transform: `translate(${g.tx}px,-${g.rm + bh / 2 + CA.CH / 2}px)`, offset: 0, easing: CA.E2 },
      { width: CA.CW + 'px', height: CA.CH + 'px', transform: `translate(${g.tx}px,0)`, offset: f2, easing: CA.E1 }, { width: g.W + 'px', height: '24px', transform: 'translate(0,0)', offset: 1 }], { duration: totR, fill: 'both' });
    setTimeout(() => { rp.classList.remove('chip'); if(g.rv) g.rv.remove(); rp.getAnimations({ subtree: true }).forEach(a => a.cancel()); }, totR + 30); } }
// the rest timer arrives: a small square drops out from under the tick (380 ms), then grows to the left into the full bracket (960 ms)
function restArrive(){ if(!REST || !REST.fresh) return; delete REST.fresh; const w = $('rbWrap'), k = w && w.querySelector('.rbk'); if(!k || caOff()) return;
  // phone smoothness (owner, 2026-11-30): the box keeps its real size the whole time (so the burning outline is drawn once, not every frame); it is
  // revealed from the right with a clip and dropped with a transform, both cheap for the phone to animate
  const fullW = k.offsetWidth, E = 'cubic-bezier(.32,0,.12,1)', cut = Math.max(0, fullW - 48);
  w.animate([{ maxHeight: '0px' }, { maxHeight: '64px' }], { duration: 360, easing: E });
  k.animate([{ transform: 'translateY(-16px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 380, easing: E, fill: 'backwards' });
  k.animate([{ clipPath: `inset(0 0 0 ${cut}px round 20px)`, offset: 0 }, { clipPath: `inset(0 0 0 ${cut}px round 20px)`, offset: .3 }, { clipPath: 'inset(0 0 0 0 round 20px)', offset: 1 }], { duration: 960, easing: E, fill: 'backwards' }); }
// after the rest ends or is skipped (the ONLY snap, owner H16 / H19): if the next set is not fully shown, glide the list so its bottom is the bottom of the
// visible area; slow start and finish, 650 to 1100 ms by distance; a touch or the wheel stops it at once (the finger wins). Scrolling by hand never snaps.
let SNAPID = 0;
function snapNext(xi, si){ const card = document.querySelector(`#sesBody .exc[data-x="${xi}"]`), sl = card && card.querySelector(':scope>.setlist'); if(!sl || sl.scrollHeight <= sl.clientHeight + 1) return;
  const x = active && active.exercises[xi]; if(!x) return; const nx = x.sets.findIndex((z, j) => j > si && !z.done && !z.skip); if(nx < 0) return;
  const row = sl.querySelector(`.setrow[data-s="${nx}"]`); if(!row) return;
  let bot = row.getBoundingClientRect().bottom; for(let n = row.nextElementSibling; n && !n.matches('.setrow'); n = n.nextElementSibling) bot = Math.max(bot, n.getBoundingClientRect().bottom);   // Left / Right pills under it come along
  const R = sl.getBoundingClientRect(), top = row.getBoundingClientRect().top, PAD = 6; let d = 0;
  if(bot > R.bottom - PAD) d = bot - (R.bottom - PAD); else if(top < R.top + PAD) d = top - (R.top + PAD); if(Math.abs(d) < 1) return;
  const to = Math.max(0, Math.min(sl.scrollHeight - sl.clientHeight, sl.scrollTop + d));
  if(caOff()){ sl.scrollTop = to; return; }
  const from = sl.scrollTop, dur = Math.min(1100, 650 + Math.abs(to - from) * 2), t0 = performance.now(), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, my = ++SNAPID;
  const stop = () => { if(my === SNAPID) SNAPID++; }; sl.addEventListener('wheel', stop, { once: true, passive: true }); sl.addEventListener('touchstart', stop, { once: true, passive: true }); sl.addEventListener('pointerdown', stop, { once: true, passive: true });
  const step = now => { if(my !== SNAPID) return; const t = Math.min(1, (now - t0) / dur); sl.scrollTop = from + (to - from) * ease(t); if(t < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
// the card is drawn again after a set is saved (and the rest timer arrives under it), so it re-centres: slide it from where it was to its new place
// (transform only, 450 ms) instead of jumping
function cardGlide(xi, draw, si){ const q = () => document.querySelector(`#sesBody .exc[data-x="${xi}"]`), at = c => (si != null && c.querySelector(`.setrow[data-s="${si}"]`)) || c;   // anchor: the set just finished (its list may scroll back when redrawn)
  const c0 = q(), y0 = c0 && at(c0).getBoundingClientRect().top; draw();
  const c1 = q(); if(!c1 || y0 == null || caOff()) return; const d = y0 - at(c1).getBoundingClientRect().top; if(Math.abs(d) < 1) return;
  c1.animate([{ transform: `translateY(${d}px)` }, { transform: 'translateY(0)' }], { duration: 450, easing: 'cubic-bezier(.32,0,.12,1)' }); }
// ---------- press and hold a part of the exercise card: an explanation card slides up at the bottom (owner note C5b) ----------
// The pressed item's icon (or a short badge) in a rounded box, its name in bold and what it does. Closes on the next tap, a scroll or Escape.
const LP_PARTS = [['.extier', 'lpRank', 'img'], ['.sorewarn', 'lpSore', 'svg'], ['[data-info]', 'lpName', 'info'],
  ['.tippill', 'lpTip', 't:lpbTip'], ['.snum', 'lpSet', 'snum'],
  ['.hn [data-sxpick="hr"], .hn:has([data-sxpick="hr"])', 'lpHalf', 't:lpbHalf'], ['.hn [data-sxpick="ng"], .hn:has([data-sxpick="ng"])', 'lpNeg', 't:lpbNeg'], ['.rirp', 'lpRir', 't:rirL'],
  ['.gymsbox:has([data-w])', 'lpKg', 't:kgLbl'], ['.gymsbox:has([data-r])', 'lpReps', 't:repsLbl'], ['[data-ok]', 'lpTick', 'svg'], ['[data-addset]', 'lpAdd', 'plus'], ['[data-endex]', 'lpEnd', 'check']];
function lpPart(el){ for(const [sel, k, ic] of LP_PARTS){ const m = el.closest(sel); if(m && m.closest('#sesBody .exc, #exsPrev .exc')) return { m, k, ic }; } return null; }
function lpShow(p){ lpHide(); const { m, k, ic } = p, always = !!m.closest('#exsPrev') && !m.closest('[data-gxk]') && !m.matches('[data-gxk]'), col = getComputedStyle(m).color, svg = m.querySelector('img, svg'), badge = v => `<span class="lpbadge">${esc(v)}</span>`;
  const icon = ic === 'img' && svg ? svg.outerHTML : ic === 'svg' && svg && svg.tagName.toLowerCase() === 'svg' ? `<span style="color:${col};display:grid">${svg.outerHTML.replace(/width="\d+"/, 'width="26"').replace(/height="\d+"/, 'height="26"')}</span>`
    : ic === 'snum' ? `<span class="lpsnum">${m.innerHTML}</span>` : ic.startsWith('b:') ? badge(ic.slice(2)) : ic.startsWith('t:') ? badge(t(ic.slice(2))) : svgIcon(ic, 26, 2);
  const c = document.createElement('div'); c.className = 'lpcard'; c.id = 'lpCard'; c.setAttribute('role', 'status');
  c.innerHTML = `<span class="lpi" aria-hidden="true">${icon}</span><span class="lpt"><b>${t(k)}</b><span>${t(k + 'S')}${always ? ' ' + t('lpAlways') : ''}</span></span>`;
  document.body.appendChild(c); requestAnimationFrame(() => c.classList.add('in')); Phone.haptic(); }
function lpHide(){ const c = $('lpCard'); if(!c) return; c.id = ''; c.classList.remove('in'); setTimeout(() => c.remove(), 260); }
// is a tick going to be accepted? (the same checks tickSet makes before it saves; used so the finish animation only plays for a set that will really finish)
function tickWillFinish(x, s, row){ const wi = row.querySelector('[data-w]'), ri = row.querySelector('[data-r]'), card = isCardio(x.exId), num = i => i && i.placeholder && !i.dataset.zero && !isNaN(+i.placeholder);
  if(s.done || card || isHold(x.exId) || atOn(x)) return false; if(x.cv && x.cv.ask && !x.uni && !s.side && s.type !== 'W') return false;
  return (s.r !== '' || num(ri)) && (s.w !== '' || num(wi) || gymBwDash(x.exId)); }

// 0.7.11 #3 (Petros): until a set is ticked or anything is typed into a box, End Exercise is Skip Exercise. A skip is saved on the workout
// (ses.skips: exercise ids, see finishWorkout) so Athlete OS habits, the profiler and the Gym Coach's swap offer can read it; RECOVERY+ sees no load.
const exTouched = x => (x.sets || []).some(z => z.done || (!z.auto && !z.dm && (String(z.w ?? '') !== '' || String(z.r ?? '') !== '')));
const exEndBtn = x => { const sk = !exTouched(x); return `<button class="endex2${sk ? ' skipex' : ''}" data-endex>${t(sk ? 'skipExPill' : 'endExPill')}</button>`; };
// typing flips the button at once (no redraw while the keyboard is up); the label cross-fades
function exEndSync(x, card){ const b = card && card.querySelector('[data-endex]'); if(!b) return; const sk = !exTouched(x); if(b.classList.contains('skipex') === sk) return;
  b.classList.toggle('skipex', sk); b.textContent = t(sk ? 'skipExPill' : 'endExPill'); if(!caOff()) b.animate([{ opacity: .2, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' }); }
// 0.7.11 #14 (Petros): ticking a drop stage ticks every open row above it in the same chain, up to and including the set the chain hangs from.
// A row is ticked with what it shows (typed value, else its grey draft); a row with nothing to show stays open. Only rows of the same hand.
// Records are not checked row by row here: the stage being ticked checks the volume record over all ticked rows right after.
function dropTickAbove(x, si, row){ const s = x.sets[si], card = row && row.closest('.exc'), at = Date.now();
  for(let k = si - 1; k >= 0; k--){ const z = x.sets[k]; if((z.side || '') !== (s.side || '')){ if(z.drop) continue; break; }
    if(!z.done && !z.skip){ const el = card && card.querySelector(`.setrow[data-s="${k}"]`), ph = q => { const i = el && el.querySelector(`[data-${q}]`); return i && i.placeholder && !i.dataset.zero && !isNaN(+i.placeholder) ? i.placeholder : ''; };
      if(z.w === '') z.w = ph('w'); if(z.r === '') z.r = ph('r');
      if(z.r !== '' && (z.w !== '' || gymBwDash(x.exId))){ if(z.w === '') z.w = '0'; setAdopt(x, k); z.done = true; z.at = at; z.rested = 1; delete z.tw; delete z.tr; } }
    if(!z.drop) break; } }
function tickSet(x, s, row, xi, si, fromHold){
  Lat.ensurePairs(x);
  if(s.done){ const mi = jointOn(x) ? Lat.mate(x, si) : -1, mt = mi >= 0 && x.sets[mi].done ? x.sets[mi] : null; if(mt){ mt.done = false; mt.pr = null; delete mt.at; }   // the tall tick reopens both sides (the recorded values stay as they were)
    s.done = false; if(s.pr === 't' || s.pr === 'd') active.prs = active.prs.filter(p => !(p.exId === x.exId && p.kind === s.pr)); s.pr = null; delete s.at; if(x.volPR && exVolBasis(x.exId, x.sets, x.cv) <= bestVolBefore(x.exId)){ x.volPR = false; active.prs = active.prs.filter(p => !(p.exId === x.exId && p.kind === 'v')); } saveG('act'); renderSession(); return; }
  const wi = row.querySelector('[data-w]'), ri = row.querySelector('[data-r]'), card = isCardio(x.exId);
  if(atOn(x) && s.type !== 'W') s.r = '1';   // attempt mode: a ticked set is a single
  if(s.w === '' && wi.placeholder && !wi.dataset.zero && !isNaN(+wi.placeholder)) s.w = wi.placeholder; if(s.r === '' && ri && ri.placeholder && !ri.dataset.zero && !isNaN(+ri.placeholder)) s.r = ri.placeholder;
  if(s.r === '' || (!card && s.w === '' && !gymBwDash(x.exId))){ toast(t(card ? 'needCardio' : 'needSetVals'), undefined, undefined, 'amount'); (s.w === '' && !card ? wi : ri).focus(); return; }
  if(s.w === '') s.w = '0';
  if(x.cv && x.cv.ask && !x.uni && !s.side && !card && s.type !== 'W'){ toast(t('cvPickFirst'), undefined, undefined, 'choose'); openCv(xi, true); return; }   // a movement that can be done together OR alternating: say which before it is saved
  if(isHold(x.exId) && s.type !== 'W' && !fromHold){ if(HOLDRUN && HOLDRUN.xi === xi && HOLDRUN.si === si) return holdStop(); if(HOLDRUN) HOLDRUN = null; return holdStart(x, xi, si); }   // a hold: the tick starts the countdown; the set is saved when it ends
  if(typeof WorkoutLog !== 'undefined') WorkoutLog.told(s.id, wi.dataset.zero ? '' : wi.placeholder, ri && !ri.dataset.zero ? ri.placeholder : '');   // the recorder: what the set's grey numbers said
  setAdopt(x, si);   // Refinements #9: the draft RIR / negatives / half reps on screen are kept with the set
  if(s.drop) dropTickAbove(x, si, row);   // 0.7.11 #14: ticking a drop stage ticks the open stages above it in its chain (and the set it hangs from)
  s.done = true; s.at = Date.now(); delete s.tw; delete s.tr; Phone.unlockAudio(); if(!x.t0) x.t0 = Date.now();
  coachCheer(x.sets.every(z => z.done) ? 'last' : 'set');
  if(card){   // cardio records: longest time, farthest distance (only against earlier workouts)
    const hist = exHistory(x.exId, active.id);
    if(hist.length){ [['t', 'r'], ['d', 'w']].forEach(([kind, k]) => { const prev = Math.max(...hist.flatMap(h => h.sets.map(z => +z[k] || 0))), cur = +s[k] || 0;
      if(cur > prev && !active.prs.some(p => p.exId === x.exId && p.kind === kind && p.v >= cur)){ active.prs = active.prs.filter(p => !(p.exId === x.exId && p.kind === kind)); active.prs.push({ exId: x.exId, kind, v: cur }); s.pr = kind; celebrate(); toast(t(kind === 't' ? 'prT' : 'prD', { n: exName(x.exId), v: fmt(cur) }), undefined, undefined, 'trophy'); } }); }
  }
  let both = false;   // one tap finishes the pair: this side and its mate (found by pair id, never by position), one set, one rest
  const mi2 = s.side && jointOn(x) ? Lat.mate(x, si) : -1;
  if(mi2 >= 0 && Lat.open(x.sets[mi2])){ const o = x.sets[mi2]; if(o.w === '') o.w = s.w; if(o.r === '') o.r = s.r; setAdopt(x, mi2); o.done = true; o.at = Date.now(); delete o.tw; delete o.tr; both = true; si = Math.max(si, mi2); }
  const waitMate = s.side === 'L' && !both && (() => { const m = Lat.mate(x, si); return m >= 0 && Lat.open(x.sets[m]); })() || (s.side === 'L' && !both && !s.pr && x.uni && x.sets[si + 1] && x.sets[si + 1].side === 'R' && !x.sets[si + 1].done);   // L done, R still to do: the rest starts after R
  if(!card && s.type !== 'W'){
    const hist = exHistory(x.exId, active.id), same = active.exercises.filter(z => z.exId === x.exId);
    if(hist.length){
      const uw = Lat.unitW(x, s), prevMaxW = Math.max(...hist.flatMap(h => h.sets.map(z => +z.w))), curOther = Math.max(0, ...same.flatMap(o => o.sets.filter(z => z !== s && z.done && z.type !== 'W').map(z => Lat.unitW(o, z))));
      if(exById(x.exId).e !== 'bodyweight' && uw > prevMaxW && uw > curOther){ s.pr = 'w'; active.prs.push({ exId: x.exId, kind: 'w', w: uw, r: +s.r }); celebrate(); toast(t('prW', { n: exName(x.exId), w: fmt(uw), r: s.r }), undefined, undefined, 'strength'); }
      const prevVol = bestVolBefore(x.exId), curVol = same.reduce((a, z) => a + exVolBasis(x.exId, z.sets, z.cv), 0);
      if(!x.volPR && curVol > prevVol){ x.volPR = true; s.pr = 'v'; active.prs = active.prs.filter(p => !(p.exId === x.exId && p.kind === 'v'));
        active.prs.push({ exId: x.exId, kind: 'v', vol: Math.round(curVol), prev: Math.round(prevVol) });
        celebrate(); setTimeout(celebrate, 350); toast(t('prV', { n: exName(x.exId), v: Math.round(curVol).toLocaleString() }), undefined, undefined, 'volume'); }
      else if(x.volPR){ const p = active.prs.find(p => p.exId === x.exId && p.kind === 'v'); if(p) p.vol = Math.round(curVol); }
    }
  }
  if(s.pr) coachCheer('pr');
  saveG('act');
  SSNEXT = null; const nxt = x.sets[si + 1], moreDrop = nxt && nxt.drop && !nxt.done;   // no rest between drops
  if(!card && !waitMate && !moreDrop){
    const go = s.type === 'W' ? null : ssNext(xi);   // superset: straight to the partner's next set
    if(go) SSNEXT = go;
    else if(!s.rested){ const rest = s.type === 'W' ? 60 : ssRest(x); REST = { end: Date.now() + rest * 1000, total: rest, rang: false, xi, si, fresh: 1 }; }   // owner H4: a set's rest comes once (unticking keeps a running timer, ticking again never starts a second)
    s.rested = 1;
  }
  if(!card && s.type !== 'W' && +s.r === 1 && x.attempt) boardCheer(x, s);   // Refinements #8: only a single ticked with the trophy on is a leaderboard 1RM
  autoEndMark(REST ? REST.end : 0);   // the auto-end wait starts when this rest ends (or now, with no rest)
  if(s.type !== 'W' && !moreDrop && !waitMate && x.sets.every(z => z.done || z.skip)){   // 0.7.1: the next set is already waiting under the rest timer
    const add = x.uni ? uniPair(failDraft(s) ? s : undefined) : [newSet(failDraft(s) ? 'F' : undefined)]; add.forEach(z => z.auto = true);
    if(atOn(x)) add.forEach(z => { z.r = '1'; z.w = String(r25(+s.w + (exById(x.exId).e === 'dumbbell' ? 2 : 2.5), exById(x.exId).e)); });   // the next single, a step up
    x.sets.push(...add); memTypes(x, add); saveG('act'); }
  cardGlide(xi, () => { renderSession(); restArrive(); }, si); tickRest(); if(typeof restKick === 'function') restKick(); gcNudgeCheck(); if(typeof Social !== 'undefined') Social.ticked(x);   // Gym Coach intelligence: rarely, one quiet hint (a dot on the robot)
  if(SSNEXT) setTimeout(() => { const el = document.querySelector(`#sesBody [data-x="${SSNEXT.xi}"] [data-s="${SSNEXT.si}"]`); if(el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120);
}

// ---------- Leaderboard Attempt (0.7.9.1): switched on in Exercise Settings (gx().lbAtt). Then every leaderboard lift gets a small trophy button above its
// name; pressing it turns the name gold and puts that exercise in attempt mode (x.attempt): each set row is just the weight and a tick, a ticked
// single (reps = 1) that beats your best goes to the leaderboard (boardBest reads ticked singles) with a celebration.
const ICO_TROPHY = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M9 20h6M10 17h4"/></svg>';
const atAvail = x => gOn('lbAtt') && isBoardLift(x.exId) && !isCardio(x.exId);
const atOn = x => atAvail(x) && !!x.attempt;
function atToggle(xi){ const x = active && active.exercises[xi]; if(!x || !atAvail(x)) return;
  if(x.attempt) delete x.attempt; else x.attempt = true; saveG('act'); Phone.haptic(); renderSession(); }
// ---------- Tools wheel (owner, Dec 2026): ONE button top right on a live card holds L | R, Form, Swap, Machine Position, Attachment,
// LB Attempt and Settings. Press it and drag to a slice, let go = pick (L | R and LB Attempt switch at once with Undo; the others open their
// own windows); let go in the centre = nothing. A plain tap opens it too, then tap a slice. Slices never move: one that does not apply is greyed.
// Screen state only (WHEEL), never saved. Taps / drag: js/wire/04-gym.js (shared drag helper). Styles: css/workout.css (.exwheel)
const WHEEL_KEYS = ['uni', 'form', 'swap', 'mach', 'att', 'lb', 'set'];
const WHEEL_IC = { form: ['eye', 1.6], swap: ['swap', 1.6], mach: ['machpos', 1.6], att: ['attach', 1.6], lb: ['trophy', 1.6], set: ['settings', 1.5] };
let WHEEL = null;   // { xi, hot, went, el, cx, cy, k }
function wheelCan(x, k){ const ex = exById(x.exId), card = isCardio(x.exId); if(!ex) return false;
  return k === 'uni' ? !card && (Lat.canPair(x.exId, ex) || !!x.uni) : k === 'swap' ? !card
    : k === 'mach' ? !card && (ex.e === 'machine' || (typeof ATT_BOTH !== 'undefined' && ATT_BOTH.includes(x.exId))) : k === 'att' ? !card && attCan(x.exId)
    : k === 'lb' ? atAvail(x) : true; }
const wheelOn = (x, k) => k === 'uni' ? !!x.uni : k === 'lb' ? atOn(x) : k === 'att' ? !!x.att : false;
const wheelLbl = (x, k) => k === 'uni' ? t(x.uni ? 'whOnS' : 'whOffS') : k === 'form' ? t('formPill') : k === 'swap' ? t('swapPill') : k === 'mach' ? t('whMach')
  : k === 'att' ? (x.att ? attName(x.att) : t('whAtt')) : k === 'lb' ? t('whLb') : t('whSet');
const wheelName = (x, k) => k === 'uni' ? t('whUniN') : k === 'form' ? t('formPill') : k === 'swap' ? t('swapPill') : k === 'mach' ? t('lpMach')
  : k === 'att' ? (x.att ? attName(x.att) : t('lpAttach')) : k === 'lb' ? t('lpAtt') : t('exSettings');
// item 17 (owner, 8 Dec 2026): the middle shows only the slice's title, with Toggle (an on / off slice) or Open under it
const wheelHint = (x, k) => t(k === 'uni' || k === 'lb' ? 'whToggle' : 'whOpenS');
// one-to-one with the owner's approved mock-up (D2 Wheel Live): each slice = a shaded base, a coloured "on" layer (L | R in the theme colour, LB Attempt gold)
// and a lit layer that glows in when the finger is on it (theme colour; Attachment violet; LB Attempt gold). Colours: css/workout.css (.exwheel --ew-*).
// Smoothness: every slice is its own layer (an <svg> per layer inside a <div> per slice), so growing / dimming / glowing is moved by the phone's
// graphics chip (transform + opacity only) instead of redrawing the whole wheel each frame. The gradients sit once in a hidden <svg> (WHEEL_DEFS).
const WHEEL_DEFS = (() => { const gr = (id, r, a, b) => `<radialGradient id="${id}" cx="180" cy="180" r="${r}" gradientUnits="userSpaceOnUse"><stop offset=".35" style="stop-color:var(${a})"/><stop offset="1" style="stop-color:var(${b})"/></radialGradient>`;
  return `<svg class="wdefs" width="0" height="0" aria-hidden="true"><defs>${gr('ewSl', 175, '--ew-sl0', '--ew-sl1')}${gr('ewAct', 185, '--ew-act0', '--ew-act1')}${gr('ewOn', 175, '--ew-on0', '--ew-on1')}${gr('ewAtt', 185, '--ew-att0', '--ew-att1')}${gr('ewGold', 185, '--ew-gold0', '--ew-gold1')}${gr('ewGoldOn', 175, '--ew-goldon0', '--ew-goldon1')}</defs></svg>`; })();
function toolWheelHtml(x){ const N = 7, C = 180, R0 = 62, R1 = 168, pt = (r, a) => (C + r * Math.cos(a)).toFixed(1) + ',' + (C + r * Math.sin(a)).toFixed(1);
  const sl = WHEEL_KEYS.map((k, i) => { const a0 = -Math.PI / 2 - Math.PI / N + i * 2 * Math.PI / N, a1 = a0 + 2 * Math.PI / N, m = (a0 + a1) / 2, rm = (R0 + R1) / 2 + 4;
    const d = `M${pt(R0, a0)}L${pt(R1, a0)}A${R1},${R1} 0 0 1 ${pt(R1, a1)}L${pt(R0, a1)}A${R0},${R0} 0 0 0 ${pt(R0, a0)}Z`, hl = `M${pt(165, a0 + .08)}A165,165 0 0 1 ${pt(165, a1 - .08)}`;
    const lx = C + rm * Math.cos(m), ly = C + rm * Math.sin(m), can = wheelCan(x, k), on = can && wheelOn(x, k), lbl = esc(can ? wheelLbl(x, k) : t('whUnav'));   // a slice that does not apply: "Unavailable", greyed, never grows
    const ic = k === 'uni' ? `<text class="wlr" x="${lx.toFixed(1)}" y="${(ly + 1).toFixed(1)}" text-anchor="middle">L | R</text>`
      : `<g class="wic" transform="translate(${(lx - 13).toFixed(1)},${(ly - 22).toFixed(1)}) scale(1.08)" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[WHEEL_IC[k][0]]}</g>`;
    const tx = `<text class="wt" x="${lx.toFixed(1)}" y="${(ly + 20).toFixed(1)}" text-anchor="middle">${k === 'uni' && can ? esc(t(x.uni ? 'whOnS' : 'whOffS')) : lbl}</text>`;
    const layer = (cls, fill, sw) => `<svg class="wly ${cls}" viewBox="0 0 360 360" aria-hidden="true"><path class="wp" d="${d}" fill="url(#${fill})" stroke-width="${sw}"/><path class="wh" d="${hl}"/>${ic}${tx}</svg>`;
    const onL = k === 'uni' || k === 'att' ? layer('wo', 'ewOn', 5) : k === 'lb' ? layer('wo', 'ewGoldOn', 5) : '';   // item 10: a chosen attachment shows in the theme colour, not grown
    return `<div class="wsl k-${k}${on ? ' on' : ''}${can ? '' : ' na'}" data-wk="${k}" role="menuitem" tabindex="-1" aria-disabled="${!can}" aria-label="${esc(wheelName(x, k))}" style="--wi:${i};--mx:${Math.cos(m).toFixed(3)};--my:${Math.sin(m).toFixed(3)}">${layer('wb', 'ewSl', 5)}${onL}${layer('wa', k === 'att' ? 'ewAtt' : k === 'lb' ? 'ewGold' : 'ewAct', 2)}</div>`; }).join('');
  return `${WHEEL_DEFS}<div class="wdisc"></div>${sl}
    <div class="whub" aria-live="polite"><b id="whName">${esc(t('whPick'))}</b><small id="whHint"></small></div>`; }
function wheelEl(){ let w = $('exWheel'); if(w) return w;
  w = document.createElement('div'); w.id = 'exWheel'; w.className = 'exwheel'; w.hidden = true;
  w.innerHTML = '<div class="ewbg"></div><div class="ewbox" role="menu"></div>'; document.body.appendChild(w); return w; }
// opens over the card, centred on the screen's width, a little below the button; it grows out of the button (transform-origin = the button)
function wheelOpen(xi, btn){ const x = active && active.exercises[xi]; if(!x || !btn) return; const w = wheelEl(), box = w.querySelector('.ewbox');
  clearTimeout(w._tm); box.innerHTML = toolWheelHtml(x);
  const b = btn.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, sz = Math.min(340, vw - 24, vh - 120), left = (vw - sz) / 2, top = Math.max(12, Math.min(b.bottom + 6, vh - sz - 60));
  Object.assign(box.style, { width: sz + 'px', height: sz + 'px', left: left + 'px', top: top + 'px', transformOrigin: `${(b.left + b.width / 2 - left).toFixed(0)}px ${(b.top + b.height / 2 - top).toFixed(0)}px` });
  WHEEL = { xi, hot: null, went: false, cx: left + sz / 2, cy: top + sz / 2, k: sz / 360, btn };
  w.hidden = false; w.classList.remove('open', 'opening'); void w.offsetWidth; w.classList.add('open', 'opening'); btn.classList.add('on');
  clearTimeout(w._op); w._op = setTimeout(() => w.classList.remove('opening'), 520); Phone.haptic(); }
function wheelClose(){ const w = $('exWheel'); if(WHEEL && WHEEL.btn) WHEEL.btn.classList.remove('on'); document.querySelectorAll('#sesBody .exwbtn.on').forEach(b => b.classList.remove('on'));
  WHEEL = null; if(!w || w.hidden) return; w.classList.remove('open', 'opening'); clearTimeout(w._op); clearTimeout(w._tm); w._tm = setTimeout(() => { w.hidden = true; w.querySelectorAll('.wsl.pick').forEach(e => e.classList.remove('pick')); }, caOff() ? 0 : 230); }
// the finger at (px, py): which slice is under it (null in the centre or far outside)
// far = true: past the outer edge still counts (a quick flick that went through a slice and out, owner 2026-12-08); the centre never does
function wheelAt(px, py, far){ if(!WHEEL) return null; const dx = (px - WHEEL.cx) / WHEEL.k, dy = (py - WHEEL.cy) / WHEEL.k, d = Math.hypot(dx, dy);
  if(d < 58 || (d > 230 && !far)) return null; let a = Math.atan2(dy, dx) + Math.PI / 2; if(a < 0) a += 2 * Math.PI; return WHEEL_KEYS[Math.round(a / (2 * Math.PI / 7)) % 7]; }
function wheelHover(k){ if(!WHEEL || k === WHEEL.hot) return; const w = $('exWheel'), x = active && active.exercises[WHEEL.xi]; if(!w || !x) return;
  const g = k && w.querySelector(`.wsl[data-wk="${k}"]`); if(g && g.classList.contains('na')) k = null;
  WHEEL.hot = k; if(k) WHEEL.went = true; w.classList.toggle('hasHot', !!k);
  w.querySelectorAll('.wsl').forEach(e => e.classList.toggle('hot', e.dataset.wk === k));
  $('whName').textContent = !k ? t('whPick') : wheelName(x, k); $('whHint').textContent = k ? wheelHint(x, k) : ''; if(k) Phone.haptic(); }
function wheelAct(k){ if(!WHEEL || !active) return; const xi = WHEEL.xi, x = active.exercises[xi];
  if(x && k && !wheelCan(x, k)) return;   // an Unavailable slice: nothing happens, the wheel stays open
  const pk = k && $('exWheel') && $('exWheel').querySelector(`.wsl[data-wk="${k}"]`); if(pk) pk.classList.add('pick');   // the chosen slice stays lit as the wheel goes
  wheelClose(); if(!x || !k) return;
  Phone.haptic();
  if(k === 'uni'){ const to = !x.uni, flip = v => { makeUni(x, v); uniPrefSet(x.exId, !!x.uni); CV_POP = x.uni ? null : x; saveG('act'); renderSession(); };
    flip(to); toast(t(to ? 'whUniOn' : 'whUniOff'), t('undo'), () => { const y = active && active.exercises[xi]; if(y === x && !!x.uni === to) flip(!to); }, 'sides'); return; }
  if(k === 'lb'){ const to = !x.attempt; atToggle(xi); if(!!x.attempt !== to) return; if(to) wheelShine(xi);
    toast(t(to ? 'whLbOn' : 'whLbOff'), t('undo'), () => { const y = active && active.exercises[xi]; if(y === x && !!x.attempt === to) atToggle(xi); }, 'podium'); return; }
  setTimeout(() => { if(!active || active.exercises[xi] !== x) return;
    if(k === 'form') openDemo(x.exId); else if(k === 'swap') openSwap(xi); else if(k === 'mach') openMachPos(x.exId); else if(k === 'att') openAttach(xi); else if(k === 'set') openExSet(x.exId); }, caOff() ? 0 : 140); }
// the name turns gold with a light sweeping across it (css .exname.shine; once, never on later redraws)
function wheelShine(xi){ const n = document.querySelector(`#sesBody .exc[data-x="${xi}"] .exname`); if(!n || caOff()) return; n.classList.remove('shine'); void n.offsetWidth; n.classList.add('shine');
  n.addEventListener('animationend', () => n.classList.remove('shine'), { once: true }); }
function boardCheer(x, s){
  if(!isBoardLift(x.exId)) return; const kg = loadOf(x.exId, s.w); if(!(kg > 0)) return;
  const prev = boardBest(x.exId, s); if(prev && kg <= prev.kg) return;
  celebrate(); setTimeout(celebrate, 300); setTimeout(celebrate, 650); Phone.vibrate([60, 40, 60, 40, 120]);
  toast(t('atNew', { n: exName(x.exId), kg: fmt(kg) }), undefined, undefined, 'podium');
}

// ---------- supersets: linked exercises share a colour; tick A → straight to B (no rest) → rest (the longest of the group) → back to A ----------
let SSNEXT = null;
const SS_COL = ['#c6f432', '#5ab0ff', '#ffb547', '#ff7ab6', '#9b8cff'];
const ssColor = (list, id) => { const ids = [...new Set(list.map(z => z.ss).filter(Boolean))]; return gymInk(SS_COL[ids.indexOf(id) % SS_COL.length]); };   // label text: darker in Light
function ssNext(xi){ const ex = active.exercises, x = ex[xi]; if(!x.ss) return null;
  for(let j = xi + 1; j < ex.length && ex[j].ss === x.ss; j++){ const k = ex[j].sets.findIndex(z => !z.done && z.type !== 'W' && !z.drop && z.side !== 'R'); if(k >= 0 && !ex[j].ended) return { xi: j, si: k }; }
  return null; }
const ssRest = x => x.ss ? Math.max(...active.exercises.filter(z => z.ss === x.ss).map(z => z.rest || 90)) : x.rest;
// only neighbours stay linked (after a move or a delete)
function normalizeSS(list){ list.forEach((z, i) => { if(z.ss && !((list[i - 1] || {}).ss === z.ss || (list[i + 1] || {}).ss === z.ss)) delete z.ss; }); }
// 0.6.9: supersets are made by dragging — hold an exercise over another for a second and drop (like making a folder on the
// iPhone home screen). Dragging it out of the group unlinks it (normalizeSS after every move).
function ssMerge(list, from, to){ const a = list[from], b = list[to]; if(!a || !b || a === b) return false;
  const id = b.ss || uid(); b.ss = id; list.splice(from, 1); let j = list.indexOf(b); while(list[j + 1] && list[j + 1].ss === id) j++;
  list.splice(j + 1, 0, a); a.ss = id; normalizeSS(list); return true; }
// 0.7.4.2: a plain move (Create a Workout + live workout). Dropped past the top or bottom of the list (out) = taken out of its superset,
// so the first or last exercise of a group can be unlinked too. Tells you when a move unlinked it.
function ssMove(list, from, to, out){ const it = list[from]; if(!it) return; const had = it.ss;
  list.splice(to, 0, list.splice(from, 1)[0]); if(out) delete it.ss; normalizeSS(list); if(had && !it.ss) toast(t('ssOut'), undefined, undefined, 'unlink'); }

// ---------- drop sets: the next row starts lighter (your last drop for this exercise, else ~22% less) ----------
function dropWeight(x, w){
  w = +w || 0; const e = exById(x.exId).e;
  const h = sessions.slice().reverse().flatMap(s => s.exercises.filter(z => z.exId === x.exId)).find(z => z.sets.some(st => st.drop));
  let ratio = .78; if(h){ const j = h.sets.findIndex(st => st.drop), p = h.sets[j - 1]; if(p && +p.w > 0 && +h.sets[j].w > 0) ratio = Math.min(.95, Math.max(.4, +h.sets[j].w / +p.w)); }
  return w > 0 ? String(Math.max(0, r25(w * ratio, e))) : ''; }
// Patch 08 (#34): a drop chain is the rows flagged drop:true under a set. A stage is D (plain) or FD (fd:true = failure drop). Once any stage of the
// chain is FD, a newly added stage starts as FD (later stages only; earlier ones are never rewritten). A new chain (under another set) starts plain.
function chainHasFd(x, j){ for(let k = j; k >= 0 && x.sets[k] && x.sets[k].drop; k--) if(x.sets[k].fd) return true; return false; }
// Patch 08 (#21): a set added after a failure set starts as a failure draft (type F, done stays false, nothing counts until it is ticked)
const failDraft = s => !!s && s.type === 'F';
function addDrop(x, j){ const s = x.sets[j]; Lat.ensurePairs(x); const fd = chainHasFd(x, j);
  if(s.side && s.pr && jointOn(x)){   // a pair: the drop is a lighter PAIR under it, with its own pair id, so no row is ever detached from its mate
    const end = Math.max(...Lat.pairIdx(x, j)), w = dropWeight(x, s.w || (s.done ? s.w : '')), pair = Lat.newPair('D', uid, true); pair.forEach(z => { z.w = w; if(fd) z.fd = true; }); x.sets.splice(end + 1, 0, ...pair); memDrop(x, pair); return; }
  x.sets.splice(j + 1, 0, { ...newSet('D'), drop: true, ...(fd ? { fd: true } : {}), w: dropWeight(x, s.w || (s.done ? s.w : '')), side: s.side }); if(!x.sets[j + 1].side) delete x.sets[j + 1].side; memDrop(x, [x.sets[j + 1]]); }

// ---------- timed holds (dead hang, plank, ...): type the seconds, tap the tick: a 5 s get-ready count, then the hold counts down and a ding says let go ----------
// HOLDRUN = { xi, si, t0, lead, total, rang } (screen state only). Tapping the tick while holding stops early and saves the seconds really held; during the
// get-ready count it cancels. The set is saved through tickSet() like any other, with the time in the reps field.
let HOLDRUN = null;
const holdBox = () => `<div class="holdcd" data-hold role="timer" aria-live="off"><b data-hn>${holdText()}</b><small data-hl>${t(holdLeft().lead ? 'holdReady' : 'holdGo')}</small></div>`;
function holdLeft(){ if(!HOLDRUN) return { lead: false, n: 0, held: 0 }; const e = (Date.now() - HOLDRUN.t0) / 1000;
  return e < HOLDRUN.lead ? { lead: true, n: Math.ceil(HOLDRUN.lead - e), held: 0 } : { lead: false, n: Math.max(0, Math.ceil(HOLDRUN.total - (e - HOLDRUN.lead))), held: Math.min(HOLDRUN.total, e - HOLDRUN.lead) }; }
const holdText = () => { const l = holdLeft(), n = l.n; return l.lead ? String(n) : n >= 60 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : String(n); };
function holdStart(x, xi, si){ const s = x.sets[si], secs = Math.floor(+s.r); if(!(secs >= 1)) return;
  Phone.unlockAudio(); HOLDRUN = { xi, si, t0: Date.now(), lead: 5, total: secs, rang: false }; Phone.haptic(); renderSession(); }
function holdStop(){ if(!HOLDRUN) return; const h = HOLDRUN, l = holdLeft(); HOLDRUN = null;
  if(l.lead || l.held < 1){ renderSession(); return; }   // cancelled before the hold began (or under a second): nothing saved
  holdDone(h, Math.floor(l.held)); }
function holdDone(h, secs){ const x = active && active.exercises[h.xi], s = x && x.sets[h.si]; HOLDRUN = null; if(!s || s.done){ renderSession(); return; }
  s.r = String(Math.max(1, secs)); renderSession(); const row = document.querySelector(`#sesBody .exc[data-x="${h.xi}"] .setrow[data-s="${h.si}"]`); if(row) tickSet(x, s, row, h.xi, h.si, true); }
function tickHold(){ if(!HOLDRUN) return; if(!active){ HOLDRUN = null; return; } const l = holdLeft(), el = document.querySelector('#sesBody [data-hn]');
  if(!l.lead && l.n <= 0 && !HOLDRUN.rang){ HOLDRUN.rang = true; if(gOn('sound')) Phone.sound('bell'); Phone.vibrate([300, 120, 300]); return holdDone(HOLDRUN, HOLDRUN.total); }
  if(el){ const t0 = holdText(); if(el.textContent !== t0) el.textContent = t0; const sm = document.querySelector('#sesBody [data-hl]'); if(sm){ const k = t(l.lead ? 'holdReady' : 'holdGo'); if(sm.textContent !== k) sm.textContent = k; } } }
function tickRest(){
  if(!REST) return; const left = REST.end - Date.now();
  if(left <= 0 && !REST.rang){ REST.rang = true; if(typeof WorkoutLog !== 'undefined') WorkoutLog.rest('ring', 0, REST.end); if(gOn('sound')) Phone.sound('bell'); Phone.vibrate([300, 120, 300]); if(!$('ovSession').classList.contains('open')) toast(t('restDone'), undefined, undefined, 'timer');
    restClose('done', () => { if(REST && REST.rang){ const r0 = REST; REST = null; if(active && $('ovSession').classList.contains('open')){ renderSession(); snapNext(r0.xi, r0.si); } }
      else if(REST && active) renderSession(); }); }   // +15 s tapped during the send-off: the timer comes back whole
}
// owner 2026-12-15: the rest timer leaves with a send-off. Finished: the outline flashes rest blue once, then the box sinks a touch and fades as it folds away.
// Skipped: it slips off to the right and fades as it folds. Reduce Motion: it just folds. `then` runs once it is gone (the box is never tapped while leaving).
function restClose(kind, then){
  const w = $('rbWrap'), k = w && w.querySelector('.rbk'); if(!k){ then(); return; }
  k.style.pointerEvents = 'none';
  if(caOff()){ w.classList.add('fold'); setTimeout(then, 360); return; }
  const E = 'cubic-bezier(.32,0,.12,1)', done = kind === 'done', wait = done ? 520 : 0, out = done ? 420 : 300;
  if(done){ const f = k.querySelector('.rbflash'); if(f) f.animate([{ opacity: 0 }, { opacity: 1, offset: .22 }, { opacity: 0 }], { duration: 760, easing: 'ease-out' }); }
  k.animate(done ? [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.94)', opacity: 0 }] : [{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(28%)', opacity: 0 }],
    { duration: out, delay: wait, easing: done ? E : 'cubic-bezier(.55,0,.85,.35)', fill: 'forwards' });
  setTimeout(() => w.classList.add('fold'), wait + out * .35);
  setTimeout(then, wait + out + 40); }

function restAdjust(v){ if(!REST) return; if(v === 'skip'){ const r0 = REST; REST = null; if(typeof WorkoutLog !== 'undefined') WorkoutLog.rest('skip'); autoEndMark(0); restClose('skip', () => { if(!active) return; renderSession(); snapNext(r0.xi, r0.si); }); return; }
  REST.end = Math.max(Date.now() + 1000, REST.end + +v * 1000); REST.total = Math.max(REST.total, Math.round((REST.end - Date.now()) / 1000)); REST.rang = false; if(typeof WorkoutLog !== 'undefined') WorkoutLog.rest('add', +v, REST.end); autoEndMark(REST.end); tickRest(); }
// 0.7.4.2 auto-end: saved with the workout, so it also works out right after the app was closed. idleFrom = when the last rest ends or
// was skipped (or the last set, with no rest); a new set, a rest change or Resume starts the wait again.
function autoEndMark(t){ if(!active) return; active.idleFrom = Math.max(Date.now(), t || 0); delete active.askedAt; saveG('act'); }   // the bracket updates itself every frame

// The exercise picker (openExPick, pkFit, pkHave …) lives in js/expick.js (V27).

// ---------- exercise details: muscles %, form, common mistakes ----------
// reps and sets they really do on this exercise (GymIntel.mine), else its general default; sets null = not known, or they picked an Intensity themselves (that wins)
function exMine(id){ const m = typeof GymIntel !== 'undefined' && GymIntel.mine ? GymIntel.mine(id) : { reps: defReps(exById(id).rest), sets: null }; return ['low', 'mid', 'high'].includes(profile.gymStyle) ? { ...m, sets: null } : m; }
// the rest timer of a new exercise card: what they really take on it, or on lifts of that size (AthleteStyle.timer, 24 Dec 2026); too little known = the exercise's own
// default. Only new cards: a rest saved in a workout, or changed by the user, stays theirs
function exRest(id){ let s = null; try{ s = typeof AthleteStyle !== 'undefined' ? AthleteStyle.timer(id) : null; }catch(e){} return s || exById(id).rest; }
function addToSession(id){ const x = { exId: id, reps: isCardio(id) ? '20' : exMine(id).reps, rest: exRest(id), sets: [newSet()] }; cvInit(x); if(wantUni(id)) makeUni(x, true);
  active.exercises.push(x); memTypes(x, x.sets); attInit(x); active.cur = active.exercises.length - 1; saveG('act'); renderSession();
  const i = active.exercises.length - 1; setTimeout(() => { showCard(document.querySelector(`.exc[data-x="${i}"]`)); }, 60); }

// unilateral exercises: L and R sets in pairs; rest starts after the R side
const UNI_RE = /single|one[- ]?arm|one[- ]?leg|1[- ]arm|unilateral|bulgarian|split squat|lunge|step[- ]?up|pistol|concentration|kickback|suitcase/i;
const isUni = id => { const ex = exById(id); return !!ex && !isCardio(id) && (typeof ex.uni === 'boolean' && Array.isArray(ex.mus) ? ex.uni : Lat.info(id) ? Lat.defaultPaired(id, ex) : UNI_RE.test(ex.en || '')); };   // built-ins: the reviewed table (js/data/gym-lat.js); custom: what its creator chose
const uniPair = s => Lat.newPair(s && s.type, uid);
// #12 (Patch 07): the L | R pill is remembered per exercise: settings.uniPref[exId] = true / false, written only when the user taps the pill. A new card for
// that exercise starts with that choice; no choice yet = the built-in default (isUni). Device only, additive; L | R is always offered in the
// card's tools wheel (the old pill switch gOn 'uniPill' no longer applies). Only the layout of NEW sets follows it;
// finished sets and past workouts are never rewritten.
const uniPrefGet = id => { const v = settings.uniPref && settings.uniPref[id]; return typeof v === 'boolean' ? v : undefined; };
function uniPrefSet(id, v){ if(!id) return; if(!settings.uniPref || typeof settings.uniPref !== 'object') settings.uniPref = {}; settings.uniPref[id] = !!v; Store.save('settings', settings); }
const wantUni = id => { const v = uniPrefGet(id), ex = exById(id); if(v === undefined || isCardio(id) || !ex) return isUni(id); return v ? (Lat.canPair(id, ex) || isUni(id)) : false; };
// one-tap finishing for THIS exercise: an explicit choice (this exercise's own, else the general one, true OR false) always wins; otherwise the card's own snapshot
// from when it was made (x.jt, new work = on); a workout already running from before this update has no snapshot and keeps the old default (off)
function uniExplicit(id){ const o = gxOwn(id); if(o && o.uniBoth != null) return !!o.uniBoth; const v = gx().uniBoth; return v === undefined || v === null ? undefined : !!v; }
const jointOn = x => !!x.uni && (uniExplicit(x.exId) !== undefined ? uniExplicit(x.exId) : x.jt === true);
// owner 8 Dec 2026 (item 11): switching L | R after finished sets keeps a running rest timer UNDER the set it belongs to (with both sides: under the R row)
function makeUni(x, on){ const xi = typeof active !== 'undefined' && active ? active.exercises.indexOf(x) : -1, rs = typeof REST !== 'undefined' && REST && REST.xi === xi && xi >= 0 ? x.sets[REST.si] : null;
  const ids = rs ? [rs.id, rs.side ? (x.sets[Lat.mate(x, REST.si)] || {}).id : null].filter(Boolean) : null;
  Lat.makeUni(x, on, uid); if(on && x.jt === undefined) x.jt = true;
  if(ids){ const j = x.sets.findIndex(z => ids.includes(z.id)); if(j >= 0){ const m = x.sets[j].side ? Lat.mate(x, j) : -1; REST.si = Math.max(j, m); } } }
// the load convention of a new exercise card (old cards have none and keep the meaning they always had)
function cvInit(x){ if(!isCardio(x.exId)){ const c = Lat.defaultCv(x.exId, exById(x.exId)); if(c) x.cv = c; else delete x.cv; } else delete x.cv; return x; }

// ---------- Swap (canvas Gym.dc.html): frosted bottom sheet, every exercise ranked by how alike its muscle use is ----------
function swapMatch(a, b){ let d = 0, na = 0, nb = 0; new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => { const x = a[k] || 0, y = b[k] || 0; d += x * y; na += x * x; nb += y * y; });
  return na && nb ? d / Math.sqrt(na * nb) : 0; }
function openSwap(xi){
  const x = active.exercises[xi], ex = exById(x.exId); SW = { xi, q: '' };
  $('swTitle').innerHTML = svgIcon('swap', 22, 1.9) + '<span>' + esc(t('swTitleT')) + '</span>';   // pop-up redesign: the title is always Swap Exercise with the swap icon
  $('swSearch').value = ''; $('swClr').classList.add('hide'); drawSwap(); open('ovSwap'); $('swList').scrollTop = 0; swFit();
}
// the window follows the visible screen, so the search bar rides above the keyboard (same idea as the exercise menu)
function swFit(){ const ov = $('ovSwap'), vv = window.visualViewport; if(!vv || !ov.classList.contains('open')) return;
  ov.style.setProperty('--swvh', vv.height + 'px'); ov.style.setProperty('--swvt', vv.offsetTop + 'px'); ov.classList.toggle('kb', vv.height < innerHeight * .8); }
// one tile: the same look as the exercise menu's cards, with how close it is to the exercise being swapped in the top right corner
function swTile(a, m, i, top, same){
  const hi = Object.entries(a.mu || {}).sort((p, q) => q[1] - p[1])[0], nm = exName(a);
  return `<div class="swcell" data-ex="${a.id}" role="button" tabindex="0" aria-label="${esc(t('swapT', { n: nm }))}" style="--i:${Math.min(i, 9)}"><div class="pkcard swcard">`
    + `<div class="pkctop"><span class="pkeq"><span>${esc(exTitle(EL(a.e)))}</span>${eqIcon(a.e, 14)}</span></div>`
    + `<div class="pkart" aria-hidden="true">${pkArt(a)}</div>`
    + `<div class="pkcbot"><span class="pkname">${esc(nm)}</span>${same ? `<span class="pksame">${esc(t('exSame', { n: exTitle(same) }))}</span>` : ''}${hi ? `<span class="pkuse">${esc(ML(hi[0]))} ${Math.round(hi[1])}%</span>` : ''}</div></div>`
    + `<span class="swpill${top ? ' top' : ''}">${esc(t('swMatch', { p: m }))}</span></div>`;   // the bubble is its own piece, hanging off the tile's top right corner
}
function drawSwap(){
  const x = active.exercises[SW.xi], ex = exById(x.exId), mu = ex.mu || {}, q = (SW.q || '').trim(), cardio = isCardio(ex.id);
  const pool = EX().filter(a => a.id !== ex.id && isCardio(a.id) === cardio);
  const score = a => Math.round(swapMatch(mu, a.mu || {}) * 100);
  // Engines 1.0 fix 3: an exercise that loads a hurt muscle is swapped for one that spares it: compared by its OTHER muscles, nothing that loads the hurt
  // one; when nothing is close, the muscles today's workout still misses. A search still finds every exercise.
  const av = cardio ? null : AthleteGuard.avoid(), risk = av && av(ex.id), G = RecoveryCore.GROUP, rest = risk ? Object.fromEntries(Object.entries(mu).filter(([h]) => !(G[h] === risk.group && (!risk.head || h === risk.head)))) : mu;
  let alts; const same = {};
  if(q){ const r = ExSearch.query(q, { list: pool, lang, sessions }); r.items.forEach(i => { if(i.same) same[i.id] = i.same; }); alts = r.items.map(i => i.x).filter(Boolean).slice(0, 40).map(a => ({ a, m: score(a) })); }   // any exercise, best name match first
  else { const fit = a => Math.round(swapMatch(rest, a.mu || {}) * 100);
    alts = pool.filter(a => !(av && av(a.id))).map(a => ({ a, m: score(a), k: risk ? fit(a) : score(a) })).filter(z => z.k >= 40).sort((p, q2) => q2.k - p.k || (exHistory(q2.a.id).length - exHistory(p.a.id).length)).slice(0, 24);
    if(risk && !alts.length) alts = [...new Set(nextSuggestions().flatMap(z => z.ex))].map(a => ({ a, m: score(a) })); }
  $('swSub').textContent = q ? t('swSearchSub') : risk ? t('swHurt', { m: recNames([risk]) }) : '';   // item 19: no line under Swap's title unless searching
  $('swList').innerHTML = alts.length ? `<div class="pkgrid">${alts.map(({ a, m }, i) => swTile(a, m, i, !q && i < 2, same[a.id])).join('')}</div>` : `<div class="pkempty"><b>${esc(t('pkNoMatch'))}</b>${esc(t('pkNoMatchSub'))}</div>`;
}

// ---------- what next? muscles you haven't hit yet (free) + Gemini ----------
// sets per muscle, always through the one counter (RecoveryCore.countSets): hitsFrom = per head (direct = only the sets where it does most of the work,
// for "is it covered yet"), groupSets = per muscle group
const setsOf = (list, undone) => RecoveryCore.countSets(list, exById, { attMu: attShift, undone });
function hitsFrom(list, includeUndone, direct){ return setsOf(list, includeUndone)[direct ? 'direct' : 'heads']; }
function groupSets(list){ return setsOf(list).groups; }

function openNext(){
  const list = nextSuggestions();
  $('nxBody').innerHTML = (list.length ? list.map(x => `<div class="nxrow"><b>${esc(ML(x.h))}</b> <small class="rmeta">${t('nxWhy', { a: Math.round(x.s * 10) / 10, b: Math.round(x.w * 10) / 10 })}</small>${exTiles(x.ex, x.h)}</div>`).join('') : `<p class="hint">${t('nxNone')}</p>`) +
    (AI.hasKey() ? `<div class="actions"><button class="btn" id="nxAI">${t('nxAI')} ${AI.badge()}</button></div><div id="nxAIOut"></div>` : `<p class="hint">${t('nxNoKey')}</p>`);
  open('ovNext');
}

// ---------- progress ----------
function strengthChange(exId){
  const h = exHistory(exId); if(!h.length) return null;
  const now = Date.now(), d = s => (now - new Date(s.start)) / 864e5;
  const recent = h.filter(x => d(x) <= 28), prev = h.filter(x => d(x) > 28 && d(x) <= 56);
  const best = a => a.length ? Math.max(...a.map(x => x.e1)) : null;
  const r = best(recent), p = best(prev), first = h[0].e1, all = best(h);
  return { h, best: all, pct: r && p ? (r / p - 1) * 100 : null, since: r && h.length > 1 ? (r / first - 1) * 100 : null };
}

// confetti: plain coloured dots, squares and bars from the theme (no emoji)
const CONF_COL = ['var(--t-accent)', 'var(--t-rest)', 'var(--t-warm)', 'var(--t-done)', 'var(--t-drop)'];
function celebrate(){
  const b = $('burst'); for(let i = 0; i < 18; i++){ const s = document.createElement('span'); s.className = 'cf cf' + (i % 3); s.style.background = CONF_COL[i % CONF_COL.length];
    s.style.left = '50%'; s.style.top = '45%'; s.style.setProperty('--dx', `${(Math.random() - .5) * 360}px`); s.style.setProperty('--dy', `${(Math.random() - .7) * 420}px`); s.style.setProperty('--rot', `${(Math.random() - .5) * 120}deg`);
    b.appendChild(s); setTimeout(() => s.remove(), 1300); }
  Phone.vibrate([40, 30, 60]);
}

// ---------- recovery: RECOVERY+ (js/recovery-plus.js) owns the maths. These older names stay for their callers and read from it. ----------
// The sleep multiplier (sleepFactor / watchSleepHours) is retired: sleep never changes muscle hours (RECOVERY+ › sleep context instead),
// and the AI's hours (ses.recov) are kept only as old saved data: they no longer change any estimate.
const exRec = id => { const x = exById(id); return x && x.m === 'other' && !(x.mu && Object.keys(x.mu).length) ? null : x; };
function headLoads(ses){ const idx = RecoveryCore.indexHistory(sessions, exRec, loadOf), r = RecoveryCore.sessionHeadLoads(ses, idx, exRec, loadOf, attShift), out = {};
  Object.entries(r.heads).forEach(([h, v]) => { out[h] = v.load; }); return out; }
// hours until each trained group of ONE workout is ready again (saved with the workout as ses.recovEst; a record of that day, not a live clock)
function estimateRecovery(ses){ const L = headLoads(ses), g = {};
  Object.entries(L).forEach(([h, l]) => { if(l < .5) return; const A = Math.min(1, l / 6), T = RecoveryCore.headHours(h, l), gr = RecoveryCore.GROUP[h];
    if(gr) g[gr] = Math.max(g[gr] || 0, A > .2 ? Math.round(T * (1 - .2 / A)) : 0); }); return g; }
// residual fatigue per head (0–1) at a moment, from finished workouts only
function headFatigue(atTs){ const r = RecoveryPlus.compute(); return Object.fromEntries(RecoveryCore.HEADS21.map(h => [h, r.tr.fatigueAt(h, atTs)])); }
// what made this workout hard, from your own history (no maths of its own: volume, minutes and top weights as saved)
function recFacts(ses){
  const prev = sessions.filter(s => s.id !== ses.id && String(s.start) < String(ses.start)).slice(-10), avg = k => prev.length ? prev.reduce((a, s) => a + (+s[k] || 0), 0) / prev.length : 0;
  const top = x => Math.max(0, ...x.sets.filter(isMainSet).map(st => loadOf(x.exId, +st.w || 0)));
  let up = 0; ses.exercises.forEach(x => { const last = [...prev].reverse().map(s => s.exercises.find(y => y.exId === x.exId)).find(Boolean); if(last && top(x) > top(last) * 1.04) up++; });
  const fail = ses.exercises.reduce((a, x) => a + x.sets.filter(st => st.type === 'F' || st.type === 'D').length, 0), av = avg('vol'), am = avg('mins');
  return [`duration ${ses.mins} min${am ? ` (your usual: ${Math.round(am)} min)` : ''}`, `total volume ${Math.round(ses.vol)} kg${av ? ` (your usual: ${Math.round(av)} kg)` : ''}`,
    `exercises where the weight went up clearly since last time: ${up}`, `weight records: ${(ses.prs || []).filter(p => p.kind === 'w').length}`, `sets to failure or drop sets: ${fail}`].join('; ');
}
// Refinements #8: the coach's line is 1-2 short sentences; anything longer than two lines on a small iPhone is cut to its first sentence, or dropped
function recNoteFit(s){ s = String(s || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F]/gu, '').replace(/\s+/g, ' ').trim(); if(!s) return '';
  if(s.length > 85){ const m = s.match(/^.*?[.!;](\s|$)/); s = m ? m[0].trim() : ''; }
  return s.length > 85 ? '' : s; }
async function aiRecovery(ses){
  const est = ses.recovEst || estimateRecovery(ses), groups = Object.keys(est); if(!groups.length) return null;
  const lines = ses.exercises.map(x => { const ex = exById(x.exId); return `${ex.name || ex.id} [${Object.entries(ex.mu || {}).map(([h, v]) => `${h} ${v}%`).join(', ')}]: ` +
    x.sets.map(s => `${s.w || 0}kg×${s.r || 0}${s.type === 'F' ? ' (to failure)' : s.type === 'D' ? ' (drop set)' : s.type === 'W' ? ' (warm-up)' : ''}`).join(', '); }).join('\n');
  // RECOVERY+: the hours below are the app's final estimate. The AI only explains them in one short line; it never sets hours.
  const prompt = `You are an experienced strength coach talking to the lifter right after this workout.
The app's recovery estimate (final, hours until each muscle group can be trained hard again): ${JSON.stringify(est)}. Do not change these numbers.
Facts about this workout: ${recFacts(ses)}.
Workout:
${lines}
Return ONLY JSON: {"note":"..."}.
"note": in ${lang === 'el' ? 'Greek' : 'English'}, one or two very short sentences, at most 12 words, under 75 characters in total.
Say how many hours the most worked muscles need, using exactly the hours above (in hours, never days), and why, from the facts (heavier than last time, a lot of volume, a long session, sets to failure). No emoji. Never call it medical advice.`;
  const d = await gemini(prompt, null, null, null, { quiet: true }); if(!d || !d.note) return null;
  return { hours: est, note: recNoteFit(d.note) };
}

function groupReadiness(atTs){
  const f = headFatigue(atTs), out = {};
  RecoveryCore.GROUPS10.forEach(g => { out[g] = Math.min(...RecoveryCore.HEADS21.filter(h => RecoveryCore.GROUP[h] === g).map(h => 1 - (f[h] || 0))); });
  return out;
}
// ONE source for the state of every group: RECOVERY+. Same shape as before ({ h, st, col, p }) plus st 'unk' (no workout history: unknown, never "ready")
// and heads (the heads that are not ready). > 24 h left = low (Needs Rest) · 1–24 h = mid (Recovering) · 0 = ok (Ready).
let _recMapAt = 0, _recMapV = null;
function recMapNow(){ if(!_recMapV || Date.now() - _recMapAt > 30000){ _recMapV = recMap(); _recMapAt = Date.now(); } return _recMapV; }
// RECOVERY+: the sore-muscle state of one exercise from ITS OWN significant heads (a biceps curl never makes a triceps pushdown look sore)
function exSore(exId){ const mu = RecoveryCore.muOf(exById(exId)); if(!mu) return null; const r = RecoveryPlus.compute();
  const hs = Object.entries(mu).filter(([, pc]) => pc >= RecoveryCore.CFG.significant).map(([h]) => h).filter(h => r.tr.heads[h].state === 'recovering' || r.tr.heads[h].state === 'needs_rest');
  if(!hs.length) return null; hs.sort((a, b) => r.tr.heads[b].hours - r.tr.heads[a].hours); const v = r.tr.heads[hs[0]];
  return { h: v.hours, st: RecoveryCore.legacySt(v.state), p: v.p, head: hs[0], heads: hs }; }
const recStateH = h => h > 24 ? 'low' : h > 0 ? 'mid' : 'ok';
function recMap(){ return RecoveryPlus.legacyMap(); }
// 0.7.7: a smooth gradient instead of stages: green (ready) → yellow (24 h left) → red (3 days or more left). The label still follows recStateH.
const recMix = (a, b, p) => `color-mix(in srgb, ${b} ${Math.round(Math.max(0, Math.min(1, p)) * 100)}%, ${a})`;
const recColor = h => h <= 0 ? REC_COL.ok : h <= 24 ? recMix(REC_COL.ok, REC_COL.mid, h / 24) : recMix(REC_COL.mid, REC_COL.low, (h - 24) / 48);
const recFill = m => Object.fromEntries(Object.entries(m).filter(([, v]) => v.col).map(([g, v]) => [g, v.col])), recLows = m => new Set(Object.entries(m).filter(([, v]) => v.st === 'low').map(([g]) => g));
// head colours for the RECOVERY+ figure: each head by its own hours; unknown heads get none (neutral graphite)
// Dark mode only: the figure's green / orange / red are softened toward the dark background (they were too bright against it); Light mode is unchanged
// green stays softened a little less than before (.30, was .42); orange and red are barely softened so they read bright against the dark body
const recDim = (c, h) => document.documentElement.getAttribute('data-theme') === 'dark' ? recMix(c, '#2a2f33', h <= 0 ? .30 : h <= 24 ? .30 - .24 * (h / 24) : Math.max(0, .06 - .06 * ((h - 24) / 48))) : c;
function recHeadColors(tr){ const out = {}; RecoveryCore.HEADS21.forEach(h => { const v = tr.heads[h]; if(v.state !== 'unknown') out[h] = recDim(recColor(v.hours), v.hours); }); return injColors(out); }   // + the coach's muscle marks


// Today's gym card lines (RECOVERY+): tomorrow's planned workout judged by its own exercises' heads, and a rest-day note. Advice only.
function recoveryWarnings(){
  const out = [], tk = todayKey(), tm = addDays(tk, 1), r = RecoveryPlus.compute();
  if(r.next && r.next.date === tm && r.nextA && r.nextA.assessment === 'consider_adjustment' && r.next.name){
    out.push(t('recWarnNext', { w: r.next.name, t: fmtClock(r.next.time), m: recHeadList(r.nextA.limiting.slice(0, 2)) })); }
  const di = dayInfo(tk);
  if(di.type === 'rest'){ const bad = RecoveryCore.GROUPS10.filter(g => ['recovering', 'needs_rest'].includes(r.tr.groups[g].state)); if(bad.length) out.push(t('recRestDay', { m: bad.map(g => ML(g)).join(', ') })); }
  return out;
}
const recHeadList = hs => hs.map(h => ML(h)).join(', ');

// ---------- RECOVERY+ page (#gRecV, route gym-rec): the layout is described at renderRecovery() below ----------
// Ready muscles are green on the body; unknown stays graphite, never green.
const recSex = () => profile && profile.sex === 'f' ? 'f' : 'm';
function recFigLabel(r){ const not = RecoveryCore.GROUPS10.filter(g => ['recovering', 'needs_rest'].includes(r.tr.groups[g].state));
  return t('recFigAria', { m: not.length ? not.map(g => ML(g)).join(', ') : t('recNoneShort') }); }
// food context for older callers: the structured RECOVERY+ nutrition result (missing / partial logs = unknown, never "low")
function recFoodVerdict(){ return RecoveryPlus.compute().nutr; }
function recFoodLine(){ return ''; }   // replaced by the one RECOVERY+ insight (renderRecovery)
const REC_CONF = c => t({ low: 'recCLow', moderate: 'recCMod', high: 'recCHigh' }[c] || 'recUnknown');
const recName = (g, v) => { const all = RecoveryCore.HEADS21.filter(h => RecoveryCore.GROUP[h] === g); return v.heads.length && v.heads.length < all.length ? `${ML(g)} · ${v.heads.map(h => ML(h)).join(', ')}` : ML(g); };
const recWhen = d => { const n = daysUntil(d); return n === 0 ? t('recDayToday') : n === 1 ? t('recDayTomorrow') : t('wdFull').split(' ')[new Date(d + 'T12:00:00').getDay()]; };
// The next planned workout (Week Planner): [icon] Template Name · Tomorrow, a short verdict on the right;
// the full sentence of advice is in the "?" window (the Recovery+ help window). Tick = ready, amber = close to ready (go lighter, no PRs),
// red = not recovered (pick other muscles). Suggestions only, nothing in the plan changes.
function recNextInfo(r){
  const tr = r.tr, nx = r.next, a = r.nextA, hist = tr.evidence.sessionsTotal;
  if(!nx) return null;   // no workout added in the Week Planner = nothing
  const names = hs => hs.map(h => ML(h)).join(', ');
  let ico = 'info', msg = t('recAsNoHistory');
  if(hist){
    const hasList = a && a.perExercise && a.perExercise.length, det = hasList ? (a.limitingDetail || []) : [];
    if(hasList){   // a saved template: its own muscles are checked
      const red = det.filter(x => x.state === 'needs_rest').map(x => x.h), amber = det.filter(x => x.state === 'recovering').map(x => x.h);
      if(red.length){ ico = 'bad'; msg = t('recAsRed', { m: names(red.slice(0, 3)) }); }
      else if(amber.length || (a.limiting || []).length){ ico = 'warn'; msg = t('recAsAmber', { m: names((amber.length ? amber : a.limiting).slice(0, 3)) }); }
      else { ico = 'check'; msg = t('recAsProceed'); }
    }
  }
  const lowHist = hist > 0 && (hist < 3 || tr.evidence.recent14 === 0) ? ` ${t('recLimited')}` : '';
  return { ico, msg: msg + lowHist, name: nx.name, when: recWhen(nx.date) };
}
// ---------- RECOVERY+ shared bits (state words, colours, hours, the body figure); the page itself is below (owner 21 Dec 2026) ----------
// Pinned title + tab bar (css); the "?" button opens the Recovery+ help window (#ovRecHelp) with the food / sleep switches.
const REC_K = s => s === 'needs_rest' ? 'low' : s === 'recovering' ? 'mid' : s === 'ready' ? 'ok' : 'unk';
const REC_VAR = { ok: 'var(--rx-ok)', mid: 'var(--rx-mid)', low: 'var(--rx-low)' };
const recTC = s => String(s).replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase());
const recLoc = () => lang === 'el' ? 'el-GR' : 'en-GB';
// state colours for the page's body (theme vars, so Light / Dark follow the theme) + the coach's muscle marks on top
function recStateColors(tr){ const out = {}; RecoveryCore.HEADS21.forEach(h => { const k = REC_K(tr.heads[h].state); if(k !== 'unk') out[h] = REC_VAR[k]; }); return injColors(out); }
let REC_T = 0, REC_SEL = null, REC_SIG = '';   // REC_SEL: the muscle whose window is open (it breathes on the body)
const recLastEnd = hs => Math.max(0, ...hs.flatMap(h => ((RecoveryPlus.compute().tr.heads[h] || {}).contrib || []).map(c => +new Date(c.end) || 0)));
function recAgo(ms){ if(!ms) return ''; const h = (Date.now() - ms) / 36e5;
  return h < 1 ? t('recAgoNow') : h < 24 ? t('recAgoH', { n: Math.round(h) }) : h < 48 ? t('recAgoD1') : t('recAgoD', { n: Math.round(h / 24) }); }
// "Ready Fri Afternoon" (the part of the day, not an exact hour: estimates are never that exact) + "in about 2 days"
function recReadyWhen(hours){
  const d = new Date(Date.now() + hours * 36e5), noon = x => new Date(x).setHours(12, 0, 0, 0);
  let hr = d.getHours(), dd = Math.round((noon(d) - noon(Date.now())) / 864e5); if(hr < 5){ dd--; hr = 24; }   // 2 am belongs to the night before
  const part = hr < 12 ? 'Morning' : hr < 17 ? 'Afternoon' : hr < 21 ? 'Evening' : 'Night';
  if(dd <= 0 && hr >= 17) return t('recTonight');
  const day = dd <= 0 ? t('recDayToday') : dd === 1 ? t('recDayTomorrow') : new Date(Date.now() + dd * 864e5).toLocaleDateString(recLoc(), { weekday: 'short' }).replace('.', '');
  return t('recReadyAt', { d: recTC(day), p: t({ Morning: 'recPartMorning', Afternoon: 'recPartAfternoon', Evening: 'recPartEvening', Night: 'recPartNight' }[part]) }); }
// the short form for the Last Trained box: "2 h ago", "1 day", "3 days"
function recAgoShort(ms){ if(!ms) return ''; const h = (Date.now() - ms) / 36e5; return h < 24 ? recAgo(ms) : h < 48 ? t('recAgoSD1') : t('recAgoSD', { n: Math.round(h / 24) }); }
// how far through its rest a head is: time since its last hard sets ÷ (that + the hours left)
function recPct(h){ const tr = RecoveryPlus.compute().tr, x = tr.heads[h]; if(!x || x.state === 'ready') return 100; if(x.state === 'unknown') return 0;
  const end = recLastEnd([h]), el = end ? Math.max(0, (Date.now() - end) / 36e5) : 0; return Math.max(1, Math.min(99, Math.round(100 * el / Math.max(1, el + x.hours)))); }
// the page body: front and back side by side across the whole card, at one scale (each side's share of the width = its drawing's width)
function recFigure(r){ r = r || RecoveryPlus.compute(); return ['front', 'back'].map(v => `<span style="flex:${RA_DATA[raSex(recSex())][v[0]].box[2]} 1 0">${recFigSide(r.tr, v)}</span>`).join(''); }
function recFigSide(tr, view){ const P = 'rec' + view[0];
  // recovering / needs-rest muscles get a soft glow of their own colour: a blurred copy drawn UNDER the muscles (it shows only in the seams
  // and around the edge, never over a neighbour); an SVG filter, no CSS filter on paths
  const s = recoveryAnatomySVG({ sex: recSex(), view, colorsByHead: recStateColors(tr), idPrefix: P, maxWidth: 400 }), glow = [];
  s.replace(/<path d="([^"]+)" fill="([^"]+)" data-h="([a-z_]+)"\/>/g, (m, d, f, h) => { const k = REC_K((tr.heads[h] || {}).state); if(k === 'mid' || k === 'low') glow.push(`<path d="${d}" fill="${f}"/>`); return m; });
  return !glow.length ? s : s.replace('<defs>', `<defs><filter id="${P}glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>`)
    .replace('<g stroke="none">', `<g filter="url(#${P}glow)" opacity=".75" aria-hidden="true">${glow.join('')}</g><g stroke="none">`); }
// the open muscle breathes gently on the body: a see-through copy of its paths fades in and out (css .rxsel; still with reduced motion)
function recSelPaint(){ const svgs = document.querySelectorAll('#recFig svg'); if(!svgs.length) return; document.querySelectorAll('#recFig .rxsel').forEach(e => e.remove()); if(!REC_SEL) return;
  const tr = RecoveryPlus.compute().tr, v = tr.groups[REC_SEL], hs = new Set(v && v.heads.length ? v.heads : (v ? v.all : [])), D = RA_DATA[raSex(recSex())];
  ['f', 'b'].forEach((f, i) => { const d = D[f].p.filter(([id]) => hs.has(id)).map(([, p]) => p); if(!d.length || !svgs[i]) return;
  svgs[i].insertAdjacentHTML('beforeend', `<g class="rxsel" aria-hidden="true">${d.map(p => `<path d="${p}"/>`).join('')}</g>`); }); }
// ---------- RECOVERY+ page, owner 21 Dec 2026 (mock-up mockups/recovery-score): three cards, the page scrolls ----------
// 1 Recovery Insights: one score out of 100 from Muscle Recovery 40 (key tl; called Training Load until 22 Dec, renamed with the owner) · Sleep 35 · Food 25 (a ring, a piece per part, the earned part fills). Until 21 Dec
//   2026 it was Sleep 50 · Food 35 · Muscle Rest 15; changed with the owner after the studies in docs/engines-v1/PLAN.md section 2 and 3.
// 2 Workout Readiness: the saved workout that has recovered best.
// 3 The body, big (front and back side by side, as wide as the card): a plain card, no title; tap a muscle → its window (zoomed muscle, rest time, Strained / Injured).
// Windows: #ovRecIns (score details), #ovRecWk (every saved workout), #ovRecMu (one muscle); one opened from another slides inside it (open()).
// Display only: nothing here writes workouts, plans, targets or logs. Sleep and food never change muscle colours or hours. A part with no data
// (no sleep source yet, yesterday not logged) or switched off in the "?" window is left out: the score is worked out from the parts that are on.
const REC_PART = ['tl', 'sl', 'fd'], REC_PMAX = { tl: 40, sl: 35, fd: 25 }, REC_PICO = { tl: 'gym', sl: 'moon', fd: 'bowl' };
const recPartName = k => t({ tl: 'recPLoad', sl: 'recPSleep', fd: 'recPFood' }[k]);
const recHm = h => { const m = Math.round(h * 60); return t('recHm', { h: Math.floor(m / 60), m: m % 60 }); };
const recClock = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
// Engines 1.0 fix 19 (owner decision I): "How long did you sleep?", one tap on this page only, never a pop-up and never a coach question. sleepLog = { wake-up day: hours }
// (saved, in backups). It fills the slot every reader already looks at (athleteSleepRecords, decision D14); a watch later puts its own nights there and wins.
// Only the hours are known, so the record says so (hoursOnly) and no bedtime is ever made up.
let sleepLog = Store.load('sleepLog', {});
const SLP = [[4.5, 'slpA'], [5.5, 'slpB'], [6.5, 'slpC'], [7.5, 'slpD'], [8.5, 'slpE']], SLP_ASKS = 4;
let SLP_FROM = 4;   // the hour the question starts (after midnight, before bed, there is nothing to ask yet); let: the tests run at any hour
function athleteSleepRecords(){ const now = Date.now(); return Object.entries(sleepLog || {}).filter(([d, h]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && +h >= 2 && +h <= 16).map(([d, h]) => { const end = Math.min(now, +new Date(d + 'T07:00:00')); return { start: end - h * 36e5, end, kind: 'asleep', source: 'manual', hoursOnly: true, day: d }; }); }
// one tap: the hours of last night; the same tap again takes it back. → the value now saved (null = none)
function sleepSet(h){ const d = todayKey(), was = sleepLog[d]; if(h == null || was === h) delete sleepLog[d]; else sleepLog[d] = h; Store.save('sleepLog', sleepLog); if(ui.slpAsk){ delete ui.slpAsk; saveUI(); } return sleepLog[d] == null ? null : sleepLog[d]; }
// the same for any day, from a coach's card (Athlete Tree step 4): hours, or null to take it off → what was there before (null = nothing)
function sleepPut(d, h){ const was = sleepLog[d] == null ? null : sleepLog[d]; if(h == null) delete sleepLog[d]; else sleepLog[d] = h; Store.save('sleepLog', sleepLog); _recMapV = null; return was; }
// on the page itself it asks until it is answered that day; left alone on SLP_ASKS days, it stays only in the Recovery Insights window (until it is used again)
function sleepAsk(){ if(settings.recNoSleep || sleepLog[todayKey()] != null || new Date().getHours() < SLP_FROM) return false;
   const tk = todayKey(), a = ui.slpAsk && typeof ui.slpAsk === 'object' ? ui.slpAsk : { n: 0, d: '' };
  if(a.d === tk) return a.n <= SLP_ASKS; if(a.n >= SLP_ASKS) return false; ui.slpAsk = { n: a.n + 1, d: tk }; saveUI(); return true; }
const sleepChips = () => `<div class="rxslc" role="group" aria-label="${esc(t('slpQ'))}">${SLP.map(([h, k]) => { const on = sleepLog[todayKey()] === h; return `<button type="button" data-slp="${h}" class="${on ? 'on' : ''}" aria-pressed="${on}">${esc(t(k))}</button>`; }).join('')}</div>`;
// the main sleep that ended on the morning of day d (3 h or more, kind asleep), from the same source RECOVERY+ reads; bedtime as minutes after noon
function recSleepOf(d){ let recs = []; try{ recs = typeof athleteSleepRecords === 'function' ? (athleteSleepRecords() || []) : []; }catch(e){ recs = []; }
  const ts = x => typeof x === 'number' ? x : Date.parse(x), dayOf = ms => new Date(ms).toLocaleDateString('en-CA');
  const main = recs.map(r => ({ s: ts(r.start), e: ts(r.end), k: r.kind || 'asleep', only: !!r.hoursOnly, day: r.day })).filter(r => r.k === 'asleep' && isFinite(r.s) && isFinite(r.e) && r.e - r.s >= 3 * 36e5 && r.e - r.s < 20 * 36e5);
  const night = main.filter(x => (x.day || dayOf(x.e)) === d).sort((a, b) => a.only - b.only || (b.e - b.s) - (a.e - a.s))[0]; if(!night) return null;
  const bed = x => { const t0 = new Date(x.s); let m = t0.getHours() * 60 + t0.getMinutes(); if(m < 720) m += 1440; return m; };
  const prev = main.filter(x => !x.only && x.e <= night.s && night.s - x.e < 8 * 864e5).map(bed).sort((a, b) => a - b);
  return { h: (night.e - night.s) / 36e5, s: night.s, e: night.e, only: night.only, bed: night.only ? null : bed(night), usual: prev.length >= 3 ? prev[prev.length >> 1] : null }; }
const recDayFull = d => { try{ if(typeof AthleteState !== 'undefined' && AthleteState.dayStatus) return ['full', 'ok'].includes(AthleteState.dayStatus(d)); }catch(e){} return (dayLog[d] || []).length > 0; };
// the score for day d (today by default); each part { pts, max, … } or { off } (switched off) or { none } (no data)
function recScoreOf(d){
  d = d || todayKey(); const P = {};
  // Muscle Recovery (RecoveryCore.trainingLoad): how recovered the muscles are now + this week against the usual one. A past day is read at its noon
  P.tl = RecoveryPlus.load(d < todayKey() ? +new Date(d + 'T12:00:00') : undefined) || { none: true };
  // Sleep: the last 3 nights, last night counting most (.5 / .3 / .2; a night that is missing is left out, last night has to be there)
  if(settings.recNoSleep) P.sl = { off: true };
  else { const N = [d, addDays(d, -1), addDays(d, -2)].map((x, i) => ({ s: recSleepOf(x), w: [.5, .3, .2][i] })), s = N[0].s; if(!s) P.sl = { none: true };
    else { const on = N.filter(x => x.s), W = on.reduce((a, x) => a + x.w, 0), av = f => on.reduce((a, x) => a + x.w * f(x.s), 0) / W;
      const only = !!s.only, hp = Math.round((only ? 35 : 28) * av(x => Math.max(0, Math.min(1, (x.h - 4) / 3)))), late = s.usual == null ? null : Math.max(0, s.bed - s.usual);
      const bp = only ? 0 : late == null || late <= 45 ? 7 : late >= 120 ? 0 : Math.round(7 * (120 - late) / 75);   // no usual bedtime yet: not held against you
      P.sl = { pts: hp + bp, max: 35, s, only, hp, bp, h: av(x => x.h), nights: on.length }; } }
  // Food: the daily average of the fully logged days among the last 3 (yesterday, or two of them). Protein is full from 1.6 g per kg (or the target, if
  // lower); eating more than planned never costs recovery points, only too little does
  if(settings.recNoFood) P.fd = { off: true };
  else { const L = [1, 2, 3].map(i => addDays(d, -i)).map(x => ({ x, tg: typeof targetFor === 'function' ? targetFor(x) : null })).filter(o => o.tg && o.tg.p > 0 && o.tg.k > 0 && recDayFull(o.x));
    if(!L.length || (L.length < 2 && L[0].x !== addDays(d, -1))) P.fd = { none: true };
    else { const av = f => L.reduce((a, o) => a + f(o), 0) / L.length, p = av(o => dayTotals(o.x).p), k = av(o => dayTotals(o.x).kcal), kt = av(o => +o.tg.k), bw = (typeof latestWeight === 'function' && latestWeight()) || (targets && +targets.bw) || 0;
      const pt = Math.min(av(o => +o.tg.p), bw > 30 ? 1.6 * bw : Infinity), goal = targets && targets.goal, dv = (k - kt) / kt, lo = goal === 'cut' ? -.15 : goal === 'bulk' ? -.05 : -.1, hi = goal === 'cut' ? .05 : goal === 'bulk' ? .15 : .1;
      const pp = Math.round(15 * Math.min(1, p / pt)), kp = Math.round(10 * Math.max(0, 1 - Math.max(0, lo - dv) / .15));
      P.fd = { pts: pp + kp, max: 25, p: Math.round(p), pt: Math.round(pt), k: Math.round(k), kt: Math.round(kt), pp, kp, rel: dv < lo ? 'low' : dv > hi ? 'over' : 'in', goal, days: L.length }; } }
  const on = REC_PART.filter(k => P[k].max), sum = on.reduce((a, k) => a + P[k].pts, 0), max = on.reduce((a, k) => a + P[k].max, 0);
  const score = max ? Math.round(sum / max * 100) : null;
  return { d, P, on, score, word: score == null ? '' : t(score < 50 ? 'recScLow' : score < 70 ? 'recScFair' : score < 85 ? 'recScGood' : 'recScGreat'),
    gold: on.length === 3 && on.every(k => P[k].pts === P[k].max) }; }
// Engines 1.0 fix 3: what hurts right now, by how strongly it counts (AthleteGuard.weight): stop = a red mark, care = an orange mark or an injury they
// told a coach in the last weeks. Older notes and profile limits only remind (recRisk 'mind'), so a bad knee does not call every leg day "not ready".
const recHurt = w => { try{ return typeof AthleteGuard !== 'undefined' ? AthleteGuard.injuries().filter(i => !(i.src === 'mark' && !injShown().some(f => f.id === i.id)) && AthleteGuard.weight(i) === w) : []; }catch(e){ return []; } };
const recNames = l => { const n = [...new Set(l.map(i => i.head && HEADS[i.head] ? recTC(HEADS[i.head][lang === 'el' ? 1 : 0]) : recTC(ML(i.group))))]; return n.length > 1 ? t('recTwo', { a: n.slice(0, -1).join(', '), b: n[n.length - 1] }) : n[0] || ''; };
// the exercises of a workout that load a hurt muscle → null or { k: 'inj' | 'str' | 'mind', names, n (how many exercises), of }
function recRisk(exIds){ let r = []; try{ r = typeof AthleteGuard !== 'undefined' ? AthleteGuard.workoutRisk(exIds, AthleteGuard.injuries().filter(i => !(i.src === 'mark' && !injShown().some(f => f.id === i.id)))) : []; }catch(e){} if(!r.length) return null;
  const top = ['stop', 'care', 'mind'].find(w => r.some(x => x.w === w)), l = r.filter(x => x.w === top); return { k: { stop: 'inj', care: 'str', mind: 'mind' }[top], names: recNames(l), n: l.length, of: exIds.length }; }
// one sentence: the part that held the score back and one thing to do (the detailed window only). A hurt muscle comes first: the score stays what
// it is (it is about sleep, food and training), but the advice is never "train hard" on an injury (owner decision C, engines-v1 plan)
function recScoreSay(sc){ const stop = recHurt('stop'), care = recHurt('care');
  if(stop.length) return t('recSayInj', { m: recNames(stop) });
  if(sc.score == null) return care.length ? t('recSayCare', { m: recNames(care) }) : t('recScNone');
  const T = sc.P.tl, F = sc.P.fd;
  if(!care.length && T.longBreak) return t('recSayEase', { n: T.daysOff });   // rested after a long break is not "a good day to train hard"
  const w = sc.on.slice().sort((a, b) => sc.P[a].pts / sc.P[a].max - sc.P[b].pts / sc.P[b].max)[0], x = sc.P[w];
  if(x.pts / x.max >= .9) return care.length ? t('recSayCare', { m: recNames(care) }) : t(lightWk() ? 'recSayLight' : 'recSayAll');
  // what really cost the points inside that part (before: overeating with enough protein was told to eat more protein)
  if(w === 'tl') return T.week && T.wx - T.wp > T.mx - T.mp ? t('recSayTlWk', { n: Math.round((T.week.x - 1) * 100) }) : t('recSayTlMu', { m: recTiredNames(T, 2) });
  return w === 'sl' ? t(x.nights > 1 ? 'recSaySl' : x.only ? 'recSaySlA' : 'recSaySl1', { h: recHm(x.h), n: x.nights }) : 15 - F.pp >= 10 - F.kp ? t('recSayFd', { p: F.p, t: F.pt }) : t('recSayFdK', { n: (Math.round((F.kt - F.k) / 10) * 10).toLocaleString(recLoc()) }); }
// the muscles that still recover, the least recovered first ("Quads, Back")
const recTiredNames = (T, n) => T.tired.slice(0, n).map(g => recTC(ML(g))).join(', ');
// the ring: one piece per part, as long as the points it can give; the dim piece is the most, the bright piece fills with what was earned
function recRing(sc, sz){ const R = 58, C = 2 * Math.PI * R, GAP = 26; let at = 0, h = '';
  REC_PART.forEach(k => { const len = C * REC_PMAX[k] / 100 - GAP, off = -(at + GAP / 2), x = sc.P[k], on = !!x.max, f = on ? Math.max(.01, len * x.pts / x.max) : 0;
    h += `<circle cx="75" cy="75" r="${R}" class="rsgt${on ? '' : ' off'}" style="--c:var(--rx-${k});--ci:var(--rx-${k}-ink)" stroke-dasharray="${len.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 75 75)"/>`;
    if(on) h += `<circle cx="75" cy="75" r="${R}" class="rsgf" style="--c:var(--rx-${k});--f:${f.toFixed(1)};--i:${REC_PART.indexOf(k)}" stroke-dasharray="${f.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 75 75)"/>`;
    at += C * REC_PMAX[k] / 100; });
  return `<span class="rsring${sc.gold ? ' gold' : ''}" role="img" aria-label="${esc(t('recScAria', { n: sc.score == null ? '–' : sc.score }))}" style="--sz:${sz}px"><svg viewBox="0 0 150 150" aria-hidden="true">${h}</svg>
    <span aria-hidden="true"><b class="rscnt" data-to="${sc.score == null ? '' : sc.score}">${sc.score == null ? '–' : sc.score}</b><small>${t('recOf100')}</small></span></span>`; }
function recScoreTop(sc, jump){
  const leg = REC_PART.map(k => { const x = sc.P[k], v = x.off ? t('recPOff') : x.none ? t('recPNone') : `${x.pts}/${x.max}`;
    return `<${jump && x.max ? 'button type="button"' : 'div'} class="rsleg${x.max ? '' : ' dim'}"${jump && x.max ? ` data-rsjump="${k}"` : ''} style="--c:var(--rx-${k});--ci:var(--rx-${k}-ink)"><i></i><b>${k === 'tl' ? t('recPLoadS') : recPartName(k)}:</b> <span>${v}</span></${jump && x.max ? 'button' : 'div'}>`; }).join('');
  return `<div class="rstop"><div class="rsl"><b class="rsword">${sc.score == null ? t('recScNoneT') : esc(sc.word)}</b>${sc.on.length && sc.on.length < 3 ? `<small class="rsparts">${t('recScParts', { n: sc.on.length })}</small>` : ''}<div class="rslegs">${leg}</div></div>${recRing(sc, jump ? 122 : 104)}</div>`; }
// Workout Readiness: every saved workout, how far its muscles have rested (each muscle weighted by the sets the workout gives it), most rested first
function recWkList(){
  const r = RecoveryPlus.compute(), tr = r.tr, nx = r.next;
  return tpls.filter(tp => tp && Array.isArray(tp.exercises) && tp.exercises.length).map(tp => { const w = {}, risk = recRisk(tp.exercises.map(x => x.exId));
    tp.exercises.forEach(x => { const mu = RecoveryCore.muOf(exById(x.exId)); if(!mu) return; const n = Math.max(1, Array.isArray(x.sets) ? x.sets.length : (+x.sets || 3));
      Object.entries(mu).forEach(([h, v]) => { if(v >= 25) w[h] = (w[h] || 0) + n * v / 100; }); });
    const hs = Object.keys(w).filter(h => tr.heads[h] && tr.heads[h].state !== 'unknown'), W = hs.reduce((a, h) => a + w[h], 0);
    if(!W) return { tp, p: null, hours: 0, wait: [], heads: [], next: !!(nx && nx.id === tp.id), risk };
    const big = hs.filter(h => w[h] / W >= .08), p = Math.round(hs.reduce((a, h) => a + w[h] * recPct(h), 0) / W);
    return { tp, p, hours: Math.max(0, ...big.map(h => tr.heads[h].state === 'ready' ? 0 : tr.heads[h].hours || 0)), wait: big.filter(h => tr.heads[h].state !== 'ready').sort((a, b) => recPct(a) - recPct(b)),
      heads: hs.sort((a, b) => w[b] - w[a]), next: !!(nx && nx.id === tp.id), risk }; })
    .sort((a, b) => recBad(a) - recBad(b) || (b.p == null ? -1 : b.p) - (a.p == null ? -1 : a.p)); }   // workouts that load a hurt muscle go last
const recBad = x => x.risk && x.risk.k !== 'mind' ? (x.risk.k === 'inj' ? 2 : 1) : 0;
const recWkK = p => p == null ? 'unk' : p >= 100 ? 'ok' : p >= 60 ? 'mid' : 'low';
function recWaiting(x){ if(x.risk && x.risk.k !== 'mind') return t(x.risk.k === 'inj' ? 'recWkInj' : 'recWkStr', { m: x.risk.names, n: x.risk.n, of: x.risk.of });
  const n = [...new Set(x.wait.map(h => recTC(ML(h))))];
  return x.p == null ? t('recWkNoData') : !n.length ? t('recWkAll') : n.length === 1 ? t('recWkOn1', { a: n[0] }) : n.length === 2 ? t('recWkOn2', { a: n[0], b: n[1] }) : t('recWkOnMany'); }
const recWkWhen = h => h <= 0 ? t('recReadyNow') : h < 12 ? t('recReadyInH', { n: Math.ceil(h) }) : recReadyWhen(h);
// a muscle group as the muscle window shows it: its parts, the worst state, a coach mark on it (red wins), hours left, % recovered
function recGroupInfo(g){
  const tr = RecoveryPlus.compute().tr, v = tr.groups[g], all = RecoveryCore.HEADS21.filter(h => RecoveryCore.GROUP[h] === g);
  const marks = injShown().filter(f => f.head ? RecoveryCore.GROUP[f.head] === g : f.group === g).sort((a, b) => (b.level === 'red') - (a.level === 'red'));
  const st = REC_K(v.state), mk = marks[0] || null, k = mk ? (mk.level === 'red' ? 'inj' : 'str') : st;
  const known = all.filter(h => tr.heads[h].state !== 'unknown');
  return { g, v, all, st, mk, k, hours: v.hours || 0, pct: known.length ? Math.round(known.reduce((a, h) => a + recPct(h), 0) / known.length) : null,
    word: t({ inj: 'recStInj', str: 'recStStr', low: 'recLow', mid: 'recMid', ok: 'recReady', unk: 'recUnknown' }[k]) }; }
const REC_KRANK = { inj: 0, str: 1, low: 2, mid: 3 };
const recWatch = () => RecoveryCore.GROUPS10.map(recGroupInfo).filter(x => REC_KRANK[x.k] != null).sort((a, b) => REC_KRANK[a.k] - REC_KRANK[b.k] || b.hours - a.hours);
function renderRecovery(){
  const box = $('gRecV'); if(!box) return;
  const r = RecoveryPlus.compute(), tr = r.tr, hist = tr.evidence.sessionsTotal, sc = recScoreOf(), wl = recWkList(), best = wl.find(x => x.p != null) || wl[0];
  const bad = best && recBad(best), k = bad ? best.risk.k : best ? recWkK(best.p) : 'unk';   // every saved workout loads a hurt muscle: say that instead of "Most Rested"
  const wk = !hist ? `<div class="rxwk rxempty2"><div class="rxwkh"><span class="rxkick">${svgIcon('gym', 14, 2.4)}${t('recWkT')}</span></div><p>${t('recEmptyTx')}</p>
      <button class="btn primary rxstart" type="button" data-recstart>${svgIcon('plus', 18, 2.6)}<span>${t('recStartW')}</span></button></div>`
    : !best ? `<div class="rxwk"><div class="rxwkh"><span class="rxkick">${svgIcon('gym', 14, 2.4)}${t('recWkT')}</span></div><p class="rxwkno">${t('recWkNone')}</p></div>`
    : `<button class="rxwk rxtapc" type="button" data-recwin="wk"><span class="rxwkh"><span class="rxkick">${svgIcon('gym', 14, 2.4)}${t('recWkT')}${lightWk() ? `<span class="rxtag">${t('lwT')}</span>` : ''}</span>${wl.length > 1 ? `<span class="rxmore">${t('recWkMore', { n: wl.length - 1 })}${svgIcon('chevR', 14, 2.4)}</span>` : svgIcon('chevR', 14, 2.4)}</span>
      <span class="rxwkm"><span class="rxwkn"><b>${esc(best.tp.name)}</b>${bad ? `<span class="rxtag" data-k="${best.risk.k}">${t('recWkAround')}</span>` : `<span class="rxtag ok">${t('recWkBest')}</span>`}</span><b class="rxpc" data-k="${k}">${bad ? '' : best.p == null ? '–' : best.p + '%'}</b></span>
      <span class="rxbar2"><i data-k="${k}" style="--w:${best.p || 0}%"></i></span></button>`;
  box.innerHTML = `<div class="rxone">
    <button class="rxins rxtapc" type="button" data-recwin="ins"><span class="rxwkh"><span class="rxct">${svgIcon('gauge', 18, 2.2)}${t('recInsT')}</span>${svgIcon('chevR', 16, 2.4)}</span>${recScoreTop(sc, false)}</button>
    ${hist && sleepAsk() ? `<div class="rxslp"><span class="rxkick">${svgIcon('moon', 14, 2.4)}${t('slpQ')}</span>${sleepChips()}</div>` : ''}
    ${wk}
    <section class="rxbody2${hist ? '' : ' rxnone'}"><div id="recFig" role="img" aria-label="${esc(recFigLabel(r))}">${recFigure(r)}</div></section></div>`;
  recSelPaint();
  REC_SIG = recSig(); clearInterval(REC_T); REC_T = hist ? setInterval(recTick, 60000) : 0;
  if($('ovRecHelp') && $('ovRecHelp').classList.contains('open')) recHelpFill();
  ['ovRecIns', 'ovRecWk', 'ovRecMu'].forEach(id => { const o = $(id); if(o && o.classList.contains('open')) recWinFill(id, true); });
}
// ---------- the three windows (drawn when opened; drawn again quietly when RECOVERY+ changes while one is open) ----------
let REC_WK = null, REC_MU = null;   // the open workout row (this visit) and the muscle on show
const recLine = (k, lab, v, mx, note) => `<div class="rsline" style="--c:var(--rx-${k});--ci:var(--rx-${k}-ink)"><span>${lab}</span><b>${v}/${mx}</b><span class="rxbar2"><i style="--w:${Math.round(v / mx * 100)}%"></i></span><small>${esc(note)}</small></div>`;
function recInsBody(){
  const sc = recScoreOf(), r = RecoveryPlus.compute(), P = sc.P, d0 = todayKey();
  const off = k => `<div class="rspart${k === 'sl' && !P[k].off ? '' : ' dim'}" data-rspart="${k}"><div class="rsph"><span>${svgIcon(REC_PICO[k], 18, 2.2)}${recPartName(k)}</span><b>${P[k].off ? t('recPOff') : t('recPNone')}</b></div>${k === 'sl' && !P[k].off ? `<p class="rxslq">${t('slpQ')}</p>${sleepChips()}` : ''}<p class="rxmut">${t(P[k].off ? 'recPOffTx' : { tl: 'recPNoTl', sl: 'recPNoSl', fd: 'recPNoFd' }[k])}</p></div>`;
  const days = [6, 5, 4, 3, 2, 1, 0].map(i => addDays(d0, -i)), T = P.tl, F = P.fd, gl = t({ cut: 'gCut', bulk: 'gBulk', recomp: 'gRecomp' }[F.goal] || 'goal');
  const head = k => `<div class="rspart" data-rspart="${k}" style="--c:var(--rx-${k});--ci:var(--rx-${k}-ink)"><div class="rsph"><span>${svgIcon(REC_PICO[k], 18, 2.2)}${recPartName(k)}</span><b>${P[k].pts}/${P[k].max}</b></div>`;
  const wkDots = days.map(d => { const tr = sessions.some(s => s && s.date === d), now = d === d0; return `<span class="rsday${now ? ' now' : ''}"><i class="${tr ? 'tr' : now ? 'fut' : 'rest'}">${tr ? svgIcon('gym', 14, 2.4) : ''}</i>${new Date(d + 'T12:00:00').toLocaleDateString(recLoc(), { weekday: 'narrow' })}</span>`; }).join('');
  const ch = T.week ? Math.round((T.week.x - 1) * 100) : 0;   // within 10% of the usual week reads as "about the same"
  const tl = T.max ? `${head('tl')}<p class="rxmut">${t('recTlWhat')}</p><div class="rsweek">${wkDots}</div>
      ${recLine('tl', t('recLMu'), T.mp, T.mx, T.tired.length ? t('recLMuN', { m: recTiredNames(T, 3) }) : t('recLMuAll'))}${T.week ? recLine('tl', t('recLWk'), T.wp, T.wx, Math.abs(ch) <= 10 ? t('recLWkSame') : t(ch > 0 ? 'recLWkMore' : 'recLWkLess', { n: Math.abs(ch) })) : `<p class="rxmut">${t('recLWkNew')}</p>`}</div>` : off('tl');
  const sl = P.sl.max && P.sl.only ? `${head('sl')}<p class="rxslq">${t('slpQ')}</p>${sleepChips()}${recLine('sl', t('recLHours'), P.sl.hp, 35, t(P.sl.nights > 1 ? 'recLHoursN' : 'recLHoursA', { h: recHm(P.sl.h), n: P.sl.nights }))}</div>`
    : P.sl.max ? `${head('sl')}<div class="rsnight"><i></i></div><div class="rstimes"><span>${recClock(P.sl.s.s)}</span><span>${recClock(P.sl.s.e)}</span></div>
      ${recLine('sl', t('recLHours'), P.sl.hp, 28, t(P.sl.nights > 1 ? 'recLHoursN' : 'recLHours1', { h: recHm(P.sl.h), n: P.sl.nights }))}${recLine('sl', t('recLBed'), P.sl.bp, 7, P.sl.s.usual == null ? t('recLBedNew', { t: recClock(P.sl.s.s) }) : t('recLBedN', { t: recClock(P.sl.s.s), u: String(Math.floor(P.sl.s.usual / 60) % 24).padStart(2, '0') + ':' + String(P.sl.s.usual % 60).padStart(2, '0') }))}</div>` : off('sl');
  const fd = F.max ? `${head('fd')}${recLine('fd', t('recLProt'), F.pp, 15, t('recLProtN', { a: F.p, b: F.pt }))}${recLine('fd', t('recLKcal'), F.kp, 10, t({ in: 'recLKcalIn', low: 'recLKcalLow', over: 'recLKcalOver' }[F.rel], { k: F.k.toLocaleString(recLoc()), g: gl }))}
      <p class="rxmut">${t(F.days > 1 ? 'recFdDays' : 'recFdDay1', { n: F.days })}</p></div>` : off('fd');
  const hist = days.map(d => recScoreOf(d)), vals = hist.filter(x => x.score != null);
  const bars = hist.map(x => `<span class="rsh">${x.score == null ? '<i class="none"></i>' : REC_PART.filter(k => x.P[k].max).map(k => `<i style="--c:var(--rx-${k});height:${(x.P[k].pts / x.P[k].max * REC_PMAX[k] * (100 / x.on.reduce((a, q) => a + REC_PMAX[q], 0))).toFixed(1)}%"></i>`).reverse().join('')}</span>`).join('');
  const ins = recInsight(r);
  return `<div class="rspart top">${recScoreTop(sc, true)}<p class="rssay">${esc(recScoreSay(sc))}</p></div>${tl}${sl}${fd}
    <div class="rspart"><div class="rsph"><span>${svgIcon('chart', 18, 2.2)}${t('recL7')}</span>${vals.length ? `<small>${t('recAvg', { n: Math.round(vals.reduce((a, x) => a + x.score, 0) / vals.length) })}</small>` : ''}</div>
      <div class="rshist">${bars}</div><div class="rshlab">${days.map(d => `<span>${new Date(d + 'T12:00:00').toLocaleDateString(recLoc(), { weekday: 'narrow' })}</span>`).join('')}</div></div>
    ${ins ? `<h3 class="rsh3">${t('recHlT')}</h3><div class="rspart"><div class="rsph"><span style="color:var(--rx-sl-ink)">${svgIcon('bolt', 16, 2.2)}${t('recInsightT')}</span></div><p class="rshl">${esc(ins.text)}</p></div>` : ''}
    <p class="rxfoot">${t('recScFoot')}</p>`; }
function recWkBody(){
  const wl = recWkList(); if(!REC_WK || !wl.some(x => x.tp.id === REC_WK)) REC_WK = (wl.find(x => x.p != null) || wl[0] || {}).tp ? (wl.find(x => x.p != null) || wl[0]).tp.id : null;
  const tr = RecoveryPlus.compute().tr;
  return `<div class="rspart">${wl.map((x, i) => { const k = recBad(x) ? x.risk.k : recWkK(x.p), open = x.tp.id === REC_WK;
    const mus = [...new Set(x.heads)].sort((a, b) => recPct(a) - recPct(b)).map(h => { const p = recPct(h), mk = injShown().find(f => f.head ? f.head === h : f.group === RecoveryCore.GROUP[h]), hk = mk ? (mk.level === 'red' ? 'inj' : 'str') : recWkK(p), hh = tr.heads[h].state === 'ready' ? 0 : tr.heads[h].hours;
      return `<button type="button" class="rswm" data-recmu="${RecoveryCore.GROUP[h]}"><span>${esc(recTC(ML(h)))}</span><span class="rxbar2 sm"><i data-k="${hk}" style="--w:${p}%"></i></span><span><b data-k="${hk}">${mk ? t(mk.level === 'red' ? 'recStInj' : 'recStStr') : p + '%'}</b>${hh > 0 ? ' · ' + t('recHShort', { n: Math.ceil(hh) }) : ''}${svgIcon('chevR', 13, 2.4)}</span></button>`; }).join('');
    return `<div class="rswr${open ? ' open' : ''}" data-recwk="${esc(x.tp.id)}"><button type="button" class="rswrh" aria-expanded="${open}"><span class="rswn"><b>${esc(x.tp.name)}</b>${recBad(x) ? `<span class="rxtag" data-k="${x.risk.k}">${t('recWkAround')}</span>` : i === 0 && x.p != null ? `<span class="rxtag ok">${t('recWkBest')}</span>` : ''}${x.next ? `<span class="rxtag">${t('recWkNext')}</span>` : ''}</span>
        <b class="rxpc" data-k="${k}">${recBad(x) ? '' : x.p == null ? '–' : x.p + '%'}${svgIcon('chevR', 14, 2.4)}</b></button>
      <span class="rxbar2"><i data-k="${k}" style="--w:${x.p || 0}%"></i></span>
      <span class="rswrs"><span>${esc(recWaiting(x))}</span><b data-k="${recBad(x) ? x.risk.k : k}">${x.p == null || (recBad(x) && x.hours <= 0) ? '' : esc(recWkWhen(x.hours))}</b></span>${x.risk && x.risk.k === 'mind' ? `<span class="rswrs"><span>${esc(t('recWkMind', { m: x.risk.names }))}</span></span>` : ''}
      <div class="rswmus"><div><div class="rswmi">${mus}</div></div></div></div>`; }).join('')}</div>
    ${lightWkRow()}<p class="rxfoot">${t('recWkFoot')}</p>`; }
// the Light Week switch (in the Workout Readiness window, where the next workout is chosen); a run of hard weeks is said as the reason for one
function lightWkRow(){ const l = lightWk(), W = RecoveryPlus.compute().weeks || {}, n = W.status === 'accumulating' ? W.hardWeeksInRow : 0;
  return `<div class="rspart rxlw"><span class="rxlwtx"><b>${t('lwT')}</b><small>${esc(l ? t('lwOn', { d: l.day }) : n ? t('lwGood', { n }) + ' ' + t('lwOff') : t('lwOff'))}</small></span><button class="switch ${l ? 'on' : ''}" type="button" role="switch" data-lightwk aria-checked="${!!l}" aria-label="${t('lwT')}"><i></i></button></div>`; }
function recWkFoot(){ const tp = tpls.find(x => x.id === REC_WK); return tp ? `<button class="btn primary" type="button" data-recgo>${svgIcon('play', 18, 2)}<span>${esc(t('recWkStart', { n: tp.name }))}</span></button>` : ''; }
function recMuBody(g){
  const x = recGroupInfo(g), tr = RecoveryPlus.compute().tr, wk = Date.now() - 7 * 864e5;
  const head = x.mk ? injSafeTxt(x.mk) : x.k === 'unk' ? t('recUnknown') : x.hours > 0 ? t('recReadyInH', { n: Math.ceil(x.hours) }) : t('recReadyTrain');
  const sub = x.mk ? (x.hours > 0 ? t('recMuRestLeft', { h: Math.ceil(x.hours), w: recReadyWhen(x.hours) }) : t('recMuHeal')) : x.k === 'unk' ? t('recNotTrained') : x.hours > 0 ? `${recReadyWhen(x.hours)} · ${t('recPctRec', { n: x.pct })}` : t('recMuAllRest');
  const alert = x.mk ? `<div class="injal ${x.mk.level}"><span class="injic" aria-hidden="true">${svgIcon('warn', 20, 2.2)}</span><span class="injtx"><b>${t(x.mk.level === 'red' ? 'injRiskT' : 'injMinorT')} · ${esc(injName(x.mk))}</b><small>${esc(injSafeTxt(x.mk))}</small></span><button type="button" class="pill2" data-injheal="${x.mk.id}">${t('injHealed')}</button></div>` : '';
  const parts = x.all.length > 1 ? `<div class="rspart"><small class="rxkick">${t('recHeadsT')}</small>${x.all.map(h => { const hx = tr.heads[h], hk = REC_K(hx.state), p = recPct(h), m = injShown().find(f => f.head === h);
      return `<div class="rshr"><span>${esc(recTC(ML(h)))}</span><span class="rxbar2 sm"><i data-k="${hk}" style="--w:${hk === 'unk' ? 0 : p}%"></i></span><span>${m ? `<b data-k="${m.level === 'red' ? 'inj' : 'str'}">${t(m.level === 'red' ? 'recStInj' : 'recStStr')}</b>` : hk === 'unk' ? t('recUnknown') : `<b data-k="${hk}">${p}%</b>`}${hx.hours > 0 && hk !== 'ok' ? ' · ' + t('recHShort', { n: Math.ceil(hx.hours) }) : ''}</span></div>`; }).join('')}</div>` : '';
  const sets = Math.max(0, ...x.all.map(h => (tr.heads[h].contrib || []).filter(c => +new Date(c.end) >= wk).reduce((a, c) => a + c.sets, 0))), last = recLastEnd(x.all);
  const uses = recWkList().filter(w => w.heads.some(h => RecoveryCore.GROUP[h] === g)), others = recWatch().filter(o => o.g !== g);
  return `<div class="rszoom" data-k="${x.k}"><span class="rschip" data-k="${x.k}"><i></i>${esc(x.word)}</span>${recMuscleSVG(g)}</div>
    <div class="rshead" data-k="${x.k}"><b>${esc(head)}</b><span>${esc(sub)}</span></div>
    ${alert}${parts}
    <div class="rsstats">${[['recStSets', sets], ['recStLast', recAgoShort(last) || '–'], ['recStRec', x.pct == null ? '–' : x.pct + '%']].map(([k, v]) => `<div><small>${t(k)}</small><b>${esc(String(v))}</b></div>`).join('')}</div>
    ${recSure(g)}
    ${uses.length ? `<h3 class="rsh3">${t('recMuWk')}</h3><div class="rspart">${uses.map(w => { const k = recBad(w) ? w.risk.k : recWkK(w.p); return `<button type="button" class="rswk" data-recwkgo="${esc(w.tp.id)}"><b>${esc(w.tp.name)}</b><span class="rxbar2 sm"><i data-k="${k}" style="--w:${w.p || 0}%"></i></span><b class="rxpc" data-k="${k}">${recBad(w) ? '' : w.p == null ? '–' : w.p + '%'}</b>${svgIcon('chevR', 14, 2.4)}</button>`; }).join('')}</div>` : ''}
    ${others.length ? `<h3 class="rsh3">${t('recMuAlso')}</h3><div class="rschips">${others.map(o => `<button type="button" data-recswap="${o.g}" data-k="${o.k}"><i></i>${esc(recTC(ML(o.g)))}</button>`).join('')}</div>` : ''}`; }
// fill a window (quiet = no entrance motion: a refresh while it is open)
function recWinFill(id, quiet){
  const bd = $(id + 'Bd'); if(!bd) return; const y = bd.scrollTop;
  if(id === 'ovRecIns') bd.innerHTML = recInsBody();
  if(id === 'ovRecWk'){ bd.innerHTML = recWkBody(); $('ovRecWkFt').innerHTML = recWkFoot(); }
  if(id === 'ovRecMu' && REC_MU){ $('ovRecMuT').textContent = recTC(ML(REC_MU)); bd.innerHTML = recMuBody(REC_MU); }
  const o = $(id); o.classList.toggle('rsquiet', !!quiet); if(quiet) bd.scrollTop = y; else bd.scrollTop = 0; }
function recWinOpen(id){ recWinFill(id); open(id); }
function recMuOpen(g){ REC_MU = g; REC_SEL = g; recSelPaint(); recWinOpen('ovRecMu'); }
// another muscle from "Also Keep An Eye On": the page slides across inside the same window (no new window)
function recMuSwap(g){ const bd = $('ovRecMuBd'); REC_MU = g; REC_SEL = g; recSelPaint();
  if(reducedMotion()){ recWinFill('ovRecMu'); return; }
  bd.classList.add('rsout'); setTimeout(() => { recWinFill('ovRecMu'); bd.classList.remove('rsout'); bd.classList.add('rsin'); setTimeout(() => bd.classList.remove('rsin'), 460); }, 180); }
// Learning 1.0 batch 3: how sure the hours are for THIS person (from how many of their own workouts the speed rests on) — a quiet label, no tap
function recSure(g){ let c; try{ c = ((RecoveryPlus.compute().tr || {}).calib || {})[g]; }catch(e){}
  const s = c && c.sure ? c.sure : 'learning'; return `<small class="rtsure" data-sure="${s}">${t(s === 'sure' ? 'recSureSure' : s === 'fair' ? 'recSureFair' : 'recSureLearn')}</small>`; }
// one insight at most; a tip shown on each of the last 3 days steps aside for a day (device memory, ui.recIns)
function recInsight(r){
  const mem = (ui.recIns && typeof ui.recIns === 'object') ? ui.recIns : {}, tk = todayKey();
  const recent = Object.entries(mem).filter(([c, v]) => v && v.n >= 3 && v.last === addDays(tk, -1)).map(([c]) => c);
  const ev = r.tr && r.tr.evidence || {};
  const pick = RecoveryCore.buildDecisionInsight({ sleep: r.sleep, nutr: r.nutr, next: r.nextA, recentCodes: recent, lastEffort: ev.lastEffort, lastSurprise: ev.lastSurprise, lastAt: ev.lastAt, now: Date.now() }); if(!pick) return null;
  const m = mem[pick.code] || { n: 0, last: '' }; if(m.last !== tk){ mem[pick.code] = { n: m.last === addDays(tk, -1) ? m.n + 1 : 1, last: tk }; ui.recIns = mem; saveUI(); }
  return { code: pick.code, text: t('recI_' + pick.code.replace('insight_', '')) };
}
// the Recovery+ help window (#ovRecHelp, the "?" next to the title): how sure, what it looked at, the food / sleep switches
function recHelpFill(){
  const r = RecoveryPlus.compute(), tr = r.tr, nx = recNextInfo(r), a = r.nextA;
  const rows = a && a.limitingDetail && a.limitingDetail.length ? a.limitingDetail.slice(0, 4).map(l => t('recWhyRow', { m: ML(l.h), h: l.hours, n: l.primary || l.any })).join(' ') : '';
  const why = nx ? nx.msg + (rows ? ' ' + rows : '') : rows || (a ? t('recWhyNone') : t('recWhyNoPlan'));
  const sl = r.sleep, sleepTx = settings.recNoSleep ? t('recOff') : sl.status === 'unknown' ? t('recSleepNone') : sl.reasonCodes.includes('repeated_short_sleep') ? t('recSleepShort', { h: sl.avg7 || '–' })
    : sl.reasonCodes.includes('short_sleep_single') ? t('recSleepSingle', { h: sl.lastNightHours }) : t('recSleepOk', { h: sl.avg7 || sl.lastNightHours || '–' });
  const n = r.nutr, foodTx = settings.recNoFood ? t('recOff') : [n.protein.status === 'adequate_observed' ? t('recFoodProteinOk') : n.protein.status === 'possible_gap' ? t('recFoodProteinGap') : t('recFoodUnknown'),
    n.coverage.loggedDays ? t('recFoodCov', { a: n.coverage.loggedDays, b: n.coverage.eligibleDays, w: n.coverage.windowDays }) : ''].filter(Boolean).join(' ');
  const ga = n.goalAssessment || {}, gl = { bulk: 'gBulk', recomp: 'gRecomp', cut: 'gCut' }[ga.selectedGoal];
  const goalTx = settings.recNoFood ? t('recOff') : (gl ? t(gl) : t('recUnknown')) + (targets && targets.goalAt ? ` · ${t('recSince', { d: fmtDay(targets.goalAt) })}` : '') + '. ' +
    t({ consistent_with_target: 'recEnergyOk', below_target: 'recEnergyLow', above_target: 'recEnergyHigh' }[ga.observedEnergyRelation] || 'recEnergyUnknown');
  const ev = tr.evidence, dataTx = ev.sessionsTotal ? t('recDataN', { n: ev.sessionsTotal, d: ev.lastAt ? fmtDay(new Date(ev.lastAt).toISOString().slice(0, 10)) : '–' }) : t('recAsNoHistory');
  // how sure, for the page as a whole: the least sure of the muscles that have data
  const cr = { low: 0, moderate: 1, high: 2 }, cs = RecoveryCore.HEADS21.map(h => tr.heads[h]).filter(x => x.state !== 'unknown' && cr[x.conf] != null).map(x => x.conf);
  const conf = cs.length ? cs.reduce((m, c) => cr[c] < cr[m] ? c : m, 'high') : null;
  const ctx = [['info', t('recCtxWhy'), why], ['moon', t('recCtxSleep'), sleepTx], ['bowl', t('recCtxFood'), foodTx], ['flagchk', t('goal'), goalTx], ['chart', t('recCtxData'), dataTx]];
  const sw = (k, label) => `<div class="radsw"><span>${label}</span><button class="switch ${settings[k] ? '' : 'on'}" type="button" role="switch" data-recopt="${k}" aria-checked="${!settings[k]}" aria-label="${label}"><i></i></button></div>`;
  $('recHelpBd').innerHTML = `<div class="rxsure"><span class="rxsi">${svgIcon('lock', 18, 2)}</span><div><b>${t('recSureT', { c: conf ? REC_CONF(conf) : t('recUnknown') })}</b><small>${t('recSureTx')}</small></div></div>
    <h3 class="rxlook">${t('recLookedT')}</h3>
    <div class="rxctx radctx">${ctx.map(([ic, k, v]) => `<div class="radc"><span class="rxci">${svgIcon(ic, 18, 2)}</span><div><b>${esc(k)}</b><p>${esc(v)}</p></div></div>`).join('')}
      ${sw('recNoFood', t('recUseFood'))}${sw('recNoSleep', t('recUseSleep'))}<p class="rxrule">${t('recCtxRule')}</p></div>
    <p class="rxfoot">${t('recFoot')}</p>`;
}
function openRecHelp(){ recHelpFill(); open('ovRecHelp'); }
const fmtDay = d => { const x = new Date(d + 'T12:00:00'); return x.toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { day: 'numeric', month: 'short' }); };
// one muscle group cut from the RECOVERY+ body (same artwork), each head in its state colour: the body fills the whole card edge to edge
// (owner 22 Dec 2026: no vignette), centred on the figure so both sides show
function recMuscleSVG(g){
  const r = RecoveryPlus.compute(), v = r.tr.groups[g], hs = v.heads.length ? v.heads : v.all, c = raCropFor(recSex(), hs); if(!c) return '';
  const cols = {}; v.all.forEach(h => { const k = REC_K(r.tr.heads[h].state); if(k !== 'unk') cols[h] = REC_VAR[k]; });
  return recoveryAnatomySVG({ sex: recSex(), view: c.fig === 'f' ? 'front' : 'back', colorsByHead: cols, only: v.all, crop: raCardCrop(recSex(), c.fig, hs), fit: 'slice', idPrefix: 'rt' + g });
}
// every minute: when any muscle's hours or colour change, the page is drawn again quietly (no entrance motion); an open window refreshes in place
const recSig = () => { const tr = RecoveryPlus.compute().tr; return RecoveryCore.HEADS21.map(h => tr.heads[h].state + ':' + Math.ceil(tr.heads[h].hours || 0)).join(',') + '|' + injShown().length; };
function recTick(){
  const v = $('gRecV'); if(!v || !v.isConnected){ clearInterval(REC_T); return; }
  if(document.hidden || v.classList.contains('hide')) return;
  const sig = recSig(); if(sig === REC_SIG) return; REC_SIG = sig;
  v.classList.add('rxquiet'); renderRecovery(); setTimeout(() => v.classList.remove('rxquiet'), 1200);
}

// 0.7.2: the new body (Body Muscles by Ivan Vulović, Apache 2.0, rounded shapes; data in js/data/gym-anatomy.js).
// A body-coloured outline sits behind, so the gaps between muscles read as lines. Female users keep the older drawing until there is a female source.
const gymBmVal = (heads, mu) => Math.max(0, ...heads.map(h => +(mu || {})[h] || 0));
const gymBmSides = { f: new Set(GYM_BM.f.mus.flatMap(([k]) => GYM_BM_HEADS[k])), b: new Set(GYM_BM.b.mus.flatMap(([k]) => GYM_BM_HEADS[k])) };
function gymBodySVG(o){
  const mode = o.mode || 'plain', region = o.region, gcol = o.colors || {}, mu = o.mu || {}, max = o.muMax || 60;
  const live = h => mode === 'rec' || mode === 'plain' || !region || (o.groupRegion && o.groupRegion(ANAT_HEAD_GROUP[h]) === region);
  const shape = ([k, d]) => { const hs = GYM_BM_HEADS[k], h = hs[0], g = ANAT_HEAD_GROUP[h], on = live(h), tap = mode === 'pick' && on;
    let fill = '', op = 1, cls = '';
    if(mode === 'rec'){ fill = gcol[g] || ''; if(!fill) cls = 'gbm-off'; else if(o.lows && o.lows.has(g)) cls = 'mlow'; }
    else if(mode === 'mu'){ const v = gymBmVal(hs, mu); if(v > 0){ if(o.tint) fill = HEAD_COL[hs.find(z => (+mu[z] || 0) > 0) || h]; else cls = 'gbm-on'; op = .35 + .65 * Math.min(1, v / max); } else cls = 'gbm-off'; }
    else if(mode === 'select'){ const m = o.muscleOf(h, hs); return m ? `<path d="${d}" class="cxm" data-cm="${m}" style="--cmc:${o.colorOf(m)}"/>` : `<path d="${d}" class="gbm-off" style="pointer-events:none"/>`; }
    else if(mode === 'pick'){ if(on) fill = HEAD_COL[h]; else cls = 'gbm-off'; }
    else fill = HEAD_COL[h];
    return `<path d="${d}"${cls ? ` class="${cls}"` : ''}${fill ? ` fill="${fill}"` : ''}${op < 1 ? ` fill-opacity="${op.toFixed(2)}"` : ''}${tap ? ` data-hh="${h}" data-g="${g}" style="cursor:pointer"` : ' style="pointer-events:none"'}/>`; };
  const fig = (side, ox, label) => `<g transform="translate(${ox} 0)"><path class="gbm-edge" d="${GYM_BM[side].base}" style="pointer-events:none"/><path class="gbm-base" d="${GYM_BM[side].base}" style="pointer-events:none"/>${GYM_BM[side].mus.map(shape).join('')}
      ${o.labels === false || o.side ? '' : `<text x="100" y="460" text-anchor="middle" fill="var(--t-muted)" font-size="13" font-family="var(--font)">${label}</text>`}</g>`;
  if(o.side){
    const vb1 = o.vb || (o.half === 'up' ? '24 4 152 250' : o.half === 'low' ? '24 196 152 250' : '0 0 200 446');
    return `<svg viewBox="${vb1}" width="${o.w || 46}" height="${o.h || 56}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${fig(o.side, 0, '')}</svg>`;
  }
  const vb = o.half === 'up' ? '22 4 336 262' : o.half === 'low' ? '22 196 336 252' : `0 0 420 ${o.labels === false ? 446 : 468}`;
  return `<svg viewBox="${vb}" width="100%" style="max-width:${o.max || 380}px;display:block;margin:0 auto" aria-hidden="true">${fig('f', 0, o.front || 'Front')}${fig('b', o.half ? 160 : 220, o.back || 'Back')}</svg>`;
}

function anatomySVG(o){
  o = o || {};
  if(!(o.fem !== undefined ? o.fem : profile.sex === 'f')) return gymBodySVG(o);
  const mode = o.mode || 'plain', region = o.region, gcol = o.colors || {}, idp = o.idp || 'an';
  const fill = h => { const g = ANAT_HEAD_GROUP[h];
    if(mode === 'rec') return gcol[g] || '#3a4048';
    if(mode === 'mu') return (o.mu || {})[h] > 0 ? (o.tint ? HEAD_COL[h] : '#c6f432') : '#3a4048';   // how much each head works: lime (tint: the muscle's colour), brighter = more
    if(mode === 'pick'){ const reg = o.groupRegion ? o.groupRegion(g) : null; return !region || reg === region ? HEAD_COL[h] : '#3a4048'; }
    return HEAD_COL[h]; };
  const live = h => mode === 'rec' || mode === 'plain' || !region || (o.groupRegion && o.groupRegion(ANAT_HEAD_GROUP[h]) === region);
  const fem = o.fem !== undefined ? o.fem : profile.sex === 'f', W_ = d => fem ? femWarp(d) : d;
  const sel = mode === 'select' ? h => o.muscleOf(h, [h]) : null;   // creator: the muscle each shape stands for; colours come from CSS
  const half = side => ANAT[side].map(([h, d]) => sel ? (sel(h) ? `<path d="${W_(d)}" class="cxm" data-cm="${sel(h)}" style="--cmc:${o.colorOf(sel(h))}" stroke="#0d0f12" stroke-width="1.3" stroke-linejoin="round"/>` : '') : `<path d="${W_(d)}" class="${mode === 'rec' && o.lows && o.lows.has(ANAT_HEAD_GROUP[h]) ? 'mlow' : ''}" data-hh="${live(h) ? h : ''}" data-g="${live(h) ? ANAT_HEAD_GROUP[h] : ''}" fill="${fill(h)}" fill-opacity="${mode === 'mu' ? ((o.mu || {})[h] > 0 ? .3 + .7 * Math.min(1, o.mu[h] / (o.muMax || 60)) : .5) : live(h) ? .95 : .45}" stroke="#0d0f12" stroke-width="1.3" stroke-linejoin="round" style="${mode === 'mu' && !o.tint && (o.mu || {})[h] > 0 ? 'fill:var(--t-accent);' : ''}${live(h) ? 'cursor:pointer' : 'pointer-events:none'}"/>` +
      `<path d="${d}" fill="url(#${idp}shade)" style="pointer-events:none"/>`).join('') +
    `<path d="${W_(ANAT_FIBRES[side])}" fill="none" stroke="rgba(255,255,255,.16)" stroke-width=".8" stroke-linecap="round" style="pointer-events:none"/>`;
  const skin = `<g fill="#2b3036" stroke="#1a1d21" stroke-width="1" style="pointer-events:none">${ANAT_SKIN.map(d => `<path d="${W_(d)}"/>`).join('')}${ANAT_SKIN_ELL.map(([cx, cy, rx, ry]) => `<ellipse cx="${fem ? femX(cx, cy) : cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`).join('')}</g>`;
  const fig = (side, ox, label) => `<g transform="translate(${ox} 0)">
      <g style="pointer-events:none">${fem ? '<path d="M78 40 C76 14 124 14 122 40 C124 62 126 78 118 86 L82 86 C74 78 76 62 78 40 Z" fill="#23272c"/>' : ''}<ellipse cx="100" cy="36" rx="${fem ? 19 : 21}" ry="${fem ? 24.5 : 26}" fill="#2b3036" stroke="#1a1d21"/><path d="M86 54 L114 54 L121 77 L79 77 Z" fill="#2b3036"/></g>
      ${skin}<g transform="translate(200 0) scale(-1 1)">${skin}</g>
      ${half(side)}<g transform="translate(200 0) scale(-1 1)">${half(side)}</g>
      ${o.labels === false || o.side ? '' : `<text x="100" y="438" text-anchor="middle" fill="#8b949c" font-size="13" font-family="system-ui">${label}</text>`}</g>`;
  if(o.side){   // one figure only (mini maps): front or back, whole or half
    const vb1 = o.vb || (o.half === 'up' ? '24 4 152 250' : o.half === 'low' ? '24 196 152 250' : '0 0 200 446');
    return `<svg viewBox="${vb1}" width="${o.w || 46}" height="${o.h || 56}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs><radialGradient id="${idp}shade" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs>${fig(o.side, 0, '')}</svg>`;
  }
  const vb = o.half === 'up' ? '22 4 336 262' : o.half === 'low' ? '22 196 336 252' : '0 0 420 446';   // 0.6.4: half a body, bigger
  return `<svg viewBox="${vb}" width="100%" style="max-width:${o.max || 380}px;display:block;margin:0 auto" aria-hidden="true">
    <defs><radialGradient id="${idp}shade" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient></defs>
    ${fig('f', 0, o.front || 'Front')}${fig('b', o.half ? 160 : 220, o.back || 'Back')}</svg>`;
}

function drawRecipeBox(){
  $('recipeBox').classList.add('hide');
  $('recipeShow').classList.toggle('hide', !D.recipe);
  if(D.recipe) $('recipeShow').innerHTML = recipeHtml(D.recipe, true) + `<button class="linkbtn" id="dropRecipe">${t('noThanks')}</button>`;
}

function applyRecipe(r, own){
  D.recipe = { title: r.title || $('cName').value.trim(), servings: r.servings || null, minutes: r.minutes || null, steps: r.steps || [], own: !!own,
    ingredients: (r.ingredients || []).map(i => ({ name: i.name, grams: Number(i.grams) > 0 ? r1(Number(i.grams)) : null, note: i.note || null })) };
  D.rows = D.rows.filter(x => x.ref || x.grams);
  (r.ingredients || []).forEach(i => D.rows.push({ key: uid(), ref: matchIng([i.name, i.name_en]), grams: Number(i.grams) > 0 ? r1(Number(i.grams)) : null, wanted: i.name }));
  if(!D.rows.length) D.rows.push(newRow());
  if(!$('cName').value.trim() && r.title) $('cName').value = r.title;
  drawRecipeBox(); drawRows(); cookStep(true);
}

// Week Planner (owner, 24 Dec 2026): each day is just Gym or Rest. Gym opens the card a little (css .wpmore) and shows one pill: Add Workout Plan, or the
// chosen workout (tap = change it, the cross inside it takes it off) with its time in a second pill on the right (owner, 27 Dec 2026: gymPlan[wd].time, may be
// unset). No Advanced switch, no work hours (old saved ones stay in gymPlan, unread). The time is never part of the pill's html: a redraw must not close the phone's time wheel.
// The cards are drawn once and then only patched, so the card and the Gym / Rest knob can glide.
const planTpl = wd => { const p = gymPlan[wd]; return p && p.tpl && p.tpl !== 'rest' && p.tpl !== 'gym' ? tpls.find(x => x.id === p.tpl) || null : null; };
function renderGymPlan(){
  const tk = todayKey(), twd = new Date(tk + 'T12:00:00').getDay(), monday = addDays(tk, -((twd + 6) % 7)), V = $('gPlanV'), order = [1, 2, 3, 4, 5, 6, 0], names = t('wdFull').split(' ');
  if(V.dataset.lang !== lang || !V.firstElementChild){ V.dataset.lang = lang;
    V.innerHTML = order.map(wd => `<div class="daycard" data-wd="${wd}"><div class="dch"><b>${names[wd]}</b><span class="dcdone"></span></div>
      <div class="seg wpseg"><button type="button" data-wpset="gym">${t('gymL')}</button><button type="button" data-wpset="rest">${t('restDayS')}</button></div>
      <div class="wpmore"><div class="wpmin"><div class="wpplan"></div></div></div></div>`).join(''); }
  order.forEach((wd, i) => { const c = V.querySelector(`[data-wd="${wd}"]`), p = gymPlan[wd] || {}, tp = planTpl(wd), gym = p.tpl === 'gym' || !!tp, more = c.querySelector('.wpmore');
    c.classList.toggle('today', wd === twd);
    setHTML(c.querySelector('.dcdone'), sessions.some(s => s.date === addDays(monday, i)) ? `<span class="chip ok">${svgIcon('check', 12, 2.6)} ${t('trained')}</span>` : '');
    [['gym', gym], ['rest', p.tpl === 'rest']].forEach(([k, on]) => { const b = c.querySelector(`[data-wpset="${k}"]`); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    more.classList.toggle('on', gym); more.inert = !gym;
    if(gym) setHTML(more.querySelector('.wpplan'), tp ? `<div class="wpadd has"><button type="button" class="wpname" data-wpadd>${gymIco('card', 20, 1.8)}${mqHtml(esc(tp.name))}</button><button type="button" class="wprm" data-wprm aria-label="${t('remove')}">${svgIcon('x', 16, 2.2)}</button></div><label class="wpclk">${svgIcon('clock', 16, 2)}<span></span><input type="time" class="remtime" data-wptime aria-label="${esc(names[wd] + ' · ' + t('workoutAt'))}"></label>`
      : `<button type="button" class="wpadd" data-wpadd>${svgIcon('plus', 18, 2.2)}<span>${t('wpAddPlan')}</span></button>`);
    const ti = gym && tp && more.querySelector('[data-wptime]'); if(ti){ if(document.activeElement !== ti) ti.value = p.time || ''; ti.previousElementSibling.textContent = fmtClock(p.time) || t('wpTime'); } });
}
// Add Workout Plan window (#ovWpPick): Empty Workout (build one now), Saved Workouts, Past Workouts. A past workout is first saved as a new saved workout
// (or the same one is reused when it is already saved); the past workout itself is never changed.
let WPD = null, WPNEW = null;   // WPD: the weekday being picked; WPNEW: the weekday waiting for the workout that is being built right now
const pastList = () => sessions.slice().sort((a, b) => b.start.localeCompare(a.start));
const sesSavable = s => (s.exercises || []).some(x => !isCardio(x.exId));
function openWpPick(wd){ WPD = wd; const cur = planTpl(wd), past = pastList().filter(sesSavable);
  const row = (a, n, sub, on) => `<button type="button" class="strow${on ? ' today' : ''}" ${a}><span class="t"><b>${esc(n)}</b><small>${sub}</small></span></button>`;
  $('wpkTitle').innerHTML = svgIcon('calendar', 22, 1.9) + '<span>' + esc(t('wpAddPlan')) + '</span>';
  $('wpkBody').innerHTML = `<button class="pop-pill" type="button" data-wpnew>${svgIcon('emptywk', 22, 1.9)}<span>${t('tnEmpty')}</span></button>`
    + (tpls.length ? `<h3 class="pop-dl">${t('savedTpls')}</h3>` + tpls.map(x => row(`data-wptpl="${esc(x.id)}"`, x.name, nExT(x.exercises.length), x === cur)).join('') : '')
    + (past.length ? `<h3 class="pop-dl">${t('pastWorkouts')}</h3>` + past.map(s => row(`data-wpses="${esc(s.id)}"`, s.name || typeLabel_(inferDayType(s.exercises)), `${fmtDate(s.start)} · ${nExT(s.exercises.length)}`)).join('') : '');
  $('wpkBody').scrollTop = 0; open('ovWpPick'); }
function setPlanTpl(wd, id){ gymPlan[wd] = { ...(gymPlan[wd] || {}), tpl: id }; saveG('plan'); renderAll(); }
// a past workout as a saved workout's exercise list (old records can miss reps or rest)
function sesTplRows(ses){ return ses.exercises.filter(x => !isCardio(x.exId)).map(x => { const ex = exById(x.exId) || {}, rest = x.rest || ex.rest || 90;
  return { exId: x.exId, sets: (x.sets || []).filter(isMainSet).length || 3, reps: x.reps || defReps(rest), rest, ...(x.ss ? { ss: x.ss } : {}), ...(x.uni ? { uni: true } : isUni(x.exId) ? { uni: false } : {}) }; }); }
function tplFromPast(ses){ const own = ses.tplId && tpls.find(x => x.id === ses.tplId); if(own && !tplChangeOf(ses)) return own;
  const key = l => JSON.stringify(l.map(e => [e.exId, +e.sets, String(e.reps), +e.rest, e.ss || null])), rows = sesTplRows(ses), same = tpls.find(x => key(x.exercises) === key(rows)); if(same) return same;
  const tp = { id: uid(), name: svFreeName(ses.name || typeLabel_(inferDayType(ses.exercises))), type: inferDayType(ses.exercises), exercises: rows }; tpls.push(tp); saveG('tpl'); return tp; }

// Gym Buddy's own line icons (same stroke style as svgIcon): card = an old-console memory card (game save), work = a work bag
const GYM_ICON = {
  card: '',   // filled in just below by memCard('workouts'): the memory card with the diagonal dumbbell
  qr: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><path d="M14 14h2.5v2.5M20.5 14v.01M14 20.5h.01M17.2 17.2v3.3h3.3v-3.3z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  arrUp: '<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>', arrDown: '<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>',   // Refinements #7: trend arrows
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  // V27 picker: Reset Filters (one round arrow) and the mark of your own exercise (a puzzle piece)
  reset: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4.4h-4.4"/>',
  minus: '<path d="M5 12h14"/>',
  puzzle: '<path d="M9 3H5a2 2 0 0 0-2 2v4h2a2 2 0 0 1 0 4H3v6a2 2 0 0 0 2 2h5v-2a2 2 0 0 1 4 0v2h5a2 2 0 0 0 2-2v-5h-2a2 2 0 0 1 0-4h2V5a2 2 0 0 0-2-2h-5v2a2 2 0 0 1-4 0V3z"/>',
  work: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7"/><path d="M3 12.5h18"/><path d="M10.5 12.5v1.5h3v-1.5"/>' };
// Patch 20 (#59): saved things are a microSD-style memory card with a line drawing on it. The drawing is one of the app's own svgIcon()
// shapes, fitted into the card's free area (BB = that icon's box on its 24-grid) and centred with even space round it. Line weight stays 1.0.
// Only 'workouts' is used today; the others are the approved family for later "save" features (meal, recipe, shopping, fridge, supplements, day plan, progress).
const MEMCARD_BODY = '<path d="M7.8 2.5H17.5A1.5 1.5 0 0 1 19 4V20.5A1.5 1.5 0 0 1 17.5 22H5.8A1.5 1.5 0 0 1 4.3 20.5V13.8H5.6V11.8H4.3V10.2L6.3 8V4A1.5 1.5 0 0 1 7.8 2.5Z"/><path d="M8.2 4.6v3.8M10.4 4.6v3.8M12.6 4.6v3.8M14.8 4.6v3.8M17 4.6v3.8" stroke-width="1.4"/>';
const MEMCARD_BB = { workouts: [1.75, 1.75, 20.51, 20.51], bowl: [3, 3.5, 18, 17.5], pot: [2, 3.5, 20, 16.5], cart: [3, 4, 17.1, 16.9], fridge: [6, 3, 12, 18], capsule: [2.81, 2.81, 18.38, 18.38], today: [4, 4, 16, 16], progress: [3, 3, 18, 18] };
function memCard(k){ const [x, y, w, h] = MEMCARD_BB[k] || MEMCARD_BB.workouts, f = 8.2 / Math.max(w, h);
  return MEMCARD_BODY + `<g transform="translate(${(12.1 - f * (x + w / 2)).toFixed(2)} ${(15.2 - f * (y + h / 2)).toFixed(2)}) scale(${f.toFixed(3)})" stroke-width="${(1 / f).toFixed(2)}">${ICON[k] || ICON.workouts}</g>`; }
GYM_ICON.card = memCard('workouts');
const gymIco = (k, size, sw) => `<svg width="${size || 22}" height="${size || 22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GYM_ICON[k]}</svg>`;

// ---------- Workout Library: starts empty, pick a type ----------
// Patch 20/21 (#59, #60 row): the muscle groups a saved workout trains, biggest first, in the app's group colours (GROUPS)
function tplGroups(x){ const g = {}; let tot = 0;
  (x.exercises || []).forEach(e => { const ex = exById(e.exId); Object.entries((ex && ex.mu) || {}).forEach(([h, v]) => { const k = HEADS[h] && HEADS[h][2]; if(k && GROUPS[k]){ g[k] = (g[k] || 0) + v; tot += v; } }); });
  return Object.entries(g).filter(([, v]) => v / tot >= .08).sort((a, b) => b[1] - a[1]).map(([k]) => k); }
function renderTpls(){
  const saved = tpls.length ? `<div class="list" style="margin-top:6px">${tpls.map(x => {
    const n = x.exercises.length, gs = tplGroups(x);
    return `<div class="card" data-tp="${x.id}"><div class="ficon lic svic">${gymIco('card', 34, 1.5)}</div><div class="body">
      <div class="tpl1"><span class="name svname tpmg tptt"><span class="tpmgi">${esc(x.name)}</span></span><i class="tpdot" aria-hidden="true"></i><span class="rmeta">${nExT(n)}</span></div>
      ${gs.length ? `<div class="tpmg"><div class="tpmgi">${gs.map(k => `<span><i style="background:${GROUPS[k][3]}"></i>${esc(GROUPS[k][lang === 'el' ? 1 : 0])}</span>`).join('')}</div></div>` : ''}</div>
      <button class="tpqr" data-qr-tp aria-label="${t('wqShowL')}">${gymIco('qr', 22, 2)}</button></div>`; }).join('')}</div>` : `<div class="empty" style="margin-top:6px">${t('libEmpty')}</div>`;
  const past = pastList();
  const pastHtml = past.length ? `<div class="list" style="margin-top:6px">${past.map(s => `<div class="card" data-ses="${s.id}"><div class="ficon lic">${svgIcon('workouts', 22, 1.8)}</div><div class="body">
      <div class="name">${esc(s.name)}</div><div class="rmeta">${fmtDate(s.start)} · ${s.mins} min · ${nExT(s.exercises.length)}${s.vol ? ' · ' + s.vol.toLocaleString() + ' kg' : ''}</div></div>
      ${sesSavable(s) ? `<button class="tpqr" type="button" data-sessave aria-label="${t('smSaveTpl')}">${gymIco('card', 24, 1.6)}</button>` : ''}</div>`).join('')}</div>`
    : `<p class="hint">${t('noPast')}</p>`;
  // Patch 21 (#61): both sections are always open. Dec 2026 (owner): no more 3-row windows that scroll on their own; every row is on the page and the whole page scrolls
  const sec = (k, title, n, body) => `<section class="libsec" data-libsec="${k}"><div class="libh"><b>${title}</b><span class="fn">${n}</span>${k === 'saved' && past.length ? `<button type="button" class="libjump" data-libjump>${t('libPast')}${svgIcon('chevD', 16, 2.2)}</button>` : ''}</div><div class="libscroll" data-libscroll="${k}">${body}</div></section>`;
  $('gTplV').innerHTML = sec('saved', t('savedWorkouts'), tpls.length, saved) + sec('past', t('pastWorkouts'), past.length, pastHtml);
  libFit();
}
function nExT(n){ return t(n === 1 ? 'nEx1' : 'nEx', { n }); }   // 1 Exercise / 2 Exercises
function tpmgScroll(){ document.querySelectorAll('#gTplV .tpmg').forEach(m => { const i = m.firstElementChild, d = i ? i.scrollWidth - m.clientWidth : 0;
  m.classList.toggle('ov', d > 2); if(d > 2){ i.style.setProperty('--tpd', '-' + d + 'px'); i.style.setProperty('--tpt', Math.max(6, d / 12) + 's'); } }); }
function libFit(){ tpmgScroll(); }   // the long muscle-group lines slide; redone on resize (the lists themselves no longer have a height of their own)
addEventListener('resize', () => { clearTimeout(libFit.tm); libFit.tm = setTimeout(libFit, 150); });

// ---------- "What next?" understands push / pull / bro-split days ----------
function nextSuggestions(){
  if(!active) return [];
  // Engines 1.0 fix 3: nothing that loads a muscle that hurts right now; a muscle with no other exercise left gives its place to the next one
  const used = new Set(active.exercises.map(x => x.exId)), av = AthleteGuard.avoid(), pool = EX().filter(e => !used.has(e.id) && e.mu && !(av && av(e.id)));
  const ses = hitsFrom([active], true), own = hitsFrom([active], true, true), week = hitsFrom(sessions.filter(s => -daysUntil(s.date) <= 6), false), ty = active.type;
  const want = h => { if(h === 'cardio') return false; if(TYPE_HEADS[ty]) return TYPE_HEADS[ty].includes(h); const r = GROUPS[HEADS[h][2]][2];
    return ty === 'full' || (workKind(ty) === 'legs' ? r === 'low' : r === 'up'); };
  const heads = Object.keys(HEADS).filter(want).filter(h => h !== 'forearms' && h !== 'lower_back')
    .map(h => ({ h, s: ses[h] || 0, w: week[h] || 0 })).filter(x => (own[x.h] || 0) < 2 && pool.some(e => (e.mu[x.h] || 0) >= 50)).sort((a, b) => (a.s * 3 + a.w) - (b.s * 3 + b.w)).slice(0, 4);
  return heads.map(x => ({ ...x, ex: pool.filter(e => (e.mu[x.h] || 0) >= 50).sort((a, b) => (exHistory(b.id).length - exHistory(a.id).length) || (b.mu[x.h] - a.mu[x.h]) || (b.rest - a.rest)).slice(0, 3) })).filter(x => x.ex.length);
}

// exercise list = compact rows: mini muscle map (the heads it works, lit by %), name, Muscle Usage, ⓘ, coloured equipment edge
const MINI = new Map();
function miniMap(x, tint){   // tint (V27 picker cards): the worked muscles in their own muscle colour (Petros: now always, on the RECOVERY+ figure)
  const k = x.id + recSex() + (tint ? 't' : ''); if(MINI.has(k)) return MINI.get(k);
  const svg = raExerciseSVG(x.mu || {}, { sex: recSex(), thumb: true, colours: HEAD_COL, idPrefix: 'mm' + (tint ? 't' : '') + x.id.replace(/\W/g, ''), w: tint ? 104 : 46, h: tint ? 116 : 56, aspect: tint ? 104 / 116 : 46 / 56 });
  MINI.set(k, svg); return svg;
}
const PK_IN = () => `<span class="exin" aria-hidden="true">${svgIcon('check', 18, 2.6)}</span>`;   // 0.7.9.6: already in this workout
function exTiles(list, key, vias, have){ have = have || new Set();
  return `<div class="exrows">${list.map(x => { const pct = key ? exScore(x, key) : (x.mu || {})[x.h] || 0;
    return `<button class="exrow${have.has(x.id) ? ' in' : ''}" data-ex="${x.id}" style="--eq:${EQ_COL[x.e] || '#8b949c'}"><span class="mm">${isCardio(x.id) ? exIcon(x, 40) : miniMap(x)}</span>
      <span class="exn"><b>${esc(exName(x))}</b>${vias && vias[x.id] ? `<small class="exalso">${t('exAlso', { n: esc(exTitle(vias[x.id])) })}</small>` : ''}<small>${eqIcon(x.e, 13)} ${EL(x.e)}${isCardio(x.id) ? '' : ` · ${t('muUse', { p: pct })}`}</small></span>${have.has(x.id) ? PK_IN() : ''}<span class="iinfo" data-exinfo="${x.id}" role="button" aria-label="${t('gInfoL')}">${svgIcon('info', 18, 2)}</span></button>`; }).join('')}</div>`;
}

// 0.7.9: cardio list starts with the machines people use most
const CARDIO_FIRST = ['treadmill', 'bike', 'rower', 'elliptical', 'stairs', 'walking'], cardioRank = id => { const i = CARDIO_FIRST.indexOf(id); return i < 0 ? 99 : i; };
// gym-day card on Today (0.6.9): can't be hidden. Workout (today only) opens today's planned workout; Resume while one is running; Done once trained.
// The gym-day card on My Food Log is one slim pill as wide as its content, centred (owner 22 Dec): "Gym Day" / "Rest Day" (no icon, owner 31 Dec; only Away Mode has its plane), then a red
// Skip and an accent Workout, both press and hold. Nothing else goes in here: no workout name, no time, no second line (owner rule); the streak is not on this page (owner 31 Dec).
function renderTodayRec(){
  const el = $('dRec'); if(el) el.innerHTML = '';
  const isToday = daysUntil(curDay) === 0, di = dayInfo(curDay), live = !!active && active.date === curDay, skipped = !!(days[curDay] && days[curDay].skipped);
  let lab, btns = '', gym = false, aw = false;
  if(di.type === 'gym'){ gym = true; lab = t('gdGym');
    if(isToday && live) btns = `<button class="gymstartbtn" type="button" data-gymresume>${t('gdResume')}</button>`;
    else if(!live && sessions.some(s => s && s.date === curDay)) btns = `<span class="gddone">${svgIcon('check', 14, 3)}${t('gdDone')}</span>`;   // trained that day: a gold Done, nothing left to skip or start
    else if(!live) btns = `<button class="skipbtn" type="button" data-skipday>${t('skipGym')}</button>` + (isToday && !active ? `<button class="gymstartbtn" type="button" data-gymstart>${t('gdWorkout')}</button>` : ''); }
  else if(skipped){ lab = t('gymSkipped'); btns = `<button class="undobtn" type="button" data-unskip>${t('undo')}</button>`; }
  else{ lab = t('gdRest');   // a rest day has no Skip, but a Workout bubble (or Resume) when you feel like training anyway
    if(isToday) btns = live ? `<button class="gymstartbtn" type="button" data-gymresume>${t('gdResume')}</button>` : !active ? `<button class="gymstartbtn" type="button" data-gymstart>${t('gdWorkout')}</button>` : ''; }
  if(Away.isOff(curDay) && !live && !sessions.some(s => s.date === curDay)){ gym = false; aw = true; lab = t('awShort');   // Away Mode: the line says so, one tap to see or end it
    btns = `<button class="undobtn" type="button" data-away>${t('awDetails')}</button>` + (isToday && !active ? `<button class="gymstartbtn" type="button" data-gymstart>${t('gdWorkout')}</button>` : ''); }
  $('dBlocks').innerHTML = `<div class="remind gdline${gym ? ' gym' : ' rest'}">${aw ? `<span class="gymdayic aw">${svgIcon('plane', 24, 2)}</span>` : ''}<b class="gdlab">${esc(lab)}</b>${btns ? `<div class="gymdaybtns">${btns}</div>` : ''}</div>`;
  const sk = $('dBlocks').querySelector('[data-skipday]'), go = $('dBlocks').querySelector('[data-gymstart]');   // owner 22 Dec: both are press and hold, so a stray tap never skips or starts
  if(sk) holdButton(sk, 700, 'holdSkip', () => skipGymDay());
  if(go) holdButton(go, 500, 'holdStart', () => gymStartToday());
  if(typeof drawStkBubs === 'function') drawStkBubs();    // the streak on Database and Gym Buddy follows an added / removed workout
  gdFit();
}
// the pill never cuts its words: when they do not fit (long language, wide phone font, small screen) it gets tighter in two steps
function gdFit(){ const L = document.querySelector('#dBlocks .gdline'); if(!L || !L.offsetWidth) return; L.classList.remove('tight', 'tighter');
  const lab = L.querySelector('.gdlab'), cut = () => lab.scrollWidth > lab.clientWidth || L.scrollWidth > L.clientWidth;
  if(cut()) L.classList.add('tight'); if(cut()) L.classList.add('tighter'); }

// Start on the gym-day card: today's planned workout straight away; no plan → the same Saved Workouts sheet as the Gym tab's Start
function gymStartToday(){
  if(active) return openSession();
  if(!tpls.length) return startSession(null);   // else always the list (the planned one first), never a preset on its own
  $('gStart').click();
}

// ---------- workout streak: the weekly streak lives in js/streak.js (Change #13); this file only draws it ----------
// Streak flame (owner note 10; redrawn 21 Dec 2026 in the food icon style: dark outline, shaded colours; no white shine line on it, owner 22 Dec): a living flame that grows with the streak.
//   colour: Out 0 (the fire is out: the same flame cold and grey, standing still, no glow, no sparks) · Ember 1 · Crimson 10 · Azure 20 · Violet 50 · Emerald 100 · Frost 150 · Rose 200 · Ultraviolet 250 · Starfire 300 ·
//           Golden Crown 365 (gold fire with neon flames burning inside it; the neon changes colour every 365 days)
//   intensity (lv 0–4, 5 = a year): 5 a lick of fire breaks off the tip, breathing glow · 15 embers · 30 flare-ups + a second lick · 100 white-hot core
//   150–300 each add their own touch (drifting embers, heartbeat, colour shift, a star glint at the tip)
// The fire is three tongues; waves travel up each one and sway more towards its tip, and the inner fire follows a beat later. Every layer is a shape
// redrawn as a smooth loop of 36 frames (SVG animate). The glow and the neon aura sit in still layers behind it, so a phone never re-blurs them
// while the flame moves. A year and up is its own, violent fire: five gold tongues that lash up in turn, neon tongues whipping inside and between them,
// eruptions, a double-length loop (72 frames). Nothing blinks: brightness only ever changes slowly (owner 21 Dec). Colours (Light-safe numbers) live in workout.css (.fl-<key>).
const FLAME_TIERS = [[365, 'gold', 5, ''], [300, 'star', 4, 'glint'], [250, 'uv', 4, 'shift'], [200, 'rose', 4, 'beat'], [150, 'frost', 4, 'frost'],
  [100, 'emerald', 4, ''], [50, 'violet', 3, ''], [30, 'azure', 3, ''], [20, 'azure', 2, ''], [15, 'crimson', 2, ''], [10, 'crimson', 1, ''], [5, 'ember', 1, ''], [1, 'ember', 0, ''], [0, 'out', 0, '']];
const FLAME_NEON = 8;   // the neon fire after a year, one per year in turn: red, blue, yellow, green, violet, pink, turquoise, all three (blue, red, yellow) at once
function flameTier(n){ n = Math.max(0, Math.floor(+n || 0)); const r = FLAME_TIERS.find(x => n >= x[0]);
  return { key: r[1], lv: r[2], sig: r[3], year: n >= 365 ? Math.floor(n / 365) : 0 }; }
// the colour classes of a streak: put them on the number next to the flame (class "flnum") so it takes the flame's colour
function flameCls(n){ const f = flameTier(n); return 'fl-' + f.key + (f.year ? ' fl-n' + ((f.year - 1) % FLAME_NEON) : ''); }
const FLAME_STEPS = 36;
// a tongue: root x0,y0 → tip x1,y1 · w half width · bend sideways bow · h how much the tip rises and falls · s how far it sways · k waves along it · c waves per loop
const FLAME_TONGUES = [{ x0: 32, y0: 77, x1: 38, y1: 5, w: 23.5, bend: -7, h: 4.2, s: 6.5, k: 0.95, c: 2, ph: 0, body: 1 },
  { x0: 23, y0: 66, x1: 13, y1: 25, w: 10, bend: -5, h: 5.5, s: 4, k: 0.8, c: 3, ph: 2.1 }, { x0: 42, y0: 66, x1: 54, y1: 33, w: 9.5, bend: 5, h: 5, s: 3.6, k: 0.8, c: 3, ph: 4.4 }];
// the year fire (v = violent: a tongue lashes up fast, whips at the tip and drops back): gold · neon between the gold tongues · neon inside · its hot middle
const FLAME_YEAR = { o: [{ x0: 32, y0: 77, x1: 36, y1: -1, w: 22.5, bend: -5, h: 11, s: 9, k: 1.15, c: 4, ph: 0, body: 1, v: 1 },
    { x0: 21, y0: 67, x1: 10, y1: 18, w: 10, bend: -5, h: 13, s: 6, k: 1, c: 5, ph: 2.2, v: 1 }, { x0: 43, y0: 67, x1: 56, y1: 22, w: 10, bend: 5, h: 13, s: 6, k: 1, c: 5, ph: 4.6, v: 1 },
    { x0: 16, y0: 69, x1: 0, y1: 42, w: 6.5, bend: -3, h: 9, s: 3.5, k: 0.8, c: 6, ph: 0.9, v: 1 }, { x0: 48, y0: 69, x1: 64, y1: 44, w: 6.5, bend: 3, h: 9, s: 3.5, k: 0.8, c: 6, ph: 3.4, v: 1 }],
  b: [{ x0: 25, y0: 60, x1: 21, y1: 4, w: 8.5, bend: -3, h: 13, s: 7, k: 1, c: 5, ph: 5.2, v: 1 }, { x0: 40, y0: 60, x1: 49, y1: 8, w: 8.5, bend: 3, h: 13, s: 7, k: 1, c: 5, ph: 1.4, v: 1 }],
  m: [{ x0: 32, y0: 73.5, x1: 34, y1: 15, w: 14.5, bend: -4, h: 10, s: 8, k: 1.1, c: 5, ph: 0.6, body: 1, v: 1 },
    { x0: 25, y0: 67, x1: 18, y1: 31, w: 7, bend: -3, h: 10, s: 5, k: 1, c: 6, ph: 3, v: 1 }, { x0: 39, y0: 67, x1: 47, y1: 34, w: 7, bend: 3, h: 10, s: 5, k: 1, c: 6, ph: 5.4, v: 1 }],
  c: [{ x0: 32, y0: 71.5, x1: 33, y1: 38, w: 8.6, bend: -2, h: 6, s: 5, k: 1.1, c: 5, ph: 0.1, body: 1, v: 1 }] };
const FLAME_BODY = [[0, 0], [0.035, 0.52], [0.12, 0.87], [0.25, 1], [0.4, 0.86], [0.56, 0.56], [0.72, 0.32], [0.87, 0.145], [1, 0]], FLAME_SIDE = [[0, 0], [0.1, 0.7], [0.3, 1], [0.55, 0.74], [0.78, 0.36], [1, 0]];   // [how far up, share of the width]
const flameFrames = (() => { const TAU = Math.PI * 2, cache = {}, f = v => Math.round(v * 10) / 10;
  // one tongue at loop position th: [x, y, half width] from root to tip
  const spine = (T, th, lv, o) => { const amp = [0.55, 0.75, 0.9, 1, 1.12, 1.25][lv] * (o.amp || 1), q = T.ph + (o.lag || 0), sx = o.sx || 1, sy = o.sy || 1;
    if(T.v){ const up = Math.sin(th * T.c + q), lash = 1.35 * Math.pow(0.5 + 0.5 * up, 2.4) - 0.4 + 0.2 * Math.sin(th * (T.c + 3) + q * 2.3), grip = 1 + 0.05 * Math.cos(th * T.c + q);   // fast up, slow back
      return (T.body ? FLAME_BODY : FLAME_SIDE).map(([u, w]) => { const wave = 0.7 * Math.sin(TAU * T.k * u - th * T.c + q) + 0.45 * Math.sin(TAU * T.k * 1.9 * u - th * (T.c + 2) + q * 1.7);
        return [T.x0 + (T.x1 - T.x0) * u * u + T.bend * Math.sin(Math.PI * u) * (T.body ? u : 1) + T.s * Math.pow(u, 1.2) * wave, T.y0 + (T.y1 - T.h * lash - T.y0) * u, T.w * w * grip * (1 - 0.1 * lash * u)]; }); }
    const rise = amp * T.h * (0.7 * Math.sin(th * T.c + q) + 0.3 * Math.sin(th * (T.c + 1) + q * 2.3)), wide = T.w * sx * (1 + 0.022 * amp * Math.sin(th * T.c + q + 1));
    return (T.body ? FLAME_BODY : FLAME_SIDE).map(([u, w]) => {
      const wave = 0.72 * Math.sin(TAU * T.k * u - th * T.c + q) + 0.28 * Math.sin(TAU * T.k * 1.7 * u - th * (T.c + 1) + q * 1.7);
      const x = T.x0 + (T.x1 - T.x0) * u * u + T.bend * Math.sin(Math.PI * u) * (T.body ? u : 1) + amp * T.s * Math.pow(u, 1.35) * wave, y = T.y0 + (T.y1 - lv * 0.5 - rise - T.y0) * u;
      return [32 + (x - 32) * sx, 77 - (77 - y) * sy - (o.up || 0), wide * w]; }); };
  // a smooth line through points; closed: a sharp corner at index tip
  const smooth = (pts, tip) => { const closed = tip != null, m = pts.length, at = i => closed ? pts[(i + m) % m] : pts[Math.max(0, Math.min(m - 1, i))], seg = [];
    for(let i = 0; i < (closed ? m : m - 1); i++){ const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2), out = closed && i === tip, into = closed && i + 1 === tip;
      const p = out ? b : a, n = into ? c : e, k1 = out ? 0.3 : 1 / 6, k2 = into ? 0.3 : 1 / 6;
      seg.push([b[0] + (c[0] - p[0]) * k1, b[1] + (c[1] - p[1]) * k1, c[0] - (n[0] - b[0]) * k2, c[1] - (n[1] - b[1]) * k2, c[0], c[1]].map(f).join(' ')); }
    return `M${f(pts[0][0])} ${f(pts[0][1])}C${seg.join(' ')}${closed ? 'Z' : ''}`; };
  const shape = P => { const n = P.length - 1; return smooth([...P.map(p => [p[0] + p[2], p[1]]), ...P.slice(1, n).reverse().map(p => [p[0] - p[2], p[1]])], n); };
  const fire = (th, lv, o, lags) => FLAME_TONGUES.map((T, i) => shape(spine(T, th, lv, Object.assign({}, o, { lag: lags[i] })))).join('');
  const edge = (P, a, b, side, inset) => P.slice(a, b + 1).map(p => [p[0] + side * Math.max(0, p[2] - inset), p[1]]);
  return lv => { if(cache[lv]) return cache[lv];
    const L = { o: [], s: [], m: [], c: [], b: [] };
    if(lv === 5){ const N = FLAME_STEPS * 2; for(let i = 0; i <= N; i++){ const th = TAU * (i % N) / N;
        for(const k of ['o', 'b', 'm', 'c']) L[k].push(FLAME_YEAR[k].map(T => shape(spine(T, th, lv, {}))).join('')); } return cache[lv] = L; }
    for(let i = 0; i <= FLAME_STEPS; i++){ const th = TAU * (i % FLAME_STEPS) / FLAME_STEPS, big = 0.607 + lv * 0.0105, body = spine(FLAME_TONGUES[0], th, lv, {});
      L.o.push(fire(th, lv, {}, [0, 0, 0]));                                                          // the whole fire
      const r = edge(body, 1, 4, 1, 0), back = edge(body, 1, 4, 1, 6.5).reverse(); back[0] = r[3]; back[3] = r[0]; L.s.push(smooth(r) + 'L' + smooth(back).slice(1) + 'Z');   // the shaded side
      L.m.push(fire(th, lv, { sx: big, sy: big, up: 3.6, amp: 1.05 }, [-0.55, 0.6, 1]));              // the inner fire, a beat behind
      L.c.push(shape(spine(FLAME_TONGUES[0], th, lv, { sx: 0.36 + lv * 0.025, sy: 0.36 + lv * 0.035, lag: -1.1, amp: 0.9, up: 6.5 }))); }   // the hot core
    return cache[lv] = L; }; })();
// the shared gradients, once per page (colours come from the .fl-<key> classes in workout.css)
function flameDefs(){ if(document.getElementById('flDefs')) return;
  const st = (o, v) => `<stop offset="${o}" style="stop-color:var(${v})"/>`, body = 'gradientUnits="userSpaceOnUse" x1="24" y1="6" x2="38" y2="78"', inner = 'gradientUnits="userSpaceOnUse" x1="32" y1="28" x2="32" y2="76"';
  const g = ['out', 'ember', 'crimson', 'azure', 'violet', 'emerald', 'frost', 'rose', 'uv', 'star', 'gold'].map(k =>
    `<linearGradient id="flG-${k}" class="fl-${k}" ${body}>${st(0, '--fb')}${st(0.45, '--fm')}${st(1, '--fd')}</linearGradient>`
    + `<linearGradient id="flM-${k}" class="fl-${k}" ${inner}>${st(0, '--fb')}${st(0.6, '--fh')}${st(1, '--fb')}</linearGradient>`).join('');
  document.body.insertAdjacentHTML('beforeend', `<svg id="flDefs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs>${g}`
    + `<linearGradient id="flA-uv" class="fl-uv" ${body}>${st(0, '--ab')}${st(0.45, '--am')}${st(1, '--ad')}</linearGradient>`
    + `<mask id="flOutM" maskUnits="userSpaceOnUse" x="-10" y="-10" width="84" height="100"><rect x="-10" y="-10" width="84" height="100" fill="#fff"/><path d="${flameFrames(0).o[0]}" fill="#000"/></mask>`   // streak 0: only what lies outside the flame shows
    + Array.from({ length: FLAME_NEON }, (x, i) => `<linearGradient id="flN-${i}" class="fl-n${i}" ${inner}>${st(0, '--fnh')}${st(0.45, '--fn')}${st(1, '--fnd')}</linearGradient>`).join('')   // the neon fire of each year
    + '</defs></svg>'); }
// size = the flame's height in px. 30 px and up is the big flame (glow, embers, neon aura, shaded side); smaller keeps the fire, the licks and the neon line
function flameIcon(n, size){ flameDefs();
  const f = flameTier(n), s = size || 22, full = s >= 30, out = f.key === 'out', still = out || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const dur = [2.5, 2.3, 2.1, 1.95, 1.8, 3.1][f.lv], fr = flameFrames(f.lv), rest = flameFrames(0).o[0];
  const layer = (k, attrs) => { const v = full ? fr[k] : fr[k].filter((x, i) => i % 2 === 0);   // small flames: every second frame is plenty
    return `<path ${attrs} d="${fr[k][0]}">${still ? '' : `<animate attributeName="d" dur="${dur}s" repeatCount="indefinite" values="${v.join(';')}"/>`}</path>`; };
  const lick = c => `<path class="fl-lk ${c}" d="M0 -9C1 -4 5 -1 5 4C5 8 3 10 0 10S-5 8 -5 4C-5 0 -1 -3 0 -9Z"/>`;   // a lick of fire that breaks off the tip, rises and burns out
  // streak 0 (owner 31 Dec 2026: "the empty outline, but use the outline of the current streak 1 flame"): that flame's outer line only, nothing inside, no number beside it
  const svg = out ? `<svg class="fl-fx" viewBox="0 0 64 80" aria-hidden="true"><path class="fl-o" mask="url(#flOutM)" d="${rest}"/></svg>` : `<svg class="fl-fx" viewBox="0 0 64 80" aria-hidden="true">`
    + (f.year ? layer('b', 'class="fl-nb"') : '')
    + (f.lv >= 1 && !still ? `<g transform="translate(37 14)">${lick('a')}</g>` + (f.lv >= 3 ? `<g transform="translate(16 32)">${lick('b')}</g>` : '') + (f.lv >= 4 ? `<g transform="translate(53 38)">${lick('c')}</g>` : '') : '')
    + layer('o', `class="fl-o" fill="url(#flG-${f.key})"`) + (f.sig === 'shift' ? layer('o', 'class="fl-alt" fill="url(#flA-uv)"') : '')
    + (full && !f.year ? layer('s', 'class="fl-sd"') : '')
    + layer('m', f.year ? `class="fl-ne" fill="url(#flN-${(f.year - 1) % FLAME_NEON})"` : `class="fl-m" fill="url(#flM-${f.key})"`)
    + layer('c', 'class="fl-c"')
    + (full && (f.year || f.sig === 'glint') ? '<path class="fl-gl" d="M42-9l1.4 7.6L51 0l-7.6 1.4L42 9l-1.4-7.6L33 0l7.6-1.4z"/>' : '')
    + '</svg>';
  const back = full && !out ? `<svg class="fl-gw" viewBox="0 0 64 80" aria-hidden="true"><path d="${rest}"/></svg>`
    + (f.year ? `<svg class="fl-ngw" viewBox="0 0 64 80" aria-hidden="true"><path d="${rest}"/></svg>` : '') : '';
  const embers = full && f.lv >= 2 ? '<i class="fl-em a"></i><i class="fl-em b"></i>' + (f.lv >= 3 ? '<i class="fl-em c"></i><i class="fl-em d"></i>' : '')
    + (f.lv >= 4 ? '<i class="fl-em e"></i>' : '') + (f.year ? '<i class="fl-em f"></i>' : '') : '';
  const cls = ['flame', flameCls(n), 'lv' + f.lv, f.sig ? 'sig-' + f.sig : '', f.year ? 'yr' : '', full ? 'fl-full' : 'fl-mini'].filter(Boolean).join(' ');
  return `<span class="${cls}" style="--fs:${s}px"><span class="fl-fw">${back}${embers}${svg}</span></span>`; }
// the burst of sparks when the streak window opens (once per drawing; workout.css .stkburst)
const flameBurst = n => flameTier(n).key === 'out' ? '' : `<span class="stkburst ${flameCls(n)}" aria-hidden="true">${[-78, -48, -20, 14, 42, 70, -104, 100].map((a, i) => `<i style="--a:${a}deg;--d:${[58, 70, 62, 66, 72, 56, 44, 46][i]}px;--w:${i * 25 % 90}ms"></i>`).join('')}</span>`;

function planFor(d){ const wd = new Date(d + 'T12:00:00').getDay(); const p = gymPlan[wd]; if(!p || !p.tpl) return null;
  if(p.tpl === 'rest') return { type: 'rest' };
  if(p.tpl === 'gym') return { type: 'gym', work: 'upper', time: p.time || profile.gymTime || '18:00' };
  const tp = tpls.find(x => x.id === p.tpl); return tp ? { type: 'gym', work: workKind(tp.type), time: p.time || profile.gymTime || '18:00', tpl: tp.id } : null; }

// ---------- tiers: Bronze 3 … Diamond 1 per exercise (0.7.10: the rating in data/gym.js, RANK / rankScore; standards TIER_STD) ----------
const tierBody = () => { const bw = (typeof latestWeight === 'function' && latestWeight()) || (targets && +targets.bw) || 0, sex = profile && profile.sex;
  return bw > 30 && (sex === 'm' || sex === 'f') ? { bw, sex } : null; };
// the standard an exercise is measured against: [Beginner…Elite ratios, strength next to the board lift] or null (no tiers)
function tierStd(exId){ const v = TIER_VARIANT[exId], base = v ? v[0] : exId, s = TIER_STD[base]; return s ? { s, k: v ? v[1] : 1 } : null; }
// one summary per workout with this lift, for rankParts(): finished normal sets only (no warm-ups, drops or the right side of L/R);
// estimated 1RMs from sets of 1–12 reps, volume from every such set; saved workouts + the live one (noLive: saved workouts only)
function tierList(exId, noLive){ const out = [];
  const add = s => { let e1s = [], vol = 0;
    s.exercises.forEach(x => { if(x.exId !== exId) return; x.sets.forEach(st => { if(!st.done || !isMainSet(st) || st.w === '' || st.r === '' || +st.r < 1) return;
      vol += loadOf(exId, st.w) * (+st.r); if(+st.r <= 12) e1s.push(e1rm(+st.w, +st.r, exId)); }); });
    if(e1s.length || vol > 0) out.push({ ago: Math.max(0, -daysUntil(s.date)), e1s, vol }); };
  sessions.forEach(s => { if(exCalibOk(exId, s)) add(s); }); if(active && !noLive) add(active); return out; }
const ROMAN = ['III', 'II', 'I'];   // level 3 … 1 inside a tier; n % 3 = 0 → III
const tierName = n => n >= 15 ? t('tier_titan') : `${t('tier_' + TIERS[Math.floor(n / 3)])} ${ROMAN[n % 3]}`;   // Titan has no III / II / I
// 0.7.10.2: rank plates (img/rank, 15 ranks × large/small). n = 0…14 (Bronze III … Diamond I). An <img>, not inline SVG, so each file's
// own animation runs and its ids never clash when the same plate is on screen many times. `small` under 36 px (no texture), `large` from 36 px.
const rankSrc = (tier, n, size) => `img/rank/${(size || 26) < 36 ? 'small' : 'large'}/${tier === 'titan' || n >= 15 ? 'titan' : `${TIERS.includes(tier) ? tier : TIERS[Math.floor(n / 3)] || 'bronze'}-${ROMAN[((n % 3) + 3) % 3]}`}.svg`;
function rankIcon(tier, n, size){ const h = size || 26;
  return `<img class="rankic" src="${rankSrc(tier, n, h)}" width="${h}" height="${h}" alt="${esc(tierName(n))}" decoding="async" draggable="false">`; }
// the badge top right on the exercise card (just left of the gear); tap → the rank name and the gap to the next level
const tierBadge = tf => `<button type="button" class="tierbadge tr-${tf.tier}" data-tierinfo aria-label="${esc(tf.label)}">${rankIcon(tf.tier, tf.n, 52)}</button>`;
// Athlete Rank v0.4: an exercise that does not compete keeps the slot: a muted empty plate with a small red X; tap / Enter → "Ranking not available"
const rankNaBadge = code => `<button type="button" class="tierbadge rankna" data-rankna="${esc(code)}" aria-haspopup="dialog" aria-label="${esc(t('rankNaT'))}">${rankIcon('bronze', 0, 52)}<span class="rnax" aria-hidden="true">${svgIcon('x', 14, 3)}</span></button>`;
// rank recalibration (7 Dec 2026): ranked last season, not done yet this season → last season's plate in grey + a re-rank arrow; tap → why
const rerankBadge = tf => `<button type="button" class="tierbadge rerank tr-${tf.lastTier}" data-rerank="${tf.last}" aria-haspopup="dialog" aria-label="${esc(t('rerankT'))}">${rankIcon(tf.lastTier, tf.last, 52)}<span class="rrk" aria-hidden="true">${svgIcon('again', 12, 2.8)}</span></button>`;
function showRerank(btn){ hideTip(); const n = +btn.dataset.rerank, p = document.createElement('div');
  p.className = 'tippop rankna-pop'; p.id = 'tipPop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-labelledby', 'rerankH'); p.tabIndex = -1; p.style.zIndex = zTop + 50;
  p.innerHTML = `<b id="rerankH">${esc(t('rerankT'))}</b><p>${esc(t('rerankMsg', { rank: tierName(n) }))}</p>`;
  document.body.appendChild(p); const r = btn.getBoundingClientRect(), w = p.offsetWidth;
  p.style.left = Math.max(16, Math.min(innerWidth - w - 16, r.left)) + 'px'; p.style.top = (r.bottom + 8) + 'px'; p.focus({ preventScroll: true });
  const esc_ = e => { if(e.key !== 'Escape') return; e.preventDefault(); e.stopPropagation(); hideTip(); btn.focus(); };
  document.addEventListener('keydown', esc_, true); new MutationObserver((m, o) => { if(!p.isConnected){ document.removeEventListener('keydown', esc_, true); o.disconnect(); } }).observe(document.body, { childList: true }); }
// "Plates + Bar Weight" (owner, 7 Dec 2026): once per phone, the first time kg is typed on a barbell-type exercise (barbell, EZ bar, trap bar,
// landmine, Smith). Ranks read the typed kg as the total, bar included. A pop-up with an exclamation mark in the card's top row, between the rank
// plate and the gear. Goes away by itself or on a tap; no buttons. Flag: ui.barTip (this phone only).
const barType = exId => { const ex = exById(exId); return !!ex && (ex.e === 'barbell' || /smith|landmine/.test(exId)); };
function barTipOnce(inp, exId){ if(ui.barTip || !barType(exId) || !String(inp.value).trim()) return; ui.barTip = 1; saveUI();
  hideTip(); const p = document.createElement('div'); p.className = 'tippop bartip'; p.id = 'tipPop'; p.setAttribute('role', 'status'); p.style.zIndex = zTop + 50;
  p.innerHTML = `${svgIcon('alert', 18, 2.4)}<span>${esc(t('barTip'))}</span>`;
  document.body.appendChild(p); const card = inp.closest('.exc'), row = card && card.querySelector('.extop'), w = p.offsetWidth, h = p.offsetHeight;
  const lo = row && row.querySelector('.extier'), hi = row && row.querySelector('.exwbtn'), rr = (row || inp).getBoundingClientRect();
  const a = lo && lo.offsetWidth ? lo.getBoundingClientRect().right : rr.left, b = hi ? hi.getBoundingClientRect().left : rr.right;
  p.style.left = Math.max(16, Math.min(innerWidth - w - 16, (a + b) / 2 - w / 2)) + 'px'; p.style.top = Math.max(16, row ? rr.top + rr.height / 2 - h / 2 : rr.top - h - 8) + 'px';
  // the kg box is outlined in the tag's colour while it shows (owner, 7 Dec 2026); the outline goes with the tag, however it closes
  const box = inp.closest('.gymsbox') || inp.closest('.fld') || inp; box.classList.add('barhl');
  new MutationObserver((m, o) => { if(!p.isConnected){ box.classList.remove('barhl'); o.disconnect(); } }).observe(document.body, { childList: true });
  const gone = () => { if(p.isConnected) p.remove(); }; p.addEventListener('click', gone); setTimeout(gone, 4000); }
const RANK_NA_TXT = { machine_cable: 'rankNaMachine', other_equipment: 'rankNaOther', insufficient_benchmark: 'rankNaData', protocol: 'rankNaProtocol', assisted: 'rankNaAssist' };
function showRankNa(btn){ hideTip(); const code = btn.dataset.rankna, p = document.createElement('div');
  p.className = 'tippop rankna-pop'; p.id = 'tipPop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-labelledby', 'rankNaH'); p.tabIndex = -1; p.style.zIndex = zTop + 50;
  p.innerHTML = `<b id="rankNaH">${esc(t('rankNaT'))}</b><p>${esc(t(RANK_NA_TXT[code] || 'rankNaData'))}</p>`;
  document.body.appendChild(p); const r = btn.getBoundingClientRect(), w = p.offsetWidth;
  p.style.left = Math.max(16, Math.min(innerWidth - w - 16, r.left)) + 'px'; p.style.top = (r.bottom + 8) + 'px'; p.focus({ preventScroll: true });
  const esc_ = e => { if(e.key !== 'Escape') return; e.preventDefault(); e.stopPropagation(); hideTip(); btn.focus(); };
  document.addEventListener('keydown', esc_, true); new MutationObserver((m, o) => { if(!p.isConnected){ document.removeEventListener('keydown', esc_, true); o.disconnect(); } }).observe(document.body, { childList: true }); }
// the next level, said as something to do: a weight × reps, the reps alone, added weight × reps, or "beat your best" while protected
const rankNextTxt = nx => nx.w != null ? t(nx.sec ? 'tierNextSetSecs' : 'tierNextSet', { w: fmt(nx.w), r: nx.r }) : nx.reps != null ? t(nx.sec ? 'tierNextSecs' : 'tierNextReps', { r: nx.reps }) : nx.add != null ? t(nx.sec ? 'tierNextAddSecs' : 'tierNextAdd', { a: fmt(nx.add), r: nx.r }) : nx.beat ? t('tierNextBeat') : t('tierGapKg', { kg: fmt(nx.kg) });
// 0.7.10: tap the rank → a bubble with a bar in the current tier's colour that fills towards the next level; the kg still needed written once.
// Current rank icon at the left end, the next one at the right; at Diamond 1 the bar is full and says so.
function showTierGap(btn){ const x = exAt(btn), tf = x && tierFor(x.exId); if(!tf || !tf.label) return;
  hideTip(); const p = document.createElement('div'); p.className = 'tippop tiergap'; p.id = 'tipPop'; p.dataset.tg = btn.closest('[data-x]') ? btn.closest('[data-x]').dataset.x : ''; p.setAttribute('role', 'tooltip'); p.style.zIndex = zTop + 50;
  p.setAttribute('aria-label', `${tf.label} · ${tf.next ? t('tierGap2', { what: rankNextTxt(tf.next), tier: tf.next.label }) : t('tierTop')}`);
  p.innerHTML = tierBarHtml(tf);
  document.body.appendChild(p);
  const r = btn.getBoundingClientRect(), w = p.offsetWidth;
  p.style.left = Math.max(16, Math.min(innerWidth - w - 16, r.left)) + 'px'; p.style.top = (r.bottom + 8) + 'px'; }
// the kg still needed, then [current plate] bar in the tier colour [next plate]; shared by the rank bubble and the Rank Up window (rank-fx.js)
function tierBarHtml(tf){ const nx = tf.next, pct = nx ? Math.max(0, Math.min(100, tf.frac * 100)) : 100, end = (tier, n, lbl) => `<span class="tgend">${rankIcon(tier, n, 20)}<small>${esc(lbl)}</small></span>`;
  return `<b class="tgkg">${nx ? `<span class="tgup">${svgIcon('arrowUp', 16, 2.8)}</span>${esc(rankNextTxt(nx))}` : esc(t('tierTop'))}</b>${tf.protected ? `<small class="tgprot">${esc(t('rankProt'))}</small>` : ''}
    <div class="tgrow tr-${tf.tier}">${end(tf.tier, tf.n, tf.label)}<span class="tgbar"><i style="transform:scaleX(${(pct / 100).toFixed(3)})"></i></span>${nx ? end(nx.tier, nx.n, nx.label) : ''}</div>`; }
// → null (no tiers for this lift) · { need: true } (body weight or sex missing) · { none: true } (no sets yet)
// · { n (0–14), tier, label, frac (0…1 along this level), next?: { n, tier, label, kg (estimated 1RM still needed) } }
// e1 (optional): a real 1RM from elsewhere (Profile › Add a 1RM); it counts as your peak, or as a normal trainee's if there are no workouts
// noLive: leave the workout in progress out (the rank as of the last saved workout)
// Athlete Rank v0.4 is live (js/rank-v04.js): a typed 1RM (e1) never gives a rank there. The body below is the old engine, kept only as the
// clearly marked fallback for RANK4.on = false.
function tierFor(exId, e1, noLive){ if(typeof RANK4 !== 'undefined' && RANK4.on) return rank4For(exId, noLive);
  const std = tierStd(exId); if(!std) return null; const body = tierBody(); if(!body) return { need: true };
  let parts = rankParts(tierList(exId, noLive));
  if(+e1 > parts.P) parts = parts.P > 0 ? { ...parts, P: +e1 } : rankRefParts(+e1);
  if(!(parts.P > 0)) return { none: true };
  const g = rankGap(parts, body, std), n = g.n, res = { n, tier: TIERS[Math.floor(n / 3)], label: tierName(n), frac: g.frac };
  if(n < 14) res.next = { n: n + 1, tier: TIERS[Math.floor((n + 1) / 3)], label: tierName(n + 1), kg: Math.max(0.5, Math.ceil(g.kg * 2) / 2) };
  return res; }

// ---------- live workout (canvas: Phones.dc.html / Gym.dc.html) ----------
// one exercise is open at a time (plus its superset partners); the others are short cards: name, muscle · equipment · N sets
const ICO_EYE = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3.6"/></svg>';
const ICO_SWAP = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9a7 7 0 0 1 12-3l3 3M20 15a7 7 0 0 1-12 3l-3-3M19 4v5h-5M5 20v-5h5"/></svg>';
const ICO_TICK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
// line hourglass; the sand drains and it flips every `period` seconds (delay = seconds already gone, so a redraw doesn't restart it)
const hourglass = (cls, size, delay) => `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true" style="animation-delay:-${delay || 0}s"><path class="sandT" style="animation-delay:-${delay || 0}s" d="M8.6 5.2h6.8v.9L12 9.6 8.6 6.1z" fill="currentColor"/><path class="sandB" style="animation-delay:-${delay || 0}s" d="M8.6 20.5h6.8v-2.4L12 14.6l-3.4 3.5z" fill="currentColor"/><path d="M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// per-set extras (switched on in Exercise Settings): half reps, negatives, reps in reserve 0–5. Optional fields on the set, so old data needs no change.
// 0.7.9.1: a ticked set shows only the finished row; the values stay saved on the set (recovery, Gym Coach and AI.knows read them). Reopen the set to edit them.
function extrasHtml(s, j, id, d){ const G = gx(); if(GXPV && s.side) return ''; if(!(gShow('half', id) || gShow('neg', id) || gShow('rir', id)) || s.type === 'W' || s.done) return '';
  // Refinements #9: a remembered (or carried-over) value not typed yet shows as a grey draft (class mem); ticking keeps it, tapping it confirms or clears it
  const dv = k => sxDraft(s, d, k), hn = gShow('half', id) || gShow('neg', id), rr = gShow('rir', id);
  // card redesign (owner notes C, C4, H15): Half Reps under Kg and Negatives under Reps as 34px pills: [-] number label [+]; the number is grey until you set it, then theme colour.
  // Tapping the number still opens the 0-30 scroll wheel (openSx); Arrow Up / Down = +-1 (wire/04). Same fields as before: s.hr, s.ng
  const num = (k, lbl, v, col) => { const g = !(v > 0) && dv(k) > 0 ? dv(k) : 0, st = v > 0 ? '' : g ? ' zero mem' : ' zero';
    return `<div class="sxb hn${st}${gOff(k === 'hr' ? 'half' : 'neg')}" data-gxk="${k === 'hr' ? 'half' : 'neg'}" role="group" aria-label="${esc(lbl)}" style="grid-column:${col};grid-row:2"><button type="button" class="pm" data-sxstep="${k}" data-d="-1" aria-label="${t('gMinusL')} ${esc(lbl)}">${svgIcon('minus', 13, 2.6)}</button><button type="button" class="pl${st}" data-sxpick="${k}" aria-label="${esc(lbl)}: ${v > 0 ? v : g ? esc(t('setMemL', { v: g })) : 0}"><b class="${v > 0 ? 'nz' : ''}">${v > 0 ? v : g || 0}</b><span class="pt">${lbl}</span></button><button type="button" class="pm" data-sxstep="${k}" data-d="1" aria-label="${t('gPlusL')} ${esc(lbl)}">${svgIcon('plus', 13, 2.6)}</button></div>`; };
  // RIR: one slim pill the width of both boxes, a marker you tap or slide (the shared drag helper, wire/04); grey at 0 / untouched, theme colour above 0
  const rd = dv('rir'), rv = s.rir != null ? s.rir : rd != null ? rd : 0, rz = !(s.rir > 0);
  const rir = rr ? `<div class="rirp${gOff('rir')}" data-gxk="rir" role="group" aria-label="${t('rirL')}" style="grid-column:2 / 4;grid-row:${hn ? 3 : 2}"><span class="rl">${t('rirL')}</span><div class="rtrack${rz ? ' z' : ''}" style="--ri:${rv}"><i class="rknob"></i>${[0, 1, 2, 3, 4, 5].map(k => `<button type="button" data-rir="${k}" class="rn${s.rir === k ? ' on' : rd === k && s.rir == null ? ' mem' : ''}${rv === k ? ' at' : ''}" aria-pressed="${s.rir === k}"${rd === k && s.rir == null ? ` aria-label="${esc(t('setMemL', { v: k }))}"` : ''}>${k}</button>`).join('')}</div></div>` : '';
  return `<div class="setx${s.drop ? " drop" : ""}" data-sxrow="${j}">${gShow('half', id) ? num('hr', t('sxHalf'), s.hr, 2) : ''}${gShow('neg', id) ? num('ng', t('sxNeg'), s.ng, 3) : ''}${rir}</div>`; }
// how many grid rows a set's block uses (kg / reps, then Half Reps / Negatives, then RIR): the tall tick spans them all
const extrasRows = (s, id) => s.type === 'W' || s.done ? 1 : 1 + ((gShow('half', id) || gShow('neg', id)) ? 1 : 0) + (gShow('rir', id) ? 1 : 0);

// the 0–30 scroll wheel for half reps / negatives (the same .wheel as the shopping count wheel; its rows are 30 px)
let SX = null;
{ const bk = document.getElementById('sxBk'); if(bk) bk.innerHTML = svgIcon('back', 22, 2.2); }
function openSx(x, j, k){ const s = x.sets[j]; if(!s) return; const dv = sxDraft(s, setDrafts(x, suggestFor(x.exId, x.reps))[j], k); SX = { x, s, k, v: +s[k] > 0 ? +s[k] : dv > 0 ? dv : null };   // a draft starts the wheel on its value
  $('sxT').textContent = t(k === 'hr' ? 'halfReps' : 'negReps');
  open('ovSx'); drumPicker($('sxWheel'), { min: 0, max: 30, value: SX.v || 0, label: $('sxT').textContent, onChange: n => { if(SX) SX.v = n; } }); }   // 0.7.11 #9: the iPhone-style drum (ui.js)
function sxSave(){ if(!SX) return; const { s, k, v } = SX; if(v > 0) s[k] = v; else { delete s[k]; sxDismiss(s, k); } SX = null; saveG('act'); renderSession(); }

// the one Exercise Settings sheet (same for every exercise)
// Petros: Exercise Settings works like the main Settings page: a list of sections (tap one to open it, Back returns), and on top the
// switch "Settings Set Individually". The first time the gear is tapped on a card, a small window asks: same for all or individual.
// EXS_EX: the exercise whose card opened it (null = the general settings). EXS_SEC: the open section (null = the list).
let EXS_EX = null, EXS_SEC = null;
// Exercise Settings (handoff part 02, owner notes A2, B, B6, H12, H17, H20): one screen. A fixed header with the All Exercises / This Exercise Only pill,
// then Set Markers (W, F, D, FD), Set Extras (Half Reps, Negatives, RIR), Leaderboard Attempts, Workout Sounds + Unilateral Set Finishing, Kg Step, Gym Coach Tips (the sample card is gone: the tools wheel holds the card buttons).
// Tap an item to switch it off / on (grey = off); hold it for what it does. All Exercises edits gx(); This Exercise Only edits that exercise's own choices
// (settings.gxEx[id], switched on by settings.gxMode = 'each' exactly as before, so choices saved earlier read the same). Rank, Attempt, Suggestion, Sounds,
// Machine Position and Attachment are shared by all exercises (not in GX_EACH).
const EXS_SECS = [];   // kept for old references: the five sections are gone
let EXS_SCOPE = 'all';
function openExSet(id){ EXS_EX = id && exById(id) ? id : null; EXS_SEC = null; EXS_SCOPE = 'all'; drawExSet(); open('ovExSet'); }   // always opens on All Exercises (A2.1)
function exSetBack(){ return false; }
const exsOne = () => EXS_SCOPE === 'one' && !!EXS_EX;
const exsId = () => EXS_EX || (active && active.exercises[0] && active.exercises[0].exId) || 'bench';
// write one switch for the scope on screen (This Exercise Only: the first change turns per-exercise choices on, starting from All Exercises)
function exsSet(k, v){ if(exsOne() && GX_EACH.includes(k)){ setGxMode('each'); gxOwn(EXS_EX, true)[k] = v; } else gx()[k] = v; Store.save('settings', settings); }
const exsOn = k => exsOne() ? gOn(k, EXS_EX) : (GX_EACH.includes(k) ? (gx()[k] == null ? !!GX_DEF[k] : !!gx()[k]) : gOn(k));
const exsHid = k => exsOne() ? hideM(k, EXS_EX) : hideM(k);
function exsToggleM(k){ if(exsOne()){ setGxMode('each'); toggleHideM(k, EXS_EX); } else { const G = gx(); hideM(k); G.hideM = G.hideM || {}; if(G.hideM[k]) delete G.hideM[k]; else G.hideM[k] = true; Store.save('settings', settings); } }
function exsKg(){ return exsOne() ? kgStepOf(EXS_EX) : (KG_STEPS.includes(gx().kgStep) ? gx().kgStep : 'auto'); }
function exsSetKg(v){ if(exsOne()){ setGxMode('each'); gxOwn(EXS_EX, true).kgStep = v; } else gx().kgStep = v; Store.save('settings', settings); }
function exsOwnUsed(){ const o = EXS_EX && settings.gxEx && settings.gxEx[EXS_EX]; return !!(o && Object.keys(o).length); }
function drawExSet(){ const one = exsOne(), kg = exsKg(), ki = KG_STEPS.indexOf(kg);
  $('exsTitle').innerHTML = svgIcon('settings', 22, 1.9) + '<span>' + esc(t('exSettings')) + '</span>';
  $('exsMode').innerHTML = `<div class="exscope${one ? ' one' : ''}" role="tablist" aria-label="${esc(t('exSettings'))}"><i class="exsknob" aria-hidden="true"></i>
    <button type="button" role="tab" data-exscope="all" aria-selected="${!one}">${t('exsAll')}</button><button type="button" role="tab" data-exscope="one" aria-selected="${one}"${EXS_EX ? '' : ' disabled'}>${t('exsOne')}</button></div>`;
  const chip = (k, lbl, on, attr) => `<button type="button" class="exschip${on ? '' : ' off'}" ${attr} aria-pressed="${on}">${lbl}</button>`;
  const mk = ['W', 'F', 'D', 'FD'].map(k => chip(k, `<span class="mkb mk-${k}">${k}</span><span class="ml">${t({ W: 'mkW', F: 'mkF', D: 'mkD', FD: 'mkFD' }[k])}</span>`, !exsHid(k), `data-hm="${k}" data-lpk="lp${k}"`)).join('');
  const kgOpt = KG_STEPS.map((v, i) => `<button type="button" class="kgo${i === ki ? ' on' : ''}" data-kgs="${v}" aria-pressed="${i === ki}">${v === 'auto' ? t('kgAuto') : fmt(v) + ' ' + t('kgLbl')}</button>`).join('');
  $('exsBody').innerHTML = `
    <section class="exsmks"><h3 class="pop-dl">${t('exsMarksT')}</h3><div class="exsgrid">${mk}</div></section>
    <section class="exsmks"><h3 class="pop-dl">${t('exsExtrasT')}</h3><div class="exsgrid exs3">${chip('half', t('sxHalf'), exsOn('half'), 'data-gxk="half" data-lpk="lpHalf"')}${chip('neg', t('sxNeg'), exsOn('neg'), 'data-gxk="neg" data-lpk="lpNeg"')}${chip('rir', t('rirL'), exsOn('rir'), 'data-gxk="rir" data-lpk="lpRir"')}</div></section>
    <h3 class="pop-dl">${t('exsMiscT')}</h3>
    <div class="exsgrid">${chip('sound', t('exsSoundC'), exsOn('sound'), 'data-gxk="sound" data-lpk="lpSound"')}${chip('uniBoth', t('exsUniC'), exsOn('uniBoth'), 'data-gxk="uniBoth" data-lpk="lpUniBoth"')}</div>
    <h3 class="pop-dl">${t('kgStepT')}</h3>
    <div class="kgpill" role="group" aria-label="${t('kgStepT')}" data-lpk="lpKgStep"><span class="kgseg" style="--ki:${ki}"><i class="kgknob" aria-hidden="true"></i>${kgOpt}</span></div>
    <button type="button" class="exstog${exsOn('tips') ? ' on' : ''}" data-gxk="tips" data-lpk="lpTip" aria-pressed="${exsOn('tips')}"><b>${t('exsTipsC')}</b><span class="tg">${t(exsOn('tips') ? 'whOnS' : 'whOffS')}</span></button>`;
  $('exsFoot').innerHTML = `<button type="button" class="pop-pill" data-exsreset${one && exsOwnUsed() ? '' : ' disabled'}>${esc(t('exsReset'))}</button>`; }

// ---------- Machine Position (handoff part 04, owner notes G2, H6, H11) ----------
// Opened from the Machine Position icon on the card. Nothing saved for this exercise: it opens in edit mode. After Save: read only with an Edit pill in the
// name card. Positions are whole numbers starting at 0, the number always in the theme colour; "Set At:" is the only faint text. Saved per exercise (exGear,
// the latest save wins); never guessed from anyone or anything else. Position names are stored as keys (mp_<key>) or the user's own text.
let MP = null;
const mpName = n => MP_ALL.includes(n) ? t('mp_' + n) : n;
const MP_IC = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M7.5 8.5L4 12l3.5 3.5M16.5 8.5L20 12l-3.5 3.5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>';
const mpOrd = v => { const m = v % 100, e = lang === 'el' ? 'η' : (m >= 11 && m <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][v % 10] || 'th'); return `<span class="mpord">${v}${e}</span>`; };   // 4 -> 4th, 2 -> 2nd
function mpRec(id){ const ex = exById(id); return (ex && MP_REC[ex.p]) || MP_ALL.slice(0, 4); }
function openMachPos(id){ if(!exById(id)) return; const g = exGear[id] || {}, saved = Array.isArray(g.pos) && (g.pos.length || g.note);
  MP = { id, edit: !saved, own: false, d: { pos: (g.pos || []).map(p => ({ n: p.n, v: Math.round(+p.v) || 0 })), note: g.note || '' } }; drawMachPos(); open('ovMachPos'); }
function gearSave(id, patch){ const cur = { ...(exGear[id] || {}), ...patch }; Object.keys(cur).forEach(k => { if(cur[k] == null || (Array.isArray(cur[k]) && !cur[k].length && k === 'pos' && !cur.note)) delete cur[k]; });
  if(Object.keys(cur).length) exGear[id] = cur; else delete exGear[id]; return Store.save('exGear', exGear); }
function drawMachPos(){ if(!MP) return; const ex = exById(MP.id), d = MP.d, on = n => d.pos.some(p => p.n === n), ed = MP.edit;
  $('mpTitle').innerHTML = svgIcon('machpos', 22, 1.9) + '<span>' + esc(t('mpTitle')) + '</span>';
  $('mpSave').classList.toggle('dim', !d.pos.length);
  const meta = `<span style="color:${gymInk(EQ_COL[ex.e]) || 'inherit'}">${EL(ex.e)}</span> · <span style="color:${gymInk(muCol(ex.h)) || 'inherit'}">${ML(ex.h)}</span>`;
  const id = `<div class="mpid"><span class="mpidtx"><b class="mpidname">${mqHtml(esc(exName(ex)), 'mqfade')}</b><small>${meta}</small></span></div>`;
  const row = (p, i) => `<div class="mprow2"><span class="mpposic">${MP_IC}</span><b>${esc(mpName(p.n))}</b><span class="mpsetat">${mpOrd(p.v)} <span class="mppin">${t('mpPin')}</span></span>${ed
    ? `<span class="mpstp"><button type="button" data-mpstep="${i}" data-d="-1" aria-label="${esc(t('mpLower', { n: mpName(p.n) }))}">${svgIcon('minus', 16, 2.6)}</button><button type="button" data-mpstep="${i}" data-d="1" aria-label="${esc(t('mpHigher', { n: mpName(p.n) }))}">${svgIcon('plus', 16, 2.6)}</button></span>` : ''}</div>`;
  const rows = d.pos.length ? d.pos.map(row).join('') : `<div class="mpempty">${t(ed ? 'mpEmpty' : 'mpNone')}</div>`;
  const wasSaved = (() => { const g = exGear[MP.id] || {}; return Array.isArray(g.pos) && (g.pos.length || g.note); })();
  const editPill = wasSaved ? `<button type="button" class="mpedit mpeditrow" ${ed ? 'data-mpdone' : 'data-mpedit'}>${t(ed ? 'mpDone' : 'mpEdit')}</button>` : '';
  const brk = d.pos.length || wasSaved ? `<div class="pop-grp mpgrp"><div class="mpgh">${t('mpYours')}${editPill}</div>${rows}</div>` : '';
  const rec = mpRec(MP.id), more = MP_ALL.filter(n => !rec.includes(n)), own = d.pos.filter(p => !MP_ALL.includes(p.n));
  const pill = n => `<button type="button" class="mppill${on(n) ? ' on' : ''}" data-mppos="${esc(n)}" aria-pressed="${on(n)}">${esc(mpName(n))}</button>`;
  $('mpBody').innerHTML = id + (ed ? `${brk}
    <div class="mpcap">${t('mpAdd')}</div><div class="mppills">${rec.map(pill).join('')}</div>
    <div class="mpsub">${t('mpMore')}</div><div class="mppills">${more.map(pill).join('')}${own.map(p => pill(p.n)).join('')}<button type="button" class="mppill dash" data-mpown>${t('mpOwn')}</button></div>
    ${MP.own ? `<div class="mpcust"><input id="mpOwnIn" type="text" maxlength="24" autocomplete="off" placeholder="${esc(t('mpOwnPh'))}"><button type="button" class="btn primary" data-mpownadd>${t('mpOwnAdd')}</button></div>` : ''}
    <div class="mpcap">${t('mpNote')}</div><textarea class="mpnote" id="mpNote" maxlength="500" placeholder="${esc(t('mpNotePh'))}">${esc(d.note)}</textarea>`
    : `${brk}${d.note ? `<div class="mpcap">${t('mpNote')}</div><div class="mpnoteview">${esc(d.note)}</div>` : ''}`);
  $('mpDock').hidden = !ed; if(MP.own) setTimeout(() => { const i = $('mpOwnIn'); if(i) i.focus(); }, 30); }
function mpSave(){ if(!MP) return; const n = $('mpNote'); if(n) MP.d.note = n.value.trim(); const pos = MP.d.pos.map(p => ({ n: p.n, v: Math.round(+p.v) || 0 }));
  if(!gearSave(MP.id, { pos, note: MP.d.note || null, at: todayKey() })) return; Phone.haptic(); toast(t('mpSaved', { n: exName(MP.id) }), undefined, undefined, 'saved'); MP.edit = false; drawMachPos(); if(active) renderSession(); }

// ---------- Attachments (handoff parts 05 / 06, owner notes I, H9, H14, H22, H23) ----------
// The menu: 15 tiles in a 2-column grid; tapping one opens a tall detail tile in the OPPOSITE column (tiles glide, transform only) with the name, a slowly
// spinning model (the line icon until the Blender models arrive: ATT_MODELS lists the delivered ones), Main Muscle / Also Works labels for THIS exercise
// (from the research table ATT_EX; never percentages) and Use This / Remove. The choice is saved per exercise (exGear[id].att, the last one used) and on the
// workout's exercise entry (x.att). "No Attachment" is a real choice; Remove = not set. Never guessed from weights, reps or history.
const ATT_MODELS = [];   // attachment keys whose Blender model files exist (attach/<key>.webm / .mp4 / .png); none yet, so the line icon spins
let ATTM = null;   // { xi, id, open: key | null }
const attName = k => t('att_' + k);
const attIcon = (k, size) => `<svg class="attic" width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ATT_ICON[k] || ''}</svg>`;
const muParse = s => Object.fromEntries(String(s || '').trim().split(/\s+/).filter(Boolean).map(p => { const [k, v] = p.split(':'); return [k, +v]; }));
// the muscle split of an exercise with an attachment: the research table's shift, else the exercise's own split (unchanged numbers); key absent = the default
function attSplit(id, key){ const row = LIB_RAW.find(r => r[0] === id), base = row ? muParse(row[5]) : (exById(id) || {}).mu || {}, e = typeof ATT_EX !== 'undefined' && ATT_EX[id];
  return key && e && e[2][key] ? muParse(e[2][key]) : base; }
// ---------- Attachment dial (owner, Dec 2026; replaces the Gym Coach suggestion box of part 09) ----------
// The first time a cable exercise is done (nothing picked or remembered for it), before its first set, its card shows a dial: "Attachments" between
// faint lines, the name of the tile in the middle, the tiles (icons only; most used first = the order of ATT_EX fits) and one line of muscles:
// green arrow up = this attachment works it more than the most used one, red arrow down = less (attSplit; never percentages); no difference at all =
// the muscles it works in their own colours (never a "same as" line).
// Swipe: the dial follows the finger 1:1 (shared drag helper, wired in js/wire/04-gym.js) and springs to the nearest tile; the tile between the two
// small arrows is the pick, saved at once once the dial is touched (x.att + exGear, so recovery and the Form window use it). Tapping a tile rolls it there.
// Not Now = the most used one is saved; Done (the pill once the dial moved) closes it. Either way it never shows again for that exercise.
// Screen state only: ATD (workout entry → { i, moved }), ATD_SEEN (entrance played once), ATD_T (save timer); never saved.
const ATD = new WeakMap(), ATD_SEEN = new WeakSet(), ATD_T = new WeakMap(), ATD_STEP = 72, ATD_UP = '#59d38c', ATD_DN = '#ff6b6b';
const attDialKeys = id => { const e = typeof ATT_EX !== 'undefined' && ATT_EX[id]; return e ? [e[0], ...e[1].split(' ').filter(k => k && k !== e[0])] : []; };
function attDialOn(x){ return !GXPV && !!x && !x.ended && gOn('attach') && attCan(x.exId) && attDialKeys(x.exId).length > 1 && !x.sets.some(z => z.done) && (ATD.has(x) || !x.att); }
function attDialMuscles(id, k){ const keys = attDialKeys(id), sp = attSplit(id, k), base = attSplit(id, keys[0]), hn = h => esc(HEADS[h][lang === 'el' ? 1 : 0]), ar = svgIcon('trend', 15, 2.6);
  const real = h => HEADS[h] && h !== 'cardio';
  const plain = () => Object.entries(sp).filter(([h, v]) => real(h) && v >= 10).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([h]) => `<span style="color:${gymInk((GROUPS[HEADS[h][2]] || [])[3]) || 'inherit'}">${hn(h)}</span>`).join('');
  if(k === keys[0]) return plain();
  const d = [...new Set([...Object.keys(sp), ...Object.keys(base)])].filter(real).map(h => [h, (sp[h] || 0) - (base[h] || 0)]);
  const more = d.filter(z => z[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 2), less = d.filter(z => z[1] < 0).sort((a, b) => a[1] - b[1]).slice(0, 2);
  if(!more.length && !less.length) return plain();   // the split is the same as the most used one: its muscles in their own colours (owner: never a "same as" line)
  const one = (h, c, col, key) => `<span class="${c}" style="color:${gymInk(col)}" aria-label="${esc(t(key, { m: HEADS[h][lang === 'el' ? 1 : 0] }))}"><i aria-hidden="true">${ar}</i>${hn(h)}</span>`;
  return more.map(([h]) => one(h, 'up', ATD_UP, 'attDialMore')).join('') + less.map(([h]) => one(h, 'dn', ATD_DN, 'attDialLess')).join(''); }
const attDialMk = c => `<svg class="admk ${c}" width="14" height="8" viewBox="0 0 14 8" aria-hidden="true"><path d="${c === 't' ? 'M1.5 1h11L7 6.5z' : 'M1.5 7h11L7 1.5z'}" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
function attDialHtml(x, i){ if(!attDialOn(x)) return ''; const keys = attDialKeys(x.exId), st = ATD.get(x) || { i: 0, moved: false }, k = keys[st.i] || keys[0];
  return `<div class="attdialw"><div><div class="attdial" data-adial="${i}" role="group" aria-label="${esc(t('attTitle'))}">
    <div class="adttl" aria-hidden="true"><i class="adln"></i><span>${esc(t('attTitle'))}</span><i class="adln"></i></div>
    <div class="adname" aria-live="polite"><span>${esc(attName(k))}</span></div>
    <div class="adwin">${attDialMk('t')}<div class="adtrack" role="listbox" tabindex="0" aria-label="${esc(t('attDialL'))}">${keys.map((kk, j) =>
      `<button type="button" class="adtile${j === st.i ? ' mid' : ''}" data-adk="${j}" role="option" tabindex="-1" aria-selected="${j === st.i}" aria-label="${esc(attName(kk))}"><span class="adface"><span class="adring"></span>${attIcon(kk, 40)}</span></button>`).join('')}</div>${attDialMk('b')}</div>
    <div class="admus">${attDialMuscles(x.exId, k)}</div>
    <div class="adbt"><button type="button" class="adpill${st.moved ? ' on' : ''}" data-adpill><span class="adfill"></span><span>${esc(t(st.moved ? 'attDialDone' : 'attDialNo'))}</span></button></div>
  </div></div></div>`; }
// after each render: tie every dial to its workout entry, place it on its tile and (the first time only) play its entrance
function attDialMount(){ if(!active) return; $('sesBody').querySelectorAll('.attdial').forEach(el => { const x = active.exercises[+el.dataset.adial]; if(!x) return;
  const st = ATD.get(x) || { i: 0, moved: false }; el._ad = { x, keys: attDialKeys(x.exId), tiles: [...el.querySelectorAll('.adtile')], pos: st.i, cur: st.i, raf: 0, mt: 0 };
  attDialPaint(el); if(ATD_SEEN.has(x)) return; ATD_SEEN.add(x); attDialEnter(el); }); }
const adAn = (el, k, o) => (!caOff() && el) ? el.animate(k, { fill: 'backwards', ...o }) : null;
const AD_E = 'cubic-bezier(.32,0,.12,1)', AD_SPR = 'cubic-bezier(.22,1.2,.36,1)', AD_OUT = 'cubic-bezier(.4,0,1,1)';
// every frame while it moves: the track slides; tiles shrink, fade and turn away the further they are from the middle (transform / opacity only, no layout reads)
function attDialPaint(el){ const s = el._ad, p = s.pos, off = caOff(); el.querySelector('.adtrack').style.transform = `translate3d(${(-p * ATD_STEP).toFixed(1)}px,0,0)`;
  s.tiles.forEach((b, j) => { const d = j - p, a = Math.min(Math.abs(d), 3);
    b.style.transform = off ? '' : `perspective(500px) translate3d(0,${(a * a * 1.6).toFixed(1)}px,0) rotateY(${(-d * 16).toFixed(1)}deg) scale(${(1.12 - a * .12).toFixed(3)})`;
    b.style.opacity = (1 - a * .2).toFixed(3); }); }
function attDialSet(el, p){ const s = el._ad; s.pos = p; attDialPaint(el); const n = Math.max(0, Math.min(s.tiles.length - 1, Math.round(p))); if(n !== s.cur) attDialLand(el, n, n > s.cur ? 1 : -1); }
// a new tile reaches the middle: it lights up, the arrows tick, the name rolls the way you swiped, the muscles follow a moment later; saved once it has rested a little
function attDialLand(el, n, dir){ const s = el._ad, x = s.x, k = s.keys[n], was = s.tiles[s.cur], now = s.tiles[n];
  if(was){ was.classList.remove('mid'); was.setAttribute('aria-selected', 'false'); } now.classList.add('mid'); now.setAttribute('aria-selected', 'true'); s.cur = n;
  const st = ATD.get(x) || { i: 0, moved: false }; st.i = n; if(!st.moved){ st.moved = true; attDialPill(el, t('attDialDone')); } ATD.set(x, st); Phone.haptic();
  el.querySelectorAll('.admk').forEach(m => adAn(m, [{ transform: 'none' }, { transform: `translate3d(0,${m.classList.contains('t') ? 3 : -3}px,0)` }, { transform: 'none' }], { duration: 220, easing: AD_E }));
  const box = el.querySelector('.adname'); [...box.children].slice(0, -1).forEach(c => c.remove()); const old = box.lastElementChild, sp = document.createElement('span'); sp.textContent = attName(k); box.appendChild(sp);
  if(old){ const a = adAn(old, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate3d(${-dir * 22}px,0,0)` }], { duration: 160, easing: AD_OUT, fill: 'forwards' }); a ? a.finished.then(() => old.remove(), () => {}) : old.remove(); }
  adAn(sp, [{ opacity: 0, transform: `translate3d(${dir * 22}px,0,0)` }, { opacity: 1, transform: 'none' }], { duration: 300, delay: old ? 60 : 0, easing: AD_E });
  clearTimeout(s.mt); s.mt = setTimeout(() => attDialMus(el, k), 110);
  clearTimeout(ATD_T.get(x)); ATD_T.set(x, setTimeout(() => attDialSave(x, k), 300)); }
function attDialSave(x, k){ if(!active || !active.exercises.includes(x) || !ATD.has(x)) return; x.att = k; gearSave(x.exId, { att: k }); saveG('act'); }   // the pick counts at once (recovery, Strength by Muscle, the Form window)
function attDialMus(el, k){ const m = el.querySelector('.admus'); m.innerHTML = attDialMuscles(el._ad.x.exId, k);
  [...m.children].forEach((c, i) => { const dn = c.classList.contains('dn'), ic = c.querySelector('i');
    adAn(c, [{ opacity: 0, transform: `translate3d(0,${dn ? -8 : 8}px,0) scale(.92)` }, { opacity: 1, transform: 'none' }], { duration: 360, delay: i * 55, easing: AD_SPR });
    if(ic) adAn(ic, [{ opacity: 0, transform: 'translate3d(-5px,5px,0)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: i * 55 + 70, easing: AD_SPR }); }); }
// the spring to a tile (the same spring as springTo in ui.js), carrying the finger's speed; drawn once per frame
function attDialGo(el, to, v){ const s = el._ad; cancelAnimationFrame(s.raf); s.raf = 0; to = Math.max(0, Math.min(s.tiles.length - 1, to));
  if(caOff()){ attDialSet(el, to); attDialRest(el); return; }
  const k = 260, c = 2 * Math.sqrt(k) * .86; let p = s.pos, u = (v || 0) * 1000, last = performance.now();
  const step = now => { if(!el.isConnected){ s.raf = 0; return; } const dt = Math.min(.032, (now - last) / 1000); last = now; u += (-k * (p - to) - c * u) * dt; p += u * dt;
    if(Math.abs(p - to) < .002 && Math.abs(u) < .02){ s.raf = 0; attDialSet(el, to); attDialRest(el); return; } attDialSet(el, p); s.raf = requestAnimationFrame(step); };
  s.raf = requestAnimationFrame(step); }
// the dial came to rest: one soft ring around the pick and a small swing of its picture
function attDialRest(el){ const b = el._ad.tiles[el._ad.cur]; if(!b) return;
  adAn(b.querySelector('.adring'), [{ opacity: .8, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.25)' }], { duration: 520, easing: 'ease-out' });
  adAn(b.querySelector('.attic'), [{ transform: 'rotate(-38deg)' }, { transform: 'rotate(-24deg)', offset: .35 }, { transform: 'rotate(-44deg)', offset: .7 }, { transform: 'rotate(-38deg)' }], { duration: 560, easing: 'ease-out' }); }
// the drag (shared drag helper): grab = stop any glide; move = 1:1 with the finger, rubber past the ends; let go = carry on with the finger's speed to the nearest tile
function attDialGrab(el){ const s = el._ad; cancelAnimationFrame(s.raf); s.raf = 0; s.p0 = s.pos; }
function attDialDrag(el, dx){ const s = el._ad, max = s.tiles.length - 1; let p = s.p0 - dx / ATD_STEP;
  if(p < 0) p = rubber(p * ATD_STEP, 200) / ATD_STEP; else if(p > max) p = max + rubber((p - max) * ATD_STEP, 200) / ATD_STEP; attDialSet(el, p); }
function attDialLet(el, vx){ const s = el._ad, v = -(vx || 0) / ATD_STEP; attDialGo(el, Math.round(s.pos + v * 200), v); }
function attDialPill(el, txt, icon){ const p = el.querySelector('.adpill'), old = p.lastElementChild, sp = document.createElement('span'); sp.innerHTML = (icon || '') + esc(txt); p.appendChild(sp); p.classList.add('on');
  adAn(p.querySelector('.adfill'), [{ transform: 'scale(0)', opacity: .4 }, { transform: 'scale(1)', opacity: 1 }], { duration: 460, easing: AD_SPR });
  const a = adAn(old, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0,-14px,0)' }], { duration: 200, easing: AD_OUT, fill: 'forwards' }); a ? a.finished.then(() => old.remove(), () => {}) : old.remove();
  adAn(sp, [{ opacity: 0, transform: 'translate3d(0,14px,0)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 90, easing: AD_SPR }); }
// Not Now (dial untouched) saves the most used one; Done keeps the pick. Then: a tick, the box sinks and fades, the space closes up, the card's meta line shows the name
function attDialClose(el){ const s = el._ad; if(!s || s.closing) return; s.closing = true; const x = s.x, st = ATD.get(x), k = st && st.moved ? s.keys[s.cur] : s.keys[0]; clearTimeout(x._adT);
  x.att = k; gearSave(x.exId, { att: k }); saveG('act'); Phone.haptic(); cancelAnimationFrame(s.raf);
  const end = () => { ATD.delete(x); renderSession(); };
  const go = () => { const w = el.closest('.attdialw'), a = adAn(el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0,-6px,0) scale(.96)' }], { duration: 260, easing: AD_OUT, fill: 'forwards' });
    if(!a){ end(); return; } a.finished.then(() => { w.classList.add('gone'); setTimeout(end, 430); }, end); };
  if(!st || !st.moved){ go(); return; }
  attDialPill(el, t('attDialSaved'), svgIcon('check', 15, 3)); el.querySelector('.adfill').getAnimations().forEach(a => a.cancel());
  adAn(el.querySelector('.adpill'), [{ transform: 'scale(.94)' }, { transform: 'scale(1.05)', offset: .5 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
  caOff() ? go() : setTimeout(go, 650); }
// coming in (once per exercise): the box rises, the title lines draw out, the tiles roll in from the right, the arrows drop in, the first tile pulses once
function attDialEnter(el){ if(caOff()) return; adAn(el, [{ opacity: 0, transform: 'translate3d(0,14px,0) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: AD_E });
  el.querySelectorAll('.adln').forEach(l => adAn(l, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 560, delay: 120, easing: AD_E }));
  el._ad.tiles.forEach((b, i) => adAn(b.firstElementChild, [{ opacity: 0, transform: `translate3d(${60 + i * 14}px,0,0) scale(.85)` }, { opacity: 1, transform: 'none' }], { duration: 640, delay: 140 + i * 40, easing: AD_SPR }));
  el.querySelectorAll('.admk').forEach(m => adAn(m, [{ opacity: 0, transform: `translate3d(0,${m.classList.contains('t') ? -8 : 8}px,0)` }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 600, easing: AD_SPR }));
  adAn(el.querySelector('.admus'), [{ opacity: 0, transform: 'translate3d(0,8px,0)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 520, easing: AD_E });
  adAn(el.querySelector('.adpill'), [{ opacity: 0, transform: 'translate3d(0,8px,0)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 560, easing: AD_E });
  setTimeout(() => { if(el.isConnected) attDialRest(el); }, 950); }
// RECOVERY+ input (part 07): ONLY a real shift from the research table, else null (the engine then uses the exercise's own split: identical numbers)
function attShift(id, key){ const e = typeof ATT_EX !== 'undefined' && ATT_EX[id]; return key && e && e[2][key] ? muParse(e[2][key]) : null; }
function attLabels(id, key){ const sp = Object.entries(attSplit(id, key)).filter(([h]) => HEADS[h] && h !== 'cardio').sort((a, b) => b[1] - a[1]);
  return { main: sp[0] ? sp[0][0] : null, also: sp.slice(1).filter(([, v]) => v >= 10).map(([h]) => h) }; }
const attCan = id => { const ex = exById(id); return !!ex && ex.e === 'cable'; };
// a workout's exercise starts from the attachment remembered for it (so the label and recovery use it at once); the user can change it any time
function attInit(x){ if(!x || x.att || !attCan(x.exId)) return; const g = exGear[x.exId]; if(g && g.att && ATTACH_KEYS.includes(g.att)) x.att = g.att; }
function openAttach(xi){ const x = active && active.exercises[xi]; if(!x) return; ATTM = { xi, id: x.exId, open: null }; drawAttach(false); open('ovAttach'); }
function attHeadChip(h, pri){ const g = HEADS[h][2], c = gymInk((GROUPS[g] || [])[3]) || 'var(--t-line)'; return `<span class="attchip${pri ? ' pri' : ''}" style="--mc:${c}">${esc(HEADS[h][lang === 'el' ? 1 : 0])}</span>`; }
function drawAttach(animate){ if(!ATTM) return; const x = active && active.exercises[ATTM.xi], id = ATTM.id, ex = exById(id), cur = x && x.att, g = $('attGrid');
  $('attTitle').innerHTML = svgIcon('attach', 22, 1.9) + '<span>' + esc(t('attTitle')) + '</span>';
  const meta = `<span style="color:${gymInk(EQ_COL[ex.e]) || 'inherit'}">${EL(ex.e)}</span> · <span style="color:${gymInk(muCol(ex.h)) || 'inherit'}">${ML(ex.h)}</span>`;
  $('attHead').innerHTML = `<div class="mpid"><span class="mpidic" aria-hidden="true" style="color:${gymInk(EQ_COL[ex.e]) || 'inherit'}">${eqIcon(ex.e, 30)}</span><span class="mpidtx attidtx"><b class="mpidname">${mqHtml(esc(exName(ex)), 'mqfade')}</b><small>${meta}</small></span><span class="attcur">${cur ? `${t('attUsing')}<b>${esc(attName(cur))}</b>` : esc(t('attNone0'))}</span></div>`;
  const before = {}; if(animate) g.querySelectorAll('[data-akey]').forEach(e => { before[e.dataset.akey] = e.getBoundingClientRect(); });
  const oi = ATTM.open ? ATTACH_KEYS.indexOf(ATTM.open) : -1, rowN = Math.floor(oi / 2) + 1, col = oi % 2, opp = col === 0 ? 2 : 1;
  const tile = k => `<button type="button" class="atttile${k === cur ? ' sel' : ''}${k === ATTM.open ? ' open' : ''}" data-att="${k}" data-akey="${k}" aria-pressed="${k === ATTM.open}" aria-label="${esc(attName(k))}${k === cur ? ', ' + esc(t('attUsing')) : ''}"${k === ATTM.open ? ` style="grid-row:${rowN};grid-column:${col + 1}"` : ''}>
      <span class="attpic">${attIcon(k, 74)}</span><span class="attnm"><span>${esc(attName(k))}</span>${k === cur ? `<i class="attck" aria-hidden="true">${svgIcon('check', 13, 3)}</i>` : ''}</span></button>`;
  let html = ATTACH_KEYS.map(tile).join('');
  if(oi >= 0){ const k = ATTM.open, L = attLabels(id, k), model = ATT_MODELS.includes(k)
      ? `<video class="attvid" src="attach/${k}.webm" poster="attach/${k}.png" autoplay loop muted playsinline aria-hidden="true"></video>` : `<span class="attspin">${attIcon(k, 64)}</span>`;
    html += `<div class="attdet" data-akey="detail" style="grid-row:${rowN} / span 2;grid-column:${opp};--to:${opp === 2 ? 'left' : 'right'}" role="region" aria-label="${esc(attName(k))}"><h3>${esc(attName(k))}</h3><div class="attbig">${model}</div>
      ${k === 'none' ? `<p class="attplain">${t('attPlain')}</p>` : `<div class="atthits">${t('attMain')}</div><div class="attchips">${L.main ? attHeadChip(L.main, true) : ''}</div>${L.also.length ? `<div class="atthits">${t('attAlso')}</div><div class="attchips">${L.also.map(h => attHeadChip(h)).join('')}</div>` : ''}`}
      <button type="button" class="attuse${k === cur ? ' off' : ''}" data-attuse="${k}">${t(k === cur ? 'attRemove' : 'attUse')}</button></div>`; }
  g.innerHTML = html;
  if(!animate || caOff()) return; const E = 'cubic-bezier(.32,0,.12,1)';
  g.querySelectorAll('[data-akey]').forEach(e => { const k = e.dataset.akey, b = before[k], r = e.getBoundingClientRect();
    if(k === 'detail'){ e.animate([{ opacity: 0, transform: 'scaleX(.55)' }, { opacity: 1, transform: 'scaleX(1)' }], { duration: 360, easing: E }); return; }
    if(b && (Math.abs(b.left - r.left) > 1 || Math.abs(b.top - r.top) > 1)) e.animate([{ transform: `translate(${b.left - r.left}px,${b.top - r.top}px)` }, { transform: 'translate(0,0)' }], { duration: 360, easing: E }); }); }
// Use This / Remove: saved for this exercise (the last one used) and on this workout's entry; Remove returns both to "not set"
function attChoose(k){ if(!ATTM || !active) return; const x = active.exercises[ATTM.xi]; if(!x) return;
  if(x.att === k){ delete x.att; const mid = ATTM.id; gearSave(mid, { att: null }); toast(t('attCleared'), t('undo'), () => { if(!active || !active.exercises.includes(x)) return; x.att = k; gearSave(mid, { att: k }); saveG('act'); renderSession(); }, 'remove'); }
  else { x.att = k; gearSave(ATTM.id, { att: k }); toast(t('attSaved', { n: attName(k) }), undefined, undefined, 'saved'); }
  Phone.haptic(); saveG('act'); ATTM.open = null; drawAttach(true); renderSession(); }

// an input's width follows its text (CSS field-sizing: content; the size attribute is the fallback where that is missing, e.g. older Safari)
const inSize = (v, ph) => Math.max(1, String(v || ph || '').length);
// 0.7.11 #10: the chain between a Left set (lrm) and its Right set (j); '' when there is no live pair
function lrBtn(x, j, lrm){ const s = x.sets[j]; if(!(lrm >= 0 && lrm < j) || !s || s.skip || x.sets[lrm].skip) return '';
  const on = lrLinked(x, j), both = s.done || x.sets[lrm].done;   // a ticked side is no longer mirrored: a linked pair keeps only a plain grey chain, an unlinked one shows nothing (owner)
  return `<button type="button" class="lrlink${on ? ' on' : ''}${both ? (on ? ' fin' : ' gone') : ''}" data-lrlink="${j}" aria-pressed="${on}" aria-label="${esc(t(on ? 'lrLinkedL' : 'lrUnlinkedL'))}"${both ? ' disabled' : ''}>${svgIcon(on ? 'link' : 'unlink', 15, 2)}</button>`; }
function cardHtml(x, i){
  const ex = exById(x.exId), card = isCardio(x.exId), sc = x.ss ? ssColor(active.exercises, x.ss) : null;
  const hold = isHold(x.exId), doneN = x.sets.filter(s => s.done && isMainSet(s)).length, fresh = !x.ended && !x.sets.some(s => s.done);
  const ssl = sc ? `<div class="sslbl">${t('superset')}</div>` : '', ssStyle = sc ? ` style="--ssc:${sc}"` : '';
  Lat.ensurePairs(x); const sug = suggestFor(x.exId, x.reps), vol = Math.round(exVol(x.exId, x.sets, x.cv));
  const PV = GXPV, tf = card ? null : tierFor(x.exId), tierNeed = !PV && tf && tf.need ? `<button class="tierneed" type="button" data-tierbody>${t('tierNeedBody')}</button>` : '';
  // tools wheel (owner, Dec 2026): L | R, Form, Swap, Machine Position, Attachment, LB Attempt and Settings all live behind ONE button top right (wheelOpen);
  // the rank stays top left, the sore / injury warning above the name (always shown: safety), the name turns red with it and gold for a Leaderboard Attempt
  const sore = PV ? { head: ex.h, h: 24 } : !card ? exSore(x.exId) : null;
  const inj = PV || card ? null : injFor(x.exId);   // a muscle the coach marked: always warned (safety), in the mark's colour
  const rk = tf && tf.label, na = !rk && tf && tf.na, rr = !rk && !na && tf && tf.rerank;
  const soreB = inj ? `<button type="button" class="sorewarn inj ${inj.level}" data-tip="inj${i}" data-tip1="${esc(t('injWarnLive', { m: injName(inj), t: t(inj.level === 'red' ? 'injRiskT' : 'injMinorT') }))}" data-tip2="${esc(injSafeTxt(inj))}" aria-label="${esc(t(inj.level === 'red' ? 'injRiskT' : 'injMinorT') + ': ' + injName(inj))}">${svgIcon('warn', 20, 2.2)}</button>` : sore ? `<button type="button" class="sorewarn" data-tip="sore${i}" data-tip1="${esc(t('soreBub2', { m: ML(sore.head) }))}" data-tip2="${esc(t('soreBubH', { h: Math.ceil(sore.h) }))}" aria-label="${esc(t('soreBub2', { m: ML(sore.head) }))}">${svgIcon('warn', 20, 2.2)}</button>` : '';
  const warnT = atOn(x) ? ' gold' : inj ? ' warnt inj ' + inj.level : sore ? ' warnt' : '';
  const wheelB = PV ? '' : `<button type="button" class="exwbtn" data-wheel aria-label="${esc(t('whBtnL'))}" aria-haspopup="menu">${svgIcon('wheel', 26, 1.1)}</button>`;
  const head = `<div class="extop${rk || na || rr ? ' has' : ''}"><span class="extier" data-tier>${rk ? tierBadge(tf) : na ? rankNaBadge(tf.na) : rr ? rerankBadge(tf) : ''}</span>${wheelB}</div><div class="exhead"><div class="topmid">${soreB}${x.ended && !PV ? `<button type="button" class="reopenpill" data-reopen>${svgIcon('again', 14, 2.2)}${t('reopenEx')}</button>` : ''}</div><span class="exnrow"><b class="exname${warnT}" data-info>${mqHtml(esc(exName(ex)), 'mqfade')}</b></span>
      ${tierNeed}<div class="exsub"><small class="exmeta"><span style="color:${gymInk(muCol(ex.h)) || 'inherit'}">${ML(ex.h)}</span> · <span style="color:${gymInk(EQ_COL[ex.e]) || 'inherit'}">${EL(ex.e)}</span>${!PV && x.att ? ` · <span class="exatt">${esc(attName(x.att))}</span>` : ''}${TENDON_ON && TENDON_IDS.has(x.exId) ? ` · <span class="extend">${t('tendonTag')}</span>` : ''}</small></div></div>`;
  let n = 0, lastDone = -1; x.sets.forEach((s, j) => { if(s.done) lastDone = j; });
  // an L/R pair stays together: the newest finished pair is never compacted
  if(lastDone > 0 && x.sets[lastDone].side === 'R' && x.sets[lastDone - 1].side === 'L') lastDone--;
  const drafts = card ? [] : setDrafts(x, sug);   // Refinements #7: each row's own grey hints (its remembered set, else the set before it, else the suggestion)
  const rows = x.sets.map((s, j) => {
    if(isMainSet(s)) n++;
    let ph = card ? {} : { ...drafts[j].ph };
    if(gymBwDash(x.exId) && !(+ph.w > 0)) ph = { ...ph, w: '–' };   // bodyweight: your weight is counted for you; type only extra (belt) or assistance
    // owner H13 / H15 / C4: the unit lives inside the box ("60 Kg", "8 Reps"); only the number is slanted; plus / minus are line icons in full colour
    const box = k => { const un = k === 'w' ? t('kgLbl') : hold ? t('secLbl') : t('repsLbl'), pv = String(ph[k] ?? '0'), z = ph[k] == null;   // owner: an exercise never done shows a grey 0 Kg / 0 Reps (display only: data-zero keeps it from being saved or stepped from)
      return `<div class="gymsbox"><button data-step="${k}" data-d="-1" aria-label="${t('gMinusL')}">${svgIcon('minus', 13, 2.6)}</button><span class="fld"><input data-${k} inputmode="${k === 'w' ? 'decimal' : 'numeric'}" value="${s[k]}" placeholder="${esc(pv)}"${z ? ' data-zero="1"' : ''} size="${inSize(s[k], pv)}" aria-label="${un}"><em class="un" aria-hidden="true">${un}</em></span><button data-step="${k}" data-d="1" aria-label="${t('gPlusL')}">${svgIcon('plus', 13, 2.6)}</button></div>`; };
    const ty = s.drop ? 'D' : s.type, base = s.drop ? (s.fd ? 'FD' : 'D') : ty === 'N' ? n : ty, lbl = s.side ? `${base}<span class="sd">${s.side}</span>` : base;
    const lastDrop = !hideM('D', x.exId) && s.drop && !(x.sets[j + 1] && x.sets[j + 1].drop) && !x.ended;
    const restHere = REST && REST.xi === i && REST.si === j, holdOn = HOLDRUN && HOLDRUN.xi === i ? HOLDRUN.si : -1;
    if(card) return cardioRow(x, s, j) + (restHere ? restBracket() : '');
    const jm = (PV ? pvOn('uniBoth') : jointOn(x)) && s.side && !s.skip ? Lat.mate(x, j) : -1, merge = jm === j + 1 && s.side === 'L' && !x.sets[jm].skip, mate = jm === j - 1 && s.side === 'R' && !x.sets[jm].skip;   // 0.7.9.1: one tall tick spans the L and R rows
    const xtra = extrasHtml(s, j, x.exId, drafts[j]), inRow = !!xtra && !s.side && !s.skip, span = inRow ? extrasRows(s, x.exId) : 1;   // one grid per set: the pills sit under the boxes and the tick grows beside them (owner C)   // Refinements: half reps / negatives sit right under their own hand's set, also with one tick for both hands
    // a finished set older than the newest finished one may be drawn compact when the card is at its height limit (.exc.capped); reopened rows stay full (SET_OPEN: screen state only, never saved)
    const old = s.done && j < lastDone && !SET_OPEN.has(s) ? ' old' : '';
    const sk = !!s.skip, offBtns = '';   // 0.8: no Left Only / Right Only chooser; the L | R pill is a plain on / off switch
    const lrm = s.side === 'R' && !sk && !PV ? Lat.mate(x, j) : -1, lrB = lrBtn(x, j, lrm), lrIn = !!lrB && !!extrasHtml(x.sets[lrm], lrm, x.exId, drafts[lrm]);   // the Left set has Half Reps / Negatives under it: the chain sits in that row, midway between the two labels
    const xtraL = s.side === 'L' && xtra ? (() => { const r = Lat.mate(x, j); const b = r === j + 1 && !sk && !PV ? lrBtn(x, r, j) : ''; return b ? xtra.replace('class="setx', 'class="setx lrhost').replace(/^(<div[^>]*>)/, '$1' + b) : xtra; })() : xtra;
    const bothBtn = sk ? `<div class="onesd"><button type="button" data-skip data-j="${j}">${t('bothSides')}</button></div>` : '';   // a side skipped before 0.8 can still be brought back
    return `<div class="setrow${inRow ? ' setblk' : ''} t-${ty}${holdOn === j ? ' holding' : ''}${sk ? ' skipped' : ''}${merge ? ' lmerge' : ''}${mate ? ' rmate' : ''}${atOn(x) && s.type !== 'W' ? ' attset' : ''}${old} ${s.done ? 'done' : ''} ${s.pr ? 'pr' : ''} ${s.drop ? 'drop' : ''}${s.drop && s.fd ? ' fd' : ''} ${s.side ? 'pair' : ''} ${s.side === 'R' ? 'rside' : ''} ${SSNEXT && SSNEXT.xi === i && SSNEXT.si === j ? 'ssnext' : ''}" data-s="${j}">${lrIn ? "" : lrB}
        <button class="snum ${ty === 'N' ? 'tn' : 'tb'}" data-type aria-label="${s.drop ? t(s.fd ? 'fdToD' : 'dToFd') : t('tapNum')}"${s.drop ? ` aria-pressed="${!!s.fd}"` : ''}>${lbl}</button>${box('w')}${atOn(x) && s.type !== 'W' ? '' : holdOn === j ? holdBox() : box('r')}
        <button class="sok${inRow && span > 1 ? ' tall' : ''}" data-ok aria-label="${s.done ? t('setDoneL') : t('markDoneL')}"${sk ? ' disabled' : ''}${inRow && span > 1 ? ` style="grid-column:4;grid-row:1 / span ${span}"` : ''}>${ICO_TICK}</button>${inRow ? xtra : ''}</div>` + (sk || inRow ? "" : xtraL) + offBtns + bothBtn +
      (lastDrop ? `<button class="adddrop" data-adddrop>${svgIcon('plus', 12, 2.6)} ${t('dropMore')}</button>` : '') + (restHere ? restBracket() : '');
  }).join('');
  return `<div class="exc open ${x.ended ? 'ended' : ''} ${sc ? 'ss' : ''}${(PV ? pvOn('uniBoth') : jointOn(x)) ? ' unib' : ''}" data-x="${i}"${ssStyle}>${ssl}${head}
    ${attDialHtml(x, i)}
    <div class="setlist" data-sl="${i}">${cvChip(x)}
    ${rows}</div>
    ${x.ended && x.skipped ? `<div class="exdone skp"><span class="exdt">${svgIcon('next', 16, 2.4)}${t('smSkipped')}</span></div>`
      : x.ended ? `<div class="exdone"><span class="exdt">${svgIcon('check', 16, 2.6)}${t('exDone')} · ${t('nSets', { n: doneN })}${card ? '' : ` · ${vol.toLocaleString()} kg`}${x.sets.some(s => s.pr === 'w') ? ' · ' + t('prWLine') : ''}${x.volPR ? ' · ' + t('prVLine') : ''}</span></div>`
      : `<div class="exfoot">${card ? '' : `<button class="newset" data-addset>${t('newSetPill')}</button>`}${exEndBtn(x)}</div>`}</div>`;
}

// the load convention beside the weight: what the typed number means (per hand, total of both bells, bar, stack) and whether reps are counted per side
function cvText(cv, rows){ if(!cv) return ''; const k = Lat.labelKey(cv, rows); if(!k) return ''; return t(k) + (!rows && cv.rp === 'side' ? ' · ' + t('cvRepsSide') : !rows && cv.rp === 'both' && cv.n === 2 && (cv.l === 'hand' || cv.l === 'total') ? ' · ' + t('cvRepsBoth') : ''); }
// owner, Dec 2026: L | R off on a one-sided exercise = one row per set that counts BOTH sides; the pill says so and that the Kg typed is one hand's
// (cable lateral raise 10 + 10: type 10, not 20). Counting itself is Lat.sides / Lat.ext (unchanged); this is only the label.
const LEG_GR = new Set(['quads', 'hamstrings', 'glutes', 'adductors', 'calves']);
function cvBothTxt(x){ const cv = x.cv, ex = exById(x.exId); if(x.uni || !cv || cv.ask || !ex || !Lat.canPair(x.exId, ex)) return '';
  const twoBells = cv.l === 'hand' && cv.n === 2 && cv.rp === 'both' && Lat.defaultPaired(x.exId, ex);   // a one-sided movement done with a bell in each hand: also one hand's Kg
  if(!twoBells && (cv.rp !== 'side' || (cv.n || 1) !== 1)) return '';
  const g = HEADS[ex.h] && HEADS[ex.h][2], leg = LEG_GR.has(g), core = g === 'core', kg = cv.l === 'hand' || cv.l === 'stack' || cv.l === 'bar';
  return t(leg ? 'cvBothLegs' : core ? 'cvBothSides' : 'cvBothHands') + ' · ' + t(kg ? (leg ? 'cvKgLeg' : core ? 'cvKgSide' : 'cvKgHand') : (leg ? 'cvRepsLeg' : 'cvRepsSide')); }
let CV_POP = null;   // the exercise whose L | R was just switched off: its Both Hands pill pops in once (screen state only)
function cvChip(x){ if(isCardio(x.exId) || !x.cv || !x.sets.length) return '';
  const both = cvBothTxt(x);
  if(both){ const pop = CV_POP === x ? ' pop' : ''; if(pop) CV_POP = null; const inner = `<span>${esc(both)}</span>`;
    return Lat.options(x).length ? `<button type="button" class="cvchip both${pop}" data-cv aria-label="${esc(t('cvT'))}: ${esc(both)}">${inner}${svgIcon('chevD', 12, 2.6)}</button>` : `<div class="cvchip static both${pop}">${inner}</div>`; }
  if(!(x.cv.ask && !x.uni)){ const txt = cvText(x.cv, !!x.uni); return txt && Lat.options(x).length ? `<button type="button" class="cvchip" data-cv aria-label="${esc(t('cvT'))}: ${esc(txt)}"><span>${t('kgLbl')} · ${esc(txt)}</span>${svgIcon('chevD', 12, 2.6)}</button>` : ''; }
  const txt = t('cvPick');
  return Lat.options(x).length ? `<button type="button" class="cvchip need" data-cv aria-label="${esc(t('cvT'))}: ${esc(txt)}"><span>${t('kgLbl')} · ${esc(txt)}</span>${svgIcon('chevD', 12, 2.6)}</button>` : `<div class="cvchip static"><span>${t('kgLbl')} · ${esc(txt)}</span></div>`; }
function openCv(xi, fromTick){ const x = active && active.exercises[xi]; if(!x || !x.cv) return; const opts = Lat.options(x), locked = x.sets.some(z => z.done) && !x.cv.ask; /* a first choice still pending can be made even after Left / Right rows were finished */
  $('cvT').textContent = t('cvT'); $('cvSub').textContent = locked ? t('cvLocked') : exName(x.exId);
  $('cvList').innerHTML = opts.map((o, i) => { const on = o.l === x.cv.l && o.n === x.cv.n && o.rp === x.cv.rp && !x.cv.ask; return `<button class="pickopt ${on ? 'on' : ''}" data-cvo="${i}" ${locked ? 'disabled' : ''}>${esc(cvText(o, !!x.uni))}${on ? `<b>${svgIcon('check', 18, 2.4)}</b>` : ''}</button>`; }).join('');
  CVX = { xi, opts }; open('ovCv'); }
let CVX = null;
// a different exercise in an untouched card: fresh sets in its own default layout (Left / Right or one row) and its own load convention
function latReset(x){ const n = Math.max(1, x.sets.filter(isMainSet).length); x.sets = Array.from({ length: n }, () => newSet()); x.uni = false; delete x.jt; cvInit(x); if(wantUni(x.exId)) makeUni(x, true); }
function cvChoose(i){ if(!CVX || !active) return; const x = active.exercises[CVX.xi], o = CVX.opts[i]; if(!x || !o || (x.sets.some(z => z.done) && !x.cv.ask)) return;
  x.cv = { ...x.cv, l: o.l, n: o.n, rp: o.rp }; delete x.cv.ask; delete x.cv.pt;
  if(o.l === 'total' && x.sets.some(z => z.side)){ x.cv.l = 'hand'; x.cv.pt = 1; } /* rows are per hand; a matched pair merges back to the total */ saveG('act'); close('ovCv'); CVX = null; renderSession(); }
// 0.7.11 #10 (Petros): each Left / Right pair has a chain between its rows. Linked (the default) = the quick fill above; unlinked = each hand keeps its
// own kg / reps, nothing is copied. The choice sits on the Left row (ul: 1 = unlinked; saved with the set, so memory starts that pair unlinked next time).
const lrLeft = (x, j) => { const s = x.sets[j]; if(!s || !s.side) return null; if(s.side === 'L') return s; const m = Lat.mate(x, j); return m >= 0 ? x.sets[m] : null; };
const lrLinked = (x, j) => { const L = lrLeft(x, j); return !(L && L.ul === 1); };
// the chain's fade when a tick redraws the card: away on a tick, back on an untick (called right after the redraw, before the paint)
const lrState = el => !el ? null : el.classList.contains('gone') ? 'gone' : el.classList.contains('fin') ? 'fin' : 'live';
function lrFx(xi, j, was){ const now = lrState(document.querySelector(`#sesBody .exc[data-x="${xi}"] [data-lrlink="${j}"]`)); if(!was || !now || was === now) return;
  const el = document.querySelector(`#sesBody .exc[data-x="${xi}"] [data-lrlink="${j}"]`); el.classList.add(now === 'live' ? (was === 'fin' ? 'lrback' : 'lrin') : 'lrout'); }
function lrToggle(x, j){ const L = lrLeft(x, j); if(!L) return; const m = Lat.mate(x, x.sets.indexOf(L)), R = m >= 0 ? x.sets[m] : null; if(L.done && R && R.done) return;
  if(L.ul === 1) delete L.ul; else L.ul = 1; Phone.haptic(); saveG('act'); }
// Typing in the Left row fills the Right row while Right has not been touched by hand, visibly and as you type (one hand at a time, also with ONE tick
// for both hands). Editing Right by hand ends that field's mirroring and never changes Left, so each hand keeps its own Kg and reps (owner, Dec 2026:
// "I cannot change each hand individually" — the earlier two-way mirror kept the hands equal for good). `old` = this box before the change: Right follows only while it was empty or equal.
function latEdited(x, j, k, old){ const s = x.sets[j]; if(!s || !s.side || !s.pr) return; if(!lrLinked(x, j)) return;   // 0.7.11 #10: an unlinked pair copies nothing
  if(s.side === 'R'){ s['t' + k] = true; return; }
  const m = Lat.mate(x, j); if(m < 0) return; const o = x.sets[m]; if(o.done || o.skip || o['t' + k] || !(o[k] === '' || String(o[k]) === String(old ?? ''))) return; o[k] = s[k];   // two different numbers already there stay apart
  const xi = active.exercises.indexOf(x), el = document.querySelector(`#sesBody .exc[data-x="${xi}"] .setrow[data-s="${m}"] [data-${k}]`); if(el){ el.value = s[k]; el.size = inSize(el.value, el.placeholder); } }

// rest bracket: a thin blue box under the set just finished; the outline draws in, then burns from the left to meet on the right at 0:00
// owner 2026-12-15 (premium pass): a very fine, faint fuse over a fainter track, a faded blue fill that follows the burning tip, a bigger hourglass,
// the digital clock a size up, separate raised −15 s / +15 s buttons and a red Skip with an icon. Leaving (finished or skipped): restClose().
function restBracket(){
  const el = (Date.now() - (REST.end - REST.total * 1000)) / 1000, first = !REST.drawn; REST.drawn = true;
  // the two fuse lines are built from the box's real width the first frame it is on screen (restFit), so they always run the whole outline
  return `<div class="rbwrap" id="rbWrap"><div class="rbk"><div class="rbglow" id="rbGlow"></div><i class="rbflash"></i>
    <svg class="rbfuse" id="rbFuse" data-intro="${first ? 1 : ''}" width="100%" height="100%" aria-hidden="true"><path class="rbtr"/><path class="rbtr"/><path class="rbln"/><path class="rbln"/></svg>
    ${hourglass('hg', 26, Math.max(0, el))}${(v => `<span class="rbt segbox sm" id="restTxt2" role="img" data-v="${v}" aria-label="${v}">${segSvg(v)}</span>`)(clk(Math.max(0, REST.end - Date.now()) + 999))}<span class="rbsp"></span>
    <div class="rbb"><button data-rs="-15" aria-label="${t('sub15')}">${svgIcon('minus', 12, 2.8)}15<em>s</em></button><button data-rs="15" aria-label="${t('add15')}">${svgIcon('plus', 12, 2.8)}15<em>s</em></button><button class="skip" data-rs="skip">${t('skip')}${svgIcon('skip', 14, 2.2)}</button></div></div></div>`;
}
// where the burning tip is along the top half of the bracket (viewBox 324 × 52, corner radius 12) — the soft blue fill follows it
// 0.6.8.2: fit the fuse to the bracket's real size (any width, any rest length): top and bottom halves of a rounded box,
// both starting at the left-middle and meeting at the right-middle. Returns the length of one half, in px.
function restFit(svg){
  const W = svg.clientWidth, H = svg.clientHeight; if(!W || !H) return 0;
  if(+svg.dataset.w === W && +svg.dataset.h === H) return +svg.dataset.len;
  const r = 18.5, a = 1.5, m = H / 2, R = W - a, B = H - a;   // the fuse runs on the box's 20px curve (centre line 18.5px)
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const [top, bot] = svg.querySelectorAll('path.rbln'), [t0, b0] = svg.querySelectorAll('path.rbtr');
  top.setAttribute('d', `M${a} ${m}V${a + r}Q${a} ${a} ${a + r} ${a}H${R - r}Q${R} ${a} ${R} ${a + r}V${m}`);
  bot.setAttribute('d', `M${a} ${m}V${B - r}Q${a} ${B} ${a + r} ${B}H${R - r}Q${R} ${B} ${R} ${B - r}V${m}`);
  t0.setAttribute('d', top.getAttribute('d')); b0.setAttribute('d', bot.getAttribute('d'));   // the faint track the fuse burns along
  const L = top.getTotalLength();
  [top, bot].forEach(p => p.setAttribute('stroke-dasharray', `${L} ${L}`));
  svg.dataset.w = W; svg.dataset.h = H; svg.dataset.len = L;
  if(svg.dataset.intro){ svg.dataset.intro = ''; if(!matchMedia('(prefers-reduced-motion: reduce)').matches && top.animate)
    [top, bot].forEach(p => p.animate([{ strokeDashoffset: -L }, { strokeDashoffset: 0 }], { duration: 700, easing: 'cubic-bezier(.3,.7,.3,1)' })); }
  return L;
}

// workout template editor: clear rows with labelled steppers
function drawTpl(){
  $('tpTypeShow').innerHTML = `<b>${typeLabel_(TP.type)}</b> <button class="linkbtn" id="tpTypeChg">${t('typeChange')}</button>`;
  normalizeSS(TP.exercises);
  $('tpKgNote').classList.toggle('hide', !TP.exercises.some(e => !isCardio(e.exId)));   // Patch 19 (#58): said once under the title, not on every card
  const stp = (k, lab, mid) => `<div class="tps"><small>${lab}</small><div class="stepper pillstep"><button data-${k}d aria-label="${t('gMinusL')}">−</button>${mid}<button data-${k}u aria-label="${t('gPlusL')}">${svgIcon('plus', 16, 2.2)}</button></div></div>`;
  $('tpList').innerHTML = TP.exercises.map((e, i, all) => { const ex = exById(e.exId), card = isCardio(e.exId), sc = e.ss ? ssColor(all, e.ss) : null;
    const reps = String(e.reps);
    return `<div class="tpcard ${sc ? 'ss' : ''}" data-i="${i}"${sc ? ` style="--ssc:${sc}"` : ''}>${sc ? `<div class="sslbl">${t('superset')}</div>` : ''}
      <div class="tph"><b class="tpname">${esc(exName(ex))}</b><button data-rm class="tprm" aria-label="${t('remove')}">${svgIcon('x', 18, 2)}</button></div>
      <div class="tpmeta"><small class="exmeta"><span style="color:${gymInk(muCol(ex.h)) || 'inherit'}">${ML(ex.h)}</span> · ${eqIcon(ex.e, 13)}<span style="color:${gymInk(EQ_COL[ex.e]) || 'inherit'}">${EL(ex.e)}</span></small><button data-demo2 class="pill2 formb" aria-label="${t('formBtn')}">${ICO_EYE}${t('formPill')}</button></div>
      <div class="tpsteps">${stp('s', t('setsL'), `<b>${e.sets}</b>`)}
      ${card ? stp('r', t('minLbl'), `<input data-reps value="${esc(reps)}" inputmode="numeric">`) : stp('rs', t('restL'), `<b>${fmtRest(rest30(e.rest))}</b>`)}</div></div>`; }).join('') || `<p class="hint">${t('nothingHere')}</p>`;
  if(TP.exercises.filter(e => !isCardio(e.exId)).length > 1) $('tpList').insertAdjacentHTML('beforeend', `<p class="hint">${t('ssHint')}</p>`);
}

function openTpl(x, type){
  TP = x ? JSON.parse(JSON.stringify(x)) : { id: null, name: type ? typeLabel_(type) : '', type: type || 'full', exercises: [] };
  $('tpTitle').textContent = x && x.id ? t('editWorkout') : t('newWorkout'); $('tpName').value = TP.name; setSeg('#tpType', TP.type); $('tpType').classList.add('hide');
  $('tpDel').classList.toggle('hide', !(x && x.id)); drawTpl(); open('ovTpl');   // 0.7.4.3: a Gym Coach workout opens here unsaved (no id)
}

// the workout type is worked out from its exercises
function inferType(list){
  if(!list.length) return 'full'; if(list.every(e => isCardio(e.exId))) return 'cardio';
  let up = 0, low = 0; list.forEach(e => { const mu = (exById(e.exId) || {}).mu || {}; Object.entries(mu).forEach(([h, v]) => { const g = (HEADS[h] || [])[2], r = (GROUPS[g] || [])[2]; if(r === 'up') up += v; else if(r === 'low') low += v; }); });
  const tot = up + low || 1; return low / tot >= .6 ? 'legs' : up / tot >= .75 ? 'upper' : 'full';
}

async function loadFedb(){ if(FEDB) return FEDB; let err; for(const u of FEDB_URLS){ try{ const r = await fetchT(u, {}, 20000); if(r.ok){ FEDB = await r.json(); return FEDB; } }catch(e){ err = e; } } throw err || new Error('load'); }

// Strong matches only: same equipment and the photo's name is the exercise's name (at most one extra word).
// Anything weaker shows no photo: no picture is better than a wrong one.
function demoMatches(exId){
  const ex = exById(exId), mine = tokz(ex.en).split(' ').filter(Boolean), eq = EQ_FE[ex.e]; if(!eq || !mine.length) return [];
  return FEDB.map(d => { if(d.equipment !== eq) return null; const th = tokz(d.name).split(' ').filter(Boolean), extra = th.length - mine.length;
    if(!mine.every(w => th.includes(w)) || extra > 1) return null; return { d, s: -extra }; })
    .filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 3).map(x => x.d);
}

// the photos to offer for one exercise: our hand-picked one (or none), else a strong guess; the user's own pick wins, "Wrong Photo?" hides it
function demoList(exId){
  const saved = (ui.demoPick || {})[exId], mine = saved && FEDB.find(z => z.id === saved);
  const hasPick = Object.prototype.hasOwnProperty.call(FORM_PICK, exId), pick = hasPick && FORM_PICK[exId] && FEDB.find(z => z.id === FORM_PICK[exId]);
  let list = hasPick ? (pick ? [pick] : []) : demoMatches(exId);
  if((ui.formWrong || {})[exId]) list = [];
  if(mine) list = [mine].concat(list.filter(d => d.id !== mine.id));
  return list;
}

// ---------- Form page (canvas Gym.dc.html): crossfading photos · How to do it + Common mistakes · fixed muscle map ----------
// part 08 (owner I2): the Form window follows the attachment picked for this exercise (this workout's entry, else the one remembered for the exercise);
// a rendered video form/<id>/<attachment>.webm is used when it is listed in FORM_VIDEOS, else form/<id>/default, else the photos as today. Never guessed.
const FORM_VIDEOS = {};   // exercise id -> the video variants that exist ('default', 'rope', ...); empty until the Blender renders are delivered (docs/blender-manifest.md)
function demoAtt(exId){ const x = active && active.exercises.find(z => z.exId === exId && z.att); return x ? x.att : ((exGear[exId] || {}).att || null); }
async function openDemo(exId){
  DEMO.exId = exId; DEMO.att = attCan(exId) ? demoAtt(exId) : null; clearInterval(DEMO.timer); const x = exById(exId), L_ = lang === 'el' ? 1 : 0;
  $('dmTitle').textContent = exName(exId) + (DEMO.att ? ' · ' + attName(DEMO.att) : ''); $('dmNext').classList.add('hide'); $('dmWrong').classList.add('hide');
  $('dmPhoto').innerHTML = `<span class="fpcap">${t('formLoading')}</span>`;
  const steps = (DEMO.att && DEMO.att !== 'none' ? [t('attCue_' + DEMO.att)] : []).concat((CUES[x.p] || []).map(c => c[L_])).concat(SPECIFIC[exId] ? [SPECIFIC[exId][L_]] : []), errs = (MISTAKES[x.p] || []).map(c => c[L_]);
  const left = `<div class="fpl">${steps.length || lang !== 'el' ? `<div class="fpblk"><b class="fph">${svgIcon('check', 16, 2.4)}${t('howTo')}</b><ol id="dmSteps">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>` : ''}
    ${errs.length ? `<div class="fpblk"><b class="fph warn">${svgIcon('warn', 16, 2.2)}${t('mistakesT')}</b><ul class="fpx">${errs.map(s => `<li><span class="xred">${svgIcon('x', 14, 2.6)}</span>${esc(s)}</li>`).join('')}</ul></div>` : ''}</div>`;
  const map = isCardio(exId) ? '' : `<div class="fpr"><div class="fpsw"><span>${t('formPct')}</span><button class="switch ${ui.formPct === false ? '' : 'on'}" id="dmPct" type="button" role="switch" aria-checked="${ui.formPct !== false}" aria-label="${t('formPct')}"><i></i></button></div>
    <div class="fpstage bodymap" id="fmStage"></div></div>`;
  $('dmBody').classList.toggle('one', !map); $('dmBody').innerHTML = left + map;
  open('ovDemo');
  if(map) requestAnimationFrame(() => formMap(exId));
  const vids = FORM_VIDEOS[exId] || [], vk = DEMO.att && vids.includes(DEMO.att) ? DEMO.att : vids.includes('default') ? 'default' : null;
  if(vk){ $('dmPhoto').innerHTML = `<video class="fpvid" src="form/${exId}/${vk}.webm" poster="form/${exId}/${vk}.png" autoplay loop muted playsinline aria-hidden="true"></video>`; return; }   // a rendered video: no photo set needed
  try{ await loadFedb(); }catch(e){ $('dmPhoto').innerHTML = `<span class="fpcap">${t('formFail')}</span>`; return; }
  if(DEMO.exId !== exId) return;
  DEMO.list = demoList(exId); DEMO.i = 0; drawDemo();
}

function drawDemo(){
  clearInterval(DEMO.timer); const d = DEMO.list[DEMO.i];
  if(!d){ $('dmPhoto').innerHTML = `<span class="fpcap">${t('formNone')}</span>`; $('dmNext').classList.add('hide'); $('dmWrong').classList.add('hide'); return; }
  $('dmNext').classList.toggle('hide', DEMO.list.length < 2); $('dmWrong').classList.remove('hide');
  const imgs = (d.images || []).map(FEDB_IMG);
  $('dmPhoto').innerHTML = imgs.map((u, i) => `<img src="${u}" alt="" class="${i ? '' : 'on'}" loading="eager">`).join('') +
    (imgs.length > 1 ? `<span class="fpdots">${imgs.map((u, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</span>` : '');
  // our own short steps come first; the photo set's (English) steps fill in when we have none, in English only
  const ol = $('dmSteps'); if(ol && !ol.children.length && lang !== 'el') ol.innerHTML = (d.instructions || []).slice(0, 5).map(s => `<li>${esc(s)}</li>`).join('');
  if(imgs.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let k = 0; DEMO.timer = setInterval(() => { const ph = $('dmPhoto'); if(!$('ovDemo').classList.contains('open')){ clearInterval(DEMO.timer); return; }
    k = (k + 1) % imgs.length; ph.querySelectorAll('img').forEach((x, j) => x.classList.toggle('on', j === k)); ph.querySelectorAll('.fpdots i').forEach((x, j) => x.classList.toggle('on', j === k)); }, 2000);
}

// 0.7.1: the muscle map is fixed (no pinch, drag or double-tap): one side of the body fitted onto the working heads,
// with a leader line and % for EVERY working muscle. The stage grows taller when there are many labels.
const FM = { s: 1, x: 0, y: 0 };
function formMap(exId){
  const st = $('fmStage'); if(!st) return; const x = exById(exId), sh = DEMO.att ? attShift(exId, DEMO.att) : null, mu = sh || x.mu || {};   // part 08: the chosen attachment's split
  // owner Dec 2026: the RECOVERY+ figure (same body as the picker, RECOVERY+ and exercise info), the side that shows more of the work;
  // label anchors from the right-hand copy of each worked head (so leader lines run right), in the figure's own sheet pixels
  const S = recSex(), D = RA_DATA[S], sideHeads = sd => new Set(D[sd].p.map(a => a[0]));
  const sideSum = sd => [...sideHeads(sd)].reduce((s, h) => s + (mu[h] || 0), 0), side = sideSum('b') > sideSum('f') ? 'b' : 'f';
  const F = D[side], [bx, by, bw, bh] = F.box, mid = bx + bw / 2, pts = {};
  F.p.forEach(([h, d]) => { if(!(mu[h] > 0)) return; const b = raPathBox(d); if((b[0] + b[2]) / 2 < mid - 4) return;
    (pts[h] = pts[h] || []).push([b[0] - bx, b[1] - by], [b[2] - bx, b[3] - by], [(b[0] + b[2]) / 2 - bx, (b[1] + b[3]) / 2 - by]); });
  const heads = Object.keys(pts).map(h => { const p = pts[h], xs = p.map(q => q[0]), ys = p.map(q => q[1]);
    return { h, v: mu[h], ax: xs.reduce((a, b) => a + b, 0) / xs.length, ay: ys.reduce((a, b) => a + b, 0) / ys.length, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; })
    .sort((a, b) => b.v - a.v);
  const W = st.clientWidth || 163, H = Math.max(300, heads.length * 36 + 30), BW = Math.round(W * .55);
  const max = Math.max(...Object.values(mu), 1);
  st.innerHTML = `<svg id="fmSvg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(heads.map(z => ML(z.h) + ' ' + Math.round(z.v) + '%').join(', '))}">
    <defs><clipPath id="fmClip"><rect x="0" y="0" width="${BW}" height="${H}"/></clipPath></defs>
    <g clip-path="url(#fmClip)"><g id="fmBody">${recoveryAnatomySVG({ sex: S, view: side === 'f' ? 'front' : 'back', colorsByHead: raExerciseCols(mu, HEAD_COL), crop: F.box, w: bw, h: bh, idPrefix: 'fm' })}</g></g><g id="fmLbl" style="transition:opacity .25s;opacity:${ui.formPct === false ? 0 : 1}"></g></svg>`;
  const bx0 = heads.length ? Math.min(...heads.map(z => z.x0)) : bw / 2, bx1 = heads.length ? Math.max(...heads.map(z => z.x1)) : bw,
    by0 = heads.length ? Math.min(...heads.map(z => z.y0)) : bh * .13, by1 = heads.length ? Math.max(...heads.map(z => z.y1)) : bh * .67;
  const s0 = Math.max(.24, Math.min(1.4, BW * .9 / Math.max(50, bx1 - bx0), H * .85 / Math.max(50, by1 - by0)));
  Object.assign(FM, { st, W, H, BW, heads, s: s0, x: BW / 2 - s0 * (bx0 + bx1) / 2, y: H / 2 - s0 * (by0 + by1) / 2 }); fmApply();
}
function fmApply(){
  const b = $('fmBody'); if(!b) return; b.setAttribute('transform', `translate(${FM.x.toFixed(2)} ${FM.y.toFixed(2)}) scale(${FM.s.toFixed(4)})`);
  const show = FM.heads.map(h => ({ ...h, sx: Math.min(FM.BW - 4, Math.max(4, FM.x + FM.s * h.ax)), sy: Math.min(FM.H - 4, Math.max(4, FM.y + FM.s * h.ay)) })).sort((a, b) => a.sy - b.sy);
  const gap = 36, ys = []; show.forEach((h, i) => ys.push(Math.max(i ? ys[i - 1] + gap : 22, Math.min(FM.H - 12, h.sy))));
  for(let i = ys.length - 1; i >= 0; i--){ const lim = (i === ys.length - 1 ? FM.H - 12 : ys[i + 1] - gap); if(ys[i] > lim) ys[i] = lim; }
  const lx = FM.BW + 6, top = FM.heads[0] && FM.heads[0].h;
  $('fmLbl').innerHTML = show.map((h, i) => `<path d="M${h.sx.toFixed(1)} ${h.sy.toFixed(1)}L${lx - 2} ${(ys[i] - 4).toFixed(1)}" stroke="var(--t-muted)" stroke-width="1" fill="none"/><circle cx="${h.sx.toFixed(1)}" cy="${h.sy.toFixed(1)}" r="2" fill="var(--t-text)"/>
    <text x="${lx}" y="${(ys[i] - 8).toFixed(1)}" font-size="12" fill="var(--t-muted)">${esc(ML(h.h))}</text><text x="${lx}" y="${(ys[i] + 9).toFixed(1)}" font-size="15" font-weight="700" font-style="italic" fill="${h.h === top ? 'var(--t-accent)' : 'var(--t-text)'}">${Math.round(h.v)}%</text>`).join('');
}

// keep (V27 picker): adding from here leaves the picker open (it shows the add itself, with Undo)
function openExInfo(id, addCb, keep){
  const x = exById(id);
  if(x.custom){ exInfoCustom(x, addCb, keep); return; }
  const mus = Object.entries(x.mu).sort((a, b) => b[1] - a[1]), L_ = lang === 'el' ? 1 : 0;
  const cues = (CUES[x.p] || []).map(c => c[L_]).concat(SPECIFIC[id] ? [SPECIFIC[id][L_]] : []), errs = (MISTAKES[x.p] || []).map(c => c[L_]);
  const h = exHistory(id), bestW = h.length ? Math.max(...h.flatMap(s => s.sets.map(z => +z.w))) : null, bestV = h.length ? Math.max(...h.map(s => exVol(id, s.sets.map(z => ({ ...z, done: true })), s.cv))) : null;
  $('eiTitle').textContent = exName(x);
  $('eiBody').innerHTML = `<div class="row" style="align-items:center;justify-content:flex-start;gap:12px"><div><small class="rmeta">${EL(x.e)} · ${ML(x.m)}</small></div><button type="button" class="pill2 formb eiform" id="eiForm" aria-label="${t('formT')}">${ICO_EYE}${t('formPill')}</button>${!isCardio(id) && h.length ? `<button type="button" class="pill2 formb eiform" id="eiProg">${svgIcon('chart', 16, 2.2)}${t('eiProgB')}</button>` : ''}</div>
    ${h.length ? `<p class="rmeta" style="margin:10px 0 0">${t('bestW')}: <b>${fmt(bestW)} kg</b> · ${t('bestV')}: <b>${Math.round(bestV).toLocaleString()} kg</b></p>` : ''}
    ${isCardio(id) ? '' : `<div class="eimap">${raExerciseSVG(x.mu, { sex: recSex(), colours: HEAD_COL, idPrefix: 'ei', maxWidth: 340 })}</div>`}
    ${isCardio(id) ? '' : `<button class="foldh" type="button" id="eiMoreB" aria-expanded="false"><b>${t('eiMore')}</b><i>${svgIcon('down', 18, 2)}</i></button>`}
    <div id="eiMore" class="${isCardio(id) ? '' : 'hide'}"><h3>${t('musclesWorked')}</h3>${mus.map(([k, v]) => `<div class="mrow"><small>${esc(ML(k))}</small><span class="mbar"><i style="width:${v}%;background:${(GROUPS[HEADS[k] ? HEADS[k][2] : 'other'] || GROUPS.other)[3]}"></i></span><b>${v}%</b></div>`).join('')}
    <p class="hint">${t('pctNote')}</p>
    ${cues.length ? `<h3 class="fph">${svgIcon('check', 16, 2.4)}${t('howTo')}</h3><ul class="feed">${cues.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
    ${errs.length ? `<h3 class="fph warn">${svgIcon('warn', 16, 2.2)}${t('mistakesT')}</h3><ul class="feed fpx">${errs.map(c => `<li><span class="xred">${svgIcon('x', 14, 2.6)}</span>${esc(c)}</li>`).join('')}</ul>` : ''}</div>`;
  const mb = $('eiMoreB'); if(mb) mb.onclick = () => { const o = $('eiMore').classList.toggle('hide'); mb.classList.toggle('open', !o); mb.setAttribute('aria-expanded', String(!o)); };
  $('eiAdd').classList.toggle('hide', !addCb);
  $('eiAdd').onclick = () => { close('ovExInfo'); if(!keep) close('ovExPick'); addCb && addCb(id); };
  $('eiForm').onclick = () => openDemo(id);
  { const pb = $('eiProg'); if(pb) pb.onclick = () => { Phone.haptic(); openExProg(id); }; }   // owner, 1 Jan 2027: info and progress are one tap apart
  open('ovExInfo');
}
// an exercise's progress window (ovSbmEx, progress.js) from anywhere: the coach's cards, Exercise Info. Nothing logged in the chosen period → says so
function openExProg(id){ if(openSbmEx(id) === false) toast(t('sbmNeed2'), undefined, undefined, 'chart'); }
// your own exercise: the muscles you chose (no percentages: there are none), its settings, no rank, and its QR code to share it
function exInfoCustom(x, addCb, keep){
  const s = cxSpec(x), lit = Object.fromEntries(Object.keys(x.mu || {}).map(h => [h, 100])), uni = isUni(x.id);
  $('eiTitle').textContent = exName(x);
  $('eiBody').innerHTML = `<div class="cxinfo"><small class="rmeta">${esc(exTitle(EL(x.e)))} · ${esc(t(uni ? 'cxEachSide' : 'cxBothSides'))}</small>
    <div class="eimap">${raExerciseSVG(lit, { sex: recSex(), colours: HEAD_COL, idPrefix: 'eic', maxWidth: 340 })}</div>
    <div class="cxchips">${s.mus.map((m, i) => `<span class="cxchip" style="--pc:${exmCol(m)}"><i aria-hidden="true"></i>${esc(pkName(m))}${i ? '' : `<small>${esc(t('cxPrimary'))}</small>`}</span>`).join('')}${s.heads.map(h => `<span class="cxchip" style="--pc:${HEAD_COL[h]}"><i aria-hidden="true"></i>${esc(pkName(h))}</span>`).join('')}</div>
    <div class="cxpol"><span class="cxpi no" aria-hidden="true">${svgIcon('x', 15, 2.6)}</span><div><b>${esc(t('cxNoRank'))}</b><p>${esc(t('cxNoRankSub'))}</p></div></div>
    <div class="cxpol"><span class="cxpi" aria-hidden="true">${gymIco('clock', 16, 2.2)}</span><div><b>${esc(t('cxRecT'))}</b><p>${esc(t('cxRecSub'))}</p></div></div>
    <button type="button" class="btn cxshare" id="eiShare">${gymIco('qr', 18, 2)}<span>${esc(t('cxShareQR'))}</span></button></div>`;
  $('eiShare').onclick = () => openCxQR(x.id);
  $('eiAdd').classList.toggle('hide', !addCb);
  $('eiAdd').onclick = () => { close('ovExInfo'); if(!keep) close('ovExPick'); addCb && addCb(x.id); };
  open('ovExInfo');
}

// ---------- 0.8 (24 Nov): the Gym Buddy home is a bento grid ----------
// Workouts (left, top) · Progress (left, below) · RECOVERY+ (right, tall) · Week Planner (full width). Start Workout is the floating pill.
// Read-only over tpls, sessions, gymPlan; the rotating Progress stat is picked once per visit (never the same as last time: ui.gpStat).
const GH_MAIN = ['chest', 'back', 'shoulders', 'quads', 'hamstrings', 'glutes', 'biceps', 'triceps'];
const ghKey = h => { const g = HEADS[h] && HEADS[h][2]; return !g || g === 'cardio' || g === 'other' ? null : g === 'arms' || g === 'core' ? h : g; };
// Sets per muscle for the Workouts tile (refinement patch 12, #5, owner Q31): COMPLETED sets only, each counted once for the muscle the
// exercise mainly trains (sbmPrimary(): the biggest share, first row on a tie; no secondary share). Warm-ups, drop stages, the R half of an
// L/R pair and skipped sides are not counted (isMainSet). range 'week' = this calendar week (Monday to Sunday, like the planner), 'all' = every saved workout.
// Spider tile: the period is a Settings choice: week = last 7 days, month = last 30, year = last 365 (rolling, so the tile is never empty on the 1st), all = every saved workout; unknown = month.
const GH_DAYS = { week: 7, month: 30, year: 365 };
const ghSetsRange = () => ui.ghSets in GH_DAYS || ui.ghSets === 'all' ? ui.ghSets : 'month';   // chosen in Settings › Customize › Workouts Chart Period
function ghMuscleSets(range){ const rg = range || ghSetsRange(), tot = {}, from = GH_DAYS[rg] ? addDays(todayKey(), 1 - GH_DAYS[rg]) : '', prim = {};
  sessions.forEach(s => { const d = s.date || String(s.start || '').slice(0, 10); if(from && (!d || d < from)) return;
    (s.exercises || []).forEach(x => { if(isCardio(x.exId)) return; const k = x.exId in prim ? prim[x.exId] : (prim[x.exId] = (sbmPrimary(x.exId) || [])[0] || null); if(!k) return;
      const n = (x.sets || []).filter(st => st.done && !st.skip && isMainSet(st)).length; if(n) tot[k] = (tot[k] || 0) + n; }); });
  return tot; }
// weekly training volume (kg) of the last 8 weeks, Monday to Sunday, oldest first
function ghWeekVol(){ const w0 = Streak.monday(todayKey()), out = Array(8).fill(0);
  sessions.forEach(s => { const d = s.date || String(s.start || '').slice(0, 10); if(!d) return;
    const k = 7 + Math.round((new Date(Streak.monday(d) + 'T12:00:00') - new Date(w0 + 'T12:00:00')) / 6048e5); if(k >= 0 && k < 8) out[k] += +s.vol || 0; });
  return out; }
function ghStats(){ const out = [], wv = ghWeekVol(), a = wv.slice(0, 4).reduce((x, y) => x + y, 0), b = wv.slice(4).reduce((x, y) => x + y, 0);
  // trend colour: green = better, grey = steady (within 3 %), red = worse
  const vp = a > 0 && b > 0 ? (b / a - 1) * 100 : 0, vdir = vp >= 3 ? 'up' : vp <= -3 ? 'down' : 'flat';
  if(a > 0 && b > 0) out.push({ key: 'vol', num: sbmPct(vp), sub: t('ghVol'), dir: vdir });
  const done = sessions.slice().sort((x, y) => String(y.start).localeCompare(String(x.start)));
  for(const s of done){ const pr = (s.prs || []).filter(p => p.kind === 'w' && +p.w > 0).pop(); if(pr){ out.push({ key: 'pr', dir: 'up', num: `${fmt(bwOut(pr.w))} ${bwU()}`, sub: t('ghPr', { n: exName(pr.exId), r: pr.r }) }); break; } }
  // best lift: completed sets only (Patch 11, #30); warm-ups are type 'W' (no set has a 'warm' field), a skipped side was not lifted
  let best = null; sessions.forEach(s => (s.exercises || []).forEach(x => { if(isCardio(x.exId) || exById(x.exId).e === 'bodyweight') return;
    (x.sets || []).forEach(st => { if(!st.done || st.skip || st.type === 'W') return; const w = +st.w || 0; if(w > 0 && (!best || w > best.w)) best = { w, r: +st.r || 0, id: x.exId }; }); }));
  if(best) out.push({ key: 'best', dir: 'up', num: `${fmt(bwOut(best.w))} ${bwU()}`, sub: t('ghBest', { n: exName(best.id), r: best.r }) });
  if(sessions.length >= GH_MIN){ const m = sbmMuscles().map(sbmStat).filter(x => x && x.pct !== undefined && x.pct > 0).sort((x, y) => y.pct - x.pct)[0];
    if(m) out.push({ key: 'mus', dir: 'up', num: sbmPct(m.pct), sub: t('ghMus', { n: m.name }) }); }
  return { out, wv, vdir }; }
let GH_STAT = null;
const GH_MIN = 8;   // Progress shows its stats and curve only once this many workouts are done (a message counts up until then)
function ghPick(list, fresh){
  if(!fresh && GH_STAT && list.some(x => x.key === GH_STAT)) return list.find(x => x.key === GH_STAT);
  const pool = list.length > 1 ? list.filter(x => x.key !== ui.gpStat) : list, pick = pool[Math.floor(Math.random() * pool.length)];
  GH_STAT = pick ? pick.key : null; if(pick && ui.gpStat !== pick.key){ ui.gpStat = pick.key; saveUI(); } return pick; }
// the 8-week volume as a smooth wave with a light fill under it: the in-between weeks are softened a little (a week's jump is
// spread over its neighbours) and drawn as one flowing curve whose bends never poke above the top or below the floor of the box
function ghLine(wv){ const W = 142, H = 44, n = wv.length, sm = wv.map((v, i) => i === 0 || i === n - 1 ? v : (wv[i - 1] + 2 * v + wv[i + 1]) / 4);
  const mx = Math.max(...sm), lo = Math.min(...sm), rng = mx - lo || 1, top = 4, bot = H - 4;
  const P = sm.map((v, i) => [W * i / (n - 1), mx ? top + (bot - top) * (1 - (v - lo) / rng) : bot]), f = x => x.toFixed(1), cl = y => Math.min(bot, Math.max(top, y));
  let c = `M${f(P[0][0])},${f(P[0][1])}`;
  for(let i = 0; i < n - 1; i++){ const a = P[Math.max(0, i - 1)], b = P[i], e = P[i + 1], g = P[Math.min(n - 1, i + 2)];
    c += `C${f(b[0] + (e[0] - a[0]) / 6)},${f(cl(b[1] + (e[1] - a[1]) / 6))} ${f(e[0] - (g[0] - b[0]) / 6)},${f(cl(e[1] - (g[1] - b[1]) / 6))} ${f(e[0])},${f(e[1])}`; }
  const L = P[n - 1];
  return `<svg class="ghline" data-gf viewBox="-6 0 ${W + 12} ${H}" aria-hidden="true"><g class="gf-s"><path d="${c}L${W},${H - 0.5}L0,${H - 0.5}Z" class="ar gf-a"/><line x1="0" x2="${W}" y1="${H - 0.5}" y2="${H - 0.5}" class="base"/><g class="gf-r"><path d="${c}" class="ln gf-l"/></g><circle cx="${f(L[0])}" cy="${f(L[1])}" r="3.8" class="dot gf-tip"/></g></svg>`; }
const GH_CI = { workouts: 'barbell', progress: 'progress', calendar: 'calendar', bolt: 'bolt' };   // owner 20 Dec: coloured tile icons (ui.js colorIcon)
const ghHead = (ic, key, right) => `<div class="bth">${ic ? `<span class="btic">${GH_CI[ic] ? colorIcon(GH_CI[ic], 22) : svgIcon(ic, 18, 2)}</span>` : ''}<b>${esc(t(key))}</b>${right ? `<span class="btr">${right}</span>` : ''}</div>`;
// the Workouts tile has two spiders, upper body and lower body, that slide over every 9 s exactly like the RECOVERY+ body (same timer, same motion): fewer spokes each, so the chart can be big
// Shoulders (a long name with no nickname) sits at the bottom of the upper spider, never at a side
const GH_UP = ['chest', 'biceps', 'triceps', 'shoulders', 'back', 'core'], GH_LO = ['quads', 'hamstrings', 'glutes', 'adductors', 'calves'];
// the Workouts spider: one spoke per muscle, the shape grows outward with its completed sets (the busiest muscle reaches the outer ring); each name has its set count beside it in the theme colour. Core = abs + obliques
function ghSpider(t0, keys){ const tot = { ...t0, core: (t0.abs || 0) + (t0.obliques || 0) }, n = keys.length, mx = Math.max(1, ...keys.map(k => tot[k] || 0)), C = 100, CY = 108, R = 66, f = x => x.toFixed(1),
    ang = i => -Math.PI / 2 + 2 * Math.PI * i / n, pt = (i, r) => [C + R * r * Math.cos(ang(i)), CY + R * r * Math.sin(ang(i))];
  const ring = r => keys.map((_, i) => pt(i, r).map(f).join(',')).join(' '), at = (k, i) => pt(i, 0.06 + 0.94 * (tot[k] || 0) / mx);
  // placement rules (one fixed gap to the point everywhere): a point on the vertical line gets its label centred above / below it; every other point gets its label beside it
  // (right of it on the right half, left of it on the left half) centred on the point's own height, so mirrored points share a row and equal gaps
  const labels = keys.map((k, i) => { const [x, y] = pt(i, 1), c = Math.cos(ang(i)), v = Math.round(tot[k] || 0), pos = Math.abs(c) < 0.2 ? (Math.sin(ang(i)) < 0 ? 'gtop' : 'gbot') : c > 0 ? 'r' : 'l';
    return `<span class="gsl ${pos}${v ? ' on' : ''}" style="left:${(x / 2).toFixed(1)}%;top:${(y / 2).toFixed(1)}%"><em>${mqHtml(esc(k === 'hamstrings' ? t('ghHams') : ML(k)))}</em><b>${v}</b></span>`; }).join('');
  return `<div class="btspi"><svg viewBox="0 0 200 200" aria-hidden="true">${[1 / 3, 2 / 3, 1].map(r => `<polygon class="rg" points="${ring(r)}"/>`).join('')}${keys.map((_, i) => `<line class="sp" x1="${C}" y1="${CY}" x2="${f(pt(i, 1)[0])}" y2="${f(pt(i, 1)[1])}"/>`).join('')}<polygon class="sh" points="${keys.map((k, i) => at(k, i).map(f).join(',')).join(' ')}"/>${keys.map((k, i) => tot[k] ? `<circle class="dt" cx="${f(at(k, i)[0])}" cy="${f(at(k, i)[1])}" r="3.6"/>` : '').join('')}</svg>${labels}</div>`; }
function ghFabClear(){ const fab = $('fab'), pg = $('pgGym'); if(!fab || !pg || fab.classList.contains('hide')) return;
  const cs = getComputedStyle(fab), m = new DOMMatrix(cs.transform === 'none' ? undefined : cs.transform), tr = cs.translate && cs.translate !== 'none' ? parseFloat(cs.translate.split(' ')[1] || 0) || 0 : 0;
  const top = fab.getBoundingClientRect().top - m.m42 - tr; if(top > 0) pg.style.setProperty('--fabclear', Math.round(pg.clientHeight - top + 7) + 'px'); }
// the Progress tile's muscles: strength change per muscle over the Progress page's period (js/progress.js sbmStat), the biggest first, three at most
function ghProgTop(){ if(typeof sbmMuscles !== 'function') return []; let L = [];
  try{ L = sbmMuscles().map(sbmStat).filter(x => x && Number.isFinite(x.pct)); }catch(e){ return []; }
  return L.some(x => Math.abs(x.pct) >= .5) ? L.sort((a, b) => b.pct - a.pct).slice(0, 3) : []; }   // all flat: the old stat + volume line says more
// owner 17 Dec (#2): opening Gym Buddy draws its graphs in, once per visit (never on a redraw): the muscle webs grow out from the middle with a small
// spring and their set counts count up, the volume line draws itself left to right (then its fill and end dot), the big Progress number and the
// muscles under it count up. Transform / opacity / stroke only; Reduce Motion: they are simply there
function ghGraphsIn(){ if(reducedMotion()) return; const A = (el, kf, o) => el && el.animate && el.animate(kf, { fill: 'backwards', ...o }), D = 60;   // D: after the tile's own rise
  $('ghLib').querySelectorAll('.btspi').forEach(sp => {
    sp.querySelectorAll('.sh').forEach(sh => A(sh, [{ transform: 'scale(0)', opacity: .3 }, { transform: 'scale(1)', opacity: 1 }], { duration: 900, delay: D + 120, easing: 'cubic-bezier(.3,1.25,.5,1)' }));
    sp.querySelectorAll('.dt').forEach((dt, i) => A(dt, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: D + 700 + i * 40, easing: 'ease-out' }));
    sp.querySelectorAll('.gsl b').forEach(b => countUp(b, 0, 900, D + 120)); });
  { const g = $('ghProg'); graphFlow(g);
    g.querySelectorAll('.btstat.big b').forEach(b => countUp(b, 0, 900, D + 150));
    g.querySelectorAll('.ghmus span').forEach((r, i) => { A(r, [{ opacity: 0, transform: 'translate3d(-6px,0,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], { duration: 400, delay: D + 450 + i * 120, easing: 'cubic-bezier(.2,.9,.25,1)' });
      countUp(r.querySelector('b'), 0, 800, D + 450 + i * 120); }); } }
function renderGymHub(fresh){
  if(!$('ghLib')) return;
  // Workouts: spider charts of completed sets per muscle (primary muscle only), upper and lower body, sliding like the RECOVERY+ body; period chosen in Settings (ui.ghSets)
  { const rg = ghSetsRange(), tot = ghMuscleSets(rg), any = [...GH_UP, ...GH_LO].some(k => k === 'core' ? tot.abs || tot.obliques : tot[k]), box = $('ghLib');
    const per = esc(t({ week: 'ghPerW', month: 'ghPerM', year: 'ghPerY' }[rg] || 'ghRangeA'));   // Dec 2026 (owner): the tile says which days its set counts cover
    const html = ghHead('workouts', 'hubLib', per) + (any ? `<div class="ghfigs spi">${[['upper', GH_UP], ['lower', GH_LO]].map(([v, ks]) => `<div class="ghfig" data-v="${v}" role="img" aria-label="${esc(t(v === 'upper' ? 'ghUpper' : 'ghLower'))}">${ghSpider(tot, ks)}</div>`).join('')}</div>` : `<p class="btempty">${esc(t(rg === 'all' ? 'ghNoSets' : 'ghNoSetsM'))}</p>`);
    if(setHTML(box, html)) box.querySelectorAll('.ghfig').forEach((f, i) => f.classList.toggle('off', i !== GH_LIB.side));
    { const r = box.querySelector('.bth .btr'), b = box.querySelector('.bth b'); if(r && b){ r.hidden = false; r.hidden = b.scrollWidth > b.clientWidth + 1; } } }   // no room next to a long title (Greek, small phones): the title wins
  // Progress (owner 17 Dec #6): the Progress page in small: the muscle with the strongest strength gain (as the page's ring, same period),
  // then the next two muscles; with no muscle numbers yet it falls back to the rotating stat + the 8-week volume line
  { const top = sessions.length >= GH_MIN ? ghProgTop() : [];
    if(top.length){ const [a, ...rest] = top;   // no period label beside the title: it would cut "Progress" short on a half-width tile
      setHTML($('ghProg'), ghHead('progress', 'hubProg') + `<div class="btstat big ${a.dir || 'flat'}"><b>${esc(sbmPct(a.pct))}</b><span>${esc(t(a.pct > 0 ? 'ghBestGain' : 'ghTopMus', { m: a.name }))}</span></div>`
        + (rest.length ? `<div class="ghmus">${rest.map(x => `<span><em>${esc(x.name)}</em><b class="${x.dir || 'flat'}">${esc(sbmPct(x.pct))}</b></span>`).join('')}</div>` : ''));
    } else
  { const ok = sessions.length >= GH_MIN, st = ok ? ghStats() : { out: [], wv: [] }, s = ok ? ghPick(st.out, fresh) : null;
    setHTML($('ghProg'), ghHead('progress', 'hubProg') + (s ? `<div class="btstat big ${s.dir || 'flat'}"><b>${esc(s.num)}</b><span>${esc(s.sub)}</span></div>` : `<p class="btempty">${esc(ok ? t('ghNoStat') : t('ghNoSes', { n: GH_MIN, d: Math.min(sessions.length, GH_MIN) }))}</p>`) +
      (ok ? `<div class="ghvol ${st.vdir}">${ghLine(st.wv)}<small class="btsub">${esc(t('ghVol8'))}</small></div>` : '')); } }
  // RECOVERY+: only the body, front and back, sliding every 9 s
  { const rr = RecoveryPlus.compute(), col = recHeadColors(rr.tr), fig = v => recoveryAnatomySVG({ sex: recSex(), view: v, colorsByHead: col, idPrefix: 'gh' + v, maxWidth: 260 });
    const side = GH_REC.side, key = JSON.stringify(col) + recSex() + lang;
    if($('ghRec')._k !== key){ $('ghRec')._k = key; $('ghRec').innerHTML = ghHead('bolt', 'hubRec') + `<div class="ghfigs"><div class="ghfig${side ? ' off' : ''}" data-v="front">${fig('front')}</div><div class="ghfig${side ? '' : ' off'}" data-v="back">${fig('back')}</div></div>`; }
    $('ghRec').setAttribute('aria-label', t('hubRec')); pauseOffscreen($('ghRec')); if(!GH_REC.tm) ghRecArm(); }
  renderGymWeek();
  // the grid ends 7 px above the Start Workout pill (its place depends on the phone's safe area, so it is measured, once per draw).
  // 0.7.11 #6: its resting place, not where its slide-in happens to be (a draw while the pill slid back in put the Week Planner under it)
  ghFabClear();
  [['ghLib', 'hubLib'], ['ghProg', 'hubProg'], ['ghWeek', 'hubWeek']].forEach(([id, k]) => $(id).setAttribute('aria-label', t(k)));
  { const p = $('pgGym'); if(p) p.classList.remove('bentofree'); }   // Gym Buddy home never scrolls (the cards shrink instead)
  if(fresh){ bentoRise($('gBento')); ghGraphsIn(); }
}
// Week Planner: Mon … Sun pills (done = green tick, today = accent ring, gym day = raised grey with the gym icon, rest = dark with a dash).
// Patch 27 (#4): a planned Gym Day that was skipped (Skip on the gym card, or a past planned day with no workout) = red X in the same circle;
// a Rest Day with a workout logged gets the tick too. "Done" is the streak's own rule (Streak.qualDays: a finished workout saved on that date),
// so the icons and the streak always agree, and a corrected / added workout changes the icon at once (nothing is stored here).
function renderGymWeek(){
  const tk = todayKey(), twd = new Date(tk + 'T12:00:00').getDay(), monday = addDays(tk, -((twd + 6) % 7)), wd = t('wdShort').split(' ');
  const qd = Streak.qualDays(sessions);
  let n = 0;
  const pills = [1, 2, 3, 4, 5, 6, 0].map((d, i) => { const p = gymPlan[d] || {}, date = addDays(monday, i), done = qd.has(date), gym = !!p.tpl && p.tpl !== 'rest', today = d === twd;
    const own = days[date], skip = !done && ((own && own.skipped) || (gym && date < tk && !(own && own.type === 'rest'))), aw = !done && Away.isOff(date);   // Away Mode (owner 27 Dec 2026): every away day without a workout, rest days too, is a grey circle with a plane, never a red X
    if(gym || done) n++;
    const tp = gym && p.tpl !== 'gym' ? tpls.find(x => x.id === p.tpl) : null, lab = aw ? t('awShort') : !gym && !done && !skip ? t('restDayS') : tp ? tp.name : t('gymL');
    const ic = done ? svgIcon('check', 18, 3) : aw ? svgIcon('plane', 18, 2) : skip ? svgIcon('x', 18, 3) : gym ? svgIcon('workouts', 18, 2) : '<u></u>';
    const st = done ? 'done' : aw ? 'rest away' : skip ? 'skip' : gym ? 'gym' : 'rest', aria = done ? ` aria-label="${esc(t('wpDoneA'))}"` : aw ? ` aria-label="${esc(t('awTitle'))}"` : skip ? ` aria-label="${esc(t('wpSkipA'))}"` : '';
    return `<span class="wpd ${st}${today ? ' today' : ''}"><small>${esc((wd[d] || '').charAt(0))}</small><i${aria ? ' role="img"' + aria : ''}>${ic}</i><em>${esc(lab)}</em></span>`; }).join('');
  pauseOffscreen($('ghWeek'));
  if(!setHTML($('ghWeek'), ghHead('calendar', 'hubWeek', `${esc(t('ghTotal'))} <b>${n}</b>`) + `<div class="wpdays">${pills}</div>`)) return;   // unchanged: the ticker keeps running
}
// the RECOVERY+ tile switches sides every 9 s: the body slides out to the left and fades; only when it is almost gone does the other side fade in from the right (never one pushing the other).
// Only while the Gym home shows and the app is visible; Reduce Motion = no automatic switch.
const GH_REC = { side: 0, tm: 0 }, GH_LIB = { side: 0, tm: 0 };   // GH_LIB = the Workouts spiders (upper / lower): same 9 s rhythm, half a cycle (4.5 s) after the body so the two never move together
function ghRecStop(){ clearTimeout(GH_REC.tm); GH_REC.tm = 0; clearTimeout(GH_LIB.tm); GH_LIB.tm = 0; }
function ghRecArm(){ ghRecStop(); if(matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) return; GH_REC.tm = setTimeout(ghRecFlip, 9000); }
// slide one tile's two figures over (state = GH_REC or GH_LIB)
function ghSlide(box, st){ const figs = box && box.querySelectorAll('.ghfig'); if(!figs || figs.length < 2) return; const old = st.side, dir = old ? -1 : 1, from = figs[old], to = figs[1 - old]; st.side = 1 - old;
  if(box.classList.contains('offscr')){ from.classList.add('off'); to.classList.remove('off'); return; }   // scrolled out of view: switch without a slide
  const OUT = 480, IN = 540, GAP = OUT * .75;   // the new side starts when the old one is ~75 % gone (Dec 2026, owner: quicker, was 900 / 1000)
  from.animate([{ transform: 'translate3d(0,0,0)', opacity: 1 }, { transform: `translate3d(${-dir * 60}%,0,0)`, opacity: 0 }], { duration: OUT, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = () => { from.classList.add('off'); from.getAnimations().forEach(a => a.cancel()); };
  to.style.opacity = '0'; to.classList.remove('off');
  to.animate([{ transform: `translate3d(${dir * 60}%,0,0)`, opacity: 0 }, { transform: 'translate3d(0,0,0)', opacity: 1 }], { duration: IN, delay: GAP, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }).onfinish = () => { to.style.opacity = ''; to.getAnimations().forEach(a => a.cancel()); }; }
const ghShowing = box => box && !document.hidden && box.offsetParent !== null && !$('gHub').classList.contains('hide');
function ghRecFlip(){ GH_REC.tm = 0; const box = $('ghRec'); if(!ghShowing(box)) return;
  if(box.classList.contains('offscr')){ ghRecArm(); return; }   // scrolled out of view: wait, no slide
  ghSlide(box, GH_REC);
  ghRecArm(); GH_LIB.tm = setTimeout(ghLibFlip, 4500); }   // (armed after ghRecArm, which clears both timers) the spiders follow half a cycle later
function ghLibFlip(){ GH_LIB.tm = 0; const box = $('ghLib'); if(ghShowing(box)) ghSlide(box, GH_LIB); }
document.addEventListener('visibilitychange', () => { if(document.hidden) ghRecStop(); else if($('ghRec') && !$('gHub').classList.contains('hide') && !$('pgGym').classList.contains('hide')) ghRecArm(); });

function renderGym(){
  const h = location.hash.slice(1), sec = GSEC[h] || null;
  $('gHub').classList.toggle('hide', !!sec);
  $('gScanBox').classList.toggle('hide', sec !== 'tpl');   // Patch 18 (#27): Scan a Workout is a QR icon next to the title, Workouts only
  $('gRecHelpBox').classList.toggle('hide', sec !== 'rec');   // RECOVERY+: "?" opens the Recovery+ help window
  $('gBackBtn').classList.toggle('hide', !sec);
  $('gTabs').classList.toggle('hide', !sec);   // Refinements: Recovery is in the carousel too
  if(sec && typeof GYM_CAR === 'object') GYM_CAR.set(h);
  // 0.7.4.0.5: the section name is the page title (no second title under the header)
  $('pgGym').querySelector('header h1').textContent = t(sec ? { plan: 'hubWeek', tpl: 'hubLib', prog: 'hubProg', rec: 'hubRec' }[sec] : 'tabGym');
  ['plan', 'tpl', 'prog', 'rec'].forEach(k => $({ plan: 'gPlanV', tpl: 'gTplV', prog: 'gProgV', rec: 'gRecV' }[k]).classList.toggle('hide', sec !== k));
  $('gWeigh').classList.add('hide');   // Progress redesign (Dec 2026, owner): Body Weight is no longer on the Progress page (its new place is the owner's call)
  if(sec === 'prog' && typeof sbmSync === 'function') requestAnimationFrame(sbmSync);
  const today = planFor(todayKey()), tp = today && today.tpl && tpls.find(x => x.id === today.tpl);
  $('gStart').textContent = active ? t('resume', { m: Math.floor((Date.now() - new Date(active.start)) / 60000) }) : tp ? t('startToday', { n: tp.name }) : t('startAny');
  $('gStart').classList.toggle('hide', !!sec);   // 0.6.1: no Start button inside the Library
  const gap = gapDays(), cp = cbPlan(gap);
  $('gBanner').innerHTML = sec ? '' : Away.now() ? Away.banner() : cp && !active ? `<div class="alert slim"><span><b>${t('breakT', { n: gap })}</b><small>${t(cp.easy ? 'breakTxtS' : 'breakTxt', { p: Math.round(cp.base * 100) })}</small></span></div>` : cbShow() ? cbNote() : '';
  hubHead('pgGym', 'gDate', !sec);   // 0.8: bento home header (ui.js)
  { const shown = !$('pgGym').classList.contains('hide'), st = !sec && shown ? 'hub' : 'away', fresh = st === 'hub' && renderGym.st !== 'hub'; renderGym.st = st;
    if(st === 'hub') renderGymHub(fresh); else ghRecStop(); }   // drawn only while it shows (renderAll runs on every page)
  renderGymPlan(); renderTpls(); renderProgress(); if(sec === 'rec') renderRecovery();
  $('gOther').classList.toggle('hide', !sec || !!active || !tp || $('gStart').classList.contains('hide'));   // 0.8: the home has only the Start Workout pill
}

// ---------- Workout Done ----------
// Refinements #8 change 20A: the Gym Coach's recovery line. ONE AI call per finished workout, started the moment the workout is saved
// (finishWorkout), so it never waits for the Rank Up screens. The call is the same as before (aiRecovery: it also refines the hours, as it
// always did); it now returns one short sentence written from those same final hours. The sentence is saved with the workout
// (ses.recovNote + recovAI); ses.recovTried means it was asked once, so reopening the summary never asks again.
// No sentence (no key, offline, slow, failed): no card at all, the summary looks complete without it.
const REC_AI = {}, REC_SLOW = 25000;   // workout id → the call in flight; after REC_SLOW the card goes away (a late answer is still saved)
function startRecLine(ses){
  if(!AI.hasKey() || ses.recovTried || ses.recovAI || navigator.onLine === false || !Object.keys(ses.recovEst || {}).length) return;
  ses.recovTried = 1; saveG('ses');
  const p = aiRecovery(ses).then(res => { if(!res) return null; const s = sessions.find(x => x.id === ses.id) || ses;
      if(res.note){ s.recovAI = true; s.recovNote = res.note; saveG('ses'); renderAll(); } return res.note || null; })   // RECOVERY+: the AI explains; its hours are never saved over the estimate
    .catch(() => null).then(note => { delete REC_AI[ses.id]; recLanded(ses.id, note); return note; });
  REC_AI[ses.id] = p; setTimeout(() => { if(REC_AI[ses.id] === p) recLanded(ses.id, null); }, REC_SLOW);
}
// the card: the sweatband robot on the left (thinking while the call runs), the line beside it
function recCard(ses){ const wait = !ses.recovNote && !!REC_AI[ses.id]; if(!ses.recovNote && !wait) return '';
  return `<div class="smrec${wait ? ' wait' : ''}" id="smRec" data-ses="${esc(ses.id)}"><span class="smrecbot">${AI.robot('gym', 40, wait)}</span><p class="smrectx">${ses.recovNote ? esc(ses.recovNote) : ''}</p></div>`; }
function recLanded(id, note){ const el = $('smRec'); if(!el || el.dataset.ses !== id || !el.classList.contains('wait')) return;
  if(!note){ el.classList.add('gone'); setTimeout(() => el.remove(), 260); return; }
  el.querySelector('.smrecbot').innerHTML = AI.robot('gym', el.classList.contains('smcoach') ? 16 : 40); el.querySelector('.smrectx').textContent = note; el.classList.remove('wait'); el.classList.add('in'); smRecFit(); }
// Refinements #8 change 23: the rank ups of this workout (saved with it as ses.rankUps), old plate → new plate, one row each
function rankUpCard(ses){ const L = Array.isArray(ses.rankUps) ? ses.rankUps : []; if(!L.length) return '';
  const plate = n => rankIcon(TIERS[Math.floor(n / 3)], n, 30);
  return `<h3><span class="ric">${svgIcon('medal', 16, 2)}</span>${esc(t(L.length === 1 ? 'smRankUp1' : 'smRankUps'))}</h3><div class="smranks">${L.map(c =>
    `<div class="smrank tr-${TIERS[Math.floor(c.to / 3)]}"><b>${esc(exName(c.exId))}</b><span class="smrk">${c.from == null ? '' : `<span class="smold">${plate(c.from)}</span>${svgIcon('chevR', 14, 2.4)}`}${plate(c.to)}<small>${esc(tierName(c.to))}</small></span></div>`).join('')}</div>`; }
let SM_SES = null, SM_FRESH = false;
// item 6: a workout that was started from a saved workout and changed on the way (other exercises, order, reps, rest, more sets) offers to save those changes back.
// Returns the changed exercise list in the template's shape, or null when nothing differs (skipped sets never count as a change).
function tplChangeOf(ses){
  const tp = ses && ses.tplId && tpls.find(x => x.id === ses.tplId); if(!tp) return null;
  const main = x => x.sets.filter(isMainSet).length, old = id => tp.exercises.find(e => e.exId === id);
  const next = ses.exercises.map(x => { const o = old(x.exId);
    return { ...(o || {}), exId: x.exId, sets: Math.max(o ? o.sets : 0, main(x)) || 3, reps: x.reps, rest: x.rest, ...(x.ss ? { ss: x.ss } : {}) }; });
  const key = l => JSON.stringify(l.map(e => [e.exId, +e.sets, String(e.reps), +e.rest, e.ss || null]));
  return key(next) !== key(tp.exercises) ? next : null;
}
// Effort (how hard the workout felt): 5 words on screen (Low · Medium · High · Very High · Max), 10 steps behind them that the app reads (owner, Dec 2026:
// "keep it simple for the user"). Saved as ses.effort10 (1-10); a workout rated before that keeps ses.effort (1-6), never rewritten.
// Read only through RecoveryCore.effortOf() (1-10 or null): RECOVERY+ (sets without their own RIR, weeks of fatigue, workout load), Athlete OS
// (habits, fact sheet, lighter-week check-in), Gym Coach (weight suggestions, effortCheck in the debrief). Never ranks.
const EFFORT_KEYS = ['efLow', 'efMed', 'efHigh', 'efVHigh', 'efMax'];
const efWordKey = v => EFFORT_KEYS[(RecoveryCore.effortWord(v) || 1) - 1];
// the track is 10 equal zones, one per step (2 per word); a step rests at the middle of its zone; a drag reads the zone under the knob
const efPosOf = v => (v - .5) / 10, efStepAt = p => Math.max(1, Math.min(10, Math.floor(p * 10) + 1));
// the knob sits at --efp (0 = the low end .. 1 = Max); pos: where a drag left it (no steps to look at); the buttons are the 5 words, for a tap
const effortTrack = (v, pos) => { const w = v ? RecoveryCore.effortWord(v) : 0;
  return `<div class="eftrack${v ? '' : ' none'}" style="--efp:${pos != null ? pos : v ? efPosOf(v) : .5}" role="radiogroup" aria-label="${esc(t('efT'))}"><i class="efthumb" aria-hidden="true"></i>${EFFORT_KEYS.map((k, i) => `<button type="button" role="radio" aria-checked="${w === i + 1}" aria-label="${esc(t(k))}" data-ef="${i + 1}"></button>`).join('')}</div>`; };
function effortHtml(ses){ const v = RecoveryCore.effortOf(ses) || 0;
  return `<div class="smef" data-smef><div class="smlab nt">${svgIcon('gauge', 15, 2)}<span>${esc(t('efT'))}</span><b class="efv">${v ? esc(t(efWordKey(v))) : ''}</b></div>
    ${effortTrack(v)}</div>`; }
// v: a step 1-10. Saved as effort10 (an old 6-level effort on the same workout is replaced by the new rating the person just gave)
function setEffort(v, keepPos){ const ses = SM_SES; v = Math.max(1, Math.min(10, Math.round(+v) || 0)); if(!ses || !v) return; const real = sessions.find(x => x.id === ses.id); if(!real) return;
  if(real.effort10 === v) return; const wordWas = RecoveryCore.effortWord(RecoveryCore.effortOf(real));
  real.effort10 = v; delete real.effort; ses.effort10 = v; delete ses.effort; saveG('ses'); _recMapV = null;
  const w = RecoveryCore.effortWord(v), box = document.querySelector('#smBody .eftrack'); if(box){ if(!keepPos) box.style.setProperty('--efp', efPosOf(v)); box.classList.remove('none'); box.querySelectorAll('[data-ef]').forEach(b => b.setAttribute('aria-checked', String(+b.dataset.ef === w))); const l = document.querySelector('#smBody .efv'); if(l) l.textContent = t(efWordKey(v)); }
  if(wordWas !== w) Phone.vibrate(5); }   // a tick when the word changes (the hidden steps make no tick)
// the effort of one finished workout from a coach's card (Athlete Tree step 4): v = a step 1-10, or what effortPut returned before (Undo) → what was there
function effortPut(id, v){ const s = sessions.find(x => x.id === id); if(!s) return null; const was = { ...('effort' in s ? { effort: s.effort } : {}), ...('effort10' in s ? { effort10: s.effort10 } : {}) };
  delete s.effort; delete s.effort10; if(v && typeof v === 'object') Object.assign(s, v); else s.effort10 = Math.max(1, Math.min(10, Math.round(+v))); saveG('ses'); _recMapV = null; return was; }
// ---- Finished Workout (the approved design): four tiles, Highlights (per exercise, against last time), Records, the Gym Coach card, Effort ----
const smVolOf = sets => sets.reduce((a, st) => a + (+st.w || 0) * (+st.r || 0), 0);
const smLbl = (icon, txt, cls) => `<div class="smlab${cls ? ' ' + cls : ''}">${svgIcon(icon, 15, 2)}<span>${esc(txt)}</span></div>`;
const smDots = n => `<div class="smdots" aria-hidden="true">${Array.from({ length: Math.max(1, Math.min(5, n)) }, (_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>`;   // always on the side (one dot for one page)
function smHighlights(ses){
  const rows = ses.exercises.filter(x => !isCardio(x.exId)).map(x => { const done = x.sets.filter(st => isMainSet(st) && st.done && !st.skip), cur = smVolOf(done);
    if(!done.length) return `<div class="smhr skp"><i class="smar">${svgIcon('minus', 16, 2.4)}</i><span class="smn">${esc(exName(x.exId))}</span><span class="smd">${esc(t('smSkipped'))}</span></div>`;
    const h = exHistory(x.exId, ses.id).filter(z => z.start < ses.start), last = h[h.length - 1], prev = last ? smVolOf(last.sets) : 0, pct = prev > 0 ? Math.round((cur - prev) / prev * 100) : null, dn = pct != null && pct < 0;
    return `<div class="smhr ${dn ? 'dn' : 'up'}"><i class="smar">${svgIcon('trend', 16, 2.4)}</i><span class="smn">${esc(exName(x.exId))}</span><span class="smt">${Math.round(cur).toLocaleString()} kg</span><span class="smd">${pct == null ? '' : (pct >= 0 ? '+' : '−') + Math.abs(pct) + '%'}</span></div>`; });
  if(!rows.length) return '';
  return smLbl('chart', t('smHighlights'), 'nt') + `<div class="smcar"><div class="smsnap smhl">${rows.join('')}</div>${smDots(Math.ceil(rows.length / 3))}</div>`; }
function smRecords(ses){
  const cards = (ses.prs || []).slice().sort((a, b) => (b.kind === 'v') - (a.kind === 'v')).map(p => {
    const ttl = p.kind === 'v' ? 'prVLine' : p.kind === 't' ? 'prTLine' : p.kind === 'd' ? 'prDLine' : 'prWLine';
    const sub = p.kind === 'v' ? `${exName(p.exId)} · ${Math.round(p.vol).toLocaleString()} kg` : p.kind === 'w' ? `${exName(p.exId)} · ${fmt(p.w)} kg × ${p.r}` : `${exName(p.exId)} · ${fmt(p.v)} ${p.kind === 't' ? 'min' : p.kind === 'd' ? 'km' : ''}`;
    const val = p.kind === 'v' && p.prev > 0 ? '+' + Math.round((p.vol - p.prev) / p.prev * 100) + '%' : '';
    return `<div class="smrc"><div><b>${esc(t(ttl))}</b><small>${esc(sub)}</small></div><span class="smv">${val}</span></div>`; });
  return smLbl('podium', t('smPRs'), 'gr') + (cards.length ? `<div class="smcar"><div class="smsnap smrcs">${cards.join('')}</div>${smDots(cards.length)}</div>` : `<p class="smnone">${esc(t('smNoPR'))}</p>`); }
function smCoach(ses, tg, post){
  const hasNote = !!ses.recovNote || !!REC_AI[ses.id]; if(!hasNote && !(tg && post)) return '';
  const wait = !ses.recovNote && !!REC_AI[ses.id];
  // the title is a section label like Highlights / Records (the small robot in place of the icon); the card under it is all comment: three lines, always
  return `<div class="smcoach smrec${wait ? ' wait' : ''}" id="smRec" data-ses="${esc(ses.id)}"><div class="smlab smch"><span class="smrecbot">${AI.robot('gym', 16, wait)}</span><span>${esc(t('gymCoachT'))}</span></div><div class="smcbox">
    ${tg && post ? `<div class="smwin"><div><small>${esc(t('smPostWin'))}</small><span>${esc(t('smPostC', { c: Math.round(post.c) }))}</span></div><span class="smby">${esc(t('smBy', { t: fmtClock(fromMin((post.b + 1) % 1440)) }))}</span></div>` : ''}
    <p class="smrectx">${ses.recovNote ? esc(ses.recovNote) : ''}</p></div></div>`; }
// the comment always fits its three lines: a long one (Greek, a small phone) gets a slightly smaller size, read once when it is shown, never while moving
function smRecFit(){ const p = document.querySelector('#smRec.smcoach .smrectx'); if(!p) return; p.style.fontSize = ''; let f = 14; while(p.scrollHeight > p.clientHeight + 1 && f > 11.5){ f -= .5; p.style.fontSize = f + 'px'; } }
function showSummary(ses, fresh){
  const tg = targetFor(ses.date), fp = Fuel.plan(ses.date), ps = fp.segs.find(w => w.ic === 'post'), post = ps ? { c: ps.c, b: ps.b - 1 } : null;   // Carb and Protein Timing (js/fuel.js)
  const dl = new Date((ses.date || ses.start.slice(0, 10)) + 'T12:00:00').toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/,/g, '');
  const tile = (v, u, l) => `<div class="smt4"><b>${v}${u ? `<em>${u}</em>` : ''}</b><small>${esc(l)}</small></div>`;
  $('smTitle').innerHTML = svgIcon('flagw', 22, 1.9) + '<span>' + esc(t('smTitle')) + '</span>';
  $('smBody').innerHTML = `<p class="smwn">${esc(ses.name)} · ${esc(dl)}</p>
    <div class="smtiles">${tile(ses.mins, t('minU'), t('smTime'))}${tile(ses.vol.toLocaleString(), 'kg', t('smVolL'))}${tile(ses.exercises.reduce((a, x) => a + x.sets.filter(isMainSet).length, 0), '', t('smSetsL'))}${tile(ses.kcal, t('kcalU'), t('smBurned'))}</div>
    ${rankUpCard(ses)}${smHighlights(ses)}${smRecords(ses)}${smCoach(ses, tg, post)}${effortHtml(ses)}
    ${!fresh && sesSavable(ses) && sessions.some(s => s.id === ses.id) ? `<button class="btn smtpl" type="button" data-smtpl>${gymIco('card', 20, 1.8)}<span>${t('smSaveTpl')}</span></button>` : ''}
`;
  // a long number (24,850 kg, 1,240 kcal) or a small phone: the number shrinks until it fits its tile (read once on open, never while moving)
  requestAnimationFrame(() => { document.querySelectorAll('#smBody .smt4 b').forEach(b => { let f = 21; while(b.scrollWidth > b.clientWidth && f > 12){ f--; b.style.fontSize = f + 'px'; } }); smRecFit(); });
  SM_FRESH = !!fresh;
  { const eb = $('smEditB'); if(eb) eb.hidden = !sessions.some(s => s.id === ses.id); }
  SM_SES = ses;
  if(typeof Social !== 'undefined') Social.summary(ses, fresh);
  if(ses.prs.length && !ses.edits) celebrate();   // a corrected workout is not a new record moment
  open('ovSummary');
}

// ---------- Refinement Patch 10 (#25): correct a past workout ----------
// Everything except the date can be corrected: name, minutes, exercises (add a forgotten one, remove a wrong one), sets (add, remove), kg, reps,
// set type, RIR, half reps, negatives. The editor works on a copy (HE); Cancel / closing throws it away; Save checks it and commits it in ONE save of
// `sessions` (one change event, so RECOVERY+, Athlete OS, set memory, stats and ranks refresh once). Id, date, start time and set ids never change.
// Achievements are earned in live workouts only (owner, Q6): the first correction keeps the workout as it was recorded live in `live`, and Ach.record()
// replays that copy, so a correction can never unlock, replay or take away an achievement. `edits` is the correction log ({ at, src? }).
// Records (PRs) are worked out again for the changed exercises, in this workout and every later one that has them (same rules as tickSet()).
let HE = null;   // { id, d: the draft copy, orig: the saved workout as opened }
const HE_PRK = new Set(['w', 'v', 't', 'd']);   // a set's pr field is also a Left / Right pair id: only these values are records
const heClone = o => JSON.parse(JSON.stringify(o));
function openHistEdit(ses){
  const cur = sessions.find(s => s.id === ses.id); if(!cur) return;
  HE = { id: cur.id, orig: cur, d: heClone(cur) }; HE.d.exercises.forEach(x => x.sets.forEach(s => { s.done = true; }));
  $('heSub').textContent = fmtDate(cur.start); $('heName').value = HE.d.name || ''; $('heMins').value = HE.d.mins != null ? String(HE.d.mins) : '';
  if(!RecoveryCore.effortOf(HE.d)){ delete HE.d.effort; delete HE.d.effort10; }   // a broken rating is shown as not rated (and not saved back unless the user picks one)
  else if('effort10' in HE.d && RecoveryCore.effortOf({ effort10: HE.d.effort10 }) == null) delete HE.d.effort10;
  heEffort(); drawHistEdit(); open('ovHistEdit');
}
// Effort in the Edit Workout window: v a step 1-10 sets it on the draft (as effort10); a tap on the word already chosen = Not Rated;
// saved by the window's one Save (heCommit)
function heEffort(v, tap){ if(!HE) return; if(v != null){ v = Math.round(+v); if(v >= 1 && v <= 10){ delete HE.efp; const cur = RecoveryCore.effortOf(HE.d);
      if(tap && cur && RecoveryCore.effortWord(cur) === RecoveryCore.effortWord(v) && !HE.drag && !(HE.dragAt && Date.now() - HE.dragAt < 500)){ delete HE.d.effort; delete HE.d.effort10; }
      else { HE.d.effort10 = v; delete HE.d.effort; } } }
  const cur = RecoveryCore.effortOf(HE.d) || 0, el = $('heEffort'); if(!el) return;
  el.innerHTML = `<div class="smlab nt">${svgIcon('gauge', 15, 2)}<span>${esc(t('efT'))}</span><b class="efv">${cur ? esc(t(efWordKey(cur))) : ''}</b></div>${effortTrack(cur, cur ? HE.efp : null)}`; }
function heLbl(s, n){ const base = s.drop ? (s.fd ? 'FD' : 'D') : s.type === 'N' ? n : s.type; return s.side ? `${base}/${s.side}` : base; }
function drawHistEdit(){
  if(!HE) return; const d = HE.d;
  $('heList').innerHTML = d.exercises.map((x, i) => { const card = isCardio(x.exId), id = x.exId; let n = 0;
    const f = k => x.sets.some(s => s[k] != null && s[k] !== '' && s[k] !== 0);
    const rir = !card && (gOn('rir', id) || f('rir')), hr = !card && (gOn('half', id) || f('hr')), ng = !card && (gOn('neg', id) || f('ng'));
    const flds = card ? cardioFields(id) : ['w', 'r'];
    const lbl = k => card ? t(CARDIO_LBL[k]) : k === 'w' ? t('heKg') : isHold(id) ? t('heSec') : t('heReps');
    const inp = (s, j, k, mode) => `<input data-hf="${k}" inputmode="${mode}" value="${esc(s[k] ?? '')}" aria-label="${esc(lbl(k) || t(k === 'rir' ? 'rirL' : k === 'hr' ? 'sxHalf' : 'sxNeg'))}">`;
    const head = `<div class="herow hehd"><span></span>${flds.map(k => `<span>${esc(lbl(k))}</span>`).join('')}<span></span></div>`;
    const ext = (s, k, l) => `<label class="hexf"><span>${esc(l)}</span>${inp(s, 0, k, 'numeric')}</label>`;
    const rows = x.sets.map((s, j) => { if(isMainSet(s)) n++; const ty = s.drop ? 'D' : s.type, more = s.type !== 'W' && (rir || hr || ng);
      return `<div class="herow t-${ty}${s.drop ? ' drop' : ''}${s.drop && s.fd ? ' fd' : ''}${s.side === 'R' ? ' rside' : ''}" data-s="${j}">
        ${card ? '<span></span>' : `<button type="button" class="hety" data-hety aria-label="${esc(t('heTypeL'))}">${heLbl(s, n)}</button>`}
        ${flds.map(k => inp(s, j, k, k === 'w' || k === 'cal' ? 'decimal' : 'numeric')).join('')}
        <button type="button" class="herm" data-hedel aria-label="${esc(t('heDelSet'))}">${svgIcon('x', 16, 2.2)}</button>
        ${more ? `<div class="hex">${rir ? ext(s, 'rir', t('rirL')) : ''}${hr ? ext(s, 'hr', t('sxHalf')) : ''}${ng ? ext(s, 'ng', t('sxNeg')) : ''}</div>` : ''}</div>`; }).join('');
    const cols = 1 + flds.length;
    return `<div class="hecard" data-x="${i}" style="--hecols:${cols}"><div class="heh"><b>${esc(exName(id))}</b><button type="button" class="herm" data-herm aria-label="${esc(t('heDelEx'))}">${svgIcon('trash', 18, 2)}</button></div>
      ${x.sets.length ? head + rows : `<p class="hint">${t('heNoSets')}</p>`}<button type="button" class="linkbtn headd" data-headd>${svgIcon('plus', 14, 2.4)} ${t('heAddSet')}</button></div>`; }).join('')
    || `<p class="hint">${t('nothingHere')}</p>`;
}
// the set rows that go together: a Left / Right pair and, under a main set, its drop stages
function heGroup(x, j){ const S = x.sets, out = new Set(Lat.pairIdx(x, j));
  if(!S[j].drop){ let k = Math.max(...out) + 1; while(k < S.length && S[k].drop){ out.add(k); k++; } } return [...out].sort((a, b) => a - b); }
function heTypeTap(x, j){ const s = x.sets[j], rows = s.side ? Lat.pairIdx(x, j) : [j];
  if(s.drop){ const fd = !s.fd; rows.forEach(k => { if(fd) x.sets[k].fd = true; else delete x.sets[k].fd; }); return; }   // inside a drop chain: D <-> FD only (Patch 08)
  const nx = { N: 'W', W: 'D', D: 'F', F: 'N' }[s.type] || 'N'; rows.forEach(k => { x.sets[k].type = nx; }); }
function heAddSet(x){ const last = x.sets.filter(s => !s.drop && s.type !== 'W').pop() || x.sets[x.sets.length - 1];
  const copy = s => ({ id: uid(), type: s ? (s.type === 'W' ? 'N' : s.type) : 'N', w: s ? s.w : '', r: s ? s.r : '', done: true });
  if(last && last.side){ const m = Lat.mate(x, x.sets.indexOf(last)), pr = Lat.newPr(), a = x.sets.find(s => s.side === 'L' && s.pr === last.pr) || last, b = m >= 0 ? x.sets[m] : last;
    x.sets.push({ ...copy(a), side: 'L', pr }, { ...copy(b.side === 'R' ? b : a), side: 'R', pr }); }
  else x.sets.push(copy(last)); }
function heAddEx(id){ if(!HE) return; const x = cvInit({ exId: id, reps: isCardio(id) ? '20' : exMine(id).reps, rest: exById(id).rest, sets: [] });
  x.sets.push({ id: uid(), type: 'N', w: '', r: '', done: true }); HE.d.exercises.push(x); }
// check the draft → null when good, else { xi, si, k, msg } (the first bad box)
const heNum = v => v === '' || v == null ? null : +String(v).replace(',', '.');
function heCheck(d, mv){   // mv: the minutes box (undefined = keep the saved minutes: a coach fix)
  const m = mv === undefined ? 1 : heNum(mv); if(m == null || !isFinite(m) || m < 1 || m > 600 || Math.round(m) !== m) return { k: 'mins', msg: 'heBadMins' };
  if(!d.exercises.some(x => x.sets.length)) return { k: 'all', msg: 'heEmpty' };
  for(let xi = 0; xi < d.exercises.length; xi++){ const x = d.exercises[xi], card = isCardio(x.exId);
    for(let si = 0; si < x.sets.length; si++){ const s = x.sets[si], bad = (k, msg) => ({ xi, si, k, msg });
      if(s.skip) continue;   // the side of a Left / Right pair that was not done stays as it was
      const r = heNum(s.r); if(r == null || !isFinite(r) || r <= 0 || r > (card ? 1440 : 1000)) return bad('r', card ? 'heBadTime' : 'heBadReps');
      if(!card){ const w = heNum(s.w); if(w == null ? !gymBwDash(x.exId) : !isFinite(w) || w < 0 || w > 1000) return bad('w', 'heBadKg'); }
      if(card){ for(const k of ['w', 'cal', 'lvl']){ const v = heNum(s[k]); if(v != null && (!isFinite(v) || v < 0 || v > 10000)) return bad(k, 'heBadNum'); } }
      const ri = heNum(s.rir); if(ri != null && (!isFinite(ri) || ri < 0 || ri > 5 || Math.round(ri) !== ri)) return bad('rir', 'heBadRir');
      for(const k of ['hr', 'ng']){ const v = heNum(s[k]); if(v != null && (!isFinite(v) || v < 0 || v > 30 || Math.round(v) !== v)) return bad(k, 'heBadNum'); } } }
  return null;
}
// the sets as they will be saved: numbers as the live workout keeps them (kg / reps text, RIR / half reps / negatives numbers; 0 or empty = not set).
// The saved workout goes through the same tidy before comparing, so opening and saving without a change writes nothing.
function heNorm(list){
  list.forEach(x => x.sets.forEach(s => { s.done = true; if(s.skip) return; const c = k => String(heNum(s[k]));
    s.r = c('r'); s.w = heNum(s.w) == null ? (isCardio(x.exId) ? '' : '0') : c('w');
    ['cal', 'lvl'].forEach(k => { if(s[k] != null && s[k] !== '') s[k] = c(k); });
    const ri = heNum(s.rir); if(ri == null) delete s.rir; else s.rir = ri;
    ['hr', 'ng'].forEach(k => { const v = heNum(s[k]); if(!v) delete s[k]; else s[k] = v; }); }));
  return list.filter(x => x.sets.length);
}
// what a record depends on, per exercise id (RIR / half reps / negatives / names do not change records)
function hePrKey(ses){ const o = {}; (ses.exercises || []).forEach(x => { (o[x.exId] = o[x.exId] || []).push(JSON.stringify([x.cv || null, x.sets.map(s => [s.w, s.r, s.type, !!s.done, s.side || '', !!s.drop, !!s.skip])])); }); return o; }
// records of one saved workout, worked out again for the exercises in `ids` against the workouts BEFORE it (the rules of tickSet(), in set order);
// other exercises keep the records they have. Changes the workout in place; → true when anything changed.
function prReplay(ses, ids){
  const before = (exId) => exHistory(exId, ses.id).filter(h => String(h.start) < String(ses.start));
  const was = JSON.stringify([ses.prs || [], ses.exercises.map(x => [x.volPR || false, x.sets.map(s => s.side ? '' : s.pr || '')])]);
  const prs = (ses.prs || []).filter(p => !ids.has(p.exId)), st = {};
  ses.exercises.forEach(x => { if(!ids.has(x.exId)) return; delete x.volPR; x.sets.forEach(s => { if(!s.side && HE_PRK.has(s.pr)) delete s.pr; }); });
  ses.exercises.forEach(x => { if(!ids.has(x.exId)) return; const id = x.exId, hist = before(id), card = isCardio(id), o = st[id] || (st[id] = { maxW: 0, vol: 0, vp: false });
    const mark = (s, k) => { if(!s.side) s.pr = k; };
    x.sets.forEach(s => { if(!s.done) return;
      if(card){ if(!hist.length) return; [['t', 'r'], ['d', 'w']].forEach(([kind, k]) => { const prev = Math.max(...hist.flatMap(h => h.sets.map(z => +z[k] || 0))), cur = +s[k] || 0;
        if(cur > prev && !prs.some(p => p.exId === id && p.kind === kind && p.v >= cur)){ for(let i = prs.length - 1; i >= 0; i--) if(prs[i].exId === id && prs[i].kind === kind) prs.splice(i, 1); prs.push({ exId: id, kind, v: cur }); mark(s, kind); } }); return; }
      if(s.type === 'W') return;
      const uw = Lat.unitW(x, s);
      if(hist.length){ const prevMaxW = Math.max(...hist.flatMap(h => h.sets.map(z => +z.w)));
        if(exById(id).e !== 'bodyweight' && uw > prevMaxW && uw > o.maxW){ mark(s, 'w'); prs.push({ exId: id, kind: 'w', w: uw, r: +s.r }); } }
      o.maxW = Math.max(o.maxW, uw); o.vol += exVolBasis(id, [s], x.cv);
      if(hist.length){ const prevVol = Math.max(...hist.map(z => exVolBasis(id, z.sets.map(q => ({ ...q, done: true })), z.cv)));
        if(!o.vp && o.vol > prevVol){ o.vp = true; x.volPR = true; mark(s, 'v'); for(let i = prs.length - 1; i >= 0; i--) if(prs[i].exId === id && prs[i].kind === 'v') prs.splice(i, 1); prs.push({ exId: id, kind: 'v', vol: Math.round(o.vol), prev: Math.round(prevVol) }); }
        else if(o.vp){ const p = prs.find(q => q.exId === id && q.kind === 'v'); if(p) p.vol = Math.round(o.vol); } } }); });
  ses.prs = prs;
  return JSON.stringify([ses.prs, ses.exercises.map(x => [x.volPR || false, x.sets.map(s => s.side ? '' : s.pr || '')])]) !== was;
}
// keep the workout as it was recorded live, once (before its first change); achievements read only this copy
const heLive = s => s.live || heClone({ exercises: s.exercises, prs: s.prs || [], mins: s.mins, end: s.end, vol: s.vol, kcal: s.kcal });
// Save: check, then commit everything at once. → true when saved
function heSave(){
  if(!HE) return false; const bad = heCheck(HE.d, $('heMins').value);
  $('heList').querySelectorAll('.bad').forEach(el => el.classList.remove('bad')); $('heMins').classList.remove('bad');
  if(bad){ toast(t(bad.msg), undefined, undefined, 'warning'); const el = bad.k === 'mins' ? $('heMins') : bad.k === 'all' ? null : document.querySelector(`#heList .hecard[data-x="${bad.xi}"] .herow[data-s="${bad.si}"] [data-hf="${bad.k}"]`);
    if(el){ el.classList.add('bad'); el.focus(); } return false; }
  const r = heCommit(HE.orig, HE.d, $('heName').value.trim(), Math.round(heNum($('heMins').value)));
  if(!r){ toast(t('heFail'), undefined, undefined, 'storage-error'); return false; }
  HE = null; close('ovHistEdit'); if(r.same) return true;   // nothing changed: nothing written
  renderAll(); toast(t('heSaved'), undefined, undefined, 'workout');
  if($('ovSummary').classList.contains('open')) showSummary(r.d);
  return true;
}
// the one save of a corrected workout (the Edit Workout window, and a coach's Fix Workout card, Athlete Profile part 7). draft: a checked copy;
// name '' = keep; mins undefined = keep. → null when it could not save (nothing changed), { same: true } when there is nothing to change,
// else { d, undo() } — undo puts back every workout this save rewrote (records of later workouts too) and the seen ranks, and keeps anything logged since.
function heCommit(orig, draft, name, mins){
  const d = heClone(draft), at = Date.now();
  d.name = name || orig.name; if(mins !== undefined) d.mins = mins; d.exercises = heNorm(d.exercises);
  // never changes: identity and date (owner, Q19); live-only fields are not brought back
  Object.assign(d, { id: orig.id, date: orig.date, start: orig.start });
  const on = heNorm(heClone(orig.exercises)), setsChanged = JSON.stringify(on) !== JSON.stringify(d.exercises), minsChanged = mins !== undefined && +orig.mins !== d.mins;
  if(!setsChanged) d.exercises = heClone(orig.exercises);   // only the name / minutes changed: the sets stay byte for byte
  // Effort (a step 1-10, or not rated): saved in this same one save; a broken value is never written; unchanged = the saved fields exactly as they were
  if(!RecoveryCore.effortOf(d)){ delete d.effort; delete d.effort10; } const efChanged = (RecoveryCore.effortOf(orig) || 0) !== (RecoveryCore.effortOf(d) || 0);
  if(!efChanged){ delete d.effort; delete d.effort10; if('effort' in orig) d.effort = orig.effort; if('effort10' in orig) d.effort10 = orig.effort10; }
  if(!setsChanged && !minsChanged && !efChanged && (orig.name || '') === (d.name || '')) return { same: true };
  d.live = heLive(orig); d.edits = (orig.edits || []).concat({ at }).slice(-20);
  if(minsChanged) d.end = new Date(new Date(d.start).getTime() + d.mins * 60000).toISOString();
  if(setsChanged){ const bw = rank4BwAt(d.date) || bodyW();
    d.vol = Math.round(d.exercises.filter(x => !isCardio(x.exId)).reduce((a, x) => a + exVol(x.exId, x.sets, x.cv), 0));
    d.kcal = Math.round(d.exercises.reduce((a, x) => a + x.sets.reduce((b, s) => b + gymSetKcal(x.exId, s, bw), 0), 0) / 5) * 5; }
  // records: the exercises whose kg / reps / sets changed, here and in every later workout that has them
  const k0 = hePrKey({ exercises: on }), k1 = hePrKey(d), ids = new Set([...Object.keys(k0), ...Object.keys(k1)].filter(id => JSON.stringify(k0[id] || null) !== JSON.stringify(k1[id] || null)));
  const prevList = sessions, next = sessions.map(s => s.id === orig.id ? d : s);
  const rkIds = [...ids].filter(id => !isCardio(id));
  try{
    sessions = next;   // the helpers below (exHistory, recovery) read the global list
    if(ids.size){ prReplay(d, ids);
      sessions.forEach((s, i) => { if(s === d || String(s.start) <= String(d.start) || !s.exercises.some(x => ids.has(x.exId))) return;
        const c = heClone(s); if(prReplay(c, ids)){ c.live = heLive(s);
          c.edits = (s.edits || []).concat({ at, src: d.id }).slice(-20); sessions[i] = c; } }); }
    if(setsChanged || minsChanged){ const old = orig.recovEst ? JSON.stringify(orig.recovEst) : null; d.recovEst = estimateRecovery(d);
      if(!orig.recov || JSON.stringify(orig.recov) === old) d.recov = { ...d.recovEst }; }
    if(!saveG('ses')) throw new Error('save');
  }catch(err){ console.error('history edit', err); sessions = prevList; return null; }
  const was = new Map(); prevList.forEach((s, i) => { if(sessions[i] !== s) was.set(s.id, s); });
  // ranks: brought up to date quietly (a correction is not a Rank Up moment); the season record is worked out again from the corrected history
  let seenWas = null;
  if(rkIds.length && typeof RankFx !== 'undefined' && tierBody()){ if(profile.rankSeason) delete profile.rankSeason._d;
    seenWas = profile.rankSeen ? { ...profile.rankSeen } : undefined;
    const now = rankNow(rkIds), seen = { ...(profile.rankSeen || {}) }; rkIds.forEach(id => { if(now[id] != null) seen[id] = now[id]; else delete seen[id]; });
    profile.rankSeen = seen; saveProfile(); }
  _recMapV = null;
  return { d, undo(){ sessions = sessions.map(s => was.has(s.id) ? was.get(s.id) : s); saveG('ses');
    if(seenWas !== null){ if(profile.rankSeason) delete profile.rankSeason._d; if(seenWas === undefined) delete profile.rankSeen; else profile.rankSeen = seenWas; saveProfile(); }
    _recMapV = null; if(typeof renderAll === 'function') renderAll(); } };
}

// ---------- "what next?" button in the exercise picker (0.7.3: the sweatband robot, was a 💡) ----------
const gymBulbRobot = () => { const b = $('pkBulb'); if(b && !b.dataset.robot && typeof AI !== 'undefined' && AI.robot){ b.innerHTML = AI.robot('gym', 32); b.dataset.robot = 1; } };
const DAY_SETS = { push: ['chest_upper','chest_mid','chest_lower','delt_front','delt_side','triceps'], pull: ['lats','upper_back','traps','delt_rear','biceps'],
  legs: ['quads','hamstrings','glutes','calves','adductors','abductors'] };
function inferDayType(list){
  const sc = { push: 0, pull: 0, legs: 0 };
  list.forEach(x => Object.entries(exById(x.exId).mu || {}).forEach(([h, v]) => Object.keys(DAY_SETS).forEach(k => { if(DAY_SETS[k].includes(h)) sc[k] += v / 100; })));
  const tot = sc.push + sc.pull + sc.legs; if(!tot) return active && active.type || 'full';
  if(sc.legs / tot > .6) return 'legs';
  if(sc.legs / tot > .2) return 'full';
  const up = sc.push + sc.pull; if(sc.pull / up < .25) return 'push'; if(sc.push / up < .25) return 'pull'; return 'upper';
}
function headsFor(type){ if(TYPE_HEADS[type]) return TYPE_HEADS[type];
  if(type === 'legs' || type === 'lower') return DAY_SETS.legs.concat(type === 'lower' ? ['abs'] : []);
  if(type === 'upper') return DAY_SETS.push.concat(DAY_SETS.pull);
  return ['chest_mid','lats','quads','hamstrings','delt_side','upper_back','glutes','triceps','biceps','abs']; }
// best exercise for a muscle head: ones you've done before first, then the most direct hit, compounds (longer rest) first
const bestFor = (h, used) => EX().filter(e => !used.has(e.id) && e.m !== 'cardio' && (e.mu[h] || 0) >= 50)
  .sort((a, b) => (exHistory(b.id).length - exHistory(a.id).length) || (b.rest - a.rest) || (b.mu[h] - a.mu[h]));
function buildWorkout(type){
  const n = { push: 5, pull: 5, legs: 5, lower: 5, upper: 6, full: 6 }[type] || 4, used = new Set(), out = [], heads = headsFor(type);
  for(let pass = 0; out.length < n && pass < 3; pass++) heads.forEach(h => { if(out.length >= n) return; if(pass === 0 && out.some(e => (e.mu[h] || 0) >= 40)) return; const e = bestFor(h, used)[0]; if(e){ used.add(e.id); out.push(e); } });
  return out.sort((a, b) => b.rest - a.rest);
}
function bulbSuggest(){
  const ty = active.type && active.type !== 'full' && active.type !== 'cardio' ? active.type : inferDayType(active.exercises), used = new Set(active.exercises.map(x => x.exId)), hits = hitsFrom([active], true, true);
  const heads = headsFor(ty).filter(h => h !== 'forearms').map(h => ({ h, s: hits[h] || 0 })).sort((a, b) => a.s - b.s);
  const picks = []; heads.forEach(({ h, s }) => { if(picks.length >= 3 || s >= 2) return; const e = bestFor(h, new Set([...used, ...picks.map(p => p.ex.id)]))[0]; if(e) picks.push({ h, ex: e }); });
  return { ty, picks };
}
let BULB = null;
function openBulb(){
  if(!active) return; BULB = null;
  if(active.exercises.length){ const { ty, picks } = bulbSuggest();
    $('blTitle').textContent = t('blNextT');
    $('blBody').innerHTML = `<p class="sub">${t('blLooks', { d: typeLabel_(ty) })}</p>` + (picks.length ? `<div class="blbest"><small>${t('blBest')}</small>${exTiles([picks[0].ex], picks[0].h)}</div>` +
      (picks.length > 1 ? `<h3>${t('blOr')}</h3>${exTiles(picks.slice(1).map(p => p.ex))}` : '') : `<p class="hint">${t('blDone')}</p>`);
  } else drawBulbTypes();
  open('ovBulb');
}
function drawBulbTypes(){
  $('blTitle').textContent = t('blBuildT');
  const types = [['push', 'wPush'], ['pull', 'wPull'], ['upper', 'wUpper'], ['lower', 'wLower'], ['full', 'wFull']];
  $('blBody').innerHTML = `<div class="alert" style="cursor:default">${t('blNeedEx')}</div><p class="sub">${t('blPick')}</p>
    <div class="blchips">${types.map(([k, l]) => `<button class="blchip" data-bt="${k}">${t(l)}</button>`).join('')}</div>
    <p class="sub" style="margin-top:12px">${t('blOrMuscle')}</p><div class="blchips">${BRO.map(([k, l]) => `<button class="blchip" data-bt="${k}">${t(l)}</button>`).join('')}</div><div id="blPlan"></div>`;
}
function drawBulbPlan(type){
  const list = buildWorkout(type); BULB = { type, list };
  document.querySelectorAll('#blBody .blchip').forEach(b => b.classList.toggle('on', b.dataset.bt === type));
  $('blPlan').innerHTML = list.length ? `<h3>${typeLabel_(type)} · ${nExT(list.length)}</h3><ol class="blplan">${list.map(e => `<li><b>${esc(exName(e))}</b><small>${esc(ML(e.h))} · ${EL(e.e)} · ${exMine(e.id).sets || GS_SETS[gymStyle().k]} × ${exMine(e.id).reps}</small></li>`).join('')}</ol>
    <div class="actions"><button class="btn primary" id="blAccept">${t('blAccept')}</button></div>` : `<p class="hint">${t('blNone')}</p>`;
  setTimeout(() => $('blPlan').scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
}
function acceptBulbPlan(){
  if(!BULB || !active) return;
  const ns = GS_SETS[gymStyle().k]; BULB.list.forEach(e => active.exercises.push({ exId: e.id, reps: exMine(e.id).reps, rest: exRest(e.id), sets: Array.from({ length: exMine(e.id).sets || ns }, () => newSet()) }));
  if(!active.tplId && !active.exercises.slice(0, -BULB.list.length).length){ active.type = BULB.type; active.name = typeLabel_(BULB.type); }
  saveG('act'); close('ovBulb'); close('ovExPick'); renderSession(); toast(t('blAdded', { n: BULB.list.length }), undefined, undefined, 'add'); BULB = null;
}

// ---------- keep the screen on while a workout is open ----------
const keepAwake = on => Phone.keepScreenOn(on);

// ---------- after an empty workout: save it as a workout for later? ----------
let SV = null, SVX = { off: new Set(), tp: null };   // SVX: screen state of the Save window only (0.7.11 #7), never saved
// "What Changed": swapped exercises (old name, swap icon, new name), removed (struck through, minus) and added (plus); the saved workout itself is never edited
// Save As New Workout, as the approved mockup (owner, 10 Dec 2026: "just like the mockups"): two modes of one window.
// Empty workout → small window: Name, No Thanks / Save. A saved workout that was changed → medium window: Name ("Push A 2"), What Changed
// (swapped: yellow arrows, removed: red minus, added: green plus; the old name left, the icon in the middle, long names slide), No Thanks / Save As New.
// Both save a NEW saved workout; the old one is never edited.
// 0.7.11 #7 (Petros): tap a change to leave it out of the new workout (the row greys out; tap again to keep it). SVX.off = the keys left out.
function svChanges(tp, ses){
  const oldIds = tp.exercises.map(e => e.exId), newIds = ses.exercises.map(x => x.exId);
  const gone = oldIds.filter(id => !newIds.includes(id)), added = newIds.filter(id => !oldIds.includes(id)), n = Math.min(gone.length, added.length), out = [];
  for(let i = 0; i < n; i++) out.push({ k: 'sw:' + added[i], kind: 'sw', from: gone[i], to: added[i] });
  gone.slice(n).forEach(id => out.push({ k: 'rm:' + id, kind: 'rm', from: id }));
  added.slice(n).forEach(id => out.push({ k: 'ad:' + id, kind: 'ad', to: id }));
  return out; }
function svChangesHtml(tp, ses){
  const off = SVX.off, nm = id => mqHtml(esc(exName(id))), rows = svChanges(tp, ses).map(c => { const o = off.has(c.k) ? ' off' : '', a = `type="button" data-svc="${esc(c.k)}" aria-pressed="${!o}"`;
    if(c.kind === 'sw') return `<button ${a} class="sachrow sw${o}"><span class="sachl">${nm(c.from)}</span><i class="sachic c-s">${svgIcon('swap', 20, 2)}</i><span class="sachr">${nm(c.to)}</span></button>`;
    if(c.kind === 'rm') return `<button ${a} class="sachrow rm${o}"><span class="sachl">${nm(c.from)}</span><i class="sachic c-r">${svgIcon('minusCircle', 20, 2)}</i><span></span></button>`;
    return `<button ${a} class="sachrow ad${o}"><span class="sachl">${nm(c.to)}</span><i class="sachic c-a">${svgIcon('plusCircle', 20, 2)}</i><span></span></button>`; });
  if(!rows.length) return '';
  return `<h3 class="pop-dl">${esc(t('svChanged'))}</h3><div class="pop-grp sachgrp">${rows.join('')}</div><p class="sachhint">${esc(t('svTapOut'))}</p>`; }
function svToggle(k){ if(!SV || !SVX.tp) return; if(SVX.off.has(k)) SVX.off.delete(k); else SVX.off.add(k); Phone.haptic();
  const b = [...document.querySelectorAll('#svChg [data-svc]')].find(e => e.dataset.svc === k); if(b){ const on = SVX.off.has(k); b.classList.toggle('off', on); b.setAttribute('aria-pressed', String(!on)); } }
// the exercises the new workout gets: this workout's, with every change that was left out put back as the saved workout had it
function svExercises(ses){ const tp = SVX.tp, off = SVX.off;
  const row = x => ({ exId: x.exId, sets: x.sets.filter(isMainSet).length || 3, reps: x.reps, rest: x.rest, ...(x.ss ? { ss: x.ss } : {}), ...(x.uni ? { uni: true } : isUni(x.exId) ? { uni: false } : {}) });
  const tplRow = e => { const o = { exId: e.exId, sets: +e.sets || 3, reps: e.reps, rest: e.rest }; if(e.uni != null) o.uni = e.uni; return o; };
  if(!tp || !off.size) return ses.exercises.map(row);
  const ch = svChanges(tp, ses), sw = {}, drop = new Set(); ch.forEach(c => { if(!off.has(c.k)) return; if(c.kind === 'sw') sw[c.to] = c.from; if(c.kind === 'ad') drop.add(c.to); });
  const list = ses.exercises.filter(x => !drop.has(x.exId)).map(x => sw[x.exId] ? tplRow(tp.exercises.find(e => e.exId === sw[x.exId])) : row(x));
  ch.filter(c => c.kind === 'rm' && off.has(c.k)).forEach(c => { const i = tp.exercises.findIndex(e => e.exId === c.from); list.splice(Math.min(i, list.length), 0, tplRow(tp.exercises[i])); });   // kept: back in its old place
  return list; }
// "Push A" → "Push A 2" (or the next free number), so the new copy never has the same name as the old one
function svNewName(base){ const b = String(base || '').replace(/\s+\d+$/, '').trim() || 'Workout', has = n => tpls.some(x => (x.name || '').trim().toLowerCase() === n.toLowerCase());
  let i = 2; while(has(`${b} ${i}`)) i++; return `${b} ${i}`; }
// "Push A" when nothing has that name yet, else the next free number
const svFreeName = n => tpls.some(x => (x.name || '').trim().toLowerCase() === n.trim().toLowerCase()) ? svNewName(n) : n.trim();
// past: a workout from the history is saved exactly as it was done, as a new saved workout; the history record is not touched
function askSaveTpl(ses, past){
  if(!ses || !sesSavable(ses)) return; SV = ses; SVX = { off: new Set(), tp: null, past: !!past };
  $('svTitle').textContent = t('smSaveTpl'); $('svSkip').innerHTML = svgIcon('back', 22, 2.2);
  const tp = !past && ses.tplId && tpls.find(x => x.id === ses.tplId), ch = tp ? tplChangeOf(ses) : null; SVX.tp = ch ? tp : null; $('svChg').innerHTML = ch ? svChangesHtml(tp, ses) : '';
  const sh = $('ovSaveTpl').querySelector('.sheet'); sh.classList.toggle('ps', !ch); sh.classList.toggle('pm', !!ch);   // small when empty, medium with What Changed
  $('svSave').textContent = t(ch ? 'svSaveNew' : 'saveTplYes');
  $('svName').value = past ? svFreeName(ses.name || typeLabel_(inferDayType(ses.exercises))) : ch ? svNewName(tp.name) : ses.name && ses.name !== t('emptyWorkout') ? ses.name : typeLabel_(inferDayType(ses.exercises));
  open('ovSaveTpl');
}
function saveSessionAsTpl(){
  if(!SV) return; const name = $('svName').value.trim() || typeLabel_(inferDayType(SV.exercises));
  const tpl = { id: uid(), name, type: inferDayType(SV.exercises),
    exercises: SVX.past ? sesTplRows(SV) : svExercises(SV) }, past = SVX.past;
  SVX = { off: new Set(), tp: null }; tpls.push(tpl); saveG('tpl'); if(!past){ SV.tplId = tpl.id; SV.name = name; saveG('ses'); } SV = null;
  close('ovSaveTpl'); document.querySelectorAll('[data-smtpl]').forEach(b => b.remove()); renderAll(); toast(t('tplSavedT', { n: name }), undefined, undefined, 'workout');
}

// ---------- 0.6.1: rest in 30 s steps (0:30 – 5:00); long press to drag a block up or down ----------
const rest30 = v => Math.max(30, Math.min(300, Math.round((+v || 90) / 30) * 30));
// 0.7.4.0.5: hold a card to pick it up. Over the MIDDLE of another card, "Superset" lights up, the cards stay still and
// letting go links the two. Over the top or bottom EDGE of a card, it moves above or below it. Zones come from where the cards
// are now (after they moved aside), not where they were when the drag began. If the phone cancels the touch, nothing moves.
function makeSortable(box, itemSel, onMove, onMerge, canMerge){
  // 0.7.9.1: on the shared drag helper (ui.js dragger): long press, then the card follows the finger 1:1 (drawn once per frame,
  // positions read only at the start); let go and it springs into its new slot carrying the finger's speed, then the list is redrawn
  let drag = null; box.classList.add('sortbox');   // (a window's pull-down-to-close leaves this list alone)
  const items = () => [...box.querySelectorAll(itemSel)];
  const scroller = () => { for(let el = box; el && el !== document.body; el = el.parentElement){ const o = getComputedStyle(el).overflowY; if((o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight) return el; } return document.scrollingElement || document.documentElement; };
  // how far card i has moved aside for the dragged one
  const shift = (d, i) => d.from < d.to && i > d.from && i <= d.to ? -d.step : d.from > d.to && i < d.from && i >= d.to ? d.step : 0;
  const reset = list => { document.body.classList.remove('sorting'); list.forEach(el => { el.style.transform = ''; el.style.willChange = ''; el.classList.remove('dragging', 'ssarm'); }); };
  dragger(box, { hold: 420, slop: 8,
    item: e => { if(drag || e.target.closest('input,button,textarea,select,a')) return null; const it = e.target.closest(itemSel); return it && box.contains(it) ? it : null; },
    start: s => { const it = s.it, list = items(), from = list.indexOf(it); if(from < 0) return;
      const rects = list.map(el => el.getBoundingClientRect()), sc = scroller(), nx = rects[from + 1] || rects[from - 1];
      const gap = nx ? Math.max(0, nx.top > rects[from].top ? nx.top - rects[from].bottom : rects[from].top - nx.bottom) : 10;
      drag = { it, from, to: from, y0: s.y0, list, rects, sc, st0: sc.scrollTop, step: rects[from].height + gap, over: -1, ty: 0 };
      it.classList.add('dragging'); it.style.willChange = 'transform'; document.body.classList.add('sorting'); Phone.haptic(); },
    move: s => { const d = drag; if(!d) return; const ds = d.sc.scrollTop - d.st0, y = s.y;
      let over = -1, to = d.to;
      { const r = d.rects[d.from], top = r.top + y - d.y0, m = Math.min(r.height * .4, 70);   // the card itself pulled past the top or bottom of the whole list
        d.out = d.list.length > 1 && (top + r.height > d.rects[d.rects.length - 1].bottom - ds + m || top < d.rects[0].top - ds - m); }
      d.list.forEach((el, i) => { if(i === d.from) return;
        const r = d.rects[i], top = r.top - ds + shift(d, i), f = (y - top) / r.height; if(f < 0 || f > 1) return;
        if(onMerge && f > .25 && f < .75 && (!canMerge || canMerge(d.from, i))){ over = i; return; }   // the middle: link
        const before = f < .5; to = i > d.from ? (before ? i - 1 : i) : (before ? i : i + 1); });   // an edge: above or below this card
      if(over !== d.over){ if(d.over > -1) d.list[d.over].classList.remove('ssarm'); d.over = over;
        if(over > -1){ d.list[over].dataset.ssl = t('superset'); d.list[over].classList.add('ssarm'); Phone.haptic(); } }
      if(over < 0) d.to = to;   // over a link zone the other cards stay where they are
      d.ty = y - d.y0 + ds; d.it.style.transform = `translate3d(0,${d.ty.toFixed(1)}px,0) scale(1.02)`;
      d.list.forEach((el, i) => { if(i === d.from) return; const sh = shift(d, i); el.style.transform = sh ? `translate3d(0,${sh}px,0)` : ''; }); },
    end: (s, ok) => { const d = drag; drag = null; if(!d) return; const { from, to, list, over, out } = d;
      if(!ok){ reset(list); return; }   // pointercancel (the phone took the touch): never commit a move
      if(over > -1){ reset(list); onMerge(from, over); return; }
      const moved = from !== to || out, slot = (to - from) * d.step;   // where the card lands (its own spot if nothing moved)
      d.it.style.transform = '';
      springTo(d.it, { y: d.ty, s: 1.02 }, { y: moved ? slot : 0, s: 1 }, { y: s.vy }, { damp: 1, fill: 'forwards' }).finished.then(a => {
        d.it.getAnimations().forEach(x => x.cancel()); reset(list); if(moved) onMove(from, to, !!out); }, () => reset(list)); } });   // same task as the redraw: no frame in between
}

// 0.6.2: female figure = the same muscles, reshaped: narrower shoulders and arms, a narrower waist, wider hips
const FEM_K = [[0, 1], [70, 1], [92, .9], [150, .9], [178, .88], [200, .93], [232, 1.09], [280, 1.05], [330, 1], [460, 1]];
function femS(y){ for(let i = 1; i < FEM_K.length; i++){ const [y1, s1] = FEM_K[i], [y0, s0] = FEM_K[i - 1]; if(y <= y1) return s0 + (s1 - s0) * (y - y0) / (y1 - y0); } return 1; }
const femX = (x, y) => +(100 - (100 - x) * femS(y)).toFixed(1);
function femWarp(d){ return d.replace(/(-?\d+(?:\.\d+)?)[ ,](-?\d+(?:\.\d+)?)/g, (m, x, y) => `${femX(+x, +y)} ${y}`); }

// ---------- 0.7.4.3 Gym Coach: the shared coach chat (coach.js) with the sweatband robot ----------
// Every answer is one or two short friendly lines ("reply"), then the result as a card (a workout, a machine). No long chat.
// Gym Coach intelligence: the voice and the depth rules live in GymIntel.voice(); this is only the answer's shape
const GC_REPLY = 'Reply style: "reply" follows the formatting rules (paragraphs; "- " bullets only when listing). A quick question gets a quick answer (a few sentences, about {s} words); when the athlete asks why, wants a plan or an explanation, disagrees or goes technical, give it properly (about {l} words, more for a full plan). A result (a workout, a machine, a change) never goes inside "reply": it goes in its own field and the app shows it as a card.';
const gcReply = () => GC_REPLY.replace('{s}', AI.words(45)).replace('{l}', AI.words(120));   // Athlete OS persona: the user's Length setting
const gcLang = () => lang === 'el' ? 'Greek' : 'English';
// the AI names exercises in English; find ours (exact name first, then the longest name it contains or is part of)
function exByName(n){
  const q = norm(n); if(!q) return null; const L = EX().filter(x => x.en);
  return L.find(x => norm(x.en) === q) || L.find(x => norm(x.el || '') === q)
    || L.filter(x => { const e = norm(x.en); return e.length > 4 && (q.includes(e) || e.includes(q)); }).sort((a, b) => Math.abs(norm(a.en).length - q.length) - Math.abs(norm(b.en).length - q.length))[0] || null;
}
const gcEx = id => { const x = exById(id); return x.en || x.id; };
const gcNames = () => EX().filter(x => x.m !== 'cardio' && x.en).map(x => x.en).join('; ');
const GC_WORKOUT = '"workout": null, or (only when you suggest a full workout or an improved version of one of theirs) {"name": string, "type": "push"|"pull"|"legs"|"upper"|"lower"|"full", "based_on": the exact name of their saved workout you improved, or null, "exercises": [{"name": exact English name from the exercise list, "sets": number, "reps": string like "8-12", "rest": seconds}]}';
// Gym Coach intelligence: a small, task-specific packet (GymIntel.brief) instead of everything every time. The exercise list goes in only
// when the message asks for a workout, and then only the athlete's equipment; for other questions the app matches names itself (exByName).
const GC_BUILD = 'Workouts: only when they ask for one (or for an improved one). Prefer adapting one of their saved workouts when it fits (set "based_on"); keep exercises that are progressing; no two exercises with the same movement for the same muscle unless asked; about 4 to 7 exercises for an hour (fewer if they want it shorter); use the sets and reps they really do on each exercise (not the numbers of the saved plan; calves, abs and back extensions usually need more reps than squats); fit the recovery notes (other muscles or lighter work for groups still recovering, unless they ask); use only equipment they use.';
// ONE conversation for every Gym Coach window (Create a Workout, Start a Workout, the live workout): they differ only in their opening message and chips.
// Whatever is asked is answered in whichever window it is asked: a workout to build, a plan, technique, progress, recovery, food for training; a workout that
// is running right now only adds its live data (and lets the answer propose one change to it); a photo is read as gym equipment.
const GC_PHOTO = 'They sent a photo, often of a gym machine they are not sure about. Name it only from what you can see; if you are not sure which machine it is, say so plainly. Do not invent settings or details that are not visible, and do not judge technique from a still photo of equipment. If the photo shows a written workout (a plan on paper, a whiteboard, a screenshot of another app), read its exercises, sets and reps and return them as the "workout", keeping their order. If the photo is none of these, say so briefly in "reply" and set "machine" to null.';
// items 12/16 (owner, 8 Dec 2026): mid-workout photos of a loaded bar, an EZ bar, plates, dumbbells or a weight stack; and every machine scale
// that shows both kg and lb is read in kg only (the app counts in kg)
const GC_UNITS = 'Units: the athlete counts everything in kg. Many machines, stacks and plates show both kg and lb (or only lb): read the kg numbers when they are there, else convert lb to kg (1 lb = 0.4536 kg) and round to the nearest 0.5 kg. Say weights in kg only, never in lb.';
const GC_PHOTO_LIVE = 'Mid-workout they may photograph the weight they are using: a loaded barbell or EZ bar, plates, dumbbells, a kettlebell or a pin in a weight stack. Then read the total: count every plate on each side from its printed number and colour (do not assume both sides match if you can see they do not), add the bar (Olympic barbell 20 kg, women\'s 15 kg, EZ bar usually 7-10 kg, a fixed bar its printed number; say which you assumed), plus collars only if marked. Say the total in "reply" with a one-line breakdown. If the numbers cannot be read, say which part is unclear instead of guessing. When it clearly belongs to an exercise in this workout and differs from the planned weight for its sets still to do, propose it as a "weight" change.';
const GC_LIVE = 'Within-session fatigue is normal (a few reps fewer each set at the same weight); do not treat it as a recovery problem. Respect their planned order unless there is a good reason.';
function gcPrompt(ch, img, text){
  const live = !!active, said = text || (ch.history().filter(h => h.who === 'me').pop() || {}).text || '';
  const K = typeof Supervisor !== 'undefined' && Supervisor.tree ? Supervisor.tree(ch.id, said, { live, photo: !!img }) : null; if(K) GymIntel.focusOf(live ? 'live' : 'plan', ch.id, said);   // Athlete Tree: the branches this question opens, in place of the old sheet + packet
  const P = img || K ? null : GymIntel.brief(live ? 'live' : 'plan', ch.id, said);   // Coaches 2.0: no word rules; the exact exercise list comes through the exerciseList tool when the AI wants it
  return `${GymIntel.voice()}
${live ? 'The athlete is mid-workout (data below); any training question is fine.' : 'Any training question is fine.'} Answer their last message in ${gcLang()}.
${gcReply()}
${GC_BUILD}
${img ? GC_PHOTO + ' ' + GC_UNITS + (live ? ' ' + GC_PHOTO_LIVE : '') : live ? GC_LIVE : ''}
${gymStyleRule()} The athlete can correct their training style in the chat: if they say they train differently, set "style" to "low", "mid" or "high", else null.${AI.dietRules()}${K ? K.text : AI.knows('gym')}
${P ? P.text : (live && !K ? gcActive() : '')}
${img ? `Exercise list (use these exact English names): ${gcNames()}.` : 'Name exercises by their usual English names (for a workout, the exerciseList tool gives the exact names of the exercises they can do).'}
Conversation so far (latest last):
${ch.transcript()}
${img ? `The athlete also sent the attached photo${Array.isArray(img) && img.length > 1 ? 's (' + img.length + ', read them together)' : ''}.\n` : ''}Return ONLY JSON: {"reply": string, ${GC_WORKOUT}${img ? ', ' + GC_MACHINE : ''}${live ? ', ' + GC_CHANGE : ''}${img ? '' : ', ' + GC_MATCH}, "style": null | "low" | "mid" | "high"}`;
}
// calves and forearms: small muscles that keep their own, usually higher, reps whatever Rep Range is chosen (owner's review, 1 Jan 2027: 5-8 reps on a calf raise)
const gcSmall = x => (((x && x.mu) || {}).calves || 0) >= 50 || (((x && x.mu) || {}).forearms || 0) >= 50;
// the AI's workout → a workout in the app's shape (exercises it named that we don't have are left out)
function gcWorkout(w){
  if(!w || !Array.isArray(w.exercises)) return null;
  const list = w.exercises.map(e => { const x = exByName(e && e.name); if(!x) return null;
    const sets = Math.max(1, Math.min(8, Math.round(+e.sets) || exMine(x.id).sets || 3)), reps = /^\d+(\s*[-–]\s*\d+)?$/.test(String(e.reps || '').trim()) ? String(e.reps).trim().replace(/\s*[-–]\s*/, '-') : exMine(x.id).reps;
    const rr = gymReps(), r2 = rr && !isCardio(x.id) && x.m !== 'core' && x.e !== 'bodyweight' && !gcSmall(x) ? rr : reps;   // 0.7.9: the chosen Rep Range wins (not on calves and forearms: gcSmall)
    return { exId: x.id, sets, reps: r2, rest: rest30(+e.rest || exRest(x.id)), ...(isUni(x.id) ? { uni: true } : {}) }; }).filter(Boolean)
    .filter((e, i, a) => a.findIndex(z => z.exId === e.exId) === i)
    .filter((e, i, a) => { const x = exById(e.exId); return isCardio(e.exId) || a.findIndex(z => { const y = exById(z.exId); return y.p === x.p && y.h === x.h; }) === i; })   // Gym Coach intelligence: no redundant twins
    .slice(0, 10);
  let total = 0; list.forEach(e => { e.sets = Math.max(1, Math.min(e.sets, 30 - total - (list.length - list.indexOf(e) - 1))); total += e.sets; });
  if(!list.length) return null;
  const base = w.based_on ? tpls.find(tp => norm(tp.name) === norm(w.based_on)) : null;
  const type = inferType(list) === 'cardio' ? 'cardio' : inferDayType(list);   // push / pull / legs / upper / full, like the rest of Gym
  return { tpl: { id: null, name: String(w.name || '').trim().slice(0, 40) || (base ? base.name : typeLabel_(type)), type, exercises: list }, base };
}
// 0.7.9: the coach's workout as editable cards: a head card (name, type, count), one card per exercise (sets × rep range · rest, the suggested weight)
// with Remove and Replace (the exercise picker at the same muscle), then Save / Start. Edits change this one workout (W.list) only.
function gcSugg(exId, reps){
  const ex = exById(exId); if(isCardio(exId) || ex.e === 'bodyweight') return '';
  const s = suggestFor(exId, reps); if(!s || !s.w) return '';
  return `<div class="gcsw"><small>${t(s.first ? 'gcSugFirst' : 'gcSugW')}</small><b>${fmt(s.w)} kg × ${esc(String(s.r))}</b></div>`;
}
const gcExSub = e => `${e.sets} × ${e.reps} · ${fmtRest(e.rest)}`;
function gcExCard(W, e){
  const c = { cls: 'gcex', title: exName(e.exId), sub: gcExSub(e), body: gcSugg(e.exId, e.reps), _e: e };
  c.actions = gcExActs(W, c); return c;
}
function gcExActs(W, c){
  return [
    { label: t('remove'), run(card, ch){ const i = W.list.indexOf(card._e); if(i > -1) W.list.splice(i, 1);
      ch.update(card, { dim: true, actions: [{ label: t('gcAddBack'), run(cd, ch2){ W.list.splice(Math.min(W.order(cd), W.list.length), 0, cd._e); ch2.update(cd, { dim: false, actions: gcExActs(W, cd) }); W.sync(ch2); } }] }); W.sync(ch); } },
    { label: t('gcReplace'), run(card, ch){ const g = HEADS[exById(card._e.exId).h]; Phone.haptic();
      openExPick(id => { if(!id || id === card._e.exId) return; const x = exById(id), old = card._e, i = W.list.indexOf(old);
        const e = { ...old, exId: id, rest: rest30(old.rest || x.rest) }; if(isUni(id)) e.uni = true; else delete e.uni;
        if(isCardio(id)){ e.sets = 1; e.reps = '20'; }
        if(i > -1) W.list[i] = e; ch.update(card, { _e: e, title: exName(id), sub: gcExSub(e), body: gcSugg(id, e.reps) }); W.sync(ch); },
        { muscle: g && !isCardio(card._e.exId) ? exmOf(exById(card._e.exId)) : null, cardio: isCardio(card._e.exId) }); } } ];
}
// Coaches 2.0 step 2: every workout the coach builds is checked against RECOVERY+ before its card shows (advice only, the athlete decides)
function gcRecCheck(list, at, day, injOnly){
  let r = null; try{ r = !injOnly && typeof RecoveryPlus !== 'undefined' && RecoveryPlus.whatIf ? RecoveryPlus.whatIf(list.map(e => e.exId), at || Date.now()) : null; }catch(e){}
  const nm = h => { const x = typeof HEADS !== 'undefined' && HEADS[h]; return x ? x[lang === 'el' ? 1 : 0] : h; };
  // Athlete Profile part 2: the answer checker — an exercise that loads a marked muscle, or one the user said hurts, is named first (one list: AthleteGuard)
  let risk = []; try{ risk = typeof AthleteGuard !== 'undefined' ? AthleteGuard.workoutRisk(list.map(e => e.exId)) : []; }catch(e){}
  const inj = risk.slice(0, 2).map(x => `<p class="gcrec">${esc(t(x.level === 'red' ? 'gcRecInj' : x.level === 'said' ? 'gcRecSaid' : 'gcRecStrain', { e: exName(x.exId), m: x.head ? nm(x.head) : ML(x.group) }))}</p>`).join('');
  if(injOnly || !r || r.assessment === 'unknown') return inj;
  if(r.assessment === 'proceed' && risk.length) return inj;   // "ready" next to an injury warning would contradict it
  const ms = r.limiting.slice(0, 3).map(nm).join(', ');
  return inj + `<p class="gcrec">${esc(day ? t(r.assessment === 'proceed' ? 'gcRecOkDay' : 'gcRecAdjDay', { d: day, m: ms }) : r.assessment === 'proceed' ? t('gcRecOk') : t('gcRecAdj', { m: ms }))}</p>`;
}
// item 16: the Week Plan card checks too. changes: [{ wd, tpl (id | 'rest' | null) }]. Injuries: every exercise of every new day (each named
// once). Recovery: each new training day in the next 3 days, at its planned time (RECOVERY+ whatIf at that hour); later days are left to the
// day's own check (muscles recover by then and the reading would only guess).
function gcPlanCheck(changes){
  const now = new Date(), out = [], seen = new Set(), dn = d => new Date(d + 'T12:00:00').toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { weekday: 'long' });
  (changes || []).filter(c => c && c.tpl && c.tpl !== 'rest').map(c => { const tp = tpls.find(x => x.id === c.tpl); if(!tp) return null;
    const ahead = (c.wd - now.getDay() + 7) % 7, date = addDays(todayKey(), ahead), tm = (gymPlan[c.wd] && gymPlan[c.wd].time) || profile.gymTime || '18:00';
    const at = Math.max(Date.now(), new Date(`${date}T${tm}:00`).getTime());
    return { tp, ahead, date, at }; }).filter(Boolean).sort((a, b) => a.ahead - b.ahead).forEach(x => {
      const list = x.tp.exercises.filter(e => !seen.has(e.exId)); list.forEach(e => seen.add(e.exId));
      // beyond 3 days: only the injury lines (muscles recover by then; the reading would only guess)
      out.push(...gcRecCheck(x.ahead <= 3 ? x.tp.exercises : list, x.at, dn(x.date), x.ahead > 3).split('</p>').filter(Boolean).map(h => h + '</p>')); });
  return [...new Set(out)].slice(0, 4).join('');   // an exercise in two new days is warned about once
}
function gcWorkoutCards(tpl, base){
  const W = { list: tpl.exercises.slice(), all: [], tpl, done: false };
  W.order = cd => { const k = W.all.indexOf(cd); return W.all.slice(0, k).filter(x => !x.dim).length; };   // where a removed card goes back
  W.cur = () => ({ ...JSON.parse(JSON.stringify(tpl)), exercises: JSON.parse(JSON.stringify(W.list)), type: W.list.length ? (inferType(W.list) === 'cardio' ? 'cardio' : inferDayType(W.list)) : tpl.type });
  W.sync = ch => { const tp = W.cur(); ch.update(W.head, { sub: `${typeLabel_(tp.type)} · ${nExT(W.list.length)}` });
    if(!W.done) ch.update(W.foot, { dim: !W.list.length }); };
  const head = { title: tpl.name, sub: `${typeLabel_(tpl.type)} · ${nExT(tpl.exercises.length)}`, tag: base ? t('gcImproved') : '', body: gcRecCheck(tpl.exercises) };
  const exs = tpl.exercises.map(e => gcExCard(W, e));
  const foot = { cls: 'gcfoot', actions: [
    { label: t('save'), run(card, ch){ if(!W.list.length) return; const tp = { ...W.cur(), id: uid() }; tpls.push(tp); saveG('tpl'); renderAll(); W.done = true;
      ch.update(card, { done: t('gcSaved', { n: tp.name }), undo(){ W.done = false; const i = tpls.findIndex(x => x.id === tp.id); if(i > -1){ tpls.splice(i, 1); saveG('tpl'); renderAll(); } } }); } },
    { label: t('gStartL'), primary: true, run(){ if(!W.list.length) return; if(active){ toast(t('gcLiveAlready'), undefined, undefined, 'active'); return; }
      const tp = W.cur(); Coach.minimize(); setTimeout(() => startSession(tp), 260); } } ] };
  return { W, list: [head, ...exs, foot] };
}
// Coaches 3.0 A7 (owner, 2026-12-08): "which exercise do you mean?" — when the athlete describes an exercise and the coach is not sure,
// it lists the closest ones; the app shows each with its picture, the coach's one question underneath and its answers as buttons (a tap
// sends that answer as the athlete's message, so the next answer narrows the list). At 1-3 left each one gets Watch Form (the moving form
// pictures we have; the Blender form videos replace them by themselves when delivered: FORM_VIDEOS in openDemo) and Exercise Info.
const GC_MATCH = '"match": null, or (only when they describe an exercise and you are not sure which one they mean) {"exercises": up to 5 exact English names from the exercise list, most likely first, "question": one short question that tells them apart, "options": 2-4 short answers to it}; each answer narrows it; at 1-3 left list only those';
function gcMatchCard(mt){
  if(!mt || typeof mt !== 'object' || !Array.isArray(mt.exercises)) return null;
  const seen = new Set(), xs = mt.exercises.slice(0, 8).map(n => typeof n === 'string' ? exByName(n) : null).filter(x => x && x.id && !seen.has(x.id) && seen.add(x.id)).slice(0, 5);
  if(!xs.length) return null;
  const few = xs.length <= 3, q = typeof mt.question === 'string' ? mt.question.trim().slice(0, 160) : '';
  const opts = few && xs.length === 1 ? [] : (Array.isArray(mt.options) ? mt.options : []).filter(o => typeof o === 'string' && o.trim()).map(o => o.trim().slice(0, 40)).slice(0, 4);
  const sex = typeof recSex === 'function' ? recSex() : 'm', uq = Date.now().toString(36);
  const fig = x => typeof raExerciseSVG === 'function' && x.mu ? raExerciseSVG(x.mu, { sex, colours: typeof HEAD_COL !== 'undefined' ? HEAD_COL : null, idPrefix: 'gm' + String(x.id).replace(/\W/g, '') + uq }) : '';
  const tile = x => `<div class="gcmt"><div class="gcmf">${fig(x)}</div><b>${esc(exName(x.id))}</b>${few ? `<div class="ccacts ccx"><button type="button" class="ccbtn pill" data-cxinfo="${esc(x.id)}">${esc(t('coachExInfo'))}</button><button type="button" class="ccbtn pill pri" data-cxdemo="${esc(x.id)}">${esc(t('coachWatchForm'))}</button></div>` : ''}</div>`;
  // the coach's question goes UNDER the exercises (owner: "he asks you a question on the bottom"), its answers as the buttons below it
  return { cls: 'gcmatch', title: t(few ? 'gcmFew' : 'gcmTitle'), ctx: 'Exercises shown: ' + xs.map(x => x.en).join(', ') + (q ? '. Asked: ' + q : ''),
    body: `<div class="gcmgrid${xs.length === 1 ? ' one' : ''}">${xs.map(tile).join('')}</div>${q ? `<p class="gcmq">${esc(q)}</p>` : ''}`,
    actions: opts.map(o => ({ label: o, pill: true, run(cd, c2){ if(cd.done) return; c2.update(cd, { done: o }); gcSay(o); } })) };
}
// a tapped answer goes into the chat as the athlete's own message (the same as typing it)
function gcSay(text){ const ta = $('coachIn'), f = $('coachForm'); if(!ta || !f) return; ta.value = text; ta.dispatchEvent(new Event('input')); f.requestSubmit(); }
function gcShow(r, ch, text){
  const reply = String((r && r.reply) || '').trim(), w = gcWorkout(r && r.workout), m = r && r.machine && (r.machine.name || r.machine.exercise) ? r.machine : null,
    op = active && r && r.change ? GymIntel.proposal(r.change, active) : null;   // checked; an invalid or unknown change is simply not shown
  if(reply) ch.say(reply); else if(!w && !m && !op) ch.miss ? ch.miss() : ch.say(t('coachMiss'));   // Coaches 3.0 A1: nothing usable → Repeat
  if(w){ const { W, list } = gcWorkoutCards(w.tpl, w.base), cs = ch.cards(list);   // the chat keeps copies: edit those
    W.head = cs[0]; W.all = cs.slice(1, -1); W.foot = cs[cs.length - 1]; }
  if(m) ch.cards([gcMachineCard(m)]);
  const mc = !m && r && r.match ? gcMatchCard(r.match) : null; if(mc) ch.cards([mc]);   // Coaches 3.0 A7
  if(op) ch.cards([gcChangeCard(op, op.why)]);   // Coaches 2.0 (D18): even a clear instruction is a Discard / Apply card (it used to be done at once)
  gcStyleAfter(r, ch, text);
}
// Refinement Patch 36 (#22): the training style (Intensity) and Rep Range cards show with a chat's first answer only until the user has set them
// (profile.gymPrefAt, or an older saved own style / rep range). After that they come back only when asked (gcPrefAsked) or, once per change, when
// several recent workouts show a different way of training than the one chosen (gymPrefDrift): then the coach asks; nothing changes unless a card is tapped.
// "style" in the answer = the user corrected it by text (their own words): saved, and the Intensity card shows the new choice.
function gcStyleAfter(r, ch, text){ const k = r && r.style; if(['low', 'mid', 'high'].includes(k) && k !== gymStyle().k){ gymStyleSet(k, null, ch); return; }
  const first = ch.history().filter(h => h.who === 'me').length === 1;
  if((first && !gymPrefSet()) || gcPrefAsked(text)){ ch.cards([gymStyleCard(), gymRepsCard()]); return; }
  if(!first || typeof GymIntel === 'undefined') return;
  const d = gymPrefDrift(); if(!d || GymIntel.prefAsked(d.sig)) return;
  GymIntel.prefMark(d.sig);
  ch.say(d.kind === 'style' ? t('gcPrefDriftS', { a: gsName(d.from), b: gsName(d.to), n: d.n }) : t('gcPrefDriftR', { a: d.from, b: d.to, n: d.n }));
  ch.cards([d.kind === 'style' ? gymStyleCard() : gymRepsCard()]); }
// the user has set their Intensity / Rep Range at least once (a tap on a card, a style typed in the chat, or a choice saved before Patch 36)
const gymPrefSet = () => !!(profile.gymPrefAt || ['low', 'mid', 'high'].includes(profile.gymStyle) || gymReps());
const gymPrefMark = () => { profile.gymPrefAt = Date.now(); };
// the user asks for the cards in words (EN + GR)
const GC_PREF_RE = /\b(intensity|rep ?ranges?|training style|how many reps|change (my )?(reps|style))\b|ένταση|εύρος επαναλήψεων|στυλ προπόνησης|πόσες επαναλήψεις/i;
const gcPrefAsked = text => GC_PREF_RE.test(String(text || ''));
// has the way they train really changed? Only against a choice the user made, only with repeated evidence: at least 3 of their last 4 lifting
// workouts (in the last 4 weeks) read differently, the same way, and the 8-week reading agrees for Intensity. One odd session never counts.
// → null | { kind: 'style' | 'reps', from, to, n, sig }
function gymPrefDrift(){
  const since = Date.now() - 28 * 864e5, last = sessions.filter(s => s && s.start && new Date(s.start).getTime() >= since && (s.exercises || []).some(x => !isCardio(x.exId)))
    .sort((a, b) => String(b.start).localeCompare(String(a.start))).slice(0, 4);
  if(last.length < 3) return null;
  const own = ['low', 'mid', 'high'].includes(profile.gymStyle) ? profile.gymStyle : null;
  if(own){ const all = gymStyleRead(), per = last.map(s => gymStyleRead([s], true)).filter(Boolean), other = per.filter(x => x.k !== own);
    const to = other.length ? other[0].k : null;
    if(all && to && all.k === to && other.filter(x => x.k === to).length >= 3) return { kind: 'style', from: own, to, n: last.length, sig: `style:${own}>${to}` }; }
  const rr = gymReps();
  if(rr){ const [lo, hi] = rr.split('-').map(Number), med = a => { const v = a.slice().sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : null; };
    const m = last.map(s => med(s.exercises.filter(x => { const e = exById(x.exId); return !isCardio(x.exId) && e.m !== 'core' && e.e !== 'bodyweight' && !(typeof isHold === 'function' && isHold(x.exId)); })
      .flatMap(x => x.sets.filter(z => z.done && isMainSet(z) && +z.r > 0).map(z => +z.r)))).filter(v => v != null);
    const below = m.filter(v => v < lo - 1).length, above = m.filter(v => v > hi + 1).length;
    if(m.length >= 3 && (below >= 3 || above >= 3)){ const x = med(m), to = x <= 7 ? '5-8' : x >= 13 ? '12-15' : '8-12';
      if(to !== rr) return { kind: 'reps', from: rr, to, n: last.length, sig: `reps:${rr}>${to}` }; } }
  return null;
}
// ---------- Gym Coach: a muscle problem (owner, 2026-11-30) ----------
// The user says a muscle hurts. The coach works out which muscle and whether it is a likely injury: a clear message decides at once, otherwise up to three
// yes / no questions (no AI needed). RED "Risk of Injury" (7 days) only when the coach is really sure (owner, 2026-11-30): two clear signs (a sudden sharp pain / pop /
// tear AND swelling, bruising or pain moving it without weight), or one sign plus pain that stays at rest hours later. Otherwise a cramp / strain = ORANGE (2 days);
// normal training soreness = no mark.
// Marks live in their own device-only list (Store 'muscleFlags'); one said during a workout shows on the RECOVERY+ map only after that workout ends.
let injFlags = Store.load('muscleFlags', []);
const INJ_ME = /\bmy\b|\bi\s+(felt|feel|have|hurt|pulled|tore|tweaked|strained|injured|cramped|think i)|\bi'?m\s+(hurt|injured|in pain|sore)|\bit hurts\b|μου|πονάω|έπαθα|τραυματίστηκα/i;   // the user's own problem, not a general question
const INJ_GENERAL = /^\s*(how|what|why|should|can|could|is it|are|do|does|which|πώς|τι|γιατί|πρέπει|μπορώ)\b/i;
const INJ_PAIN = /\b(pain|painful|hurts?|hurting|injur\w*|pulled|strain\w*|tweak\w*|pop(ped)?|tear|torn|cramp\w*|sprain\w*|ache|aching|sharp|swollen|swelling|bruis\w*|sore)\b|πον|τράβηγμα|τραβήχτηκ|κράμπ|τραυματ|πρήξ|πρησμέν|μελάν|σουβλι|σκίστ/i;
const INJ_RISK = /\b(pop(ped)?|tear|tore|torn|snap(ped)?|swollen|swelling|bruis\w*|sharp|can'?t move|cannot move)\b|πρήξ|πρησμέν|μελάν|σουβλι|σκίστ|κρακ/gi;
const INJ_CRAMP = /\b(cramp\w*|tight(ness)?)\b|κράμπ|σφίξιμ/i;
// which muscles a message names: AthleteGuard.partsOf (one list of words for the whole app)
const injName = f => f.head && HEADS[f.head] ? HEADS[f.head][lang === 'el' ? 1 : 0] : ML(f.group);
const injVisible = f => !!f && Date.now() < f.at + f.days * 864e5 && !(f.ses && active && active.id === f.ses);   // during the workout it was said in: not yet
const injShown = () => injFlags.filter(injVisible);
function injSave(){ injFlags = injFlags.filter(f => Date.now() < f.at + f.days * 864e5); Store.save('muscleFlags', injFlags); if(typeof RecoveryPlus !== 'undefined' && RecoveryPlus.invalidate) RecoveryPlus.invalidate(); }
// Athlete Profile part 7 (owner: "injuries the coach hears → a card with Apply, never silent"): the advice is said at once, the mark waits for Apply; Undo puts back what was there
function injMark(part, level, days){ const f = { id: uid(), group: part.group, ...(part.head ? { head: part.head } : {}), level, days, at: Date.now(), ses: active ? active.id : null };
  const same = x => x.group === f.group && (x.head || '') === (f.head || ''), was = injFlags.filter(same);
  injFlags = injFlags.filter(x => !same(x)).concat(f); injSave(); injRedraw();
  const unlog = typeof WorkoutLog !== 'undefined' ? WorkoutLog.pain(part.group, level) : null;   // during a workout: tied to the set just done
  return () => { if(unlog) unlog(); injFlags = injFlags.filter(x => x.id !== f.id).concat(was.filter(w => !injFlags.some(x => x.id === w.id))); injSave(); injRedraw(); }; }
function injRedraw(){ if(typeof renderRecovery === 'function' && $('gRecV') && !$('gRecV').classList.contains('hide')) renderRecovery(); }
function injSet(ch, part, level, days){ const nm = injName(part);
  ch.say(t(level === 'red' ? 'injRisk' : 'injMinor', { m: nm, d: days }));
  if(typeof AthleteActions === 'undefined'){ injMark(part, level, days); ch.say(t(active ? 'injAfter' : 'injMapNow')); return; }
  ch.cards([AthleteActions.card({ title: t('injMarkQ', { m: nm }), sub: t(level === 'red' ? 'injRiskT' : 'injMinorT') + ' · ' + t('injMarkDays', { d: days }) + (active ? ' · ' + t('injAfter') : ''),
    basis: [t('whySaid')], apply: () => injMark(part, level, days) })]); }
// ---------- See a doctor (owner, 9 Dec 2026): "advise the user to go see a doctor if specific criteria are met, through asking questions" ----------
// Before any mark, a short yes / no safety check (red flags from sports-medicine first aid). It never diagnoses: it only says how soon to get checked.
//   now   → emergency (112 / emergency department): chest pain with breathlessness, dizziness or pain spreading to the arm or jaw (may not be a muscle);
//           back pain with bladder / bowel trouble or numbness between the legs.
//   today → a doctor or urgent care today: numbness, tingling or weakness spreading down a limb; can't put weight on it / use it, or it looks out of
//           shape; a swollen, warm, red calf (a clot); dark, cola-coloured pee with very sore, swollen muscles (muscle breakdown); fever with a hot, red swelling.
//   soon  → book a doctor or physio in the next few days: lasted over a week without getting better, wakes them at night, a joint gives way or locks.
// The first "yes" ends the check (the most urgent questions come first). An emergency shows only the help card: no mark is offered.
const INJ_NOW = [[/(chest|στήθ)[^.?!]{0,60}(breath|dizz|faint|sweat|jaw|left arm|ανάσα|αναπν|ζαλ|λιποθυμ|ιδρ|σαγόν)|(breath|dizz|faint|ανάσα|αναπν|ζαλ|λιποθυμ)[^.?!]{0,60}(chest|στήθ)/i, 'rfWhyChest'],
  [/bladder|bowel|wet myself|can'?t (pee|control (my )?(pee|bladder))|incontinen|numb\w*[^.?!]{0,30}(groin|saddle|between my legs|genital)|ουροδόχ|ακράτεια|δεν μπορώ να ουρήσω|μούδια\w*[^.?!]{0,30}(βουβων|ανάμεσα)/i, 'rfWhyBack']];
const INJ_TODAY = [[/numb\w*|tingl\w*|pins and needles|μουδιά\w*|μούδια\w*|μυρμήγκ/i, 'rfWhyNerve'], [/(dark|brown|cola)[- ]?(colou?red )?(pee|urine)|σκούρα ούρα/i, 'rfWhyBody'],
  [/can'?t (walk|stand|put (any )?weight|bear weight)|deform\w*|out of place|bone (is )?sticking|δεν μπορώ να (περπατήσω|πατήσω|σταθώ)|παραμορφ/i, 'rfWhyUse']];
const injRedText = s => { for(const [re, why] of INJ_NOW) if(re.test(s)) return { level: 'now', why }; for(const [re, why] of INJ_TODAY) if(re.test(s)) return { level: 'today', why }; return null; };
function injDoctor(ch, level, why){ const L = { now: 'docNow', today: 'docToday', soon: 'docSoon' }[level] || 'docSoon';
  ch.cards([{ cls: 'docard ' + level, title: t(L + 'T'), body: `<div class="docb">${svgIcon('alert', 22, 2.2)}<div><p>${esc(t(L))}</p>${why ? `<p class="docwhy">${esc(t('docWhy', { x: t(why) }))}</p>` : ''}<p class="docnote">${esc(t('docNote'))}</p></div></div>` }]);
  try{ Phone.haptic(); }catch(e){} }
function injScreen(ch, part, done, skip){ if(skip) return done();
  const Q = [part.group === 'back' ? ['injRfBack', 'now', 'rfWhyBack'] : null, part.group === 'chest' ? ['injRfChest', 'now', 'rfWhyChest'] : null,
    ['injRfNerve', 'today', 'rfWhyNerve'], ['injRfUse', 'today', 'rfWhyUse'], ['injRfBody', 'today', 'rfWhyBody'], ['injRfLong', 'soon', 'rfWhyLong']].filter(Boolean);
  ch.say(t('injRfIntro'));
  const next = i => { if(i >= Q.length) return done(); const [k, level, why] = Q[i];
    ch.cards([{ title: '', sub: t(k), actions: [[t('injYes'), true], [t('injNo'), false]].map(([label, v], j) => ({ label, run(c){ if(c.answered) return; c.answered = true; gcChoose(c, j);
      if(!v) return next(i + 1); injDoctor(ch, level, why); if(level !== 'now') done(); } })) }]); };
  next(0); }
function injQuestions(ch, part, screened, then){ const nm = injName(part), ans = {};
  const ask = (k, next) => { const card = { title: k === 'injQ1' ? t('injAsk', { m: nm }) : '', sub: t(k), actions: [[t('injYes'), true], [t('injNo'), false]].map(([label, v], i) => ({ label, run(c){ if(c.answered) return; c.answered = true; gcChoose(c, i); ans[k] = v; next(); } })) };
    ch.cards([card]); };
  const mark = (lvl, d) => injScreen(ch, part, () => { injSet(ch, part, lvl, d); if(then) then(); }, screened);
  const end = () => { if(ans.injQ1 && ans.injQ2) mark('red', 7);   // two clear signs: really sure
    else if(ans.injQ1 || ans.injQ2) ask('injQ4', () => mark(ans.injQ4 ? 'red' : 'orange', ans.injQ4 ? 7 : 2));   // one sign: red only if it stays painful at rest
    else ask('injQ3', () => { if(ans.injQ3) mark('orange', 2); else{ ch.say(t('injFine', { m: nm })); if(then) then(); } }); };
  ask('injQ1', () => ask('injQ2', end)); }
// a muscle problem in the user's own words: handled here (true) or left to the usual coach (false)
function injStart(text, ch){ const s = String(text || ''); if(INJ_GENERAL.test(s) && !/\bmy\b|\bi\b|μου/i.test(s)) return false;
  if(!(INJ_PAIN.test(s) && INJ_ME.test(s))){ const doc = INJ_ME.test(s) || INJ_PAIN.test(s) ? injRedText(s) : null; if(!doc) return false; injDoctor(ch, doc.level, doc.why); return true; }
  const hits = AthleteGuard.partsOf(s).slice(0, 3), risk = (s.match(INJ_RISK) || []).length, cramp = INJ_CRAMP.test(s);
  const doc = injRedText(s); if(doc && doc.level === 'now'){ injDoctor(ch, doc.level, doc.why); return true; }   // an emergency in their own words: only that, no marks or questions
  if(doc) injDoctor(ch, doc.level, doc.why);
  // Engines 1.0 fix 3: "my knee and shoulder hurt" = both, one after the other (the safety check is asked once)
  const decide = (part, i = 0, all = [part]) => { const next = () => { if(all[i + 1]) decide(all[i + 1], i + 1, all); }, seen = !!doc || i > 0, mk = (lvl, d) => injScreen(ch, part, () => { injSet(ch, part, lvl, d); next(); }, seen);
    if(risk >= 2) mk('red', 7); else if(cramp && !risk) mk('orange', 2); else injQuestions(ch, part, seen, next); };   // only two clear signs decide red at once
  if(hits.length){ decide(hits[0], 0, hits); return true; }
  if(!/\b(pain|painful|hurts?|hurting|injur\w*|pulled|strain\w*|tweak\w*|pop(ped)?|tear|torn|cramp\w*|sprain\w*)\b|πον|τράβηγμα|κράμπ|τραυματ/i.test(s)) return false;   // "sore" alone without a muscle: the usual coach
  const card = { title: t('injWhich'), sub: t('injWhichS'), actions: RecoveryCore.GROUPS10.map((g, i) => ({ label: ML(g), run(c){ if(c.picked) return; c.picked = true; gcChoose(c, i, ML(g)); decide({ group: g }); } })) };
  ch.cards([card]); return true; }
// the RECOVERY+ map: a marked muscle is red (risk of injury) or orange (cramp / strain) until it is safe again
const INJ_COL = { red: '#e5484d', orange: '#f59e0b' };
function injColors(out){ injShown().forEach(f => RecoveryCore.HEADS21.forEach(h => { if(f.head ? h === f.head : RecoveryCore.GROUP[h] === f.group) out[h] = INJ_COL[f.level]; })); return out; }
const injLeft = f => Math.max(0, Math.ceil((f.at + f.days * 864e5 - Date.now()) / 864e5));
const injSafeTxt = f => { const d = injLeft(f); return d > 1 ? t('injSafe', { d }) : d === 1 ? t('injSafe1') : t('injSafe0'); };
// the live card: an exercise that trains a marked muscle gets the warning in the mark's colour
function injFor(exId){ const ex = exById(exId); if(!ex || isCardio(exId)) return null; const mu = ex.mu || {}, l = injShown(); if(!l.length) return null;
  const hits = l.filter(f => Object.entries(mu).some(([h, v]) => v >= 25 && (f.head ? h === f.head : (HEADS[h] && (RecoveryCore.GROUP[h] || HEADS[h][2]) === f.group))));
  return hits.sort((a, b) => (b.level === 'red') - (a.level === 'red'))[0] || null; }

async function gymCoachSend(text, ch, img){
  // Patch 39: a clear instruction, read on the phone (always a Discard / Apply card). Coaches 3.0 A2 (owner, 2026-12-08): when the AI can
  // answer, the phone acts alone only when it knows which exercise is meant (a change, or a clear "that number is not possible"); when it
  // would have to ask "which exercise?" or could not find one, the AI reads the message with the whole chat (so "the same for the next one"
  // or "no, the other" work). If the AI then fails, the phone's reading is used after all.
  const cmd = active && !img && text && typeof GymIntel !== 'undefined' ? GymIntel.command(text, active) : null, ai = gcAIOk();
  if(cmd && (!ai || !(cmd.ask || cmd.error === 'none' || cmd.error === 'unknown'))){ gcCommand(cmd, ch, text); return; }
  if(!img && text && injStart(text, ch)) return;   // a muscle problem: the coach checks it (owner, 2026-11-30); a clear instruction above still goes first
  ch.status(t(img ? 'coachStPhoto' : active ? 'aiThinking' : 'gcStLook'));
  let r; try{ r = await gcAsk(ch, gcPrompt(ch, img, text), img, text, active ? 'live' : 'plan'); }
  catch(e){ if(cmd && !(e && e.cancelled)){ gcCommand(cmd, ch, text); return; } throw e; }
  gcShow(r, ch, text); }
// Coaches 3.0 A2: can the AI answer right now? (a key, online, today's limit not reached) — no request is made to find out
function gcAIOk(){ try{ return AI.hasKey() && !(typeof navigator !== 'undefined' && navigator.onLine === false) && !(typeof AIUsage !== 'undefined' && AIUsage.cap && AIUsage.cap() > 0 && AIUsage.usedToday() >= AIUsage.cap()); }catch(e){ return false; } }
// Gym Coach intelligence: the one AI request for this message. If it fails (offline, no key, every model busy), a question the app can answer
// from your own log (next weight, what's next) still gets a plain answer; otherwise the usual "couldn't answer" line.
async function gcAsk(ch, prompt, img, text, mode){
  try{ return await ch.ask(prompt, img); }
  catch(e){ if(e && e.cancelled) throw e; const loc = !img && GymIntel.offline(text, mode, ch.id); if(!loc) throw e; return { reply: `${e && (e.plain || e.kind === 'auth' || e.kind === 'other' || e.nomodel || e.nokey) ? AI.friendly(e) + ' ' : ''}${t('gciOffline')} ${loc}`, local: true }; }   // a bad key / model / rejected request is named, not hidden behind "can't reach"
}

// ---- live workout: the sweatband robot bubble ('gymlive'); a photo of a machine → what it is, how to use it, a first-time weight ----
function gcActive(){
  if(!active) return 'No workout running.';
  return `Workout running now: ${active.name || active.type || 'workout'}, ${Math.round(sesMs() / 60000)} min in. Exercises so far: ${active.exercises.map(x => {
    const d = x.sets.filter(z => z.done && isMainSet(z)); return `${gcEx(x.exId)} (${d.length}/${x.sets.filter(isMainSet).length} sets done${d.length ? `, last ${d[d.length - 1].w}kg x ${d[d.length - 1].r}` : ''})`; }).join(', ') || 'none yet'}.`;
}
const GC_MACHINE = '"machine": null, or (only when the photo shows gym equipment) {"name": the machine\'s usual name, "exercise": the exact English name from the exercise list that this machine is used for (the main one), or null, "custom": null, or ONLY when "exercise" is null because no exercise in the list fits this machine: {"name": the exercise done on it, short, "muscles": 1 to 3 of chest, back, shoulders, biceps, triceps, forearms, core, quads, hamstrings, glutes, adductors, abductors, calves (the main one first), "equipment": "machine" | "cable" | "barbell" | "dumbbell" | "bodyweight" | "kettlebell" | "band", "each_side": true when one side is trained at a time} (the app only offers it; the athlete decides), "how": one or two sentences on how the machine works (what moves, what to adjust), "steps": 3 to 5 short steps to do the exercise, "mistakes": 2 to 4 short common mistakes}';
// Gym Coach intelligence: a proposed change to the running workout is data, never an action. The app checks it (GymIntel.proposal: the exercise
// must be in this workout, numbers in range, a swap must exist in the library) and shows it as a card; only Apply changes the workout (with Undo).
const GC_CHANGE = '"change": null, or (only when you propose one concrete change to the running workout, or they clearly tell you to make one: then exactly that change; if they agree to something you proposed earlier, propose it again here so they can apply it) {"type": "weight"|"reps"|"range"|"sets"|"swap"|"add", "exercise": the English name of an exercise in this workout (not for add), "w": kg for the sets still to do (weight), "r": reps for the sets still to do (reps), "reps": the new rep range like "6-8" (range), "n": total working sets (sets), "to": English name of the new exercise (swap, add), "why": a few words}. Never say in "reply" that a change is done: the app checks it, makes it and shows the result. Only sets still to do can change; finished sets and past workouts never';
// item 16: a live change is checked before Apply too. A swap or an added exercise: the new exercise against injuries and RECOVERY+ (now);
// more weight or more sets on an exercise: injuries only (it is already being trained today, so the recovery reading has nothing new to say).
function gcLiveCheck(op){
  if(!op) return '';
  if(op.type === 'swap' || op.type === 'add') return gcRecCheck([{ exId: op.to }]);
  const x = active && active.exercises[op.xi]; if(!x) return '';
  const up = op.type === 'sets' ? op.n > x.sets.filter(isMainSet).length : op.type === 'weight' ? x.sets.some(z => !z.done && isMainSet(z) && +z.w < op.w) : false;
  return up ? gcRecCheck([{ exId: op.exId }], 0, null, true) : '';
}
// the card for a checked change: what changes, why, Apply (with Undo) or Not Now. Both answers are remembered (GymIntel.said) so a declined idea is not pushed again.
function gcChangeCard(op, why, key){
  const rec = GymIntel.said(key || `${active ? active.id : ''}:${op.type}:${op.exId}`, `${op.type} ${gcEx(op.exId)}${op.w != null ? ' ' + op.w + ' kg' : op.r != null ? ' ' + op.r + ' reps' : op.n != null ? ' ' + op.n + ' sets' : op.to ? ' to ' + gcEx(op.to) : ''}`), wid = active && active.id;
  const card = { title: exName(op.exId), sub: GymIntel.describe(op, active), tag: t('gciProposed'),
    body: gcLiveCheck(op) + (why ? `<p class="gchow">${esc(why)}</p>` : ''),
    actions: [
      { label: t('actDiscard'), pill: true, run(cd, ch){ if(cd.done) return; GymIntel.outcome(rec, 'no'); ch.update(cd, { done: t('actDiscarded') }); } },
      { label: t('actApply'), primary: true, pill: true, run(cd, ch){ if(cd.done) return;
        if(!active || active.id !== wid || !GymIntel.stillFits(op, active)){ ch.update(cd, { done: t('gciStale') }); GymIntel.outcome(rec, null); return; }
        const undo = GymIntel.applyOp(op, active); if(!undo){ ch.update(cd, { done: t('gciStale') }); return; }
        saveG('act'); renderSession(); GymIntel.outcome(rec, 'yes');
        ch.update(cd, { done: t('gciApplied'), undo(){ if(active && active.id === wid){ undo(); saveG('act'); renderSession(); } GymIntel.outcome(rec, 'undo'); } }); } } ] };
  return card;
}
// ---- Refinement Patch 39 (#43): the athlete tells the Gym Coach to change the running workout (only sets still to do; finished sets and saved
// workouts never; unclear exercise → one question with buttons; impossible → says why). Q35: a swap after done sets moves only the sets still to do.
// Coaches 2.0 (D18): the instruction is read on the phone as before (GymIntel.command), but the change is a Discard / Apply card, never done at once.
// Apply checks again that it still fits this same workout (only sets still to do), then applies through GymIntel.applyOp with Undo.
function gcApplyIn(op){
  if(!active || active.id !== op.wid || !GymIntel.stillFits(op, active)) return null;
  const wid = active.id, u = GymIntel.applyOp(op, active); if(!u) return null;
  saveG('act'); renderSession();
  return () => { if(active && active.id === wid){ u(); saveG('act'); renderSession(); } };
}
function gcOrder(op, ch, text, why){
  op.wid = active && active.id;
  if(op.type === 'swap' && op.none){ const add = GymIntel.proposal({ type: 'add', to: exById(op.to).en }, active);
    ch.say(t('gcaNoneLeft', { a: exName(op.exId), b: exName(op.to) }));
    if(add){ add.wid = op.wid; ch.cards([AthleteActions.card({ title: exName(op.to), sub: GymIntel.describe(add, active), body: gcLiveCheck(add), apply: () => gcApplyIn(add) })]); }
    return; }
  ch.cards([AthleteActions.card({ title: exName(op.exId), sub: GymIntel.describe(op, active), body: gcLiveCheck(op), why, apply: () => gcApplyIn(op) })]);
}
const gcNo = () => ({ label: t('actDiscard'), pill: true, run(cd, c2){ if(!cd.done) c2.update(cd, { done: t('actDiscarded') }); } });
// GymIntel.command's answer: an error (said, nothing changes), a question (which exercise: one button each), or a change
function gcCommand(c, ch, text){
  if(c.error){ ch.say(t({ none: c.q ? 'gcaNoEx' : 'gcaNoCur', unknown: 'gcaUnknown', have: 'gcaHave', reps: 'gcaBadReps', sets: 'gcaBadSets', setsDone: 'gcaSetsDone', weight: 'gcaBadW' }[c.error] || 'gcaCant', { q: c.q || '', n: c.n })); return; }
  const opOf = (raw, xi) => { const x = active.exercises[xi]; if(!x) return null; let r = { ...raw, exercise: exById(x.exId).en };
      if(r.type === 'sets' && r.n == null) r.n = x.sets.filter(isMainSet).length + (r.delta || 0);
      const op = GymIntel.proposal(r, active); if(op && op.xi != null && op.exId === x.exId) op.xi = xi; return op; };
  if(c.ask){ const wid = active.id; ch.say(t('gcaWhich'));
    ch.cards([{ title: t('gcaWhich'), actions: [...c.xs.map(xi => ({ label: exName(active.exercises[xi].exId), run(cd, c2){ if(cd.done) return;
      if(!active || active.id !== wid){ c2.update(cd, { done: t('gciStale') }); return; }
      const op = opOf(c.raw, xi); if(!op){ c2.update(cd, { done: t('gcaCant') }); return; }
      c2.update(cd, { done: exName(op.exId) }); gcOrder(op, c2, text, ''); } })), gcNo()] }]);
    return; }
  const op = GymIntel.proposal(c.raw, active); if(!op){ ch.say(t('gcaCant')); return; }
  gcOrder(op, ch, text, '');
}
const gcList = (a, n) => (Array.isArray(a) ? a : []).map(s => String(s || '').trim()).filter(Boolean).slice(0, n);
// a first-time weight: your history on this exercise, else the app's estimate from your other lifts (estimateNew)
function gcWeight(exId){
  const ex = exById(exId); if(isCardio(exId) || ex.e === 'bodyweight') return '';
  const reps = usualReps(exId) || repRange(defReps(ex.rest))[1], s = suggestFor(exId, String(reps));
  if(!s) return '';
  if(s.w && !s.first) return t('gcWLast', { w: fmt(s.w), r: s.r });
  if(s.w) return t('gcWEst', { w: fmt(s.w), r: s.r });
  return t('gcWNone');
}
// item 9: a machine that is not in the app: the coach may offer ONE custom exercise for it. Checked here with the creator's own rules (cxRecord); null when anything is missing.
function gcMachineSpec(m){
  const c = m && m.custom; if(!c || typeof c !== 'object' || Array.isArray(c)) return null;
  const spec = { name: cxClean(String(c.name || m.name || '')), mus: (Array.isArray(c.muscles) ? c.muscles : []).map(String).slice(0, 3), heads: [], e: String(c.equipment || ''), uni: c.each_side === true };
  return spec.name && cxRecord(spec, 'x') ? spec : null;
}
// Add / Add To Workout / Discard: nothing is created before a tap; Undo takes the new exercise away again (only while no workout uses it)
function gcMachineOffer(card, ch, spec, toWorkout){
  if(card.done) return; const r = cxAdopt(exCustom, spec, () => 'c_' + uid()); if(!r) return; if(r.added) saveG('custom');
  let add = null; if(toWorkout && active){ addToSession(r.id); add = active.exercises[active.exercises.length - 1]; }
  const nm = exName(exById(r.id)); Phone.haptic();
  ch.update(card, { done: t(toWorkout && active ? 'gcAddedWk' : 'gcMachSaved', { n: nm }), undo(){
    if(add && active){ const i = active.exercises.indexOf(add); if(i > -1){ active.exercises.splice(i, 1); if(active.cur >= active.exercises.length) active.cur = null; saveG('act'); renderSession(); } }
    const used = sessions.some(s => (s.exercises || []).some(e => e.exId === r.id)) || tpls.some(tp => (tp.exercises || []).some(e => e.exId === r.id)) || (active && active.exercises.some(e => e.exId === r.id));
    if(r.added && !used){ const i = exCustom.findIndex(c => c.id === r.id); if(i > -1){ exCustom.splice(i, 1); saveG('custom'); } } } });
}
function gcMachineCard(m){
  const x = exByName(m.exercise), steps = gcList(m.steps, 6), errs = gcList(m.mistakes, 5), w = x ? gcWeight(x.id) : '', cs = !x ? gcMachineSpec(m) : null;
  const acts = cs ? [
    { label: t('gcMachAdd'), primary: !active, run(card, ch){ gcMachineOffer(card, ch, cs, false); } },
    ...(active ? [{ label: t('gcAddWk'), primary: true, run(card, ch){ gcMachineOffer(card, ch, cs, true); } }] : []),
    { label: t('actDiscard'), pill: true, run(cd, ch){ if(cd.done) return; ch.update(cd, { done: t('actDiscarded') }); } } ] : x ? [
    ...(active ? [{ label: t('gcAddWk'), primary: true, run(card, ch){ addToSession(x.id); const add = active.exercises[active.exercises.length - 1];
      ch.update(card, { done: t('gcAddedWk', { n: exName(x) }), undo(){ const i = active ? active.exercises.indexOf(add) : -1; if(i > -1){ active.exercises.splice(i, 1); if(active.cur >= active.exercises.length) active.cur = null; saveG('act'); renderSession(); } } }); } }] : []),
    { label: t('formPill'), run(){ openDemo(x.id); } } ] : [];
  return { title: String(m.name || (x && exName(x)) || (cs && cs.name) || '').trim().slice(0, 60), sub: x ? `${exName(x)} · ${EL(x.e)}` : cs ? `${t('gcMachNew')} · ${cs.name} · ${EL(cs.e)}` : '',
    body: `${m.how ? `<p class="gchow">${esc(String(m.how).slice(0, 300))}</p>` : ''}
      ${steps.length ? `<div class="gcblk"><b class="fph">${svgIcon('check', 16, 2.4)}${t('howTo')}</b><ol>${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>` : ''}
      ${errs.length ? `<div class="gcblk"><b class="fph warn">${svgIcon('warn', 16, 2.2)}${t('mistakesT')}</b><ul class="fpx">${errs.map(s => `<li><span class="xred">${svgIcon('x', 14, 2.6)}</span>${esc(s)}</li>`).join('')}</ul></div>` : ''}
      ${w ? `<div class="gcw"><small>${t('gcWFirst')}</small><b>${esc(w)}</b></div>` : ''}`,
    actions: acts };
}
// ---- Gym Coach tips (owner, Dec 2026): no longer a line on the card. The exercise you are on (the first one not ended) may have ONE tip until its
// first set is finished; it shows as a coloured dot on the header robot: red = recover (sore / lighten / comeback), green = progress (add weight / reps),
// grey = keep steady (first-time estimate). General hints keep the accent dot. Opening the chat shows the tip once. Switch: Exercise Settings › Gym Coach Tips.
// tip colour kinds as before (owner H6.4, H22): 'progress' / 'recover' / 'plain'; the kind comes from Gym Coach's progression (suggestFor) and RECOVERY+ (exSore)
function exTip(x){ if(!x || x.ended || isCardio(x.exId) || x.sets.some(s => s.done)) return null;
  const sug = suggestFor(x.exId, x.reps), sr = exSore(x.exId), rr = sug && sugReps(sug);
  if(sr) return { text: t('tipSore', { m: ML(sr.head) }), kind: 'recover' };
  if(sug && sug.est) return { text: t('estNew', { w: fmt(sug.w), r: sug.r }), kind: 'plain' };
  if(sug && sug.w != null && sug.act === 'convert') return { text: t('tipConv', { w: fmt(sug.w), r: rr }), kind: 'plain' };
  if(sug && +sug.w > 0 && sug.act === 'reps') return { text: t('tipRep', { w: fmt(sug.w), r: rr }), kind: 'progress' };
  if(sug && sug.w != null && ['increase', 'harder', 'reps'].includes(sug.act)) return { text: t('tipUp', { w: fmt(sug.w), r: rr }), kind: 'progress' };
  if(sug && sug.act === 'light') return { text: +sug.w > 0 ? t('tipLightWk', { w: fmt(sug.w), r: rr }) : t('tipLightWkBw', { r: rr }), kind: 'recover' };
  if(sug && sug.w != null && sug.act === 'lighten') return { text: t('tipLight', { w: fmt(sug.w), r: rr }), kind: 'recover' };
  if(sug && sug.w != null && sug.act === 'tired') return { text: t('tipTired', { w: fmt(sug.w), r: rr }), kind: 'recover' };
  if(sug && sug.w != null && sug.act === 'comeback') return { text: t('tipBack', { w: fmt(sug.w), r: rr }), kind: 'recover' };
  return null; }
const GC_TIP_SEEN = new Set();   // screen state only: tips already shown in the chat this session
function gcTipNow(){ if(!active || !gOn('tips')) return null; const x = active.exercises.find(z => !z.ended && !isCardio(z.exId)); const tp = exTip(x);
  if(!tp) return null; tp.key = active.id + '|' + x.exId + '|' + tp.kind; return GC_TIP_SEEN.has(tp.key) ? null : tp; }
function gcTipDot(){ const b = $('sesCoach'); if(!b) return; const tp = gcTipNow(); b.classList.toggle('tipdot', !!tp); if(tp) b.dataset.tk = tp.kind; else delete b.dataset.tk; }
// ---- quiet proactive coaching: after a set, plain rules (GymIntel.nudge, no AI) may find ONE useful thing. Then a small dot appears on the
// header robot; nothing pops up. Opening the chat shows it, with a change card when there is something to apply. Each hint once per workout.
let GC_NUDGE = null;
function gcNudgeCheck(){
  if(!active || typeof GymIntel === 'undefined') return; GC_NUDGE = null;
  try{ const n = GymIntel.nudge(active, GymIntel.seen(active.id)); if(n){ GC_NUDGE = n; GymIntel.markSeen(active.id, n.key); } }catch(e){ console.warn('gym nudge', e); }
  const b = $('sesCoach'); if(b) b.classList.toggle('nudge', !!GC_NUDGE);
}
function gcOpenLive(){
  const n = GC_NUDGE, tp = gcTipNow(); GC_NUDGE = null; const b = $('sesCoach'); if(b) b.classList.remove('nudge');
  Coach.open('gymlive');
  if(tp){ GC_TIP_SEEN.add(tp.key); Coach.post('gymlive', tp.text, null, { tone: tp.kind }); gcTipDot(); }
  if(n && active) Coach.post('gymlive', t(n.text[0], n.text[1]), n.op && GymIntel.stillFits(n.op, active) ? [gcChangeCard(n.op, '', n.key)] : null);
}

// ---- training style: read from your logged workouts (sets per muscle a week, reps, sets to failure, rest); you can correct it in the chat ----
// low = low volume / high intensity · mid = in between · high = high volume / lower intensity. profile.gymStyle = your own choice (overrides the reading).
const GS_RULE = {
  low: 'low volume, high intensity: 2-3 hard working sets per exercise, 5-8 reps, the last set taken to failure, 2-3 min rest, about 6-10 sets per muscle a week',
  mid: 'in between: 3 working sets per exercise, 8-12 reps, stop 1-2 reps short of failure (last set may go to failure), 90-120 s rest, about 10-15 sets per muscle a week',
  high: 'high volume, lower intensity: 3-5 sets per exercise, 10-15 reps, 2-3 reps short of failure, 60-90 s rest, about 15-22 sets per muscle a week' };
const GS_SETS = { low: 2, mid: 3, high: 4 };
// gymStyleRead(list?, one?): the last 8 weeks (at least 3 workouts) by default; Patch 36 also reads single workouts (one = true) to see a change
function gymStyleRead(only, one){
  const since = Date.now() - 56 * 864e5, list = only || sessions.filter(s => new Date(s.start).getTime() >= since && s.exercises.some(x => !isCardio(x.exId)));
  if(list.length < (one ? 1 : 3)) return null;
  const reps = [], rests = []; let sets = 0, fail = 0;
  list.forEach(s => s.exercises.forEach(x => { if(isCardio(x.exId)) return; const d = x.sets.filter(z => z.done && isMainSet(z)); if(!d.length) return;
    // 24 Dec 2026: the rest they really took (from the ticks, the set itself taken off), not the timer's setting; no usable ticks = the timer
    const rr = typeof AthleteStyle !== 'undefined' ? AthleteStyle.restsOf(x, s).map(q => q.s).sort((a, b) => a - b) : []; rests.push(rr.length ? rr[Math.floor(rr.length / 2)] : +x.rest || exById(x.exId).rest); d.forEach(z => { sets++; if(z.type === 'F') fail++; if(+z.r > 0) reps.push(+z.r); }); }));
  if(!sets) return null;
  const weeks = Math.max(1, (Date.now() - Math.min(...list.map(s => new Date(s.start).getTime()))) / 6048e5), g = {};
  Object.assign(g, groupSets(list));
  const gv = Object.values(g).filter(v => v >= 1), perWk = gv.length ? gv.reduce((a, v) => a + v, 0) / gv.length / weeks : 0;
  const med = a => { const v = a.slice().sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : 0; };
  const r = med(reps), fp = fail / sets, rest = Math.round(rests.reduce((a, v) => a + v, 0) / rests.length / 5) * 5;
  // points toward low (−) or high (+) volume
  const pts = (one ? 0 : perWk < 9 ? -1 : perWk >= 15 ? 1 : 0) + (r && r <= 7 ? -1 : r >= 12 ? 1 : 0) + (fp >= .35 ? -1 : fp < .1 ? .5 : 0) + (rest >= 150 ? -.5 : rest <= 75 ? .5 : 0);
  return { k: pts <= -1.5 ? 'low' : pts >= 1.5 ? 'high' : 'mid', perWk: Math.round(perWk), reps: r, fail: Math.round(fp * 100), rest, n: list.length };
}
// Not Right on the Training Style card (About You, key tstyle) → the reading is not used, only their own choice
function gymStyle(){ const read = typeof CoachThinks !== 'undefined' && CoachThinks.off().includes('tstyle') ? null : gymStyleRead(), own = ['low', 'mid', 'high'].includes(profile.gymStyle) ? profile.gymStyle : null; return { ...(read || {}), read, own, k: own || (read && read.k) || 'mid' }; }
const gsName = k => t({ low: 'gsLow', mid: 'gsMid', high: 'gsHigh' }[k]);
// one line for every gym suggestion prompt
function gymStyleRule(){ const s = gymStyle(), rr = gymReps();
  return (rr ? `Rep range the user chose for working sets: ${rr} reps (use it for every lift except core, cardio, calves and forearms: those keep the reps they really do, usually 10-20). ` : '') + `Training style: ${s.k === 'low' ? 'low volume / high intensity' : s.k === 'high' ? 'high volume / lower intensity' : 'in between'}${s.own ? ' (the user chose this)' : s.read ? ` (from their last ${s.n} workouts: about ${s.perWk} hard sets per muscle a week, usually ${s.reps} reps, ${s.fail}% of sets to failure, ${s.rest} s rest)` : ' (not enough workouts yet to tell)'}. Fit every suggestion to it: ${GS_RULE[s.k]}.`; }
// 0.7.9: Intensity and Rep Range are pickers: the tapped button slides on (accent), the others off; the choice is saved at once and the card stays
// (the chat redraws only on new messages, so the buttons are switched in place and the card is kept in step for later redraws)
function gcChoose(card, i, sub){
  card.actions.forEach((a, j) => { a.primary = j === i; }); if(sub != null) card.sub = sub;
  const el = document.querySelector(`#coachList [data-cid="${card.cid}"]`); if(!el) return;
  el.querySelectorAll('.ccacts .ccbtn').forEach((b, j) => { b.classList.toggle('pri', j === i); b.setAttribute('aria-pressed', j === i); });
  const sm = el.querySelector('.cchead small'); if(sm && sub != null) sm.textContent = sub;
}
function gymStyleBody(s){ const row = (l, v) => `<div class="gsrow"><small>${l}</small><b>${v}</b></div>`;
  return `<span class="gspick" hidden></span>` + (s.read ? `<div class="gsgrid">${row(t('gsSets'), '~' + s.read.perWk)}${row(t('gsReps'), s.read.reps || '–')}${row(t('gsFail'), s.read.fail + '%')}${row(t('restL'), fmtRest(s.read.rest))}</div>` : '')
    + `<p class="hint gsnote">${s.own ? t('gsMine') : s.read ? t('gsFrom', { n: s.read.n }) : t('gsFew')}</p>`; }
function gymStyleCard(){
  const s = gymStyle(), ks = ['low', 'mid', 'high'];
  return { title: t('gcStyleT'), sub: gsName(s.k), body: gymStyleBody(s),
    actions: ks.map((k, i) => ({ label: t({ low: 'gsLowS', mid: 'gsMidS', high: 'gsHighS' }[k]), primary: k === s.k, run(card){ gymStyleSet(k); card.body = gymStyleBody(gymStyle()); gcChoose(card, i, gsName(k));
      const n = document.querySelector(`#coachList [data-cid="${card.cid}"] .gsnote`); if(n) n.textContent = t('gsMine'); } })) };
}
// the chat corrected it by text (no card): save it and show the Intensity card with the new choice
function gymStyleSet(k, card, ch){
  profile.gymStyle = k; gymPrefMark(); saveProfile();
  if(ch) ch.cards([{ ...gymStyleCard(), sub: gsName(k) }]);
}
// Rep Range for working sets: Auto (follows Intensity) or a fixed range. profile.gymReps = '5-8' | '8-12' | '12-15' (absent = Auto)
const GC_REPS = ['', '5-8', '8-12', '12-15'];
const gymReps = () => GC_REPS.includes(profile.gymReps) && profile.gymReps ? profile.gymReps : '';
function gymRepsCard(){
  const cur = gymReps(), name = v => v ? t('gcRepsN', { r: v }) : t('gcRepsAuto');
  return { title: t('gcRepRange'), sub: name(cur), body: `<span class="gspick" hidden></span>`,
    actions: GC_REPS.map((v, i) => ({ label: v || t('auto'), primary: v === cur, run(card){ if(v) profile.gymReps = v; else delete profile.gymReps; gymPrefMark(); saveProfile(); gcChoose(card, i, name(v)); } })) };
}
