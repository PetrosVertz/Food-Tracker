// Wiring that runs at start-up, in order: state, event listeners, first render.
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

const askDone = v => { const r = ASK; ASK = null; close('ovAsk'); if(r) r(v); };

$('askBack').addEventListener('click', () => askDone(false));

$('askYes').addEventListener('click', () => askDone(true));

 $('askNo').addEventListener('click', () => askDone(false));

$('ovAsk').addEventListener('click', e => { if(e.target === $('ovAsk')) askDone(false); });

const selLabel = s => { const o = s.options[s.selectedIndex]; return o ? o.textContent : '—'; };

$('pickList').addEventListener('click', e => { const o = e.target.closest('[data-pi]'); if(!o || !PICKSEL) return;
  PICKSEL.selectedIndex = +o.dataset.pi; syncSel(PICKSEL); close('ovPick');
  const s = PICKSEL; PICKSEL = null; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); });

(() => { // keep the button text right when the code changes a dropdown
  const P = HTMLSelectElement.prototype;
  ['value', 'selectedIndex'].forEach(k => { const d = Object.getOwnPropertyDescriptor(P, k); if(!d || !d.set) return;
    Object.defineProperty(P, k, { ...d, set(v){ d.set.call(this, v); if(this.dataset && this.dataset.enh) syncSel(this); } }); });
})();

document.addEventListener('input', e => { const el = e.target; if(el.dataset && el.dataset.nfix && el.value.includes(',')){ const p = el.selectionStart; el.value = el.value.replace(/,/g, '.'); try{ el.setSelectionRange(p, p); }catch(_){} } }, true);

document.addEventListener('click', e => { if(e.target.closest && e.target.closest('#hapL')) return; const b = e.target.closest && e.target.closest(HAPTIC_SEL); if(b) Phone.haptic(); }, true);

const keyOf = el => { for(const a of KEYATTR) if(el.hasAttribute(a)) return a + '=' + el.getAttribute(a); return null; };

const SEEN = new Set();

 let RECTS = new Map(), ANIM_ON = false;

const contKey = el => { const c = el.parentElement && el.parentElement.closest('[id]'); return c ? c.id : ''; };

document.addEventListener('pointerdown', () => { // remember where rows are, so removed ones can fade out in place
  RECTS = new Map(); document.querySelectorAll(KEYATTR.map(a => `section.page:not(.hide) [${a}], .overlay.open [${a}]`).join(',')).forEach(el => {
    const k = keyOf(el); if(k) RECTS.set(contKey(el) + '|' + k, { r: el.getBoundingClientRect(), el }); }); }, true);

new MutationObserver(muts => {
  const added = new Map(), removed = new Map();
  muts.forEach(m => { m.addedNodes.forEach(n => { if(n.nodeType !== 1) return;
      if(n.tagName === 'SELECT') enhanceSel(n); n.querySelectorAll && n.querySelectorAll('select').forEach(enhanceSel);
      if(n.tagName === 'INPUT') fixNum(n); n.querySelectorAll && n.querySelectorAll('input[type=number]').forEach(fixNum);
      [n, ...(n.querySelectorAll ? n.querySelectorAll(KEYATTR.map(a => `[${a}]`).join(',')) : [])].forEach(el => { const k = el.getAttribute && keyOf(el); if(k) added.set(contKey(el) + '|' + k, el); }); });
    m.removedNodes.forEach(n => { if(n.nodeType !== 1) return; const c = m.target && m.target.closest ? (m.target.closest('[id]') || m.target) : null;
      [n, ...(n.querySelectorAll ? n.querySelectorAll(KEYATTR.map(a => `[${a}]`).join(',')) : [])].forEach(el => { const k = el.getAttribute && keyOf(el); if(k) removed.set(k, c); }); }); });
  if(!ANIM_ON || matchMedia('(prefers-reduced-motion: reduce)').matches){ added.forEach((el, k) => SEEN.add(k)); return; }
  added.forEach((el, k) => { if(!SEEN.has(k)){ SEEN.add(k); if(el.offsetParent !== null){ el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); } } });
  if(!removed.size) return; RECTS.forEach((v, k) => { if(!removed.has(k.split('|')[1]) || added.has(k) || document.contains(v.el) || v.r.width === 0) return; const vis = v.r.bottom > 0 && v.r.top < innerHeight; if(!vis) return; const anc = v.el.parentElement && v.el.parentElement.closest(KEYATTR.map(x => `[${x}]`).join(',')); if(anc && anc !== v.el) return;
    const g = v.el.cloneNode(true); g.classList.add('ghostout'); Object.assign(g.style, { position: 'fixed', left: v.r.left + 'px', top: v.r.top + 'px', width: v.r.width + 'px', height: v.r.height + 'px', margin: 0, zIndex: 9999, pointerEvents: 'none' });
    document.body.appendChild(g); setTimeout(() => g.remove(), 260); RECTS.delete(k); }); RECTS = new Map();
}).observe(document.body, { childList: true, subtree: true });

document.querySelectorAll('select').forEach(enhanceSel);

 document.querySelectorAll('input[type=number]').forEach(fixNum);

setTimeout(() => { document.querySelectorAll(KEYATTR.map(a => `[${a}]`).join(',')).forEach(el => { const k = keyOf(el); if(k) SEEN.add(contKey(el) + '|' + k); }); ANIM_ON = true; }, 400);

// tick pop on a finished set
document.addEventListener('click', e => { const ok = e.target.closest('[data-ok]'); if(!ok) return; const x = ok.closest('[data-x]'), s = ok.closest('[data-s]'); if(!x || !s) return;
  const xi = x.dataset.x, si = s.dataset.s; setTimeout(() => { const b = document.querySelector(`#sesBody [data-x="${xi}"] [data-s="${si}"] .sok`); if(b){ b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }, 0); }, true);

// ⓘ info bubbles (capture, so they never also toggle a fold or the % / mg switch)
document.addEventListener('click', e => {
  const b = e.target.closest('[data-tip]');
  if(b){ e.preventDefault(); e.stopPropagation(); if($('tipPop') && $('tipPop').dataset.k === b.dataset.tip){ hideTip(); return; } showTip(b.dataset.tip, b); $('tipPop').dataset.k = b.dataset.tip; return; }
  const rk = e.target.closest('[data-tierinfo]'), pop = $('tipPop');   // tapping the rank icon again closes its bubble
  if(rk && pop && pop.dataset.tg !== undefined && pop.dataset.tg === ((rk.closest('[data-x]') || {}).dataset || {}).x){ hideTip(); e.preventDefault(); e.stopPropagation(); return; }
  if(pop) hideTip();
}, true);
addEventListener('scroll', hideTip, true);
addEventListener('hashchange', hideTip);

// tapping something that opens / folds scrolls it smoothly to the middle
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pg],[data-fcat],[data-fold],.foldh,details>summary,.advrow,[data-sec]'); if(!b || e.target.closest('[data-tip]')) return;
  const key = ['data-pg', 'data-fcat', 'data-fold'].find(a => b.hasAttribute(a)), sel = key ? `[${key}="${b.getAttribute(key)}"]` : null;
  setTimeout(() => { const el = (sel && document.querySelector(sel)) || (document.contains(b) ? b : null); if(el && el.offsetParent) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 90);
});

// 0.7.4.3: the receipt camera (receipt.js)
$('rcptShut').addEventListener('click', () => Rcpt.shoot());
$('rcptTorch').addEventListener('click', () => Rcpt.torch());
$('rcptRetake').addEventListener('click', () => Rcpt.retake());
$('rcptNext').addEventListener('click', () => Rcpt.next());
$('rcptUse').addEventListener('click', () => Rcpt.use());
$('rcptFile').addEventListener('change', () => { const f = $('rcptFile').files[0]; if(f) Rcpt.fromFile(f); });
// the camera turns off whenever the window closes (back, another window)
new MutationObserver(() => { if(!$('ovRcpt').classList.contains('open')) Rcpt.stop(); }).observe($('ovRcpt'), { attributes: true, attributeFilter: ['class'] });
// the AI couldn't read the scan: take it again
$('shopDone').addEventListener('click', e => { if(e.target.closest('#shopRetake')){ close('ovShopRev'); Rcpt.begin(); } });
