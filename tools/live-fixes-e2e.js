#!/usr/bin/env node
// Live workout fixes (owner notes, 7 Dec 2026), real app:
//  1. one tick for both hands: changing EITHER hand's kg / reps (typed or − / +) changes the other while they were the same; two different numbers stay apart.
//  2. the "Set removed" pop-up drops in from the top (never over End Exercise) with the icon of the page it came from (Food Log / Gym / Food Library / Social Hub).
//  3. removing a Left / Right set takes BOTH hands (Undo brings both back), so the next set keeps the right number.
//  5. the dots under the live workout: five at a time, slide like a carousel, the dot you are on is the exercise you are on (also when the exercises are short).
// Run: node tools/live-fixes-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const pairs = n => Array.from({ length: n }, (_, i) => ['L', 'R'].map(side => ({ id: `s${i}${side}`, type: 'N', w: '', r: '', done: false, side, pr: 'p' + i }))).flat();
const base = ex => ({ id: 'a1', date: new Date().toISOString().slice(0, 10), start: new Date(Date.now() - 6e5).toISOString(), clock0: Date.now() - 6e5, name: 'Mix', type: 'pull', prs: [], exercises: ex });
const IDS = ['bench', 'ohp', 'pushdown', 'squat', 'deadlift', 'row', 'curl', 'lunge', 'plank'];
const one = (e, i) => ({ exId: e, reps: '8', rest: 90, ended: i === 1 || i === 2, sets: [{ id: 's' + i, type: 'N', w: '10', r: '8', done: i === 1 || i === 2 }] });
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async a => { const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); page.on('pageerror', e => errs.push(e.message));
    await page.goto(`http://localhost:${port}/`);
    await page.evaluate(a => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.gym.active', JSON.stringify(a)); }, a);
    await page.goto(`http://localhost:${port}/?r=1`); await sleep(400); await page.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await sleep(700); return page; };
  const sets = p => p.evaluate(() => active.exercises[0].sets.map(s => [s.side, s.w, s.r, s.done].join('|')));
  const lr = (jt, n) => base([{ exId: 'pushdown', reps: '10', rest: 90, uni: true, jt, sets: pairs(n || 3) }, { exId: 'ohp', reps: '8', rest: 90, sets: [{ id: 'z', type: 'N', w: '', r: '', done: false }] }]);

  // 1. one tick for both hands
  { const p = await open(lr(true));
    await p.click('#sesBody .setrow[data-s="1"] [data-step="w"][data-d="1"]'); await p.click('#sesBody .setrow[data-s="1"] [data-step="w"][data-d="1"]');   // the RIGHT hand first
    let s = await p.evaluate(() => active.exercises[0].sets.slice(0, 2).map(z => z.w)); ok(s[0] === '' && s[1] !== '', `owner Dec 2026: raising the right hand leaves the left alone (${s})`);
    await p.click('#sesBody .setrow[data-s="0"] [data-step="w"][data-d="1"]'); s = await p.evaluate(() => active.exercises[0].sets.slice(0, 2).map(z => z.w)); ok(s[0] !== '' && s[1] === '12.5', `then raising the left leaves the right that was set by hand (${s})`);
    await p.fill('#sesBody .setrow[data-s="0"] [data-r]', '9'); s = await p.evaluate(() => active.exercises[0].sets.slice(0, 2).map(z => z.r)); ok(s[0] === '9' && s[1] === '9', `typing reps in one hand fills the other (${s})`);
    await p.evaluate(() => { const x = active.exercises[0]; x.sets[3].w = '30'; x.sets[2].w = '20'; saveG('act'); renderSession(); }); await sleep(200);
    await p.click('#sesBody .setrow[data-s="2"] [data-step="w"][data-d="1"]'); s = await p.evaluate(() => active.exercises[0].sets.slice(2, 4).map(z => z.w)); ok(s[1] === '30', `two different numbers set on purpose are not overwritten (${s})`);
    await p.close(); }
  // one hand at a time: Left still fills Right, Right never changes Left
  { const p = await open(lr(false));
    await p.click('#sesBody .setrow[data-s="0"] [data-step="w"][data-d="1"]'); let s = await p.evaluate(() => active.exercises[0].sets.slice(0, 2).map(z => z.w)); ok(s[0] === s[1] && s[0] !== '', 'one hand at a time: the left kg fills the right');
    await p.click('#sesBody .setrow[data-s="1"] [data-step="w"][data-d="1"]'); s = await p.evaluate(() => active.exercises[0].sets.slice(0, 2).map(z => z.w)); ok(s[0] !== s[1], 'one hand at a time: changing the right leaves the left');
    await p.close(); }

  // 3. removing a set takes both hands, Undo brings both back
  { const p = await open(lr(true));
    await p.evaluate(() => { active.exercises[0].sets.forEach((z, i) => { z.w = String(10 + i); z.r = '8'; }); saveG('act'); renderSession(); }); await sleep(300);
    const nums = () => p.evaluate(() => [...document.querySelectorAll('#sesBody>.exc:first-child .setrow .snum')].map(e => e.textContent.trim()).join(' '));
    ok(await nums() === '1L 1R 2L 2R 3L 3R', 'numbers before: ' + await nums());
    const b = await p.evaluate(() => { const r = document.querySelector('#sesBody>.exc:first-child .setrow[data-s="1"]').getBoundingClientRect(); return { x: r.left + 60, y: r.top + r.height / 2, w: r.width }; });
    await p.mouse.move(b.x, b.y); await p.mouse.down(); for(let i = 1; i <= 12; i++) await p.mouse.move(b.x - i * 22, b.y); await p.mouse.up(); await sleep(900);
    ok(await nums() === '1L 1R 2L 2R', 'swiping the right hand away removes the whole set; the next one is 2, not 3: ' + await nums());
    ok(await p.evaluate(() => active.exercises[0].sets.length === 4 && active.exercises[0].sets.every(z => z.side && z.pr && active.exercises[0].sets.filter(y => y.pr === z.pr).length === 2)), 'no lone hand left behind');
    await p.evaluate(() => document.querySelector('#toast button').click()); await sleep(300);
    ok(await nums() === '1L 1R 2L 2R 3L 3R' && (await sets(p)).join(',') === 'L|10|8|false,R|11|8|false,L|12|8|false,R|13|8|false,L|14|8|false,R|15|8|false', 'Undo brings both hands back in place');
    await p.close(); }

  // 2. the pop-up: top of the screen, never over End Exercise, one icon per page
  { const p = await open(lr(true));
    await p.evaluate(() => toast('Set removed', 'Undo', () => {})); await sleep(700);
    const g = await p.evaluate(() => { const t = document.getElementById('toast').getBoundingClientRect(), e = document.querySelector('#sesBody .exc [data-endex]').getBoundingClientRect(); return { top: t.top, bottom: t.bottom, endTop: e.top, endBottom: e.bottom }; });
    ok(g.top < 60 && g.bottom < g.endTop, `the pop-up is at the top (${g.top | 0}–${g.bottom | 0}), End Exercise at ${g.endTop | 0}–${g.endBottom | 0} stays free`);
    const sl = await p.evaluate(() => { const t = document.getElementById('toast'), b = document.getElementById('toastAct'), tr = getComputedStyle(t).transitionDuration, br = b.getBoundingClientRect(), r = t.getBoundingClientRect(); return { slow: t.classList.contains('slow'), tr, right: r.right - br.right, pill: getComputedStyle(b).borderRadius }; });
    ok(sl.slow && parseFloat(sl.tr) >= .9 && sl.right < 24 && parseFloat(sl.pill) >= 14, `a message with Undo is slow (${sl.tr}) and Undo is a small pill on the right (${sl.right | 0}px from the edge)`);
    await p.evaluate(() => toast('Copied')); await sleep(100); ok(await p.evaluate(() => !document.getElementById('toast').classList.contains('slow')), 'a message without Undo keeps the quick animation');
    await p.evaluate(() => toast('Set removed', 'Undo', () => {})); await sleep(300);
    const icon = async h => p.evaluate(h => { document.getElementById('ovSession').classList.remove('open'); history.replaceState(null, '', '#' + h); toast('x'); return document.getElementById('toastIc').innerHTML.length + ':' + toastKind(); }, h);
    const kinds = {}; for(const h of ['today', 'meals', 'supps', 'gym', 'gym-prog', 'food', 'fridge', 'groc', 'profile', 'settings']) kinds[h] = (await icon(h)).split(':')[1];
    ok(kinds.today === 'bowl' && kinds.meals === 'fridge' && kinds.gym === 'gym' && kinds['gym-prog'] === 'gym' && kinds.fridge === 'fridge' && kinds.groc === 'fridge' && kinds.profile === 'user' && kinds.settings === 'user', 'four icons: Food Log, Gym, Food Library / Inventory, Social Hub ' + JSON.stringify(kinds));
    await p.close(); }

  // 5. dots: five at a time, the dot you are on is the exercise you are on
  { const p = await open(base(IDS.map(one)));
    let good = true, said = [];
    for(let i = 0; i < IDS.length; i++){
      await p.evaluate(i => showCard(document.querySelectorAll('#sesBody>.exc')[i], false), i); await sleep(650);
      const r = await p.evaluate(() => { const d = [...document.querySelectorAll('#sesDots .dkdot')], box = document.getElementById('sesDots').getBoundingClientRect();
        const seen = d.filter(x => { const b = x.getBoundingClientRect(); return b.left >= box.left - 1 && b.right <= box.right + 1; }).length;
        return { n: d.length, on: d.findIndex(x => x.classList.contains('on')), cur: +document.getElementById('sesBody').dataset.cur, seen, done: d.map(x => x.classList.contains('done') ? 1 : 0).join('') }; });
      if(r.on !== i || r.cur !== i || r.n !== IDS.length || r.seen < 5 || r.seen > 6) good = false; said.push(JSON.stringify(r));
      if(i === 1) ok(r.done === '011000000', 'finished exercises are marked, the one you are on (finished) too: ' + r.done); }
    ok(good, 'the dot you are on is the exercise you are on, nine exercises, five dots in view' + (good ? '' : ' ' + said.join(' ')));
    await p.close(); }
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
