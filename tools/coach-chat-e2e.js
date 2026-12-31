#!/usr/bin/env node
// Coach chat (owner spec, 1 Dec 2026) in the real app (Playwright, AI answers faked). Run: node tools/coach-chat-e2e.js
// One Coach ("My Coach"), the date as the title, the calendar of chats (dots, dimmed days, read-only old day, Back to Today), the name line (his face, Coach, AI Assistant)
// on the first of back-to-back replies, formatted replies (bullets, bold) that come in word by word, up to 4 coloured keywords (tap → a question
// bubble + answer in the chat, cached: no second AI call), quick-reply chips, long-press copy, Retry after a failed answer, keyword contrast in Light.
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'); let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms));
const gem = o => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(o) }] } }], usageMetadata: { promptTokenCount: 500, candidatesTokenCount: 60, totalTokenCount: 560 } });
const REPLY = 'Nice work. You are in a **calorie deficit**, so keep your protein high and watch your fatigue:\n- protein at every meal\n- sleep quality first\n- RIR 2 on the big lifts\nYour TDEE says the deficit is fine, and that PR was earned.';
const KW_REPLY = 'A calorie deficit means eating less energy than you burn. Keep it moderate so you keep your strength.';
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  let mode = 'ok', calls = 0, kwCalls = 0;
  await ctx.route(u => !u.href.startsWith(`http://localhost:${port}`), async (route, req) => {
    const u = req.url(); if(!/generativelanguage/.test(u)) return route.abort();
    if(req.method() === 'GET') return route.fulfill({ json: { models: [{ name: 'models/gemini-flash-latest', supportedGenerationMethods: ['generateContent'] }] } });
    calls++; const body = req.postData() || '';
    if(/explain what/.test(body)){ kwCalls++; return route.fulfill({ json: gem({ reply: KW_REPLY }) }); }
    if(mode === 'fail') return route.fulfill({ status: 500, json: { error: { message: 'boom', status: 'INTERNAL' } } });
    // Coaches 3.0 A8: a general answer the AI marks for reuse
    if(/creatine/i.test(body)) return route.fulfill({ json: gem({ reply: 'Creatine is safe for most healthy people: 3 to 5 g a day, any time of day, every day.', reuse: true, workout: null, style: null }) });
    // Coaches 3.0 A7: the exercise-match answers (the user's last line decides which)
    if(body.includes('User: Cable')) return route.fulfill({ json: gem({ reply: 'Then it is one of these two.', match: { exercises: ['Straight-arm pulldown', 'Pullover machine'], question: 'Which one looks right?', options: [] } }) });
    if(/arms stay straight/.test(body)) return route.fulfill({ json: gem({ reply: 'A few fit that. Quick question to narrow it down.', match: { exercises: ['Straight-arm pulldown', 'Dumbbell pullover', 'Pullover machine', 'Lat pulldown'], question: 'Cable or dumbbell?', options: ['Cable', 'Dumbbell'] } }) });
    return route.fulfill({ json: gem({ reply: REPLY, workout: null, style: null }) });
  });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/`);
  const past = new Date(Date.now() - 3 * 864e5).toLocaleDateString('en-CA'), empty = new Date(Date.now() - 2 * 864e5).toLocaleDateString('en-CA');
  await page.evaluate(() => { localStorage.clear();
    localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString() }));
    localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'test-key', model: 'gemini-flash-latest' })); });
  await page.goto(`http://localhost:${port}/?r=1`); await sleep(500);
  await page.evaluate(async d => { await Store.big.ready(); await Store.big.put(`chat:gym:${d}`, { id: 'gym', day: d, at: Date.now(), msgs: [{ who: 'me', text: 'Old question about squats', at: 1 }, { who: 'bot', text: 'Old answer: keep your fatigue in check.', at: 2 }] }); }, past);
  await page.evaluate(() => { location.hash = '#gym'; }); await sleep(300);

  // ---- the window: My Coach, the date as title, chips above the box ----
  ok(await page.evaluate(() => { const p = $('cp-gym'); return !p || /My Coach/.test(p.textContent); }), 'the entry point is called My Coach');
  await page.evaluate(() => Coach.open('gym')); await sleep(400);
  const hd = await page.evaluate(() => ({ t: $('coachT').textContent, tag: $('coachT').tagName, chips: [...document.querySelectorAll('#coachChips .cschip')].map(b => b.textContent) }));
  const want = await page.evaluate(() => { const d = new Date(); return d.toLocaleDateString('en-GB', { weekday: 'short' }) + ', ' + d.getDate() + ' ' + d.toLocaleDateString('en-GB', { month: 'short' }); });
  ok(hd.t === want && hd.tag === 'BUTTON', `the title is today's date as a button ("${hd.t}", want "${want}")`);
  ok(hd.chips.includes('Plan a Deload') && hd.chips.length >= 3 && hd.chips.length <= 5, `quick-reply chips sit above the box (${hd.chips.join(' / ')})`);

  // ---- a reply: label, formatting, word by word, keywords ----
  await page.evaluate(() => { const ta = $('coachIn'); ta.value = 'how am I doing?'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); });
  let partial = false; const full = REPLY.replace(/\*\*/g, '').replace(/\n- /g, ' ').length;
  for(let i = 0; i < 600; i++){ const st = await page.evaluate(() => { const w = document.querySelector('#coachList .cwork'), e = [...document.querySelectorAll('#coachList .cmsg.bot .ctext[data-mk]')].pop(); return { w: !!w, n: e ? e.textContent.length : 0, kw: e ? e.querySelectorAll('.ckw').length : 0 }; });
    if(!st.w && st.n > 0 && st.n < full - 20 && !st.kw) partial = true; if(!st.w && st.kw) break; await sleep(10); }
  await sleep(300);
  ok(partial, 'the reply comes in word by word (seen part way, keywords not yet coloured)');
  const pin = await page.evaluate(() => { const l = $('coachList'), me = [...l.querySelectorAll('.cmsg.me')].pop(); return { d: Math.round(me.getBoundingClientRect().top - l.getBoundingClientRect().top), end: l.scrollHeight - l.scrollTop - l.clientHeight }; });
  ok(pin.d >= 0 && pin.d < 40, `your question glides to the top and stays there while the answer is written under it (${pin.d}px from the top)`);
  const r = await page.evaluate(() => { const ms = [...document.querySelectorAll('#coachList .cmsg.bot')].filter(m => m.querySelector('.ctext[data-mk]')), last = ms[ms.length - 1], e = last.querySelector('.ctext');
    const kws = [...e.querySelectorAll('.ckw')];
    return { lbl: last.querySelector('.clbl') ? [...last.querySelectorAll('.cname > *')].map(e => [e.textContent, parseFloat(getComputedStyle(e).fontSize), +getComputedStyle(e).fontWeight]) : null, txt: parseFloat(getComputedStyle(last.querySelector('.ctext')).fontSize),
      face: !!(last.querySelector('.clbl .robot')), li: e.querySelectorAll('ul li').length, b: e.querySelectorAll('b').length,
      kws: kws.map(k => [k.textContent, k.className, k.tagName, k.getAttribute('aria-label') || '']), fs: getComputedStyle(e).fontSize, lh: getComputedStyle(e).lineHeight,
      kwStyle: (kw0 => kw0 ? (s => ({ fs: s.fontSize, fw: s.fontWeight, td: s.textDecorationLine, bg: s.backgroundColor, bd: s.borderTopWidth }))(getComputedStyle(kw0)) : null)(kws.find(k => !k.closest('.ctext>p:first-child:not(:only-child)')) || kws[0]),   // owner 9 Dec 2026: a keyword in the bold first line (the takeaway) is bold with it
      me: (s => ({ mw: s.maxWidth, br: s.borderBottomRightRadius, bl: s.borderBottomLeftRadius, sh: s.boxShadow }))(getComputedStyle(document.querySelector('#coachList .cmsg.me .cme'))) }; });
  ok(!!r.lbl && r.lbl.length === 2 && r.lbl[0][0] === 'Coach' && r.lbl[0][1] > r.txt && r.lbl[0][2] >= 700 && r.lbl[1][0] === 'AI Assistant' && r.lbl[1][1] < r.txt && r.lbl[1][2] <= 400 && r.face, `the reply has his face, the title Coach (bigger and bolder than the text) and a small AI Assistant under it (${JSON.stringify(r.lbl)})`);
  ok(r.li === 3 && r.b === 1, `bullets and bold are drawn (${r.li} bullets, ${r.b} bold)`);
  ok(r.kws.length === 4 && r.kws[0][0] === 'calorie deficit' && /kw-nut/.test(r.kws[0][1]) && r.kws.every(k => k[2] === 'BUTTON' && /tap/.test(k[3])), `4 coloured keywords at most, first ones only, tappable for screen readers (${r.kws.map(k => k[0]).join(', ')})`);
  ok(r.kwStyle && r.kwStyle.fs === r.fs && r.kwStyle.fw === '500' && r.kwStyle.td === 'none' && r.kwStyle.bd === '0px' && /0\)$|transparent/.test(r.kwStyle.bg), 'keywords: same size as the text, weight 500, colour only');
  ok(r.fs === '16px' && parseFloat(r.lh) / 16 >= 1.45 && parseFloat(r.lh) / 16 <= 1.65, `body text 16px, line height about 1.5-1.6 for breathing room (${r.fs} / ${r.lh})`);
  ok(r.me.mw === '85%' && parseFloat(r.me.br) < parseFloat(r.me.bl) && r.me.sh === 'none', 'your bubble: up to 85% wide, smaller bottom-right corner, no shadow');

  // ---- keyword tap: a question bubble + Coach's answer in the chat; the second tap uses the cache ----
  await page.click('#coachList .ckw[data-kw="deficit"]');
  await page.waitForFunction(() => [...document.querySelectorAll('#coachList .cmsg.bot .ctext[data-mk]')].some(e => /less energy than you burn/.test(e.textContent)), null, { timeout: 15000 }); await sleep(600);
  const q = await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .cme.cq')].pop(); if(!c) return null; const s = getComputedStyle(c);
    return { t: c.textContent.trim(), icon: !!c.querySelector('svg'), bg: s.backgroundColor, bw: s.borderTopWidth, right: c.closest('.cmsg').classList.contains('me'), sheets: document.querySelectorAll('.overlay.open').length }; });
  ok(q && q.t === 'calorie deficit' && q.icon && /0\)$|transparent/.test(q.bg) && q.bw === '1px' && q.right && q.sheets === 1, 'a tap shows an outlined question bubble on the right with a question mark, no pop-up');
  const k1 = kwCalls;
  await page.click('#coachList .ckw[data-kw="deficit"]'); await sleep(1500);
  const n2 = await page.evaluate(() => [...document.querySelectorAll('#coachList .ctext[data-mk]')].filter(e => /less energy than you burn/.test(e.textContent)).length);
  ok(k1 === 1 && kwCalls === 1 && n2 === 2, `the second tap answers from the cache, no AI call (${kwCalls} keyword call(s), ${n2} answers)`);
  const lbls = await page.evaluate(() => { const ms = [...document.querySelectorAll('#coachList .cmsg')]; let run = 0, bad = 0; ms.forEach(m => { if(m.classList.contains('bot')){ run++; if(run > 1 && m.querySelector('.clbl')) bad++; if(run === 1 && !m.querySelector('.clbl') && !m.classList.contains('cnote')) bad++; } else run = 0; }); return bad; });
  ok(lbls === 0, 'the name line shows only on the first of back-to-back Coach messages');

  // ---- long-press to copy ----
  const box = await page.evaluate(() => { const r = [...document.querySelectorAll('#coachList .cmsg.me .cme')].pop().getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.move(box.x, box.y); await page.mouse.down(); await sleep(700); await page.mouse.up(); await sleep(100);
  ok(await page.evaluate(() => /Message copied/.test($('toastMsg').textContent)), 'long-press a message copies it');

  // ---- an error: friendly words + Retry; Retry sends it again ----
  mode = 'fail';
  await page.evaluate(() => { const ta = $('coachIn'); ta.value = 'plan my week'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); });
  await page.waitForSelector('#coachList [data-retry]', { timeout: 30000 }); await sleep(200);
  const er = await page.evaluate(() => { const b = document.querySelector('#coachList [data-retry]'); return { txt: b.closest('.cmsg').querySelector('.ctext').textContent, raw: /boom|INTERNAL|500/.test(document.querySelector('#coachList').textContent) }; });
  ok(er.txt.length > 5 && !er.raw, `a failed answer shows friendly words with Retry ("${er.txt.slice(0, 60)}")`);
  const rp = await page.evaluate(() => ({ miss: /didn.t catch that, can you repeat/i.test(document.querySelector('#coachList [data-retry]').closest('.cmsg').textContent), lbl: document.querySelector('#coachList [data-retry]').textContent.trim() }));
  ok(rp.miss && rp.lbl === 'Repeat', `Coaches 3.0 A1: a failed answer says "I didn't catch that, can you repeat?" with a Repeat button (${rp.lbl})`);
  mode = 'ok';
  await page.click('#coachList [data-retry]');
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]') && !document.querySelector('#coachList [data-retry]'), null, { timeout: 30000 }); await sleep(1500);
  const rt = await page.evaluate(() => ({ mine: [...document.querySelectorAll('#coachList .cme')].filter(e => e.textContent.trim() === 'plan my week').length, ans: /Nice work/.test([...document.querySelectorAll('#coachList .ctext[data-mk]')].pop().textContent) }));
  ok(rt.mine === 1 && rt.ans, 'Retry: the error goes, your message stays once and Coach answers');

  // ---- Coaches 3.0 A7: "which exercise do you mean?" → tiles + question + answer buttons; an answer narrows; Watch Form at 1-3 ----
  await page.evaluate(() => { const ta = $('coachIn'); ta.value = 'that exercise where my arms stay straight and I pull down'; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); });
  await page.waitForSelector('#coachList .ccard.gcmatch', { timeout: 30000 }); await sleep(1500);
  const m1 = await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .ccard.gcmatch')].pop(); return { tiles: c.querySelectorAll('.gcmt').length, figs: c.querySelectorAll('.gcmt svg').length, demo: c.querySelectorAll('[data-cxdemo]').length, btns: [...c.querySelectorAll('[data-ca]')].map(b => b.textContent.trim()), q: (c.querySelector('.gcmq') || {}).textContent || '' }; });
  ok(m1.tiles === 4 && m1.figs >= 4 && m1.demo === 0 && m1.btns.join() === 'Cable,Dumbbell' && /Cable or dumbbell/.test(m1.q), `A7: 4 close exercises as tiles with pictures, the question and its answers as buttons (${JSON.stringify(m1)})`);
  await page.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + '/a7-match.png' : '/dev/null' }).catch(() => {});
  await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .ccard.gcmatch')].pop(); c.querySelector('[data-ca="0"]').click(); });
  await page.waitForFunction(() => document.querySelectorAll('#coachList .ccard.gcmatch').length === 2 && !document.querySelector('#coachList .cwork'), null, { timeout: 30000 }); await sleep(1500);
  const m2 = await page.evaluate(() => { const c = [...document.querySelectorAll('#coachList .ccard.gcmatch')].pop(); return { tiles: c.querySelectorAll('.gcmt').length, demo: c.querySelectorAll('[data-cxdemo]').length, mine: [...document.querySelectorAll('#coachList .cme')].some(e => e.textContent.trim() === 'Cable') }; });
  ok(m2.mine && m2.tiles === 2 && m2.demo === 2, `A7: tapping "Cable" sends it as your message; the next answer narrows to 2, each with Watch Form (${JSON.stringify(m2)})`);
  await page.evaluate(() => [...document.querySelectorAll('#coachList .ccard.gcmatch')].pop().querySelector('[data-cxdemo]').click()); await sleep(600);
  ok(await page.evaluate(() => $('ovDemo').classList.contains('open') && /pulldown|pullover/i.test($('dmTitle').textContent)), 'A7: Watch Form opens the form window for that exercise');
  await page.evaluate(() => close('ovDemo')); await sleep(400);

  // ---- Coaches 3.0 A8: the answer memory — same question again: from memory, no request; Ask The Coach: a fresh one; offline: memory ----
  const ask = async q => { await page.evaluate(x => { const ta = $('coachIn'); ta.value = x; ta.dispatchEvent(new Event('input')); $('coachForm').requestSubmit(); }, q);
    await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await sleep(900); };
  const lastBot = () => page.evaluate(() => { const m = [...document.querySelectorAll('#coachList .cmsg.bot')].pop(); return { text: m.querySelector('.ctext').textContent, mem: !!m.querySelector('.cmemtag'), fresh: !!m.querySelector('.cmemrow [data-retry]') }; });
  let c0 = calls; await ask('Is creatine safe to take every day?'); let lb = await lastBot();
  ok(calls - c0 === 1 && /Creatine is safe/.test(lb.text) && !lb.mem, 'A8: the first time, the coach answers (1 request)');
  c0 = calls; await ask('Is creatine safe to take every day?'); lb = await lastBot();
  ok(calls === c0 && /Creatine is safe/.test(lb.text) && lb.mem && lb.fresh, `A8: the same question again → the past answer, "From Memory" + Ask The Coach, no request (${calls - c0})`);
  c0 = calls; await page.evaluate(() => [...document.querySelectorAll('#coachList .cmemrow [data-retry]')].pop().click());
  await page.waitForFunction(() => !document.querySelector('#coachList .cwork') && !document.querySelector('#coachList[data-revealing], #coachList [data-streaming]'), null, { timeout: 30000 }); await sleep(900); lb = await lastBot();
  ok(calls - c0 === 1 && !lb.mem, 'A8: Ask The Coach gets a fresh answer (1 request)');
  await ctx.setOffline(true); c0 = calls; await ask('creatine every day safe'); lb = await lastBot(); await ctx.setOffline(false);
  ok(calls === c0 && /Creatine is safe/.test(lb.text) && lb.mem, 'A8: offline, a similar question is answered from memory');
  await page.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + '/a8-memory.png' : '/dev/null' }).catch(() => {});

  // ---- the calendar of chats; an old day read-only; Back to Today ----
  await page.click('#coachT'); await sleep(400);
  if(past.slice(0, 7) !== (await page.evaluate(() => todayKey().slice(0, 7)))){ await page.click('#calPrev'); await sleep(200); }
  const cal = await page.evaluate(([p, e]) => { const b = k => document.querySelector(`#calDays [data-cald="${k}"]`); const pb = b(p), eb = b(e);
    return { mode: $('ovCal').classList.contains('cmode'), past: pb && pb.classList.contains('has') && !pb.disabled, empty: eb && eb.disabled && eb.classList.contains('off'), wk: document.querySelectorAll('#calDays .calwkic').length,
      dot: pb && getComputedStyle(pb, '::after').backgroundColor, op: eb && getComputedStyle(eb).opacity }; }, [past, empty]);
  const sameMonth = past.slice(0, 7) === empty.slice(0, 7);
  ok(cal.mode && (cal.past || !sameMonth) && cal.wk === 0, 'the date opens the calendar of chats: a dot on the day with a chat');
  ok(!sameMonth || (cal.empty && +cal.op < .5), `days with no chat are dimmed and cannot be tapped (opacity ${cal.op})`);
  await page.click(`#calDays [data-cald="${past}"]`); await sleep(400);
  const old = await page.evaluate(() => ({ form: getComputedStyle($('coachForm')).display, back: !$('coachOld').classList.contains('hide') && $('coachToday').textContent, txt: $('coachList').textContent, kwBtn: document.querySelectorAll('#coachList button.ckw').length, kwSpan: document.querySelectorAll('#coachList span.ckw').length, t: $('coachT').textContent }));
  ok(old.form === 'none' && old.back === 'Back to Today' && /Old question about squats/.test(old.txt) && /Old answer/.test(old.txt), 'an old day opens read-only: its messages, no box, a Back to Today button');
  ok(old.kwBtn === 0 && old.kwSpan === 1 && old.t !== want, `old chats keep keyword colours but nothing to tap; the title shows that day (${old.t})`);
  await page.click('#coachToday'); await sleep(300);
  ok(await page.evaluate(want => getComputedStyle($('coachForm')).display !== 'none' && $('coachOld').classList.contains('hide') && $('coachT').textContent === want && /plan my week/.test($('coachList').textContent), want), 'Back to Today: the live chat and the box come back');

  // ---- keyword colours read at 4.5:1 in Light mode too; the gym antenna follows the theme colour ----
  const con = await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; const box = document.querySelector('#ovCoach .coachwin'), out = {};
    const lum = c => { const f = /^color\(srgb/.test(c) ? 1 : 255, m = c.replace(/^color\(srgb/, '').match(/[\d.]+/g).map(Number).slice(0, 3).map(v => { v /= f; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; };
    let bg = getComputedStyle(box).backgroundColor; if(/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) bg = getComputedStyle(document.body).backgroundColor;
    ['nut', 'sci', 'rec', 'pos', 'warn'].forEach(k => { const s = document.createElement('span'); s.className = 'kw-' + k; box.appendChild(s); const c = getComputedStyle(s).color; s.remove();
      const a = lum(c), b = lum(bg); out[k] = Math.round((Math.max(a, b) + .05) / (Math.min(a, b) + .05) * 10) / 10; });
    out.bg = bg; return out; });
  const bgc = con.bg; delete con.bg;
  ok(Object.values(con).every(v => v >= 4.5) && !/rgba\(\d+, \d+, \d+, 0\.\d/.test(bgc), 'keyword colours read at >= 4.5:1 in Light mode: ' + JSON.stringify(con) + ' on ' + bgc);
  ok(await page.evaluate(() => /var\(--t-accent/.test((document.querySelector('#rAnt .rant') || {}).getAttribute && !!document.querySelector('#rGymBase use[href="#rAnt"]') ? document.querySelector('#rAnt .rant').getAttribute('style') : '')), 'the gym robot\'s antenna uses the theme colour');

  // after a restart: keyword questions are still outlined questions, and the keyword answers stay out of what the AI reads
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await page.goto(`http://localhost:${port}/?r=2`); await sleep(500);
  await page.evaluate(() => { location.hash = '#gym'; }); await sleep(300); await page.evaluate(() => Coach.open('gym')); await sleep(400);
  await page.evaluate(() => { const m = document.querySelector('#coachList [data-more]'); if(m) m.click(); }); await sleep(300);   // the earlier messages (more than fit on screen)
  const back = await page.evaluate(() => ({ q: document.querySelectorAll('#coachList .cme.cq').length, plain: [...document.querySelectorAll('#coachList .cme:not(.cq)')].some(e => e.textContent.trim() === 'calorie deficit'),
    self: [...document.querySelectorAll('#coachList .ctext[data-mk]')].filter(e => /less energy than you burn/.test(e.textContent)).some(e => e.querySelector('.ckw[data-kw="deficit"]')) }));
  ok(back.q >= 1 && !back.plain && !back.self, `after a restart the keyword questions keep their look (${back.q}) and answers don't colour their own keyword`);
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crashed: ' + (e && e.stack || e)); process.exit(1); });
