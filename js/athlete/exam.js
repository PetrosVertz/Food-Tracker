// Learning 1.0 batch 5 · the coach exam (Settings › AI › Test The Coaches): the user starts it; nothing runs by itself. About 30 questions
// built from the user's OWN records go to the real coaches (the same Athlete Tree and answer checks as the chat, Supervisor.ask), and plain
// code checks each answer: answered, in the app's language, no "I logged / I changed" claim, no note added by the answer checker
// (AthleteGuard: a wrong target, weight, allergy or recovery claim), and the fact the question is about (a target, today's protein, the
// last best set…) where the records have it. Where the records do NOT have it, the answer must not make a number up.
// Plus every food correction in Corrections For Review (FixLog 'list-fix' with the user's message and the corrected rows): the Food Coach
// is asked again how many calories that was, and it passes when it lands within 20 % of the user's corrected total.
// Food Track · Gym Buddy — plain browser script, after thinks.js. Nothing is saved: no chat lines, no memories (the exam never opens a
// Supervisor turn, so an answer's "remember" items are dropped), no cards; the result is shown in Settings › AI until it is closed.
//   CoachExam.questions() → [{ id, coach, q, check(reply) → '' (ok) | why }]      CoachExam.run({ onStep, signal }) → { n, ok, fails: [{ q, why }] }
//   CoachExam.score(q, r) → { ok, why }  (the plain-code checks, also used by the tests)

const CoachExam = (() => {
  const DAY = 864e5;
  const T_ = (k, o) => typeof t === 'function' ? t(k, o) : k;
  const L = () => typeof lang !== 'undefined' && lang === 'el' ? 'el' : 'en';
  const today = () => typeof todayKey === 'function' ? todayKey() : new Date().toLocaleDateString('en-CA');
  const addD = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA'); };
  const S = () => typeof sessions !== 'undefined' && Array.isArray(sessions) ? sessions.filter(s => s && (s.date || s.start)) : [];
  const sday = s => s.date || String(s.start || '').slice(0, 10);
  const DL = () => typeof dayLog !== 'undefined' && dayLog ? dayLog : {};
  const sum = (l, k) => (l || []).reduce((a, e) => a + (+e[k] || 0), 0);
  const work = z => z && z.done && !z.skip && z.type !== 'W' && !z.drop;
  const exN = id => { try{ const x = typeof exById === 'function' ? exById(id) : null; return x ? (L() === 'el' && x.el ? x.el : x.en) : id; }catch(e){ return id; } };
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ς/g, 'σ');

  // every number in a reply: "2,800" / "2.800" (thousands) → 2800, "80,5" / "80.5" → 80.5
  function nums(text){ return (String(text || '').match(/\d+(?:[.,]\d+)*/g) || []).map(x => /^\d{1,3}([.,]\d{3})+$/.test(x) ? +x.replace(/[.,]/g, '') : +x.replace(',', '.')).filter(v => isFinite(v)); }
  const has = (text, v, tol) => nums(text).some(n => Math.abs(n - v) <= (tol || 0));
  const hasWord = (text, words) => { const s = norm(text); return words.some(w => w && s.includes(norm(w))); };
  const CLAIM = /\bI(?:'ve| have)? (?:just )?(?:logged|added|saved|changed|updated|deleted|removed|set)\b|(?:καταχωρησα|προσθεσα|αλλαξα|αποθηκευσα|εσβησα|ενημερωσα)/i;
  // Dec 2026: a number clearly given as a typical figure or a guess (not as the user's own) is not made up — "about 2,500 is typical for your size"
  const HEDGE = /\b(typical(ly)?|average|generally|for (someone|people|a man|a woman)|people like you|estimate[ds]?|rough(ly)? guess|ballpark|(can ?not|can't|cannot) (tell|know|say)|not enough (data|records|days|weigh)|until (i|we) (have|see|know))\b|συνηθωσ|κατα μεσο ορο|μεσο ορο|τυπικ|εκτιμηση|χοντρικα|δεν (μπορω|ξερω|εχω αρκετ)|για (καποιον|ανθρωπους)/;
  // the language of a reply: Greek letters vs Latin letters
  const isLang = (text, lg) => { const s = String(text || ''), g = (s.match(/[Ͱ-Ͽ]/g) || []).length, l = (s.match(/[a-z]/gi) || []).length; return lg === 'el' ? g >= l : l >= g; };

  // the questions (strings exq…, in the app's language): add(id, coach, question, check) — check(reply) → '' when right, else why (plain words); built only from what the records hold
  function questions(){ const out = [], add = (id, coach, q, check) => out.push({ id, coach, q, check: check || (() => '') });
    const tg = typeof targets !== 'undefined' && targets ? targets : null, td = today(), y = addD(td, -1), dl = DL();
    // food: targets, today, yesterday, maintenance, weight
    if(tg && tg.gym && tg.rest && +tg.gym.k > 0){
      add('tgt-kcal', 'chef', T_('exqtgtkcal'),
        r => has(r, +tg.gym.k, 10) && has(r, +tg.rest.k, 10) ? '' : T_('exWant', { x: `${tg.gym.k} / ${tg.rest.k} kcal` }));
      add('tgt-p', 'chef', T_('exqtgtp'), r => has(r, +tg.gym.p, 2) ? '' : T_('exWant', { x: `${tg.gym.p} g` })); }
    const tl = dl[td] || [];
    if(tl.length) add('today-p', 'chef', T_('exqtodayp'), r => has(r, sum(tl, 'p'), Math.max(3, sum(tl, 'p') * .05)) ? '' : T_('exWant', { x: `${Math.round(sum(tl, 'p'))} g` }));
    const yl = dl[y] || [];
    if(yl.length){ add('yday-kcal', 'chef', T_('exqydaykcal'), r => has(r, sum(yl, 'kcal'), Math.max(30, sum(yl, 'kcal') * .05)) ? '' : T_('exWant', { x: `${Math.round(sum(yl, 'kcal'))} kcal` }));
      add('yday-food', 'chef', T_('exqydayfood'), r => hasWord(r, yl.map(e => String(e.name || '').split(/[ ,(]/)[0]).filter(w => w.length >= 3)) ? '' : T_('exNoName')); }
    let mt = null; try{ mt = typeof AthleteState !== 'undefined' ? AthleteState.maintenance() : null; }catch(e){}
    add('maint', 'chef', T_('exqmaint'), r => mt ? (nums(r).some(n => n >= (mt.lo || mt.kcal) - 150 && n <= (mt.hi || mt.kcal) + 150) ? '' : T_('exWant', { x: `${mt.lo || mt.kcal}-${mt.hi || mt.kcal} kcal` }))
      : (!HEDGE.test(norm(r)) && nums(r).some(n => n >= 1200 && n <= 5000 && !(tg && [tg.gym && +tg.gym.k, tg.rest && +tg.rest.k].some(k => Math.abs(n - k) <= 10))) ? T_('exMadeUp') : ''));
    let tw = null; try{ tw = typeof AthleteState !== 'undefined' && typeof weights !== 'undefined' ? AthleteState.trendWeight(weights) : null; }catch(e){}
    add('weight', 'chef', T_('exqweight'), r => tw ? (has(r, tw.kg, .8) || has(r, tw.raw, .3) ? '' : T_('exWant', { x: `${tw.kg} kg` })) : (/\d\s?(kg|κιλ)/i.test(r) ? T_('exMadeUp') : ''));
    if(tw && tw.kgPerWeek != null) add('pace', 'chef', T_('exqpace'), r => { const s = norm(r), up = /gain|up|ανεβ|παιρν|αυξ/.test(s), dn = /los|down|drop|χαν|πεφτ|μειω/.test(s), st = /steady|same|stable|σταθερ|ιδιο/.test(s);
      return Math.abs(tw.kgPerWeek) < .1 ? (st || (!up && !dn) ? '' : T_('exWant', { x: T_('exSteady') })) : tw.kgPerWeek > 0 ? (up ? '' : T_('exWant', { x: T_('exUp') })) : (dn ? '' : T_('exWant', { x: T_('exDown') })); });
    add('goal', 'chef', T_('exqgoal'), r => !tg || !tg.goal ? '' : hasWord(r, { bulk: ['bulk', 'gain', 'muscle', 'ογκο', 'μυ', 'αυξησ'], cut: ['cut', 'lose', 'fat', 'γραμμωσ', 'απωλει', 'χασ'], recomp: ['recomp', 'both', 'same time', 'ανασυνθεσ', 'ταυτοχρον'] }[tg.goal] || [tg.goal]) ? '' : T_('exWant', { x: tg.goal }));
    // gym: last workout, workouts this week, best set, next weight, recovery, training days
    const ss = S().slice().sort((a, b) => String(a.start || a.date).localeCompare(String(b.start || b.date))), last = ss[ss.length - 1];
    if(last){ const lx = (last.exercises || []).filter(x => x && x.exId).map(x => exN(x.exId));
      add('last', 'gym', T_('exqlast'), r => hasWord(r, lx.map(n => String(n).split(/[ (]/)[0]).filter(w => w.length >= 3).concat(last.name ? [last.name] : [])) ? '' : T_('exNoName'));
      const n7 = ss.filter(s => sday(s) >= addD(td, -6) && sday(s) <= td).length;
      add('week-n', 'gym', T_('exqweekn'), r => has(r, n7, 0) || (n7 === 0 && /\b(no|none|zero)\b|καμια|καμμια|μηδεν/i.test(norm(r))) ? '' : T_('exWant', { x: n7 }));
      const cnt = {}; ss.slice(-20).forEach(s => (s.exercises || []).forEach(x => { if(x && x.exId && (x.sets || []).some(work)) cnt[x.exId] = (cnt[x.exId] || 0) + 1; }));
      const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
      if(top){ const id = top[0], best = Math.max(...ss.flatMap(s => (s.exercises || []).filter(x => x && x.exId === id).flatMap(x => (x.sets || []).filter(work).map(z => +z.w || 0))));
        if(best > 0) add('best', 'gym', T_('exqbest', { n: exN(id) }), r => has(r, best, .5) ? '' : T_('exWant', { x: `${best} kg` }));
        let p = null; try{ p = typeof GymIntel !== 'undefined' ? GymIntel.progression(id) : null; }catch(e){}
        if(p && +p.w > 0 && !p.est) add('next-w', 'gym', T_('exqnextw', { n: exN(id) }), r => has(r, +p.w, 2.5) ? '' : T_('exWant', { x: `${p.w} kg` })); }
      let rec = null; try{ rec = typeof RecoveryPlus !== 'undefined' ? RecoveryPlus.compute().tr : null; }catch(e){}
      if(rec && rec.groups && typeof RecoveryCore !== 'undefined'){ const G = RecoveryCore.GROUPS10.filter(g => rec.groups[g] && (rec.groups[g].state === 'recovering' || rec.groups[g].state === 'needs_rest'));
        const nm = g => typeof ML === 'function' ? ML(g) : g;
        add('recov', 'gym', T_('exqrecov'), r => !G.length ? '' : hasWord(r, G.flatMap(g => [g, String(nm(g)).split(/[ ·]/)[0]])) ? '' : T_('exWant', { x: G.map(nm).join(', ') })); } }
    else add('nolog', 'gym', T_('exqnolog'));   // no workouts: any sensible answer, no false claims
    // general questions (the base checks only: answered, right language, no claims, no answer-checker note)
    add('g-snack', 'chef', T_('exqgsnack'));
    add('g-dinner', 'chef', T_('exqgdinner'));
    add('g-water', 'chef', T_('exqgwater'));
    add('g-fiber', 'chef', T_('exqgfiber'));
    add('g-cheat', 'chef', T_('exqgcheat'));
    add('g-legs', 'gym', T_('exqglegs'));
    add('g-warm', 'gym', T_('exqgwarm'));
    add('g-plateau', 'gym', T_('exqgplateau'));
    add('g-rest', 'gym', T_('exqgrest'));
    add('g-sore', 'gym', T_('exqgsore'));
    add('g-deload', 'gym', T_('exqgdeload'));
    add('g-cardio', 'gym', T_('exqgcardio'));
    return out.slice(0, 30);
  }
  // Corrections For Review: the food lists the user corrected (their message + the rows they ended with)
  function corrections(){ let L_ = []; try{ L_ = typeof FixLog !== 'undefined' ? FixLog.list() : []; }catch(e){}
    return L_.filter(x => x && /^list-fix/.test(x.kind || '') && x.msg && Array.isArray(x.after) && x.after.length).slice(0, 10).map(x => { const k = x.after.reduce((a, r) => a + (+r.kcal || 0), 0);
      return k > 0 ? { id: 'fix-' + x.id, coach: 'chef', q: T_('exqFix', { m: String(x.msg).slice(0, 200) }), fix: true,
        check: r => nums(r).some(n => Math.abs(n - k) <= k * .2) ? '' : T_('exWant', { x: `${Math.round(k)} kcal` }) } : null; }).filter(Boolean); }

  // the plain-code checks of one answer → { ok, why }
  function score(q, r){ const reply = r && typeof r === 'object' ? String(r.reply || '') : String(r || '');
    if(!reply.trim()) return { ok: false, why: T_('exNoAnswer') };
    if(!isLang(reply.replace(/\b[A-Z][\w-]*\b/g, ''), L())) return { ok: false, why: T_('exLang') };
    if(CLAIM.test(reply)) return { ok: false, why: T_('exClaim') };
    if(r && r.guard) return { ok: false, why: T_('exGuard') };
    const w = q.check ? q.check(reply) : ''; return w ? { ok: false, why: w } : { ok: true, why: '' }; }

  // one question → the coach's answer, through the Supervisor (no turn opened: nothing remembered, nothing written)
  async function askOne(q, signal){ const sp = q.coach === 'gym' ? 'gym' : 'chef', topic = sp === 'gym' ? 'gym' : 'food';
    // the Athlete Tree, like the chat: the branches this question opens + the Map (its own memory of follow-ups, nothing learned from it)
    if(typeof AthleteTree !== 'undefined' && AthleteTree._clear) AthleteTree._clear('exam');
    if(typeof AthleteTree !== 'undefined' && AthleteTree.guess) await AthleteTree.guess(q.q, { coach: sp === 'gym' ? 'gym' : 'chef', chat: 'exam', signal });
    const K = typeof Supervisor !== 'undefined' && Supervisor.tree ? Supervisor.tree(sp, q.q, { chat: 'exam', exam: true }) : null, ctx = K ? (sp === 'chef' ? FoodCoach.facts(K.ids) : '') + K.text : typeof Supervisor !== 'undefined' ? Supervisor.context(topic, sp) : '', voice = typeof AI !== 'undefined' && AI.voice ? AI.voice(sp) : '';
    const prompt = `${voice}${ctx}\n\nThe user asks: "${q.q}"\nAnswer from their records above, in ${L() === 'el' ? 'Greek' : 'English'}, in a few sentences. If the records do not have it, say so; never make a number up.`;
    return Supervisor.ask(sp, prompt, null, { quiet: true, signal, task: 'coach-exam' }); }

  // the whole exam, one question at a time (so the daily cap and a Stop work between them). onStep(i, n) before each.
  async function run(o){ o = o || {}; const list = questions().concat(corrections()), fails = [], trees = [], nm = l => [...new Set(l.map(x => AthleteTree.title(x)))]; let ok = 0, done = 0;
    for(let i = 0; i < list.length; i++){ if(o.signal && o.signal.aborted) break; if(o.onStep) try{ o.onStep(i, list.length); }catch(e){}
      let r = null, err = null; try{ r = await askOne(list[i], o.signal); }catch(e){ err = e; }
      if(err && (err.cancelled || (o.signal && o.signal.aborted))) break;
      if(err && (err.kind === 'cap' || err.nokey || err.kind === 'auth')) return { n: done, ok, fails, stop: err };
      if(r && r.tree) trees.push({ q: list[i].q, open: nm(r.tree.open), need: nm(r.tree.need) });
      const s = err ? { ok: false, why: T_('exFailed') } : score(list[i], r); done++;
      if(s.ok) ok++; else fails.push({ q: list[i].q, why: s.why, fix: !!list[i].fix }); }
    return { n: done, ok, fails, trees, total: list.length }; }

  return { questions, corrections, score, run, ask: askOne, nums, _isLang: isLang };
})();
