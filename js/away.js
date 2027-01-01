// Away Mode (owner, 22 Dec 2026): the user is travelling or sick, so their usual routine is out of their hands. Those days must not change what
// the app thinks of them. Food Track · Gym Buddy — plain browser script, before streak.js. The ONE owner of "was this an away day?".
//   Saved: profile.away = [{ from: 'YYYY-MM-DD', to: 'YYYY-MM-DD' | null (still away), why: 'travel' | 'sick' | 'break', ok?: day last confirmed,
//          auto?: 1 = the app turned it on after 21 empty days, keep?: (old records) }], newest last, at most 40 (synced and in backups with the profile). Damaged entries are ignored on read.
//   isOff(d)      day d is an away day (up to today) · count(a, b) away days from a to b · reach(n) how many days back hold n days at home
//   suspect()     the Gym Coach's question: 2+ days in a row up to yesterday with the usual routine broken (planned workouts, supplements, food
//                 log; only the ones this person normally keeps up), or days that are out of the ordinary for how they
//                 use the app (js/athlete/usage.js) → { from, days, quiet } or null
//   auto()        21 days with nothing recorded at all → on by itself from the first empty day (owner, 31 Dec 2026), with Undo; its streak rule: js/streak.js
//   weight(d)     how much a day counts in the profile: at home 1, away .25 (only what was recorded; an empty away day is never read)
//   review()      away for 14+ days since the last confirmation → ask whether they still are
//   home()        a full normal day after it was turned on (or last confirmed) → ask whether they are back. Nothing ends it by itself (owner, 31 Dec 2026)
// On away days: what is recorded counts a quarter in the training average, usual days, food and protein averages (weight()); what is missing counts
// nothing. Left out completely: supplement misses, maintenance, training / resting style, the coaches' nudges.
// NOT changed: anything logged stays in the history; RECOVERY+, body weight and the comeback weights use the real time off (the body did rest).
// Streak rule for an away week: js/streak.js › compute().

const Away = (() => {
  const DK = /^\d{4}-\d{2}-\d{2}$/, DAY = 864e5, WHY = ['travel', 'sick'], ALL = [...WHY, 'break'], LOW = .25, MAX = 40, REVIEW = 14, SCAN = 21;
  const today = () => typeof todayKey === 'function' ? todayKey() : new Date().toLocaleDateString('en-CA');
  const ms = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
  const add = (d, n) => new Date(ms(d) + n * DAY).toISOString().slice(0, 10);
  const diff = (a, b) => Math.round((ms(b) - ms(a)) / DAY);
  const P = () => typeof profile !== 'undefined' && profile ? profile : null;
  const T_ = (k, o) => typeof t === 'function' ? t(k, o) : k;

  // ---------- the record ----------
  const okE = e => !!e && typeof e === 'object' && DK.test(e.from || '') && (e.to == null || (DK.test(e.to) && e.to >= e.from)) && ALL.includes(e.why);
  const list = () => { const l = (P() || {}).away; return Array.isArray(l) ? l.filter(okE) : []; };
  const covers = (e, d, td) => d >= e.from && d <= (e.to || td);
  function isOff(d){ const td = today(); return d <= td && list().some(e => covers(e, d, td)); }
  const weight = d => isOff(d) ? LOW : 1, UP = () => typeof UsageProfile !== 'undefined' ? UsageProfile : null;
  function now(){ const td = today(); return list().find(e => !e.to && e.from <= td) || null; }
  function count(a, b){ const l = list(); if(!l.length) return 0; let n = 0; for(let d = a, i = 0; d <= b && i < 800; d = add(d, 1), i++) if(isOff(d)) n++; return n; }
  // how many days back from yesterday hold n days that were not away (so a trip never empties a "last 28 days" look-back); at most n + 60
  function reach(n){ if(!list().length) return n; const td = today(); let k = 0, i = 0; while(k < n && i < n + 60){ i++; if(!isOff(add(td, -i))) k++; } return i; }
  // the latest trip of 3+ days that ended less than `within` days ago (or goes on)
  function lastTrip(within){ const td = today(); return list().filter(e => diff(e.from, e.to || td) >= 2 && e.from <= td && (!e.to || diff(e.to, td) < within)).sort((a, b) => b.from.localeCompare(a.from))[0] || null; }

  const changed = () => { try{ if(typeof AthleteContext !== 'undefined' && AthleteContext._clear) AthleteContext._clear(); if(typeof renderAll === 'function') renderAll();
    if(typeof ProfileUI !== 'undefined' && typeof location !== 'undefined' && location.hash === '#knows') ProfileUI.render(); }catch(e){ console.warn('away', e); } };
  // every change goes through here → an undo function, or null when it could not be saved
  function write(next){ const p = P(); if(!p) return null; const was = p.away === undefined ? undefined : JSON.parse(JSON.stringify(p.away));
    const back = () => { if(was === undefined) delete p.away; else p.away = was; };
    if(next.length) p.away = next.slice(-MAX); else delete p.away;
    if(typeof saveProfile === 'function' && saveProfile() === false){ back(); return null; }
    changed(); return () => { back(); if(typeof saveProfile === 'function') saveProfile(); changed(); }; }
  // start (or note a past) away time; overlapping ones are joined into one
  function start(why, from, to){ const td = today(); from = DK.test(from || '') ? from : td; to = DK.test(to || '') ? to : null;
    if(!WHY.includes(why) || from > td || diff(from, td) > 365 || (to && (to < from || to > td))) return null;
    let e = { from, to, why, ok: td }; const rest = [];
    list().forEach(x => { if(x.from <= (e.to || '9999-12-31') && (x.to || '9999-12-31') >= e.from) e = { ...e, from: x.from < e.from ? x.from : e.from, to: !x.to || !e.to ? null : x.to > e.to ? x.to : e.to }; else rest.push(x); });
    return write([...rest, e].sort((a, b) => a.from.localeCompare(b.from))); }
  // back home: `last` = the last away day (default yesterday); a pause that never covered a day goes away
  function stop(last){ const e = now(); if(!e) return null; last = last || add(today(), -1);
    return write(list().filter(x => x !== e).concat(last >= e.from ? [{ from: e.from, to: last, why: e.why }] : []).sort((a, b) => a.from.localeCompare(b.from))); }
  const patch = o => { const e = now(); return e ? write(list().map(x => x === e ? { ...x, ...o } : x)) : null; };
  const still = () => patch({ ok: today(), auto: 0 });
  const remove = from => write(list().filter(x => x.from !== from));

  // 21 days in a row with nothing recorded: on by itself, from the first empty day (never from the last workout: food logged after it was real).
  // Not again for the same days once it was undone → { from, days, undo } | null
  function auto(){ const U = UP(); if(!U || now()) return null; const n = U.silent(); if(!(n >= U.GONE)) return null; const td = today(), from = add(td, -Math.min(n, 365)), key = 'awayauto:' + from;
    if((((P() || {}).checkins || {}).off || {})[key]) return null; const u = write([...list(), { from, to: null, why: 'break', ok: td, auto: 1 }]); return u ? { from, days: n, undo: () => { u(); noted(key); } } : null; }

  // ---------- one day read against the routine: 'g' kept, 'b' broken, null nothing to judge ----------
  const S = () => typeof sessions !== 'undefined' && Array.isArray(sessions) ? sessions : [];
  const READ = {
    gym(d, X){ if(X.trained.has(d)) return 'g'; const o = typeof days !== 'undefined' && days ? days[d] : null;
      if(o) return o.type === 'gym' || o.skipped ? 'b' : null; const p = typeof planFor === 'function' ? planFor(d) : null; return p && p.type === 'gym' ? 'b' : null; },
    supp(d){ if(typeof supps === 'undefined' || !Array.isArray(supps) || typeof suppDueOn !== 'function') return null;
      const due = supps.filter(s => { const b = suppBorn(s); return (!b || b <= d) && suppDueOn(s, d); }); if(!due.length) return null;
      const n = due.filter(s => (((suppLog[d] || {}).takes || {})[s.id] || []).length).length; return n >= due.length / 2 ? 'g' : 'b'; },
    food(d){ if(typeof AthleteState === 'undefined' || !AthleteState.dayStatus) return null; const st = AthleteState.dayStatus(d); return st === 'full' || st === 'ok' ? 'g' : 'b'; },
  };
  const ctx = () => ({ trained: new Set(S().map(s => s && s.date)) });
  // what this person normally keeps up, from the 28 days at home before `before`: kept on 60 %+ of the days it was due, and often enough to be a habit
  function habits(before, X){ const n = { gym: [0, 0], supp: [0, 0], food: [0, 0] };
    for(let d = add(before, -1), i = 0, k = 0; k < 28 && i < 90; d = add(d, -1), i++){ if(isOff(d)) continue; k++;
      for(const h in READ){ const r = READ[h](d, X); if(r){ n[h][1]++; if(r === 'g') n[h][0]++; } } }
    return Object.keys(n).filter(h => n[h][0] >= (h === 'gym' ? 4 : 8) && n[h][0] >= n[h][1] * .6); }
  const readDay = (d, use, X) => { const o = { g: [], b: [] }; use.forEach(h => { const r = READ[h](d, X); if(r) o[r].push(h); }); return o; };
  function run(use, X){ const td = today(), bad = []; let from = null;
    for(let i = 1; i <= SCAN; i++){ const d = add(td, -i); if(isOff(d)) return { bad, from }; const o = readDay(d, use, X);
      if(!o.g.length && !o.b.length) continue;
      if(o.b.length && o.b.length >= o.g.length){ bad.push(o.b); from = d; } else return { bad, from }; }
    return { bad: [], from: null }; }   // three weeks without an answer: that is the new normal, never ask about it
  // the usual routine broken → { from, quiet } | null. The habits are first read before a week ago AND before the whole look-back: after 10+ days
  // away the empty days would otherwise hide the very habits that were broken (owner, 31 Dec 2026: "the coaches never asked me")
  function broken(X){ const td = today();
    let use = [...new Set([...habits(add(td, -7), X), ...habits(add(td, -SCAN), X)])], r = run(use, X); if(!r.from) return null;
    use = habits(r.from, X); r = run(use, X); if(!r.from || r.bad.length < 2) return null;   // judged again with the days before it all began
    const quiet = [...new Set(r.bad.flat())]; if(quiet.length < 2 && !(use.length === 1 && use[0] === 'gym')) return null;
    return { from: r.from, quiet }; }
  function suspect(){ const td = today(), X = ctx(); if(now() || X.trained.has(td)) return null;
    const U = UP(), r = broken(X) || (U && U.unusual()); if(!r) return null;
    // the two readings can start a day or two apart: an answer already given for the same time away keeps its key, so it is never asked twice
    const old = Object.keys(((P() || {}).checkins || {}).off || {}).find(k => k.startsWith('away:') && !isOff(k.slice(5)) && Math.abs(diff(k.slice(5), r.from)) <= 3);
    return { key: old || 'away:' + r.from, from: r.from, days: diff(r.from, td), quiet: r.quiet }; }
  function review(){ const e = now(); if(!e) return null; const at = e.ok && e.ok > e.from ? e.ok : e.from, td = today(); return diff(at, td) >= REVIEW ? { key: 'awayrev:' + td, from: e.from, days: diff(e.from, td) } : null; }
  // the first full normal day after it was turned on or last confirmed (days before that were known when they said "away"): trained (when training is a habit) with nothing broken, and two things kept when there are two
  function home(){ const e = now(); if(!e) return null; const X = ctx(), td = today();
    if(e.auto && UP()){ for(let d = e.ok && e.ok > e.from ? e.ok : e.from; d <= td; d = add(d, 1)) if(UP().used(d)) return { key: 'awayhome:' + d, from: e.from, days: diff(e.from, td), last: add(d, -1), any: 1 }; return null; }   // turned on by the app: the first thing recorded again is enough to ask
    const use = habits(e.from, X); if(!use.length) return null;
    const after = [e.from, e.keep || '', e.ok || ''].sort().pop();
    for(let d = add(after, 1); d < td; d = add(d, 1)){ const o = readDay(d, use, X); if(o.b.length || o.g.length < Math.min(2, use.length) || (use.includes('gym') && !o.g.includes('gym'))) continue;
      return { key: 'awayhome:' + d, from: e.from, days: diff(e.from, td), last: add(d, -1) }; }   // last = the last day away
    return null; }

  // ---------- for the coaches ----------
  // the day they said they are back, from what they told a coach during (or up to 2 weeks before) this time away ("back on 7 January"): 'YYYY-MM-DD' | null.
  // Read only, from the coaches' notes; the record itself keeps no end date (only the user ends Away Mode)
  const MON = ['jan|ιαν', 'feb|φεβ', 'mar|μαρ', 'apr|απρ', 'may|μαι', 'jun|ιουν', 'jul|ιουλ', 'aug|αυγ', 'sep|σεπ', 'oct|οκτ', 'nov|νοε', 'dec|δεκ'];
  const BACK = /\b(back|home|return(s|ing)?|until|till|to)\b|[-–]|επιστρ|γυρ[ιν]|πισω|μεχρι|εωσ|ωσ /;
  function dayIn(s, from){ const fix = (d, m, y) => { let k = null; for(const yy of y ? [y] : [+from.slice(0, 4), +from.slice(0, 4) + 1]){ const z = `${yy}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; if(z >= from && !isNaN(ms(z)) && new Date(ms(z)).getUTCDate() === +d){ k = z; break; } } return k; };
    const out = [], w = MON.map((r, i) => [new RegExp('^(' + r + ')'), i + 1]), mon = x => (w.find(([r]) => r.test(x)) || [])[1];
    for(const m of s.matchAll(/(\d{4})-(\d{2})-(\d{2})/g)) out.push([m.index, fix(+m[3], +m[2], +m[1])]);
    for(const m of s.matchAll(/(\d{1,2})(?:st|nd|rd|th|η|ησ)?\s+(?:of\s+)?([a-zα-ω]{3,})/g)) if(mon(m[2])) out.push([m.index, fix(+m[1], mon(m[2]))]);
    for(const m of s.matchAll(/([a-zα-ω]{3,})\s+(\d{1,2})(?:st|nd|rd|th)?\b(?!:)/g)) if(mon(m[1])) out.push([m.index, fix(+m[2], mon(m[1]))]);
    const l = out.filter(x => x[1]).sort((a, b) => a[0] - b[0]); return l.length ? l[l.length - 1][1] : null; }   // "from 20 December to 7 January": the last one
  function backOn(){ const e = now(); if(!e || typeof AthleteMemory === 'undefined' || !AthleteMemory.list) return null; const td = today(), lo = add(e.from, -14); let best = null;
    try{ AthleteMemory.list().forEach(x => { const s = String(x && x.text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ'); if(!BACK.test(s) || !/trip|travel|\baway\b|\bback (on|in|home|by|from|to|at)\b|\bhome\b|holiday|vacation|\breturn|ταξιδ|λειπ|διακοπ|γυρ|επιστρ|πισω/.test(s) || /injury|reported/.test(x.kind || '')) return;   // never an injury note ("my back")
      const said = x.at ? new Date(x.at).toLocaleDateString('en-CA') : x.day || td; if(said < lo) return; const d = dayIn(s, e.from); if(d && d > td && diff(td, d) <= 120 && (!best || said >= best.said)) best = { d, said }; }); }catch(err){ return null; }
    return best && best.d; }
  // they told a coach about a trip that is going on, but Away Mode is off: the plan may not apply (owner, 1 Jan 2027). '' when it is on or nothing was said
  function told(){ if(now() || typeof AthleteMemory === 'undefined' || !AthleteMemory.list) return ''; const td = today(); let x = null; try{ x = AthleteMemory.list().find(n => { if(n.kind !== 'context') return false; const s = String(n.text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ');
      if(!/\btrip\b|travel|\baway\b|holiday|vacation|ταξιδ|λειπ|διακοπ/.test(s)) return false; const from = n.at ? new Date(n.at).toLocaleDateString('en-CA') : td, d = BACK.test(s) ? dayIn(s, add(from, -14)) : null; return !d || d > td; }); }catch(e){}
    return x ? ' They told a coach about a trip (in their notes below) but Away Mode is off: if it covers today, the week plan does not apply, so do not push it; show that you know about the trip, and if it is not clear whether they are away right now, ask once.' : ''; }
  // the Gym Coach's opening words while away (no AI): he knows it before they say anything (owner, 1 Jan 2027). '' = the usual opening
  const paused = () => { const e = now(); return e && e.why !== 'break' ? e : null; };   // travelling or sick: the week plan does not apply now
  function hello(){ const e = now(); if(!e || e.why === 'break') return ''; if(e.why === 'sick') return T_('coachGymSick'); const b = backOn();
    return T_('coachGymAway', { b: b ? T_('coachAwayBack', { d: new Date(b + 'T12:00:00').toLocaleDateString(typeof lang !== 'undefined' && lang === 'el' ? 'el-GR' : 'en-GB', { day: 'numeric', month: 'long' }) }) : '' }); }
  function aiLine(){ const e = now(), td = today(), W = { travel: 'travelling', sick: 'sick', break: 'on a long break from the app' };
    const bk = backOn();
    if(e) return ` Away Mode is on: they are ${W[e.why]} since ${e.from}. Their normal routine is paused: missed workouts, supplements and food logs in this time are not a habit and not a failure, so do not count them, mention them as misses or push the plan.${bk ? ` They told you they are back on ${bk}.` : ''} ${e.why === 'break' ? '' : `THE WEEK PLAN DOES NOT APPLY until they are home: there is no session today or tomorrow, so never say "tomorrow's session", "go ahead and train" or "ready for your next workout"; talk about the first workout back${bk ? ` (from ${bk})` : ''} instead. Say it yourself, do not wait to be asked: the first time in this chat that training, progress, recovery or the plan comes up, show in a few words that you know they are ${W[e.why]}${bk ? ' and when they are back' : ''}, then fit the whole answer to it; after that only when it matters. `}${e.why === 'sick' ? 'Rest first; no hard training until they feel well.' : 'If they ask: short hotel or bodyweight workouts and simple eating-out choices.'}`;
    const l = list().filter(x => x.to && diff(x.to, td) <= 14).pop();
    return told() + (l ? ` They were ${W[l.why]} from ${l.from} to ${l.to} (Away Mode): missed days in that time say nothing about their habits; ease them back in.` : ''); }

  // ---------- the window (#ovAway) and the notification ----------
  // short = no weekday, for the note: some browsers write "Mon, 21 Dec", which pushed it onto one more line
  const D = (d, short) => new Date(d + 'T12:00:00').toLocaleDateString(typeof lang !== 'undefined' && lang === 'el' ? 'el-GR' : 'en-GB', { ...(short ? {} : { weekday: 'short' }), day: 'numeric', month: 'short' });
  const say = (msg, undo) => toast(msg, undo ? T_('undo') : undefined, undo || undefined, 'calendar');
  let W = { why: 'travel', ask: null };
  function draw(){ const box = $('awayBody'), ft = $('awayFt'); if(!box) return; const e = now(), td = today(), rv = review(), past = list().filter(x => x.to).slice(-3).reverse();
    const pastH = past.length ? `<h3 class="sect">${esc(T_('awPast'))}</h3>` + past.map(x => `<div class="apro awrow"><span>${esc(T_('awWhy_' + x.why))}</span><b>${esc(x.from === x.to ? D(x.from) : D(x.from) + ' – ' + D(x.to))}</b><button type="button" class="btn small" data-awrm="${x.from}">${esc(T_('awRemove'))}</button></div>`).join('') : '';
    if(e){ box.innerHTML = `<p class="awlead">${esc(rv ? T_('awReviewQ', { n: rv.days }) : T_('awOnQ', { d: D(e.from) }))}</p><p class="hint">${esc(T_('awOnSub'))}</p>` + pastH;
      ft.innerHTML = (rv ? `<button type="button" class="btn" data-aw="still">${esc(T_('awStill'))}</button>` : '') + `<button type="button" class="btn primary" data-aw="stop">${esc(T_('awBack'))}</button>`; }
    else { const a = W.ask; box.innerHTML = `<p class="awlead">${esc(a ? T_('awAskQ', { n: a.days }) : T_('awStartQ'))}</p>`
        + `<div class="seg" role="radiogroup" aria-label="${esc(T_('awWhyL'))}">${WHY.map(k => `<button type="button" role="radio" data-awwhy="${k}" aria-checked="${W.why === k}" class="${W.why === k ? 'on' : ''}">${esc(T_('awWhy_' + k))}</button>`).join('')}</div>`
        + `<label for="awFrom">${esc(T_('awFrom'))}</label><input id="awFrom" type="date" max="${td}" min="${add(td, -365)}" value="${a ? a.from : td}">`
        + `<label for="awTo">${esc(T_('awTo'))}</label><input id="awTo" type="date" max="${td}" value="">`
        + `<p class="hint">${esc(T_('awSub'))}</p>` + pastH;
      ft.innerHTML = (a ? `<button type="button" class="btn" data-aw="break">${esc(T_('awBreak'))}</button>` : '') + `<button type="button" class="btn primary" data-aw="start">${esc(T_('awStart'))}</button>`; } }
  function openWin(ask){ W = { why: 'travel', ask: ask === undefined ? suspect() : ask }; draw(); $('toast').classList.remove('show'); open('ovAway'); }
  // the slim sky-blue note with a plane (owner 31 Dec 2026) at the top of every page while Away Mode is on (owner 27–28 Dec 2026); Disable = I'm Back, with Undo.
  // Gym Buddy home: in #gBanner (renderGym); every other page: its .awslot, filled by paint() (renderAll and route)
  function banner(){ const e = now(); return e ? `<div class="alert slim awban">${svgIcon('plane', 24, 2)}<span><b>${esc(T_('awOnT'))}</b><small>${esc(T_('awOnS', { d: D(e.from, 1) }))}</small></span><button type="button" class="alpill" data-awoff>${esc(T_('awOff'))}</button></div>` : ''; }
  function paint(){ const h = banner(); document.querySelectorAll('.awslot').forEach(el => setHTML(el, h)); }
  const noted = k => { try{ if(typeof AthleteCheckins !== 'undefined' && k) AthleteCheckins.dismiss(k, true); }catch(e){} };
  // the answers, shared by the window and the Gym Coach's card → { text, undo } | null
  function answer(k, o){ o = o || {};
    if(k === 'break'){ const a = o.ask || suspect(); if(a) noted(a.key); return { text: T_('awBreakDone') }; }
    const u = k === 'start' ? start(o.why, o.from, o.to) : k === 'stop' ? stop(o.last) : k === 'still' ? still() : null; if(!u) return null;
    return { text: T_(k === 'start' ? (now() ? 'awStartDone' : 'awPastDone') : k === 'stop' ? 'awStopDone' : 'awStillDone'), undo: u }; }
  // in the app only (no phone notification: the app has no server that could send one while it is closed). Once a day, up to 3 days for the same time
  // away; the "!" on the Gym Coach and his card in the chat stay as well. → true when it spoke, so the streak message waits for the next opening
  let AUTO = null;   // turned on by itself but not said yet (a window or a workout was open)
  function notify(){ if(typeof ui === 'undefined' || !ui.setupDone) return false; AUTO = auto() || AUTO;
    if(document.visibilityState === 'hidden' || document.querySelector('.overlay.open') || (typeof active !== 'undefined' && active)) return false;
    if(AUTO){ const a = AUTO; AUTO = null; if(now()){ toast(T_('awAutoDone', { n: a.days }), T_('undo'), a.undo, 'coach'); return true; } }
    const h = home(), a = h || suspect() || review(); if(!a) return false; const td = today(), off = ((P() || {}).checkins || {}).off || {}; if(off[a.key]) return false;
    const m = ui.awayT && typeof ui.awayT === 'object' ? ui.awayT : {}, key = h ? 'home:' + a.from : a.key.startsWith('awayrev') ? 'rev:' + a.from : a.key, n = m.k === key ? +m.n || 0 : 0; if(m.d === td || n >= 3) return false;
    ui.awayT = { k: key, d: td, n: n + 1 }; saveUI();
    if(h){ toast(T_(h.any ? 'awHomeAnyQ' : 'awHomeQ'), T_('awBack'), () => { const r = answer('stop', { last: h.last }); if(r) say(r.text, r.undo); }, 'coach'); return true; }
    toast(T_(now() ? 'awNoteRev' : 'awNote', { n: a.days }), T_(now() ? 'awNoteRevB' : 'awNoteB'), () => openWin(now() ? null : a), 'coach'); return true; }

  if(typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-away],[data-awoff],#ovAway [data-aw],#ovAway [data-awwhy],#ovAway [data-awrm]'); if(!el) return;
    Phone.haptic(); const d = el.dataset;
    if(d.awoff !== undefined){ const r = answer('stop'); if(r) say(r.text, r.undo); return; }
    if(d.away !== undefined) return openWin();
    if(d.awwhy){ W.why = d.awwhy; el.parentElement.querySelectorAll('button').forEach(b => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }); return; }
    if(d.awrm){ const u = remove(d.awrm); draw(); if(u) say(T_('awRemoved'), () => { u(); draw(); }); return; }
    const r = answer(d.aw, { ask: W.ask, why: W.why, from: d.aw === 'start' ? $('awFrom').value : null, to: d.aw === 'start' ? $('awTo').value : null });
    if(!r) return toast(T_('awBad'), undefined, undefined, 'date');
    close('ovAway'); say(r.text, r.undo); });

  return { backOn, hello, paused, list, isOff, now, count, reach, lastTrip, weight, auto, start, stop, still, remove, suspect, review, home, aiLine, answer, openWin, banner, paint, notify, day: D };
})();
