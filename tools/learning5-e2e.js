#!/usr/bin/env node
// Learning 1.0 batch 5 in the real app (Playwright): (1) no AI key → the Gym Coach's "couldn't answer" line offers Set Up Free AI, which
// opens Settings › AI on Gemini with the key steps open; (2) with no AI, "am I recovered?" is answered from RECOVERY+ (no request);
// (3) the Monday review card shows "What I Learned About You" and one tip; (4) Settings › AI › Test The Coaches runs every question
// against a fake AI and shows the result (nothing saved in the chats). Run: node tools/learning5-e2e.js [--shots DIR]
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; }, shots = arg('--shots');
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms));
const gem = o => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(o) }] } }], usageMetadata: { promptTokenCount: 500, candidatesTokenCount: 60, totalTokenCount: 560 } });
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: shots ? 2 : 1 });
  let aiCalls = 0; await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), r => { const u = r.request().url();
    if(/generativelanguage/.test(u)){ aiCalls++; return r.fulfill({ json: gem({ reply: 'Gym days 2,800 kcal and rest days 2,400 kcal.' }) }); } return r.abort(); });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(() => { localStorage.clear(); const day = k => new Date(Date.now() - k * 864e5 - 3 * 36e5);
    const wk = k => { const st = day(k); return { id: 'w' + k, date: st.toLocaleDateString('en-CA'), start: st.toISOString(), end: new Date(+st + 36e5).toISOString(), mins: 60, name: 'Push', type: 'push',
      exercises: [{ exId: 'bench', sets: Array.from({ length: 5 }, (_, i) => ({ id: 'x' + k + i, type: 'N', w: '80', r: '8', done: true })) }] }; };
    localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.settings.v1', JSON.stringify({}));
    localStorage.setItem('ft.targets.v1', JSON.stringify({ goal: 'bulk', bw: 80, gym: { k: 2800, p: 180, c: 320, f: 80 }, rest: { k: 2400, p: 170, c: 250, f: 75 } }));
    localStorage.setItem('ft.gym.sessions', JSON.stringify([9, 5, 0].map(wk))); });
  await page.goto(`http://localhost:${port}/?r=1`); await sleep(500);
  // (2) no AI: a recovery question answered from RECOVERY+
  await page.evaluate(() => { location.hash = '#gym'; AthleteCheckins.next = () => null; Coach.open('gym'); }); await sleep(500);
  const say = async text => { await page.evaluate(x => { const ta = $('coachIn'); ta.value = x; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); }, text);
    await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 20000 }); await sleep(300); };
  await say('am I recovered?');
  const rec = await page.evaluate(() => $('coachList').innerText);
  ok(/Still recovering: Chest/.test(rec) && aiCalls === 0, `no AI: "am I recovered?" is answered from RECOVERY+ (${(rec.match(/Still recovering[^|]{0,60}/) || [''])[0]})`);
  // (1) no key: a question only the AI can answer → Set Up Free AI → Settings › AI, Gemini, the steps open
  await say('write me a short poem about the ocean');
  ok(await page.evaluate(() => !!document.querySelector('#coachList [data-aisetup]')), 'no key: the "couldn\'t answer" line offers Set Up Free AI');
  if(shots) await page.screenshot({ path: path.join(shots, 'l5_nokey.png') });
  await page.evaluate(() => document.querySelector('#coachList [data-aisetup]').click()); await sleep(900);
  const st = await page.evaluate(() => ({ open: $('ovSAI').classList.contains('open'), guide: !!($('ovSAI').querySelector('details.guide') || {}).open, gem: !$('sGemOnly').classList.contains('hide'),
    note: /free tier/.test($('ovSAI').textContent), exam: !!$('exStart') }));
  ok(st.open && st.guide && st.gem && st.note, `Set Up Free AI opens Settings › AI on Gemini with the steps open and the free-tier note (${JSON.stringify(st)})`);
  if(shots) await page.screenshot({ path: path.join(shots, 'l5_setup.png') });
  // (4) the exam, with a (fake) key
  await page.evaluate(() => { $('exStart').click(); }); await sleep(200);
  ok(await page.evaluate(() => /needs an AI key/.test($('exOut').textContent)), 'Test The Coaches without a key says it needs one (no request)');
  await page.evaluate(() => { settings.geminiKey = 'test-key'; Store.save('settings', settings); }); const n0 = aiCalls, chats0 = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(k => /chat/i.test(k)).map(k => localStorage.getItem(k).length)));
  await page.evaluate(() => $('exStart').click());
  await page.waitForFunction(() => /Passed \d+ of \d+/.test($('exOut').textContent), null, { timeout: 60000 });
  const ex = await page.evaluate(() => ({ t: $('exOut').textContent, fails: $('exOut').querySelectorAll('li').length, btn: $('exStart').textContent }));
  ok(/Passed \d+ of \d+/.test(ex.t) && aiCalls - n0 >= 15 && ex.btn === 'Start Test', `the exam asks every question and shows the result (${ex.t.slice(0, 40)}; ${aiCalls - n0} requests, ${ex.fails} listed)`);
  ok(await page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(k => /chat/i.test(k)).map(k => localStorage.getItem(k).length))) === chats0, 'the exam writes nothing into the chats');
  if(shots){ await page.evaluate(() => { const d = $('exOut').querySelector('details'); if(d) d.open = true; $('exOut').scrollIntoView(); }); await sleep(200); await page.screenshot({ path: path.join(shots, 'l5_exam.png') }); }
  // (3) the Monday review card: "What I Learned About You" + one tip
  await page.evaluate(() => { document.querySelectorAll('.overlay.open').forEach(o => close(o.id)); Coach.dismiss('chef'); location.hash = '#today';
    AthleteCheckins.next = c => c === 'food' ? { key: 'weekly:food:x', coach: 'food', text: t('ciWeekFood'), ask: t('ciWeekFoodAsk'), chart: null, learned: ['Your real maintenance is about 2,900 kcal.', 'You eat about the same every day.'], hint: { k: 'weigh', text: t('ciHintWeigh') } } : null;
    Coach.open('chef'); }); await sleep(800);
  const wk = await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .cicard')].pop(); return c ? { t: c.textContent, li: c.querySelectorAll('.cilearn li').length, hint: !!c.querySelector('.cihint') } : null; });
  ok(wk && /What I Learned About You/.test(wk.t) && wk.li === 2 && wk.hint, `the Monday review shows what the app learned and one tip (${wk && wk.li} lines)`);
  if(shots){ await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .cicard')].pop(); if(c) c.scrollIntoView(); }); await sleep(200); await page.screenshot({ path: path.join(shots, 'l5_weekly.png') }); }
  await sleep(400); await page.reload({ waitUntil: 'load' }); await sleep(500); await page.evaluate(() => Coach.open('chef')); await sleep(600);
  ok(await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .cicard')].pop(); return !!c && c.querySelectorAll('.cilearn li').length === 2 && !!c.querySelector('.cihint'); }), 'after a restart the Monday review comes back with its lines and tip');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
