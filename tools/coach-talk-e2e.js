#!/usr/bin/env node
// Coaches 4.0 (owner, 15 Dec 2026: "I want it to feel like chatting with ChatGPT or Claude… an actual helper"): the coaches as a real
// conversation, in the real app, with a PRETEND Claude served by this script (no key, no credits). It streams its answers in small pieces.
// Checks: the chat goes to the AI as real turns (user / assistant, cards in words), the answer is text first + an <app> block, the words
// appear while they are written, Fast (default) = Haiku at medium effort (high for deep questions) and Smart = the stronger model at low effort (Settings › AI › Coach Model),
// "it's not 200 grams, it's 300 grams" brings the SAME food card back at the bottom with 300 g (the old one says Updated Below and can't be
// added twice), the AI's own corrected list retires the old card too, and a chart card carries what it showed.
// Run from the repo root:  node tools/coach-talk-e2e.js     Exit code 1 = a case failed.

const fs = require('fs');
const path = require('path');
const http = require('http');
const root = path.resolve(__dirname, '..');

let fails = 0;
const ok = m => console.log('ok    ' + m);
const fail = m => { fails++; console.log('FAIL  ' + m); };
const chk = (c, m) => (c ? ok(m) : fail(m));

const AI = { bodies: [], delay: 25 };
const item = (name, g, kcal, p, c, f) => ({ text: name.toLowerCase(), name, name_en: name.toLowerCase(), brand: '', qty: g, unit: 'g', grams: g, ml: false, kcal, protein: p, carbs: c, fat: f, stated: null });
// what the pretend coach says to a message: text first, then the <app> block when the app has to do something
function answer(body) {
  const last = body.messages[body.messages.length - 1], txt = (last.content || []).filter(x => x.type === 'text').map(x => x.text).join('');
  const msg = (txt.match(/Their newest message \(answer it as the next turn of the conversation above\): "([\s\S]*?)"(?:\n|$)/) || [])[1] || '';
  if (/^200g chicken/i.test(msg)) return 'Nice, a solid protein hit.\n\nThat covers about a third of today\'s protein.<app>{"intent":"log","complex":false,"items":[' + JSON.stringify(item('Chicken breast', 200, 165, 31, 0, 3.6)) + ']}</app>';
  if (/bigger portion/i.test(msg)) return 'Fair, restaurant portions run big. Here it is at 350 g.<app>{"intent":"log","complex":false,"items":[' + JSON.stringify(item('Chicken breast', 350, 165, 31, 0, 3.6)) + ']}</app>';
  if (/split my protein/i.test(msg)) return '**Spread it over four meals.**\n\nAbout 40 g each keeps you full and helps recovery:\n\n- Breakfast: eggs and yogurt\n- Lunch: chicken and rice\n\nWant me to plan tonight\'s dinner around what is left?';
  if (/protein chart/i.test(msg)) return 'Here is your protein for the week.<app>{"chart":{"kind":"protein","days":7,"say":"Steady most days."}}</app>';
  return 'Got it.';
}
function sse(text) {
  const ev = (type, data) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`, parts = text.match(/[\s\S]{1,12}/g) || [''];
  return [ev('message_start', { message: { id: 'msg_1', usage: { input_tokens: 1200, cache_read_input_tokens: 3000, cache_creation_input_tokens: 0, output_tokens: 1 } } }),
    ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }),
    ...parts.map(p => ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: p } })),
    ev('content_block_stop', { index: 0 }), ev('message_delta', { delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 140 } }), ev('message_stop', {})];
}

(async () => {
  let pw; try { pw = require('playwright'); } catch { console.log('note  Playwright not installed: coach-talk-e2e skipped'); process.exit(process.argv.includes('--strict') ? 1 : 0); }
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((q, r) => {
    if (q.method === 'POST' && q.url === '/v1/messages') { let b = ''; q.on('data', d => { b += d; }); q.on('end', async () => {
      const body = JSON.parse(b || '{}'); AI.bodies.push(body); const evs = sse(answer(body));
      r.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
      for (const e of evs) { r.write(e); await new Promise(res => setTimeout(res, AI.delay)); } r.end(); }); return; }
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const port = srv.address().port, browser = await pw.chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), route => route.abort());
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await page.evaluate(base => { settings.provider = 'anthropic'; settings.aiKeys = { anthropic: 'test-key' }; settings.aiBase = { anthropic: base }; Store.save('settings', settings);
    targets = { gym: { k: 2800, p: 180, c: 320, f: 80 }, rest: { k: 2400, p: 170, c: 250, f: 75 } }; Store.save('targets', targets);
    const E = (id, name, amt, kcal, p) => ({ id, time: '13:00', kind: 'food', refId: 'r' + id, name, icon: '', amt, unit: 'g', kcal, p, c: 40, f: 10, fib: 2, na: 10, k: 100 });
    [1, 2, 3].forEach(n => { const d = addDays(curDay, -n); dayLog[d] = [E('d' + n, 'Chicken Breast', 200, 330, 60 + n * 10)]; }); saveLog();
    renderAll(); Coach.open('chef');
    // watch the thinking bubble: did the words show up while they were being written?
    window.__live = []; new MutationObserver(() => { const w = document.querySelector('#coachList .cwork.clive'); if (w) window.__live.push(w.textContent); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true }); }, `http://localhost:${port}`);
  await page.waitForTimeout(400);

  const send = async txt => { const n0 = AI.bodies.length;
    await page.evaluate(x => { window.__live = []; const ta = $('coachIn'); ta.value = x; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); }, txt);
    await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await page.waitForTimeout(120);
    const r = await page.evaluate(() => { const cards = [...document.querySelectorAll('#coachList .ccard')];
      return { texts: [...document.querySelectorAll('#coachList .cmsg.bot .ctext')].map(e => e.textContent), html: [...document.querySelectorAll('#coachList .cmsg.bot .ctext')].map(e => e.innerHTML).slice(-1)[0] || '',
        cards: cards.map(c => ({ cid: c.dataset.cid, done: (c.querySelector('.ccdone') || {}).textContent || '', btns: [...c.querySelectorAll('.ccacts .ccbtn')].map(b => b.textContent.trim()), text: c.textContent })), live: window.__live.slice() }; });
    return { ...r, calls: AI.bodies.length - n0, body: AI.bodies[AI.bodies.length - 1] };
  };

  // 1. a food: text first (streamed), the card from the <app> block
  let r = await send('200g chicken breast');
  chk(r.calls === 1, 'one request for one message');
  const b1 = r.body, sys = (b1.system || []).map(x => x.text).join('');
  chk(b1.stream === true && b1.model === 'claude-haiku-5-5' && b1.output_config && b1.output_config.effort === 'medium', 'Fast (default): Haiku, streamed, medium effort for a quick message');
  chk(/How to answer \(format\)/.test(sys) && /<app>/.test(sys) && /guidance for your judgement, not a script/.test(sys), 'the fixed rules say: text first + one <app> block; guidance, not a script');
  const lastTxt = b => (b.messages[b.messages.length - 1].content || []).filter(x => x.type === 'text').map(x => x.text).join('');
  chk(!/Answer with the JSON object only/.test(lastTxt(b1)) && !/Return ONLY JSON/.test(lastTxt(b1)), 'no "JSON only" order in a talk request');
  chk(r.live.some(x => /solid protein/.test(x)) && !r.live.some(x => /<app>|intent/.test(x)), 'the words appear while they are written (never the <app> block)');
  const food1 = r.cards[r.cards.length - 1];
  chk(r.texts.some(x => /solid protein hit/.test(x)) && food1 && /Chicken/i.test(food1.text) && /200/.test(food1.text) && food1.btns.includes('Add'), 'reply as text + the food card (200 g, Add) from the block');

  // 2. "it's not 200 grams, it's 300 grams": the same card again, at the bottom, with 300 g; the old one says Updated Below
  r = await send("it's not 200 grams, it's 300 grams");
  const old1 = r.cards.find(c => c.cid === food1.cid), food2 = r.cards[r.cards.length - 1];
  chk(r.calls === 0, 'a clear amount correction is done on the phone (no AI call)');
  chk(food2 && food2.cid !== food1.cid && /300/.test(food2.text) && food2.btns.includes('Add'), 'the corrected card comes back at the bottom with 300 g');
  chk(old1 && /Updated Below/.test(old1.done) && !old1.btns.includes('Add'), 'the old card says Updated Below and has no Add (never added twice)');

  // 3. a correction the phone can't read: the AI sends the list again; the old card is retired too. The chat goes as real turns.
  r = await send('it was a bigger portion from a restaurant');
  const b3 = r.body, roles = b3.messages.map(m => m.role).join(',');
  chk(r.calls === 1 && b3.messages.length >= 3 && b3.messages[0].role === 'user' && /user,assistant/.test(roles) && b3.messages[b3.messages.length - 1].role === 'user', 'the chat goes as real turns (user / assistant), the new message last');
  const turnsTxt = b3.messages.slice(0, -1).map(m => (m.content || []).map(x => x.text).join('')).join('\n');
  chk(/200g chicken breast/.test(turnsTxt) && /solid protein hit/.test(turnsTxt) && /\[card\][^\n]*Chicken[^\n]*300 g/i.test(turnsTxt), 'earlier turns hold their words AND the cards in words (the 300 g list)');
  chk(!/Conversation so far \(latest last\):\n\[/.test(lastTxt(b3)) && !/Recent chat:\n\[/.test(lastTxt(b3)), 'the prompt no longer pastes the chat as a transcript');
  chk(b3.messages.slice(0, -1).some(m => (m.content || []).some(x => x.cache_control)), 'the newest earlier turn is marked for the cache (the next message reuses it)');
  const food3 = r.cards[r.cards.length - 1], old2 = r.cards.find(c => c.cid === food2.cid);
  chk(food3 && /350/.test(food3.text) && old2 && /Updated Below/.test(old2.done), "the AI's corrected list replaces the card on screen (old one Updated Below)");

  // 3b. after a restart the retired cards stay retired (no second Add), the newest list is still addable
  await page.reload({ waitUntil: 'load' }); await page.evaluate(() => Coach.open('chef')); await page.waitForTimeout(500);
  const rs = await page.evaluate(() => { const m = document.querySelector('#coachList [data-more]'); if (m) m.click(); return [...document.querySelectorAll('#coachList .ccard')].filter(c => c.querySelector('.lqcard')).map(c => ({ done: (c.querySelector('.ccdone') || {}).textContent || '', add: !!c.querySelector('.ccbtn.pri') })); });
  chk(rs.length === 3 && rs.slice(0, 2).every(x => /Updated Below/.test(x.done) && !x.add) && rs[2].add, 'after a restart: Updated Below cards stay without Add, the newest list keeps Add');
  await page.evaluate(() => { window.__live = []; new MutationObserver(() => { const w = document.querySelector('#coachList .cwork.clive'); if (w) window.__live.push(w.textContent); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true }); });

  // 4. a plain answer: paragraphs, bullets and bold kept (no more one flat line cut at 400 letters)
  r = await send('how should I split my protein today?');
  chk(/<b>|<strong>/.test(r.html) && /<li>|•|- Breakfast/.test(r.html) && /Want me to plan tonight/.test(r.texts.join(' ')), 'a longer answer keeps its bold, bullets and paragraphs, and its question');
  chk(!r.live.length || r.live.some(x => /Spread it over four meals/.test(x)), 'text-only answers stream too');

  // 5. a chart: drawn by the app, and the chat remembers what it showed
  r = await send('show my protein chart');
  const b5 = AI.bodies.length;
  r = await send('that chart looks wrong');
  const t6 = AI.bodies[b5].messages.slice(0, -1).map(m => (m.content || []).map(x => x.text).join('')).join('\n');
  chk(/\[card\][^\n]*chart \(kind: protein, days: 7\)/.test(t6), 'a chart card is in the conversation as words: which chart, which settings (so "that chart is wrong" can be checked)');
  chk(/Corrections of something you showed/.test((AI.bodies[b5].system || []).map(x => x.text).join('')), 'the coach is told to redo a corrected card / chart, checked against the records');

  // 6. Settings › AI › Coach Model: a deep question thinks harder on Haiku; Smart (opt-in) = the stronger model
  r = await send('why is my protein low on weekends and what should I change?');
  chk(r.body && r.body.model === 'claude-haiku-5-5' && r.body.output_config && r.body.output_config.effort === 'high', 'Fast: a why / what-should-I question gets high effort on Haiku');
  await page.evaluate(() => { settings.coachModel = 'smart'; Store.save('settings', settings); });
  r = await send('ok thanks for the help with dinner');
  chk(r.body && r.body.model === 'claude-sonnet-5-5' && r.body.output_config && r.body.output_config.effort === 'low', 'Smart (opt-in): the stronger model at low effort');
  await page.evaluate(() => { delete settings.coachModel; Store.save('settings', settings); });
  const seg = await page.evaluate(() => { const b = [...document.querySelectorAll('#sCoachM button')]; return b.map(x => x.dataset.v).join(); });
  chk(seg === 'smart,fast', 'Settings › AI has the Coach Model switch (Smart / Fast)');

  // 7. the Gym Coach: the same conversation shape (turns, newest message last, text first)
  await page.evaluate(() => { Coach.dismiss('chef'); location.hash = '#gym'; });
  await page.waitForTimeout(300);
  await page.evaluate(() => Coach.open('gym')); await page.waitForTimeout(400);
  r = await send('what should I train today?');
  const gt = r.body ? lastTxt(r.body) : '';
  chk(r.calls === 1 && /Their newest message[^\n]*"what should I train today\?"/.test(gt) && /The conversation so far is in the messages above/.test(gt) && r.texts.some(x => /Got it/.test(x)), 'Gym Coach: a talk request too (newest message last, no pasted transcript), its words shown');
  r = await send('and for how long?');
  chk(r.body && r.body.messages.length >= 3 && r.body.messages.some(m => m.role === 'assistant'), 'Gym Coach: the follow-up carries the earlier turns');

  chk(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `\n${fails} check(s) failed.` : '\nAll checks passed.');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL  ' + (e && e.stack || e)); process.exit(1); });
