// Supplements. (functions only)
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

// Supplements: name + dose; a Take button logs the time (change it if you took it earlier); take it again later the same day
const takesOf = (d, id) => ((suppLog[d] || {}).takes || {})[id] || [];
function setTakes(d, id, arr){ const day = suppLog[d] = suppLog[d] || {}; day.takes = day.takes || {}; if(arr.length){ day.takes[id] = arr; if(day.ans === 'no') delete day.ans; } else delete day.takes[id]; Store.save('suppLog', suppLog); }   // taking one after saying No takes the No back
// supplements in day order: by Usual Time, those without a time at the end (stable)
const suppsByTime = () => supps.map((s, i) => [s, i]).sort((a, b) => (a[0].usualTime || '99:99').localeCompare(b[0].usualTime || '99:99') || a[1] - b[1]).map(x => x[0]);
function todayProgress(){ const d = todayKey(); return { total: supps.length, done: supps.filter(s => takesOf(d, s.id).length).length }; }

// The daily question on the Supplements page: suppLog[day].ans = 'yes' | 'no' (optional; old days simply have none). Yes logs what is left today
// (same as the Supplements tile); No only records the answer and never deletes a take. The week is Monday to Sunday: a tick = yes, an X = no.
function suppMark(d){ const a = (suppLog[d] || {}).ans, st = suppDayState(d); return a === 'no' ? 'no' : st === 'done' || (a === 'yes' && st !== 'miss') ? 'yes' : ''; }
function suppAnswer(a){
  const d = todayKey(), day = suppLog[d] = suppLog[d] || {};
  if(a === 'no'){ if(day.ans === 'no') delete day.ans; else day.ans = 'no'; }
  else { const tm = nowHM(); fhSuppLeft().forEach(s => { day.takes = day.takes || {}; day.takes[s.id] = [...takesOf(d, s.id), tm].sort(); }); day.ans = 'yes'; }
  Store.save('suppLog', suppLog); Phone.haptic();
}
function renderSuppQ(){
  const box = $('suppQ'); if(!box) return;
  const d0 = todayKey(), ans = (suppLog[d0] || {}).ans, mark = suppMark(d0), wd = t('wdShort').split(' ');
  const dow = (new Date(d0 + 'T12:00:00').getDay() + 6) % 7;   // 0 = Monday
  const week = Array.from({ length: 7 }, (_, i) => { const d = addDays(d0, i - dow), m = d <= d0 ? suppMark(d) : '', lbl = wd[(i + 1) % 7] || '';
    return `<span class="sqd ${m}${i === dow ? ' today' : ''}${d > d0 ? ' future' : ''}"${m ? ` title="${esc(t(m === 'yes' ? 'suppDayYes' : 'suppDayNo'))}"` : ''}><i>${m === 'yes' ? svgIcon('check', 16, 2.6) : m === 'no' ? svgIcon('x', 16, 2.6) : ''}</i><small>${esc(lbl)}</small></span>`; }).join('');
  setHTML(box, `${supps.length ? `<b class="sqq">${esc(t('fhSuppAsk'))}</b>
    <div class="sqbtns"><button type="button" class="pillbtn danger${ans === 'no' ? ' on' : ''}" data-sq="no" aria-pressed="${ans === 'no'}">${esc(t('suppNo'))}</button><button type="button" class="pillbtn primary${mark === 'yes' ? ' on' : ''}" data-sq="yes" aria-pressed="${mark === 'yes'}">${esc(t('suppYesT'))}</button></div>` : ''}
    <div class="sqweek">${week}</div>`);
}

function renderSupps(){
  renderSuppQ();
  const tp = todayProgress(), d = todayKey();
  $('sToday').textContent = `${t('todayLabel')} · ${new Date().toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}`;
  $('sTodayN').textContent = tp.total ? t('todayTaken', { a: tp.done, b: tp.total }) : '';
  $('sProg').style.width = tp.total ? `${Math.round(tp.done / tp.total * 100)}%` : '0';
  if(!supps.length){ $('sList').innerHTML = `<div class="empty">${t('noSupps')}</div>`; return; }
  $('sList').innerHTML = suppsByTime().map(s => { const tk = takesOf(d, s.id);
    return `<div class="card supcard" data-sid="${s.id}"><div class="body">
      <div class="row supline"><div class="name"><span class="sic">${svgIcon('capsule', 18, 2)}</span><span class="supnm">${esc(suppName(s))}<small class="rmeta">${fmt(s.dose)} ${esc(unitLabel(s.unit))}</small></span></div><button class="btn small takebtn" data-take>${tk.length ? t('takeAgain') : t('takeIt')}</button></div>
      ${tk.length ? `<div class="takes">${tk.map((tm, i) => `<span class="take"><span>${svgIcon('check', 14, 2.4)}</span><input type="time" value="${tm}" data-tkt="${i}" aria-label="${t('logATime')}"><button data-tkx="${i}" aria-label="${t('logATakeRm')}">${svgIcon('x', 14, 2.4)}</button></span>`).join('')}</div>` : ''}</div></div>`; }).join('');
}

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
// Header = ring (taken / due) + "Next: …" + chevron; tap it to open / close (closed by default, remembered on this device: ui.suppOpen).
// Rows: time (usual time, or the slot), capsule + name + amount, the first need under it, a circle to tick (tick = taken now; tick again = not taken).
// Motion: the box pops in after the first food lands; the ring fills, the number rolls, a new tick fills and draws its check; open / close slides.
// Supplements never count in any macro.
const SB = { day: null, n: null, done: null, cnt: null, pop: 0 };
const suppWhen = s => s.usualTime || (s.times && s.times[0] && s.times[0] !== 'any' ? t('slot_' + s.times[0]) : '');
function suppBoxHtml(d){ const L = suppsDue(d); if(!L.length) return '';
  const rows = L.map(s => { const tk = takesOf(d, s.id), ls = suppNeedLines(suppInfo(s)), note = ls.length ? ls[0].txt : '', done = !!tk.length;
    const fresh = done && SB.day === d && SB.done && !SB.done.has(s.id), w = done ? tk[0] : suppWhen(s);
    return `<div class="sbr${done ? ' done' : ''}${fresh ? ' tickin' : ''}" data-ssid="${s.id}"><span class="sbtm${/^\d\d:\d\d$/.test(w) ? '' : ' sbslot'}">${esc(w)}</span>
      <div class="sbm"><span class="sbn"><span class="sbic">${svgIcon('capsule', 16, 2)}</span><b>${esc(suppName(s))}</b><span class="sbd">${fmt(s.dose)} ${esc(unitLabel(s.unit))}</span></span>${note ? `<small>${esc(note)}</small>` : ''}</div>
      <button class="sbx" type="button" data-stick aria-pressed="${done}" aria-label="${esc(t(done ? 'sbUntick' : 'sbTick', { n: suppName(s) }))}"><i>${svgIcon('check', 16, 2.8)}</i></button></div>`; }).join('');
  const n = L.filter(s => takesOf(d, s.id).length).length, nx = L.find(s => !takesOf(d, s.id).length), w = nx ? suppWhen(nx) : '';
  const sub = !nx ? t('sbAll') : nx.usualTime ? t('sbNextAt', { n: suppName(nx), t: w }) : w ? t('sbNextSlot', { n: suppName(nx), t: w }) : t('sbNext', { n: suppName(nx) });
  const was = SB.day === d && SB.cnt != null ? SB.cnt : n, C = 2 * Math.PI * 15, off = k => (C * (1 - k / L.length)).toFixed(2), open = !!ui.suppOpen;
  return `<div class="spbox${open ? ' open' : ''}${n === L.length && was !== n ? ' all' : ''}" data-n="${n}"><button class="sbh" type="button" data-stog aria-expanded="${open}" aria-controls="sbBody">
    <span class="sbrg"><svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" class="trk"/><circle cx="20" cy="20" r="15" class="arc" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${off(was)}" data-to="${off(n)}" transform="rotate(-90 20 20)"/></svg><b class="${was !== n ? 'bump' : ''}">${n}/${L.length}</b></span>
    <span class="sbht"><b>${esc(t('tabSupps'))}</b><small>${esc(sub)}</small></span><span class="sbch">${svgIcon('chevD', 20, 2.2)}</span></button>
    <div class="sbbody" id="sbBody"><div class="sbin">${rows}</div></div></div>`; }
function renderSuppBox(d, nFoods){ const box = $('suppShow'), today = d === todayKey();
  const first = SB.day === d && SB.n === 0 && nFoods > 0 && today && !reducedMotion() && typeof LAND !== 'undefined' && LAND.wait.length;
  const html = today && nFoods ? suppBoxHtml(d) : '';
  if(first && html){ clearTimeout(SB.pop); SB.pop = setTimeout(suppPop, 900); }   // after the first food has flown in (Log Food closes 300 ms, the landing takes 600)
  setHTML(box, html); const sb = box.querySelector('.spbox');
  if(sb && SB.pop) sb.classList.add('shold');
  const arc = sb && sb.querySelector('.arc'); if(arc && arc.getAttribute('stroke-dashoffset') !== arc.dataset.to) requestAnimationFrame(() => requestAnimationFrame(() => arc.setAttribute('stroke-dashoffset', arc.dataset.to)));
  const L = today ? suppsDue(d) : [];
  SB.day = d; SB.n = nFoods; SB.done = new Set(L.filter(s => takesOf(d, s.id).length).map(s => s.id)); SB.cnt = SB.done.size; }
// the box pops in; the foods under it glide down to make room
function suppPop(){ SB.pop = 0; const sb = document.querySelector('#suppShow .spbox'); if(!sb || !sb.classList.contains('shold')) return;
  const sib = [...$('dLog').children].filter(c => !c.classList.contains('lhold')).map(c => [c, c.getBoundingClientRect().top]);
  sb.classList.remove('shold');
  sib.forEach(([c, y]) => { const dy = y - c.getBoundingClientRect().top; if(Math.abs(dy) > .5) c.animate([{ transform: `translate3d(0,${dy}px,0)` }, { transform: 'translate3d(0,0,0)' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1)' }); });
  sb.animate([{ opacity: 0, transform: 'translate3d(0,-10px,0) scale(.9)' }, { opacity: 1, transform: 'translate3d(0,0,0) scale(1.03)', offset: .65 }, { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }], { duration: 560, easing: 'cubic-bezier(.2,.9,.3,1)' }); }
function suppBoxToggle(){ const sb = document.querySelector('#suppShow .spbox'); if(!sb) return; ui.suppOpen = !ui.suppOpen; saveUI();
  sb.classList.toggle('open', ui.suppOpen); sb.querySelector('[data-stog]').setAttribute('aria-expanded', String(ui.suppOpen)); Phone.haptic(); }
// tick = taken now; tick a ticked one = not taken today (Undo in the toast either way)
function suppTick(id){ const d = todayKey(), s = supps.find(x => x.id === id); if(!s) return; const before = takesOf(d, id).slice();
  setTakes(d, id, before.length ? [] : [nowHM()]); Phone.haptic(); renderAll();
  toast(t(before.length ? 'sbUntaken' : 'snTaken', { n: suppName(s) }), t('undo'), () => { setTakes(d, id, before); renderAll(); }); }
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
  SU = { id: s ? s.id : null, qid: s ? s.qid || null : null, times: s ? [...s.times] : ['any'], often: s ? s.often : 'daily', icon: s ? s.icon || null : null };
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
