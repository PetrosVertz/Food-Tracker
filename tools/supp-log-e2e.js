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
  await p.evaluate(([o, sd]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: o.lang || 'en', lastBackup: new Date().toISOString(), theme: { mode: o.light ? 'light' : 'dark' }, stk: { intro: 1, intro0: 1 }, wpAdv: !!o.adv }));
    if(!o.empty) for(const [k, v] of Object.entries(sd)) localStorage.setItem(k, JSON.stringify(v)); }, [o, seed()]);
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(500);
  if(o.hash){ await p.evaluate(h => { location.hash = h; }, o.hash); await p.waitForTimeout(900); }
  return p; }
const segTap = async (p, k) => { const pt = await p.$eval(`#fhFoods [data-seg="${k}"]`, e => { const r = e.closest('.fring').getBoundingClientRect(), a = (+e.dataset.a0 + +e.dataset.a1) / 2 * 2 * Math.PI, R = r.width * 46 / 120;
  return { x: r.left + r.width / 2 + R * Math.sin(a), y: r.top + r.height / 2 - R * Math.cos(a) }; }); await p.mouse.click(pt.x, pt.y); };   // tap the middle of the arc itself
const tap = async (p, sel) => { const b = await p.$eval(sel, e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); await p.mouse.click(b.x, b.y); };
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch(e) { console.log('skip: no Playwright'); process.exit(process.argv.includes('--strict') ? 1 : 0); }
  const srv = await serve(), port = srv.address().port, browser = await chromium.launch();
  try {
    const p = await open(browser, port, { hash: '#today' });
    let s = await p.evaluate(() => ({ cards: [...document.querySelectorAll('#suppShow .supprow')].map(c => c.innerText.replace(/\s+/g, ' ')), kcal: dayTotals(curDay).kcal, water: Fuel.plan(todayKey()).segs.reduce((a, x) => a + x.ml, 0), waterNo: (() => { const k = supps; supps = []; const w = Fuel.plan(todayKey()).segs.reduce((a, x) => a + x.ml, 0); supps = k; return w; })() }));
    must(s.cards.length === 1 && /Creatine/.test(s.cards[0]) && /Add/.test(s.cards[0]) && /500 ml/.test(s.cards[0]), 'My Food Log: one grey Creatine card with Add and its water note: ' + s.cards[0]);
    must(Math.abs(s.water - s.waterNo - 500) <= 50, `Carb and Protein Timing: creatine adds about 500 ml to the day's water (${s.waterNo} → ${s.water})`);
    await p.click('#suppShow [data-sadd]'); await p.waitForTimeout(400);
    let a = await p.evaluate(() => ({ cards: document.querySelectorAll('#suppShow .supprow').length, takes: takesOf(todayKey(), 's1').length, kcal: dayTotals(curDay).kcal, log: (dayLog[curDay] || []).length, toast: $('toast').textContent }));
    must(a.cards === 0 && a.takes === 1 && a.toast.includes('Creatine'), `Add: taken now (${a.takes}), the card leaves, toast "${a.toast}"`);
    must(a.kcal === s.kcal && a.log === 3, `Add counts in no macro and logs no food (${a.kcal} kcal, ${a.log} foods)`);
    await p.evaluate(() => { const b = document.querySelector('#toast button'); if(b) b.click(); }); await p.waitForTimeout(300);
    a = await p.evaluate(() => ({ cards: document.querySelectorAll('#suppShow .supprow').length, takes: takesOf(todayKey(), 's1').length }));
    must(a.cards === 1 && a.takes === 0, 'Undo: the take is gone and the card is back');
    await p.click('#advBtn'); await p.waitForTimeout(700);
    a = await p.evaluate(() => { const b = document.querySelector('#dSuppNeed .suppbox'); return b ? { txt: b.innerText.replace(/\s+/g, ' '), ic: !!b.querySelector('svg') } : null; });
    must(!!a && a.ic && /Creatine/.test(a.txt) && /500 ml/.test(a.txt) && /50 g carbs and 30 g protein/.test(a.txt), 'Full Breakdown: the ! box says what creatine changes: ' + (a && a.txt));
    // a supplement with no needs (melatonin) shows no box; yesterday shows no cards
    a = await p.evaluate(() => { supps = [{ id: 'm1', name: 'Melatonin', qid: 'melatonin', dose: 1, unit: 'mg', often: 'daily', times: ['bed'] }]; renderToday(); const box = $('dSuppNeed').innerHTML;
      curDay = addDays(todayKey(), -1); renderToday(); const y = document.querySelectorAll('#suppShow .supprow').length; curDay = todayKey(); renderToday(); return { box, y, t: document.querySelectorAll('#suppShow .supprow').length }; });
    must(a.box === '' && a.y === 0 && a.t === 1, `no needs → no box; cards only on today (yesterday ${a.y}, today ${a.t})`);
    // Light mode: the box and card text read
    const pl = await open(browser, port, { hash: '#today', light: true });
    const c = await pl.evaluate(() => { const e = document.querySelector('#suppShow .supprow .esub'); return getComputedStyle(e).color; });
    must(!!c, 'Light mode: reminder card drawn (' + c + ')');
    must(!p.errs.length && !pl.errs.length, 'no page errors ' + p.errs.concat(pl.errs).join(' | '));
  } catch(e) { fails++; console.log('FAIL  ' + e.message); }
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : `All checks passed (${pass})`); process.exit(fails ? 1 : 0);
})();
