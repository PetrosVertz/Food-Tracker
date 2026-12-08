#!/usr/bin/env node
// Refinement Patch 39 (#43, Q34, Q35): the coaches change logged foods / the running workout when clearly asked, in the real app, with a FAKE
// Gemini (no key, no credits). Food Coach: half amount, identical foods, delete / cancel, invalid unit and amount, repeated request, stale question,
// undo, the AI's "edit" checked, offline. Gym Coach: swap after a completed set in the live workout (DOM), undo, invalid reps.
// Run from the repo root:  node tools/coach-actions-e2e.js     (tools/check.js --boot runs it). Exit code 1 = a case failed.

const fs = require('fs');
const path = require('path');
const http = require('http');
const root = path.resolve(__dirname, '..');

let fails = 0;
const ok = m => console.log('ok    ' + m);
const fail = m => { fails++; console.log('FAIL  ' + m); };
const chk = (c, m) => (c ? ok(m) : fail(m));

const AI = { mode: 'ok', calls: 0, prompts: [] };
const gem = obj => ({ status: 200, body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 100, totalTokenCount: 1000 } }) });
function answer(prompt) {
  AI.prompts.push(prompt);
  const msg = (prompt.match(/User: """([\s\S]*?)"""/) || [])[1] || '';
  const list = (prompt.match(/Logged \(\d+\):\n([\s\S]*?)(?:\n[A-Z]|\nReturn|$)/) || [])[1] || '';
  const nOf = re => { const l = list.split('\n').find(x => re.test(x)); return l ? +l.split('.')[0] : 0; };
  if (/two thirds/i.test(msg)) return gem({ intent: 'edit', reply: 'Two thirds of the chicken it is.', edits: [{ n: nOf(/chicken/i), op: 'scale', factor: 2 / 3, amount: null }] });
  if (/number nine/i.test(msg)) return gem({ intent: 'edit', reply: 'Done!', edits: [{ n: 9, op: 'delete' }] });
  return gem({ intent: 'log', reply: 'Got it.', complex: false, items: [{ text: msg, name: 'banana', name_en: 'banana', brand: '', qty: null, unit: null, grams: 60, ml: false, kcal: 89, protein: 1, carbs: 23, fat: 0.3, stated: null }] });
}

(async () => {
  let pw; try { pw = require('playwright'); } catch { console.log('note  Playwright not installed: coach-actions-e2e skipped'); process.exit(process.argv.includes('--strict') ? 1 : 0); }
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const port = srv.address().port, browser = await pw.chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(/generativelanguage\.googleapis\.com/, async route => {
    const url = route.request().url();
    if (/models\?pageSize/.test(url)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: ['gemini-flash-latest'].map(n => ({ name: 'models/' + n, supportedGenerationMethods: ['generateContent'] })) }) });
    AI.calls++;
    if (AI.mode === 'down') return route.abort('failed');
    const body = JSON.parse(route.request().postData() || '{}'), prompt = (((body.contents || [])[0] || {}).parts || [])[0].text || '';
    const a = answer(prompt); return route.fulfill({ status: a.status, contentType: 'application/json', body: a.body });
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await page.evaluate(() => { settings.geminiKey = 'test-key'; settings.model = 'gemini-flash-latest'; Store.save('settings', settings);
    targets = { gym: { k: 2800, p: 180, c: 320, f: 80 }, rest: { k: 2400, p: 170, c: 250, f: 75 } }; Store.save('targets', targets);
    const E = (id, time, name, amt, unit, kcal, p, c, f) => ({ id, time, kind: 'food', refId: 'r' + id, name, icon: '', amt, unit, kcal, p, c, f, fib: 1, na: 10, k: 100 });
    dayLog[curDay] = [E('e1', '08:00', 'Coffee', 200, 'ml', 4, 0.2, 0, 0), E('e2', '09:00', 'Cooked White Rice', 250, 'g', 325, 6.8, 70, 0.8),
      E('e3', '11:00', 'Coffee', 200, 'ml', 4, 0.2, 0, 0), E('e4', '13:00', 'Chicken Breast', 210, 'g', 347, 65, 0, 7.6)];
    saveLog(); renderAll(); Coach.open('chef'); });
  await page.waitForTimeout(400);

  const send = async (txt, id) => { const c0 = AI.calls;
    await page.evaluate(x => { const ta = $('coachIn'); ta.value = x; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); }, txt);
    await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 20000 }); await page.waitForTimeout(80);
    return page.evaluate(c0 => { const bots = [...document.querySelectorAll('#coachList .cmsg.bot')], last = bots[bots.length - 1];
      const cards = [...document.querySelectorAll('#coachList .ccard')], lc = cards[cards.length - 1];
      return { text: [...document.querySelectorAll('#coachList .cmsg.bot .ctext')].map(e => e.textContent).slice(-2).join(' | '),
        card: lc ? { done: (lc.querySelector('.ccdone') || {}).textContent || '', undo: !!lc.querySelector('[data-cundo]'), btns: [...lc.querySelectorAll('.ccacts .ccbtn')].map(b => b.textContent.trim()), cid: lc.dataset.cid, title: (lc.querySelector('.cchead b, .cchead strong, b') || {}).textContent || '' } : null,
        nCards: cards.length, calls: 0 }; }, c0).then(r => ({ ...r, calls: AI.calls - c0 }));
  };
  const log = () => page.evaluate(() => (dayLog[curDay] || []).map(e => ({ id: e.id, name: e.name, amt: e.amt, kcal: e.kcal, p: e.p })));
  const saved = () => page.evaluate(() => JSON.stringify(Store.load('dayLog', {})[curDay] || []) === JSON.stringify(dayLog[curDay] || []));
  const click = (cid, label) => page.evaluate(([cid, label]) => { const b = [...document.querySelectorAll(`#coachList [data-cid="${cid}"] .ccbtn`)].find(x => x.textContent.trim() === label); if (b) b.click(); return !!b; }, [cid, label]);
  const undo = cid => page.evaluate(cid => { const b = document.querySelector(`#coachList [data-cid="${cid}"] [data-cundo]`); if (b) b.click(); return !!b; }, cid);
  // Coaches 2.0 (D18): every change is a Discard / Apply card; apply(r) presses Apply on the newest card and reads it again
  const cardOf = cid => page.evaluate(cid => { const lc = document.querySelector(`#coachList [data-cid="${cid}"]`); return lc ? { done: (lc.querySelector('.ccdone') || {}).textContent || '', undo: !!lc.querySelector('[data-cundo]'), btns: [...lc.querySelectorAll('.ccacts .ccbtn')].map(b => b.textContent.trim()), cid } : null; }, cid);
  const lastCid = () => page.evaluate(() => { const cs = [...document.querySelectorAll('#coachList .ccard')]; return cs.length ? cs[cs.length - 1].dataset.cid : null; });
  const apply = async r0 => { const cid = await lastCid(); await click(cid, 'Apply'); await page.waitForTimeout(80); return { ...r0, card: await cardOf(cid) }; };
  const L0 = await log(), kcal0 = await page.evaluate(() => dayTotals(curDay).kcal);

  // 1. half amount: done at once, on the phone, ids kept, saved, totals and Athlete OS follow, Undo on the card
  let r = await send('I had half the rice');
  chk(r.card && r.card.btns.join() === 'Discard,Apply' && (await log()).find(e => e.id === 'e2').amt === 250, 'half: first a Discard / Apply card, nothing changed yet');
  r = await apply(r); let L = await log();
  const rice = L.find(e => e.id === 'e2');
  chk(rice && rice.amt === 125 && rice.kcal === 163 && Math.abs(rice.p - 3.4) < 0.01 && r.calls === 0, `half: rice 250 → ${rice && rice.amt} g, ${rice && rice.kcal} kcal, same id, no AI call`);
  chk(r.card && /Done/.test(r.card.done) && r.card.undo, 'half: after Apply the card shows Done with Undo (after the change was saved)');
  chk(await saved() && await page.evaluate(k => dayTotals(curDay).kcal === k - 162, kcal0), 'half: saved, and the day totals dropped by 162 kcal');
  chk(await page.evaluate(() => AthleteEvents.recent ? AthleteEvents.recent().some(e => e.type === 'nutrition.meal_edited' && e.entry === 'e2') : true), 'half: Athlete OS sees nutrition.meal_edited for that entry (central Store save)');
  // 2. repeated request: asks first, nothing changes
  r = await send('I had half the rice');
  chk((await log()).find(e => e.id === 'e2').amt === 125 && r.card && r.card.btns.includes('Discard'), 'repeat: the same request again is a new card and changes nothing by itself');
  await click(r.card.cid, 'Discard');
  // 3. undo of the half: back exactly
  const halfCid = await page.evaluate(() => [...document.querySelectorAll('#coachList .ccard')].find(c => /Change/.test(c.textContent) && c.querySelector('[data-cundo]')).dataset.cid);
  await undo(halfCid); await page.waitForTimeout(60);
  chk(JSON.stringify(await log()) === JSON.stringify(L0) && await saved(), 'undo: the rice is back to 250 g exactly, saved');
  // 4. two identical foods: asks which (a button per entry + Not Now); Not Now = nothing
  r = await send('delete the coffee');
  chk(r.card && r.card.btns.length === 3 && /08:00/.test(r.card.btns[0]) && /11:00/.test(r.card.btns[1]) && JSON.stringify(await log()) === JSON.stringify(L0), 'identical foods: "delete the coffee" asks which (08:00 / 11:00 / Not Now), nothing deleted yet');
  await click(r.card.cid, 'Not Now'); await page.waitForTimeout(60);
  chk(JSON.stringify(await log()) === JSON.stringify(L0), 'cancel: Not Now deletes nothing');
  r = await send('remove the coffee from my log');
  await click(r.card.cid, r.card.btns[1]); await page.waitForTimeout(60);
  chk((await log()).length === 4, 'identical foods: tapping 11:00 picks it; the Apply card comes next, nothing deleted yet');
  r = await apply(r); L = await log();
  chk(L.length === 3 && !L.some(e => e.id === 'e3') && L.some(e => e.id === 'e1'), 'identical foods: Apply deletes only that coffee');
  await undo(r.card.cid); await page.waitForTimeout(60);
  chk(JSON.stringify(await log()) === JSON.stringify(L0), 'undo: the coffee comes back in the same place');
  // 5. stale question: the entry is swiped away before the button is tapped
  r = await send('delete the coffee');
  await page.evaluate(() => delEntry('e1'));
  await click(r.card.cid, r.card.btns[0]); await page.waitForTimeout(60); r = await apply(r);
  chk(/changed since/.test(r.card.done) && (await log()).length === 3, 'stale: a question answered after that food changed does nothing and says so');
  await page.evaluate(() => { dayLog[curDay].unshift({ id: 'e1', time: '08:00', kind: 'food', refId: 're1', name: 'Coffee', icon: '', amt: 200, unit: 'ml', kcal: 4, p: 0.2, c: 0, f: 0, fib: 1, na: 10, k: 100 }); saveLog(); renderAll(); });
  // 6. ordinal: "the last coffee" = the 11:00 one, deleted at once
  r = await send('Actually, delete the last coffee'); r = await apply(r); L = await log();
  chk(L.length === 3 && !L.some(e => e.id === 'e3') && r.card && /Done/.test(r.card.done) && r.card.undo, '"delete the last coffee": after Apply the 11:00 coffee is deleted, with Undo');
  await undo(r.card.cid);
  // 7. invalid unit / unclear amount / absurd amount / not logged: said, nothing changes
  const L1 = JSON.stringify(await log());
  for (const [m, re] of [['change the last coffee to 100g', /logged in ml/], ['change the chicken to 2', /in grams/], ['change the chicken to 9000g', /does not look right/]]) {
    r = await send(m); chk(JSON.stringify(await log()) === L1 && re.test(r.text) && r.calls === 0, `invalid "${m}": says why, nothing changed`); }
  // Coaches 3.0 A2: a food that is not in the log ("the pizza") may mean something from the chat: with the AI there, the AI reads it
  r = await send('delete the pizza'); chk(JSON.stringify(await log()) === L1 && r.calls >= 1 && !/cannot find pizza/.test(r.text), 'A2: "delete the pizza" with no pizza logged goes to the AI (with the chat); nothing changed');
  AI.mode = 'down'; r = await send('delete the pizza'); AI.mode = 'ok';
  chk(JSON.stringify(await log()) === L1 && /cannot find pizza/.test(r.text), 'A2: the AI fails → the phone\'s reading after all: "cannot find pizza", nothing changed');
  // 8. a set amount
  r = await send('the chicken was 150g, not 210'); r = await apply(r); L = await log();
  chk(L.find(e => e.id === 'e4').amt === 150 && L.find(e => e.id === 'e4').kcal === 248 && r.card.undo, '"the chicken was 150g, not 210": 150 g, macros scaled');
  await undo(r.card.cid);
  // 9. a new food is not an edit
  r = await send('I had half a banana');
  chk(JSON.stringify(await log()) === L1 && r.calls === 1 && await page.evaluate(() => !!logQPrev && logQPrev.state === 'ready'), '"I had half a banana" is a new food (the usual Add card), not a change to the log');
  // 10. the AI's edit: only for a message that sounds like a change; checked; the reply only after the change is saved
  r = await send('please correct the chicken, it was a smaller one, about two thirds');
  chk(r.calls === 1 && (await log()).find(e => e.id === 'e4').amt === 210 && /Two thirds/.test(r.text), 'AI edit: checked, the reply and a card; nothing changed before Apply');
  r = await apply(r); L = await log();
  chk(L.find(e => e.id === 'e4').amt === 140 && r.card && r.card.undo, 'AI edit: Apply does it (chicken 210 → 140 g) with Undo');
  chk(AI.prompts.some(p => /Logged \(4\):/.test(p) && /intent "edit"/.test(p)) && !AI.prompts.filter(p => /User: """I had half a banana"""/.test(p)).some(p => /Logged \(/.test(p)), 'AI edit: the numbered list goes only with a change-like message');
  await undo(r.card.cid);
  r = await send('please correct the rice, it was number nine');
  { const pr = AI.prompts[AI.prompts.length - 1] || ''; chk(/\[card\][^\n]*Food list \([^)]*\): 1\. /.test(pr), 'A4: the chat the coach reads includes earlier cards in words (numbered food list + whether it was added)'); }
  chk(JSON.stringify(await log()) === L1 && /does not look right/.test(r.text) && !/Done!/.test(r.text), 'AI edit with a wrong food number: nothing changed, the AI\'s "Done!" is never shown');
  // 11. offline: a change the phone cannot read is never offered as a new food
  AI.mode = 'down';
  r = await send('please correct the chicken, it was a smaller one');
  chk(JSON.stringify(await log()) === L1 && /didn.t catch that, can you repeat/i.test(r.text) && await page.evaluate(() => !logQPrev || !/correct/.test(logQPrev.mk || '')), 'offline (AI failed): "I didn\'t catch that, can you repeat?" (Coaches 3.0 A1), nothing changed, no Add card');
  r = await send('delete the chicken'); r = await apply(r); L = await log();
  chk(!L.some(e => e.id === 'e4') && r.calls === 0, 'offline: a clear change still works on the phone');
  await undo(r.card.cid); AI.mode = 'ok';

  // ---- Gym Coach in the live workout (Q35): swap after a completed set, seen in the workout screen; Undo; invalid reps ----
  await page.evaluate(() => { Coach.close && Coach.close(); location.hash = '#gym'; startSession({ id: 't', name: 'Push', type: 'push', exercises: [{ exId: 'bench', sets: 3, reps: '8-12', rest: 120 }, { exId: 'squat', sets: 2, reps: '6-10', rest: 180 }] }); });
  await page.waitForTimeout(500);
  await page.evaluate(() => { const z = active.exercises[0].sets.find(s => s.type !== 'W'); z.w = '60'; z.r = '10'; z.done = true; active.cur = 0; saveG('act'); renderSession(); Coach.open('gymlive'); });
  await page.waitForTimeout(400);
  const W0 = await page.evaluate(() => JSON.stringify(active.exercises));
  r = await send('swap bench for dumbbell bench press');
  chk(await page.evaluate(w => JSON.stringify(active.exercises) === w, W0) && r.card && r.card.btns.join() === 'Discard,Apply', 'Q35 live: a Discard / Apply card first, the workout unchanged');
  r = await apply(r);
  const G = await page.evaluate(() => ({ n: document.querySelectorAll('#sesBody .exc').length, ex: active.exercises.map(x => ({ id: x.exId, sets: x.sets.filter(isMainSet).length, done: x.sets.filter(z => z.done).length, reps: x.reps })), saved: JSON.stringify(Store.load('active', null) && Store.load('active', null).exercises) === JSON.stringify(active.exercises) }));
  chk(r.calls === 0 && G.n === 3 && G.ex[0].id === 'bench' && G.ex[0].done === 1 && G.ex[0].sets === 1 && G.ex[1].id === 'db_bench' && G.ex[1].sets === 2 && G.ex[1].done === 0 && G.ex[2].id === 'squat', `Q35 live: the done set stays on Bench, 2 remaining sets move to ${G.ex[1].id} (reps ${G.ex[1].reps}), shown in the workout ${JSON.stringify(G)}`);
  chk(r.card && /Done/.test(r.card.done) && r.card.undo, 'Q35 live: the chat card shows Done with Undo');
  await undo(r.card.cid); await page.waitForTimeout(100);
  chk(await page.evaluate(w => JSON.stringify(active.exercises) === w && document.querySelectorAll('#sesBody .exc').length === 2, W0), 'Q35 live undo: back to Bench with its 3 sets (1 done) and Squat');
  r = await send('change reps to 0');
  chk(await page.evaluate(w => JSON.stringify(active.exercises) === w, W0) && /1 to 50/.test(r.text), 'invalid reps in the live chat: says why, nothing changed');

  chk(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL  crashed: ' + (e && e.stack || e)); process.exit(1); });
