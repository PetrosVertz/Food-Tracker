// Active Exercise Layout Sandbox (Refinement Patch 13, owner note #16). DESIGN TOOL ONLY: nothing here is loaded by the app.
// It opens the REAL app (same html, css, js) in an iframe on this local address, fills it with made-up demo data, opens the real active
// workout window, and lays an editing layer on top: every control can be dragged and resized (CSS `translate` + `scale` only, so the
// app's own layout is untouched and controls never push each other around). Layout is exported as a readable spec.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const host = location.hostname;
  const ST = window.__STATIC || null;   // set only in the single-file build: screens are pre-photographed, nothing is seeded anywhere
  if(!ST && host !== 'localhost' && host !== '127.0.0.1' && host !== '[::1]'){ $('err').style.display = 'flex'; return; }   // never seed demo data anywhere but a local origin

  // ---------- presets ----------
  const DEVICES = [
    { name: 'iPhone 14 / 15 (390 × 844)', w: 390, h: 844, st: 47, sb: 34 },
    { name: 'iPhone SE (375 × 667)', w: 375, h: 667, st: 20, sb: 0 },
    { name: 'iPhone Pro Max (430 × 932)', w: 430, h: 932, st: 59, sb: 34 },
    { name: 'Small Android (360 × 640)', w: 360, h: 640, st: 24, sb: 0 },
    { name: 'Pixel (412 × 915)', w: 412, h: 915, st: 24, sb: 0 },
    { name: 'Narrowest (320 × 568)', w: 320, h: 568, st: 20, sb: 0 },
  ];
  const now = () => Date.now();
  const set = (id, type, w, r, done, extra) => Object.assign({ id, type, w, r, done: !!done }, done ? { at: now() - 6e4 * (9 - parseInt(id.slice(1), 10) % 9) } : {}, extra || {});
  const pairs = (n, done, w, r) => Array.from({ length: n }, (_, i) => ['L', 'R'].map(side => set(`u${i}${side}`, 'N', i < done ? w : '', i < done ? r : '', i < done, { side, pr: 'p' + i }))).flat();
  const SCEN = [
    { id: 'multi', name: 'Several Sets', note: 'Warm-up, done and open sets', pg: 0, ex: () => [
      { exId: 'bench', reps: '8', rest: 90, sets: [set('s1', 'W', '40', '10', 1), set('s2', 'N', '80', '8', 1), set('s3', 'N', '80', '8', 1), set('s4', 'N', '', '', 0), set('s5', 'N', '', '', 0)] },
      { exId: 'ohp', reps: '8', rest: 90, sets: [set('t1', 'N', '', '', 0), set('t2', 'N', '', '', 0), set('t3', 'N', '', '', 0)] },
      { exId: 'row', reps: '10', rest: 90, sets: [set('r1', 'N', '', '', 0)] }] },
    { id: 'uni', name: 'Left / Right Sets', note: 'One side at a time, with the joint tick', pg: 0, ex: () => [
      { exId: 'pushdown', reps: '10', rest: 90, uni: true, jt: true, sets: pairs(3, 1, '6.8', '10') },
      { exId: 'ohp', reps: '8', rest: 90, sets: [set('z', 'N', '', '', 0)] }] },
    { id: 'rest', name: 'Rest Timer Running', note: 'Rest bracket held near 1:15 (simulated)', pg: 0, rest: true, ex: () => [
      { exId: 'bench', reps: '8', rest: 90, sets: [set('s1', 'N', '80', '8', 1), set('s2', 'N', '80', '8', 1), set('s3', 'N', '', '', 0)] },
      { exId: 'ohp', reps: '8', rest: 90, sets: [set('t1', 'N', '', '', 0)] }] },
    { id: 'hold', name: 'Timed Hold Running', note: 'Plank countdown (simulated, 10 min hold)', pg: 1, hold: true, ex: () => [
      { exId: 'bench', reps: '8', rest: 90, sets: [set('s1', 'N', '', '', 0)] },
      { exId: 'plank', reps: '600', rest: 60, sets: [set('c1', 'N', '', '600', 0), set('c2', 'N', '', '600', 0)] }] },
    { id: 'all', name: 'Every Control', note: 'Every optional button switched on: superset, drop, RIR, half reps, negatives, finished card', pg: 0, rest: true, gx: true, ex: () => [
      { exId: 'bench', reps: '8', rest: 90, ss: 1, sets: [set('a1', 'W', '40', '10', 1), set('a2', 'N', '80', '8', 1), set('a3', 'N', '', '', 0), set('a4', 'D', '', '', 0, { drop: true })] },
      { exId: 'ohp', reps: '8', rest: 90, ss: 1, cv: { ask: true }, sets: [set('b1', 'N', '', '', 0), set('b2', 'N', '', '', 0)] },
      { exId: 'pushdown', reps: '10', rest: 90, uni: true, jt: true, sets: pairs(2, 1, '6.8', '10') },
      { exId: 'row', reps: '10', rest: 90, ended: true, sets: [set('d1', 'N', '60', '10', 1), set('d2', 'N', '60', '10', 1)] }] },
    { id: 'long', name: 'Long Card (Scroll)', note: 'Ten sets, to test scrolling', pg: 0, ex: () => [
      { exId: 'bench', reps: '8', rest: 90, sets: Array.from({ length: 10 }, (_, i) => set('l' + i, 'N', i < 4 ? '80' : '', i < 4 ? '8' : '', i < 4)) },
      { exId: 'ohp', reps: '8', rest: 90, sets: [set('t1', 'N', '', '', 0)] }] },
  ];

  // ---------- movable controls: which parts of the real screen can be edited ----------
  // [selector, role, label, scope?]  scope = only gives its children a stable path (not movable itself). First match wins.
  const ROLES = [
    ['.exc', 'card', 'Card', 1], ['.setrow', 'set', 'Set', 1],
    ['#sesName', 'title', 'Workout Title'], ['.exgear', 'gear', 'Settings Gear'], ['.extier', 'tier', 'Tier Badge'],
    ['.exname', 'name', 'Exercise Name'], ['.tierneed', 'tierneed', 'Tier Note'], ['.exmeta', 'meta', 'Muscle And Equipment'],
    ['.expills', 'pills', 'Pill Row'], ['.pill2', 'pill', 'Pill'], ['.sethead', 'head', 'Column Headings'],
    ['.snum', 'num', 'Set Number'], ['.gymsbox', 'box', 'Value Box'], ['.sok', 'tick', 'Done Tick'], ['.adddrop', 'adddrop', 'Add Drop'],
    ['.newset', 'newset', 'New Set'], ['.endex2', 'endex', 'End Exercise'], ['.exfoot', 'foot', 'Button Row'],
    ['#sesAddEx', 'addex', 'Add Exercise'], ['#sesNext', 'next', 'What Next'], ['#sesTip', 'tip', 'Swipe Tip'],
    ['#sesDock', 'dock', 'Bottom Dock'], ['.wclock', 'clock', 'Workout Clock'], ['#sesDots', 'dots', 'Page Dots'], ['.dkdot', 'dot', 'Page Dot'],
    ['#sesCoach', 'coach', 'Coach Button'], ['#sesDiscard', 'discard', 'Discard'], ['#sesFinish', 'finish', 'End Workout'],
    ['#rbWrap', 'rest', 'Rest Timer'], ['.rbt', 'resttime', 'Rest Time'], ['.rbb', 'restbtns', 'Rest Buttons'], ['.rbk svg.hg, .rbk > svg:not(.rbfuse)', 'glass', 'Hourglass'],
    ['[data-hn]', 'holdnum', 'Hold Countdown'],
  ];
  const FALLBACK = 'button, input, svg:not(.rbfuse)';
  const UNION = ROLES.map(r => r[0]).join(',') + ',' + FALLBACK;
  const SKIP = 'svg *';

  // ---------- state ----------
  const S = { scen: SCEN[0], dev: DEVICES[0], lang: 'en', mode: 'edit', layout: {}, meta: {}, sel: null, undo: [], win: null, doc: null, phase: 0 };
  try { const v = JSON.parse(localStorage.getItem('sandbox.layout.v1') || 'null'); if(v && v.layout) { S.layout = v.layout; S.meta = v.meta || {}; } } catch(e) {}
  const save = () => { try { localStorage.setItem('sandbox.layout.v1', JSON.stringify({ layout: S.layout, meta: S.meta })); } catch(e) {} };
  const L0 = () => ({ x: 0, y: 0, sx: 1, sy: 1 });
  const get = k => S.layout[k] || L0();
  const isDef = l => !l || (l.x === 0 && l.y === 0 && l.sx === 1 && l.sy === 1);
  const r1 = n => Math.round(n * 100) / 100;

  // ---------- frame, presets, scenes ----------
  const fr = $('fr'), frame = $('frame'), stage = $('stage');
  function sizeFrame(){
    const d = S.dev; fr.style.width = d.w + 'px'; fr.style.height = d.h + 'px'; frame.style.width = d.w + 'px'; frame.style.height = d.h + 'px';
    const zv = $('zoom').value, z = zv === 'fit' ? Math.min(1, (stage.clientWidth - 40) / d.w, (stage.clientHeight - 40) / d.h) : +zv;
    frame.style.transform = `scale(${z})`; frame.style.marginRight = d.w * (z - 1) + 'px'; frame.style.marginBottom = d.h * (z - 1) + 'px';
    const st = frame.querySelector('.safe.top'), sb = frame.querySelector('.safe.bot'); st.style.height = d.st + 'px'; sb.style.height = d.sb + 'px';
    frame.classList.toggle('on-safe', $('safeT').checked); updateSel();
  }
  function seed(w){
    const sc = S.scen, ex = sc.ex(), start = now() - 6e5;
    const a = { id: 'sbx1', date: new Date().toISOString().slice(0, 10), start: new Date(start).toISOString(), clock0: start, name: 'Push Day', type: 'push', prs: [], exercises: ex, pg: sc.pg || 0 };
    if(sc.rest) a.restT = { end: now() + 75e3, total: 90, xi: 0, si: 1 };
    try {
      Object.keys(w.localStorage).filter(k => k.indexOf('ft.') === 0).forEach(k => w.localStorage.removeItem(k));   // only the app's own keys, on this local origin
      w.localStorage.setItem('ft.ui.v1', JSON.stringify({ setupDone: true, lang: S.lang, lastBackup: new Date().toISOString(), theme: { mode: 'dark' } }));
      if(sc.gx) w.localStorage.setItem('ft.settings.v1', JSON.stringify({ gx: { half: true, neg: true, rir: true, warnSore: true, tips: true, lbAtt: true, sound: true } }));
      w.localStorage.setItem('ft.profile.v1', JSON.stringify({ sex: 'm', name: 'Demo' }));
      w.localStorage.setItem('ft.gym.active', JSON.stringify(a));
    } catch(e) { console.error(e); }
  }
  function loadScene(){
    raf = 0; S.phase = 1; S.gen = (S.gen || 0) + 1; S.sel = null; S.doc = null; S.win = null; $('selName').textContent = 'Loading the screen…';
    if(ST){ const k = `${S.lang}|${DEVICES.indexOf(S.dev)}|${S.scen.id}`, fx = ST.frags[k] || ST.frags[`en|0|${S.scen.id}`];
      S.phase = 's'; fr.srcdoc = `<!doctype html><html ${ST.head.ha}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;0,500;0,700;0,800;1,500;1,700;1,800&display=swap"><style>${ST.css}</style><style>${ST.head.dyn}</style></head><body ${ST.head.ba}>${fx}</body></html>`; return; }
    fr.src = 'blank.html?' + now();
  }
  fr.addEventListener('load', () => {
    if(S.phase === 's'){ S.phase = 3; S.win = fr.contentWindow; S.doc = S.win.document; install(); setTimeout(() => { assign(); updateSel(); renderList(); out(); $('selName').textContent = 'Nothing selected. Tap a control on the screen.'; }, 100); return; }
    if(S.phase === 1){ seed(fr.contentWindow); S.phase = 2; fr.src = '/?sandbox=1&t=' + now(); return; }
    if(S.phase === 2){ S.phase = 3; boot(fr.contentWindow, S.gen); }
  });
  function boot(win, gen){
    let n = 0; const iv = setInterval(() => {
      if(gen !== S.gen){ clearInterval(iv); return; }   // a newer scene was asked for meanwhile
      const ok = typeof win.openSession === 'function' && win.document.getElementById('ovSession') && win.document.getElementById('sesBody');
      if(ok || ++n > 160){ clearInterval(iv); if(!ok) return; setTimeout(() => { if(gen === S.gen) ready(win); }, 700); }
    }, 50);
  }
  function ready(win){
    const d = win.document;
    try {
      if(!d.getElementById('ovSession').classList.contains('open')) win.openSession();
      if(S.scen.hold){ win.eval('(() => { const x = active.exercises[1]; holdStart(x, 1, 0); })()'); }
    } catch(e) { console.error(e); }
    S.win = win; S.doc = d; install(); setTimeout(() => { assign(); updateSel(); renderList(); out(); $('selName').textContent = 'Nothing selected. Tap a control on the screen.'; }, 300);
    if(S.keep) clearInterval(S.keep);
    S.keep = setInterval(() => { try { if(S.scen.rest && win.REST) { win.REST.end = now() + 75e3; win.REST.total = 90; win.REST.rang = false; } } catch(e) {} }, 15000);   // hold the simulated timers in view
  }

  // ---------- editing layer injected into the app page ----------
  const CSS = `
html[data-sbx] #ovSession [data-lk]:not([data-lks]){touch-action:none!important}
html[data-sbx="edit"] #ovSession [data-lk]:not([data-lks]):not([data-lki]){cursor:grab!important}
html[data-sbx="edit"] #ovSession [data-lk]{transition:none!important;animation:none!important}
html[data-sbx="edit"] #ovSession [data-lk]:active{transform:none!important}
html[data-sbx="edit"].sbx-out #ovSession [data-lk]:not([data-lks]){outline:1px dashed rgba(124,196,255,.55);outline-offset:-1px}
html.sbx-free #ovSession .exc,html.sbx-free #ovSession .setrow,html.sbx-free #ovSession .gymsbox,html.sbx-free #ovSession .exhead,html.sbx-free #ovSession .exsub,html.sbx-free #ovSession .exfoot,html.sbx-free #ovSession .extop,html.sbx-free #ovSession .sesdock,html.sbx-free #ovSession .dkrow1,html.sbx-free #ovSession .dkrow2{overflow:visible!important}
html.sbx-free #ovSession .exc,html.sbx-free #ovSession .exc .setlist{overflow:visible!important;max-height:none!important;height:auto!important}
html.sbx-free #ovSession #sesBody>.exc.capped>.setlist{flex:none}
#sbx-ov{position:fixed;inset:0;pointer-events:none;z-index:2147483000;display:none}
html[data-sbx="edit"] #sbx-ov{display:block}
#sbx-sel{position:absolute;border:2px solid #7cc4ff;display:none;box-shadow:0 0 0 1px #04121f80}
#sbx-tag{position:absolute;left:-2px;top:-22px;background:#7cc4ff;color:#04121f;font:600 11px/18px system-ui;padding:0 6px;border-radius:4px;white-space:nowrap}
.sbx-h{position:absolute;width:14px;height:14px;background:#fff;border:2px solid #7cc4ff;border-radius:3px;pointer-events:auto;touch-action:none}
.sbx-h[data-d=nw]{left:-8px;top:-8px;cursor:nwse-resize}.sbx-h[data-d=n]{left:calc(50% - 7px);top:-8px;cursor:ns-resize}.sbx-h[data-d=ne]{right:-8px;top:-8px;cursor:nesw-resize}
.sbx-h[data-d=e]{right:-8px;top:calc(50% - 7px);cursor:ew-resize}.sbx-h[data-d=se]{right:-8px;bottom:-8px;cursor:nwse-resize}.sbx-h[data-d=s]{left:calc(50% - 7px);bottom:-8px;cursor:ns-resize}
.sbx-h[data-d=sw]{left:-8px;bottom:-8px;cursor:nesw-resize}.sbx-h[data-d=w]{left:-8px;top:calc(50% - 7px);cursor:ew-resize}
.sbx-g{position:absolute;background:#ff4fd8;display:none}`;
  let ov, selBox, tag, gX, gY, mo, raf = 0;
  function install(){
    const d = S.doc, w = S.win, root = d.documentElement; if(d.getElementById('sbx-style')) return;   // never install twice on one page
    root.setAttribute('data-sbx', S.mode); root.classList.toggle('sbx-out', $('outl').checked); root.classList.toggle('sbx-free', $('free').checked);
    const st = d.createElement('style'); st.id = 'sbx-style'; st.textContent = CSS; d.head.appendChild(st);
    ov = d.createElement('div'); ov.id = 'sbx-ov';
    selBox = d.createElement('div'); selBox.id = 'sbx-sel'; tag = d.createElement('div'); tag.id = 'sbx-tag'; selBox.appendChild(tag);
    ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].forEach(k => { const h = d.createElement('div'); h.className = 'sbx-h'; h.dataset.d = k; selBox.appendChild(h); });
    gX = d.createElement('div'); gX.className = 'sbx-g'; gX.style.cssText = 'top:0;bottom:0;width:1px'; gY = d.createElement('div'); gY.className = 'sbx-g'; gY.style.cssText = 'left:0;right:0;height:1px';
    ov.append(selBox, gX, gY); d.body.appendChild(ov);
    const opt = { capture: true, passive: false };
    d.addEventListener('pointerdown', onDown, opt);
    ['click', 'dblclick', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'contextmenu', 'dragstart', 'selectstart'].forEach(t => d.addEventListener(t, blockApp, opt));
    d.addEventListener('pointermove', onMove, opt); d.addEventListener('pointerup', onUp, opt); d.addEventListener('pointercancel', onUp, opt);
    d.addEventListener('scroll', () => queue(), { capture: true, passive: true }); w.addEventListener('resize', queue);
    d.addEventListener('keydown', onKey, true);
    mo = new w.MutationObserver(() => queue(true)); mo.observe(d.getElementById('ovSession'), { childList: true, subtree: true });
  }
  const queue = re => { if(raf || !S.win) return; raf = S.win.requestAnimationFrame(() => { raf = 0; if(!S.doc) return; if(re) assign(); updateSel(); }); };
  const hitOf = t => (t && t.closest) ? t.closest('#ovSession [data-lk]:not([data-lks]):not([data-lki])') : null;   // an icon drawn inside a button is picked through its button (use Select Icon Inside for the icon alone)
  const blockApp = e => { if(S.mode !== 'edit') return; if(hitOf(e.target) || (e.target.closest && e.target.closest('#sbx-ov'))){ e.stopPropagation(); e.preventDefault(); } };

  // ---------- keys / labels: a stable path per control, the same in every scene ----------
  const roleOf = el => { for(const r of ROLES) if(el.matches(r[0])) return r; return null; };
  function assign(){
    const d = S.doc; if(!d) return; const root = d.getElementById('ovSession'); if(!root) return;
    const count = new Map(), names = {};
    root.querySelectorAll(UNION).forEach(el => {
      if(el.matches(SKIP) && !el.matches('svg')) return;
      if(el.parentElement && el.parentElement.closest('svg')) return;
      let r = roleOf(el), role, label, scope = false;
      if(r){ role = r[1]; label = r[2]; scope = !!r[3]; }
      else { const tg = el.tagName.toLowerCase(); role = tg === 'input' ? 'input' : tg === 'svg' ? 'icon' : 'btn'; label = tg === 'input' ? 'Number Box' : tg === 'svg' ? 'Icon' : 'Button'; }
      if(role === 'box' ) label = 'Value Box';
      const par = el.parentElement && el.parentElement.closest('[data-lk]'), pk = par ? par.getAttribute('data-lk') : '';
      if(role === 'btn' && par && par.matches('.gymsbox')){ role = /[−-]/.test(el.textContent) ? 'less' : 'more'; label = role === 'less' ? 'Less' : 'More'; }
      const ck = pk + '|' + role, n = (count.get(ck) || 0) + 1; count.set(ck, n);
      if(role === 'input' && par && par.matches('.gymsbox')){ label = 'Value'; }
      const key = (pk ? pk + '/' : '') + role + (scope || n > 1 ? n : '');
      el.setAttribute('data-lk', key); if(role === 'icon' && par && par.matches('button, .gymsbox')) el.setAttribute('data-lki', '1'); else el.removeAttribute('data-lki'); if(scope) el.setAttribute('data-lks', '1'); else el.removeAttribute('data-lks');
      const pl = par ? (names[pk] || '') : '', me = scope ? `${label} ${n}` : (n > 1 ? `${label} ${n}` : label);
      names[key] = (pl ? pl + ' › ' : '') + me;
      el.setAttribute('data-ll', names[key]);
      if(!scope) applyOne(el, key);
    });
  }
  function applyOne(el, key){
    const l = S.layout[key], s = el.style;
    if(isDef(l)){ if(el.hasAttribute('data-mod')){ el.removeAttribute('data-mod'); s.removeProperty('translate'); s.removeProperty('scale'); s.removeProperty('transform-origin'); } return; }
    el.setAttribute('data-mod', '1'); s.setProperty('translate', `${l.x}px ${l.y}px`); s.setProperty('scale', `${l.sx} ${l.sy}`); s.setProperty('transform-origin', '0 0');
  }
  const elOf = k => S.doc && k ? S.doc.querySelector(`#ovSession [data-lk="${CSS_esc(k)}"]`) : null;
  const CSS_esc = k => k.replace(/["\\]/g, '\\$&');
  function setL(k, patch){ const l = Object.assign(get(k), patch); if(isDef(l)) delete S.layout[k]; else S.layout[k] = l; const e = elOf(k); if(e) applyOne(e, k); }
  // product of the scales of every edited control above this one (a child of a resized group moves in the group's own units)
  function parentScale(el){ let sx = 1, sy = 1; for(let p = el.parentElement; p && p.id !== 'ovSession'; p = p.parentElement){ const k = p.getAttribute && p.getAttribute('data-lk'); if(k && S.layout[k]){ sx *= S.layout[k].sx; sy *= S.layout[k].sy; } } return { sx, sy }; }
  const snap1 = () => S.undo.push(JSON.stringify(S.layout)) > 100 && S.undo.shift();

  // ---------- drag / resize ----------
  let drag = null;
  function lines(el){
    const d = S.doc, W = S.dev.w, H = S.dev.h, xs = [0, W / 2, W], ys = [0, H / 2, H, S.dev.st, H - S.dev.sb];
    let n = 0; d.querySelectorAll('#ovSession [data-lk]:not([data-lks])').forEach(o => {
      if(o === el || el.contains(o) || o.contains(el) || n > 200) return; const r = o.getBoundingClientRect(); if(r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > H) return; n++;
      xs.push(r.left, r.left + r.width / 2, r.right); ys.push(r.top, r.top + r.height / 2, r.bottom);
    }); return { xs, ys };
  }
  function near(vals, targets, th){ let best = null; for(const v of vals) for(const t of targets){ const df = t - v; if(Math.abs(df) <= th && (best === null || Math.abs(df) < Math.abs(best.df))) best = { df, at: t }; } return best; }
  function onDown(e){
    if(S.mode !== 'edit') return;
    const d = S.doc, hnd = e.target.closest && e.target.closest('.sbx-h');
    if(hnd && S.sel){ const el = elOf(S.sel); if(!el) return; e.preventDefault(); e.stopPropagation(); begin(e, el, hnd.dataset.d); return; }
    if(e.target.closest && e.target.closest('#sbx-ov')) return;
    const el = hitOf(e.target);
    if(!el){ if(S.sel){ S.sel = null; updateSel(); renderList(); } return; }   // empty space: not captured, so the screen still scrolls
    e.preventDefault(); e.stopPropagation();
    S.sel = el.getAttribute('data-lk'); updateSel(); renderList(); begin(e, el, 'move');
  }
  function begin(e, el, mode){
    const k = el.getAttribute('data-lk'), l = get(k), r = el.getBoundingClientRect(), ps = parentScale(el);
    drag = { k, el, mode, id: e.pointerId, x: e.clientX, y: e.clientY, l: Object.assign({}, l), r, ps, lines: $('snapEl').checked ? lines(el) : null, moved: false };
    try { el.setPointerCapture && el.setPointerCapture(e.pointerId); } catch(_) {}
  }
  function onMove(e){
    if(!drag || e.pointerId !== drag.id) return; e.preventDefault();
    const g = drag, r = g.r, off = !!e.altKey; let dx = e.clientX - g.x, dy = e.clientY - g.y;
    if(!g.moved){ if(Math.abs(dx) + Math.abs(dy) < 2) return; g.moved = true; snap1(); }
    const th = 5, guides = { x: null, y: null }, grid = $('snapGrid').checked && !off ? +$('gridN').value : 0;
    if(g.mode === 'move'){
      if(g.lines && !off){
        const bx = near([r.left + dx, r.left + r.width / 2 + dx, r.right + dx], g.lines.xs, th), by = near([r.top + dy, r.top + r.height / 2 + dy, r.bottom + dy], g.lines.ys, th);
        if(bx){ dx += bx.df; guides.x = bx.at; } if(by){ dy += by.df; guides.y = by.at; }
      }
      let x = g.l.x + dx / g.ps.sx, y = g.l.y + dy / g.ps.sy; if(grid){ x = Math.round(x / grid) * grid; y = Math.round(y / grid) * grid; }
      setL(g.k, { x: r1(x), y: r1(y) });
    } else {
      const m = g.mode; let L = r.left, T = r.top, R = r.right, B = r.bottom;
      if(m.includes('w')) L += dx; if(m.includes('e')) R += dx; if(m.includes('n')) T += dy; if(m.includes('s')) B += dy;
      if(g.lines && !off){
        const mx = m.includes('w') ? [L] : m.includes('e') ? [R] : [], my = m.includes('n') ? [T] : m.includes('s') ? [B] : [];
        const bx = mx.length && near(mx, g.lines.xs, th), by = my.length && near(my, g.lines.ys, th);
        if(bx){ if(m.includes('w')) L += bx.df; else R += bx.df; guides.x = bx.at; } if(by){ if(m.includes('n')) T += by.df; else B += by.df; guides.y = by.at; }
      }
      if(m.length === 2 && (e.shiftKey || $('lock').checked)){   // corner with Shift: keep the shape
        const ar = r.width / r.height; let w = R - L, h = B - T; if(Math.abs(w / r.width - 1) >= Math.abs(h / r.height - 1)) h = w / ar; else w = h * ar;
        if(m.includes('w')) L = R - w; else R = L + w; if(m.includes('n')) T = B - h; else B = T + h;
      }
      const w = Math.max(8, R - L), h = Math.max(8, B - T); if(R - L < 8 && m.includes('w')) L = R - 8; if(B - T < 8 && m.includes('n')) T = B - 8;
      setL(g.k, { sx: Math.round(g.l.sx * w / r.width * 1000) / 1000, sy: Math.round(g.l.sy * h / r.height * 1000) / 1000, x: r1(g.l.x + (L - r.left) / g.ps.sx), y: r1(g.l.y + (T - r.top) / g.ps.sy) });
    }
    guide(guides); updateSel(true);
  }
  function onUp(e){ if(!drag || e.pointerId !== drag.id) return; try { drag.el.releasePointerCapture && drag.el.releasePointerCapture(e.pointerId); } catch(_) {} const moved = drag.moved; drag = null; guide({}); if(moved){ save(); renderList(); out(); updateSel(); } }
  function guide(g){ gX.style.display = g.x == null ? 'none' : 'block'; gY.style.display = g.y == null ? 'none' : 'block'; if(g.x != null) gX.style.left = g.x + 'px'; if(g.y != null) gY.style.top = g.y + 'px'; }

  // ---------- selection box + inspector ----------
  function updateSel(light){
    if(!S.doc || !selBox) return; const el = S.mode === 'edit' && S.sel ? elOf(S.sel) : null;
    if(!el){ selBox.style.display = 'none'; if(!light) fillNum(null); return; }
    const r = el.getBoundingClientRect(); selBox.style.display = 'block';
    selBox.style.left = r.left + 'px'; selBox.style.top = r.top + 'px'; selBox.style.width = r.width + 'px'; selBox.style.height = r.height + 'px';
    tag.textContent = el.getAttribute('data-ll') || S.sel; tag.style.top = r.top < 26 ? (r.height + 4) + 'px' : '-22px';
    fillNum(el, r);
  }
  function fillNum(el, r){
    const ids = ['nx', 'ny', 'nw', 'nh'];
    if(!el){ $('selName').textContent = S.sel ? 'Not on this screen: ' + S.sel : 'Nothing selected. Tap a control on the screen.'; ids.forEach(i => { $(i).value = ''; $(i).disabled = true; }); return; }
    r = r || el.getBoundingClientRect(); const l = get(S.sel), ps = parentScale(el), bw = r.width / (ps.sx * l.sx), bh = r.height / (ps.sy * l.sy);
    S.meta[S.sel] = { label: el.getAttribute('data-ll'), w: r1(bw), h: r1(bh) };
    $('selName').textContent = el.getAttribute('data-ll'); ids.forEach(i => { $(i).disabled = false; });
    const set1 = (i, v) => { if(document.activeElement === $(i)) return; $(i).value = String(r1(v)); };
    set1('nx', l.x); set1('ny', l.y); set1('nw', bw * l.sx); set1('nh', bh * l.sy);
  }
  function numEdit(){
    if(!S.sel) return; const el = elOf(S.sel); if(!el) return; snap1(); const l = get(S.sel), m = S.meta[S.sel]; if(!m) return;
    const v = id => { const n = parseFloat($(id).value); return Number.isFinite(n) ? n : null; };
    const x = v('nx'), y = v('ny'); let w = v('nw'), h = v('nh'); const p = {};
    if(x !== null) p.x = Math.max(-2000, Math.min(2000, x)); if(y !== null) p.y = Math.max(-2000, Math.min(2000, y));
    const cw = m.w * l.sx, ch = m.h * l.sy;
    if(w !== null && w >= 4 && w !== r1(cw)){ p.sx = Math.round(Math.min(10, w / m.w) * 1000) / 1000; if($('lock').checked) p.sy = p.sx; }
    else if(h !== null && h >= 4 && h !== r1(ch)){ p.sy = Math.round(Math.min(10, h / m.h) * 1000) / 1000; if($('lock').checked) p.sx = p.sy; }
    setL(S.sel, p); save(); renderList(); out(); updateSel(true);
  }

  // ---------- list, export, import ----------
  function renderList(){
    const box = $('list'); box.textContent = ''; if(!S.doc) return;
    S.doc.querySelectorAll('#ovSession [data-lk]:not([data-lks])').forEach(el => {
      const k = el.getAttribute('data-lk'); const b = document.createElement('button'); b.textContent = el.getAttribute('data-ll') || k;
      if(k === S.sel) b.className = 'sel'; if(S.layout[k]) b.classList.add('mod');
      b.onclick = () => { S.sel = k; el.scrollIntoView && el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); updateSel(); renderList(); }; box.appendChild(b);
    });
  }
  function spec(){
    const controls = Object.keys(S.layout).sort().map(k => { const l = S.layout[k], m = S.meta[k] || {};
      const o = { id: k, label: m.label || k, x: l.x, y: l.y };
      if(m.w) { o.width = r1(m.w * l.sx); o.height = r1(m.h * l.sy); o.originalWidth = m.w; o.originalHeight = m.h; }
      o.scaleX = l.sx; o.scaleY = l.sy; return o; });
    return { format: 'active-exercise-layout-spec', version: 1, source: 'tools/layout-sandbox (Refinement Patch 13, note 16). Design reference only; the live app layout is unchanged.',
      units: 'CSS px. x/y = how far the control is moved from where it sits today (right / down positive). width/height = its new size; original* = its size today. scaleX/scaleY reproduce the size exactly.',
      device: { name: S.dev.name, width: S.dev.w, height: S.dev.h, safeTop: S.dev.st, safeBottom: S.dev.sb }, scene: S.scen.id, language: S.lang, controls };
  }
  function words(sp){
    if(!sp.controls.length) return 'No control has been moved or resized.';
    return sp.controls.map(c => { const bits = [];
      if(c.x || c.y) bits.push('moved ' + [c.x ? Math.abs(c.x) + ' px ' + (c.x > 0 ? 'right' : 'left') : '', c.y ? Math.abs(c.y) + ' px ' + (c.y > 0 ? 'down' : 'up') : ''].filter(Boolean).join(', '));
      if(c.scaleX !== 1 || c.scaleY !== 1) bits.push(c.width ? `size ${c.width} × ${c.height} (was ${c.originalWidth} × ${c.originalHeight})` : `scaled ${c.scaleX} × ${c.scaleY}`);
      return c.label + ': ' + bits.join('; '); }).join('\n');
  }
  function out(){ const sp = spec(); $('out').value = JSON.stringify(sp, null, 2); $('words').value = words(sp); }
  function importSpec(){
    const msg = $('impMsg'); let sp; try { sp = JSON.parse($('inp').value); } catch(e){ msg.textContent = 'That is not a valid spec (could not read it).'; return; }
    if(!sp || sp.format !== 'active-exercise-layout-spec' || !Array.isArray(sp.controls)){ msg.textContent = 'That is not a layout spec from this sandbox.'; return; }
    const lay = {}, meta = {}; let bad = 0;
    sp.controls.forEach(c => {
      if(!c || typeof c.id !== 'string' || !Number.isFinite(c.x) || !Number.isFinite(c.y)){ bad++; return; }
      let sx = c.scaleX, sy = c.scaleY; if(!Number.isFinite(sx) && c.width && c.originalWidth) sx = c.width / c.originalWidth; if(!Number.isFinite(sy) && c.height && c.originalHeight) sy = c.height / c.originalHeight;
      sx = Number.isFinite(sx) ? sx : 1; sy = Number.isFinite(sy) ? sy : 1;
      if(Math.abs(c.x) > 2000 || Math.abs(c.y) > 2000 || sx < .1 || sx > 10 || sy < .1 || sy > 10){ bad++; return; }
      lay[c.id] = { x: r1(c.x), y: r1(c.y), sx, sy }; if(c.originalWidth) meta[c.id] = { label: c.label, w: c.originalWidth, h: c.originalHeight };
    });
    snap1(); clearAll(true); Object.assign(S.layout, lay); Object.assign(S.meta, meta); applyAll(); save(); renderList(); out(); updateSel();
    msg.textContent = `Applied ${Object.keys(lay).length} control(s)` + (bad ? `, skipped ${bad} invalid` : '') + '.';
  }
  function clearAll(keepUndo){ const keys = Object.keys(S.layout); S.layout = {}; keys.forEach(k => { const e = elOf(k); if(e) applyOne(e, k); }); }
  function applyAll(){ Object.keys(S.layout).forEach(k => { const e = elOf(k); if(e) applyOne(e, k); }); }

  // ---------- keyboard ----------
  function onKey(e){
    if(!S.sel || S.mode !== 'edit') return; const t = e.target; if(t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.id))) return;
    const st = e.shiftKey ? 10 : 1, a = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key]; if(!a) return;
    e.preventDefault(); e.stopPropagation(); snap1(); const l = get(S.sel); setL(S.sel, { x: r1(l.x + a[0]), y: r1(l.y + a[1]) }); save(); renderList(); out(); updateSel();
  }
  document.addEventListener('keydown', onKey);

  // ---------- controls ----------
  SCEN.forEach(s => { const b = document.createElement('button'); b.className = 'row'; b.dataset.s = s.id; b.innerHTML = `${s.name}<div class="mute">${s.note}</div>`; b.onclick = () => { S.scen = s; markScen(); loadScene(); }; $('scen').appendChild(b); });
  const markScen = () => $('scen').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.s === S.scen.id));
  DEVICES.forEach((d, i) => { const o = document.createElement('option'); o.value = i; o.textContent = d.name; $('dev').appendChild(o); });
  $('dev').onchange = () => { S.dev = DEVICES[+$('dev').value]; sizeFrame(); out(); if(ST) loadScene(); };
  $('lang').onchange = () => { S.lang = $('lang').value; loadScene(); };
  $('zoom').onchange = sizeFrame; $('safeT').onchange = sizeFrame; window.addEventListener('resize', sizeFrame);
  const setMode = m => { S.mode = m; $('mEdit').classList.toggle('on', m === 'edit'); $('mPlay').classList.toggle('on', m === 'play'); if(S.doc) S.doc.documentElement.setAttribute('data-sbx', m); updateSel(); };
  $('mEdit').onclick = () => setMode('edit'); $('mPlay').onclick = () => setMode('play');
  $('free').onchange = () => { if(S.doc){ S.doc.documentElement.classList.toggle('sbx-free', $('free').checked); try { S.win.dispatchEvent(new S.win.Event('resize')); S.win.eval('typeof fitPages === "function" && fitPages()'); } catch(e) {} queue(); } };
  $('outl').onchange = () => { if(S.doc) S.doc.documentElement.classList.toggle('sbx-out', $('outl').checked); };
  $('undo').onclick = () => { const p = S.undo.pop(); if(p == null) return; const old = Object.keys(S.layout); S.layout = JSON.parse(p); old.forEach(k => { const e = elOf(k); if(e) applyOne(e, k); }); applyAll(); save(); renderList(); out(); updateSel(); };
  $('reset').onclick = () => { if(!Object.keys(S.layout).length) return; snap1(); clearAll(); save(); renderList(); out(); updateSel(); };
  $('resetOne').onclick = () => { if(!S.sel || !S.layout[S.sel]) return; snap1(); setL(S.sel, L0()); save(); renderList(); out(); updateSel(); };
  $('child').onclick = () => { const el = elOf(S.sel); const c = el && el.querySelector('[data-lk]:not([data-lks])'); if(c){ S.sel = c.getAttribute('data-lk'); updateSel(); renderList(); } };
  $('parent').onclick = () => { const el = elOf(S.sel); const p = el && el.parentElement && el.parentElement.closest('[data-lk]:not([data-lks]):not([data-lki])'); if(p){ S.sel = p.getAttribute('data-lk'); updateSel(); renderList(); } };
  ['nx', 'ny', 'nw', 'nh'].forEach(i => { $(i).addEventListener('change', numEdit); });
  $('cp').onclick = async () => { out(); try { await navigator.clipboard.writeText($('out').value); $('cp').textContent = 'Copied'; } catch(e) { $('out').select(); document.execCommand && document.execCommand('copy'); $('cp').textContent = 'Copied'; } setTimeout(() => $('cp').textContent = 'Copy Spec', 1400); };
  $('dl').onclick = () => { out(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([$('out').value], { type: 'application/json' })); a.download = 'active-exercise-layout.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  $('imp').onclick = importSpec;

  // test hook: lets the automated check read the state without scraping
  window.__sbx = { S, spec, assign, elOf, loadScene, setMode, select: k => { S.sel = k; updateSel(); renderList(); } };
  if(ST){ $('mPlay').style.display = 'none'; $('mEdit').style.gridColumn = '1/3'; }
  markScen(); sizeFrame(); loadScene(); out();
})();
