// Corrections For Review (owner 16 Dec 2026: "auto get a screenshot of the convo where the correction happened, and a file I can export to send to you
// with the actual corrections / mistakes"). Food Track · Gym Buddy — plain browser script, after coach.js. Saved ONLY through Store.big ('fix:<id>').
//
// Whenever a coach is corrected (the user corrects a list, a coach's Apply card changes something already saved) or the app itself catches a doubtful
// answer (a protein raised by the floor, an old saved guess replaced), ONE record is kept on this phone:
//   { id, at, day, ver, kind, msg (the user's message), reply, conv: [last 12 chat lines], before: [rows], after: [rows], why, img, imgErr }
// img = a picture of the chat as it looked (JPEG data URL; the page drawn into an image, so no outside service and nothing leaves the phone);
// imgErr says why there is none. Kept: newest 40 records for 30 days, pictures on the newest 25 only. NEVER in backups or sync (the prefix 'fix:' is not
// one backups read), NEVER sent anywhere by the app: the only way out is the Export button (Settings › AI › Usage), which hands the file to the share sheet.
// Settings › AI › Usage › Corrections For Review: how many, Export, Clear, and an off switch (settings.fixLog === false = off).
//
//   FixLog.note(rec, ch)   keep one record ({ kind, before?, after?, why?, reply?, shot? }); ch = the coach chat (for the words); never throws
//   FixLog.list()          newest first          FixLog.exportFile() → { name, blob, count }
//   FixLog.clear()         FixLog.on()           FixLog.info() → { n, bytes, on, where }          FixLog.draw()   the Usage block

const FixLog = (() => {
  // Pictures (Dec 2026): kept apart as cold records (Store.big putCold 'fiximg:<id>'), so they are not held in memory from start-up;
  // the record keeps img: 1. Older records that still carry the picture inside are moved once (movePics). Export puts the picture back in img.
  const PIC = 'fiximg:', pics = new Map();
  const KEEP = 40, DAYS = 30, IMGS = 25, SHOT_KINDS = new Set(['list-fix', 'list-fix-phone', 'diary-edit', 'action']);
  const big = () => (typeof Store !== 'undefined' && Store.big) ? Store.big : null;
  const on = () => !(typeof settings !== 'undefined' && settings && settings.fixLog === false);
  const clip = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n);
  const list = () => { const b = big(); return b ? b.list('fix:').map(k => b.get(k)).filter(r => r && r.id).sort((x, y) => y.at - x.at) : []; };

  const hist = ch => { try{ return (ch && ch.history ? ch.history() : []).filter(x => x && x.text).slice(-12).map(x => ({ who: x.who === 'me' ? 'me' : 'coach', text: clip(x.text, 700) })); }catch(e){ return []; } };
  const rowsOf = rows => (Array.isArray(rows) ? rows : []).slice(0, 25).map(r => ({ name: clip(r.name, 80), g: r.g == null ? null : Math.round(r.g * 10) / 10, kcal: r.kcal == null ? null : Math.round(r.kcal), p: r.p == null ? null : Math.round(r.p * 10) / 10,
    c: r.c == null ? null : Math.round(r.c * 10) / 10, f: r.f == null ? null : Math.round(r.f * 10) / 10, ...(r.src ? { src: clip(r.src, 12) } : {}), ...(r.doubt ? { doubt: true } : {}), ...(r.note ? { note: clip(r.note, 160) } : {}) }));

  function note(rec, ch){
    try{
      const b = big(); if(!b || !on() || !rec || !rec.kind) return null;
      const conv = hist(ch), last = conv.slice().reverse().find(x => x.who === 'me');
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const r = { id, at: Date.now(), day: typeof todayKey === 'function' ? todayKey() : '', ver: typeof VERSION !== 'undefined' ? VERSION : '', lang: typeof lang !== 'undefined' ? lang : '', kind: clip(rec.kind, 24),
        msg: clip(rec.msg != null ? rec.msg : last && last.text, 700), reply: clip(rec.reply, 1200), why: clip(rec.why, 300), conv, before: rowsOf(rec.before), after: rowsOf(rec.after), img: null, imgErr: '' };
      const shot_ = rec.shot !== false && SHOT_KINDS.has(r.kind); if(!shot_) r.imgErr = 'text only';
      b.put('fix:' + id, r).catch(() => {}); trim();
      if(shot_) capture(id);
      return id;
    }catch(e){ return null; }
  }
  function trim(){
    try{ const b = big(), all = list(), cut = Date.now() - DAYS * 864e5;
      all.forEach((r, i) => { if(i >= KEEP || r.at < cut){ b.del('fix:' + r.id).catch(() => {}); if(r.img) b.delCold(PIC + r.id).catch(() => {}); }
        else if(i >= IMGS && r.img){ r.img = null; r.imgErr = 'older picture dropped'; b.delCold(PIC + r.id).catch(() => {}); b.put('fix:' + r.id, r).catch(() => {}); } }); }catch(e){}
  }

  // ---- the picture ----
  // The chat as it looks now is copied, every style written onto the copy (so it does not need the page's CSS), wrapped in an SVG and drawn onto a canvas.
  const PROPS = ['display', 'position', 'top', 'left', 'right', 'bottom', 'z-index', 'box-sizing', 'width', 'height', 'min-width', 'max-width', 'min-height', 'max-height', 'margin', 'padding', 'flex', 'flex-direction', 'flex-wrap', 'flex-shrink', 'flex-grow', 'align-items', 'align-self', 'justify-content', 'gap', 'row-gap', 'column-gap',
    'grid-template-columns', 'grid-template-rows', 'grid-column', 'grid-row', 'overflow', 'opacity', 'color', 'background-color', 'background-image', 'background-size', 'background-position', 'background-repeat', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'box-shadow',
    'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-transform', 'text-decoration', 'text-overflow', 'white-space', 'word-break', 'overflow-wrap', 'vertical-align', 'list-style', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'transform'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME', 'VIDEO', 'AUDIO', 'CANVAS', 'TEXTAREA', 'INPUT']);
  function styleOf(src, dst){
    const cs = getComputedStyle(src); let css = '';
    PROPS.forEach(p => { const v = cs.getPropertyValue(p); if(v) css += `${p}:${v};`; });
    dst.setAttribute('style', css);
    ['class', 'id', 'data-mid', 'data-cid', 'data-pk', 'data-mk', 'data-qopen', 'onclick'].forEach(a => dst.removeAttribute(a));
  }
  function inline(src, dst){
    styleOf(src, dst);
    const a = [...src.children], d = [...dst.children];
    for(let i = d.length - 1; i >= 0; i--){ if(SKIP.has(d[i].tagName) || (a[i] && getComputedStyle(a[i]).display === 'none')){ d[i].remove(); continue; } if(a[i]) inline(a[i], d[i]); }
  }
  const bgOf = el => { for(let e = el; e; e = e.parentElement){ const c = getComputedStyle(e).backgroundColor; if(c && !/rgba?\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return '#14172a'; };
  // wait until the answer has finished drawing (no dots, no word-by-word reveal), at most ~4 s
  async function settle(){ for(let i = 0; i < 16; i++){ const l = document.getElementById('coachList'); if(!l || !l.offsetParent) return false; if(!l.querySelector('.cwork') && !l.hasAttribute('data-revealing') && !l.querySelector('[data-streaming]')) break; await new Promise(r => setTimeout(r, 250)); } await new Promise(r => setTimeout(r, 450)); return true; }
  async function shot(){
    const l = document.getElementById('coachList'); if(!l || !l.offsetParent) throw new Error('chat closed');
    const W = Math.round(l.clientWidth), H = Math.round(l.clientHeight); if(!(W > 50 && H > 50)) throw new Error('chat has no size');
    const lr = l.getBoundingClientRect(), vis = [...l.children].filter(c => { const r = c.getBoundingClientRect(); return r.bottom > lr.top && r.top < lr.bottom && !SKIP.has(c.tagName); });
    if(!vis.length) throw new Error('nothing to draw');
    const root = l.cloneNode(false); vis.forEach(c => root.appendChild(c.cloneNode(true)));
    styleOf(l, root); [...root.children].forEach((c, i) => inline(vis[i], c));
    const first = vis[0].getBoundingClientRect(), pad = parseFloat(getComputedStyle(l).paddingTop) || 0;
    root.style.cssText += `;width:${W}px;height:${H}px;overflow:hidden;position:relative;background:transparent;`;
    if(first.top < lr.top) root.children[0].style.marginTop = (first.top - lr.top - pad) + 'px';
    const xhtml = new XMLSerializer().serializeToString(root).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="0" y="0" width="${W}" height="${H}">${xhtml}</foreignObject></svg>`;
    const img = new Image(); await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('image did not load')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    const S = 1.5, cv = document.createElement('canvas'); cv.width = Math.round(W * S); cv.height = Math.round(H * S);
    const cx = cv.getContext('2d'); cx.fillStyle = bgOf(l); cx.fillRect(0, 0, cv.width, cv.height); cx.scale(S, S); cx.drawImage(img, 0, 0);
    return cv.toDataURL('image/jpeg', 0.72);
  }
  async function capture(id){
    const b = big(); let err = '', url = null;
    try{
      if(b.where() !== 'indexeddb') throw new Error('no room for pictures on this phone');   // the localStorage fallback is shared with the whole app: no pictures there
      if(!(await settle())) throw new Error('chat was closed');
      await new Promise(r => typeof requestIdleCallback === 'function' ? requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 200));   // a quiet moment: no stutter
      url = await shot();
      if(!(await b.putCold(PIC + id, url))) throw new Error('picture could not be stored');
    }catch(e){ err = clip(e && e.message || e, 120); url = null; }
    try{ const r = b.get('fix:' + id); if(!r) return; r.img = url ? 1 : null; r.imgErr = url ? '' : err || 'no picture'; await b.put('fix:' + id, r); }catch(e){}
  }

  // ---- export / clear / the Usage block ----
  // the pictures for Export, read when the Usage block is drawn (the share sheet must open straight from the tap, so Export itself cannot wait)
  async function loadPics(){ const b = big(); if(!b) return; for(const r of list()) if(r.img === 1 && !pics.has(r.id)){ const u = await b.getCold(PIC + r.id).catch(() => undefined); if(typeof u === 'string') pics.set(r.id, u); } }
  // once: records from before Dec 2026 hold their picture inside; move it to its cold record (the copy is written first, then the record)
  async function movePics(){ const b = big(); if(!b) return; await b.ready(); if(b.where() !== 'indexeddb') return;
    for(const r of list()) if(typeof r.img === 'string' && r.img.startsWith('data:')){ if(await b.putCold(PIC + r.id, r.img)){ r.img = 1; await b.put('fix:' + r.id, r).catch(() => {}); } } }
  setTimeout(() => movePics().catch(() => {}), 6000);
  function exportFile(){
    const all = list().slice().reverse().map(r => r.img === 1 ? { ...r, img: pics.get(r.id) || null, imgErr: pics.has(r.id) ? r.imgErr : 'picture not loaded yet' } : r);   // oldest first: reads like a story
    const data = { app: 'Food Track · Gym Buddy', kind: 'corrections-for-review', exportedAt: new Date().toISOString(), version: typeof VERSION !== 'undefined' ? VERSION : '', count: all.length,
      readme: 'Each item is one moment where a coach was corrected or the app caught a doubtful answer: the words (msg, reply, conv), the foods before and after, and a picture of the chat (img, a JPEG data URL; imgErr says why there is none). Only what is in this file was exported.', corrections: all };
    const day = typeof todayKey === 'function' ? todayKey() : new Date().toISOString().slice(0, 10);
    return { name: `corrections-${day}.json`, blob: new Blob([JSON.stringify(data)], { type: 'application/json' }), count: all.length };
  }
  async function clear(){ const b = big(); if(!b) return; pics.clear(); await Promise.all(b.list('fix:').map(k => Promise.all([b.del(k).catch(() => {}), b.delCold(PIC + k.slice(4)).catch(() => {})]))); }
  function info(){ const b = big(), ks = b ? b.list('fix:') : []; let bytes = 0; ks.forEach(k => { try{ bytes += k.length + JSON.stringify(b.get(k)).length; }catch(e){} });
    const all = list(); return { n: ks.length, pics: all.filter(r => r.img).length, bytes, on: on(), where: b ? b.where() : 'none' }; }
  function draw(){
    const el = typeof $ === 'function' && $('fixInfo'); if(!el) return;
    const i = info(), nf = n => Number(n).toLocaleString(lang === 'el' ? 'el-GR' : 'en-GB');
    el.textContent = t(i.on ? 'fxInfoOn' : 'fxInfoOff', { n: nf(i.n), p: nf(i.pics), mb: (i.bytes / 1048576).toFixed(1) });
    const tg = $('fixToggle'); if(tg) tg.textContent = t(i.on ? 'fxPause' : 'fxResume');
    loadPics().catch(() => {});
  }
  return { note, list, exportFile, clear, info, draw, on, loadPics, movePics, _shot: shot };
})();
