// AI usage telemetry (Athlete OS step 1): what the AI costs and how well it behaves, kept ONLY on this phone (Store name 'aiUsage', never synced, never in backups).
// Food Track · Gym Buddy — AIProvider.run() reports every finished request here (AIProvider.onDone). Shown in Settings › AI › Usage.
// Stored per day for 30 days, as counts and sums only. NO message text, no photos, no key, no answers are ever stored.
//   calls / ok / failed / cancelled   requests (one ask = one request, however many models were tried for it)
//   tries                             actual network tries (a request that needed 3 models = 3 tries)
//   ms, msMax                         time from ask to answer, summed (for the average) and the slowest
//   tokIn, tokOut, tokTries           tokens, summed only over tries where the provider REPORTED them; tokTries says how many that was
//   tokCache                          of tokIn, the tokens the provider reused from its cache at a lower price (Claude; Athlete Profile H1)
//   bad                               tries whose answer could not be read (answer validation failed)
//   mode / model / kind / task        how many requests per kind of job, model, failure kind, and the optional task label
//   lat                               Coaches 4.0: [[task label, ms, ok 0|1], …] the newest 300 finished requests of the day (numbers and the job's name only), so typical / slow / slowest times can be shown
//   byTask                            per task label: { n, fail, ms, tokIn, tokOut, tokN, ctx } (Athlete OS: cost and speed per coach)

const AIUsage = (() => {
  const KEEP = 30, MAX_KEYS = 24, LAT_DAY = 300;   // days kept; most distinct model / task names kept per day
  const load = () => { const u = Store.load('aiUsage', null); return u && u.days ? u : { since: todayKey(), days: {} }; };
  const inc = (o, k, n) => { if(!k) return; if(!(k in o) && Object.keys(o).length >= MAX_KEYS) k = 'other'; o[k] = (o[k] || 0) + (n || 1); };
  const modeOf = tr => tr.search ? 'search' : tr.tier === 'advanced' ? 'advanced' : tr.photo ? 'photo' : 'text';

  // one finished request (the trace AIProvider.run builds). Never throws: usage numbers must not get in the way of an answer.
  function record(tr){
    try{
      const u = load(), d = u.days[todayKey()] || (u.days[todayKey()] = { calls: 0, ok: 0, failed: 0, cancelled: 0, tries: 0, ms: 0, msMax: 0, tokIn: 0, tokOut: 0, tokTries: 0, bad: 0, mode: {}, model: {}, kind: {}, task: {} });
      d.calls++; if(tr.cancelled) d.cancelled++; else if(tr.ok) d.ok++; else { d.failed++; inc(d.kind, tr.kind); }
      d.ms += tr.ms || 0; d.msMax = Math.max(d.msMax, tr.ms || 0); inc(d.mode, modeOf(tr)); inc(d.task, String(tr.task || '').slice(0, 24));
      // Athlete OS: per job (task label = which coach / helper): requests, failures, time, tokens, athlete-context letters, so each specialist can be measured
      const bt = d.byTask || (d.byTask = {}); let tk = String(tr.task || 'other').slice(0, 24); if(!(tk in bt) && Object.keys(bt).length >= MAX_KEYS) tk = 'other';
      const b = bt[tk] || (bt[tk] = { n: 0, fail: 0, ms: 0, tokIn: 0, tokOut: 0, tokN: 0, ctx: 0 });
      if(!tr.cancelled){ const lt = d.lat || (d.lat = []); lt.push([tk, Math.round(tr.ms || 0), tr.ok ? 1 : 0]); if(lt.length > LAT_DAY) lt.splice(0, lt.length - LAT_DAY); }
      b.n++; if(!tr.ok && !tr.cancelled) b.fail++; b.ms += tr.ms || 0; b.ctx += tr.ctx || 0;
      (tr.tries || []).forEach(a => { if(a.usage){ b.tokN++; b.tokIn += a.usage.input || 0; b.tokOut += a.usage.output || 0; } });
      (tr.tries || []).forEach(a => {
        d.tries++; inc(d.model, a.model);
        if(a.usage){ d.tokTries++; d.tokIn += a.usage.input || 0; d.tokOut += a.usage.output || 0; d.tokCache = (d.tokCache || 0) + (a.usage.cacheRead || 0); }
        if(a.valid === false) d.bad++;
        if(!a.ok && !tr.ok && a.kind && a.kind !== tr.kind) inc(d.kind, a.kind);   // earlier tries that failed another way
      });
      Object.keys(u.days).sort().slice(0, -KEEP).forEach(k => delete u.days[k]);
      Store.save('aiUsage', u);
    }catch(e){ console.warn('aiUsage', e); }
  }

  // totals over the last n days (1 = today)
  function sum(n){
    const u = load(), out = { calls: 0, ok: 0, failed: 0, cancelled: 0, tries: 0, ms: 0, tokIn: 0, tokOut: 0, tokTries: 0, tokCache: 0, bad: 0, kind: {}, model: {}, mode: {}, lat: [], perDay: [] };
    for(let i = 0; i < n; i++){ const k = dayKey(i), d = u.days[k]; if(!d) continue;
      ['calls', 'ok', 'failed', 'cancelled', 'tries', 'ms', 'tokIn', 'tokOut', 'tokTries', 'tokCache', 'bad'].forEach(f => { out[f] += d[f] || 0; });
      Object.entries(d.kind || {}).forEach(([a, b]) => { out.kind[a] = (out.kind[a] || 0) + b; });
      Object.entries(d.model || {}).forEach(([a, b]) => { out.model[a] = (out.model[a] || 0) + b; });
      Object.entries(d.mode || {}).forEach(([a, b]) => { out.mode[a] = (out.mode[a] || 0) + b; });
      if(Array.isArray(d.lat)) out.lat.push(...d.lat); out.perDay.push([k, d.calls || 0]); }
    return out;
  }
  function dayKey(back){ const d = new Date(); d.setDate(d.getDate() - back); return todayKeyOf(d); }
  const todayKeyOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const reset = () => Store.save('aiUsage', { since: todayKey(), days: {} });
  // per task over the last n days: { task: { n, fail, ms, tokIn, tokOut, tokN, ctx } }
  function byTask(n){ const u = load(), out = {};
    for(let i = 0; i < n; i++){ const d = u.days[dayKey(i)]; if(!d || !d.byTask) continue;
      Object.entries(d.byTask).forEach(([k, v]) => { const o = out[k] || (out[k] = { n: 0, fail: 0, ms: 0, tokIn: 0, tokOut: 0, tokN: 0, ctx: 0 }); Object.keys(o).forEach(f => { o[f] += v[f] || 0; }); }); }
    return out; }

  // ---- Coaches 4.0: how long answers take (typical = median, slow = 95th percentile), per job, and a plain-text report to send ----
  const pct = (a, p) => { if(!a.length) return null; const x = [...a].sort((m, n) => m - n); return x[Math.min(x.length - 1, Math.ceil(p / 100 * x.length) - 1)]; };
  function latStats(lat){
    const ms = (lat || []).filter(x => x && x[2]).map(x => +x[1]).filter(isFinite);   // answered requests only: a failure's time is its time limit, not an answer time
    if(!ms.length) return null;
    return { n: ms.length, avg: ms.reduce((a, b) => a + b, 0) / ms.length, p50: pct(ms, 50), p95: pct(ms, 95), max: Math.max(...ms), over10: ms.filter(x => x >= 10000).length, over20: ms.filter(x => x >= 20000).length };
  }
  // per job label over the last n days, most requests first
  function jobs(n){
    const bt = byTask(n), by = {}, u = load();
    for(let i = 0; i < n; i++){ const d = u.days[dayKey(i)]; (d && d.lat || []).forEach(x => { (by[x[0]] = by[x[0]] || []).push(x); }); }
    return Object.entries(bt).map(([k, v]) => ({ job: k, n: v.n, fail: v.fail, tokIn: v.tokN ? v.tokIn / v.tokN : null, tokOut: v.tokN ? v.tokOut / v.tokN : null, st: latStats(by[k]) })).sort((a, b) => b.n - a.n);
  }
  const jobName = k => { const key = 'aiuJ_' + k, v = typeof t === 'function' ? t(key) : key; return v && v !== key ? v : k; };
  // The plain-text report (English, on purpose: it is sent to be read, not shown). Numbers only: no messages, no answers, no key.
  function report(){
    const b = sum(7), a = sum(1), st = latStats(b.lat), L = [], sec = ms => ms == null ? '–' : (ms / 1000).toFixed(1) + ' s';
    L.push(`Food Track AI usage report · ${todayKey()} · last 7 days (this phone only)`);
    L.push(`Requests ${b.calls} (failed ${b.failed}, cancelled ${b.cancelled}) · tries per request ${b.calls ? (b.tries / b.calls).toFixed(2) : '–'} · unreadable answers ${b.bad}`);
    L.push(`Time: average ${b.calls ? sec(b.ms / b.calls) : '–'} (all requests) · ${st ? `answered requests: typical ${sec(st.p50)} · slow (95th) ${sec(st.p95)} · slowest ${sec(st.max)} · 10 s or more: ${st.over10} of ${st.n} · 20 s or more: ${st.over20}` : 'typical / slow: not enough data yet'}`);
    L.push(`Tokens in / out ${b.tokIn} / ${b.tokOut} (counted on ${b.tokTries} of ${b.tries} tries)${b.tokTries ? ` · per request about ${Math.round(b.tokIn / b.tokTries)} / ${Math.round(b.tokOut / b.tokTries)}` : ''}${b.tokIn ? ` · reused at a lower price ${Math.round(100 * b.tokCache / b.tokIn)} %` : ''}`);
    L.push(`Daily limit ${cap() || 'none'} · used today ${a.calls} · per day: ${b.perDay.filter(x => x[1]).map(([k, n]) => k.slice(5) + ' ' + n).join(', ') || '–'}`);
    const kinds = Object.entries(b.kind).map(([k, n]) => `${k} ${n}`).join(', '); if(kinds) L.push(`Failures by kind: ${kinds}`);
    L.push(`Models: ${Object.entries(b.model).map(([k, n]) => `${k} ${n}`).join(', ') || '–'} · kinds: ${Object.entries(b.mode).map(([k, n]) => `${k} ${n}`).join(', ') || '–'}`);
    L.push('By job (requests · failed · average / typical / slow (95th) / slowest · tokens in / out per request):');
    jobs(7).forEach(j => L.push(`- ${j.job}: ${j.n} · ${j.fail} · ${j.st ? `${sec(j.st.avg)} / ${sec(j.st.p50)} / ${sec(j.st.p95)} / ${sec(j.st.max)}` : '–'} · ${j.tokIn != null ? Math.round(j.tokIn) + ' / ' + Math.round(j.tokOut) : '–'}`));
    try{ if(typeof FoodCoach !== 'undefined' && FoodCoach.stats){ const fs = FoodCoach.stats(); L.push('Food Coach chat answers, end to end (the last 200 on this phone; path: answers · typical · slow (95th) · AI requests per answer):');
      Object.entries(fs).forEach(([k, v]) => { if(v && v.n) L.push(`- ${k}: ${v.n} · ${sec(v.p50)} · ${sec(v.p95)} · ${v.callsPerAnswer}`); }); } }catch(e){}
    return L.join('\n');
  }

  // ---- Settings › AI › Usage ----
  const nf = n => Number(n).toLocaleString(lang === 'el' ? 'el-GR' : 'en-GB');
  const secs = ms => (ms / 1000).toFixed(1) + ' s';
  function cells(s){
    if(!s.calls) return ['0', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–'];
    const tok = s.tokTries ? `${nf(s.tokIn)} / ${nf(s.tokOut)}` : t('aiuNA'), per = s.tokTries ? `${nf(Math.round(s.tokIn / s.tokTries))} / ${nf(Math.round(s.tokOut / s.tokTries))}` : t('aiuNA'), st = latStats(s.lat);
    return [nf(s.calls), nf(s.failed), (s.tries / s.calls).toFixed(1), secs(s.ms / s.calls), st ? secs(st.p50) : '–', st ? secs(st.p95) : '–', st ? secs(st.max) : '–', st ? `${nf(st.over10)} / ${nf(st.n)}` : '–', tok, per, nf(s.bad)];
  }
  function draw(){
    const el = typeof $ === 'function' && $('aiUsage'); if(!el) return;
    const a = sum(1), b = sum(7), rows = [t('aiuReq'), t('aiuFail'), t('aiuTries'), t('aiuTime'), t('aiuMed'), t('aiuP95'), t('aiuMax'), t('aiuOver10'), t('aiuTok'), t('aiuTokPer'), t('aiuBad')], ca = cells(a), cb = cells(b);
    if(!b.calls){ el.innerHTML = capRow(0) + `<p class="hint">${esc(t('aiuNone'))}</p>`; capWire(el); return; }
    const kinds = Object.entries(b.kind).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${esc(t('aiuK_' + k))} ${nf(n)}`).join(' · ');
    const partial = b.tokTries && b.tokTries < b.tries ? `<p class="hint">${esc(t('aiuTokNote', { a: b.tokTries, b: b.tries }))}</p>` : '';
    el.innerHTML = capRow(a.calls) + `<div class="aiu"><span></span><b>${esc(t('aiuToday'))}</b><b>${esc(t('aiu7'))}</b>`
      + rows.map((r, i) => `<span>${esc(r)}</span><span>${esc(ca[i])}</span><span>${esc(cb[i])}</span>`).join('') + '</div>'
      + (kinds ? `<p class="hint">${esc(t('aiuFailBy'))}: ${kinds}</p>` : '') + partial
      + (b.tokCache ? `<p class="hint">${esc(t('aiuCache', { a: nf(b.tokCache), b: nf(b.tokIn) }))}</p>` : '')
      + `<p class="hint">${esc(t('aiuExplain'))}</p>`
      + (b.lat.length < b.ok ? `<p class="hint">${esc(t('aiuSamples', { a: nf(b.lat.length), b: nf(b.ok) }))}</p>` : '')
      + extra(b);
    capWire(el);
  }
  // by job and the Food Coach chat paths: small 4-column tables
  function extra(b){
    const sec = ms => ms == null ? '–' : secs(ms), tbl = (head, rows) => `<div class="aiuT">${head.map(h => `<b>${esc(h)}</b>`).join('')}${rows.map(r => r.map(c => `<span>${esc(c)}</span>`).join('')).join('')}</div>`;
    let out = '';
    const js = jobs(7).slice(0, 12);
    if(js.length) out += `<p class="hint aiuh">${esc(t('aiuJobs'))}</p>` + tbl([t('aiuJob'), t('aiuReq'), t('aiuMedS'), t('aiuP95S')], js.map(j => [jobName(j.job), nf(j.n) + (j.fail ? ` (${nf(j.fail)} ${t('aiuFailShort')})` : ''), j.st ? sec(j.st.p50) : '–', j.st ? sec(j.st.p95) : '–']));
    try{ const fs = typeof FoodCoach !== 'undefined' && FoodCoach.stats ? FoodCoach.stats() : null, ks = fs ? Object.keys(fs).filter(k => fs[k] && fs[k].n) : [];
      if(ks.length) out += `<p class="hint aiuh">${esc(t('aiuPaths'))}</p>` + tbl([t('aiuPath'), t('aiuAnswers'), t('aiuMedS'), t('aiuP95S')], ks.map(k => { const v = fs[k], nm = t('aiuP_' + k); return [nm !== 'aiuP_' + k ? nm : k, nf(v.n), sec(v.p50), sec(v.p95)]; })); }catch(e){}
    const md = Object.entries(b.model).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, n]) => `${esc(k)} ${nf(n)}`).join(' · '), busy = b.perDay.slice().sort((x, y) => y[1] - x[1])[0];
    if(md) out += `<p class="hint">${esc(t('aiuModels'))}: ${md}</p>`;
    if(busy && busy[1]) out += `<p class="hint">${esc(t('aiuBusy', { d: busy[0].slice(5), n: nf(busy[1]) }))}</p>`;
    return out;
  }
  // ---- Coaches 2.0: a daily cap on AI requests (questions can be bigger now), with a warning near it; storage use of the chat archive ----
  // settings.aiCap: requests per day (0 = no cap); default CAP. AI.ask refuses a request past it (kind 'cap', said in plain words).
  const CAP = 200, CAPS = [0, 100, 200, 400, 800];
  const cap = () => { const s = typeof settings !== 'undefined' && settings ? settings.aiCap : undefined; return s === 0 ? 0 : (+s > 0 ? +s : CAP); };
  const usedToday = () => sum(1).calls;
  function capRow(n){
    const c = cap(), st = typeof AthleteChats !== 'undefined' ? AthleteChats.stats() : null;
    const opts = CAPS.map(v => `<option value="${v}"${v === c ? ' selected' : ''}>${esc(v ? t('aiuCapN', { n: v }) : t('aiuCapOff'))}</option>`).join('');
    return `<label for="aiuCap">${esc(t('aiuCapT'))}</label><select id="aiuCap">${opts}</select><p class="hint">${esc(c ? t('aiuCapUsed', { a: nf(n), b: nf(c) }) : t('aiuCapNone'))}</p>`
      + (st ? `<p class="hint">${esc(t('aiuStore', { d: nf(st.days), kb: nf(Math.ceil(st.bytes / 1024)) }))}</p>` : '');
  }
  function capWire(el){ const s = el.querySelector('#aiuCap'); if(!s) return; s.onchange = () => { if(typeof Phone !== 'undefined') Phone.haptic(); settings.aiCap = +s.value; Store.save('settings', settings); draw(); }; }
  return { record, sum, byTask, jobs, latStats, report, draw, reset, cap, usedToday };
})();

AIProvider.onDone = AIUsage.record;
