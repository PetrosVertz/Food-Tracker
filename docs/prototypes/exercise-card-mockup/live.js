// ---------- live workout: sets you can fill in, tick, step and finish (Workout View only) ----------
// Kg Step: what the minus and plus on the kg boxes add or take. Per exercise in "This Exercise Only", else for all.
const KGS = { g: 'auto', own: {} };
const kgStep = () => scope === 'one' && KGS.own[ex] !== undefined ? KGS.own[ex] : KGS.g;
const kgStepVal = () => { const v = kgStep(); return v === 'auto' ? (ex === 'long' ? 2 : 2.5) : +v; };   // Auto = today's rule: 2 for dumbbells, 2.5 for a barbell
function kgRow(){ const cur = kgStep(), pmIcon = '<svg width="32" height="20" viewBox="0 0 32 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M2 12h9M6.5 7.5v9M14 20L18 4M21 12h9"/></svg>', ix = KGV.indexOf(cur);
  return '<div class="kgpill" role="group" aria-label="Kg step"><span class="kgt">' + pmIcon + '<b>Kg Step</b></span><span class="kgseg" id="kgseg" style="--ki:' + ix + '"><i class="kgknob"></i>' + KGV.map((v, k) => '<button type="button" class="kgo' + (k === ix ? ' on' : '') + '" data-kgs="' + v + '" aria-pressed="' + (k === ix) + '">' + (v === 'auto' ? 'Auto' : v) + '</button>').join('') + '</span></div>'; }
// Kg Step slides like RIR: tap a choice or drag the marker (follows the finger, snaps on release). Changing it never redraws the card, so the drag stays smooth.
const KGV = ['auto', 1, 2.5, 5, 10];
function kgSet(i){ const v = KGV[i]; if(scope === 'one'){ (S.own[ex] || (S.own[ex] = {})).kgStep = v; KGS.own[ex] = v; } else KGS.g = v; $('reset').hidden = !(scope === 'one' && hasOwn(ex)); }
const kgAt = (e, t) => { const r = t.getBoundingClientRect(); return Math.max(0, Math.min(4, Math.floor((e.clientX - r.left) / r.width * 5))); };
const kgPaint = (t, i) => { t.style.setProperty('--ki', i); t.querySelectorAll('.kgo').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); }); };
const kgFollow = (e, t) => { const k = t.querySelector('.kgknob'), r = t.getBoundingClientRect(), w = r.width / 5; k.style.transform = 'translateX(' + Math.max(0, Math.min(r.width - w, e.clientX - r.left - w / 2)) + 'px)'; };
let kdrag = null;
const sesK = document.getElementById('sesBody');
sesK.addEventListener('pointerdown', e => { const t = e.target.closest('.kgseg'); if(!t) return; kdrag = t; t.classList.add('drag'); try{ t.setPointerCapture(e.pointerId); }catch(x){} const i = kgAt(e, t); kgSet(i); kgPaint(t, i); kgFollow(e, t); buzz(); });
sesK.addEventListener('pointermove', e => { if(!kdrag) return; const i = kgAt(e, kdrag); if(i !== KGV.indexOf(kgStep())){ kgSet(i); kgPaint(kdrag, i); buzz(); } kgFollow(e, kdrag); });
const kgEnd = () => { if(!kdrag) return; const t = kdrag; kdrag = null; t.classList.remove('drag'); const k = t.querySelector('.kgknob');
  k.style.transition = 'none'; const cur = k.getBoundingClientRect().left - t.getBoundingClientRect().left; k.style.transform = 'translateX(' + cur + 'px)'; void k.offsetWidth; k.style.transition = ''; k.style.transform = ''; say('Kg step: ' + (KGV[KGV.indexOf(kgStep())] === 'auto' ? 'Auto' : kgStep() + ' kg') + '.'); };
['pointerup', 'pointercancel'].forEach(n => sesK.addEventListener(n, kgEnd));
sesK.addEventListener('click', e => { const b = e.target.closest('.kgo'); if(!b || e.detail !== 0) return; const t = b.closest('.kgseg'), i = [...t.querySelectorAll('.kgo')].indexOf(b); kgSet(i); kgPaint(t, i); });   // keyboard
const r1 = v => Math.round(v * 10) / 10;
// Set memory (what this set was last time): Half Reps (mh), Negatives (mn) and RIR (mr) show as GREY hints until the user touches them (ht / nt / rt); ticking the set takes the hints as its values.
const newS = (ph, extra) => Object.assign({ w: '', r: '', done: false, h: 0, n: 0, rir: 0, ht: false, nt: false, rt: false, mh: 0, mn: 0, mr: 0, ph: ph }, extra || {});
const hv = s => s.ht ? s.h : (s.mh || 0), nv = s => s.nt ? s.n : (s.mn || 0), rirV = s => s.rt ? s.rir : (s.mr || 0);
let MEMON = true;
let SETS = [], ENDED = false;
function liveReset(){ SETS = [newS({ w: '60', r: '8' }, MEMON ? { t: 'N', mh: 1, mn: 2, mr: 3 } : { t: 'N' }), { t: 'P', l: newS({ w: '22', r: '10' }), r: newS({ w: '22', r: '10' }) }]; ENDED = false; }
liveReset();
const anyDone = () => SETS.some(s => s.t === 'P' ? (s.l.done || s.r.done) : s.done);
const liveBox = (k, s) => '<div class="gymsbox"><button type="button" tabindex="-1" data-step="' + k + '" data-d="-1" aria-label="Less">' + pmI(0) + '</button><span class="fld"><input data-' + k + ' inputmode="' + (k === 'w' ? 'decimal' : 'numeric') + '" value="' + s[k] + '" placeholder="' + s.ph[k] + '" size="' + Math.max(1, String(s[k] !== '' ? s[k] : s.ph[k]).length) + '"' + (ENDED ? ' disabled' : '') + '><em class="un">' + (k === 'w' ? 'Kg' : 'Reps') + '</em></span><button type="button" tabindex="-1" data-step="' + k + '" data-d="1" aria-label="More">' + pmI(1) + '</button></div>';
const snumB = lbl => '<button type="button" class="core ctl snum tn" data-core="setno" aria-label="Set Number, always on">' + lbl + '</button>';
function liveBlock(H, s, si){
  const on = H.on, val = rirV(s), open = !s.done && !ENDED, hnRow = open && (on('half') || on('neg')), rirRow = open && on('rir'), span = 1 + (hnRow ? 1 : 0) + (rirRow ? 1 : 0);
  const pill = (k, lbl, col, v, tch) => on(k) ? H.c(k, 'div', 'sxb p17w zero hn', '<i class="pm" data-d="-1" data-cnt="' + k + '" role="button" aria-label="Less ' + lbl + '">' + pmI(0) + '</i><span class="pl"><b class="' + (tch && v > 0 ? 'nz' : '') + '">' + v + '</b><span class="pt">' + lbl + '</span></span><i class="pm" data-d="1" data-cnt="' + k + '" role="button" aria-label="More ' + lbl + '">' + pmI(1) + '</i>', ' role="group" style="grid-column:' + col + ';grid-row:2"') : '';
  const rirP = H.c('rir', 'div', 'rirp', '<span class="rl">RIR</span><div class="rtrack' + ((!s.rt || val === 0) ? ' z' : '') + '" style="--ri:' + val + '"><i class="rknob"></i>' + [0, 1, 2, 3, 4, 5].map(n => '<button type="button" class="rn' + (n === val ? ' on' : '') + '" data-rn="' + n + '" tabindex="-1">' + n + '</button>').join('') + '</div>', ' role="group" style="grid-column:2 / 4;grid-row:' + (hnRow ? 3 : 2) + '"');
  return '<div class="setrow setblk t-N' + (s.done ? ' done' : '') + '" data-si="' + si + '">' + snumB(si + 1) + liveBox('w', s) + liveBox('r', s)
    + H.k0('tick', 'button', 'sok' + (span > 1 ? ' tall' : ''), H.tick, ' data-ok aria-label="Finish set" style="grid-row:1 / span ' + span + ';grid-column:4"')
    + (hnRow ? pill('half', 'Half Reps', 2, hv(s), s.ht) + pill('neg', 'Negatives', 3, nv(s), s.nt) : '') + (rirRow ? rirP : '')
    + '</div>';
}
function livePair(H, p, si){
  const merged = H.on('uniBoth');
  const row = (side, s, lbl, cls, tk) => '<div class="setrow t-N pair' + (side === 'r' ? ' rside' : '') + cls + (s.done ? ' done' : '') + '" data-si="' + si + '" data-side="' + side + '">' + snumB((si + 1) + '<i class="sd">' + lbl + '</i>') + liveBox('w', s) + liveBox('r', s) + tk + '</div>';
  const tk = (cls) => H.k0('tick', 'button', 'sok' + cls, H.tick, ' data-ok aria-label="Finish set"');
  return row('l', p.l, 'L', merged ? ' lmerge' : '', tk('')) + row('r', p.r, 'R', merged ? ' rmate' : '', tk(''));
}
function liveRows(H){ return SETS.map((s, i) => (s.t === 'P' ? livePair(H, s, i) : liveBlock(H, s, i)) + (REST && board === 'session' && REST.xi === W.cur && REST.si === i ? restBracket() : '')).join(''); }
function liveFoot(H){
  if(ENDED){ const sets = SETS.flatMap(s => s.t === 'P' ? [s.l, s.r] : [s]).filter(s => s.done), vol = Math.round(sets.reduce((a, s) => a + (+s.w || 0) * (+s.r || 0), 0));
    return '<div class="exdone"><span class="exdt">' + ic(I.tick, 16, 2.6) + 'Exercise Done · ' + sets.length + (sets.length === 1 ? ' Set' : ' Sets') + ' · ' + vol.toLocaleString() + ' kg</span><button type="button" class="endex2" data-act="end">Reopen</button></div>'; }
  return '<div class="exfoot"><button type="button" class="newset" data-act="add">+ New Set</button><button type="button" class="endex2" data-act="end">End Exercise</button></div>';
}
let TUCK = false;
// Finish set: 1) RIR collapses (around the middle of the reps / negatives column) into a small pill, 2) it goes up with Half Reps and Negatives, behind the kg and reps boxes.
// Reopen set: the reverse. Pills and the small RIR pill come down first, then RIR opens up.
const T1 = 320, T2 = 500, E1 = 'cubic-bezier(.4,0,.2,1)', E2 = 'cubic-bezier(.4,0,.15,1)', CW = 56, CH = 20;
const motionOff = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function chipGeo(row, rp){ const bb = row.querySelectorAll('.gymsbox')[1].getBoundingClientRect(), rr = rp.getBoundingClientRect();
  return { tx: bb.left + bb.width / 2 - (rr.right - CW / 2) }; }
function chipify(rp, n, grey){ rp.classList.add('chip'); rp.style.zIndex = 1; rp.style.justifySelf = 'end'; rp.insertAdjacentHTML('beforeend', '<b class="rv' + (grey ? ' z' : '') + '">' + n + '</b>'); return rp.querySelector('.rv'); }
function unchip(rp){ rp.classList.remove('chip'); rp.style.zIndex = ''; rp.style.justifySelf = ''; rp.style.width = ''; const rv = rp.querySelector('.rv'); if(rv) rv.remove(); rp.getAnimations({ subtree: true }).forEach(a => a.cancel()); }
function pillsOut(row, reverse, delay){   // Half Reps / Negatives slide behind the kg and reps boxes (opaque, in front), or come out again.
  // The stop is a centre point: when the rows have closed, each pill's centre lands on the box's centre (bh/2 + h/2 above where the closed row starts), wherever the boxes are.
  const bh = row.querySelector('.gymsbox').offsetHeight;
  row.querySelectorAll('.hn').forEach(p => { const hide = 'translateY(-' + (parseFloat(getComputedStyle(p).marginTop) + bh / 2 + p.offsetHeight / 2) + 'px)', show = 'translateY(0)';
    p.animate(reverse ? [{ transform: hide }, { transform: show }] : [{ transform: show }, { transform: hide }], { duration: T2, delay: delay || 0, easing: E2, fill: reverse ? 'backwards' : 'forwards' }); }); }
// The tip pill: first it shrinks to the width of the line above it (Chest, Barbell, L | R, Form, Swap: whatever is switched on), then it slides up behind that line and fades,
// while the space it held closes (a negative bottom margin, so nothing is clipped and nothing jumps at the end). On reopen it is the reverse.
const TIPD = 560;
function tipAnim(tip, reverse, delay){
  const cs = getComputedStyle(tip), H = tip.offsetHeight, W0 = tip.offsetWidth, gap = parseFloat(getComputedStyle(tip.parentElement).rowGap) || 0, mt = parseFloat(cs.marginTop) || 0, mb0 = parseFloat(cs.marginBottom) || 0;
  const sub = document.querySelector('#sesBody .exsub'), items = sub ? [...sub.querySelectorAll('.exmeta, .pill2')].filter(e => e.offsetWidth > 0) : [];
  const Wt = items.length ? Math.max(48, Math.min(W0, Math.max(...items.map(e => e.getBoundingClientRect().right)) - Math.min(...items.map(e => e.getBoundingClientRect().left)))) : W0, mbE = -(mt + H + gap);
  tip.style.overflow = 'hidden'; tip.style.whiteSpace = 'nowrap'; tip.style.boxSizing = 'border-box';
  const fr = (w, y, o, m, off) => ({ width: w + 'px', transform: 'translateY(' + y + 'px)', opacity: o, marginBottom: m + 'px', offset: off });
  let kf = [fr(W0, 0, 1, mb0, 0), fr(W0 + (Wt - W0) * .65, 0, 1, mb0, .28), fr(Wt, -H * .2, .85, mb0 + (mbE - mb0) * .3, .5), fr(Wt, -(H + 6), 0, mbE, 1)];
  if(reverse) kf = kf.map(k => ({ ...k, offset: 1 - k.offset })).reverse();
  setTimeout(() => { tip.style.overflow = ''; tip.style.whiteSpace = ''; tip.style.boxSizing = ''; tip.getAnimations().forEach(x => x.cancel()); }, (reverse ? (delay || 0) : 0) + TIPD + (reverse ? 40 : 4000));
  return tip.animate(kf, { duration: TIPD, delay: delay || 0, easing: E2, fill: reverse ? 'backwards' : 'forwards' }); }
function tuckThen(row, s, fin){
  const tr = getComputedStyle(row).gridTemplateRows.split(' '), rp = row.querySelector('.rirp'), tip = document.querySelector('#sesBody .tippill');
  if(motionOff() || !row.animate || tr.length < 2){ fin(); return; }
  const cs = getComputedStyle(row), rm = rp ? parseFloat(getComputedStyle(rp).marginTop) : 0, to = tr.map((v, i) => i ? '0px' : v).join(' '), lead = Math.max(tip ? TIPD : 0, rp ? T1 : 0), bh = row.querySelector('.gymsbox').offsetHeight;
  TUCK = true;   // the boxes turn green only when everything has collapsed (below); reopening a set turns them grey at once
  if(tip) tipAnim(tip, false, 0);   // step 1: the tip shrinks, goes behind the line above and fades; the boxes move up to their final place
  if(rp){ const W = rp.offsetWidth, n = rirV(s), g = chipGeo(row, rp); rp.style.width = W + 'px'; const rv = chipify(rp, n, !s.rt || n === 0); rv.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: T1, easing: E1, fill: 'both' });
    const tk = rp.querySelector('.rtrack'); if(tk) tk.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T1 * .55, fill: 'forwards' });
    rp.animate([{ width: W + 'px', height: '24px', transform: 'translate(0,0)' }, { width: CW + 'px', height: CH + 'px', transform: 'translate(' + g.tx + 'px,0)' }], { duration: T1, easing: E1, fill: 'forwards' });
    rp.animate([{ transform: 'translate(' + g.tx + 'px,0)', offset: 0 }, { transform: 'translate(' + g.tx + 'px,-' + (rm + bh / 2 + CH / 2) + 'px)', offset: 1 }], { duration: T2, delay: lead, easing: E2, fill: 'forwards' }); }
  pillsOut(row, false, lead);   // step 2: everything goes behind the boxes together
  row.animate([{ gridTemplateRows: tr.join(' ') }, { gridTemplateRows: to }], { duration: T2, delay: lead, easing: E2, fill: 'forwards' });
  setTimeout(() => { row.querySelectorAll('.hn, .rirp').forEach(e => { e.style.visibility = 'hidden'; }); row.classList.add('done'); setTimeout(() => { TUCK = false; fin(); }, 300); }, lead + T2);   // green fades in once the collapse has finished
}
function untuck(si){
  const row = document.querySelector('#sesBody .setblk[data-si="' + si + '"]'), s = SETS[si]; if(!row || !s) return;
  const tr = getComputedStyle(row).gridTemplateRows.split(' '), rp = row.querySelector('.rirp'), tip = document.querySelector('#sesBody .tippill');
  if(motionOff() || !row.animate || tr.length < 2) return;
  const cs = getComputedStyle(row), rm = rp ? parseFloat(getComputedStyle(rp).marginTop) : 0, from = tr.map((v, i) => i ? '0px' : v).join(' '), tail = Math.max(tip ? TIPD : 0, rp ? T1 : 0), tot = T2 + tail, totR = T2 + T1, bh = row.querySelector('.gymsbox').offsetHeight;
  TUCK = true;
  row.animate([{ gridTemplateRows: from }, { gridTemplateRows: tr.join(' ') }], { duration: T2, easing: E2, fill: 'backwards' });
  pillsOut(row, true, 0);   // step 1: the pills (and the small RIR pill) come down together
  if(tip) tipAnim(tip, true, T2);   // step 2: the tip comes back (grows out from behind the line above) and the boxes move down
  if(rp){ const W = rp.offsetWidth, g = chipGeo(row, rp), f2 = T2 / totR, tk = rp.querySelector('.rtrack'); const rv = chipify(rp, rirV(s), !s.rt || rirV(s) === 0); rv.animate([{ opacity: 1 }, { opacity: 1, offset: f2 }, { opacity: 0, offset: f2 + (1 - f2) * .3 }, { opacity: 0 }], { duration: totR, fill: 'both' });
    if(tk) tk.animate([{ opacity: 0 }, { opacity: 0, offset: f2 + (1 - f2) * .3 }, { opacity: 1 }], { duration: totR, fill: 'both' });
    rp.animate([{ width: CW + 'px', height: CH + 'px', transform: 'translate(' + g.tx + 'px,-' + (rm + bh / 2 + CH / 2) + 'px)', offset: 0, easing: E2 },
      { width: CW + 'px', height: CH + 'px', transform: 'translate(' + g.tx + 'px,0)', offset: f2, easing: E1 },
      { width: W + 'px', height: '24px', transform: 'translate(0,0)', offset: 1 }], { duration: totR, fill: 'both' }); }
  setTimeout(() => { TUCK = false; if(rp) unchip(rp); }, tot + 30);
}
const getS = el => { const row = el.closest('[data-si]'); if(!row) return null; const s = SETS[+row.dataset.si]; return s && row.dataset.side ? s[row.dataset.side] : s; };
const sesB = $('sesBody');
sesB.addEventListener('click', e => { if(view !== 'live') return;
  const ok = e.target.closest('[data-ok]'), st = e.target.closest('[data-step]'), pm = e.target.closest('[data-d][data-cnt]'), act = e.target.closest('[data-act]');
  if(TUCK) return;
  if(ok){ if(ENDED) return; const row = ok.closest('[data-si]'), S0 = SETS[+row.dataset.si], merged = isOn('uniBoth', curId());
    const ts = S0.t === 'P' ? (merged ? [S0.l, S0.r] : [S0[row.dataset.side]]) : [S0], to = !ts.every(s => s.done);
    const go = () => { ts.forEach(s => { if(to){ if(s.w === '') s.w = s.ph.w; if(s.r === '') s.r = s.ph.r; s.h = hv(s); s.n = nv(s); s.rir = rirV(s); s.ht = s.nt = s.rt = true; } s.done = to; }); if(to) onSetDone(S0, row.dataset.si); buzz(); draw(); say(to ? 'Set done. Tap the tick again to reopen it.' : 'Set reopened.'); };
    if(to && S0.t === 'N' && row.querySelector('.hn, .rirp')){ buzz(); tuckThen(row, S0, go); } else { go(); if(!to && S0.t === 'N') untuck(+row.dataset.si); } return; }
  if(st){ if(ENDED) return; const s = getS(st), k = st.dataset.step, stp = k === 'w' ? kgStepVal() : 1, ph = +s.ph[k], cur = s[k] !== '' ? +s[k] : ph;
    let v = Math.max(0, r1(cur + stp * +st.dataset.d)); if(s[k] === '' && +st.dataset.d > 0 && cur === ph) v = cur;   // the first plus takes the suggestion
    s[k] = String(v); buzz(); draw(); return; }
  if(pm){ if(ENDED) return; const s = getS(pm), f = pm.dataset.cnt === 'half' ? 'h' : 'n', cur = f === 'h' ? hv(s) : nv(s); s[f] = Math.max(0, Math.min(99, cur + +pm.dataset.d)); s[f === 'h' ? 'ht' : 'nt'] = true; buzz(); draw(); return; }
  // a brand-new set has no memory: kg from the set above, reps 0, Half Reps 0, Negatives 0, RIR 0
  if(act){ if(act.dataset.act === 'add'){ const last = SETS.filter(s => s.t === 'N').pop(), ph = { w: last.w || last.ph.w, r: '0' }; if(SETS.length < 7) SETS.push(newS(ph, { t: 'N' })); }
    else ENDED = !ENDED; buzz(); draw(); } });
sesB.addEventListener('input', e => { const i = e.target.closest('input[data-w], input[data-r]'); if(!i) return; const s = getS(i); if(s) s[i.hasAttribute('data-w') ? 'w' : 'r'] = i.value.replace(',', '.'); });
// RIR marker: tap a number or slide it with the finger (Workout View only)
let rdrag = null;
const rirAt = (e, t) => { const r = t.getBoundingClientRect(); return Math.max(0, Math.min(5, Math.floor((e.clientX - r.left) / r.width * 6))); };
const rirPaint = (t, n) => { t.style.setProperty('--ri', n); t.classList.toggle('z', n === 0); t.querySelectorAll('.rn').forEach(b => b.classList.toggle('on', +b.dataset.rn === n)); };
const rirFollow = (e, t) => { const k = t.querySelector('.rknob'), r = t.getBoundingClientRect(), w = r.width / 6; k.style.transform = 'translateX(' + Math.max(0, Math.min(r.width - w, e.clientX - r.left - w / 2)) + 'px)'; };
sesB.addEventListener('pointerdown', e => { const t = e.target.closest('.rtrack'); if(!t || view !== 'live' || ENDED) return; const s = getS(t); rdrag = { t, s }; t.classList.add('drag'); try{ t.setPointerCapture(e.pointerId); }catch(x){}
  const n = rirAt(e, t); s.rt = true; s.rir = n; rirPaint(t, n); rirFollow(e, t); buzz(); });
sesB.addEventListener('pointermove', e => { if(!rdrag) return; const n = rirAt(e, rdrag.t); if(n !== rirV(rdrag.s)){ rdrag.s.rt = true; rdrag.s.rir = n; rirPaint(rdrag.t, n); buzz(); } rirFollow(e, rdrag.t); });
const rirEnd = () => { if(!rdrag) return; const { t, s } = rdrag; rdrag = null; t.classList.remove('drag'); const k = t.querySelector('.rknob');
  k.style.transition = 'none'; const cur = k.getBoundingClientRect().left - t.getBoundingClientRect().left; k.style.transform = 'translateX(' + cur + 'px)'; void k.offsetWidth; k.style.transition = ''; k.style.transform = ''; say('Reps In Reserve ' + rirV(s) + '.'); };
['pointerup', 'pointercancel'].forEach(n => sesB.addEventListener(n, rirEnd));
$('mMem').onclick = () => { MEMON = !MEMON; liveReset(); draw(); say(MEMON ? 'Set memory on: set 1 remembers 1 half rep, 2 negatives and RIR 3 from last time. New sets start empty.' : 'Set memory off.'); };
$('lReset').onclick = () => { liveReset(); draw(); say('Workout reset.'); };

// The long-press explanation: a grey card at the bottom of the screen, the pressed item's icon top left, its name, and what it does.
function bubIcon(el){ const k = el.dataset.k || '', col = getComputedStyle(el).color, ic0 = el.querySelector('img, svg'), badge = t => '<span class="bbadge">' + t + '</span>';
  if(k === 'rank' && ic0) return ic0.outerHTML;
  if(el.querySelector('.setrow')) return el.querySelector('.setrow').outerHTML;
  if(el.querySelector('.snum')) return el.querySelector('.snum').outerHTML;
  if(k === 'uniPill') return badge('L | R');
  if(k === 'tips') return badge('Tip');
  if(k === 'half') return badge('Half');
  if(k === 'neg') return badge('Neg');
  if(k === 'rir') return badge('RIR');
  if(ic0 && ic0.tagName === 'svg') return '<span style="color:' + col + ';display:grid">' + ic0.outerHTML.replace(/width="\d+"/, 'width="26"').replace(/height="\d+"/, 'height="26"') + '</span>';
  return badge(esc((CTL[k] || {}).name || ''));
}
function explain(el){ hideBub(); const k = el.dataset.k, d = k ? CTL[k] : CORE[el.dataset.core]; if(!d) return;
  bub = document.createElement('div'); bub.className = 'p17bubble sheetb'; bub.setAttribute('role', 'status');
  bub.innerHTML = '<span class="bi">' + bubIcon(el) + '</span><span class="btx"><b>' + esc(d.name) + '</b><span>' + esc(d.why) + '</span></span>';
  document.body.appendChild(bub); requestAnimationFrame(() => bub && bub.classList.add('in')); say(d.name + ': ' + d.why); }
sesB.addEventListener('input', e => { const i = e.target; if(i.matches && i.matches('.gymsbox .fld input')) i.size = Math.max(1, (i.value || i.placeholder || '').length); });
