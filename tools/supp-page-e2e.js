#!/usr/bin/env node
// Owner 20 Dec 2026: the new Supplements page "My Day" (approved mock-up mockups/supps-new.html) and its three windows.
// Ring card (taken / due, next, extra water), groups by time of day, colour-coded pills, Mon–Sun bars (purple taken, red missed, outline today, grey before it was added),
// grey until ticked, all taken = gold (also the My Food Log box); Library of 100 (search English / Greek, category chips, no evidence tag in the list),
// info window (category + evidence label, Dose / When / Form, What It Does, How To Take It, This Week), Add window (step, slots, saves the usual shape),
// edit, remove + Undo, Mark Taken. Run: node tools/supp-page-e2e.js
const path = require('path'), fs = require('fs'), http = require('http');
const root = path.resolve(__dirname, '..');
let pass = 0, fails = 0;
const must = (c, m) => { if(c){ pass++; console.log('ok    ' + m); } else { fails++; console.log('FAIL  ' + m); } };
function serve(){ const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  return new Promise(res => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
    if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); }); }
const dk = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA'); };
const old = new Date(Date.now() - 40 * 864e5).toISOString();
function seed(){ return {
  'ft.supps.v1': [{ id: 's1', name: 'Creatine', qid: 'creatine', dose: 5, unit: 'g', often: 'daily', times: ['morning'], usualTime: '08:30', createdAt: old },
    { id: 's2', name: 'Omega-3', qid: 'omega3', dose: 2, unit: 'caps', often: 'daily', times: ['dinner'], usualTime: '20:00', createdAt: old },
    { id: 's3', name: 'Magnesium', qid: 'magnesium', dose: 400, unit: 'mg', often: 'daily', times: ['bed'], usualTime: '22:30', createdAt: new Date().toISOString() }],
  'ft.supplog.v1': { [dk(-1)]: { takes: { s1: ['09:00'], s2: ['20:00'] } }, [dk(-2)]: { takes: { s1: ['09:00'] }, ans: 'yes' } },
  'ft.log.v1': { [dk(0)]: [{ id: 'l1', time: '12:00', kind: 'food', name: 'Rice', amt: 100, unit: 'g', kcal: 350, p: 7, c: 78, f: 1 }] },
  'ft.profile.v1': { ach: { v: 1, got: {}, seen: 0 } } }; }
async function open(browser, port, o = {}){
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if(m.type() === 'error' && !/fonts\.g|Failed to load resource/.test(m.text())) p.errs.push(m.text()); });
  await p.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await p.evaluate(([o, sd]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: o.lang || 'en', lastBackup: new Date().toISOString(), theme: { mode: o.light ? 'light' : 'dark' }, stk: { intro: 1, intro0: 1 }, suppOpen: true }));
    for(const [k, v] of Object.entries(sd)) localStorage.setItem(k, JSON.stringify(v)); }, [o, seed()]);
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400);
  await p.evaluate(() => { location.hash = '#supps'; }); await p.waitForTimeout(900);
  return p; }
const saved = p => p.evaluate(() => ({ supps: JSON.parse(localStorage.getItem('ft.supps.v1') || '[]'), log: JSON.parse(localStorage.getItem('ft.supplog.v1') || '{}') }));
const isOpen = (p, id) => p.evaluate(id => document.getElementById(id).classList.contains('open'), id);
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch(e) { console.log('skip: no Playwright'); process.exit(process.argv.includes('--strict') ? 1 : 0); }
  const srv = await serve(), port = srv.address().port, browser = await chromium.launch();
  try {
    // ---- the page ----
    let p = await open(browser, port);
    const pg = await p.evaluate(() => { const q = s => document.querySelector(s), rows = [...document.querySelectorAll('#sList .srow')];
      return { ring: q('#sDay .sdring b').textContent.replace(/\s/g, ''), next: q('#sDay .sdnx').textContent, water: (q('#sDay .sdw') || {}).textContent || '', old: !!q('#suppQ'),
        groups: [...document.querySelectorAll('#sList .sgh span')].map(e => e.textContent), ids: rows.map(r => r.dataset.sid),
        bars: rows.map(r => [...r.querySelectorAll('.swk i')].map(i => i.className)), pills: rows.map(r => r.querySelector('.spill path:nth-child(2)').getAttribute('fill')),
        grey: rows.map(r => getComputedStyle(r.querySelector('.snm b')).color), muted: getComputedStyle(document.body).getPropertyValue('--t-muted'),
        strike: rows.some(r => getComputedStyle(r.querySelector('.snm b')).textDecorationLine.includes('line-through')) }; });
    must(pg.ring === '0/3', `ring shows taken / due today (${pg.ring})`);
    must(/Next: Creatine at 08:30/.test(pg.next), `"Next:" names the first one not taken (${pg.next})`);
    must(/\+500 ml water today/.test(pg.water), `extra water chip (${pg.water.trim()})`);
    must(!pg.old, 'the old Yes / No question is gone from the page');
    must(pg.groups.join(',') === 'Morning,Evening,Before Bed', `grouped by time of day (${pg.groups.join(', ')})`);
    must(pg.pills.join(',') === 'url(#sp-power),url(#sp-omega),url(#sp-minerals)', `pill colour follows the category (${pg.pills.join(', ')})`);
    const dow = (new Date(dk(0) + 'T12:00:00').getDay() + 6) % 7, b0 = pg.bars[0], b2 = pg.bars[2];
    must(pg.bars.every(b => b.length === 7), 'every supplement has 7 bars (Monday to Sunday)');
    must(b0[dow] === 't', `today = outline (${b0[dow]})`);
    must(dow < 1 || b0[dow - 1] === 'y', 'yesterday taken = purple');
    must(dow < 3 || b0[dow - 3] === 'n', 'a missed day = red');
    must(b2.slice(0, dow).every(x => x === ''), 'a supplement added today: earlier days grey, not red');
    must(!pg.strike && pg.grey.every(c => c !== 'rgb(255, 255, 255)'), 'not taken = grey name, no strike-through');
    // tick
    await p.click('#sList .srow[data-sid="s1"] [data-stick]'); await p.waitForTimeout(700);
    let s = await saved(p); must((s.log[dk(0)].takes.s1 || []).length === 1, 'tick saves a take for today');
    const t1 = await p.evaluate(() => ({ ring: document.querySelector('#sDay .sdc i:last-child').textContent + document.querySelector('#sDay .sdring small').textContent, done: document.querySelector('#sList .srow[data-sid="s1"]').classList.contains('done'),
      bar: document.querySelectorAll('#sList .srow[data-sid="s1"] .swk i')[(new Date(new Date().toLocaleDateString('en-CA') + 'T12:00:00').getDay() + 6) % 7].className,
      streak: document.querySelector('#sList .srow[data-sid="s1"] .swk span').textContent }));
    must(/^1\/3/.test(t1.ring) && t1.done, `the ring rolls up and the row turns normal (${t1.ring})`);
    must(t1.bar === 'y t', `today's bar turns purple (${t1.bar})`);
    must(/3-Day Streak/.test(t1.streak), `streak counted (${t1.streak})`);
    for(const id of ['s2', 's3']){ await p.click(`#sList .srow[data-sid="${id}"] [data-stick]`); await p.waitForTimeout(500); }
    await p.waitForTimeout(900);
    const g = await p.evaluate(() => ({ page: document.getElementById('foodSupps').classList.contains('gold'), ring: document.querySelector('#sDay .sdring').classList.contains('gold'),
      tick: getComputedStyle(document.querySelector('#sList .srow.done .stick')).backgroundColor, txt: document.querySelector('#sDay .sdnx').textContent }));
    must(g.page && g.ring && g.tick === 'rgb(245, 197, 66)' && /All Taken Today/.test(g.txt), `all taken: ring and ticks gold, "All Taken Today" (${g.tick})`);
    await p.evaluate(() => { location.hash = '#today'; }); await p.waitForTimeout(900);
    must(await p.evaluate(() => { const b = document.querySelector('#suppShow .spbox'); return !!b && b.classList.contains('gold') && !!b.querySelector('.sbic .spill'); }), 'the My Food Log box is gold too, with the coloured pills');
    must(!p.errs.length, 'no page errors (page)' + (p.errs.length ? ': ' + p.errs.join(' | ') : ''));
    await p.close();

    // ---- Library → info → Add ----
    p = await open(browser, port);
    await p.click('#fab'); await p.waitForTimeout(700);
    must(await isOpen(p, 'ovSuppLib'), 'Add Supplement opens the Library');
    const lib = await p.evaluate(() => ({ n: document.querySelectorAll('#slList [data-q]').length, count: document.getElementById('slCount').textContent, chips: document.querySelectorAll('#slCats [data-sc]').length,
      tag: !!document.querySelector('#slList .ev,#slList .silab'), have: document.querySelector('#slList [data-q="creatine"] .sladd').classList.contains('in'), own: !!document.querySelector('#slList [data-own]') }));
    must(lib.n === 100 && /100 supplements/.test(lib.count), `the Library lists all 100 (${lib.n})`);
    must(lib.chips === 17, `All + 16 category chips (${lib.chips})`);
    must(!lib.tag, 'no evidence tag in the Library list (owner)');
    must(lib.have, 'one already on the list shows a tick');
    must(lib.own, 'Add Your Own is at the end');
    await p.fill('#slQ', 'κρεατ'); await p.waitForTimeout(200);
    must(await p.evaluate(() => [...document.querySelectorAll('#slList [data-q]')].map(e => e.dataset.q).includes('creatine')), 'search finds Greek names');
    await p.fill('#slQ', 'melat'); await p.waitForTimeout(200);
    must(await p.evaluate(() => [...document.querySelectorAll('#slList [data-q]')].map(e => e.dataset.q).join() === 'melatonin'), 'search finds English names');
    await p.fill('#slQ', ''); await p.click('#slCats [data-sc="sleep"]'); await p.waitForTimeout(200);
    must(await p.evaluate(() => { const r = [...document.querySelectorAll('#slList [data-q]')]; return r.length > 3 && r.every(e => e.querySelector('.spill path:nth-child(2)').getAttribute('fill') === 'url(#sp-sleep)'); }), 'a category chip filters the list');
    await p.click('#slCats [data-sc="all"]'); await p.waitForTimeout(200);
    await p.click('#slList [data-q="beet"] .snm'); await p.waitForTimeout(900);
    const inf = await p.evaluate(() => ({ open: document.getElementById('ovSuppInfo').classList.contains('open'), name: document.querySelector('#siBd .sihero h2').textContent,
      labs: [...document.querySelectorAll('#siBd .silab')].map(e => e.textContent), tiles: [...document.querySelectorAll('#siBd .sist .k')].map(e => e.textContent),
      blk: [...document.querySelectorAll('#siBd .siblk h5')].map(e => e.textContent), ft: document.getElementById('siFt').textContent, glow: document.querySelector('#ovSuppInfo .siglow').parentElement.classList.contains('sheet') }));
    must(inf.open && /Beetroot/.test(inf.name), 'a row opens the info window');
    must(inf.labs.length === 2 && /Energy/.test(inf.labs[0]) && /Strong Evidence/.test(inf.labs[1]), `category + evidence label (${inf.labs.join(' / ')})`);
    must(inf.tiles.join() === 'Dose,When,Form', 'Dose, When and Form tiles');
    must(inf.blk[0] === 'What It Does' && inf.blk[1] === 'How To Take It', `What It Does, How To Take It (${inf.blk.join(', ')})`);
    must(/Add To My Day/.test(inf.ft), 'not on the list: Add To My Day');
    must(inf.glow, 'the glow sits in the window frame, not the scrolling body (never cut off)');
    await p.click('#siFt [data-siad]'); await p.waitForTimeout(900);
    must(await isOpen(p, 'ovSuppAdd'), 'Add To My Day opens the Add window');
    const a0 = await p.evaluate(() => ({ v: document.getElementById('saVal').textContent, on: (document.querySelector('#saSlots .on') || {}).dataset, t: document.getElementById('saTime').value }));
    must(a0.v === '500' && a0.on && a0.on.sl === 'pre' && a0.t === '17:00', `label dose and its time slot preset (${a0.v}, ${a0.on && a0.on.sl}, ${a0.t})`);
    await p.click('#saBd [data-st="1"]'); await p.waitForTimeout(500);
    must(await p.evaluate(() => document.querySelector('#saVal .rn').textContent) === '600', 'plus adds the catalogue step (100 mg)');
    await p.click('#saBd [data-sl="morning"]'); await p.waitForTimeout(500);
    must(await p.evaluate(() => document.getElementById('saTime').value === '08:00' && document.querySelector('#saSlots .on').dataset.sl === 'morning'), 'a slot sets the time and moves the highlight');
    await p.click('#saGo'); await p.waitForTimeout(1100);
    s = await saved(p); const nb = s.supps.find(x => x.qid === 'beet');
    must(nb && nb.dose === 600 && nb.unit === 'mg' && nb.usualTime === '08:00' && nb.times.join() === 'morning' && nb.often === 'training' && nb.id && nb.createdAt && nb.name === 'Beetroot / Nitrate',
      'saved in the usual shape (id, createdAt, name, qid, dose, unit, times, often, usualTime)');
    must(!(await isOpen(p, 'ovSuppAdd')) && !(await isOpen(p, 'ovSuppInfo')) && await isOpen(p, 'ovSuppLib'), 'after Add: back in the Library');
    must(await p.evaluate(() => document.querySelector('#slList [data-q="beet"] .sladd').classList.contains('in')), 'the Library row now shows a tick');
    // + straight from the Library
    await p.click('#slList [data-q="caffeine"] [data-sladd]'); await p.waitForTimeout(800);
    await p.click('#saGo'); await p.waitForTimeout(1000);
    s = await saved(p); must(s.supps.some(x => x.qid === 'caffeine' && x.times.join() === 'pre'), '+ in the Library adds through the Add window');
    await p.evaluate(() => document.querySelectorAll('.overlay.open').forEach(o => close(o.id))); await p.waitForTimeout(500);
    // info for a saved one: edit, Mark Taken, Remove + Undo
    await p.click('#sList .srow[data-sid="s2"] .snm'); await p.waitForTimeout(900);
    must(/Remove/.test(await p.textContent('#siFt')) && /Mark Taken/.test(await p.textContent('#siFt')), 'on the list: Remove and Mark Taken');
    must(await p.evaluate(() => [...document.querySelectorAll('#siBd .siblk h5')].some(e => e.textContent === 'This Week')), 'This Week on a saved one');
    await p.click('#siBd .sist [data-siedit]'); await p.waitForTimeout(900);
    must(await isOpen(p, 'ovSuppAdd') && /Change/.test(await p.textContent('#saT')), 'tapping Dose opens the Add window to change it');
    await p.click('#saBd [data-st="1"]'); await p.waitForTimeout(300); await p.click('#saGo'); await p.waitForTimeout(1000);
    s = await saved(p); must(s.supps.filter(x => x.qid === 'omega3').length === 1 && s.supps.find(x => x.id === 's2').dose === 3 && s.supps.find(x => x.id === 's2').createdAt === old, 'change keeps the same supplement (no copy), new dose saved');
    must(await isOpen(p, 'ovSuppInfo'), 'after a change the info window stays');
    await p.click('#siFt [data-sitk]'); await p.waitForTimeout(900);
    s = await saved(p); must((s.log[dk(0)].takes.s2 || []).length === 1, 'Mark Taken saves a take');
    await p.click('#sList .srow[data-sid="s3"] .snm'); await p.waitForTimeout(900);
    await p.click('#siFt [data-sirm]'); await p.waitForTimeout(800);
    s = await saved(p); must(!s.supps.some(x => x.id === 's3'), 'Remove takes it off the list');
    await p.click('#toast button'); await p.waitForTimeout(500);
    s = await saved(p); must(s.supps.some(x => x.id === 's3'), 'Undo brings it back');
    must(!!s.log[dk(-2)] && s.log[dk(-2)].ans === 'yes', 'old days keep their saved Yes answer (nothing rewritten)');
    must(!p.errs.length, 'no page errors (windows)' + (p.errs.length ? ': ' + p.errs.join(' | ') : ''));
    await p.close();

    // ---- light mode, Greek, reduced motion ----
    p = await open(browser, port, { light: true, lang: 'el', reduce: true });
    for(const id of ['s1', 's2', 's3']){ await p.click(`#sList .srow[data-sid="${id}"] [data-stick]`); await p.waitForTimeout(300); }
    const lt = await p.evaluate(() => ({ tick: getComputedStyle(document.querySelector('#sList .srow.done .stick')).backgroundColor, ink: getComputedStyle(document.querySelector('#sDay .sdall')).color,
      grp: document.querySelector('#sList .sgh span').textContent }));
    must(lt.tick === 'rgb(224, 169, 27)' && lt.ink === 'rgb(125, 90, 0)', `Light mode: gold ticks, dark gold text (${lt.tick}, ${lt.ink})`);
    must(lt.grp === 'Πρωί', `Greek words (${lt.grp})`);
    await p.click('#fab'); await p.waitForTimeout(400); await p.click('#slList [data-q="vitd"] .snm'); await p.waitForTimeout(500);
    must(/Ισχυρά Στοιχεία/.test(await p.textContent('#siBd .silabs')), 'Greek evidence label');
    must(!p.errs.length, 'no page errors (light, Greek, reduced motion)' + (p.errs.length ? ': ' + p.errs.join(' | ') : ''));
    await p.close();
  } finally { await browser.close(); srv.close(); }
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
