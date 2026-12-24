// Food Track · Gym Buddy — short welcome + first-press tips (Dec 2026, owner: "when you press something for the first time, it explains what it is").
// Welcome: five short cards on the real Gym Buddy page right after the first setup (the four tabs, then Start Workout). Tips: the first time a page
// is opened, one part of it is outlined and one card says what it is; Got It = never again, Turn Off Tips = none of them. The full picture tour
// (js/tour.js) stays in Settings › About, with the First-Press Tips switch next to it.
// ui.tips = { seen: { page: 1 }, off: true } (this phone only). It is made by finishSetup, so people who already use the app get no tips unless they
// turn the switch on. Not a window (.overlay): a plain layer over the page, so the page behind stays as it is.
// Public: Tips.start() (new user), Tips.welcome(onDone), Tips.page(hash), Tips.live(), Tips.running(), Tips.stop(), Tips.on(), Tips.set(on). Words: strings.js (tw_*, tp_*).
const Tips = (() => {
  // page → the part that is outlined (the first one that is on the screen)
  const PAGES = { 'gym-lib': '#gTplV .libsec', 'gym-rec': '#gRecV .rxbody2,#gRecV .rxins', 'gym-prog': '#gProgV .empty,#gProgV>*', 'gym-week': '#gPlanV .daycard', today: '#pgToday .macrocard', food: '#fhFoods', profile: '#pfAch' };
  const WELCOME = [['gym', '#rail [data-tab="gym"]'], ['today', '#rail [data-tab="today"]'], ['food', '#rail [data-tab="food"]'], ['profile', '#rail [data-tab="profile"]'], ['start', '#fab']];
  let layer = null, cur = null, tm = 0, back = null;
  const on = () => !!(ui.tips && !ui.tips.off);
  const running = () => !!cur;
  // how far down a part can be outlined: a page part stops above the bottom bar, the bar and the Start button themselves do not
  const floorOf = el => { const y = $('rail').getBoundingClientRect(); return el.closest('#rail,#fab,.overlay') || !y.height ? innerHeight - 8 : Math.min(innerHeight - 8, y.top - 8); };
  const find = sel => sel.split(',').map(s => document.querySelector(s)).find(e => { if(!e) return false; const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 20 && Math.min(r.bottom, floorOf(e)) - Math.max(8, r.top) >= Math.min(r.height, 110) - 1; }) || null;
  function build(){ if(layer) return; layer = document.createElement('div'); layer.id = 'tipLay'; layer.className = 'tiplay hide';
    layer.innerHTML = '<div class="tipring"></div><div class="tipcard" role="dialog" aria-modal="true" aria-labelledby="tipT" aria-describedby="tipX"><small class="tipn"></small><h3 id="tipT"></h3><p id="tipX"></p><div class="tipbtns"><button type="button" data-tip2="alt"></button><button type="button" class="go" data-tip2="go"></button></div></div>';
    document.body.appendChild(layer);
    layer.addEventListener('click', e => { const b = e.target.closest('[data-tip2]'); if(!b || !cur) return; Phone.haptic(); (b.dataset.tip2 === 'go' ? cur.go : cur.alt)(); });
    layer.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); }
  function place(){ if(!cur) return; const el = find(cur.sel); if(!el) return stop();
    const r0 = el.getBoundingClientRect(), own = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, pad = own ? 0 : 6;   // a part with no frame of its own gets a little air
    const r = { left: r0.left - pad, top: r0.top - pad, bottom: r0.bottom + pad, width: r0.width + pad * 2 };
    const top = Math.max(8, r.top), h = Math.min(r.bottom, floorOf(el)) - top, hh = Math.min(h, innerHeight * .34), ring = layer.querySelector('.tipring'), card = layer.querySelector('.tipcard');
    const rad = own || 18;
    Object.assign(ring.style, { left: r.left + 'px', top: top + 'px', width: r.width + 'px', height: hh + 'px', borderRadius: Math.min(rad, hh / 2) + 'px' });
    const up = top + hh / 2 > innerHeight * .5; card.style.top = up ? 'auto' : top + hh + 14 + 'px'; card.style.bottom = up ? innerHeight - top + 14 + 'px' : 'auto'; }
  function show(o){ build(); if(!cur) back = document.activeElement; cur = o;
    layer.querySelector('.tipn').textContent = o.n || ''; $('tipT').textContent = o.title; $('tipX').textContent = o.text;
    const [a, g] = layer.querySelectorAll('[data-tip2]'); a.textContent = o.altL; g.textContent = o.goL;
    layer.classList.remove('hide'); const c = layer.querySelector('.tipcard'); c.classList.remove('in'); void c.offsetWidth; c.classList.add('in'); place(); if(cur) g.focus({ preventScroll: true }); }
  function stop(){ clearTimeout(tm); if(!cur) return; const f = cur.end; cur = null; if(layer) layer.classList.add('hide'); if(back && back.isConnected && back.focus) back.focus({ preventScroll: true }); back = null; if(f) f(); }
  function seen(k){ ui.tips.seen = { ...(ui.tips.seen || {}), [k]: 1 }; saveUI(); }
  function tip(k, sel){ if(cur || !on() || (ui.tips.seen || {})[k] || !find(sel)) return;
    show({ sel, title: t('tp_' + k + 'T'), text: t('tp_' + k), altL: t('tpOff'), goL: t('tpGot'), go: () => { seen(k); stop(); }, alt: () => { set(false); stop(); toast(t('tpOffT'), undefined, undefined, 'saved'); } }); }
  const windows = () => document.querySelector('.overlay.open');
  // a page was opened: wait for it to settle, then show its tip if it is still there with nothing on top
  function page(h){ clearTimeout(tm); if(cur && cur.sel !== undefined) stop(); if(!on() || !PAGES[h] || (ui.tips.seen || {})[h]) return;
    tm = setTimeout(() => { if(location.hash.slice(1) === h && !windows()) tip(h, PAGES[h]); }, 650); }
  // the first live workout: one tip on the exercise card, and no other tip during a workout
  function live(){ if(!on() || (ui.tips.seen || {}).live) return; clearTimeout(tm);
    tm = setTimeout(() => { const o = [...document.querySelectorAll('.overlay.open')]; if(o.length === 1 && o[0].id === 'ovSession') tip('live', '#sesBody .exc'); }, 900); }
  function welcome(done){ let k = 0; const step = () => { const [w, sel] = WELCOME[k], last = k === WELCOME.length - 1; if(!find(sel)){ if(last) return stop(); k++; return step(); }
      show({ sel, n: t('trCount', { n: k + 1, m: WELCOME.length }), title: t('tw_' + w + 'T'), text: t('tw_' + w), altL: t('su2Skip'), goL: t(last ? 'twDone' : 'trNext'), end: done,
        alt: stop, go: () => { if(last) return stop(); k++; step(); } }); };
    step(); }
  function start(){ if(!ui.tips) ui.tips = { seen: {} }; saveUI(); }
  function set(v){ if(v) ui.tips = { seen: {} }; else ui.tips = { ...(ui.tips || {}), off: true }; saveUI(); }   // switched on again: every tip shows once more
  addEventListener('hashchange', () => page(location.hash.slice(1)));
  addEventListener('resize', () => { if(cur) place(); });
  addEventListener('keydown', e => { if(!cur) return; if(e.key === 'Escape'){ e.preventDefault(); stop(); }
    else if(e.key === 'Tab'){ e.preventDefault(); const b = [...layer.querySelectorAll('[data-tip2]')]; b[(b.indexOf(document.activeElement) + 1) % 2].focus(); } });
  return { start, welcome, page, live, running, stop, on, set };
})();
