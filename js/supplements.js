// Supplements. (functions only)
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

// Supplements: name + dose; a Take button logs the time (change it if you took it earlier); take it again later the same day
const takesOf = (d, id) => ((suppLog[d] || {}).takes || {})[id] || [];
function setTakes(d, id, arr){ const day = suppLog[d] = suppLog[d] || {}; day.takes = day.takes || {}; if(typeof MealLog !== 'undefined') MealLog.supp(day, d, id, day.takes[id], arr); if(arr.length){ day.takes[id] = arr; if(day.ans === 'no') delete day.ans; } else delete day.takes[id]; Store.save('suppLog', suppLog); }   // taking one after saying No takes the No back
// supplements in day order: by Usual Time, those without a time at the end (stable)
const suppsByTime = () => supps.map((s, i) => [s, i]).sort((a, b) => (a[0].usualTime || '99:99').localeCompare(b[0].usualTime || '99:99') || a[1] - b[1]).map(x => x[0]);
function todayProgress(){ const d = todayKey(); return { total: supps.length, done: supps.filter(s => takesOf(d, s.id).length).length }; }

// ---------- the Supplements page "My Day" (owner 20 Dec 2026, approved mock-up mockups/supps-new.html) ----------
// A ring card (taken / due today, the next one, the extra water), then the supplements grouped by time of day. Each row: the app's pill with its
// coloured half per category, the name (grey until ticked), dose + time, this week's 7 bars (Mon–Sun: purple taken, red missed, outline today,
// grey = not on the list yet or not due) and a tick. Everything taken = gold (CLAUDE.md). Tap a row: the info window. Only reads / writes supps + suppLog.
// (The old Yes / No question left the page with this design; old days keep their suppLog[day].ans, nothing is rewritten.)
// pill art per category [light, mid, dark] (the coloured half of img/icons/food/caps.svg; 'own' = a supplement not in the catalogue keeps the red half)
const SUPP_HUE = { power: ['#fecaca', '#f87171', '#b91c1c'], energy: ['#fef08a', '#fde047', '#a16207'], focus: ['#ddd6fe', '#a78bfa', '#6d28d9'], protein: ['#fed7aa', '#fb923c', '#c2410c'],
  amino: ['#fbcfe8', '#f9a8d4', '#be185d'], hydration: ['#bae6fd', '#38bdf8', '#0369a1'], vitamins: ['#d9f99d', '#a3e635', '#4d7c0f'], minerals: ['#e2e8f0', '#94a3b8', '#475569'],
  omega: ['#a5f3fc', '#22d3ee', '#0e7490'], sleep: ['#c7d2fe', '#818cf8', '#4338ca'], stress: ['#99f6e4', '#2dd4bf', '#0f766e'], joints: ['#bbf7d0', '#4ade80', '#15803d'],
  gut: ['#f1d9bf', '#d6a77a', '#8a5a2b'], hormone: ['#f5d0fe', '#e879f9', '#a21caf'], metabolic: ['#fecdd3', '#f43f5e', '#be123c'], antiox: ['#a7f3d0', '#34d399', '#047857'],
  own: ['#ff95a8', '#ff5675', '#cc4768'] };
function suppDefs(){ if($('suppDefs')) return; const lg = (id, [a, b, c]) => `<linearGradient id="${id}" x1="0%" y1="0%" x2="38%" y2="100%"><stop offset="0" stop-color="${a}"/><stop offset=".44" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  document.body.insertAdjacentHTML('beforeend', `<svg id="suppDefs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${lg('sp-w', ['#fff9ea', '#fff5de', '#ccc3ba'])}${lg('sp-gold', ['#fff1a8', '#f5c542', '#c8901a'])}${Object.entries(SUPP_HUE).map(([k, v]) => lg('sp-' + k, v)).join('')}</defs></svg>`); }
const suppCatOf = q => q && q.need && SUPP_HUE[q.need.cat] ? q.need.cat : 'own';
// the app's own pill, its coloured half in the category's colour
const suppPill = (cat, sz) => `<svg class="spill" width="${sz}" height="${sz}" viewBox="0 0 32 32" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(42 16 16)"><path fill="url(#sp-w)" d="M9 10A7 7 0 0 1 23 10V22A7 7 0 0 1 9 22Z"/><path fill="url(#sp-${SUPP_HUE[cat] ? cat : 'own'})" d="M9 16V10A7 7 0 0 1 23 10V16Z"/><path fill="#642a6938" d="M19 4Q21 27 11 26Q20 33 23 22V10Q23 6 19 4"/><path fill="none" stroke="#251e32" stroke-width="1.35" d="M9 16H23"/><path fill="none" stroke="#fffdf3" stroke-width="1.85" d="M12 10Q12 8 14 7"/><path fill="none" stroke="#251e32" stroke-width="1.65" d="M9 10A7 7 0 0 1 23 10V22A7 7 0 0 1 9 22Z"/></g></svg>`;
// a unit in words ("capsules", not "C")
const unitWord = u => { const k = t('ul_' + u); return k && k !== 'ul_' + u ? k : unitLabel(u); };
const suppAmt = (dose, unit) => `${fmt(dose)} ${unitWord(unit)}`;
// time-of-day groups on the page (in this order); a supplement goes where its usual time or its first time slot puts it
const SGRP = ['morning', 'pre', 'midday', 'post', 'evening', 'bed', 'any', 'needed'];
const SGRP_IC = { morning: 'sunrise', pre: 'bolt', midday: 'sun', post: 'refill', evening: 'dish', bed: 'moon', any: 'clock', needed: 'capsule' };
const hmOf = tm => { const m = /^(\d{1,2}):(\d{2})$/.exec(tm || ''); return m ? +m[1] + m[2] / 60 : null; };
const grpOfTime = x => x < 11.5 ? 'morning' : x < 17 ? 'midday' : x < 21 ? 'evening' : 'bed';
function suppGroup(s){ if(s.often === 'asneeded' || s.often === 'needed') return 'needed'; const ts = s.times || [], x = hmOf(s.usualTime);
  if(ts.includes('pre')) return 'pre'; if(ts.includes('post')) return 'post'; if(x != null) return grpOfTime(x);
  return { morning: 'morning', breakfast: 'morning', lunch: 'midday', dinner: 'evening', bed: 'bed' }[ts[0]] || 'any'; }
const suppDueOn = (s, d) => s.often === 'asneeded' || s.often === 'needed' ? false : s.often === 'training' ? typeof dayInfo === 'function' && dayInfo(d).type === 'gym' : true;
const suppBorn = s => { const c = s.createdAt ? new Date(s.createdAt) : null; return c && !isNaN(c) ? c.toLocaleDateString('en-CA') : ''; };
const suppAway = d => typeof Away !== 'undefined' && Away.isOff(d);   // Away Mode: not taken on an away day = grey, never a miss, and the run goes on
// this week, Monday to Sunday: 'y' taken, 'n' missed, '' grey (not on the list yet / not due), 'f' a day still to come; today gets ' t'
// the last n days it was due (not before it was added, not on days away unless taken; today counts only once ticked) → { taken, due, now: ticked today, dueNow }
function suppKept(s, n){ const td = todayKey(), born = suppBorn(s); let taken = 0, due = 0;
  for(let i = 0; i < (n || 28); i++){ const d = addDays(td, -i); if(born && d < born) break; const tk = takesOf(d, s.id).length > 0; if(!tk && (!i || suppAway(d) || !suppDueOn(s, d))) continue; due++; if(tk) taken++; }
  return { taken, due, now: takesOf(td, s.id).length > 0, dueNow: suppDueOn(s, td) && !suppAway(td) }; }
function suppWeek(s, d0){ const dow = (new Date(d0 + 'T12:00:00').getDay() + 6) % 7, born = suppBorn(s);
  return Array.from({ length: 7 }, (_, i) => { const d = addDays(d0, i - dow), took = takesOf(d, s.id).length > 0;
    if(d > d0) return 'f'; if(d === d0) return took ? 'y t' : 't'; if(took) return 'y'; return (born && d < born) || suppAway(d) ? '' : suppDueOn(s, d) ? 'n' : ''; }); }
// days in a row taken (days it was not due are skipped; today counts once taken)
function suppStreak(s, d0){ const born = suppBorn(s); let n = takesOf(d0, s.id).length ? 1 : 0;
  for(let i = 1; i < 120; i++){ const d = addDays(d0, -i); if(born && d < born) break; if(takesOf(d, s.id).length){ n++; continue; } if(suppDueOn(s, d) && !suppAway(d)) break; }
  return n; }
const SP = { day: null, n: null, done: null, fresh: null };
const SWD = () => t('wdShort').split(' ');   // Sun Mon … (the app's short weekday names)
function suppRowHtml(s, d){ const q = suppInfo(s), tk = takesOf(d, s.id), done = !!tk.length, k = suppStreak(s, d), wd = SWD();
  const pop = done && SP.day === d && SP.done && !SP.done.has(s.id), sub = `${suppAmt(s.dose, s.unit)} · ${done ? t('sTakenAt', { t: tk[tk.length - 1] }) : s.usualTime || t(s.often === 'training' ? 'oftenTraining' : s.often === 'asneeded' ? 'oftenNeeded' : 'oftenDaily')}`;
  const wk = suppWeek(s, d).map((v, i) => `<i class="${v}" title="${esc(wd[(i + 1) % 7] || '')}"></i>`).join('');
  return `<div class="srow${done ? ' done' : ''}${pop ? ' pop' : ''}${SP.fresh === s.id ? ' new' : ''}" data-sid="${s.id}">${suppPill(suppCatOf(q), 34)}<span class="snm"><b>${esc(suppName(s))}</b><small>${esc(sub)}</small>
    <span class="swk">${wk}<span>${k > 1 ? esc(t('sStreak', { n: k })) : ''}</span></span></span>
    <button class="stick" type="button" data-stick aria-pressed="${done}" aria-label="${esc(t(done ? 'sbUntick' : 'sbTick', { n: suppName(s) }))}">${svgIcon('check', 18, 2.8)}</button></div>`; }
function renderSupps(){ const box = $('sDay'), list = $('sList'); if(!box || !list) return; suppDefs();
  const d = todayKey(), L = suppsDue(d), T = L.length, n = L.filter(s => takesOf(d, s.id).length).length, all = T > 0 && n === T;
  const was = SP.day === d && SP.n != null ? Math.min(SP.n, T) : n, C = 2 * Math.PI * 38, off = k => (C * (1 - (T ? k / T : 0))).toFixed(2);
  const cnt = was !== n ? `<i class="ro ${n > was ? 'up' : 'dn'}">${was}</i><i class="rn ${n > was ? 'up' : 'dn'}">${n}</i>` : `<i>${n}</i>`;
  const nx = L.filter(s => !takesOf(d, s.id).length).sort((a, b) => (a.usualTime || '99').localeCompare(b.usualTime || '99'))[0], w = suppWaterFor(d);
  const date = new Date().toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const page = $('foodSupps'); page.classList.toggle('gold', all);
  setHTML(box, supps.length ? `<div class="sdring${all ? ' gold' : ''}${all && was !== n ? ' all' : ''}"><svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="38" class="trk"/>
      <circle cx="46" cy="46" r="38" class="arc" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${off(was)}" data-to="${off(n)}" transform="rotate(-90 46 46)"/><circle cx="46" cy="46" r="38" class="garc"/></svg>
      <b aria-label="${esc(t('fhSuppTaken', { a: n, b: T }))}"><span class="sdc">${cnt}</span><small>/${T}</small></b></div>
    <div class="sdt"><b>${esc(t('todayLabel'))} · ${esc(date)}</b><div class="sdnx">${all ? `<span class="sdall">${esc(t('fhSuppAll'))}</span>` : nx ? esc(nx.usualTime ? t('sNextAt', { n: suppName(nx), t: nx.usualTime }) : t('fhSuppNext', { n: suppName(nx) })) : ''}</div>
      ${w ? `<span class="sdw">${svgIcon('drop', 13, 2.2)}<span>${esc(t('fhSuppWater', { ml: w }))}</span></span>` : ''}</div>` : '');
  box.classList.toggle('hide', !supps.length);
  const arc = box.querySelector('.arc'); if(arc && arc.getAttribute('stroke-dashoffset') !== arc.dataset.to) requestAnimationFrame(() => requestAnimationFrame(() => arc.setAttribute('stroke-dashoffset', arc.dataset.to)));
  if(all && was !== n && SP.day === d && !reducedMotion()) setTimeout(suppBurst, 300);
  if(!supps.length) setHTML(list, `<div class="empty sempty">${svgIcon('capsule', 28, 2)}<b>${esc(t('sEmptyT'))}</b><span>${esc(t('sEmptyS'))}</span></div>`);
  else { const by = {}; suppsByTime().forEach(s => (by[suppGroup(s)] = by[suppGroup(s)] || []).push(s));
    setHTML(list, SGRP.filter(g => by[g]).map(g => `<div class="sgh">${svgIcon(SGRP_IC[g], 16, 2.2)}<span>${esc(t('sgrp_' + g))}</span><em>${g === 'bed' || g === 'any' ? '' : esc(t('sgsub_' + g))}</em></div>
      <div class="card sgrp">${by[g].map(s => suppRowHtml(s, d)).join('')}</div>`).join('')); }
  SP.day = d; SP.n = n; SP.done = new Set(supps.filter(s => takesOf(d, s.id).length).map(s => s.id)); SP.fresh = null; }
// all taken: a short gold burst from the ring (owner rule: everything done = gold, with a short celebration)
function suppBurst(){ const r = document.querySelector('#sDay .sdring'); if(!r) return; const b = document.createElement('div'); b.className = 'sdburst'; b.setAttribute('aria-hidden', 'true');
  for(let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2, d = 50 + (i % 3) * 10, e = document.createElement('i'); e.style.setProperty('--x', (Math.cos(a) * d).toFixed(1) + 'px'); e.style.setProperty('--y', (Math.sin(a) * d).toFixed(1) + 'px'); if(i % 2) e.className = 'l'; b.appendChild(e); }
  r.appendChild(b); setTimeout(() => b.remove(), 1000); }

// ---------- what a supplement needs (owner 17 Dec #2 #3; catalogue js/data/supplements.js) ----------
// the catalogue entry of a saved supplement: by its quick-pick id, else by its name (a "Creatine" typed by hand still counts)
function suppInfo(s){ if(!s) return null; if(s.qid && QBY[s.qid]) return QBY[s.qid]; const n = norm(s.name || '');
  return n ? QUICK.find(q => norm(q.en) === n || norm(q.el) === n) || null : null; }
// one line per need, in the app's language: { k: 'water' | 'carbs' | 'protein' | 'how' | 'apart' | 'late', txt }
function suppNeedLines(q){ const n = q && q.need; if(!n) return []; const out = [];
  if(n.water > 0) out.push({ k: 'water', txt: t('snWater', { ml: n.water }) });
  if(n.carbs > 0) out.push({ k: 'carbs', txt: n.protein > 0 ? t('snCarbsP', { c: n.carbs, p: n.protein }) : t('snCarbs', { c: n.carbs }) });
  const how = { meal: 'snMeal', fat: 'snFat', empty: 'snEmpty', water: 'snGlass' }[n.with]; if(how) out.push({ k: 'how', txt: t(how) });
  if(n.apart && n.apart.length) out.push({ k: 'apart', txt: t('snApart', { list: n.apart.map(id => QBY[id] ? L(QBY[id]) : id).join(', ') }) });
  if(n.late) out.push({ k: 'late', txt: t('snLate') });
  return out; }
// the small note under Name in Add / Edit Supplement
function drawSupNeed(){ const box = $('supNeed'); if(!box) return; const q = SU && SU.qid ? QBY[SU.qid] : suppInfo({ name: $('supName').value }), ls = suppNeedLines(q);
  box.classList.toggle('hide', !ls.length); box.innerHTML = ls.length ? `${svgIcon('alert', 16, 2)}<span>${ls.map(x => esc(x.txt)).join('<br>')}</span>` : ''; }
// ---------- owner 17 Dec #1 #2: supplements on My Food Log and in Full Breakdown (never counted in any macro) ----------
// the supplements meant for day d: every-day ones, training-day ones on a gym day; "when needed" ones never remind
function suppsDue(d){ const gym = typeof dayInfo === 'function' && dayInfo(d).type === 'gym';
  return suppsByTime().filter(s => s.often !== 'needed' && s.often !== 'asneeded' && (s.often !== 'training' || gym)); }
// extra water the day's supplements ask for (Carb and Protein Timing adds it to the day's water, js/fuel.js)
function suppWaterFor(d){ return suppsDue(d).reduce((a, s) => { const q = suppInfo(s); return a + (q && q.need.water > 0 ? q.need.water : 0); }, 0); }
// My Food Log (owner 17 Dec, design C): one Supplements box above the foods, only once the day has a food (before that the dotted No Logged Foods box).
// Header = ring (taken / due) + title + chevron; tap it to open / close (closed by default, remembered on this device: ui.suppOpen).
// Rows: coloured pill + name + amount, a circle to tick (tick = taken now; tick again = not taken).
// Motion: the box flies in with the first food (same move, same moment); the ring fills, the number rolls, a new tick fills and draws its check; open / close slides.
// Supplements never count in any macro.
const SB = { day: null, n: null, done: null, cnt: null, pop: 0, glow: 0 };
// owner 22 Dec 2026: the box belongs to the day the food is on (today or a past day), and its ticks count for that day. A past day lists only what was
// already on the list then (or was ticked then); days to come have no box.
function suppBoxList(d){ const now = todayKey(); if(d > now) return []; const L = suppsDue(d); return d === now ? L : L.filter(s => suppBorn(s) <= d || takesOf(d, s.id).length); }
function suppBoxHtml(d){ const L = suppBoxList(d); if(!L.length) return '';   // no supplements in the list (or none due today) → no box at all
  const rows = L.map(s => { const done = !!takesOf(d, s.id).length, fresh = done && SB.day === d && SB.done && !SB.done.has(s.id);
    return `<div class="sbr${done ? ' done' : ''}${fresh ? ' tickin' : ''}" data-ssid="${s.id}"><span class="sbn"><span class="sbic">${suppPill(suppCatOf(suppInfo(s)), 22)}</span><b>${esc(suppName(s))}</b><span class="sbd">${fmt(s.dose)} ${esc(unitLabel(s.unit))}</span></span>
      <button class="sbx" type="button" data-stick aria-pressed="${done}" aria-label="${esc(t(done ? 'sbUntick' : 'sbTick', { n: suppName(s) }))}"><i>${svgIcon('check', 16, 2.8)}</i></button></div>`; }).join('');
  const n = L.filter(s => takesOf(d, s.id).length).length, was = SB.day === d && SB.cnt != null ? SB.cnt : n, C = 2 * Math.PI * 15, off = k => (C * (1 - k / L.length)).toFixed(2), open = !!ui.suppOpen;
  // only the taken number rolls (up when one is ticked, down when untaken); the "/4" stays still
  // owner 20 Dec 2026 (everything done = gold, CLAUDE.md): all taken → ring, number and ticks gold ('gold' stays all day; 'all' = the moment it happened)
  const cnt = was !== n ? `<i class="ro ${n > was ? 'up' : 'dn'}">${was}</i><i class="rn ${n > was ? 'up' : 'dn'}">${n}</i>` : `<i>${n}</i>`;
  return `<div class="spbox${open ? ' open' : ''}${n === L.length ? ' gold' : ''}${n === L.length && was !== n ? ' all' : ''}" data-n="${n}"><button class="sbh" type="button" data-stog aria-expanded="${open}" aria-controls="sbBody">
    <span class="sbrg"><svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" class="trk"/><circle cx="20" cy="20" r="15" class="arc" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${off(was)}" data-to="${off(n)}" transform="rotate(-90 20 20)"/></svg><b><span class="sbc">${cnt}</span>/${L.length}</b></span>
    <span class="sbht"><b>${esc(t('tabSupps'))}</b><span class="sbti">${suppPic(20)}</span></span><span class="sbch">${svgIcon('chevD', 20, 2.2)}</span></button>
    <div class="sbbody" id="sbBody"><div class="sbin">${rows}</div></div></div>`; }
function renderSuppBox(d, nFoods){ const box = $('suppShow'); suppDefs();
  const first = SB.day === d && SB.n === 0 && nFoods > 0 && !reducedMotion() && typeof LAND !== 'undefined' && LAND.wait.length;
  const html = nFoods ? suppBoxHtml(d) : '';
  if(first && html) SB.pop = 1;   // waits hidden; the first food's landing (js/today.js landNext) brings it in at the same moment
  if(SB.pop && !(typeof LAND !== 'undefined' && LAND.wait.length)) SB.pop = 0;   // the food landing was called off (day changed, window opened): just show it
  setHTML(box, html); const sb = box.querySelector('.spbox');
  if(sb) sb.classList.toggle('shold', !!SB.pop);   // both ways: setHTML keeps an unchanged box, so a called-off landing must also take the hidden class off (owner 22 Dec: the box never showed)
  if(sb && SB.glow > Date.now()) sb.classList.add('glowin');   // a redraw mid-sweep keeps the glow going
  const arc = sb && sb.querySelector('.arc'); if(arc && arc.getAttribute('stroke-dashoffset') !== arc.dataset.to) requestAnimationFrame(() => requestAnimationFrame(() => arc.setAttribute('stroke-dashoffset', arc.dataset.to)));
  const L = suppBoxList(d);
  SB.day = d; SB.n = nFoods; SB.done = new Set(L.filter(s => takesOf(d, s.id).length).map(s => s.id)); SB.cnt = SB.done.size; }
// owner: the box flies in together with the first food, same move and timing as the food (called by landNext in js/today.js)
function suppPop(){ if(!SB.pop) return; SB.pop = 0; const sb = document.querySelector('#suppShow .spbox'); if(!sb || !sb.classList.contains('shold')) return;
  sb.classList.remove('shold'); sb.classList.add('glowin'); SB.glow = Date.now() + 1300;
  sb.animate([{ opacity: 0, transform: 'translate3d(110%,0,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], { duration: 600, easing: 'cubic-bezier(.2,.9,.3,1.05)' }); }
function suppBoxToggle(){ const sb = document.querySelector('#suppShow .spbox'); if(!sb) return; ui.suppOpen = !ui.suppOpen; saveUI();
  sb.classList.toggle('open', ui.suppOpen); sb.querySelector('[data-stog]').setAttribute('aria-expanded', String(ui.suppOpen)); Phone.haptic(); }
// tick = taken now (on a past day: at its usual time); tick a ticked one = not taken that day (Undo in the toast either way)
function suppTick(id, d = todayKey()){ const s = supps.find(x => x.id === id); if(!s) return; const before = takesOf(d, id).slice();
  setTakes(d, id, before.length ? [] : [d !== todayKey() && s.usualTime || nowHM()]); Phone.haptic(); renderAll();
  toast(t(before.length ? 'sbUntaken' : 'snTaken', { n: suppName(s) }), t('undo'), () => { setTakes(d, id, before); renderAll(); }, 'capsule'); }
// Full Breakdown: one small box with a ! that says which supplement changes what (water added to the day; carbs / protein to have with it)
function suppNeedBoxHtml(d){ const rows = [];
  suppsDue(d).forEach(s => { const ls = suppNeedLines(suppInfo(s)).filter(x => x.k === 'water' || x.k === 'carbs'); if(ls.length) rows.push(`<li><b>${esc(suppName(s))}</b><span>${ls.map(x => esc(x.txt)).join(' · ')}</span></li>`); });
  return rows.length ? `<div class="suppbox" role="note">${svgIcon('alert', 18, 2)}<div><b class="sbt">${esc(t('snBoxT'))}</b><ul>${rows.join('')}</ul></div></div>` : ''; }
// quick picks in Add Supplement: the most used ones first; typing a name searches the whole catalogue (English, Greek, Greeklish)
function drawSupQuick(q){ const have = new Set(supps.map(x => x.qid).filter(Boolean)), n = Search.fold(q || '').trim();
  const L0 = QUICK.filter(x => !have.has(x.id) && (n ? [x.en, x.el, x.id].some(v => Search.fold(v).includes(n)) : x.top));
  const box = $('supQuickList'), on = box.querySelector('.on'), keep = on && on.dataset.q;
  box.innerHTML = L0.slice(0, 16).map(x => `<button data-q="${x.id}"${x.id === keep ? ' class="on"' : ''}>${esc(L(x))}</button>`).join(''); }
function openSupp(s){
  SU = { id: s ? s.id : null, qid: s ? s.qid || null : null, times: s && s.times && s.times.length ? [...s.times] : ['any'], often: s ? s.often : 'daily', icon: s ? s.icon || null : null };
  $('supTitle').textContent = s ? t('editSupp') : t('addSupp');
  $('supQuick').classList.toggle('hide', !!s);
  drawSupQuick('');
  $('supName').value = s ? suppName(s) : ''; $('supDose').value = s ? s.dose : ''; $('supNotes').value = s ? s.notes || '' : ''; $('supTime').value = s && s.usualTime || '';
  $('supUnit').innerHTML = SUNITS.map(u => { const long = t('ul_' + u); return `<option value="${u}">${esc(unitLabel(u))}${long && long !== 'ul_' + u ? ' · ' + esc(long) : ''}</option>`; }).join('');   // C = capsules, T = tablets, S = scoops, D = drops
  $('supUnit').value = s ? s.unit : 'mg';
  const opts = foods.slice().sort((a,b) => (b.cat === 'supps') - (a.cat === 'supps') || norm(foodName(a)).localeCompare(norm(foodName(b))));
  $('supFood').innerHTML = `<option value="">${t('supLinkNone')}</option>` + opts.map(f => `<option value="${f.id}">${esc(foodName(f))}${f.brand ? ' · ' + esc(f.brand) : ''}</option>`).join('');
  $('supFood').value = s && s.foodId ? s.foodId : '';
  $('supLinkHint').textContent = t('supLinkHint');
  drawSupTimes(); setSeg('#supOften', SU.often); drawSupNeed();
  $('supDel').classList.toggle('hide', !s);
  open('ovSupp');
}

// ---------- the Library, the info window and the Add window (owner 20 Dec 2026, approved mock-up; docs/popup-redesign/RULES.md) ----------
// Library (Add Supplement): search the 100 (English, Greek, Greeklish), category chips, + on each row → the Add window; tap a row → the info window.
const SL = { cat: 'all' };
function openSuppLib(){ suppDefs(); SL.cat = 'all'; $('slQ').value = ''; drawSuppCats(); drawSuppLib(); open('ovSuppLib'); }
function drawSuppCats(){ $('slCats').innerHTML = ['all', ...SUPP_CATS].map(c => `<button type="button" data-sc="${c}"${c === SL.cat ? ' class="on"' : ''} aria-pressed="${c === SL.cat}">${c === 'all' ? '' : `<i style="background:var(--sc-${c})"></i>`}${esc(t(c === 'all' ? 'all' : 'scat_' + c))}</button>`).join(''); }
const suppHave = qid => supps.find(s => s.qid === qid) || null;
function drawSuppLib(){ const n = Search.fold($('slQ').value || '').trim();
  const rows = QUICK.filter(q => (SL.cat === 'all' || q.need.cat === SL.cat) && (!n || [q.en, q.el, q.id].some(v => Search.fold(v).includes(n))));
  $('slCount').textContent = t(rows.length === 1 ? 'slCount1' : 'slCount', { n: rows.length });
  $('slList').innerHTML = (rows.length ? rows.map((q, i) => { const in_ = !!suppHave(q.id);
    return `<div class="srow slrow" data-q="${q.id}" style="animation-delay:${(Math.min(i, 10) * .03).toFixed(2)}s">${suppPill(suppCatOf(q), 34)}<span class="snm"><b>${esc(L(q))}</b><small>${esc(L({ en: q.need.does[0], el: q.need.does[1] }))}</small></span>
      <button class="sladd${in_ ? ' in' : ''}" type="button" data-sladd aria-label="${esc(t(in_ ? 'slOnList' : 'slAddA', { n: L(q) }))}">${svgIcon(in_ ? 'check' : 'plus', 16, 2.4)}</button></div>`; }).join('') : `<div class="empty">${esc(t('slNone'))}</div>`)
    + `<div class="srow slrow slown" data-own><span class="slownic">${svgIcon('edit', 20, 2)}</span><span class="snm"><b>${esc(t('slOwn'))}</b><small>${esc(t('slOwnS'))}</small></span><span class="sladd">${svgIcon('plus', 16, 2.4)}</span></div>`; }

// the info window: one saved supplement (SI.sid) or a catalogue entry not on the list (SI.qid)
let SI = null;
const SFORM = { g: 'powder', scoops: 'powder', ml: 'liquid', drops: 'drops', tabs: 'tabs', caps: 'caps', mg: 'caps', mcg: 'caps', IU: 'caps' }, SFORM_IC = { powder: 'jar', liquid: 'drop', drops: 'drop', tabs: 'tab', caps: 'capsule' };
// the time a catalogue entry suggests, from its first time slot
const SLOT_TIME = { morning: '08:00', breakfast: '08:00', pre: '17:00', post: '19:00', lunch: '13:00', dinner: '20:00', bed: '22:30', any: '08:00' };
function openSuppInfo(sid, qid){ const s = sid ? supps.find(x => x.id === sid) : null; if(sid && !s) return; const q = s ? suppInfo(s) : QBY[qid]; if(!s && !q) return;
  SI = { sid: s ? s.id : null, qid: q ? q.id : null }; drawSuppInfo(); open('ovSuppInfo'); }
function drawSuppInfo(){ if(!SI) return; const s = SI.sid ? supps.find(x => x.id === SI.sid) : null, q = s ? suppInfo(s) : QBY[SI.qid]; if(!s && !q) return;
  const cat = suppCatOf(q), hu = SUPP_HUE[cat], n = (q && q.need) || {}, d = todayKey(), tk = s ? takesOf(d, s.id) : [], sh = $('ovSuppInfo').querySelector('.sheet');
  sh.style.setProperty('--hc', hu[1] + '55'); sh.style.setProperty('--hs', hu[2] + '88'); sh.style.setProperty('--hm', hu[1]);
  const dose = s ? s.dose : q.dose, unit = s ? s.unit : q.unit, form = SFORM[unit] || 'caps', g = s ? suppGroup(s) : null, when = s ? s.usualTime || t('sgrp_' + g) : SLOT_TIME[(q.times || [])[0]] || '08:00';
  const tile = (ic, v, u, k, ed) => `<div${ed ? ' data-siedit role="button" tabindex="0"' : ''}><span class="ti">${svgIcon(ic, 28, 2.6)}</span><span class="v">${esc(v)}${u ? `<em>${esc(u)}</em>` : ''}</span><span class="k">${esc(t(k))}</span>${ed ? `<span class="tied">${svgIcon('edit', 14, 2.4)}</span>` : ''}</div>`;
  const how = [];
  if(n.water > 0) how.push(['drop', t('siWater', { ml: n.water })]);
  if(n.carbs > 0) how.push(['dish', n.protein > 0 ? t('snCarbsP', { c: n.carbs, p: n.protein }) : t('snCarbs', { c: n.carbs })]);
  else { const w = { meal: 'snMeal', fat: 'snFat', empty: 'snEmpty', water: 'snGlass' }[n.with]; if(w) how.push(['dish', t(w)]); }
  how.push(['clock', s ? (s.usualTime ? t('siAt', { g: t('swhen_' + g), t: s.usualTime }) : t('swhen_' + g)) : t('swhen_' + ({ pre: 'pre', post: 'post', bed: 'bed', dinner: 'evening', lunch: 'midday' }[(q.times || [])[0]] || ((q.times || [])[0] === 'any' ? 'any' : 'morning')))]);
  if(n.apart && n.apart.length) how.push(['apart', t('snApart', { list: n.apart.map(id => QBY[id] ? L(QBY[id]) : id).join(', ') })]);
  if(n.late) how.push(['moon', t('snLate')]);
  const wd = SWD(), wk = s ? suppWeek(s, d) : null;
  const know = [q && n.tip ? L({ en: n.tip[0], el: n.tip[1] }) : '', s && s.notes ? s.notes : ''].filter(Boolean);
  $('siT').textContent = ''; $('siT').setAttribute('aria-label', s ? suppName(s) : L(q));
  $('siBd').innerHTML = `<div class="sihero"><div class="sibig">${suppPill(cat, 110)}</div><div class="sishad"></div><h2>${esc(s ? suppName(s) : L(q))}</h2>
      ${q ? `<div class="silabs"><span class="silab"><i style="background:var(--sc-${cat})"></i>${esc(t('scat_' + cat))}</span><span class="silab ev${n.ev}">${svgIcon('shield', 14, 2.6)}${esc(t('ev_' + n.ev))}</span></div>` : ''}</div>
    <div class="siin"><div class="sist">${tile('scoop', fmt(dose), unitWord(unit), 'siDose', !!s)}${tile('clock', when, '', 'siWhen', !!s)}${tile(SFORM_IC[form], t('form_' + form), '', 'siForm')}</div>
      ${n.does ? `<div class="siblk"><h5>${svgIcon('bang', 20, 2.6)}${esc(t('siDoes'))}</h5><p>${esc(L({ en: n.does[0], el: n.does[1] }))}</p></div>` : ''}
      <div class="siblk"><h5>${svgIcon('qmark', 20, 2.6)}${esc(t('siHow'))}</h5>${how.map(([ic, x]) => `<div class="sihow">${svgIcon(ic, 22, 2.6)}<span>${esc(x)}</span></div>`).join('')}</div>
      ${wk ? `<div class="siblk"><h5>${svgIcon('calendar', 20, 2.6)}${esc(t('siWeek'))}</h5><div class="siwk">${wk.map((v, i) => `<div><i class="${v}" style="animation-delay:${(.45 + i * .05).toFixed(2)}s">${/y/.test(v) ? svgIcon('check', 14, 2.8) : v === 'n' ? svgIcon('x', 13, 2.6) : ''}</i>${esc(wd[(i + 1) % 7] || '')}</div>`).join('')}</div></div>` : ''}
      ${know.length ? `<div class="siblk"><h5>${svgIcon('bulb', 20, 2.6)}${esc(t('siKnow'))}</h5>${know.map(x => `<p class="sikn">${esc(x)}</p>`).join('')}</div>` : ''}</div>`;
  $('siFt').innerHTML = s ? `<button class="btn danger" type="button" data-sirm>${esc(t('siRemove'))}</button><button class="btn primary${tk.length ? ' on' : ''}" type="button" data-sitk>${esc(tk.length ? t('sTakenAt', { t: tk[tk.length - 1] }) : t('siMark'))}</button>`
    : `<button class="btn primary" type="button" data-siad>${esc(t('siAdd'))}</button>`; }
function suppInfoTap(e){ if(!SI) return; const id = SI.sid;
  if(e.target.closest('[data-siad]')){ openSuppAdd(SI.qid, null); return; }
  if(e.target.closest('[data-siedit]') && id){ const s = supps.find(x => x.id === id); if(s && s.qid && QBY[s.qid]) openSuppAdd(null, id); else if(s) openSupp(s); return; }
  if(e.target.closest('[data-sirm]') && id){ const i = supps.findIndex(x => x.id === id); if(i < 0) return; const [gone] = supps.splice(i, 1); saveSupps(); close('ovSuppInfo'); renderAll(); if($('ovSuppLib').classList.contains('open')) drawSuppLib();
    toast(t('deleted', { n: suppName(gone) }), t('undo'), () => { supps.splice(i, 0, gone); saveSupps(); renderAll(); if($('ovSuppLib').classList.contains('open')) drawSuppLib(); }, 'delete'); return; }
  if(e.target.closest('[data-sitk]') && id){ const was = takesOf(todayKey(), id).length; suppTick(id); drawSuppInfo(); if(!was) setTimeout(() => close('ovSuppInfo'), 350); } }

// the Add window: amount (+ / − by the catalogue's step, unit chips, the label dose) and the time (four slots that slide, or an exact time), how often
let SA = null;
const suppStepOf = v => v >= 1000 ? 500 : v >= 100 ? 50 : v >= 20 ? 5 : v >= 2 ? 1 : .5;
function openSuppAdd(qid, sid){ const s = sid ? supps.find(x => x.id === sid) : null, q = s ? suppInfo(s) : QBY[qid]; if(!q) return; suppDefs();
  const k = q.need.kind, slot0 = (q.times || [])[0], post = q.need.wo === 'post' || slot0 === 'post';
  SA = { qid: q.id, sid: s ? s.id : null, dose: s ? s.dose : q.dose, unit: s ? s.unit : q.unit, time: s ? s.usualTime || SLOT_TIME[(s.times || [])[0]] || '08:00' : SLOT_TIME[slot0] || '08:00',
    often: s ? (s.often === 'needed' ? 'asneeded' : s.often || 'daily') : k === 'pre' || k === 'during' || k === 'post' ? 'training' : 'daily',
    slots: ['morning', post ? 'post' : 'pre', 'evening', 'bed'], slot: null };
  SA.slot = s ? ((s.times || []).includes('pre') ? 'pre' : (s.times || []).includes('post') ? 'post' : null) : slot0 === 'pre' || slot0 === 'post' ? slot0 : null;
  $('saT').textContent = t(s ? 'adEditT' : 'adT', { n: L(q) });
  $('saBd').innerHTML = `<div class="sawho">${suppPill(suppCatOf(q), 40)}<span><b>${esc(L(q))}</b><small>${esc(L({ en: q.need.does[0], el: q.need.does[1] }))}</small></span></div>
    <div><div class="salbl">${svgIcon('scoop', 14, 2.4)}${esc(t('adAmount'))}</div>
      <div class="sastep"><button type="button" data-st="-1" aria-label="${esc(t('adLess'))}">${svgIcon('minus', 22, 2.4)}</button><span class="saval"><span class="saroll" id="saVal"><i>${fmt(SA.dose)}</i></span><small id="saUnit">${esc(unitWord(SA.unit))}</small></span><button type="button" data-st="1" aria-label="${esc(t('adMore'))}">${svgIcon('plus', 22, 2.4)}</button></div>
      <div class="saunits" id="saUnits">${SUNITS.map(u => `<button type="button" data-u="${u}"${u === SA.unit ? ' class="on"' : ''}>${esc(unitWord(u))}</button>`).join('')}</div>
      <div class="hint sahint">${esc(t('adLabel', { d: suppAmt(q.dose, q.unit) }))} · <button type="button" class="linkbtn" data-sareset>${esc(t('adUse'))}</button></div></div>
    <div><div class="salbl">${svgIcon('clock', 14, 2.4)}${esc(t('adTime'))}</div>
      <div class="saslots" id="saSlots"><span class="sahl" aria-hidden="true"></span>${SA.slots.map(k => `<button type="button" data-sl="${k}">${svgIcon(SGRP_IC[k], 18, 2.2)}<span><b>${esc(t('sgrp_' + k))}</b><span>${SLOT_TIME[{ evening: 'dinner' }[k] || k]}</span></span></button>`).join('')}</div>
      <div class="satm"><span>${esc(t('adExact'))}</span><input type="time" id="saTime" value="${SA.time}" aria-label="${esc(t('adExact'))}"></div></div>
    <div><div class="salbl">${svgIcon('calendar', 14, 2.4)}${esc(t('supOften'))}</div>
      <div class="seg" id="saOften"><button type="button" data-v="daily">${esc(t('oftenDaily'))}</button><button type="button" data-v="training">${esc(t('oftenTraining'))}</button><button type="button" data-v="asneeded">${esc(t('oftenNeeded'))}</button></div></div>`;
  $('saGo').textContent = t(s ? 'save' : 'siAdd'); setSeg('#saOften', SA.often);
  open('ovSuppAdd'); setTimeout(saHl, 60); setTimeout(saHl, 480); }
// the slot the time is in gets the sliding highlight (none when the exact time is outside the four)
function saSlotOf(){ if(SA.slot && SA.slots.includes(SA.slot)) return SA.slot; const x = hmOf(SA.time); if(x == null) return null; const g = grpOfTime(x);
  return g === 'midday' ? null : SA.slots.includes(g) ? g : null; }
function saHl(){ const box = $('saSlots'); if(!box || !SA) return; const k = saSlotOf(), b = k && box.querySelector(`[data-sl="${k}"]`), h = box.querySelector('.sahl');
  box.querySelectorAll('[data-sl]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  h.classList.toggle('hide', !b); if(b){ h.style.width = b.offsetWidth + 'px'; h.style.height = b.offsetHeight + 'px'; h.style.transform = `translate3d(${b.offsetLeft}px,${b.offsetTop}px,0)`; } }
function saRoll(from, to){ const el = $('saVal'); if(!el) return; if(from === to || reducedMotion()){ el.innerHTML = `<i>${to}</i>`; return; } const up = +to > +from;
  el.innerHTML = `<i class="ro ${up ? 'up' : 'dn'}">${from}</i><i class="rn ${up ? 'up' : 'dn'}">${to}</i>`; }
function saSetDose(v){ const old = SA.dose; SA.dose = Math.max(.1, Math.round(v * 100) / 100); saRoll(fmt(old), fmt(SA.dose)); $('saUnit').textContent = unitWord(SA.unit); }
function suppAddTap(e){ if(!SA) return; const q = QBY[SA.qid];
  const st = e.target.closest('[data-st]'); if(st){ const dir = +st.dataset.st, step = q.need.step || suppStepOf(dir > 0 ? SA.dose : SA.dose - .01); if(dir < 0 && SA.dose - step <= 0) return; saSetDose(SA.dose + dir * step); Phone.haptic(); return; }
  const u = e.target.closest('[data-u]'); if(u){ SA.unit = u.dataset.u; $('saUnits').querySelectorAll('button').forEach(b => b.classList.toggle('on', b === u)); $('saUnit').textContent = unitWord(SA.unit); return; }
  if(e.target.closest('[data-sareset]')){ SA.unit = q.unit; $('saUnits').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.u === q.unit)); saSetDose(q.dose); return; }
  const sl = e.target.closest('[data-sl]'); if(sl){ SA.slot = sl.dataset.sl; SA.time = SLOT_TIME[{ evening: 'dinner' }[SA.slot] || SA.slot]; $('saTime').value = SA.time; saHl(); Phone.haptic(); return; }
  const of = e.target.closest('#saOften [data-v]'); if(of){ SA.often = of.dataset.v; setSeg('#saOften', SA.often); return; }
  if(e.target.closest('#saGo')) suppAddSave(); }
function suppAddTime(e){ if(e.target.id !== 'saTime' || !SA || !e.target.value) return; SA.time = e.target.value; SA.slot = null; saHl(); }
// saved in the same shape as Add / Edit Supplement (wire/02-food.js #supSave): { id, createdAt, name, qid, icon, dose, unit, times, often, usualTime, foodId, notes, updatedAt }
function suppAddSave(){ const q = QBY[SA.qid]; if(!q || !(SA.dose > 0)) return; const now = new Date().toISOString(), x = hmOf(SA.time);
  const slot = SA.slot || (x == null ? 'any' : { morning: 'morning', midday: 'lunch', evening: 'dinner', bed: 'bed' }[grpOfTime(x)]);
  const rec = { dose: SA.dose, unit: SA.unit, times: [slot === 'evening' ? 'dinner' : slot], often: SA.often, usualTime: SA.time || null, updatedAt: now };
  let id = SA.sid;
  if(id){ const i = supps.findIndex(s => s.id === id); if(i < 0) return; supps[i] = { ...supps[i], ...rec }; }
  else { const w = q.id === 'whey' && foods.find(f => f.sub === 'whey'); id = uid(); supps.push({ id, createdAt: now, name: L(q), qid: q.id, icon: null, ...rec, foodId: w ? w.id : null, notes: '' }); }
  if(!saveSupps()) return;
  const edit = !!SA.sid, s = supps.find(z => z.id === id); SP.fresh = edit ? null : id; SA = null;
  close('ovSuppAdd'); if(!edit && $('ovSuppInfo').classList.contains('open')) close('ovSuppInfo');
  renderAll(); if($('ovSuppLib').classList.contains('open')) drawSuppLib(); if(edit && $('ovSuppInfo').classList.contains('open')) drawSuppInfo();
  Phone.haptic(); toast(t(edit ? 'adChanged' : 'adSaved', { n: suppName(s), g: t('sgrp_' + suppGroup(s)) }), undefined, undefined, 'capsule'); }
