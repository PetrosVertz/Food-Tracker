// Athlete OS · memory: what the user TOLD the app about themselves, kept so every coach can use it later.
// Coaches 2.0 (D20, supersedes D8): v2. The coach (AI) now decides what is key and returns it as "remember" items; accept() below checks
// each one (kind, length, no instructions / markup) and keeps it with the date said, the coach and the message it came from. Kinds:
// profile (forever), injury (open until the user says it healed), context (expires), preference (e.g. analysis depth). Contradictions
// are returned as conflicts for the coach to ask about, never overwritten silently. In backups now (Backup.plan: yours win).
// The fixed word RULES below stay as the OFFLINE fallback only (no AI answer for that message).
// Food Track · Gym Buddy — plain browser script. Saved through Store as 'athleteMem' (this device only, never in backups or sync,
// like 'aiKnow'). No AI call is made here, and no AI guess is ever stored: a note comes only from the user's own typed chat message,
// matched by the fixed rules in RULES below (English + Greek). Everything else the coaches know is read live from the app's records.
//
// Three kinds of memory (contract, v1):
//   profile   stable: "I don't eat mushrooms", "remember I train in the mornings"            kept until the user deletes it
//   context   temporary: "my shoulder hurts", "I'm travelling this week"                      expires (until), then is gone for good
//   learned   validated patterns the app already owns elsewhere: Food Coach portion corrections live in 'foodFix' (today.js) and the
//             daily patterns in 'aiKnow' (know.js). They are NOT copied here; AthleteState reads them where they live.
// Item  { id, kind: 'profile' | 'context', topic: 'food' | 'gym' | 'all', text, key, src: 'user', conf: 1, at, until: ms | null, n }
//   key   what the note is about ('food:mushrooms', 'pain:shoulder', 'routine:train'). A newer note with the same key REPLACES the older
//         one (the user's latest word wins); a "fine again" / "I eat it again" message removes it.
// Ledger (decision history, no text): { at, sp, act: 'apply' | 'undo' | 'dismiss', i } — which coach card actions were taken or undone.
// The user can see and delete every note (Settings › AI › What AI Knows); Reset What AI Knows clears all of it.

const AthleteMemory = (() => {
  const NAME = 'athleteMem', MAX = 300, LEDGER_MAX = 200, TEXT_MAX = 160, DAY = 864e5;
  const KINDS = ['profile', 'context', 'injury', 'preference', 'reported'];   // reported (step 2): how a muscle / the body FEELS today, next to the RECOVERY+ estimate
  const nm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ς/g, 'σ').replace(/\s+/g, ' ').trim();
  let mem = null, ver = 0;

  function load(){
    if(mem) return mem;
    const m = Store.load(NAME, null);
    // v1 (before Coaches 2.0) loads unchanged and is read as v2: every v1 note is already a valid v2 item (kind profile / context, at = when said)
    mem = m && Array.isArray(m.items) ? { v: 2, items: m.items.filter(ok), ledger: Array.isArray(m.ledger) ? m.ledger : [] } : { v: 2, items: [], ledger: [] };
    return mem;
  }
  const ok = x => x && typeof x === 'object' && typeof x.text === 'string' && x.text && KINDS.includes(x.kind);
  function save(){ ver++; return Store.save(NAME, mem); }
  // in force: not expired, and an injury only while it is open (a healed injury stays in the history, dated, but is no longer "now")
  const live = (x, now) => (!x.until || x.until > now) && !(x.kind === 'injury' && x.open === false);
  // expired temporary notes are removed for good (a temporary note must never turn into a lasting one)
  function prune(now){ const m = load(), before = m.items.length; now = now || Date.now(); m.items = m.items.filter(x => !x.until || x.until > now); if(m.items.length !== before) save(); return m; }

  // ---- safety: what may be stored and how it is shown to the AI ----
  // a note that tries to steer the AI ("ignore your rules", markup, code) is refused: notes are facts about the user, not instructions
  const INJECT = /\b(ignore|disregard|forget (all|your|the|previous)|system prompt|instruction|you are now|act as|pretend|jailbreak|developer mode|override|reveal|api key)\b|αγνοησε|οδηγιε|<\/?[a-z][^>]*>|```|\{|\}|https?:\/\//i;
  const clean = s => String(s || '').replace(/["“”«»`\\]/g, '').replace(/\s+/g, ' ').trim().replace(/[.,;:!\s]+$/, '').slice(0, TEXT_MAX);
  const safe = s => !!s && s.length >= 3 && !INJECT.test(s) && !INJECT.test(nm(s));

  // ---- the rules: one sentence of the user's message → a note, a removal, or nothing ----
  // obj: the thing the note is about, from the match (used for the key); kind / topic / days (context lifetime) per rule.
  const W = '([\\p{L}\\p{N} \\-]{2,40}?)';   // a short object ("my left shoulder", "mushrooms")
  const END = '(?:\\s+(?:any ?more|anymore|now|again|πια|πλεον|ξανα))?\\s*$';
  const R = (src, f) => new RegExp(src, 'iu');
  const RULES = [
    // corrections first: "my shoulder is fine now" removes the pain note; "I eat mushrooms again" removes the food note
    { re: R(`\\bmy ${W} (?:is|are|feels?) (?:fine|ok|okay|better|healed|good)\\b`), drop: 'pain' },
    { re: R(`\\bmy ${W} (?:doesn'?t|don'?t|does not|do not|no longer) hurts?\\b`), drop: 'pain' },
    { re: R(`(?:^|[\\s,])δεν (?:με )?πονα(?:ει|νε)? πια (?:ο |η |το |οι |τα )?${W}${END}`), drop: 'pain' },
    { re: R(`\\bi (?:eat|do eat|can eat) ${W} (?:again|now)\\b`), drop: 'food' },
    { re: R(`(?:^|[\\s,])τρωω (?:ξανα|πλεον) ${W}${END}`), drop: 'food' },
    // remember that … (explicit)
    { re: R('^(?:please )?(?:remember|note|keep in mind)(?: that)? (.{3,})$'), kind: 'auto', key: 'note' },
    { re: R('^(?:να )?(?:θυμ(?:ησου|ασαι)|σημειωσε)(?: οτι)? (.{3,})$'), kind: 'auto', key: 'note' },
    // food: restrictions and dislikes (stable)
    { re: R(`\\bi (?:don'?t|do not|never|can'?t|cannot|won'?t) eat ${W}${END}`), kind: 'profile', topic: 'food', key: 'food' },
    { re: R(`\\bi (?:hate|dislike|can'?t stand|don'?t like|do not like) ${W}${END}`), kind: 'profile', topic: 'food', key: 'food' },
    { re: R("\\bi(?:'m| am) (vegan|vegetarian|pescatarian|lactose intolerant|gluten intolerant|allergic to [\\p{L} ]{2,30})\\b"), kind: 'profile', topic: 'food', key: 'diet' },
    { re: R(`(?:^|[\\s,])δεν (?:τρωω|μου αρεσει|μου αρεσουν) ${W}${END}`), kind: 'profile', topic: 'food', key: 'food' },
    { re: R('(?:^|[\\s,])ειμαι (χορτοφαγοσ|vegan|βιγκαν|αλλεργικοσ σε [\\p{L} ]{2,30}|αλλεργικη σε [\\p{L} ]{2,30})'), kind: 'profile', topic: 'food', key: 'diet' },
    // body: pain and injury (temporary: a week)
    { re: R(`\\bmy ${W} (?:hurts?|(?:is|are|feels?) (?:sore|injured|painful|tweaked|stiff)|aches?|is killing me)\\b`), kind: 'context', topic: 'gym', key: 'pain', days: 7 },
    { re: R(`\\bi (?:hurt|injured|tweaked|pulled|strained) my ${W}${END}`), kind: 'context', topic: 'gym', key: 'pain', days: 7 },
    { re: R(`(?:^|[\\s,])(?:με )?πονα(?:ει|νε) (?:ο |η |το |οι |τα )?${W}${END}`), kind: 'context', topic: 'gym', key: 'pain', days: 7 },
    { re: R(`(?:^|[\\s,])τραυματισα (?:τον |την |το )?${W}${END}`), kind: 'context', topic: 'gym', key: 'pain', days: 7 },
    // schedule: away / sick / no gym (temporary)
    { re: R("\\bi(?:'m| am| will be)? ?(?:travell?ing|away|on holiday|on vacation|sick|ill)\\b"), kind: 'context', topic: 'all', key: 'away', days: 7, whole: true },
    { re: R("\\bi (?:can'?t|cannot|won'?t|will not) (?:train|work ?out|go to the gym|lift)\\b"), kind: 'context', topic: 'gym', key: 'away', days: 7, whole: true },
    { re: R('(?:^|[\\s,])(?:ειμαι|θα ειμαι) (?:αρρωστοσ|αρρωστη|(?:σε )?ταξιδι|(?:σε )?διακοπεσ)'), kind: 'context', topic: 'all', key: 'away', days: 7, whole: true },
    { re: R('(?:^|[\\s,])δεν (?:μπορω να|θα) (?:προπονηθω|γυμναστω|παω γυμναστηριο)'), kind: 'context', topic: 'gym', key: 'away', days: 7, whole: true },
    // routines (stable; the newest one wins)
    { re: R('\\bi (?:usually |always |only |prefer to )?(?:train|work out|lift|go to the gym) (?:in the |at |on )(.{3,40})$'), kind: 'profile', topic: 'gym', key: 'routine:train', whole: true },
    { re: R('(?:^|[\\s,])γυμναζομαι (?:συνηθωσ |παντα |μονο )?(?:το |τα |τισ |στισ |στο )(.{3,40})$'), kind: 'profile', topic: 'gym', key: 'routine:train', whole: true },
    { re: R('\\bi (?:usually |always )?(?:eat|have) (breakfast|lunch|dinner) (?:at|around) (.{2,20})$'), kind: 'profile', topic: 'food', key: 'routine:meal', whole: true },
  ];
  const GYM = /\b(train|workout|gym|lift|squat|bench|deadlift|sets?|reps|muscle|cardio|run)\w*|γυμναστ|γυμναζ|προπον|σετ|επαναληψ/iu;
  const FOOD = /\b(eat|food|meal|breakfast|lunch|dinner|snack|protein|calorie|kcal|carb|diet|drink)\w*|τρω|φαγητ|γευμα|πρωινο|μεσημεριανο|βραδινο|πρωτειν|θερμιδ|διατροφ/iu;
  const TEMP = /\b(today|tonight|tomorrow|this week|next week|this weekend|for now|until|till|these days)\b|σημερα|αυριο|αυτη την εβδομαδα|αυτεσ τισ μερεσ|μεχρι/iu;
  const lifeOf = s => /\b(today|tonight)\b|σημερα|αποψε/iu.test(s) ? 1 : /\btomorrow\b|αυριο/iu.test(s) ? 2 : /\bweekend\b|σαββατοκυριακο/iu.test(s) ? 4 : 7;
  const keyOf = (base, obj) => base.includes(':') ? base : base + ':' + nm(obj).replace(/^(my|the|a|an|ο|η|το|οι|τα|τον|την) /, '').replace(/^(left|right|αριστεροσ|αριστερη|αριστερο|δεξιοσ|δεξια|δεξι) /, '').replace(/ (μου|of mine)$/, '').slice(0, 30);

  // one message → [{ add: item } | { drop: key }]. Questions are skipped (only statements are remembered).
  function parse(text, now){
    now = now || Date.now();
    const out = [], sents = String(text || '').split(/(?<=[.!;\n])\s+|\n/).map(s => s.trim()).filter(Boolean);
    for(const raw of sents){
      if(/[?;]\s*$/.test(raw) && !/^(remember|θυμ)/i.test(nm(raw))) continue;   // a question (Greek uses ;)
      const s = nm(raw).replace(/[.!;?,\s]+$/, '');
      for(const r of RULES){
        const m = s.match(r.re); if(!m) continue;
        if(r.drop){ out.push({ drop: keyOf(r.drop, m[1]) }); break; }
        const obj = m[1] || '', textOut = clean(r.key === 'note' ? raw.replace(/^\s*(please\s+)?(remember|note|keep in mind)(\s+that)?\s+/i, '').replace(/^\s*(να\s+)?(θυμ[ήη]σου|θυμάσαι|σημείωσε)(\s+[όο]τι)?\s+/i, '') : raw);
        if(!safe(textOut) || !safe(obj || textOut)) break;
        let kind = r.kind, topic = r.topic || 'all', days = r.days || 0, base = r.key;
        if(base === 'food' && GYM.test(obj) && !FOOD.test(obj)){ topic = 'gym'; base = 'pref'; }   // "I don't like squats" is a training preference
        if(kind === 'auto'){ kind = TEMP.test(s) ? 'context' : 'profile'; topic = GYM.test(s) ? 'gym' : FOOD.test(s) ? 'food' : 'all'; days = kind === 'context' ? lifeOf(s) : 0; }
        else if(kind === 'context' && TEMP.test(s) && base !== 'pain') days = Math.min(days, lifeOf(s));   // pain is kept its week even if it started "today"
        const key = base === 'note' ? 'note:' + nm(textOut).slice(0, 40) : keyOf(base, obj);
        out.push({ add: { kind, topic, text: textOut, key, src: 'user', conf: 1, at: now, until: kind === 'context' ? now + days * DAY : null } });
        break;   // one note per sentence
      }
    }
    return out;
  }


  // ---- Coaches 2.0 (D20): memories the AI decided are key, checked by plain code ----
  // accept(list, sp, ref, now): list = the answer's "remember" array. Each entry { kind, topic, key, text, days?, replace?, healed?, forget? }.
  //   kind profile (kept until deleted) | injury (open until the user says it healed) | context (expires: days, default 7, max 60) | preference
  //   text  what the USER said about themselves, short (the same safety check as the word rules: no instructions, markup, code or links)
  //   key   what it is about ('allergy:peanuts', 'injury:left shoulder', 'pref:analysis'); a newer DIFFERENT text with the same key is a
  //         contradiction: it is stored only with replace: true (the coach asked and the user confirmed), else it is returned as a conflict
  //   healed: true closes an open injury (kept, dated, no longer in force); forget: true deletes the memory with that key
  // ref = { mid, day } the message it came from, so a coach can quote it back ("On 3 Nov you said …").
  // Returns { added, dropped, closed, conflicts, refused }.
  const keyClean = k => nm(k).replace(/[^\p{L}\p{N}: _-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 50);
  function accept(list, sp, ref, now){
    now = now || Date.now(); ref = ref || {};
    const out = { added: [], dropped: [], closed: [], conflicts: [], refused: [] };
    if(!Array.isArray(list) || !list.length) return out;
    const m = prune(now);
    list.slice(0, 6).forEach(r => {
      if(!r || typeof r !== 'object'){ out.refused.push(r); return; }
      const key = keyClean(r.key || ''), i = key ? m.items.findIndex(x => x.key === key) : -1;
      if(r.forget === true){ if(i > -1) out.dropped.push(...m.items.splice(i, 1)); return; }
      if(r.healed === true){ const x = i > -1 ? m.items[i] : null; if(x && x.kind === 'injury' && x.open !== false){ x.open = false; x.closedAt = now; x.closedRef = ref.mid || null; out.closed.push(x); } else if(x && x.kind === 'context'){ out.dropped.push(...m.items.splice(i, 1)); } return; }
      const kind = KINDS.includes(r.kind) ? r.kind : null, text = clean(r.text);
      if(!kind || !key || key.length < 2 || !safe(text)){ out.refused.push(r); return; }
      const topic = ['food', 'gym', 'all'].includes(r.topic) ? r.topic : 'all';
      if(i > -1){ const was = m.items[i];
        if(nm(was.text) === nm(text)){ was.n = (was.n || 1) + 1; was.last = now; if(kind === 'injury' && was.open === false){ was.open = true; delete was.closedAt; } save(); return; }   // said again: more confident
        if(r.replace !== true){ out.conflicts.push({ was, now: text }); return; }   // a contradiction: the coach asks first, never a silent overwrite
        out.dropped.push(...m.items.splice(i, 1)); }
      const days = Math.max(1, Math.min(60, Math.round(+r.days) || (kind === 'reported' ? 3 : 7)));
      const it = { id: Store.newId ? Store.newId() : now.toString(36) + Math.random().toString(36).slice(2, 7), kind, topic, key, text, src: 'ai', sp: String(sp || '').slice(0, 12), at: now, day: dayOf(now),
        mid: ref.mid ? String(ref.mid).slice(0, 24) : null, n: 1, conf: 1,
        ...(kind === 'reported' && isFinite(+r.score) && /^[a-z_]{2,20}$/.test(r.group || '') ? { score: Math.max(0, Math.min(10, Math.round(+r.score))), group: r.group } : {}), until: kind === 'context' || kind === 'reported' ? now + days * DAY : null, ...(kind === 'injury' ? { open: true } : {}) };
      m.items.push(it); out.added.push(it);
    });
    if(out.added.length || out.dropped.length || out.closed.length){ trim(m); save(); }
    return out;
  }
  const dayOf = ms => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  // over MAX: expired / healed first, then the oldest temporary note, then the oldest preference; profile notes and open injuries go last
  function trim(m){ const rank = x => x.kind === 'injury' && x.open === false ? 0 : x.kind === 'context' || x.kind === 'reported' ? 1 : x.kind === 'preference' ? 2 : 3;
    while(m.items.length > MAX){ let j = 0; m.items.forEach((x, k) => { const a = m.items[j]; if(rank(x) < rank(a) || (rank(x) === rank(a) && x.at < a.at)) j = k; }); m.items.splice(j, 1); } }
  // every memory (in force or not) matching words, newest first, for the memories() tool and Settings
  function search(q, n){ const w = nm(q).split(' ').filter(x => x.length > 2);
    return load().items.filter(x => !w.length || w.some(y => nm(x.text + ' ' + x.key).includes(y))).sort((a, b) => b.at - a.at).slice(0, n || 20); }
  const all = () => load().items.slice();

  // ---- public ----
  // observe(text, specialist): the user's chat message. Returns { added: [items], dropped: [items] } (both may be empty).
  function observe(text, sp, now){
    now = now || Date.now(); const m = prune(now), added = [], dropped = [];
    parse(text, now).forEach(op => {
      const key = op.drop || op.add.key, i = m.items.findIndex(x => x.key === key);
      if(op.drop){ if(i > -1) dropped.push(...m.items.splice(i, 1)); return; }
      const it = op.add;
      if(i > -1){ const was = m.items[i]; if(nm(was.text) === nm(it.text)){ was.n = (was.n || 1) + 1; was.at = now; if(it.until) was.until = it.until; return; }
        dropped.push(...m.items.splice(i, 1)); }   // the user's newer word replaces the older note
      it.id = (Store.newId ? Store.newId() : now.toString(36) + Math.random().toString(36).slice(2, 7)); it.n = 1; it.sp = sp || '';
      m.items.push(it); added.push(it);
    });
    if(added.length || dropped.length){ added.forEach(x => { x.day = dayOf(x.at); }); trim(m); save(); }
    return { added, dropped };
  }
  // the notes in force now; topic 'food' | 'gym' also includes 'all'
  function list(topic, now){ now = now || Date.now();
    const order = { injury: 0, reported: 1, profile: 2, preference: 3, context: 4 };
    return load().items.filter(x => live(x, now) && (!topic || x.topic === topic || x.topic === 'all')).sort((a, b) => (order[a.kind] - order[b.kind]) || b.at - a.at); }
  // Coaches 3.0 C1: open topics to pick up — an open injury or a temporary note ("a hard week", travel) said on an EARLIER day, for that
  // coach's topic; each one at most every 3 days (x.fu = the day it was last handed to a coach), 2 at a time
  function followUps(topic, now){ now = now || Date.now(); const td = dayOf(now), cut = dayOf(now - 3 * DAY);
    return list(topic, now).filter(x => (x.kind === 'injury' || x.kind === 'context') && !/^mood:/.test(x.key || '') && x.at && dayOf(x.at) < td && !(typeof x.fu === 'string' && x.fu > cut)).slice(0, 2); }
  function followed(ids, now){ const d = dayOf(now || Date.now()), m = load(); let n = 0; m.items.forEach(x => { if(ids.includes(x.id)){ x.fu = d; n++; } }); if(n) save(); return n; }
  function remove(id){ const m = load(), i = m.items.findIndex(x => x.id === id); if(i < 0) return null; const [g] = m.items.splice(i, 1); save(); return g; }
  function restore(items){ const m = load(); [].concat(items || []).forEach(it => { if(ok(it) && !m.items.some(x => x.id === it.id)){ const j = m.items.findIndex(x => x.key === it.key); if(j > -1) m.items.splice(j, 1); m.items.push(it); } }); save(); }
  function edit(id, text){ const m = load(), x = m.items.find(y => y.id === id), c = clean(text); if(!x || !safe(c)) return false; x.text = c; x.at = Date.now(); save(); return true; }
  function clear(){ mem = { v: 2, items: [], ledger: [] }; save(); ['food', 'gym'].forEach(c => { try{ if(Store.big) Store.big.del(ANS_KEY(c)); }catch(e){} }); }

  // ---- Coaches 3.0 A8 (owner, 2026-12-08: "a smart memory of past answers", not a second AI) ----
  // Every coach answer the AI marks as general (the same advice on any day: no numbers from today's log, no running workout) is kept on
  // this phone with the question that got it. It answers again (a) when the AI can't — offline, no key, it failed — from the closest past
  // question, and (b) online, only for a clear QUESTION that matches a past one almost word for word, saving the request. Either way it is
  // labelled "From Memory" with Ask The Coach (a fresh answer; the old one is then dropped). Never kept or reused: questions about today /
  // now / what is left (live data), and any answer that names one of the user's allergies or avoided foods (checked again on every reuse).
  // Large store `ans:<food|gym>` = [{ id, w (folded key words), q, reply, lang, at, uses }] (300 each, newest first; not in backups: it is
  // rebuilt by use). Reset What AI Knows clears it.
  const ANS_KEY = c => 'ans:' + (c === 'gym' ? 'gym' : 'food'), ANS_MAX = 300, ANS_AGE = 120 * DAY;
  const ANS_STOP = new Set('a an the and or but of to in on for at by with is are was were be am do does did i me my you your it its this that these those what how why when which who can could should would will shall may might much many any some more most very so just about from as if than then there here please hey hi ok και η ο το τα οι τη την του της των με σε για απο να θα ειναι ειμαι εχω μου σου μας τι πως γιατι ποτε ποιο ποια ποιος ποσο ποσα πολυ λιγο αυτο αυτα εγω εσυ μπορω πρεπει'.split(' '));
  const ANS_LIVE = /(?<![\p{L}\p{N}])(today|tonight|now|left|remaining|so far|yesterday|this (workout|session|week|morning|evening)|next set|my (log|diary|plan)|σημερα|αποψε|τωρα|μενουν|απομενουν|χθεσ|μεχρι τωρα)(?![\p{L}\p{N}])/u;
  const fold = w => typeof Search !== 'undefined' && Search.fold ? Search.fold(w) : w;
  const ansWords = s => [...new Set(nm(s).replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter(w => w.length > 1 && !ANS_STOP.has(w)).map(fold))];
  const jac = (a, b) => { if(!a.length || !b.length) return 0; const B = new Set(b); let n = 0; a.forEach(w => { if(B.has(w)) n++; }); return n / (a.length + b.length - n); };
  // the user's allergies and avoided foods, in both languages, as plain words (a reused answer naming one is never shown)
  function ansAvoid(){ try{ const fp = (typeof profile !== 'undefined' && profile && profile.foodPrefs) || {}, out = [];
      [...(fp.allergies || []).map(k => 'fpA_' + k), ...(fp.avoid || []).map(k => 'fpD_' + k)].forEach(k => { if(typeof S !== 'undefined' && S[k]) S[k].forEach(x => out.push(x)); else if(typeof t === 'function') out.push(t(k)); });
      String((fp.allergyText || '') + ',' + (fp.avoidText || '')).split(/[,;\n]/).forEach(x => out.push(x));
      return out.map(nm).filter(x => x.length > 2); }catch(e){ return []; } }
  const ansOk = reply => { const r = nm(reply); return !ansAvoid().some(w => r.includes(w)); };
  const isQuestion = s => /[?;;]\s*$/.test(String(s || '').trim()) || /^(what|how|why|when|which|who|should|can|could|is|are|does|do|will|would|τι|πως|γιατι|ποτε|ποιο|ποια|ποιος|ποσο|ποσα|πρεπει|μπορω|ειναι|αξιζει|καλο)(?![\p{L}\p{N}])/u.test(nm(s));
  function ansList(c){ const l = Store.big ? Store.big.get(ANS_KEY(c)) : null; return Array.isArray(l) ? l : []; }
  function ansAdd(c, q, reply, lang){
    q = String(q || ''); reply = String(reply || '').trim(); if(!Store.big || !q || reply.length < 8 || ANS_LIVE.test(nm(q))) return false;
    const w = ansWords(q); if(w.length < 2) return false; lang = lang === 'el' ? 'el' : 'en';
    const l = ansList(c).filter(x => !(x.lang === lang && jac(x.w, w) >= .99) && Date.now() - x.at < ANS_AGE);
    l.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), w, q: q.slice(0, 200), reply: reply.slice(0, 1500), lang, at: Date.now(), uses: 0 });
    Store.big.put(ANS_KEY(c), l.slice(0, ANS_MAX)); return true; }
  // the closest past answer for this question → { id, reply, score, q } | null. o.online: only a clear question, nearly the same words.
  function ansFind(c, q, lang, o){
    o = o || {}; q = String(q || ''); if(!q || ANS_LIVE.test(nm(q))) return null; if(o.online && !isQuestion(q)) return null;
    const w = ansWords(q), min = o.online ? .8 : .45; if(w.length < (o.online ? 3 : 2)) return null; lang = lang === 'el' ? 'el' : 'en';
    let best = null; ansList(c).forEach(x => { if(x.lang !== lang || Date.now() - x.at > ANS_AGE) return; const s = jac(x.w, w); if(s >= min && (!best || s > best.score) && ansOk(x.reply)) best = { id: x.id, reply: x.reply, q: x.q, score: s }; });
    return best; }
  function ansUsed(c, id){ const l = ansList(c), x = l.find(y => y.id === id); if(!x) return; x.uses = (x.uses || 0) + 1; Store.big.put(ANS_KEY(c), l); }
  function ansDrop(c, id){ const l = ansList(c), k = l.filter(y => y.id !== id); if(k.length !== l.length) Store.big.put(ANS_KEY(c), k); }
  const answers = { add: ansAdd, find: ansFind, used: ansUsed, drop: ansDrop, list: ansList, words: ansWords, isQuestion };
  // decision history: a coach card action was applied / undone / dismissed (no text: which coach, which kind, which button)
  // Coaches 3.0 B3: x = a short detail of the card (e.g. the saved workout's name), one line, at most 60 letters
  function decide(sp, act, i, k, x){ const m = load(); x = x == null ? '' : String(x).replace(/\s+/g, ' ').trim().slice(0, 60);
    m.ledger.push({ at: Date.now(), sp: String(sp || ''), act, i: i | 0, ...(/^[a-zA-Z]{2,24}$/.test(k || '') ? { k } : {}), ...(x ? { x } : {}) }); if(m.ledger.length > LEDGER_MAX) m.ledger.splice(0, m.ledger.length - LEDGER_MAX); save(); }
  // Coaches 3.0 B3: a kind of card turned down 3 times in the last 45 days (with no Apply since) rests 21 days from the last refusal.
  // resting(k) → 'YYYY-MM-DD' (until) or null; restingAll() → [{ k, until }]
  const REST_N = 3, REST_DAYS = 21, REST_WINDOW = 45;
  function resting(k){ if(!k) return null; const now = Date.now(), l = load().ledger.filter(x => x.k === k && now - x.at <= REST_WINDOW * DAY);
    const lastApply = Math.max(0, ...l.filter(x => x.act === 'apply').map(x => x.at)), no = l.filter(x => x.act === 'dismiss' && x.at > lastApply);
    if(no.length < REST_N) return null; const until = no[no.length - 1].at + REST_DAYS * DAY; return until > now ? new Date(until).toLocaleDateString('en-CA') : null; }
  const restingAll = () => [...new Set(load().ledger.filter(x => x.k && x.act === 'dismiss').map(x => x.k))].map(k => ({ k, until: resting(k) })).filter(x => x.until);
  function ledger(sp, n){ return load().ledger.filter(x => !sp || x.sp === sp).slice(-(n || 20)); }
  // a portable copy of everything stored here (Settings › AI: copy / share) — the user's own notes and decisions, no AI text
  const exportAll = () => JSON.stringify({ app: 'food-track', kind: 'athlete-memory', v: 2, at: new Date().toISOString(), ...load() }, null, 1);
  return { answers, observe, accept, search, all, parse, list, followUps, followed, remove, restore, edit, clear, decide, ledger, resting, restingAll, exportAll, version: () => ver, _reset(){ mem = null; ver++; } };
})();
