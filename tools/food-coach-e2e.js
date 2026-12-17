#!/usr/bin/env node
// Food Coach 2.0 end to end, in a real browser, with a FAKE Gemini (no key, no credits): the whole chat → card → Add → memory path.
// Run from the repo root:  node tools/food-coach-e2e.js      (tools/check.js --boot runs it too). Exit code 1 = a case failed.
// Prints the answer times (p50 / p95) per path so speed changes are visible.

const fs = require('fs');
const path = require('path');
const http = require('http');
const root = path.resolve(__dirname, '..');

let fails = 0;
const ok = m => console.log('ok    ' + m);
const fail = m => { fails++; console.log('FAIL  ' + m); };

// ---- the fake AI: decides from the prompt; mode switches failures on ----
const AI = { mode: 'ok', calls: 0, web: 0, last: '', mealPrompts: [] };
const gem = (obj, usage) => ({ status: 200, body: JSON.stringify({ candidates: [{ content: { parts: [{ text: typeof obj === 'string' ? obj : JSON.stringify(obj) }] } }], usageMetadata: usage || { promptTokenCount: 900, candidatesTokenCount: 200, totalTokenCount: 1100 } }) });
const item = (text, name, grams, kcal, protein, carbs, fat, extra) => ({ text, name, name_en: name, brand: '', qty: null, unit: null, grams, ml: false, kcal, protein, carbs, fat, stated: null, ...(extra || {}) });
const plan = (n) => ({ meals: Array.from({ length: n || 2 }, (_, i) => ({ time: ['19:30', '21:30'][i] || '20:00', title: ['Chicken and rice', 'Greek yoghurt with honey'][i] || 'Eggs on toast',
  items: [{ name: ['chicken breast', 'greek yoghurt'][i] || 'eggs', name_en: ['chicken breast', 'greek yoghurt'][i] || 'eggs', grams: 150, from: 'foods' }], kcal: 300, protein: 30, carbs: 25, fat: 8, why: 'fits what is left' })), tip: '' });
function answer(prompt){
  // the recognised-dish prompt (js/meal.js): recorded so the personality check can read what was really sent
  const dish = (prompt.match(/The user's new message: """([\s\S]*?)"""/) || [])[1];
  if(dish !== undefined){ AI.mealPrompts.push(prompt);
    if(/broken/i.test(dish)) return gem({ intent: 'log', reply: 'Got it.', complex: true, title: 'Gyro', parts: [] });   // unusable: no parts
    if(/ok before|is a gyro|είναι καλό/i.test(dish)) return gem({ intent: 'answer', reply: 'It works if it is a few hours before; keep the fries small.', parts: [] });
    return gem({ intent: 'log', reply: 'Classic. Here is the pita split up.', complex: true, title: 'Pork Gyro Pita', assumed: 'medium pita, no tzatziki', range: true,
      parts: [{ name: 'pita bread', role: 'bread', grams: 75, cook: 'grilled', optional: false, kcal: 218, protein: 6, carbs: 37.5, fat: 4.5 }, { name: 'pork gyro', role: 'meat', grams: 90, cook: 'grilled', optional: false, kcal: 230, protein: 18, carbs: 2, fat: 17 },
        { name: 'fries', role: 'fries', grams: 40, cook: 'fried', optional: false, kcal: 125, protein: 1.5, carbs: 16, fat: 6 }] }); }
  if(/You plan a day of eating|you plan the rest of the day's eating/.test(prompt)){ AI.planPrompt = prompt;
    if(/They asked: """[^"]*95 g/.test(prompt)) return gem({ ...plan(3), pick: true });   // owner 9 Dec 2026: alternatives for one meal
    return gem(plan(2)); }
  if(/Find these branded foods/.test(prompt)){ AI.web++; return gem({ items: [{ i: 0, found: true, name: 'White Chocolate Protein Bar', brand: 'Snickers', kcal: 368, protein: 35, carbs: 33, fat: 14, fiber: 2, unit: 'g', assumed: '1 bar = 57 g' }] }); }
  const msg = (prompt.match(/User: """([\s\S]*?)"""/) || [])[1] || '';
  AI.last = msg;
  // Coaches 4.0 (owner 16 Dec 2026, "it's still the same"): a food that was added, then corrected
  if(/stuffed patty/i.test(msg) && !/protein/i.test(msg)) return gem({ intent: 'log', reply: 'Here is the patty.', complex: false, items: [item('stuffed patty', 'Stuffed Patty', 200, 270, 12, 6, 22)] });
  if(/patty protein is too low/i.test(msg)) return gem({ intent: 'log', reply: 'Yes, that was low.', complex: false, items: [item('stuffed patty', 'Stuffed Patty', 200, 300, 22, 4, 22)] });
  if(/patty protein was wrong/i.test(msg)){ const n = +((prompt.match(/^(\d+)\. \d\d:\d\d Stuffed Patty/m) || [])[1] || 0); return gem({ intent: 'edit', reply: 'You are right, it was low.', complex: false, items: [], edits: [{ n, op: 'nutrition', factor: null, amount: null, kcal: null, protein: 50, carbs: null, fat: null }] }); }
  if(/snickers/i.test(msg)) return gem({ intent: 'log', reply: 'Nice post-gym haul. Here it is.', complex: false, items: [
    item('250g chicken breast', 'chicken breast', 250, 165, 31, 0, 3.6, { qty: 250, unit: 'g' }),
    item('tomato sauce', 'tomato sauce', 80, 50, 1.5, 8, 1.5),
    item('white chocolate Snickers protein bar', 'white chocolate protein bar', 57, 380, 35, 35, 14, { brand: 'Snickers', qty: 1, unit: 'piece', stated: { protein: 20 } }),
    item('one protein toast', 'protein toast', 60, 250, 20, 25, 6, { qty: 1, unit: 'piece' }) ] });
  if(/chicken and rice/i.test(msg)) return gem({ intent: 'log', reply: 'Solid post-workout plate: protein plus carbs to refill. A bit of veg next time and it is textbook.', complex: false, items: [
    item('chicken', 'chicken breast', 200, 165, 31, 0, 3.6), item('rice', 'cooked white rice', 250, 130, 2.7, 28, 0.3) ] });
  if(/ok before/i.test(msg)) return gem({ intent: 'answer', reply: 'It works if it is a few hours before; keep the fries small.', complex: false, items: [] });
  if(/any thoughts/i.test(msg)) return gem({ intent: 'suggest', reply: 'Something with protein and a few carbs would fit nicely.', complex: false, items: [], meals: plan(1).meals });
  if(/is fruit sugar bad/i.test(msg)) return gem({ intent: 'answer', reply: 'Not for most people: whole fruit comes with fibre and water, so it is fine.', complex: false, items: [] });
  if(/broken json/i.test(msg)) return gem('this is not json');
  if(/plain words reply/i.test(msg)) return gem('Sounds like a solid day so far, keep the protein coming.');
  if(/cut off reply/i.test(msg)) return gem('{"intent":"chat","reply":"You are doing well today, about 40 g of protein left to');
  return gem({ intent: 'log', reply: 'Got it.', complex: false, items: [item(msg, msg.slice(0, 30), 100, 200, 10, 20, 8)] });
}

(async () => {
  let pw; try { pw = require('playwright'); } catch { console.log('note  Playwright not installed: food-coach-e2e skipped'); process.exit(process.argv.includes('--strict') ? 1 : 0); }
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const port = srv.address().port, browser = await pw.chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(/generativelanguage\.googleapis\.com/, async route => {
    const url = route.request().url();
    if (/models\?pageSize/.test(url)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.5-flash'].map(n => ({ name: 'models/' + n, supportedGenerationMethods: ['generateContent'] })) }) });
    AI.calls++;
    if (AI.mode === 'quota') return route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ error: { message: 'You exceeded your current quota', details: [{ retryDelay: '50s' }] } }) });
    if (AI.mode === 'down') return route.abort('failed');
    if (AI.mode === 'slow') { await new Promise(r => setTimeout(r, 12000)); return route.fulfill({ status: 503, body: '{}' }); }
    const body = JSON.parse(route.request().postData() || '{}'), prompt = (((body.contents || [])[0] || {}).parts || [])[0].text || '';
    const a = answer(prompt); await new Promise(r => setTimeout(r, 120));   // a quick model
    return route.fulfill({ status: a.status, contentType: 'application/json', body: a.body });
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  // the clock is a Monday morning, the same every run: Monday's weekly check-in card is in the chat (it once made the restart check fail only on Mondays)
  await page.clock.install({ time: new Date('2026-12-07T10:00:00') });
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await page.evaluate(() => { settings.geminiKey = 'test-key'; settings.model = 'gemini-flash-latest'; Store.save('settings', settings);
    targets = { gym: { k: 2800, p: 180, c: 320, f: 80 }, rest: { k: 2400, p: 170, c: 250, f: 75 } }; Store.save('targets', targets); });
  await page.evaluate(() => Coach.open('chef')); await page.waitForTimeout(400);

  // send one message, wait until the robot has answered; returns { ms, calls, cards, text }
  async function send(txt){
    const c0 = AI.calls, w0 = AI.web, t0 = Date.now();
    await page.evaluate(x => { const ta = $('coachIn'); ta.value = x; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); }, txt);
    await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 });
    const ms = Date.now() - t0;
    const st = await page.evaluate(() => ({ cards: (document.querySelector('#coachList [data-more]') && document.querySelector('#coachList [data-more]').click(), document.querySelectorAll('#coachList .lqcard').length), text: [...document.querySelectorAll('#coachList .cmsg.bot .ctext')].map(e => e.textContent).pop() || '' }));
    return { ms, calls: AI.calls - c0 - (AI.web - w0), ...st };   // blocking calls only (the label check runs in the background)
  }
  const last = () => page.evaluate(() => { const m = logQPrev; if (!m) return null;
    return { state: m.state, can: logQCanAdd(m), rows: m.items.map(it => ({ name: it.st ? it.st.info.name : it.name, src: it.src, g: it.st ? Math.round(lwCalc(it.st).g) : null, kcal: it.st ? lwCalc(it.st).kcal : null, p: it.st ? lwCalc(it.st).p : null, chk: !!it.chk })) }; });
  const addBtn = () => page.evaluate(() => { const x = FC[logQPrev.id], el = document.querySelector(`#coachList [data-cid="${x.card.cid}"] .ccbtn.pri`); return el ? el.disabled : null; });
  const times = {};
  const rec = (p, ms) => { (times[p] = times[p] || []).push(ms); };

  // 1. the example message: 4 foods, quantities kept, 20 g protein is not the weight, one AI call
  let r = await send('Had 250g chicken breast in tomato sauce, a white chocolate Snickers protein bar with 20g protein, and one protein toast.'); rec('ai', r.ms);
  let L = await last();
  if (!L || L.rows.length !== 4) fail(`example: expected 4 rows, got ${L && JSON.stringify(L.rows)}`);
  else if (L.rows[0].g !== 250 || !/chicken/i.test(L.rows[0].name)) fail('example: 250 g chicken breast lost: ' + JSON.stringify(L.rows[0]));
  else if (L.rows[2].g === 20) fail('example: "20g protein" became the bar weight');
  else ok(`example: 4 rows (${L.rows.map(x => `${x.name} ${x.g} g [${x.src}]`).join('; ')}), ${r.calls} blocking AI call(s), ${r.ms} ms`);
  if (r.calls !== 1) fail(`example: ${r.calls} AI calls before the card, want 1`);
  await page.waitForFunction(() => logQPrev && !logQPrev.items.some(it => it.chk), null, { timeout: 30000 });
  L = await last(); const bar = L.rows[2];
  if (bar.src !== 'web' || Math.abs(bar.p - 20) > 0.6) fail(`background label check: bar should be from the web at ~20 g protein, got ${JSON.stringify(bar)}`); else ok(`background label check: branded bar replaced by the web value (${bar.p} g protein), Add never waited`);
  if (await addBtn() !== false) fail('Add must be on when every row is valid');

  // 2. corrections on the phone, in place, no AI, no second card
  const cards0 = await page.evaluate(() => (document.querySelector('#coachList [data-more]') && document.querySelector('#coachList [data-more]').click(), document.querySelectorAll('#coachList .lqcard').length));
  r = await send('actually make the chicken 200g'); L = await last(); rec('local', r.ms);
  // Coaches 4.0 (owner, 15 Dec 2026: "it should re-give me the same food card, but with 200 grams"): the corrected card comes back at the bottom,
  // the one it corrects says Updated Below (no Add), still no AI
  const retired = await page.evaluate(() => [...document.querySelectorAll('#coachList .ccard')].filter(c => /Updated Below/.test((c.querySelector('.ccdone') || {}).textContent || '') && !c.querySelector('.ccbtn.pri')).length);
  if (L.rows[0].g !== 200 || r.calls || r.cards !== cards0 + 1 || retired !== 1) fail(`"actually make the chicken 200g": ${JSON.stringify(L.rows[0])}, ${r.calls} calls, cards ${cards0} → ${r.cards}, ${retired} retired`); else ok(`"actually make the chicken 200g": 200 g, the same card again at the bottom (old one Updated Below), no AI (${r.ms} ms)`);
  r = await send('add another toast'); L = await last(); rec('local', r.ms);
  if (L.rows[3].g !== 120 || r.calls) fail('"add another toast" should double the toast: ' + JSON.stringify(L.rows[3])); else ok('"add another toast": 2 toasts, same card');
  // the same message again is a normal conversation: answered again by the AI, a new card (no "already up there"); the first card is put back as the current one for the steps below
  const keepId = await page.evaluate(() => { globalThis.__keepPrev = logQPrev; return logQPrev.id; }), cardsB = await page.evaluate(() => document.querySelectorAll('#coachList .lqcard').length);
  r = await send('Had 250g chicken breast in tomato sauce, a white chocolate Snickers protein bar with 20g protein, and one protein toast.');
  const keptSt = await page.evaluate(() => globalThis.__keepPrev.state);
  if (r.calls !== 1 || /already/i.test(r.text) || r.cards !== cardsB + 1 || keptSt !== 'replaced') fail(`same message again must be answered again with a card (calls ${r.calls}, cards ${cardsB} → ${r.cards}, "${r.text}", old list ${keptSt})`); else ok('same message again: answered again by the AI, a new card; the unadded list it repeats says Updated Below (never two Adds for one meal)');
  // the steps below go on with the corrected list: put it back as the current one (a test-only step)
  await page.evaluate(k => { const cur = logQPrev && logQPrev.id; if (cur && cur !== k) delete FC[cur]; const p = globalThis.__keepPrev; p.state = 'ready'; logQPrev = p; const x = FC[p.id]; x.ch.update(x.card, { done: null, dim: false, body: fcHtml(p) }); }, keepId);
  r = await send('how much protein was that?'); rec('local', r.ms);
  const pSum = Math.round(L.rows.reduce((a, x) => a + x.p, 0));
  if (r.calls || !new RegExp(`\\b${pSum}\\b`).test(r.text)) fail(`"how much protein was that?" → "${r.text}" (want ${pSum} g, no AI)`); else ok(`"how much protein was that?" answered on the phone: "${r.text}"`);

  // 3. Add: entries saved once; double tap does not duplicate; the list is remembered
  const before = await page.evaluate(() => (dayLog[curDay] || []).length);
  await page.evaluate(() => { const x = FC[logQPrev.id]; const b = document.querySelector(`#coachList [data-cid="${x.card.cid}"] .ccbtn.pri`); b.click(); b.click(); });
  await page.waitForTimeout(200);
  const after = await page.evaluate(() => (dayLog[curDay] || []).length);
  if (after - before !== 4) fail(`Add: ${after - before} entries saved, want exactly 4 (double tap)`); else ok('Add: 4 entries, a double tap adds nothing more');
  const estSaved = await page.evaluate(() => foods.filter(f => f.via === 'coach').length);
  ok(`estimates saved to My Foods only on Add: ${estSaved} food(s) marked as from Food Coach`);

  // 4. the same message next time: from memory, no AI, fast
  await page.evaluate(() => { Object.keys(FC).forEach(k => delete FC[k]); logQPrev = null; });
  r = await send('Had 250g chicken breast in tomato sauce, a white chocolate Snickers protein bar with 20g protein, and one protein toast.'); rec('memory', r.ms);
  L = await last();
  if (r.calls) fail(`memory: the same message used ${r.calls} AI call(s)`);
  else if (L.rows[0].g !== 200 || L.rows[3].g !== 120 || !L.can) fail('memory: should come back with your corrected amounts and be addable: ' + JSON.stringify(L.rows));
  else ok(`memory: same message again → your list with your amounts, no AI, ${r.ms} ms`);
  if (r.ms > 1000) fail(`memory path took ${r.ms} ms (target < 1 s)`);
  // a single food you added before, inside a new message: found on the phone
  AI.mode = 'down'; r = await send('protein toast and a coffee'); L = await last(); AI.mode = 'ok';
  if (!L.rows.some(x => /toast/i.test(x.name) && x.src === 'mem')) fail('remembered food: "protein toast" should come from what you added before: ' + JSON.stringify(L.rows)); else ok('remembered food inside a new message, even with the AI down');

  // Coaches 3.0 A2: a short reply that only means something after the chat ("yes") never reuses a remembered list, even if one was saved under it
  await page.evaluate(() => { logPhr['m:' + norm('yes')] = logPhr['m:' + norm('Had 250g chicken breast in tomato sauce, a white chocolate Snickers protein bar with 20g protein, and one protein toast.')]; });
  r = await send('yes');
  if (!r.calls) fail('A2: "yes" was answered from a remembered list without reading the chat'); else ok('A2: "yes" goes to the AI with the chat (no remembered list reused)');
  await page.evaluate(() => { delete logPhr['m:' + norm('yes')]; });

  // 5. log + question in one message: reply answers, card offered, nothing saved
  const n0 = await page.evaluate(() => (dayLog[curDay] || []).length);
  r = await send('I ate chicken and rice after the gym. Was that a good meal?'); rec('ai', r.ms);
  L = await last(); const n1 = await page.evaluate(() => (dayLog[curDay] || []).length);
  if (!/post-workout/i.test(r.text) || L.rows.length !== 2 || n1 !== n0) fail(`log + question: reply "${r.text}", rows ${L.rows.length}, saved ${n1 - n0}`); else ok('log + question: one answer with advice + an editable card, nothing saved');
  r = await send('remove the rice'); L = await last();
  if (r.calls || L.rows.length !== 1) fail('"remove the rice" should leave 1 row: ' + JSON.stringify(L.rows)); else ok('"remove the rice": row removed in place');
  r = await send('is fruit sugar bad?'); if (r.calls !== 1 || !/fibre/.test(r.text)) fail('a plain question should get the AI answer'); else ok('nutrition question answered (1 call)');
  r = await send('thanks!'); if (r.calls) fail('"thanks" used the AI'); else ok('"thanks" answered on the phone');

  // 6. failures: quota → offline list fast, then no network at all while cooling; unreadable answers; network down; unknown food blocks Add
  AI.mode = 'quota'; r = await send('2 eggs and a slice of bread'); rec('offline', r.ms);
  L = await last();
  if (!/can.t reach the AI/i.test(r.text) || /429|quota|HTTP/i.test(r.text)) fail(`quota: message should be plain words, got "${r.text}"`);
  else if (r.ms > 8000) fail(`quota: offline answer took ${r.ms} ms (target < 8 s)`);
  else if (!L.rows.some(x => /egg/i.test(x.name) && x.g > 0)) fail('quota: the offline list lost the eggs: ' + JSON.stringify(L.rows));
  else ok(`quota used up: offline list in ${r.ms} ms (${L.rows.map(x => `${x.name} ${x.g ?? '?'} g`).join('; ')}), plain message`);
  r = await send('a banana'); rec('offline', r.ms);
  if (r.calls) fail(`cooldown: ${r.calls} network call(s) while the quota is cooling`); else ok(`cooldown: next message answered without any network call (${r.ms} ms)`);
  await page.evaluate(() => AIProvider.coolReset()); AI.mode = 'ok';
  r = await send('broken json please'); L = await last();
  if (r.calls > 3 || r.ms > 8000) fail(`unreadable answers: ${r.calls} calls, ${r.ms} ms`); else ok(`unreadable AI answers: stopped after ${r.calls} tries, offline list in ${r.ms} ms`);
  // Coaches 3.0 A3: a plain-text answer and an answer cut off half way are still shown as the coach's reply (one request, no error)
  r = await send('plain words reply please');
  if (r.calls !== 1 || !/solid day so far/.test(r.text) || /catch that/.test(r.text)) fail(`A3: plain-text answer not shown as the reply (${r.calls} calls): ${r.text}`); else ok('A3: a plain-text AI answer is shown as the reply (1 request, no error)');
  r = await send('cut off reply please');
  if (r.calls !== 1 || !/40 g of protein left to/.test(r.text) || /catch that/.test(r.text)) fail(`A3: cut-off answer not kept (${r.calls} calls): ${r.text}`); else ok('A3: an answer cut off half way keeps its usable part (1 request)');
  AI.mode = 'down'; r = await send('zorblax crunch 2 pieces'); L = await last(); rec('offline', r.ms);
  if (L.can || (await addBtn()) !== true) fail('an unknown food must keep Add off'); else ok('unknown food: "Not Found" row keeps Add off, nothing silently skipped');
  if (L.rows[0].kcal != null) fail('unknown food must not get made-up values (not 0 kcal either)');
  await page.evaluate(() => { const x = FC[logQPrev.id]; document.querySelector(`#coachList [data-mid="${logQPrev.id}"] [data-qrm]`).click(); });
  // 0.8 regression (24 Nov): Greek amounts with the AI offline: two rows, 250 g beef mince + 250 g pasta (not 100 g mince and "γ μακαρόνια: Not found")
  r = await send('250γ κιμάς μοσχάρι και 250γ μακαρόνια'); L = await last();
  { const okRows = L && L.rows.length === 2 && /mince|κιμά/i.test(L.rows[0].name) && L.rows[0].g === 250 && /pasta|μακαρ|ζυμαρ/i.test(L.rows[1].name) && L.rows[1].g === 250 && L.rows.every(x => x.src !== 'none');
    if(!okRows) fail('Greek amounts offline: ' + JSON.stringify(L && L.rows)); else ok(`Greek amounts offline: ${L.rows.map(x => `${x.name} ${x.g} g [${x.src}]`).join('; ')}`); }
  await page.evaluate(() => { const m = logQPrev; m.items.slice().forEach(() => { const b = document.querySelector(`#coachList [data-mid="${m.id}"] [data-qrm]`); if(b) b.click(); }); });
  // filler words and context: "χθες παρήγγειλα ένα πιάτο μακαρόνια με λίγες πατάτες τηγανητές" = pasta + fries, for yesterday, a restaurant portion
  r = await send('χθες παρήγγειλα ένα πιάτο μακαρόνια με λίγες πατάτες τηγανητές'); L = await last();
  { const d = await page.evaluate(() => ({ day: logQPrev.day, y: addDays(todayKey(), -1) }));
    if(!L || L.rows.length !== 2 || !L.rows.every(x => x.src !== 'none') || d.day !== d.y) fail('fillers / yesterday: ' + JSON.stringify({ rows: L && L.rows, d }));
    else ok(`fillers + yesterday: ${L.rows.map(x => `${x.name} ${x.g} g`).join('; ')} → ${d.day}`); }
  await page.evaluate(() => { const m = logQPrev; m.items.slice().forEach(() => { const b = document.querySelector(`#coachList [data-mid="${m.id}"] [data-qrm]`); if(b) b.click(); }); });
  // just talking with the AI offline: an answer, no food card
  { const c0 = (await page.evaluate(() => (document.querySelector('#coachList [data-more]') && document.querySelector('#coachList [data-more]').click(), document.querySelectorAll('#coachList .lqcard').length))); r = await send('how are you doing today');
    if(r.cards !== c0 || !r.text) fail(`just talking: ${r.cards - c0} new card(s), text "${r.text}"`); else ok(`just talking: no card, answer "${r.text.slice(0, 60)}…"`); }
  AI.mode = 'ok';
  AI.mode = 'slow'; await page.evaluate(() => AIProvider.coolReset()); r = await send('slow model test food');
  if (r.ms > 30000) fail(`slow provider: answer took ${r.ms} ms (budget 25 s)`); else ok(`slow / busy provider: offline answer after ${r.ms} ms (25 s budget, not minutes)`);
  AI.mode = 'ok';

  // 7. app restart: the chat and today's lists come back; an added list can still be undone
  const beforeReload = await page.evaluate(() => (document.querySelector('#coachList [data-more]') && document.querySelector('#coachList [data-more]').click(), document.querySelectorAll('#coachList .cmsg').length));
  const ciBefore = await page.evaluate(() => [...document.querySelectorAll('#coachList .cicard')].map(e => e.innerText.replace(/\s+/g, ' ').slice(0, 60)));
  // cards this test took out of the app's list on purpose (step 4 starts "next time" by clearing FC) are not saved: they are not expected back
  const wiped = await page.evaluate(() => { const ids = new Set(Object.values(FC).map(x => x.card.cid)); return [...document.querySelectorAll('#coachList .ccard')].filter(c => c.querySelector('.lqcard') && !ids.has(c.dataset.cid)).length; });
  await page.reload({ waitUntil: 'load' }); await page.evaluate(() => Coach.open('chef')); await page.waitForTimeout(400);
  const back = await page.evaluate(() => ({ msgs: (document.querySelector('#coachList [data-more]') && document.querySelector('#coachList [data-more]').click(), document.querySelectorAll('#coachList .cmsg').length), cards: (document.querySelector('#coachList [data-more]') && document.querySelector('#coachList [data-more]').click(), document.querySelectorAll('#coachList .lqcard').length), undo: document.querySelectorAll('#coachList [data-cundo]').length }));
  if (back.msgs < beforeReload - Math.max(2, wiped) || !back.cards) fail(`restart: chat not restored (${back.msgs}/${beforeReload} messages, ${back.cards} cards)`); else ok(`restart: ${back.msgs} messages and ${back.cards} cards back (${back.undo} with Undo)`);
  { const ciAfter = await page.evaluate(() => [...document.querySelectorAll('#coachList .cicard')].map(e => ({ t: e.innerText.replace(/\s+/g, ' ').slice(0, 60), btns: e.querySelectorAll('button:not([disabled])').length })));
    if (!ciBefore.length || ciAfter.length !== ciBefore.length || ciAfter[0].t !== ciBefore[0] || ciAfter[0].btns < 2) fail(`restart: the check-in card did not come back (${ciBefore.length} before, ${JSON.stringify(ciAfter)} after)`);
    else ok(`restart: Monday's check-in card is back with its buttons ("${ciAfter[0].t.slice(0, 40)}…")`); }
  r = await send('how much protein today?'); if (r.calls || !/170 g/.test(r.text)) fail(`"how much protein today?" → "${r.text}"`); else ok(`after restart: "${r.text}"`);

  // the window shows the last 15 messages; "Show Earlier Messages" brings the rest in above; nothing is deleted
  { await page.reload({ waitUntil: 'load' }); await page.evaluate(() => Coach.open('chef')); await page.waitForTimeout(400);   // a fresh window: nothing expanded yet
    const n = await page.evaluate(() => { for (let i = 0; i < 30; i++) Coach.post('chef', 'filler ' + i); return new Promise(res => setTimeout(() => res({ shown: document.querySelectorAll('#coachList .cmsg').length, btn: !!document.querySelector('#coachList [data-more]') }), 150)); });
    if (n.shown > 15 || !n.btn) fail(`long chat: ${n.shown} messages shown, button ${n.btn} (want at most 15 and a Show Earlier Messages button)`);
    else { const m = await page.evaluate(() => { document.querySelector('#coachList [data-more]').click(); return { shown: document.querySelectorAll('#coachList .cmsg').length, btn: !!document.querySelector('#coachList [data-more]') }; });
      if (m.shown < 30 || m.btn) fail(`Show Earlier Messages: ${m.shown} shown, button still ${m.btn}`); else ok(`long chat: 15 shown, Show Earlier Messages brings back all ${m.shown}`); } }

  // 8. one AI request per message (brief: Food Coach request budget) and the shared personality in the recognised-dish prompt
  const sugg = () => page.evaluate(() => document.querySelectorAll('#coachList .eatrow.sugg').length);
  for(const q of ['What should I eat for dinner?', 'Τι να φάω για βραδινό;', 'ti na fao twra']){
    const s0 = await sugg(); r = await send(q); const s1 = await sugg();
    if(r.calls !== 1 || s1 - s0 < 1) fail(`"${q}": ${r.calls} request(s), ${s1 - s0} suggestion card(s); want 1 request and cards`); else ok(`"${q}": suggestion cards from 1 request (${r.ms} ms)`); }
  // owner, 9 Dec 2026: "tonight, 95 g protein" → the ideas request carries their words; three alternatives, each alone, kept out of the day's plan
  { const p0 = await page.evaluate(() => JSON.stringify(plans[curDay] || null)), s0 = await sugg(); r = await send('What can I eat tonight for about 95 g more protein?'); const s1 = await sugg();
    const st = await page.evaluate(() => ({ plan: JSON.stringify(plans[curDay] || null), said: [...document.querySelectorAll('#coachList .cmsg.bot .ctext')].map(e => e.textContent).pop() || '' }));
    if(!/They asked: """What can I eat tonight for about 95 g more protein\?"""/.test(AI.planPrompt || '') || s1 - s0 !== 3 || st.plan !== p0 || !/Pick one/.test(st.said)) fail(`pick: prompt has words ${/95 g more protein/.test(AI.planPrompt || '')}, ${s1 - s0} cards, plan kept ${st.plan === p0}, said "${st.said}"`);
    else ok('ideas for one meal: the request has their words, 3 alternatives, "Pick one", the day\'s Fill My Macros cards untouched'); }
  // owner, 9 Dec 2026: with the AI down, a reply ("None of these are 93g of protein though") is never a food row
  { AI.mode = 'down'; await page.evaluate(() => AIProvider.coolReset()); const before = await page.evaluate(() => logQPrev && logQPrev.id); r = await send('None of these are 93g of protein though'); AI.mode = 'ok'; await page.evaluate(() => AIProvider.coolReset());
    const after = await page.evaluate(() => logQPrev && logQPrev.id);
    if(after !== before || /None There Are/i.test(r.text)) fail('a reply became a food card with the AI down'); else ok('AI down: a reply is not read as a food (no card)'); }
  { const s0 = await sugg(); r = await send("I'm starving, any thoughts?"); const s1 = await sugg();
    if(r.calls !== 1 || s1 - s0 < 1) fail(`AI-classified suggestion: ${r.calls} request(s), ${s1 - s0} card(s); want ideas in the same answer`); else ok('a suggestion the AI recognises: ideas come in the same answer (1 request)'); }
  { const n0 = await page.evaluate(() => (dayLog[curDay] || []).length); AI.mealPrompts = [];
    // a plain "pork gyro pita" opens the tick card (no AI); extra words go to the AI
    r = await send('had a pork gyro pita from the new place near work'); const mm = await page.evaluate(() => logQPrev === null || !FC ? null : Object.values(FC).map(x => x.m).filter(m => m.meal).pop());
    const n1 = await page.evaluate(() => (dayLog[curDay] || []).length);
    if(r.calls !== 1 || !mm || n1 !== n0) fail(`recognised gyro: ${r.calls} request(s), meal card ${!!mm}, saved ${n1 - n0} (nothing may be saved before Add)`); else ok(`recognised gyro: one meal card from 1 request, nothing logged until Add`);
    await page.evaluate(() => { const m = Object.values(FC).map(x => x.m).filter(m => m.meal).pop(); mealLog(m); });
    const n2 = await page.evaluate(() => (dayLog[curDay] || []).length); if(n2 - n1 !== 1) fail(`gyro Add: ${n2 - n1} entries`); else ok('gyro: Add logs one entry'); }
  r = await send('had a gyro pita broken'); if(r.calls !== 1 || !(await last()) ) fail(`unusable dish answer: ${r.calls} request(s) (want 1, then the offline reading)`); else ok(`unusable dish answer: no second request, offline reading instead ("${r.text.slice(0, 60)}")`);
  r = await send('is a gyro ok before the gym?'); if(r.calls !== 1 || !/fries/.test(r.text)) fail(`question about a dish: ${r.calls} request(s), "${r.text}"`); else ok('a question that names a dish ("is a gyro ok before the gym?"): answered from 1 request');
  r = await send('efaga ena gyro pita'); if(r.calls !== 1) fail(`Greeklish dish: ${r.calls} request(s)`); else ok('Greeklish "efaga ena gyro pita": 1 request');
  { AI.mealPrompts = [];   // owner decision 2026-11-30: one fixed personality, no settings
    await page.evaluate(() => { Object.keys(FC).forEach(k => delete FC[k]); logQPrev = null; Object.keys(logPhr).filter(k => k.startsWith('meal:')).forEach(k => delete logPhr[k]); });
    await send('had a chicken gyro pita from the new place near work'); const out = AI.mealPrompts.pop() || '';
    const set = await page.evaluate(() => typeof Persona.set === 'undefined' && !document.getElementById('perBase'));
    if(!/You are Coach/.test(out) || !/section \(food\)/.test(out) || !/no emojis/i.test(out) || !set) fail('personality: the recognised-dish prompt must carry the Coach personality (one Coach, food section), and the old settings must be gone');
    else ok('one shared personality reaches the recognised-dish prompt (young coach, 15 years in the gym; no-emoji rule); no personality settings left'); }
  { const c0 = AI.calls; await page.evaluate(() => { const ta = $('coachIn'); ta.value = 'two bananas and milk'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); ta.value = 'two bananas and milk'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); });
    await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 });
    if(AI.calls - c0 !== 1) fail(`rapid double send: ${AI.calls - c0} requests`); else ok('rapid double send: the second tap waits ("still working"), 1 request'); }
  { AI.mode = 'slow'; const c0 = AI.calls; await page.evaluate(() => { const ta = $('coachIn'); ta.value = 'cancel me pasta'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); });
    await page.waitForTimeout(400); await page.evaluate(() => Coach.dismiss('chef')); await page.waitForTimeout(300);
    const err = errs.length; AI.mode = 'ok'; await page.evaluate(() => Coach.open('chef')); await page.waitForTimeout(300);
    if(AI.calls - c0 > 1 || errs.length !== err) fail(`cancel: ${AI.calls - c0} request(s)`); else ok('closing the chat mid-answer cancels the request (no retry, no error)'); }

  // Coaches 4.0: a corrected food beats the saved AI guess, and a food already added can be changed with Discard / Apply
  { await page.evaluate(() => { Object.keys(FC).forEach(k => delete FC[k]); logQPrev = null; });
    r = await send('Had a 200g stuffed patty'); L = await last();
    if (!L || L.rows.length !== 1 || L.rows[0].src !== 'est' || Math.abs(L.rows[0].p - 32) > .6) fail('protein floor: the 12 g / 100 g guess for a beef patty should be raised to 16 g / 100 g (32 g), got ' + JSON.stringify(L && L.rows[0])); else ok('protein floor: a beef patty guessed at 12 g / 100 g is raised to 32 g for 200 g');
    await page.evaluate(() => { const x = FC[logQPrev.id]; document.querySelector(`#coachList [data-cid="${x.card.cid}"] .ccbtn.pri`).click(); }); await page.waitForTimeout(250);
    r = await send('the patty protein is too low'); L = await last();
    if (!L || L.rows[0].src !== 'est' || Math.abs(L.rows[0].p - 44) > .6) fail('correction after Add: the new AI numbers (44 g protein) must beat the saved guess, got ' + JSON.stringify(L && L.rows[0])); else ok('correction after Add: the corrected 44 g protein is used, not the old saved 32 g');
    // Corrections For Review (js/fixlog.js): the correction is kept with the words, the rows before / after and a picture of the chat; what the app caught itself is kept as text
    await page.waitForFunction(() => Store.big.list('fix:').some(k => { const x = Store.big.get(k); return x.kind === 'list-fix' && (x.img || x.imgErr); }), null, { timeout: 20000 });
    // pictures are cold records (Dec 2026): not in the record / memory; Export puts them back once the Usage block has read them
    const fx = await page.evaluate(async () => { const all = Store.big.list('fix:').map(k => Store.big.get(k)), fix = all.find(x => x.kind === 'list-fix'); await FixLog.loadPics();
      const ex = JSON.parse(await FixLog.exportFile().blob.text()).corrections.find(x => x.id === fix.id);
      return { fix: { ...fix, img: ex.img }, inRec: fix.img, kinds: all.map(x => x.kind), exp: FixLog.exportFile().count, mem: Store.big.list().some(k => /^cold:|^fiximg:/.test(k)) || all.some(x => typeof x.img === 'string') }; });
    if (fx.inRec !== 1 || fx.mem) fail('corrections file: the picture should live apart (img: 1 in the record, nothing in memory): ' + JSON.stringify({ inRec: typeof fx.inRec, mem: fx.mem })); else ok('corrections file: the picture is kept apart, not in memory (the record says img: 1)');
    // an older record with the picture inside is moved out once, nothing lost
    const mv = await page.evaluate(async () => { const id = 'oldpic'; await Store.big.put('fix:' + id, { id, at: Date.now(), kind: 'list-fix', img: 'data:image/jpeg;base64,' + 'A'.repeat(9000), conv: [], before: [], after: [] });
      await FixLog.movePics(); const r = Store.big.get('fix:' + id), c = await Store.big.getCold('fiximg:' + id); await FixLog.clear(); return { img: r.img, cold: (c || '').length, gone: !(await Store.big.getCold('fiximg:' + id)) }; });
    if (mv.img !== 1 || mv.cold < 9000 || !mv.gone) fail('corrections file: an older picture should move to its own record and go with Clear: ' + JSON.stringify(mv)); else ok('corrections file: an older picture moves out of the record (nothing lost) and Clear removes it');
    const f0 = fx.fix;
    if (!f0 || !/too low/.test(f0.msg) || !f0.before.length || Math.abs(f0.before[0].p - 32) > .6 || Math.abs(f0.after[0].p - 44) > .6 || !f0.conv.length) fail('corrections file: the words / rows before and after are missing: ' + JSON.stringify(f0 && { msg: f0.msg, before: f0.before, after: f0.after, conv: f0.conv.length })); else ok('corrections file: the correction is kept with the message, the rows before (32 g protein) and after (44 g) and the last chat lines');
    if (!f0 || !/^data:image\/jpeg;base64,/.test(f0.img || '') || f0.img.length < 8000) fail('corrections file: no picture of the chat (' + (f0 && f0.imgErr) + ')'); else { ok(`corrections file: a picture of the chat is kept (${Math.round(f0.img.length / 1024)} KB)`);
      if (process.env.FIX_SHOT) fs.writeFileSync(process.env.FIX_SHOT, Buffer.from(f0.img.split(',')[1], 'base64')); }
    if (!fx.kinds.includes('protein-floor') || !fx.kinds.includes('stale-saved') || fx.exp < 3) fail('corrections file: the app\'s own catches are missing: ' + fx.kinds.join()); else ok('corrections file: the protein floor and the replaced saved guess are kept too (text only); the export file counts ' + fx.exp);
    await page.evaluate(() => { const x = FC[logQPrev.id]; document.querySelector(`#coachList [data-cid="${x.card.cid}"] .ccbtn.pri`).click(); }); await page.waitForTimeout(300);   // add the corrected list (it replaces the first one)
    const e0 = await page.evaluate(() => { const l = dayLog[curDay] || []; const e = l.find(x => /Stuffed Patty/i.test(x.name)); return e ? { p: e.p, amt: e.amt, n: l.length } : null; });
    r = await send('the patty protein was wrong');
    const card = await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .ccard')].pop(); return c ? { txt: c.textContent, apply: !!c.querySelector('.ccbtn.pri, .ccbtn') } : null; });
    if (!card || !/Change Nutrition|Protein/i.test(card.txt)) fail('nutrition card: a Discard / Apply card for the added patty did not appear: ' + JSON.stringify(card)); else ok('nutrition card: a food already added gets a Discard / Apply card (' + card.txt.replace(/\s+/g, ' ').slice(0, 80) + ')');
    const same = await page.evaluate(() => { const e = (dayLog[curDay] || []).find(x => /Stuffed Patty/i.test(x.name)); return e && e.p; });
    if (!e0 || same !== e0.p) fail('nutrition card: nothing may change before Apply'); else ok('nutrition card: nothing changed before Apply');
    await page.evaluate(() => { const bs = [...document.querySelectorAll('#coachList .ccard:last-child .ccbtn')]; (bs[bs.length - 1] || {}).click && bs[bs.length - 1].click(); }); await page.waitForTimeout(300);
    const e1 = await page.evaluate(() => { const e = (dayLog[curDay] || []).find(x => /Stuffed Patty/i.test(x.name)); return e ? { p: e.p, amt: e.amt } : null; });
    if (!e1 || Math.abs(e1.p - 50) > .06 || e1.amt !== e0.amt) fail('nutrition card Apply: protein should be 50 g and the amount unchanged: ' + JSON.stringify([e0, e1])); else ok('nutrition card Apply: protein 50 g in the diary, amount unchanged'); }

  // speeds
  const P = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(p / 100 * s.length) - 1)]; };
  console.log('speed (ms, end to end incl. UI): ' + Object.entries(times).map(([k, v]) => `${k} p50 ${P(v, 50)} / p95 ${P(v, 95)} (n=${v.length})`).join(' · '));
  const st = await page.evaluate(() => FoodCoach.stats()); console.log('in-app answer log: ' + JSON.stringify(st));
  if (errs.length) { errs.forEach(e => fail('page error: ' + e)); }
  await browser.close(); srv.close();
  console.log(fails ? `\n${fails} Food Coach e2e case(s) failed.` : '\nAll Food Coach e2e cases passed.');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL  e2e crashed: ' + (e && e.stack || e)); process.exit(1); });
