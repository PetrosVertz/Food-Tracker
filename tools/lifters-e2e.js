#!/usr/bin/env node
// Simulated lifters on the real app (Engines 1.0 fix 22): nine lifters with a hidden true strength train for 16-24 weeks and do exactly what the
// app suggests. What they can lift decides the reps, so advice that is too heavy, too light, or a card that says something false shows up as a number.
// Run: node tools/lifters-e2e.js [--root PATH] [--seed N] [--json]     (exit 1 = a limit was broken; also in check.js --boot)
//
// Counted per lifter: fits (the suggested weight fits the reps asked for), missed (an increase whose bottom reps could not be done), stuck
// ("hasn't moved" cards), lighter ("a lighter week" cards), kept (increases the app wrote down to learn from). The limits below come from the
// runs that closed the Engines 1.0 work (seeds 101-606; 1 false "lighter week" card in 48 healthy runs); a change that breaks one made the advice
// worse for that lifter: look before moving it. The same seed always gives the same answer. An older copy of the app (--root) can be measured too.
const fs = require('fs'), path = require('path'), http = require('http');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const root = path.resolve(arg('--root') || path.join(__dirname, '..')), seed0 = +arg('--seed') || 101, asJson = process.argv.includes('--json');
let pw; try{ pw = require('playwright'); }catch(e){ console.log('skip: no Playwright'); process.exit(process.argv.includes('--strict') ? 1 : 0); }

// days: [exercise, first weight, sets, reps]; gain(w) = true strength gained in week w; deload = every n-th week the lifter goes light on their own
const UP = [['bench', 85, 4, '6-10'], ['bb_row', 75, 4, '8-12']], LOW = [['squat', 115, 4, '6-10'], ['rdl', 105, 3, '8-12']], MID = { bench: 108, bb_row: 98, squat: 145, rdl: 135 };
const AUP = [['bench', 122.5, 4, '5-8'], ['bb_row', 100, 4, '8-12'], ['ohp', 70, 3, '6-10']], ALOW = [['squat', 160, 4, '5-8'], ['rdl', 140, 3, '6-10']], ADV = { bench: 150, bb_row: 130, ohp: 92, squat: 198, rdl: 180 };
const BLOCK = ['8-12', '5-8', '3-5'];
const LIFTERS = {
  'beginner woman': { sex: 'f', bw: 60, exp: 'new', weeks: 16, dow: [0, 2, 4], gain: { a: .022, q: .93 }, lifts: { squat: 42, bench: 26, bb_row: 28, ohp: 19, lateral_db: 5.6, db_curl: 8.2, rdl: 45 },
    days: [[['squat', 30, 3, '8-12'], ['bench', 20, 3, '8-12'], ['bb_row', 20, 3, '8-12'], ['lateral_db', 4, 3, '10-15']], [['rdl', 30, 3, '8-12'], ['ohp', 15, 3, '8-12'], ['bb_row', 20, 3, '8-12'], ['db_curl', 6, 3, '8-12']]], max: { fits: 90, missed: 3, stuck: 1, lighter: 0, kept: 1 } },
  'beginner man': { sex: 'm', bw: 75, exp: 'new', weeks: 16, dow: [0, 2, 4], gain: { a: .025, q: .93 }, lifts: { squat: 78, bench: 55, bb_row: 52, ohp: 36, lateral_db: 9.5, db_curl: 14, rdl: 85 },
    days: [[['squat', 50, 3, '8-12'], ['bench', 40, 3, '8-12'], ['bb_row', 40, 3, '8-12'], ['lateral_db', 6, 3, '10-15']], [['rdl', 60, 3, '8-12'], ['ohp', 25, 3, '8-12'], ['bb_row', 40, 3, '8-12'], ['db_curl', 10, 3, '8-12']]], max: { fits: 90, missed: 3, stuck: 1, lighter: 0, kept: 10 } },
  'intermediate': { bw: 82, exp: 'some', weeks: 20, dow: [0, 1, 3, 4], gain: { a: .004 }, lifts: { bench: 108, bb_row: 98, ohp: 68, db_curl: 24, squat: 145, rdl: 135, leg_ext: 90, lateral_db: 16 },
    days: [[['bench', 85, 4, '6-10'], ['bb_row', 75, 4, '8-12'], ['ohp', 50, 3, '8-12'], ['db_curl', 16, 3, '8-12']], [['squat', 115, 4, '6-10'], ['rdl', 105, 3, '8-12'], ['leg_ext', 65, 3, '10-15'], ['lateral_db', 10, 3, '12-15']]], max: { fits: 90, missed: 3, stuck: 4, lighter: 0, kept: 1 } },
  'advanced, light week every 4th': { bw: 90, exp: 'years', weeks: 24, dow: [0, 1, 3, 4], gain: { a: .0015 }, deload: 4, rir: true, lifts: ADV, days: [AUP, ALOW], max: { fits: 95, missed: 1, stuck: 6, lighter: 0 } },
  'advanced': { bw: 90, exp: 'years', weeks: 24, dow: [0, 1, 3, 4], gain: { a: .0015 }, rir: true, lifts: ADV, days: [AUP, ALOW], max: { fits: 95, missed: 1, stuck: 6, lighter: 0 } },
  'advanced, blocks of 8-12, 5-8, 3-5': { bw: 90, exp: 'years', weeks: 24, dow: [0, 1, 3, 4], gain: { a: .0015 }, rir: true, lifts: { bench: 150, squat: 198, rdl: 180, bb_row: 130 },
    days: [[['bench', 107.5, 4, BLOCK], ['bb_row', 92.5, 4, '8-12']], [['squat', 140, 4, BLOCK], ['rdl', 130, 3, '8-12']]], max: { fits: 95, missed: 1, stuck: 6, lighter: 0 } },
  'worn out (3 bad weeks at the end)': { bw: 82, exp: 'some', weeks: 16, dow: [0, 1, 3, 4], gain: { a: .004, from: 13, b: -.03 }, lifts: MID, days: [UP, LOW], max: { fits: 95, missed: 1, stuck: 4 }, min: { lighter: 1 } },
  'in a cut, strength held': { bw: 82, exp: 'some', goal: 'cut', weeks: 16, dow: [0, 1, 3, 4], gain: { a: 0 }, lifts: MID, days: [UP, LOW], max: { fits: 95, missed: 1, stuck: 0, lighter: 0 } },
  'truly stuck for 14 weeks': { bw: 82, exp: 'some', weeks: 24, dow: [0, 1, 3, 4], gain: { a: .005, from: 10, b: 0 }, lifts: MID, days: [UP, LOW], max: { fits: 95, missed: 1, lighter: 0 }, min: { stuck: 1 } },
};

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const serve = () => new Promise(res => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); });

// runs inside the page: the clock can be moved (at), then one lifter's whole history is lived through
const inPage = () => {
  const RD = Date; let off = 0; const at = ms => { off = RD.now() - ms; }; window.Date = class extends RD{ constructor(...a){ a.length ? super(...a) : super(RD.now() - off); } static now(){ return RD.now() - off; } };
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.LIVE = o => { const R = rng(o.seed), bell = () => { let u = 0; for(let i = 0; i < 6; i++) u += R(); return (u - 3) / Math.sqrt(.5); }, T0 = RD.now(), dayBack = k => { const d = new RD(T0); d.setDate(d.getDate() - k); return d; };
    // a clean phone for this lifter
    sessions.length = 0; saveG('ses'); Object.keys(profile).forEach(k => delete profile[k]); Object.assign(profile, { sex: o.sex || 'm', age: 28, height: 178, expSelf: o.exp }); saveProfile();
    Object.keys(weights).forEach(k => delete weights[k]); for(let k = 0; k < 30; k++) weights[dayBack(k * 7).toLocaleDateString('en-CA')] = o.bw; Store.save('weights', weights);
    targets = { goal: o.goal || 'recomp', bw: o.bw, gym: { k: 2300, p: 180, c: 220, f: 70 }, rest: { k: 2100, p: 180, c: 170, f: 70 } }; Store.save('targets', targets);
    tpls.length = 0; o.days.forEach((d, i) => tpls.push({ id: 't' + i, name: 'W' + i, type: 'full', exercises: d.map(([id, , n, r]) => ({ exId: id, sets: n, reps: Array.isArray(r) ? r[0] : r, rest: 120 })) })); saveG('tpl');
    if(typeof AthleteScore !== 'undefined' && Store.big) Store.big.put('score:w', []);
    const one = { ...o.lifts }, st = { n: 0, heavy: 0, light: 0, inc: 0, missed: 0, stuck: 0, lighter: 0, seen: {}, why: [] }; let c = 0;
    for(let w = 0; w < o.weeks; w++) for(const d of o.dow){ const day = dayBack((o.weeks - 1 - w) * 7 + (6 - d)); day.setHours(18, 0, 0, 0); at(+day);
      const plan = o.days[c++ % o.days.length], easy = o.deload && w % o.deload === o.deload - 1, form = .985 + .012 * bell(), exs = [];
      for(const [id, first, n0, rg] of plan){ const reps = Array.isArray(rg) ? rg[Math.floor(w / 4) % rg.length] : rg, [lo, hi] = repRange(reps); let p = null; try{ p = suggestFor(id, reps); }catch(e){ st.err = e.message; }
        let kg = p && !p.first && +p.w > 0 ? +p.w : first; if(easy) kg = r25(kg * .85, exById(id).e);
        const can = i => { const e = one[id] * form * (1 - .025 * i); let r = 0; while(r < 30 && kg * (1 + (r + 1) / 30) <= e + 1e-6) r++; return r; }, c0 = can(0), ask = p && +p.r > hi ? +p.r : hi;   // ask: extra reps on purpose before a big jump
        if(!easy && p && !p.first && w >= 2){ st.n++; if(c0 < lo - 1){ st.heavy++; st.why.push(`w${w} ${id} ${kg}x${reps}: can ${c0} (${p.act})`); } else if(c0 > ask + 3){ st.light++; st.why.push(`w${w} ${id} ${kg}x${reps}: can ${c0} (${p.act})`); }
          if(p.act === 'increase'){ st.inc++; if(c0 < lo) st.missed++; } }
        const sets = []; for(let i = 0; i < (easy ? Math.max(1, Math.round(n0 / 2)) : n0); i++){ const m = can(i); if(m < 1) continue; const r = easy ? Math.min(lo, m) : Math.min(ask, m); sets.push({ type: 'N', w: String(kg), r: String(r), done: true, ...(o.rir ? { rir: Math.min(4, m - r) } : {}) }); }
        if(sets.length) exs.push({ exId: id, reps, rest: 120, sets }); }
      const s = { id: 's' + w + '_' + d, date: day.toLocaleDateString('en-CA'), start: day.toISOString(), end: new RD(+day + 36e5).toISOString(), mins: 60, vol: 1, name: 'W', type: 'full', tplId: 't' + ((c - 1) % o.days.length), prs: [], exercises: exs }; sessions.push(s);
      const g = o.gain, up = g.from != null && w >= g.from ? g.b : g.a * (g.q ? Math.pow(g.q, w) : 1); Object.keys(one).forEach(id => { one[id] *= 1 + up / o.dow.length; });
      if(typeof AthleteScore !== 'undefined'){ at(+day + 37e5); try{ AthleteScore.afterWorkout(s); }catch(e){ st.err = e.message; } }
      if(w >= 4 && AthleteCheckins._rule){ const nx = new RD(+day); nx.setDate(nx.getDate() + 1); nx.setHours(12, 0, 0, 0); at(+nx); RecoveryPlus.invalidate(); AthleteState._clear();   // the next noon: would one of the two cards show?
        ['stuck', 'lighter'].forEach(k => { let card = null; try{ card = AthleteCheckins._rule(k).test('gym'); }catch(e){ st.err = e.message; } if(card && !st.seen[card.key]){ st.seen[card.key] = 1; st[k]++; } }); } }
    at(T0); RecoveryPlus.invalidate(); AthleteState._clear();
    let kept = 0; try{ kept = AthleteScore._list().filter(x => x.act === 'increase').length; }catch(e){}
    return { n: st.n, fits: Math.round((st.n - st.heavy - st.light) / Math.max(1, st.n) * 1000) / 10, heavy: st.heavy, light: st.light, inc: st.inc, missed: st.missed, stuck: st.stuck, lighter: st.lighter, kept, err: st.err || '', why: st.why.slice(0, 4) }; };
};

(async () => {
  const srv = await serve(), port = srv.address().port, browser = await pw.chromium.launch(), jobs = Object.entries(LIFTERS), out = {}, errs = [];
  const work = async () => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.route(u => u.hostname !== 'localhost', r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://localhost:${port}/manifest.webmanifest`);
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() })); }); await p.goto(`http://localhost:${port}/?r=1`); await p.waitForTimeout(500); await p.evaluate(inPage);
    while(jobs.length){ const [k, o] = jobs.shift(); const { max, min, ...lifter } = o; out[k] = await p.evaluate(x => { try{ return LIVE(x); }catch(e){ return { err: e.message }; } }, { ...lifter, seed: seed0 }); } await ctx.close(); };
  await Promise.all([work(), work(), work()]); await browser.close(); srv.close();
  if(asJson){ console.log(JSON.stringify(out)); return; }
  let bad = 0; const ok = (c, m) => { if(!c) bad++; console.log((c ? 'ok    ' : 'FAIL  ') + m); };
  Object.entries(LIFTERS).forEach(([k, { max = {}, min = {} }]) => { const r = out[k]; if(!r || r.err || !(r.n > 20)) return ok(false, `${k}: did not run (${r && r.err || (r && r.n) || 'nothing'})`);
    const no = []; if(r.fits < max.fits) no.push(`only ${r.fits}% fit, limit ${max.fits}% (${r.why.join('; ')})`); if(r.missed > max.missed) no.push(`${r.missed} increases missed, limit ${max.missed}`);
    ['stuck', 'lighter'].forEach(q => { if(max[q] != null && r[q] > max[q]) no.push(`${r[q]} "${q}" cards, limit ${max[q]}`); if(min[q] && r[q] < min[q]) no.push(`no "${q}" card, and this lifter needs one`); }); if(max.kept && r.kept < Math.min(max.kept, r.inc)) no.push(`only ${r.kept} increases written down to learn from`);
    ok(!no.length, `${k}: ${no.length ? no.join(' · ') : `${r.fits}% of ${r.n} weights fit, ${r.missed} of ${r.inc} increases missed, ${r.stuck} "stuck" and ${r.lighter} "lighter week" cards, ${r.kept} increases learned from`}`); });
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  console.log(bad ? `${bad} check(s) failed` : 'All checks passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL  crashed: ' + e.message); process.exit(1); });
