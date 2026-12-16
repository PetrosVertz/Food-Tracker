#!/usr/bin/env node
// Glass-visor coaches, moods, pills and voice input (owner 2026-12-15), real app. Run: node tools/coach-moods-e2e.js [--shots DIR]   (exit 1 = a check failed)
// Checks: the robots draw the glass visor with eyes in the bright theme shade (--t-accent-hi) in Dark and Light; the Gym Coach's band sits over the visor;
// coach pills and the main button are the same height and the pill face is centred; .new / .alert / data-mood swap in the right mood face;
// the live workout robot sweats (work mood); the chat mic types what you say, shows the listening state and the coach's Listening mood; no page errors.
const fs = require('fs'), path = require('path'), http = require('http');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const root = path.join(__dirname, '..'), shots = arg('--shots');
let fails = 0; const ok = (c, m) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m); } };
const pw = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port;
// a stand-in for the phone's speech recognition: the test says words with window.__say(text, final) and ends with window.__hush(error)
const FAKE_SR = () => { window.__srs = []; window.SpeechRecognition = window.webkitSpeechRecognition = class { constructor(){ window.__srs.push(this); window.__say = (t, fin) => this.onresult && this.onresult({ results: [Object.assign([{ transcript: t }], { isFinal: !!fin })] });
  window.__sayAll = list => this.onresult && this.onresult({ results: list.map(([t, fin]) => Object.assign([{ transcript: t }], { isFinal: !!fin })) });
  window.__hush = e => { if(e && this.onerror) this.onerror({ error: e }); if(this.onend) this.onend(); }; } start(){ this.started = true; } stop(){ this.stopped = true; if(this.onend) this.onend(); } }; };
const set = (i, done) => ({ id: 's' + i, type: 'N', w: String(60 + i * 2.5), r: '8', done: !!done, ...(done ? { at: Date.now() - 1e4 } : {}) });
const workout = () => ({ id: 'a1', date: new Date().toISOString().slice(0, 10), start: new Date(Date.now() - 5e5).toISOString(), clock0: Date.now() - 5e5, name: 'Push', type: 'push', prs: [],
  exercises: [{ exId: 'bench', reps: '8', rest: 90, t0: Date.now() - 5e5, sets: [set(0, 1), set(1)] }] });
(async () => {
  const browser = await pw.chromium.launch(), errs = [];
  const open = async (theme, o = {}) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: shots ? 2 : 1, colorScheme: theme });
    page.on('pageerror', e => errs.push(e.message)); await page.addInitScript(o.speech === false ? () => { window.SpeechRecognition = window.webkitSpeechRecognition = undefined; } : FAKE_SR);
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await page.evaluate(([theme, a]) => { localStorage.clear(); localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: 'en', lastBackup: new Date().toISOString(), theme: { mode: theme } }));
      localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'T' })); localStorage.setItem('ft.settings.v1', JSON.stringify({ geminiKey: 'AIzaTEST' }));
      if(a) localStorage.setItem('ft.gym.active', JSON.stringify(a)); }, [theme, o.workout ? workout() : null]);
    await page.goto(`http://localhost:${port}/?r=1${o.hash ? '#' + o.hash : ''}`, { waitUntil: 'load' }); await page.waitForTimeout(900); return page; };
  const shot = async (p, n) => { if(shots) { fs.mkdirSync(shots, { recursive: true }); await p.screenshot({ path: path.join(shots, n + '.png') }); } };
  const vis = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none'; }, sel);
  for(const theme of ['dark', 'light']) {
    const p = await open(theme);
    const r = await p.evaluate(() => { const pill = document.querySelector('#cp-chef'), fab = document.getElementById('fab'), face = pill.querySelector('.cpface'), svg = face.querySelector('svg.robot');
      const R = e => e.getBoundingClientRect(), hi = getComputedStyle(document.documentElement).getPropertyValue('--t-accent-hi').trim();
      const eye = svg.querySelector('.rfi0 .rlook rect'), fill = eye ? getComputedStyle(eye).fill : '';
      return { pillH: R(pill).height, fabH: R(fab).height, pillTop: R(pill).top, fabTop: R(fab).top, faceC: R(face).top + R(face).height / 2, pillC: R(pill).top + R(pill).height / 2,
        bg: getComputedStyle(face).backgroundColor, hi, fill, visor: !!svg.querySelector('use[href="#rVisorChef"]'), hidden: pill.classList.contains('hide') }; });
    ok(!r.hidden && r.pillH === 48 && r.fabH === 48 && Math.abs(r.pillTop - r.fabTop) < 1, `${theme}: coach pill and main button are the same height (${r.pillH} / ${r.fabH})`);
    ok(Math.abs(r.faceC - r.pillC) < 1 && r.bg === 'rgba(0, 0, 0, 0)', `${theme}: the pill face is centred, no circle behind it`);
    ok(r.visor && /^#/.test(r.hi) && r.fill !== '' && r.fill !== 'rgb(0, 0, 0)', `${theme}: glass visor drawn, eyes in the bright theme shade (${r.hi} → ${r.fill})`);
    // moods: notification, warning, sleepy off by day
    const m = await p.evaluate(() => { const pill = document.getElementById('cp-chef'), show = c => { const u = pill.querySelector('.rm' + c); return u && getComputedStyle(u).display !== 'none'; },
      idle = () => getComputedStyle(pill.querySelector('.rfi0')).display !== 'none', out = {};
      out.idle = idle() && !show('Happy') && !show('Warn');
      pill.classList.add('new'); out.happy = show('Happy') && !idle(); pill.classList.add('alert'); out.warn = show('Warn') && !show('Happy');
      out.badge = getComputedStyle(pill, '::after').backgroundColor; pill.classList.remove('new', 'alert');
      document.body.classList.add('rsleep'); out.sleep = show('Sleep'); document.body.classList.remove('rsleep'); return out; });
    ok(m.idle, `${theme}: idle face by default`); ok(m.happy, `${theme}: .new → the happy notification face`); ok(m.warn && m.badge === 'rgb(255, 176, 32)', `${theme}: .alert → the amber warning face and an amber "!" (${m.badge})`);
    ok(m.sleep, `${theme}: late at night the pill robot is sleepy`);
    await shot(p, 'pill_' + theme);
    // the gym robot: band drawn after the face (over the visor)
    const g = await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = AI.robot('gym', 60); const s = d.firstChild, kids = [...s.querySelectorAll('.rbody > g > *')].map(e => e.getAttribute('href') || e.getAttribute('class'));
      return { face: kids.indexOf('rfi0'), band: kids.indexOf('#rGymOver'), visor: !!document.querySelector('#rGymBase use[href="#rVisorGym"]') }; });
    ok(g.visor && g.face > -1 && g.band > g.face, `${theme}: the Gym Coach's band is drawn over the visor and eyes`);
    // voice: open the Food Coach chat, tap the mic, speak, stop
    await p.evaluate(() => Coach.open('chef')); await p.waitForTimeout(700);
    ok(await vis(p, '#coachMic'), `${theme}: a microphone in the coach chat box`);
    await p.click('#coachMic'); await p.waitForTimeout(150);
    let v = await p.evaluate(() => ({ on: document.getElementById('coachForm').classList.contains('listen'), wave: getComputedStyle(document.getElementById('coachListen')).display, pressed: document.getElementById('coachMic').getAttribute('aria-pressed'),
      mood: (document.getElementById('cb-chef') || {}).dataset ? document.getElementById('cb-chef').dataset.mood : '', started: window.__srs.length && window.__srs[0].started }));
    ok(v.on && v.wave === 'flex' && v.pressed === 'true' && v.started, `${theme}: tapping the mic starts listening (outline, wave, stop key)`);
    ok(v.mood === 'listen', `${theme}: the coach plays the Listening mood while you talk (${v.mood})`);
    await p.evaluate(() => window.__say('should I add', false)); await p.waitForTimeout(50);
    await p.evaluate(() => { window.__w0 = document.querySelector('.cghost span'); });
    await p.evaluate(() => window.__say('should I add a fourth set', true)); await p.waitForTimeout(50);
    // owner 2026-12-16: the words fade in where they land (a copy of the text over the box), the ones already there don't flash again
    v = await p.evaluate(() => { const ta = document.getElementById('coachIn'), g = document.querySelector('.cghost'), sp = g ? [...g.children] : [];
      const a = ta.getBoundingClientRect(), b = g ? g.getBoundingClientRect() : {};
      return { g: !!g, txt: g && g.textContent, val: ta.value, clear: getComputedStyle(ta).color === 'rgba(0, 0, 0, 0)', same: sp[0] === window.__w0,
        fade: sp.length && getComputedStyle(sp[sp.length - 1]).animationName, n: sp.length, line: g && getComputedStyle(g).lineHeight === getComputedStyle(ta).lineHeight,
        fit: g && Math.abs(a.left - b.left) < 1 && Math.abs(a.top - b.top) < 1 && Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1 }; });
    ok(v.g && v.txt === v.val && v.clear && v.fit && v.line, `${theme}: the words show in a copy lying exactly over the box ("${v.txt}")`);
    ok(v.fade === 'cwIn' && v.same && v.n === 6, `${theme}: new words fade in, the words already there stay put (${v.n} words, ${v.fade})`);
    await shot(p, 'mic_' + theme);
    // owner 2026-12-16: the phone ending a round on its own (a pause) does not stop it: a new round starts and the words carry on
    await p.evaluate(() => window.__hush('no-speech')); await p.waitForTimeout(200);
    v = await p.evaluate(() => ({ n: window.__srs.length, on: document.getElementById('coachForm').classList.contains('listen'), started: window.__srs[window.__srs.length - 1].started }));
    ok(v.n === 2 && v.on && v.started, `${theme}: a pause does not stop the mic, it keeps listening (${v.n} rounds)`);
    // some Android phones send the sentence again as a longer piece: no doubled words
    await p.evaluate(() => window.__sayAll([['with', true], ['with 80 kilos', true], ['today', false]])); await p.waitForTimeout(50);
    v = await p.evaluate(() => ({ val: document.getElementById('coachIn').value, on: document.getElementById('coachForm').classList.contains('listen') }));
    ok(v.val === 'should I add a fourth set with 80 kilos today' && v.on, `${theme}: words from both rounds, no repeats ("${v.val}")`);
    await p.click('#coachMic'); await p.waitForTimeout(150);
    v = await p.evaluate(() => ({ val: document.getElementById('coachIn').value, on: document.getElementById('coachForm').classList.contains('listen'), send: document.getElementById('coachSend').disabled, mood: document.getElementById('cb-chef').dataset.mood || '' }));
    ok(v.val === 'should I add a fourth set with 80 kilos today' && !v.on && !v.send && !v.mood, `${theme}: tapping the mic again stops it, the words stay in the box to send ("${v.val}")`);
    v = await p.evaluate(() => ({ g: !!document.querySelector('.cghost'), col: getComputedStyle(document.getElementById('coachIn')).color }));
    ok(!v.g && v.col !== 'rgba(0, 0, 0, 0)', `${theme}: after stopping, the box shows its own text again (${v.col})`);
    // no new words for the quiet time (2 minutes; shortened here) → it turns itself off with a notice
    await p.evaluate(() => { Phone.listenIdle = 400; }); await p.click('#coachMic'); await p.waitForTimeout(150);
    await p.evaluate(() => window.__hush('no-speech')); await p.waitForTimeout(150);
    ok(await p.evaluate(() => document.getElementById('coachForm').classList.contains('listen')), `${theme}: still listening before the quiet time is up`);
    await p.waitForTimeout(500);
    v = await p.evaluate(() => ({ on: document.getElementById('coachForm').classList.contains('listen'), toast: document.getElementById('toast').textContent || '' }));
    ok(!v.on && /2 minutes of quiet/.test(v.toast), `${theme}: no new words for the quiet time → the mic turns off with a notice`);
    await p.evaluate(() => { Phone.listenIdle = 120000; });
    await p.click('#coachMic'); await p.waitForTimeout(100); await p.evaluate(() => window.__hush('not-allowed')); await p.waitForTimeout(200);
    ok(await p.evaluate(() => /microphone/i.test(document.getElementById('toast').textContent || '')), `${theme}: no microphone permission → a plain hint`);
    await p.close(); }
  { const p = await open('dark', { speech: false }); await p.evaluate(() => Coach.open('chef')); await p.waitForTimeout(600);
    ok(!(await vis(p, '#coachMic')), 'no speech on the phone → no mic'); await p.close(); }
  { const p = await open('dark', { workout: true }); await p.evaluate(() => { if(!document.getElementById('ovSession').classList.contains('open')) openSession(); }); await p.waitForTimeout(800);
    const w = await p.evaluate(() => { const c = document.getElementById('sesCoach'), d = c.querySelector('.rdrips'); return { mood: c.dataset.mood, drips: d && getComputedStyle(d).display !== 'none', face: getComputedStyle(c.querySelector('.rmWork')).display }; });
    ok(w.mood === 'work' && w.drips && w.face !== 'none', 'live workout: the Gym Coach pants and sweats (workout idle)');
    await shot(p, 'workout'); await p.close(); }
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
