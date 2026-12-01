#!/usr/bin/env node
// Logged food cards (My Food Log) open the Log Food editor inside the Edit sheet. Run: node tools/logged-edit-e2e.js
//
//
//
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async (w, h, o = {}) => { const p = await browser.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://localhost:${port}/`);
    await p.evaluate(o => { localStorage.clear(); const d = new Date().toLocaleDateString('en-CA');
      localStorage.setItem('ft.log.v1', JSON.stringify({ [d]: [...Array(1)].map((_, i) => ({ id: 'l' + i, time: '12:00', kind: 'meal', name: 'Food ' + i, amt: 100, unit: 'g', kcal: 300, p: 20, c: 30, f: 5 })) }));
      localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' }));   // the coach pills are greyed out without an AI key
      localStorage.setItem('ft.profile.v1', JSON.stringify({ ach: { v: 1, got: {}, seen: 0 } }));
      localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: o.lang || 'en', lastBackup: new Date().toISOString(), theme: { mode: o.light ? 'light' : 'dark' }, stk: { intro: 1, intro0: 1 } })); }, o);
    await p.goto(`http://localhost:${port}/?r=1`); await sleep(1200); return p; };

  const go = async (p, h, ms = 900) => { await p.evaluate(h => { location.hash = h; }, h); await sleep(ms); };
  for(const [w, h] of [[390, 844], [320, 568]]){
    const p = await open(w, h); await go(p, '#today');
    await p.evaluate(() => { const f = foods[0] || null; const id = 'zz1';
      (dayLog[curDay] = dayLog[curDay] || []).push({ id, time: '12:00', kind: 'food', refId: f ? f.id : 'gone', name: f ? foodName(f) : 'Test Food', amt: 100, unit: 'g', kcal: 200, p: 10, c: 20, f: 5 }); saveLog(); renderAll(); });
    await sleep(300);
    await p.evaluate(() => document.querySelector('#dLog [data-eid="zz1"]').click()); await sleep(500);
    const g = await p.evaluate(() => ({ nw: !!document.querySelector('#amNew .lapill'), kc: document.querySelector('#amNew .lkh').textContent, oldRow: getComputedStyle(document.querySelector('#ovAmt .amrow')).display, oldRes: getComputedStyle(document.getElementById('amRes')).display, v: document.querySelector('#amNew .lan').value }));
    ok(g.nw && g.oldRow === 'none' && g.oldRes === 'none', `${w}: a logged food opens the new editor, the old amount row is hidden`);
    ok(g.v === '100', `${w}: the amount starts at the logged amount (${g.v})`);
    await p.click('#amNew [data-lstep="1"]'); await sleep(200);
    const s = await p.evaluate(() => ({ v: document.querySelector('#amNew .lan').value, kc: document.querySelector('#amNew .lkh').textContent, a: document.getElementById('amAmt').value }));
    ok(+s.v > 100 && +s.a === +s.v, `${w}: + changes the amount (${s.v}) and the saved field follows (${s.a})`);
    ok(await p.evaluate(() => { const b = document.querySelector('#amNew [data-ldd]'); b.click(); return !document.querySelector('#amNew .ldm').classList.contains('hide'); }), `${w}: the unit list opens`);
    await p.click('#amNew [data-ldd]'); await sleep(100);
    const bx = await p.evaluate(() => { const r = document.querySelector('#amNew .lrow').getBoundingClientRect(); return { l: r.left, r: r.right, vw: innerWidth }; });
    ok(bx.l >= 0 && bx.r <= bx.vw, `${w}: the editor fits the screen width`);
    await p.click('#amSave'); await sleep(300);
    const e = await p.evaluate(() => (dayLog[curDay] || []).find(x => x.id === 'zz1'));
    ok(e && e.amt > 100, `${w}: Save writes the new amount (${e && e.amt})`);
    await p.evaluate(() => document.querySelector('#dLog [data-eid="zz1"]').click()); await sleep(400);
    ok(await p.evaluate(() => [...document.querySelectorAll('#ovAmt .sback')].filter(b => b.offsetParent).length === 1 && /Discard/.test(document.querySelector('#ovAmt .actions [data-close]').textContent) && !document.getElementById('amTitle').offsetParent && !!document.querySelector('#amNew #amTimeRow') && !!document.querySelector('#amNew .actions #amSave')), `${w}: one back arrow (in the card), Discard + Save pills, time pill inside the card, no sheet title`);
    await p.fill('#amNew .lan', '200'); await p.click('#ovAmt .actions [data-close]'); await sleep(300);
    ok(await p.evaluate(() => (dayLog[curDay] || []).find(x => x.id === 'zz1').amt === 110), `${w}: Discard keeps the old amount`);
    await p.close();
  }
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close(); srv.close(); console.log(fails ? fails + ' check(s) failed' : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
