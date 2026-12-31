#!/usr/bin/env node
// Owner 17 Dec (#1 #2): supplements on My Food Log as grey reminder cards with Add (never in any macro), and the Full Breakdown box with a !
// that says which supplement changes what (creatine: +500 ml water, carbs + protein to have with it). Run: node tools/supp-log-e2e.js
// Week Planner pills, Start Workout pill clear of the grid. Streak bubble → history with a calendar. My Food Log: pinned top, slim Gym Day line.
const path = require('path'), fs = require('fs'), http = require('http');
const root = path.resolve(__dirname, '..');
let pass = 0, fails = 0;
const must = (c, m) => { if(c){ pass++; console.log('ok    ' + m); } else { fails++; console.log('FAIL  ' + m); } };
function serve(){ const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  return new Promise(res => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
    if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); }); }
// sample data: foods of each kind, recipes, a month of logs, supplements, fridge, a shopping list, saved workouts, a plan, 8 weeks of sessions
function seed(){ const dk = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA'); };
  const F = [['f1', 'Chicken breast', 'meat', 110, 23, 0, 1.5], ['f2', 'Rice', 'rice', 350, 7, 78, 1], ['f3', 'Greek yoghurt', 'dairy', 73, 10, 3, 2], ['f4', 'Olive oil', 'oils', 884, 0, 0, 100],
    ['f5', 'Eggs', 'eggs', 143, 13, 1, 10], ['f6', 'Pasta', 'pasta', 360, 12, 72, 1.5], ['f7', 'Almonds', 'nuts', 579, 21, 22, 50], ['f8', 'Broccoli', 'veg', 34, 2.8, 7, .4]]
    .map(([id, name, cat, kcal, protein, carbs, fat], i) => ({ id, name, cat, kcal, protein, carbs, fat, unit: 'g', createdAt: dk(-20 + i) + 'T10:00:00Z', updatedAt: dk(-2) }));
  const ref = f => ({ type: 'my', id: f.id, name: f.name, unit: 'g', per: { kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat } });
  const log = {}; log[dk(0)] = []; for(let i = 0; i < 3; i++) log[dk(0)].push({ id: 'l' + i, time: '12:00', kind: 'meal', refId: 'm2', name: 'Protein toast', amt: 300, unit: 'g', kcal: 500, p: 40, c: 50, f: 10 });
  const ses = []; for(let i = 1; i < 56; i += 3){ const d = dk(-i); ses.push({ id: 's' + i, date: d, start: d + 'T18:00:00.000Z', vol: 4000 + i * 10, prs: [], exercises: [{ exId: 'bench', sets: [{ w: 80, r: 5, done: true }] }, { exId: 'squat', sets: [{ w: 100, r: 5, done: true }] }] }); }
  const plan = {}; [1, 2, 4, 5].forEach(d => { plan[d] = { tpl: 't1' }; }); [3, 6, 0].forEach(d => { plan[d] = { tpl: 'rest' }; });
  return { 'ft.foods.v1': F, 'ft.meals.v1': [{ id: 'm1', name: 'Chicken & rice', ingredients: [{ ref: ref(F[0]), grams: 200 }, { ref: ref(F[1]), grams: 100 }] }, { id: 'm2', name: 'Protein toast', quick: true, cookedWeight: 300, ingredients: [{ ref: ref(F[5]), grams: 300 }] }], 'ft.log.v1': log,
    'ft.supps.v1': [{ id: 's1', name: 'Creatine', dose: 5, unit: 'g', often: 'daily', times: ['any'] }], 'ft.supplog.v1': { [dk(-1)]: { takes: { s1: ['09:00'] } }, [dk(-2)]: { takes: { s1: ['09:00'] } } },
    'ft.fridge.v1': [{ id: 'i1', foodId: 'f1', qty: 500, loc: 'fridge' }, { id: 'i2', foodId: 'f2', qty: 1000, loc: 'fridge' }], 'ft.groc.v1': [{ id: 'g1', name: 'Eggs', foodId: 'f5', count: 1, done: false }, { id: 'g2', name: 'Milk', done: true }],
    'ft.gym.tpl': [{ id: 't1', name: 'A Very Long Workout Name Here', type: 'push', exercises: [{ exId: 'bench', sets: 4 }, { exId: 'squat', sets: 3 }] }], 'ft.gym.plan': plan, 'ft.gym.sessions': ses, 'ft.profile.v1': { ach: { v: 1, got: {}, seen: 0 } } }; }   // achievements already set up: no first-run catch-up pop-up over the tiles
async function open(browser, port, o = {}){
  const p = await browser.newPage({ viewport: { width: o.w || 390, height: o.h || 844 }, reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if(m.type() === 'error' && !/fonts\.g|Failed to load resource/.test(m.text())) p.errs.push(m.text()); });
  await p.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await p.evaluate(([o, sd]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: o.lang || 'en', lastBackup: new Date().toISOString(), theme: { mode: o.light ? 'light' : 'dark' }, stk: { intro: 1, intro0: 1 } }));
    if(!o.empty) for(const [k, v] of Object.entries(sd)) localStorage.setItem(k, JSON.stringify(v)); }, [o, seed()]);
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(500);
  if(o.hash){ await p.evaluate(h => { location.hash = h; }, o.hash); await p.waitForTimeout(900); }
  return p; }
const tap = async (p, sel) => { const b = await p.$eval(sel, e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); await p.mouse.click(b.x, b.y); };
const tapC = async (p, sel) => { await p.$eval(sel, e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(150); await tap(p, sel); };   // middle of the screen: clear of the pinned Logged Foods line
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch(e) { console.log('skip: no Playwright'); process.exit(process.argv.includes('--strict') ? 1 : 0); }
  const srv = await serve(), port = srv.address().port, browser = await chromium.launch();
  try {
    const p = await open(browser, port, { hash: '#today' });
    const box = () => p.evaluate(() => { const b = document.querySelector('#suppShow .spbox'); if(!b) return null; const bd = b.querySelector('.sbbody').getBoundingClientRect();
      return { open: b.classList.contains('open'), aria: b.querySelector('[data-stog]').getAttribute('aria-expanded'), num: (b.querySelector('.sbc .rn') || b.querySelector('.sbc i')).textContent + '/' + b.querySelector('.sbrg b').lastChild.textContent.replace('/', ''), head: b.querySelector('.sbh').innerText.replace(/\s+/g, ' '),
        rows: [...b.querySelectorAll('.sbr')].map(r => r.innerText.replace(/\s+/g, ' ')), done: b.querySelectorAll('.sbr.done').length, h: Math.round(bd.height), hold: b.classList.contains('shold'),
        old: document.querySelectorAll('#suppShow .supprow, #suppShow [data-sadd]').length }; });
    let s = await p.evaluate(() => ({ kcal: dayTotals(curDay).kcal, water: Fuel.plan(todayKey()).segs.reduce((a, x) => a + x.ml, 0), waterNo: (() => { const k = supps; supps = []; const w = Fuel.plan(todayKey()).segs.reduce((a, x) => a + x.ml, 0); supps = k; return w; })() }));
    let b = await box();
    must(!!b && b.old === 0 && b.rows.length === 1 && b.rows[0] === 'Creatine 5 g', 'My Food Log: one Supplements box (no old Add cards), the row is only name + amount (no time, no note): ' + (b && b.rows[0]));
    const line = await p.evaluate(() => { const b = document.querySelector('#suppShow .sbrg b'), r = document.createRange(); r.selectNodeContents(b.lastChild); const a = b.querySelector('.sbc').getBoundingClientRect(), t = r.getBoundingClientRect(); return Math.abs((a.top + a.bottom) / 2 - (t.top + t.bottom) / 2); });
    must(line < 3, `the ring's number sits on one line (taken number and "/1" off by ${line.toFixed(1)} px)`);
    must(b && !b.open && b.aria === 'false' && b.h === 0 && b.num === '0/1' && !/Next|:/.test(b.head), `closed by default: header only, ring ${b && b.num}, no Next line ("${b && b.head}")`);
    must(Math.abs(s.water - s.waterNo - 500) <= 50, `Carb and Protein Timing: creatine adds about 500 ml to the day's water (${s.waterNo} → ${s.water})`);
    await tapC(p, '#suppShow [data-stog]'); await p.waitForTimeout(600); b = await box();
    must(b.open && b.aria === 'true' && b.h > 40 && await p.evaluate(() => ui.suppOpen === true), `tap the header: it opens (${b.h} px) and stays open on this phone`);
    await tapC(p, '#suppShow [data-stick]'); await p.waitForTimeout(150);
    const mid = await p.evaluate(() => ({ tickin: !!document.querySelector('#suppShow .sbr.tickin'), roll: (() => { const r = document.querySelectorAll('#suppShow .sbc i'); return r.length === 2 && r[0].textContent === '0' && r[1].textContent === '1' && r[1].classList.contains('up'); })(), still: document.querySelector('#suppShow .sbrg b').lastChild.textContent === '/1', anim: document.getAnimations().length }));
    await p.waitForTimeout(800);
    let a = await p.evaluate(() => ({ takes: takesOf(todayKey(), 's1').length, kcal: dayTotals(curDay).kcal, log: (dayLog[curDay] || []).length, toast: $('toast').textContent, off: document.querySelector('#suppShow .arc').getAttribute('stroke-dashoffset') }));
    b = await box();
    must(a.takes === 1 && b.done === 1 && b.num === '1/1' && +a.off < 1 && a.toast.includes('Creatine'), `tick: taken now, ring full (${b.num}, offset ${a.off}), toast "${a.toast}"`);
    must(mid.tickin && mid.roll && mid.still && mid.anim > 0, 'tick is animated: the circle fills, only the taken number rolls (0 → 1, the /1 stays still), the ring moves');
    must(a.kcal === s.kcal && a.log === 3, `a tick counts in no macro and logs no food (${a.kcal} kcal, ${a.log} foods)`);
    await p.evaluate(() => { const b = document.querySelector('#toast button'); if(b) b.click(); }); await p.waitForTimeout(300);
    a = await p.evaluate(() => ({ takes: takesOf(todayKey(), 's1').length })); b = await box();
    must(a.takes === 0 && b.done === 0 && b.num === '0/1', 'Undo: the take is gone, the circle is empty again');
    await tapC(p, '#suppShow [data-stick]'); await p.waitForTimeout(300); await tapC(p, '#suppShow [data-stick]'); await p.waitForTimeout(300);
    a = await p.evaluate(() => ({ takes: takesOf(todayKey(), 's1').length, toast: $('toast').textContent })); b = await box();
    must(a.takes === 0 && b.done === 0 && /not taken/.test(a.toast), `tick a ticked one: not taken today ("${a.toast}")`);
    await tapC(p, '#suppShow [data-stog]'); await p.waitForTimeout(600); b = await box();
    must(!b.open && b.h === 0, 'tap the header again: it closes');
    // no foods yet → no box, the dotted No Logged Foods box; the first food → the box pops in after the food lands
    a = await p.evaluate(() => { dayLog[curDay] = []; renderToday(); return { box: !!document.querySelector('#suppShow .spbox'), dotted: !!document.querySelector('#dLog .nologbox') }; });
    must(!a.box && a.dotted, 'no foods logged: no Supplements box, the dotted box shows');
    a = await p.evaluate(() => { const k = supps, L = dayLog[curDay]; supps = []; dayLog[curDay] = [{ id: 'q1', time: '12:00', kind: 'meal', refId: 'm2', name: 'Protein toast', amt: 300, unit: 'g', kcal: 500, p: 40, c: 50, f: 10 }]; renderToday();
      const r = { box: !!document.querySelector('#suppShow .spbox'), html: $('suppShow').innerHTML }; supps = k; dayLog[curDay] = L; renderToday(); return r; });
    must(!a.box && a.html === '', 'no supplements in the list: foods logged but the box never shows');
    await p.evaluate(() => { dayLog[curDay] = [{ id: 'n1', time: '12:00', kind: 'meal', refId: 'm2', name: 'Protein toast', amt: 300, unit: 'g', kcal: 500, p: 40, c: 50, f: 10 }]; renderToday(); });
    b = await box(); must(!!b && b.hold, 'first food: the box waits while the food flies in');
    let q = await p.evaluate(() => new Promise(res => { const t0 = performance.now(), seen = {}; const f = () => { const t = performance.now() - t0, sb = document.querySelector('#suppShow .spbox'), fc = document.querySelector('#dLog [data-eid="n1"]');
      if(sb && !sb.classList.contains('shold') && seen.box == null) seen.box = t; if(fc && !fc.classList.contains('lhold') && seen.food == null) seen.food = t; if(t < 1500) requestAnimationFrame(f); else res(seen); }; requestAnimationFrame(f); }));
    must(q.box != null && q.food != null && Math.abs(q.box - q.food) < 20, `then the box flies in together with the food (box ${Math.round(q.box)} ms, food ${Math.round(q.food)} ms)`);
    // owner 22 Dec 2026: a redraw while the first food is still on its way, with the page left or a window over it, calls the fly-in off: box and food must simply be there
    for(const [how, away, back] of [['the page is left', () => { location.hash = '#foods'; }, () => { location.hash = '#today'; }], ['a window opens over it', () => { openTargets(); }, () => close('ovTargets')]]){
      await p.evaluate(() => { dayLog[curDay] = []; renderToday(); dayLog[curDay] = [{ id: 'c1', time: '12:00', kind: 'meal', refId: 'm2', name: 'Protein toast', amt: 300, unit: 'g', kcal: 500, p: 40, c: 50, f: 10 }]; renderToday(); });
      await p.evaluate(away); await p.waitForTimeout(80); await p.evaluate(() => renderAll()); await p.waitForTimeout(600); await p.evaluate(back); await p.waitForTimeout(700);
      a = await p.evaluate(() => ({ box: document.querySelector('#suppShow .spbox').offsetHeight, food: document.querySelector('#dLog [data-eid="c1"]').offsetHeight }));
      must(a.box > 0 && a.food > 0, `first food, then ${how} at once: the box and the food still show (box ${a.box} px, food ${a.food} px)`); }
    // owner 22 Dec 2026: the glow on the card's edge is purple, gold once everything is taken, purple again when one is unticked
    const glow = q => q.evaluate(() => { const x = document.createElement('i'); document.body.append(x); const v = k => { x.style.color = `var(${k})`; return getComputedStyle(x).color; }, sb = document.querySelector('#suppShow .spbox');
      const bg = getComputedStyle(sb, '::before').backgroundImage, r = { v: getComputedStyle(sb).getPropertyValue('--sb-glow').trim(), gold: v('--t-gold'), supp: v('--t-supp'), bg }; x.remove(); return r; });
    const g0 = await glow(p); await p.evaluate(() => suppTick('s1')); await p.waitForTimeout(1000); const g1 = await glow(p); await p.evaluate(() => suppTick('s1')); await p.waitForTimeout(300); const g2 = await glow(p);
    must(g0.v === g0.supp && g1.v === g1.gold && g2.v === g2.supp && g0.bg !== g1.bg && g2.bg === g0.bg, `the card's edge glow: purple → gold when all are taken → purple when unticked (${g0.v} → ${g1.v} → ${g2.v})`);
    await p.evaluate(() => { dayLog[curDay] = [0, 1, 2].map(i => ({ id: 'l' + i, time: '12:00', kind: 'meal', refId: 'm2', name: 'Protein toast', amt: 300, unit: 'g', kcal: 500, p: 40, c: 50, f: 10 })); renderToday(); });
    await p.click('#advBtn'); await p.waitForTimeout(700);
    a = await p.evaluate(() => { const b = document.querySelector('#dSuppNeed .suppbox'); return b ? { txt: b.innerText.replace(/\s+/g, ' '), ic: !!b.querySelector('svg') } : null; });
    must(!!a && a.ic && /Creatine/.test(a.txt) && /500 ml/.test(a.txt) && /50 g carbs and 30 g protein/.test(a.txt), 'Full Breakdown: the ! box says what creatine changes: ' + (a && a.txt));
    // a supplement with no needs (melatonin) shows no box; yesterday shows no cards
    a = await p.evaluate(() => { supps = [{ id: 'm1', name: 'Melatonin', qid: 'melatonin', dose: 1, unit: 'mg', often: 'daily', times: ['bed'] }]; renderToday(); const box = $('dSuppNeed').innerHTML;
      curDay = addDays(todayKey(), -1); renderToday(); const y = document.querySelectorAll('#suppShow .sbr').length; curDay = todayKey(); renderToday(); return { box, y, t: document.querySelectorAll('#suppShow .sbr').length }; });
    must(a.box === '' && a.y === 0 && a.t === 1, `no needs → no box; a day without foods has no Supplements box (yesterday ${a.y} rows, today ${a.t})`);
    // owner 22 Dec 2026: "if you add it yesterday, it goes yesterday": the box is on the day the food is on and its ticks count for that day only
    await p.evaluate(() => close('ovAdv')); await p.waitForTimeout(500);
    await p.evaluate(() => { const y = addDays(todayKey(), -1); supps = [{ id: 's1', name: 'Creatine', dose: 5, unit: 'g', often: 'daily', times: ['any'], usualTime: '09:15', createdAt: addDays(y, -5) + 'T10:00:00Z' }, { id: 'nw', name: 'Zinc', dose: 1, unit: 'tab', often: 'daily', times: ['any'], createdAt: new Date().toISOString() }];
      suppLog = {}; dayLog[y] = []; ui.suppOpen = true; curDay = y; renderToday(); dayLog[y] = [{ id: 'y1', time: '23:00', kind: 'meal', refId: 'm2', name: 'Soup', amt: 100, unit: 'g', kcal: 100, p: 5, c: 10, f: 2 }]; renderToday(); });
    await p.waitForTimeout(1200); b = await box();
    must(!!b && !b.hold && b.rows.length === 1 && b.rows[0].startsWith('Creatine'), `first food on yesterday: the box comes in there, without a supplement added only today (${b && b.rows.join(', ')})`);
    await tapC(p, '#suppShow [data-stick]'); await p.waitForTimeout(500); b = await box();
    a = await p.evaluate(() => ({ y: takesOf(addDays(todayKey(), -1), 's1').join(), t: takesOf(todayKey(), 's1').length }));
    must(b.num === '1/1' && a.y === '09:15' && a.t === 0, `a tick there counts for yesterday, not today (yesterday ${a.y}, today ${a.t})`);
    await p.evaluate(() => { const b = document.querySelector('#toast button'); if(b) b.click(); }); await p.waitForTimeout(300);
    must(await p.evaluate(() => takesOf(addDays(todayKey(), -1), 's1').length === 0), 'Undo there takes it back from yesterday');
    a = await p.evaluate(() => { const m = addDays(todayKey(), 1); dayLog[m] = [{ ...dayLog[curDay][0], id: 'm9' }]; curDay = m; renderToday(); const n = document.querySelectorAll('#suppShow .spbox').length; delete dayLog[m]; curDay = todayKey(); renderToday(); return n; });
    must(a === 0, 'a day still to come has no box');
    // Light mode: the box and card text read (the box is see-through over the background icons since 31 Dec 2026: its colour is worked out over the page colour)
    const pl = await open(browser, port, { hash: '#today', light: true });
    const c = await pl.evaluate(() => { const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), over = (...cs) => { cs.forEach(c => { cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); }); return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3).join(); }, page = getComputedStyle(document.documentElement).getPropertyValue('--t-bg').trim();
      const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
      const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }, bg = over('#fff', page, getComputedStyle(document.querySelector('#suppShow .spbox')).backgroundColor);
      return ['.sbrg b', '.sbht b', '.sbn b', '.sbd'].map(q => [q, +cr(getComputedStyle(document.querySelector('#suppShow ' + q)).color, bg).toFixed(1)]); });
    must(c.every(x => x[1] >= 4.5), 'Light mode: every text in the box reads at 4.5:1 or more ' + c.map(x => x.join(' ')).join(', '));
    must(!p.errs.length && !pl.errs.length, 'no page errors ' + p.errs.concat(pl.errs).join(' | '));
  } catch(e) { fails++; console.log('FAIL  ' + e.message); }
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : `All checks passed (${pass})`); process.exit(fails ? 1 : 0);
})();
