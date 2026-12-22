#!/usr/bin/env node
// Owner 22 Dec 2026: page tips in the real app. A coach points at a page that is not used yet (a dot on the coach, then a card with Not Now / Open);
// Open shrinks the chat and shows the page; a restart keeps the Food Coach card. No AI call. The clock is a fixed Wednesday (no weekly / monthly
// review in the way). Run: node tools/pagetips-e2e.js   (SHOT=dir saves pictures)
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await pw.chromium.launch(), errs = []; let aiCalls = 0;
  for(const lang of ['en', 'el']){
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.clock.install({ time: new Date('2026-12-16T12:00:00') });
    await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), r => { if(/generativelanguage|anthropic|openai|openrouter/.test(r.request().url())) aiCalls++; return r.abort(); });
    const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
    await page.goto(`http://localhost:${port}/`);
    await page.evaluate(lang => { localStorage.clear(); const day = k => { const d = new Date(); d.setDate(d.getDate() - k); d.setHours(18, 0, 0, 0); return d; }, ds = k => day(k).toLocaleDateString('en-CA');
      localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang, lastBackup: new Date().toISOString(), seen: { from: ds(30), p: {} } }));
      localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', height: 180, age: 30 }));
      localStorage.setItem('ft.gym.sessions', JSON.stringify([9, 7, 5, 3].map(k => ({ id: 'w' + k, date: ds(k), start: day(k).toISOString(), end: new Date(+day(k) + 36e5).toISOString(), mins: 60, name: 'Legs', type: 'legs',
        exercises: [{ exId: 'squat', sets: [0, 1, 2].map(i => ({ id: 'x' + k + i, type: 'N', w: '80', r: '8', done: true })) }] }))));
      const log = {}; for(let i = 1; i <= 6; i++) log[ds(i)] = [1, 2, 3].map(j => ({ id: 'e' + i + j, kind: 'food', name: 'Rice', kcal: 800, p: 60, c: 80, f: 20, time: '12:30' })); localStorage.setItem('ft.log.v1', JSON.stringify(log)); }, lang);
    await page.goto(`http://localhost:${port}/?r=1`); await sleep(500);
    const card = () => page.evaluate(() => { const c = document.querySelector('#coachList .ccard.cicard'); return c ? { txt: c.textContent, n: c.querySelectorAll('.ccacts .ccbtn').length } : null; });
    for(const [id, tab, kind, word, hash] of [['gym', '#gym', 'gym', lang === 'el' ? /Πρόοδος/ : /Progress/, '#gym-prog'], ['chef', '#today', 'food', lang === 'el' ? /Γεύματα/ : /Meals/, '#mymeals']]){
      await page.evaluate(h => { document.querySelectorAll('.overlay.open').forEach(o => close(o.id)); location.hash = h; }, tab); await sleep(400);
      const nx = await page.evaluate(k => { const n = AthleteCheckins.next(k); return n && n.key; }, kind); ok(nx === 'page:' + hash.slice(1), `${lang} ${id}: the next check-in is the page tip (${nx})`);
      await page.evaluate(() => Coach.nudge()); ok(await page.evaluate(id => document.getElementById('cp-' + id).classList.contains('new'), id), `${lang} ${id}: a dot shows on the coach`);
      await page.click('#cp-' + id); await sleep(700);
      let c = await card(); ok(c && word.test(c.txt) && c.n === 2, `${lang} ${id}: the card names the page, with two buttons (${c && c.txt.slice(0, 70)})`);
      if(process.env.SHOT) await page.screenshot({ path: path.join(process.env.SHOT, `tip-${lang}-${id}.png`) });
      if(id === 'chef'){ await page.reload(); await sleep(600); await page.evaluate(() => { location.hash = '#today'; }); await sleep(300); await page.evaluate(() => Coach.open('chef')); await sleep(700);
        c = await card(); ok(c && c.n === 2, `${lang} chef: after a restart the card still has its buttons`); }
      await page.click('#coachList .ccard.cicard .ccacts .ccbtn.pri'); await sleep(900);
      const st = await page.evaluate(() => ({ h: location.hash, open: [...document.querySelectorAll('.overlay.open')].map(o => o.id), seen: ui.seen.p })); ok(st.h === hash && !st.open.length && st.seen[hash.slice(1)], `${lang} ${id}: Open shows ${hash} with the chat out of the way (${st.h} ${st.open})`);
      if(process.env.SHOT) await page.screenshot({ path: path.join(process.env.SHOT, `page-${lang}-${id}.png`) });
      ok(await page.evaluate(k => { profile.checkins.day = {}; const n = AthleteCheckins.next(k); return !n || !n.page; }, kind), `${lang} ${id}: no other page tip this week`); }
    await ctx.close(); }
  ok(aiCalls === 0, 'no AI request'); ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
