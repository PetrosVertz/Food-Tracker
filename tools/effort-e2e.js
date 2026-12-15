#!/usr/bin/env node
// Effort connected to the app's systems, in the real app (Playwright): the Finished Workout slider (drag + tap) saves ses.effort, the Gym Coach's
// note under it when the rating and the results disagree, RECOVERY+ hours follow the rating, and the Edit Workout window sets / changes / clears it
// in its ONE save (Cancel changes nothing; an old workout without a rating stays without one).
// Run: node tools/effort-e2e.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
const day = n => { const d = new Date(Date.now() - n * 864e5); return d.toISOString().slice(0, 10); };
const at = (n, h) => new Date(Date.now() - n * 864e5 - h * 36e5).toISOString();
const S = (id, w, r) => ({ id, type: 'N', w: String(w), r: String(r), done: true });
const ses = (id, n, w, o) => ({ id, date: day(n), start: at(n, 2), end: at(n, 1), mins: 60, name: 'Push', type: 'push', tplId: 'tA', prs: [], kcal: 200, vol: w * 24,
  exercises: [{ exId: 'bench', reps: '8', rest: 90, sets: [S(id + 'a', w, 8), S(id + 'b', w, 8), S(id + 'c', w, 8)] }], ...o });
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await page.evaluate(([s, w]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.weights.v1', JSON.stringify({ [w]: 80 }));
    localStorage.setItem('ft.gym.sessions', JSON.stringify(s)); }, [[ses('s1', 6, 80), ses('s2', 0.2, 70)], day(20)]);
  await page.goto(`http://localhost:${port}/?r=1`, { waitUntil: 'load' }); await page.waitForTimeout(3000);
  const stored = () => page.evaluate(() => localStorage.getItem('ft.gym.sessions'));
  const ef = id => page.evaluate(id => { const s = JSON.parse(localStorage.getItem('ft.gym.sessions')).find(x => x.id === id); return 'effort10' in s ? s.effort10 : 'effort' in s ? 'old' + s.effort : 'none'; }, id);   // effort10: a step 1-10; old: a 6-level rating from before Dec 2026
  const changes = () => page.evaluate(() => { window.__chg = []; if(!window.__chgOn){ window.__chgOn = 1; Store.onChange(n => window.__chg.push(n)); } });
  const hours = () => page.evaluate(() => { RecoveryPlus.invalidate(); const r = RecoveryPlus.compute(), tr = r.tr || r; return tr.heads.chest_mid.hours; });
  const summary = async id => { await page.evaluate(id => showSummary(sessions.find(s => s.id === id)), id); await page.waitForTimeout(400); };

  const h0 = await hours();
  const rank = () => page.evaluate(() => JSON.stringify([rankNow(['bench']), typeof tierFor === 'function' ? tierFor('bench') : null]));
  const r0 = await rank();
  // ---- Finished Workout: the slider, not rated yet
  await summary('s2');
  ok(await page.$('#smBody .eftrack.none') && await ef('s2') === 'none', 'Finished Workout: not rated; nothing saved yet');
  ok(await page.evaluate(() => document.querySelector('#smBody .efv').textContent === '' && getComputedStyle(document.querySelector('#smBody .efthumb')).opacity === '1'), 'not rated: no word over the slider, but the white knob is on the track (it reads as a slider)');
  await page.evaluate(() => document.querySelector('#smBody').scrollTop = 200); await page.waitForTimeout(150);
  ok(await ef('s2') === 'none', 'scrolling the window does not rate the workout');
  ok(await page.evaluate(() => !document.querySelector('#smBody .efnote')), 'no explaining line under the slider');
  // drag the thumb all the way to Brutal
  const tr = await page.$('#smBody .eftrack'); await tr.scrollIntoViewIfNeeded(); const b = await tr.boundingBox();
  await page.mouse.move(b.x + 10, b.y + b.height / 2); await page.mouse.down(); for(let i = 1; i <= 12; i++) await page.mouse.move(b.x + 10 + (b.width - 14) * i / 12, b.y + b.height / 2); await page.mouse.up(); await page.waitForTimeout(300);
  ok(await ef('s2') === 10 && await page.evaluate(() => document.querySelector('#smBody .efv').textContent === 'Max'), 'drag to the end: saved as step 10, the word is Max');
  ok(await page.evaluate(() => !document.querySelector('#smBody .efnote')), 'Max with less volume than last time: still no explaining line (owner: no explaining)');
  const h6 = await hours();
  ok(await rank() === r0, 'ranks do not read Effort: the same rank with or without a Max rating');
  // tap Low (the first of the 5 words)
  await page.click('#smBody .eftrack [data-ef="1"]'); await page.waitForTimeout(250);
  ok(await ef('s2') === 2 && await page.evaluate(() => document.querySelector('#smBody .efv').textContent === 'Low'), 'tap Low: saved as step 2 (the word\'s middle), the word is Low');
  const h1 = await hours();
  ok(h6 >= h0 && h1 <= h0 && h6 - h0 <= 2 && h0 - h1 <= 2 && h6 > h1, `RECOVERY+: a small nudge only — Max a little more, Low a little less (chest ${h1} ≤ ${h0} ≤ ${h6} h)`);
  await page.click('#smBody .eftrack [data-ef="1"]'); await page.waitForTimeout(150);
  ok(await ef('s2') === 2, 'tapping the chosen word again in Finished Workout keeps it (it is cleared only in Edit Workout)');
  // the hidden steps: a drag to about a third of the track saves step 4 (Medium, its upper half); the person sees only the word
  { const t3 = await page.$('#smBody .eftrack'), b3 = await t3.boundingBox(), x3 = b3.x + 13 + (b3.width - 26) * .35;
    await page.mouse.move(b3.x + 14, b3.y + b3.height / 2); await page.mouse.down(); for(let i = 1; i <= 8; i++) await page.mouse.move(b3.x + 14 + (x3 - b3.x - 14) * i / 8, b3.y + b3.height / 2); await page.mouse.up(); await page.waitForTimeout(300);
    const kx = await page.evaluate(() => document.querySelector('#smBody .efthumb').getBoundingClientRect().left);
    ok(await ef('s2') === 4 && await page.evaluate(() => document.querySelector('#smBody .efv').textContent === 'Medium'), 'hidden steps: a third of the way saves step 4; the word shown is Medium');
    ok(Math.abs(kx - (b3.x + (b3.width - 26) * .35)) < 3, 'the knob stays exactly where it was let go (no jump to a step)'); }
  await page.click('#smBody .eftrack [data-ef="1"]'); await page.waitForTimeout(250);

  // ---- Edit Workout: the same slider, saved in the window's one save
  await page.click('#smEditB'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.querySelector('#heEffort .eftrack') && /Low/.test(document.querySelector('#heEffort .efv').textContent)), 'Edit Workout shows the Effort slider with the saved rating');
  const sBefore = await stored(); await page.click('#heEffort [data-ef="4"]'); await page.waitForTimeout(150);
  ok(await stored() === sBefore, 'picking a stage in Edit Workout changes only the draft (nothing saved yet)');
  await page.click('#ovHistEdit [data-close]'); await page.waitForTimeout(250);
  ok(await stored() === sBefore, 'Cancel: nothing saved');
  await summary('s2'); await page.click('#smEditB'); await page.waitForTimeout(300);
  await page.evaluate(() => { delete HE.d.effort; HE.d.effort10 = 2; heEffort(); });   // start from the saved value (the app-wide draft memory may bring the cancelled draft back)
  await page.click('#heEffort [data-ef="4"]'); await page.waitForTimeout(150); await changes();
  await page.click('#heSave'); await page.waitForTimeout(400);
  const chg = await page.evaluate(() => window.__chg.filter(n => n === 'sessions').length);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ft.gym.sessions')).find(x => x.id === 's2'));
  ok(saved.effort10 === 8 && !('effort' in saved) && chg === 1 && saved.edits && saved.edits.length === 1, `Save: the rating is written in ONE save of the workouts (${chg}), with the correction log`);
  ok(saved.exercises[0].sets.length === 3 && saved.date === day(0.2) && saved.id === 's2', 'Save: the rest of the workout stays as it was');
  // clear it: tap the chosen stage again → Not Rated
  await summary('s2'); await page.click('#smEditB'); await page.waitForTimeout(300); await page.evaluate(() => { HE.d.effort10 = 8; heEffort(); });
  await page.click('#heEffort [data-ef="4"]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => document.querySelector('#heEffort .efv').textContent === '' && !!document.querySelector('#heEffort .eftrack.none')), 'tapping the chosen word again clears it: no word');
  await page.click('#heSave'); await page.waitForTimeout(400);
  ok(await ef('s2') === 'none', 'Save: Not Rated removes the rating (never left half-set)');
  // an old workout without a rating: opened and saved with no change → nothing written, still no rating
  const s1Before = await stored(); await summary('s1'); await page.click('#smEditB'); await page.waitForTimeout(300); await page.click('#heSave'); await page.waitForTimeout(300);
  ok(await stored() === s1Before && await ef('s1') === 'none', 'an old workout without Effort: Save with no change writes nothing and invents no rating');
  // drag in Edit Workout
  await summary('s1'); await page.click('#smEditB'); await page.waitForTimeout(300);
  const t2 = await page.$('#heEffort .eftrack'); const b2 = await t2.boundingBox();
  await page.mouse.move(b2.x + 10, b2.y + b2.height / 2); await page.mouse.down(); for(let i = 1; i <= 8; i++) await page.mouse.move(b2.x + 10 + (b2.width * .5) * i / 8, b2.y + b2.height / 2); await page.mouse.up(); await page.waitForTimeout(300);
  const dv = await page.evaluate(() => HE && HE.d.effort10);
  ok(dv >= 5 && dv <= 6, `drag in Edit Workout picks a stage on the draft (${dv}), and the tap after the drag does not clear it`);
  await page.click('#heSave'); await page.waitForTimeout(300);
  ok(await ef('s1') === dv, 'Save after a drag: the rating is saved');
  // a workout rated before Dec 2026 (old 6 levels): shown in the new words (Hard → High, step 6), and opening it rewrites nothing
  await page.evaluate(() => { const L = JSON.parse(localStorage.getItem('ft.gym.sessions')); const s = sessions.find(x => x.id === 's1'); delete s.effort10; s.effort = 4; saveG('ses'); });
  { const sB = await stored(); await summary('s1');
    ok(await page.evaluate(() => document.querySelector('#smBody .efv').textContent === 'High'), 'an old rating (Hard) shows as High');
    ok(await stored() === sB && await ef('s1') === 'old4', 'viewing an old rating never rewrites it'); }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
