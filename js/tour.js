// Food Track · Gym Buddy — the app tour (Dec 2026, owner-approved mock-up "App tour: real screens, one part at a time").
// Short-video style: real screens of the app (pictures + outlines from js/data/tour.js, made by tools/tour-capture.js). Each screen
// plays for a moment, then pauses: the screen greys out except one outlined part (the outline follows the part's own shape: rounded
// cards, pills, circles, the slices of the tools wheel) and a card explains it. A timer line runs on each part (pause / play button);
// Next / Back step one part at a time; tapping the right side of the screen jumps to the next screen, the left side to the one before.
// Between screens a small dot travels to the button the user would press and presses it (or the page scrolls). Reduce Motion: the
// timer starts paused, no finger, no glides. Opened by Settings › About › Watch The Tour Again (a new user gets the short welcome instead: js/tips.js).
// Public: Tour.start(onDone), Tour.running(). Words: strings.js (trS_*, tr_*, trN_*, tr*).
const Tour = (() => {
  const W = 390, H = 844, NS = 'http://www.w3.org/2000/svg';
  let st = null, done = null, tm = [], clock = 0, br = 0, raf = 0, hold = 0, cur = null, skey = '', oc = {}, E = {};
  const shots = () => TOUR_SHOTS[lang === 'el' && TOUR_SHOTS.el ? 'el' : 'en'];
  const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const later = (ms, fn) => tm.push(setTimeout(fn, ms)), clearLater = () => { tm.forEach(clearTimeout); tm = []; };
  const stop = () => shots()[st.s].stops[st.k];
  const dur = () => { const p = stop(); return 4000 + Math.min(5000, t('tr_' + p[5]).length * 45); };
  const total = () => shots().reduce((n, z) => n + z.stops.length, 0);

  // ---------- the outline: any shape as 96 points, clockwise from the top, so one shape can glide into the next ----------
  function outline(p){
    const [x, y, w, h, sh] = p, N = 96, d = [];
    const arc = (cx, cy, r, a0, a1, n) => { for(let i = 0; i <= n; i++){ const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; d.push([cx + r * Math.sin(a), cy - r * Math.cos(a)]); } };
    if(sh && sh.pie){ const [a0, a1] = sh.pie, [cx, cy] = sh.c; arc(cx, cy, sh.r1, a0, a1, 40); arc(cx, cy, sh.r0, a1, a0, 16); }
    else if(sh === 'c') arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, 360, 64);
    else { const r = Math.min(sh === 'p' ? h / 2 : +sh || 20, w / 2, h / 2);
      arc(x + w - r, y + r, r, 0, 90, 10); arc(x + w - r, y + h - r, r, 90, 180, 10); arc(x + r, y + h - r, r, 180, 270, 10); arc(x + r, y + r, r, 270, 360, 10); }
    d.push(d[0]);
    const L = [0]; for(let i = 1; i < d.length; i++) L.push(L[i - 1] + Math.hypot(d[i][0] - d[i - 1][0], d[i][1] - d[i - 1][1]));
    const T = L[L.length - 1], out = []; let j = 0;
    for(let i = 0; i < N; i++){ const tt = T * i / N; while(L[j + 1] < tt) j++; const f = (tt - L[j]) / (L[j + 1] - L[j] || 1); out.push([d[j][0] + (d[j + 1][0] - d[j][0]) * f, d[j][1] + (d[j + 1][1] - d[j][1]) * f]); }
    const mx = out.reduce((a, q) => a + q[0], 0) / N, my = out.reduce((a, q) => a + q[1], 0) / N;
    let best = 0, bv = 9; out.forEach((q, i) => { const a = Math.abs(Math.atan2(q[0] - mx, my - q[1])); if(a < bv){ bv = a; best = i; } });
    return out.slice(best).concat(out.slice(0, best));
  }
  const pathOf = pts => 'M' + pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z';
  function drawShape(pts){ const d = pathOf(pts); E.hole.setAttribute('d', 'M-60 -60H450V904H-60Z' + d); E.glow.setAttribute('d', d); E.ring.setAttribute('d', d); }
  function shapeTo(){ const key = lang + st.s + ':' + st.k; if(!oc[key]) oc[key] = outline(stop()); const to = oc[key];
    if(key === skey) return; skey = key; cancelAnimationFrame(raf);
    if(!cur || calm()){ cur = to; drawShape(cur); return; }
    const from = cur, t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / 520), e = 1 - Math.pow(1 - k, 4);
      cur = from.map((q, i) => [q[0] + (to[i][0] - q[0]) * e, q[1] + (to[i][1] - q[1]) * e]); drawShape(cur); if(k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); }

  // ---------- build once per run ----------
  function build(){
    const L = shots(), box = $('tourBody');
    box.innerHTML = `<div class="tr-stage" id="trStage">
      <div class="tr-shots">${L.map((z, i) => `<img alt="" data-i="${i}" decoding="async" draggable="false">`).join('')}</div>
      <svg class="tr-spot" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><filter id="trGlowF" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter></defs>
        <path class="tr-hole" fill-rule="evenodd"/><path class="tr-glow" fill="none" stroke-width="8" stroke-linejoin="round" filter="url(#trGlowF)"/><path class="tr-ring" fill="none" stroke-width="2" stroke-linejoin="round"/></svg>
      <div class="tr-dot" aria-hidden="true"><i class="tr-rip"></i><i class="tr-fing"></i></div>
      <button type="button" class="tr-zone tr-zl" data-tr="prevScreen" aria-label="${esc(t('trPrevScr'))}"></button><button type="button" class="tr-zone tr-zr" data-tr="nextScreen" aria-label="${esc(t('trNextScr'))}"></button>
      <div class="tr-bars" style="grid-template-columns:repeat(${L.length},minmax(0,1fr))">${L.map(() => '<i><b></b></i>').join('')}</div>
      <div class="tr-card" role="dialog" aria-modal="true" aria-labelledby="trTitle">
        <div class="tr-hd"><span class="tr-chip"></span><span class="tr-count"></span><button type="button" class="tr-pp" data-tr="auto"></button><button type="button" class="tr-skip" data-tr="skip">${esc(t('trSkip'))}</button></div>
        <div class="tr-time"><i></i></div><div class="tr-title" id="trTitle"></div><div class="tr-text"></div>
        <div class="tr-btns"><button type="button" class="tr-back" data-tr="back">${esc(t('trBack'))}</button><button type="button" class="tr-next" data-tr="next"></button></div>
      </div></div>`;
    E = { stage: $('trStage'), imgs: [...box.querySelectorAll('.tr-shots img')], hole: box.querySelector('.tr-hole'), glow: box.querySelector('.tr-glow'), ring: box.querySelector('.tr-ring'),
      dot: box.querySelector('.tr-dot'), bars: [...box.querySelectorAll('.tr-bars b')], card: box.querySelector('.tr-card'), chip: box.querySelector('.tr-chip'), count: box.querySelector('.tr-count'),
      pp: box.querySelector('.tr-pp'), time: box.querySelector('.tr-time i'), title: box.querySelector('.tr-title'), text: box.querySelector('.tr-text'), back: box.querySelector('.tr-back'), next: box.querySelector('.tr-next') };
    fit(); cur = null; skey = '';
  }
  function fit(){ if(!E.stage) return; const s = Math.min(innerWidth / W, innerHeight / H); E.stage.style.transform = `translate(${(innerWidth - W * s) / 2}px,${(innerHeight - H * s) / 2}px) scale(${s})`; }
  // pictures load as they are needed: this screen and the next two
  function feed(){ const L = shots(); E.imgs.forEach((im, i) => { if(!im.src && i >= st.s - 1 && i <= st.s + 2) im.src = L[i].img; }); }

  // ---------- draw the state ----------
  function render(){
    const L = shots(), S = L[st.s], p = stop(), [x, y, w, h, , key, nk] = p, paused = st.paused, cy = y + h / 2, c = calm();
    feed();
    E.stage.classList.toggle('tr-calm', c); E.stage.classList.toggle('tr-paused', paused); E.stage.classList.toggle('tr-out', !!st.out); E.stage.classList.toggle('tr-glowon', !!st.glow);
    E.imgs.forEach((im, i) => { const on = i === st.s, was = st.scr && i === st.from;
      im.setAttribute('aria-hidden', String(!on)); im.alt = on ? t('trS_' + S.n) : '';
      if(st.scr){ im.className = st.scr === 'pre' ? 'tr-nomove' : 'tr-scroll'; im.style.opacity = on || (was && st.scr === 'pre') ? 1 : 0;
        im.style.transform = on ? (st.scr === 'pre' ? 'translateY(420px)' : 'none') : was ? (st.scr === 'pre' ? 'none' : 'translateY(-420px)') : 'none'; }
      else { im.className = ''; im.style.opacity = on ? 1 : 0; im.style.transform = `scale(${on ? (paused ? 1 : 1.015) : 1.04})`; } });
    shapeTo();
    // the card sits under the part, or over it when the part is low; a very tall part puts it at the bottom
    let top = 'auto', bot = 'auto'; if(h > 420) bot = (H - (y + h) + 16) + 'px'; else if(cy > 430) bot = (H - y + 14) + 'px'; else top = (y + h + 14) + 'px';
    E.card.style.top = top; E.card.style.bottom = bot; E.card.classList.toggle('on', paused && !st.out);
    E.chip.textContent = t('trS_' + S.n);
    const nth = L.slice(0, st.s).reduce((n, z) => n + z.stops.length, 0) + st.k + 1, last = st.s === L.length - 1 && st.k === S.stops.length - 1;
    E.count.textContent = t('trCount', { n: nth, m: total() });
    E.pp.innerHTML = svgIcon(st.auto ? 'pause' : 'play', 16, 2.6); E.pp.setAttribute('aria-label', t(st.auto ? 'trPause' : 'trPlay'));
    E.title.textContent = t('tr_' + key + 'T'); E.text.textContent = t('tr_' + key);
    E.back.disabled = st.s === 0 && st.k === 0; E.next.textContent = last ? t('trDone') : t(nk || 'trNext');
    E.time.style.transition = st.el ? 'width .1s linear' : 'none'; E.time.style.width = Math.min(100, Math.round(st.el / dur() * 100)) + '%';
    E.bars.forEach((b, i) => { b.style.width = i < st.s ? '100%' : i === st.s ? Math.round((st.k + Math.min(1, st.el / dur())) / S.stops.length * 100) + '%' : '0%'; b.classList.toggle('done', i < st.s); });
    const f = st.tap; E.dot.dataset.ph = f ? f.ph : 'off'; E.dot.classList.toggle('on', !!(f && f.on));
    if(f){ E.dot.style.left = f.x + 'px'; E.dot.style.top = f.y + 'px'; }
  }
  const set = o => { Object.assign(st, o); render(); };

  // ---------- moving through it ----------
  function play(){ clearTimeout(hold); set({ paused: false }); hold = setTimeout(() => set({ paused: true }), 900); }
  function swap(fn){ if(calm()){ fn(); render(); return; } set({ out: true }); later(170, () => { fn(); set({ out: false }); }); }
  function advance(){ const L = shots(), S = L[st.s];
    if(st.k < S.stops.length - 1) swap(() => { st.k++; st.el = 0; });
    else if(st.s < L.length - 1) goScreen(st.s + 1, true); else finish(); }
  function goScreen(n, show){ const v = shots()[n].via; clearLater();
    if(show && v === 'scroll' && !calm()){ set({ paused: false, el: 0, tap: null, scr: 'pre', from: st.s, s: n, k: 0 });
      later(40, () => set({ scr: 'go' })); later(900, () => { set({ scr: null }); play(); }); return; }
    if(!show || !Array.isArray(v) || calm()){ set({ s: n, k: 0, el: 0, tap: null, scr: null }); play(); return; }
    // the dot appears a little away from the button, travels to it on a gentle curve, presses, springs back, and the next screen opens
    const [tx, ty] = v, cl = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
    const sx = cl(tx > 195 ? tx - 150 : tx + 150, 40, 350), sy = cl(ty > 560 ? ty - 230 : ty + 240, 90, 790), T = o => set({ tap: { ...st.tap, ...o } });
    set({ paused: false, el: 0, tap: { x: sx, y: sy, on: false, ph: 'appear' } });
    later(60, () => T({ on: true })); later(420, () => T({ x: tx, y: ty, ph: 'move' })); later(1330, () => T({ ph: 'down' })); later(1480, () => T({ ph: 'up' }));
    later(1720, () => { st.s = n; st.k = 0; T({ on: false, ph: 'leave' }); play(); Phone.haptic(); }); later(2100, () => set({ tap: null })); }
  function tick(){ if(!st) return; if(!$('ovTour').classList.contains('open')){ finish(true); return; }   // closed some other way (the phone's Back): same as Skip
    if(!st.auto || !st.paused || st.out || st.tap) return; const el = st.el + 100; if(el >= dur()) advance(); else set({ el }); }
  function onTap(e){ const b = e.target.closest('[data-tr]'); if(!b || !st) return; const k = b.dataset.tr, L = shots(); Phone.haptic();
    if(k === 'skip') return finish();
    if(k === 'auto') return set({ auto: !st.auto });
    if(k === 'nextScreen'){ if(st.s < L.length - 1) goScreen(st.s + 1, false); else finish(); return; }
    if(k === 'prevScreen') return goScreen(Math.max(0, st.s - 1), false);
    if(st.tap) return;
    if(k === 'next'){ if(!st.paused){ clearTimeout(hold); return set({ paused: true }); } return advance(); }
    if(k === 'back'){ if(st.k > 0) swap(() => { st.k--; st.paused = true; st.el = 0; }); else if(st.s > 0) set({ s: st.s - 1, k: L[st.s - 1].stops.length - 1, paused: true, el: 0 }); } }

  function start(onDone){
    if(typeof TOUR_SHOTS === 'undefined'){ if(onDone) onDone(); return; }
    done = onDone || null; st = { s: 0, k: 0, paused: false, out: false, glow: false, el: 0, auto: !calm(), tap: null, scr: null, from: 0 }; oc = {};
    build(); $('tourBody').onclick = onTap; open('ovTour'); render(); play();
    clearInterval(clock); clock = setInterval(tick, 100);
    clearInterval(br); if(!calm()) br = setInterval(() => { if(st) set({ glow: !st.glow }); }, 1200);
    addEventListener('resize', fit); }
  function finish(closed){ if(!st) return; st = null; clearLater(); clearInterval(clock); clearInterval(br); clearTimeout(hold); cancelAnimationFrame(raf); removeEventListener('resize', fit);
    if(!closed) close('ovTour'); const cb = done; done = null; if(cb) cb(); }
  return { start, running: () => !!st, _outline: outline };
})();
