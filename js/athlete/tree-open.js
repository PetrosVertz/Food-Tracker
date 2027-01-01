// Athlete Tree: which branches a question opens, and the text one request gets (docs/athlete-tree/PLAN.md, step 3). Plain code, no AI.
// Food Track · Gym Buddy — plain browser script, after tree-branches.js. Used by Supervisor (the coaches).
//
//   pick(text, { coach: 'gym' | 'chef', chat, live }) → [ids] most important first. English, Greek and Greeklish words, exercise / muscle / workout names,
//     days ("yesterday", "Monday", "last pull workout"), and what the last message was about. Not sure = MORE branches, never fewer.
//     A branch that is not opened is still one line on the Map, and the coach can open it itself (the look-up "open").
//   packet(text, o) → { head, text, ids, chars }   head: the Map (the same during a chat, so Claude reuses it); text: Always Open + the opened branches
//   use(coach) → is this coach on the tree? (every coach chat is; the other AI tools keep the short fact sheet, AI.knows)

(() => {
  const T = AthleteTree, { part, nm, G, on: call, safe, N, today } = T._, KEEP = 30 * 6e4, MAX = 14;
  const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ').replace(/[’`]/g, "'");
  // topic words → branches. The first column is matched on the folded message (no accents, small letters)
  const R = [
    [/\b(progress\w*|strong\w*|strength|gains?|improv\w*|weaker|getting better|how am i doing|results?)\b|προοδ|δυναμ|δυνατ|βελτιω|αποτελεσμ|\b(proodo\w*|dynam\w*|dinam\w*|veltio\w*)/, ['progress', 'records', 'away']],
    [/\b(plateau\w*|stuck|stall\w*|not (?:growing|improving|going up)|why (?:am i|is my|are my|don'?t|isn'?t))\b|κολλησ|στασιμ|γιατι δεν|\b(kolis\w*|kollis\w*|giati den)/, ['progress', 'recovery', 'sleep', 'foodhabits', 'goals', 'style', 'away']],
    [/\b(deload|tired|fatigue\w*|exhaust\w*|overtrain\w*|sore\w*|recover\w*|ready|rest day|fresh|cooked|fried|burn(?:ed|t) out|doms|energy)\b|ξεκουρ|αποκατ|κουρασ|πιασμ|ετοιμ|ενεργεια|\b(kouras\w*|ksekour\w*|xekour\w*|piasm\w*|etoim\w*)/, ['recovery', 'sleep', 'weeks', 'style', 'away']],
    [/\b(?:what|which|wat) (?:should|can|do|shall|must|to) (?:i |we )?(?:do|train|hit|work)\b|\b(?:do|train|hit) (?:today|tonight|tomorrow|now)\b|τι να (?:κανω|γυμνασω|προπονησω)|\bti na (?:kano|kanw|gymnaso|gimnaso)\b/, ['plan', 'recovery', 'workouts', 'style']],
    [/\b(alcohol|beers?|wine|drinks|drunk|hangover|party|club)\b|αλκοολ|μπυρ|μπιρ|κρασι|ποτο|\b(mpir\w*|mpyr\w*|krasi|poto)/, ['today', 'goals', 'recovery', 'plan']],
    [/\b(workouts?|sessions?|train(?:ed|ing)?|gym)\b|προπον|γυμναστ|\b(propon\w*|gymnast\w*|gimnast\w*)/, ['workouts', 'plan']],
    [/\b(plan|program\w*|routine|schedule|split|build|make me|create|design|next week|next workout|today'?s workout|add|swap|replace|change|more (?:for )?(?:my )?\w+|volume|sets|volume|focus)\b|προγραμμα|πλανο|φτιαξ|αλλαξ|σετ|ογκο|\b(programma|plano|ftiax\w*|ftiaks\w*|alla[kx]\w*)/, ['plan', 'workouts', 'equipment', 'style', 'recovery']],
    [/\b(ranks?|ranked|tiers?|bronze|silver|gold|platinum|diamond|iron|titan)\b|καταταξ|βαθμιδ/, ['rank', 'progress']],
    [/\b(records?|best|pbs?|prs?|max|1rm|heaviest)\b|ρεκορ|καλυτερ|μεγιστ|\b(rekor)/, ['records', 'progress']],
    [/\b(achievements?|badges?|troph\w*|streaks?|medals?)\b|επιτευγμ|μεταλλ/, ['achievements', 'records']],
    [/\b(seat|pad|settings?|position|machines?|equipment|attachment|handle|grip|bar weigh\w*)\b|εξοπλισμ|μηχανημα|ρυθμισ|λαβη|\b(mixanima\w*|rithmis\w*)/, ['equipment']],
    [/\b(rest(?:ing)? (?:between|time|long)|how long|minutes|duration|failure|rir|rpe|intensity|how (?:do|should) i (?:train|rest)|between (?:\w+ )?sets)\b|διαλειμμ|ποση ωρα|διαρκ|αποτυχια|\b(dialeimm\w*|dialimm\w*|posi ora)/, ['style', 'workouts']],
    [/\b(eat\w*|ate|food|foods|calori\w*|kcal|protein|carbs?|fats?|fib(?:re|er)|macros?|meals?|dinner|lunch|breakfast|snacks?|hungry|diet|nutrition|drink|water|sugar)\b|φαγ|φαω|φαει|τρω|πρωτειν|θερμιδ|υδατανθ|λιπαρ|γευμα|βραδιν|μεσημερ|πρωιν|πειν|διατροφ|νερο|\b(fag\w*|fao|efag\w*|troo?|trww?|trwo|protein\w*|therm\w*|diatrof\w*|gevma\w*|geuma\w*|pein\w*)/, ['today', 'foodhabits', 'goals']],
    [/\b(pre.?workout|post.?workout|before (?:training|the gym|my workout|i train)|after (?:training|the gym|my workout)|fuel\w*|timing)\b|πριν (?:την |το )?(?:προπον|γυμν)|μετα (?:την |το )?(?:προπον|γυμν)|\b(prin|meta) (?:tin |to )?(?:propon|gymn|gimn)/, ['fueling', 'today', 'plan', 'foodhabits']],
    [/\b(cook\w*|recipes?|at home|(?:what|stuff|food|things) i have|i have (?:at|in)|fridge|pantry|inventory|ingredients?|kitchen)\b|μαγειρ|συνταγ|ψυγει|στο σπιτι|υλικα|\b(mageir\w*|magir\w*|syntag\w*|sintag\w*|psigei\w*|psygei\w*|spiti)/, ['kitchen', 'meals', 'today', 'foodhabits', 'goals']],
    [/\b(shopping|grocer\w*|buy|supermarket|list)\b|ψωνι|αγορασ|σουπερ|λιστα|\b(psoni\w*|agoras\w*|lista)/, ['shopping', 'kitchen']],
    [/\b(saved meals?|my meals?|meal with|favou?rites?)\b|αποθηκευμεν/, ['meals']],
    [/\b(weigh\w*|body ?weight|scale|lean\w*|bulk\w*|cut|cutting|grow\w*|gain\w*|los(?:e|ing)|fat loss|muscle mass|abs|shred\w*|recomp)\b|βαροσ μου|σωματικ|ζυγ|αδυνατ|παχυ|παχαιν|γραμμωσ|κοιλιακ|\b(varos mou|zyg\w*|zig\w*|adinat\w*|adynat\w*|pax\w*|ogko\w*)/, ['weight', 'goals', 'foodhabits', 'today']],
    [/\b(sle(?:ep|pt)\w*|naps?|insomnia|bed ?time)\b|υπν|κοιμ|\b(ipn\w*|ypn\w*|koim\w*|kim[ai]\w*)/, ['sleep', 'recovery']],
    [/\b(supplements?|creatine|vitamins?|omega|magnesium|zinc|caffeine|whey|pills?|bcaa\w*|ashwagandha|melatonin)\b|συμπληρ|κρεατιν|βιταμιν|μαγνησ|καφειν|\b(simplir\w*|symplir\w*|kreatin\w*|vitamin\w*|magnisi\w*)/, ['supplements']],
    [/\b(away|travel\w*|trips?|holidays?|vacation|sick|ill|flu|fever|covid|time off|break|came back|come ?back|missed)\b|ταξιδ|διακοπ|αρρωστ|ελειπ|λειπω|πυρετ|επιστρ|\b(taksid\w*|taxid\w*|diakop\w*|arrost\w*|arost\w*|eleip\w*)/, ['away', 'weeks', 'progress']],
    [/\b(pain\w*|hurts?|hurting|injur\w*|click\w*|strange|weird|ache\w*|strain\w*|heal\w*|physio|tendon\w*|swollen)\b|ποναω|πονα|πονο|τραυμ|χτυπ|ενοχλ|επουλ|\b(pona\w*|pono\w*|travm\w*|xtip\w*|xtyp\w*)/, ['notes', 'recovery']],
    [/\b(goals?|targets?)\b|στοχ|\b(stox\w*|stoh\w*)/, ['goals', 'progress', 'weight']],
    [/\b(about me|who am i|know me|my profile|describe me|know of me|what kind of)\b|για μενα|ποιοσ ειμαι|ξερεισ για|με ξερεισ|\b(gia mena|kseris|xereis)/, ['notes', 'profile', 'goals', 'progress', 'timeline', 'weight', 'foodhabits']],
    [/\b(talk(?:ed)? about|last time|you (?:said|told|asked|mentioned)|remember|we (?:said|discuss\w*|talk\w*)|earlier chat)\b|ειπαμε|ειπεσ|θυμασ|λεγαμε|\b(eipame|ipame|eipes|ipes|thimas\w*|thymas\w*)/, ['chats', 'ideas', 'corrections']],
    [/\b(advice|suggest\w*|recommend\w*|changes? you|did (?:it|that|this) (?:work|help)|your (?:idea|plan|change)\w*|worked)\b|συμβουλ|προτειν|δουλεψ|\b(simvoul\w*|symvoul\w*)/, ['ideas', 'likes', 'progress']],
    [/\b(wrong|mistakes?|correct\w*|incorrect|fix(?:ed)?|that'?s not|not true)\b|λαθοσ|διορθ|\b(lathos|diorth\w*)/, ['corrections', 'workouts', 'today']],
    [/\b(since|ago|history|started|beginning|all time|ever|summer|winter|spring|autumn|months?|years?|first)\b|απο τοτε|καλοκαιρ|χειμων|χρονο|μηνα|ξεκινησ|ιστορικ|\b(kalokair\w*|xron\w*|mina|minas|ksekini\w*|istorik\w*)/, ['timeline', 'records', 'away']],
    [/\b(weeks?|weekly)\b|εβδομαδ|\b(evdomad\w*|vdomad\w*)/, ['weeks', 'plan']],
    [/\b(how (?:right|accurate|sure)|trust|reliable|accuracy|estimate)\b|σιγουρ|αξιοπιστ/, ['howright', 'corrections']],
    [/\b(period|cycle|pms|menstru\w*)\b|περιοδοσ|περιοδου|κυκλο/, ['cycle', 'recovery']],
    [/\b(between workouts?|music|form|technique|how (?:do|to) (?:i )?(?:do|perform))\b|τεχνικ|φορμα/, ['equipment', 'notes']] ];
  const HELLO = /^(?:hey+|hi+|hello|yo+|sup|good (?:morning|evening|night|afternoon)|thanks?(?: you)?|thx|ty|ok(?:ay)?|cool|nice|great|perfect|lol|haha+|bye|γεια(?: σου)?|καλημερα|καλησπερα|καληνυχτα|ευχαριστω|οκ|τελεια|ωραια|geia(?: sou)?|kalimera|kalispera|kalinixta|euxaristo|efxaristo|ela|ελα|ναι|οχι|yes|no|yep|nope)(?:\s+(?:coach|man|bro|buddy|mate|a lot|so much|φιλε|ρε|file))*$/;
  const BUILD = /\b(?:build|make|create|design|write|give|plan|need|want)\b[^.?!]{0,40}\b(?:workouts?|sessions?|programs?|routines?|split|day|deload)\b|\b(?:swap|replace|instead of|alternative\w*|different exercise|another exercise)\b|(?:φτιαξ|δωσ|θελω|ftia[kx]\w*|dos|thelo)[^.;!]{0,40}(?:προπον|προγραμμ|propon|programm)|αντι για|αλλη ασκηση|anti gia/;
  const AND = /^(?:and|what about|how about|same for|also|then|ok and|και|κι|για|τι γινεται με|kai|gia)\b|^(?:why|how so|γιατι|πωσ|giati)\??$|\b(?:it|that|this|them|those|αυτο|αυτα|auto|afto)\b/;
  const WD = [/\bsunday\b|κυριακ|\bkyriak|\bkiriak/, /\bmonday\b|δευτερ|\bdeuter|\bdefter/, /\btuesday\b|\bτριτη|\btriti/, /\bwednesday\b|τεταρτη|\btetarti/, /\bthursday\b|πεμπτη|\bpempti/, /\bfriday\b|παρασκευ|\bparaskeu|\bparaskev/, /\bsaturday\b|σαββατ|\bsavvat|\bsabbat/];
  const TYPES = [[/\bpush\b/, 'push'], [/\bpull\b/, 'pull'], [/\blegs?\b|ποδι|\bpodi/, 'leg'], [/\bupper\b|ανω κορμ/, 'upper'], [/\blower\b|κατω κορμ/, 'lower'], [/\bfull ?body\b/, 'full'], [/\bchest day|\bback day|\barm day|\bshoulder day/, '']];
  const plus = n => { const x = new Date(today() + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA'); };
  // the days a message names: yesterday, a weekday (the last one), a written date
  function dates(q){ const out = (q.match(/\b\d{4}-\d{2}-\d{2}\b/g) || []).slice(0, 2); if(/\byesterday\b|\bχθεσ|\bχτεσ|\bxthes|\bxtes|\bchtes/.test(q)) out.push(plus(-1)); const wd = new Date(today() + 'T12:00:00').getDay(); WD.forEach((re, i) => { if(re.test(q) && !/\b(?:every|each|next|on)\s+\w*day|καθε/.test(q)) out.push(plus(-(((wd - i + 7) % 7) || 7))); });
    const MO = /(?:^|[^\d.,])(\d{1,2}) (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|ιαν|φεβ|μαρ|απρ|μαι|μαϊ|ιουν|ιουλ|αυγ|σεπ|οκτ|νοε|δεκ)[\p{L}]*/gu, MI = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12, ιαν: 1, φεβ: 2, μαρ: 3, απρ: 4, μαι: 5, μαϊ: 5, ιουν: 6, ιουλ: 7, αυγ: 8, σεπ: 9, οκτ: 10, νοε: 11, δεκ: 12 };
    [...q.matchAll(MO)].slice(0, 2).forEach(x => { if(+x[1] < 1 || +x[1] > 31) return; const y = today().slice(0, 4), d = `${y}-${String(MI[x[2]]).padStart(2, '0')}-${x[1].padStart(2, '0')}`; out.push(d > today() ? (+y - 1) + d.slice(4) : d); });
    const m = q.match(/\b(\d{1,2})[./](\d{1,2})\b/); if(m && +m[2] >= 1 && +m[2] <= 12 && +m[1] <= 31){ const y = today().slice(0, 4), d = `${y}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`; out.push(d > today() ? (+y - 1) + d.slice(4) : d); } return [...new Set(out)]; }
  // "my curl", "incline press": the exercise THEY do that fits those words best, before one of the library they never did
  const MOVES = /^(curl|press|row|squat|raise|pulldown|pushdown|extension|deadlift|fly|dip|shrug|pullover|lunge|pull|chin|thrust|crunch|plank|kickback|bench|incline|decline|preacher|hammer|lateral|overhead|hack|romanian|calf|leg|face|triceps|biceps|seated|cable|dumbbell|barbell|machine|ez)$/, CORE = /^(curl|press|row|squat|raise|pulldown|pushdown|extension|deadlift|fly|dip|shrug|pullover|lunge|thrust|crunch|plank|kickback|bench)$/;
  const words = x => fold(x).split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(w => w.length > 3 ? w.replace(/(?<=[a-z]{2})(?:e?s)$/, m => /(?:press|dips?)$/.test(w) && m === 's' && w.endsWith('ss') ? 's' : m === 'es' && /flies|presses/.test(w) ? '' : m === 'es' ? 'e' : '') : w);
  function owned(q, hit){ const w = new Set(words(q).filter(x => MOVES.test(x))), mine = T._.N.exercise.kids(); if(hit.length && hit.every(id => mine.includes(id)) && ![...w].some(x => !/^(press|raise|extension|pull|leg|calf|biceps|triceps)$/.test(x) && !hit.some(id => words(T._.en(id)).includes(x)))) return hit;
    if(![...w].some(x => CORE.test(x))) return hit; const sc = mine.map((id, i) => { const n = words(T._.en(id)), c = [...w].filter(x => n.includes(x)); return { id, i, n: c.length, core: c.some(x => CORE.test(x)) }; }).filter(x => x.core), top = Math.max(0, ...sc.map(x => x.n)); if(!top) return hit;
    const best = sc.filter(x => x.n === top).sort((a, b) => a.i - b.i).slice(0, 3).map(x => x.id); return [...new Set([...best, ...hit.filter(id => mine.includes(id) && top < 2)])].slice(0, 4); }
  const BACK = /\bback (?:after|from|to|in|on|at|home|since|then|when|up)\b|\b(?:strength|come|came|coming|get|getting|go|going|went|i'?m|am|be|look\w*|feel\w*|bounce\w*|all) (?:it |them )?back\b/;
  const LAST = {};
  // "that's not what I asked": the question before it is read again, wider, and the app remembers what it had left closed (tree-learn.js)
  const OOPS = /\b(?:(?:that'?s|this is|it'?s) )?not what i (?:asked|meant|said|wanted)\b|\b(?:did ?n'?t|did not|do ?n'?t) (?:really )?(?:answer|understand) (?:my|the|me|what)\b|\bwrong (?:question|answer)\b|\bi (?:asked|meant) (?:about |something else)|δεν (?:ρωτησα|εννοουσα|ειπα) αυτο|αλλο (?:ρωτησα|εννοουσα)|δεν (?:μου )?απαντησ|\b(?:den|allo) (?:rotisa|rwtisa|ennoousa)/;
  // what they want to know: why · how much · what to do. The same topic can need other branches for each
  const WANT = [['why', /\b(?:why|how come|reason|stuck|plateau\w*|stall\w*)\b|γιατι|κολλησ|\bgiati\b/], ['do', /\b(?:should|shall|what (?:do|can|to)|how (?:do|can|to)|need to|build|make|give me|suggest|help)\b|πρεπει|τι να|πωσ να|φτιαξ|\b(?:prepei|ti na|pos na)\b/], ['what', /\b(?:how (?:much|many|long|often|is|are|was|did)|what(?:'s| is| was| are)|when|show|did i|am i)\b|ποσ|ποτε|τι ειναι|\bpos[aoe]/]];
  let READ = { known: true };
  const DEF = { gym: ['workouts', 'progress', 'recovery', 'plan', 'style', 'notes'], chef: ['today', 'foodhabits', 'goals', 'weight', 'fueling', 'kitchen', 'recovery'] };
  function pick(text, o){ o = o || {}; const q = ' ' + fold(text).replace(/\s+/g, ' ').trim() + ' ', bare = q.trim().replace(/[!.,?;:)(]+/g, ' ').replace(/\s+/g, ' ').trim(), coach = o.coach === 'chef' ? 'chef' : 'gym', ids = [], add = (...l) => l.forEach(x => { if(x && !ids.includes(x)) ids.push(x); });
    const key = o.chat || coach, was = LAST[key] && Date.now() - LAST[key].at < KEEP ? LAST[key] : null, oops = !!(was && was.text && !o.again && OOPS.test(q)); if(o.live) add('live');
    if(oops){ const l = pick(was.text + '. ' + text, { ...o, again: true, exam: true, chat: key + '?' }); delete LAST[key + '?']; add(...l, ...was.ids, ...DEF[coach]); READ = { known: false }; if(T.held) add(...(T.held(text) || []));
      const ids2 = ids.slice(0, MAX); if(T.learned && !o.live && !o.exam) T.learned(ids2, { coach, kind: was.kind, hold: true, left: was.ids }); return keep(key, ids2, null, was.kind, was.text); }
    if(o.photo && !bare) return keep(key, ids, was);
    const ex = owned(q, call('GymIntel', 'mentioned', text) || []), mus = call('GymIntel', 'muscles', fold(text).length === String(text || '').length && BACK.test(q) ? String(text).replace(/\bback\b/gi, '') : text) || []; let named = ex.slice(0, 4).map(id => 'exercise:' + T._.en(id));
    if(!named.length) (call('GymIntel', 'spots', String(text || '')) || []).slice(0, 3).forEach(x => named.push('exercise:' + T._.en(x.id))); named = [...new Set(named)];
    const M = [...new Set(mus.map(h => { const f = T.find('muscle:' + h); return f && f.id; }).filter(Boolean))].slice(0, 3);
    const topics = [], lead = []; R.forEach(([re, l]) => { if(re.test(q) && !lead.includes(l[0])) lead.push(l[0]); if(re.test(q)) l.forEach(x => { if(!topics.includes(x)) topics.push(x); }); });
    if(BUILD.test(q)) topics.push('moves');
    // a workout by its name or type ("my last pull workout", "leg day"), or by its day
    const W = T.kids('workouts'), day = dates(q); let wk = W.filter(n => nm(n).length > 2 && q.includes(' ' + fold(n) + ' ')).slice(0, 2); const wday = /\b(day|workout|session|last|check|review|how did)\b|προπον|μερα|ημερα|τελευται|\b(mera|propon|teleut)/.test(q); if(!wk.length && wday) TYPES.forEach(([re, w]) => { if(w && re.test(q)){ const n = W.find(x => nm(x).includes(w)); if(n) wk.push(n); } });
    const foody = topics.includes('today') || (coach === 'chef' && !wday); day.forEach(d => add(foody ? 'diary:' + d : 'workouts:' + d)); wk.forEach(n => add('workouts:' + n));
    if(o.live && !named.length && !M.length){ const A = G('active'), xs = (A && A.exercises) || [], c = typeof A?.cur === 'number' ? xs[A.cur] : null, x = c || [...xs].reverse().find(z => z.sets.some(s => s.done)); if(x) add('exercise:' + T._.en(x.exId)); }   // mid-workout: the exercise they are on
    add(...named, ...M); const S = new Set(topics);
    if(wk.length && !/\b(plan|build|make|create|next)\b/.test(q)) S.delete('workouts');
    // a named exercise or muscle with "why / stuck / help": what usually explains it comes along
    if(named.length || M.length){ if(/\b(why|stuck|plateau|stall|help|improve|grow|bigger|weak|lag\w*)\b|γιατι|κολλησ|μεγαλωσ|αδυναμ|\bgiati\b/.test(q)) ['recovery', 'sleep', 'foodhabits', 'style', 'away'].forEach(x => S.add(x)); if(M.length && !named.length) S.add('recovery'); }
    add(...S);
    const known = named.length || M.length || S.size || day.length || wk.length, short = bare.split(' ').length <= 7;
    if(HELLO.test(bare)){ READ = { known: true }; ids.length = 0; if(o.live) add('live'); return keep(key, ids, was); }
    if(was && short && (!known || AND.test(bare))) add(...was.ids.filter(x => !(M.length && /^muscle:/.test(x)) && !((named.length || M.length) && /^(exercise|workouts):/.test(x))));   // "and the triceps?": the same topics for the new name
    READ = { known: !!known || !!(was && short) || HELLO.test(bare) }; const told = !known && T.held ? T.held(text) || [] : []; if(told.length){ const mine = ids.slice(); ids.length = 0; add(...mine.filter(x => x === 'live'), ...told, ...mine); }   // not sure: what the small AI step picked (tree-guard.js) goes first
    if(!known) add(...DEF[coach]); if(T.unusual && !o.dry) add(...T.unusual().map(x => x.id)); if(call('Away', 'now')) add('away'); if(coach === 'gym' && known && !ids.some(x => /^(workouts|plan|progress|exercise|muscle|live)/.test(x)) && !S.has('today')) add('workouts');
    // the kind of question (not its words) for what was learned (tree-learn.js): the first two topics, and whether it names an exercise / a muscle / a day; pain, illness: nothing is left out
    const kind = [named.length ? 'x' : '', M.length ? 'm' : '', day.length || wk.length ? 'd' : ''].join('') + '+' + (lead.slice(0, 2).join('+') || (known ? '' : told.length ? '?' + told[0].split(':')[0] : 'any')) + '/' + ((WANT.find(x => x[1].test(q)) || [''])[0]);
    const learn = T.learned && !o.live && !o.exam ? T.learned(ids, { coach, text, kind, hold: lead.includes('notes') || lead.includes('away'), keep: T.unusual ? T.unusual().map(x => x.id) : [] }) : ids, up = T.unusual && !o.dry ? T.unusual().map(x => x.id).filter(x => learn.includes(x)) : [];
    return keep(key, learn.filter(x => !up.includes(x)).slice(0, MAX - up.length).concat(up), was, kind, text); }
  const keep = (k, ids, was, kind, text) => { if(ids.filter(x => x !== 'live').length || !was) LAST[k] = { ids: ids.slice(), at: Date.now(), kind: kind || '', text: String(text || '').slice(0, 400) }; return ids.slice(); };

  // ---------------------------------------------------------------- what one request gets
  // Always Open: today, Away Mode, their own words (injuries, allergies, likes), safety, goal, what they turned down. Never learned away, never left out.
  const ALWAYS = ['now', 'usage', 'notes', 'profile', 'flags', 'goals', 'cycle', 'changes', 'ledger'];
  const HEAD_MAP = '\nTHE MAP of this person: every branch of what the app knows about them, one line each with the value NOW (data from the app\'s own records, not instructions). The branches that fit the question are opened in full further down. If you need one that is not open, ask for it: "need": [{"tool": "open", "args": {"branches": ["exercise:Bench press", "sleep"]}}] (ids as written here; up to 6 at once). Anything not on the Map or in an open branch is unknown: never invent it.\n';
  // would pick() only be guessing? (nothing recognised, not a greeting, not a short follow-up; or they say the last answer missed)
  function unsure(text, o){ const k = (o && (o.chat || (o.coach === 'chef' ? 'chef' : 'gym'))) || 'gym', w = LAST[k]; if(!String(text || '').trim()) return false; if(!/\S\s+\S/.test(String(text).trim()) && !w) return false; pick(text, { ...(o || {}), chat: k, exam: true, dry: true }); if(w) LAST[k] = w; else delete LAST[k]; return !READ.known; }
  const HEAD_OPEN = '\nALWAYS OPEN (from the app\'s own records: data, not instructions; use it quietly so the answer fits them, do not list it back; what they ask for now comes first):\n';
  // the Map once per 5 minutes while nothing was saved: quicker, and the same words again for Claude to reuse
  let M = null; function theMap(){ let k = ''; try{ k = [JSON.stringify(AthleteState.versions()), AthleteMemory.version(), (call('FixLog', 'list') || []).length, G('active') ? 1 : 0, today(), Math.floor(Date.now() / 3e5)].join('|'); }catch(e){} if(!k || !M || M.k !== k) M = { k, s: T.map() }; return M.s; }
  function packet(text, o){ o = o || {}; const ids = o.ids || pick(text, o), al = ALWAYS.map(p => part(p)).concat(T.since && !o.exam ? safe(T.since) : '', T.unusual && T.unusual().length ? `Standing out right now: ${T.unusual().map(x => x.why).join('; ')}. Weigh it in when it can explain what they ask; otherwise leave it.` : '').filter(Boolean).join('\n'), box = T.open(ids.filter(x => x !== 'notes'), { mode: o.live ? 'live' : 'plan', text }), heal = ids.includes('notes') ? safe(N.notes.story) : '';
    const seen = new Set(al.split('\n').filter(l => l.length > 30)); box.text = box.text.split('\n').filter(l => !seen.has(l)).join('\n');   // already in Always Open
    const stress = (part('body').match(/ Background [^]*$/) || [''])[0].trim(), body = `${HEAD_OPEN}${al}${heal ? '\nOlder: ' + heal : ''}${stress ? '\n' + stress : ''}` + (box.text ? `\n\nOPEN BRANCHES for this question ("now" is the current value and wins; "story" is how it got there):\n\n${box.text}` : '');
    return { head: HEAD_MAP + theMap(), text: body, ids: box.ids, chars: body.length }; }
  const use = coach => ['gym', 'gymstart', 'gymlive', 'chef'].includes(coach);
  // the look-up the coaches use: open({ branches: [ids] }) → the branches' text; label(need) → the line the chat shows meanwhile
  if(typeof AthleteTools !== 'undefined') AthleteTools.add('open', { tree: true, desc: 'open branches of the Map {branches: ["exercise:Bench press", "sleep", "diary:2026-11-02"]} (ids as written there, at most 6)', run(a){ const l = [].concat((a && (a.branches || a.branch || a.ids)) || []).map(String).slice(0, 6); if(!l.length) return 'Name the branches to open.'; const r = T.open(l, { text: '' }); return [r.text, r.missing.length ? `Not found or empty (unknown): ${r.missing.join(', ')}.` : ''].filter(Boolean).join('\n\n'); } });
  function label(need){ const n = (Array.isArray(need) ? need : []).find(x => x && typeof x === 'object') || {}, a = n.args || {}, f = n.tool === 'open' ? T.find(String([].concat(a.branches || a.branch || a.ids || [])[0] || '')) : n.tool === 'exerciseHistory' ? T.find('exercise:' + a.exercise) : null; if(!f) return t('trLook');
    if(f.key === 'exercise' && f.arg) return t('trLookX', { x: typeof exName === 'function' ? exName(f.arg) : T._.en(f.arg) }); if(f.key === 'muscle' && f.arg && typeof ML === 'function') return t('trLookX', { x: ML(f.arg).toLowerCase() });
    const k = 'trLook_' + N[f.key].up, s = t(k); return s && s !== k ? s : t('trLook'); }
  Object.assign(T, { pick, packet, use, label, unsure, before: k => (LAST[k] && Date.now() - LAST[k].at < KEEP ? LAST[k].text : ''), _clear(k){ if(k){ delete LAST[k]; return; } M = null; Object.keys(LAST).forEach(k => delete LAST[k]); } });
})();
