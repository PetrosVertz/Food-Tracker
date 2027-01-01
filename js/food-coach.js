// Food Coach 2.0 — the parts of Food Coach that need no AI: reading a meal message, small corrections, quick answers, checking values,
// the short context the AI gets, the chat memory across restarts and the speed log. Food Track · Gym Buddy (plain browser script).
// No DOM and no network in here (tools/food-coach-test.js runs it in node). The chat itself, the cards and logging stay in today.js (logQ*).
//
//   FoodCoach.parse(text)            → [{ text, name, qty, unit, grams, ml, stated: { protein?, kcal?, carbs?, fat? } | null, state: 'raw' | 'cooked' | '' }]
//                                       a message split into foods without AI. The original message is never changed.
//   FoodCoach.correction(text, rows) → { type: 'set' | 'inc' | 'remove' | 'state', i, qty, unit, n, state } | null
//                                       a small change to the list on screen ("make it 200g", "add another toast", "remove the bar")
//   FoodCoach.quick(text)            → { kind: 'thanks' | 'hi' | 'last' | 'today', key } | null   answered without AI
//   FoodCoach.wantsIdeas(text)       → true for a clear "what should I eat?" (EN / GR / Greeklish): one suggestion request, no classification first
//   FoodCoach.check(item)            → { item, doubt }   one food's values made consistent (no second AI call); unknown stays null
//   FoodCoach.context()              → one short text: what is logged (marked incomplete), targets, rules + the Athlete OS context (AI.knows)
//   FoodCoach.chatLoad() / chatSave(list)   the Food Coach chat on this phone (Store 'coachChat', never synced, kept 7 days, last 200 messages)
//   FoodCoach.ciKeep(ci, done) / ciLoad(entry)   a check-in card in that chat, as data (kept across a restart)
//   FoodCoach.track(path, ms, calls) / stats()   end-to-end answer times by path ('local' | 'memory' | 'ai' | 'offline'), p50 / p95

const FoodCoach = (() => {
  const N = s => (typeof norm === 'function' ? norm(s) : String(s || '').toLowerCase());
  // ---- words ----
  const NUMW = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, half: .5, couple: 2, dozen: 12,
    ενα: 1, ενασ: 1, μια: 1, μιαν: 1, δυο: 2, δυoν: 2, τρια: 3, τρεισ: 3, τεσσερα: 4, τεσσερισ: 4, πεντε: 5, εξι: 6, επτα: 7, εφτα: 7, οκτω: 8, οχτω: 8, εννια: 9, δεκα: 10, μισο: .5, μιση: .5, μισοσ: .5,
    ena: 1, mia: 1, dyo: 2, dio: 2, duo: 2, tria: 3, tessera: 4, miso: .5 };   // Greeklish
  // unit words → [unit, factor]; glass / can / bottle become ml
  const UNITS = [
    [/^(g|gr|grs|gram|grams|gramm\p{L}*|γ|γρ|γραμ\p{L}*|γραμμ\p{L}*)$/u, 'g', 1], [/^(kg|kgs|kilo\p{L}*|κιλ\p{L}*)$/u, 'g', 1000], [/^(oz|ounces?)$/, 'g', 28.35],
    [/^(ml|mls|millilit\p{L}*|μλ)$/u, 'ml', 1], [/^(l|lt|ltr|lit\p{L}*|λιτρ\p{L}*)$/u, 'ml', 1000],
    [/^(slices?|φετα|φετεσ|φετουλ\p{L}*)$/u, 'slice', 1], [/^(cups?|φλιτζαν\p{L}*|κουπα|κουπεσ)$/u, 'cup', 1],
    [/^(tbsps?|tablespoons?|κ\.σ\.?|κουταλιεσ?|κουταλια)$/, 'tbsp', 1], [/^(tsps?|teaspoons?|κ\.γ\.?|κουταλακι\p{L}*)$/u, 'tsp', 1],
    [/^(servings?|portions?|plates?|bowls?|μεριδ\p{L}*|πιατ\p{L}*|μπολ)$/u, 'serving', 1],
    [/^(pieces?|pcs?|τεμ\p{L}*|κομματ\p{L}*|scoops?|μεζουρ\p{L}*|bars?|μπαρ\p{L}*)$/u, 'piece', 1],
    [/^(glass|glasses|ποτηρ\p{L}*)$/u, 'ml', 250], [/^(cans?|κουτ\p{L}*)$/u, 'ml', 330], [/^(bottles?|μπουκαλ\p{L}*)$/u, 'ml', 500],
  ];
  // "bar" counts the bar but stays in the name ("protein bar"); the other count words are dropped from the name
  const KEEP_IN_NAME = /^(bars?|μπαρ\p{L}*)$/u;
  const SEP = new Set(['and', 'plus', 'also', 'then', 'και', 'κ.', 'kai', 'ke', '&', '+']);
  // dishes whose name has "and" in it stay one food
  const PAIRS = /(?<![\p{L}\p{N}])(mac|macaroni|fish|salt|sweet|peanut butter|bread|strawberries|cookies|ham|surf|rice|chips|bacon|pb)\s+(and|&|n|'n')\s+(cheese|chips|pepper|sour|jelly|butter|cream|turf|beans|dip|eggs|j)(?![\p{L}\p{N}])/giu;
  const WITH = new Set(['with', 'με', 'me', 'w/']);
  const SAUCE = /^(sauce|gravy|dressing|oil|butter|cream|syrup|ketchup|mayo\p{L}*|σαλτσ\p{L}*|λαδι|βουτυρ\p{L}*|κρεμα|σιροπ\p{L}*)$/u;
  const LEAD = /^(i|i've|ive|just|had|have|ate|eaten|eat|drank|drink|got|actually|today|for|breakfast|lunch|dinner|snack|my|εφαγα|φαγα|ηπια|τωρα|σημερα|μολισ|πρωινο|μεσημεριανο|βραδινο|σνακ)$/;
  const ART = /^(the|some|of|το|τα|η|ο|οι|λιγο|λιγη|λιγα|καμια|κανα)$/;
  const TAIL_A = /^(after|before|post|pre|at|for|this|μετα|πριν|για|στο|στη|στην|το)$/, TAIL_N = /^(gym|workout|training|lunch|dinner|breakfast|morning|evening|night|γυμναστηριο|προπονηση|μεσημερι|μεσημεριανο|βραδυ|βραδινο|πρωι|πρωινο)$/;
  const NUTR = { protein: /^(protein|proteins|πρωτεϊν\p{L}*|πρωτειν\p{L}*)$/u, carbs: /^(carbs?|carbohydrates?|υδατανθρακ\p{L}*)$/u, fat: /^(fats?|λιπαρ\p{L}*|λιπο\p{L}*)$/u, kcal: /^(kcal|cal|calories|θερμιδ\p{L}*)$/u };
  const COOKED = /^(cooked|boiled|grilled|fried|baked|roasted|steamed|scrambled|poached|μαγειρεμεν\p{L}*|βραστ\p{L}*|ψητ\p{L}*|τηγανητ\p{L}*|φουρνου|σχαρασ)$/u, RAW = /^(raw|uncooked|dry|ωμ\p{L}*|αμαγειρευτ\p{L}*)$/u;
  // 0.8 (24 Nov): words that are never a food (Greek + English, accents removed, ς → σ). ONE list: add new ones here.
  // They are dropped from food names wherever they appear; amounts and separators ("and", "with", "και", "με") are read before this.
  const FILLER = new Set(('yesterday today tonight earlier ordered order takeaway takeout delivery delivered ate eaten eat had have drank drink some little bit ' +
    'plate plates bowl of with and also just then my a an the ' +
    'χθεσ χτεσ προχθεσ σημερα αποψε παρηγγειλα παραγγειλα παραγγελια ντελιβερι delivery εφαγα φαγαμε εφαγε ηπια ηπιαμε λιγο λιγη λιγεσ λιγα λιγακι ' +
    'ενα μια ενασ πιατο πιατα μπολ με και επισησ μετα μου').split(' '));
  const isFiller = w => FILLER.has(N(w));
  // owner, 9 Dec 2026 ("None of these are 93g of protein though" became a food called "None There Are Though"): a row whose name is only
  // talking words (none, these, though, but, why…) is the user replying, never a food. The phone's own reading drops it (the AI was not there).
  const TALK = new Set(('none no not nothing nope but though although however these those this that there theyre they them it its is are was were be been ' +
    'only just still too so very really enough more less any all why what how where which who isnt arent dont doesnt didnt wont cant ok okay yes yeah ' +
    'can could would should will do does did am i im you your we our us me even again sure thanks thank please like same ' +
    'κανενα κανενασ καμια δεν οχι αλλα ομωσ αυτα αυτο αυτοσ αυτη εκεινα ειναι ηταν μονο ακομα πολυ αρκετα γιατι τι πωσ ποιο ναι εχει εχουν εχω has').split(' '));
  const isTalk = name => { const ws = String(name || '').split(/[^\p{L}\p{N}']+/u).map(w => N(w).replace(/'/g, '')).filter(Boolean); return ws.length > 0 && ws.every(w => TALK.has(w) || FILLER.has(w)); };
  // common Greek food words → the English name the matcher knows (also used for name_en)
  const ALIAS = [[/^μακαρον\p{L}*|^ζυμαρικ\p{L}*|^πασ?τα$|^σπαγγετ\p{L}*/u, 'pasta'], [/^κιμα\p{L}*\s+(μοσχαρ\p{L}*|βοδιν\p{L}*)|^(μοσχαρ\p{L}*|βοδιν\p{L}*)\s+κιμα\p{L}*/u, 'beef mince'], [/^κιμα\p{L}*$/u, 'beef mince'],
    [/^ρυζ\p{L}*/u, 'rice'], [/^κοτοπουλ\p{L}*\s+στηθ\p{L}*|^στηθ\p{L}*\s+κοτοπουλ\p{L}*/u, 'chicken breast'], [/^κοτοπουλ\p{L}*/u, 'chicken'], [/^πατατ\p{L}*\s+τηγανητ\p{L}*|^τηγανητ\p{L}*\s+πατατ\p{L}*/u, 'fries'],
    [/^πατατ\p{L}*$/u, 'potatoes'], [/^γιαουρτ\p{L}*/u, 'yoghurt'], [/^αυγ\p{L}*/u, 'eggs'], [/^ψωμ\p{L}*/u, 'bread'], [/^γαλα\p{L}*$/u, 'milk'], [/^τυρ\p{L}*$/u, 'cheese'],
    [/^σολομ\p{L}*/u, 'salmon'], [/^τονο\p{L}*/u, 'tuna'], [/^μπανανα\p{L}*/u, 'banana'], [/^μηλ\p{L}*$/u, 'apple'], [/^βρωμ\p{L}*/u, 'oats'], [/^σαλατ\p{L}*$/u, 'salad']];
  const alias = nm => { const n = N(nm); for(const [re, en] of ALIAS) if(re.test(n) && n.replace(re, '').trim().split(' ').filter(Boolean).length === 0) return en; return null; };
  // what a message says about when and where: "yesterday / χθες" logs to yesterday; "takeaway / delivery / παρήγγειλα" = a restaurant portion
  function when(txt){ const s = N(txt);
    return { day: /(?<![\p{L}\p{N}])(yesterday|χθεσ|χτεσ)(?![\p{L}\p{N}])/u.test(s) ? -1 : 0,
      takeaway: /(?<![\p{L}\p{N}])(takeaway|take-away|takeout|delivery|delivered|ordered|restaurant|παρηγγειλα|παραγγειλα|παραγγελια|ντελιβερι|εστιατοριο|ταβερνα|σουβλατζιδικο)(?![\p{L}\p{N}])/u.test(s) }; }
  // is there an amount anywhere ("200g", "2 eggs", "a slice of", "ένα πιάτο")?
  const hasAmount = txt => /\d/.test(txt) || N(txt).split(/[^\p{L}\p{N}.]+/u).some(w => unitOf(w.replace(/\.$/, '')) || (NUMW[w] != null && NUMW[w] !== 1));
  const numOf = w => { if(/^\d+([.,]\d+)?$/.test(w)) return parseFloat(w.replace(',', '.')); if(/^\d+\/\d+$/.test(w)){ const [a, b] = w.split('/'); return +a / +b; } return NUMW[w] ?? null; };
  const unitOf = w => { for(const [re, u, f] of UNITS) if(re.test(w)) return [u, f]; return null; };
  const nutrOf = w => Object.keys(NUTR).find(k => NUTR[k].test(w)) || null;

  // ---- 1. a message → foods ----
  // sentences that are questions are not foods ("Was that a good meal?"); the rest is split at commas, "and", "+", "και", and at "with" /
  // "in <sauce>" unless what follows is a stated nutrient ("with 20g protein" belongs to the bar, it is not its weight).
  function parse(txt){
    const src = String(txt || '').slice(0, 600), out = [];
    const sentences = src.replace(/(\d\s*)(γρ|gr|grs|kg|κιλ|lt|ml|τεμ|κ\.σ|κ\.γ)\.(?=\s)/giu, '$1$2').split(/(?<=[.!?;])\s+|\n+/).map(s => s.trim()).filter(s => s && !/\?\s*$/.test(s));
    for(const sen of sentences){
      const toks = sen.replace(PAIRS, '$1\u0001$2\u0001$3').replace(/([,;+&])(?!\S*\u0001)/g, ' $1 ').replace(/(\d)([a-zα-ωά-ώ]+)/giu, '$1 $2').replace(/(?<![\p{L}\p{N}])(\d+)x(?![\p{L}\p{N}])/giu, 'x$1').split(/\s+/).filter(Boolean);
      let seg = [];
      const flush = () => { if(seg.length) out.push(seg); seg = []; };
      for(let i = 0; i < toks.length; i++){
        const raw = toks[i], w = N(raw).replace(/[.!:"“”()]+$/g, '').replace(/^["“(]+/, '');
        if([',', ';'].includes(w) || SEP.has(w)){ flush(); continue; }
        if(WITH.has(w)){   // "with 20g protein" → a stated nutrient of this food; "with rice" → a new food
          const a = numOf(N(toks[i + 1] || '')), u = N(toks[i + 2] || ''), n3 = N(toks[i + 3] || '');
          if(a != null && (nutrOf(u) || (unitOf(u) && (nutrOf(n3) || (n3 === 'of' && nutrOf(N(toks[i + 4] || ''))))))){ seg.push(raw); continue; }
          flush(); continue; }
        if((w === 'in' || w === 'σε') && seg.length && toks.slice(i + 1, i + 4).some(x => SAUCE.test(N(x)))){ flush(); continue; }
        seg.push(raw);
      }
      flush();
    }
    // each piece of words → one food (a piece that is only a nutrient, "20g protein", is added to the food before it)
    for(const words of out.splice(0)){
      const it = one(words); if(!it) continue;
      if(!it.name && it.stated && out.length){ out[out.length - 1].stated = { ...(out[out.length - 1].stated || {}), ...it.stated }; continue; }
      if(it.name) out.push(it);
    }
    return out.slice(0, 25);
  }
  function one(words){
    let qty = null, unit = null, factor = 1, mult = 1, state = '', stated = null, byWord = false; const name = [];
    const text = words.join(' ').replace(/\u0001/g, ' ').replace(/\s+([,.])/g, '$1').trim();
    for(let i = 0; i < words.length; i++){
      const raw = words[i].replace(/\u0001/g, ' '), w = N(raw).replace(/[.!:,"“”()]+$/g, '').replace(/^["“(]+/, '');
      if(!w) continue;
      const xm = w.match(/^x(\d+)$/); if(xm){ mult *= +xm[1]; continue; }
      const n = numOf(w);
      if(n != null){
        const nx = N(words[i + 1] || '').replace(/[.,]+$/, ''), nx2 = N(words[i + 2] || '').replace(/[.,]+$/, '');
        // a stated nutrient: "20g protein", "20 g of protein", "300 kcal"
        const nk = nutrOf(nx) || (unitOf(nx) && (nutrOf(nx2) || (nx2 === 'of' && nutrOf(N(words[i + 3] || ''))) ));
        if(/^\d/.test(w) && nk){ const k = typeof nk === 'string' ? nk : nutrOf(nx2) || nutrOf(N(words[i + 3] || ''));
          stated = { ...(stated || {}), [k]: n }; i += nutrOf(nx) ? 1 : nutrOf(nx2) ? 2 : 3;
          if(name.length && WITH.has(N(name[name.length - 1]))) name.pop(); continue; }
        const u = unitOf(nx);
        if(qty == null || (byWord && /^\d/.test(w) && u)){   // a written amount ("200g") beats an earlier "a" / "one"
          if(u){ qty = n; unit = u[0]; factor = u[1]; byWord = false; i++; if(KEEP_IN_NAME.test(nx)) name.push(words[i]); if(N(words[i + 1] || '') === 'of') i++; continue; }
          if(qty == null && (/^\d/.test(w) || !name.length || NUMW[w] !== 1 || /^(one|ενα|ενασ|μια)$/.test(w))){ qty = n; unit = 'piece'; byWord = !/^\d/.test(w); continue; } }
        if(NUMW[w] != null && !/^\d/.test(w)) continue;   // "a", "an" inside a name
      }
      const u = unitOf(w); if(u && qty == null && !name.length && !KEEP_IN_NAME.test(w) && w !== 'φετα'){ qty = 1; unit = u[0]; factor = u[1]; if(N(words[i + 1] || '') === 'of') i++; continue; }   // (φέτα alone is feta cheese) "a slice of bread", "glass of milk"
      if(COOKED.test(w)) state = 'cooked'; else if(RAW.test(w)) state = 'raw';
      if(!name.length && (LEAD.test(w) || ART.test(w))) continue;
      if(isFiller(w)) continue;   // 0.8: never part of a food name
      name.push(raw.replace(/[,.!:;]+$/, ''));
    }
    // "… after the gym", "… for lunch", "μετά το γυμναστήριο": cut from the time word on (word by word: \b does not work on Greek)
    const cut = name.findIndex((x, j) => TAIL_A.test(N(x)) && name.slice(j + 1, j + 3).some(y => TAIL_N.test(N(y))));
    if(cut >= 0) name.splice(cut);
    let nm = name.join(' ').replace(/^[\s\-–]+|[\s\-–]+$/g, '').trim();
    if(N(nm).length < 2) nm = '';
    if(nm && WITH.has(N(nm.split(' ').pop()))) nm = nm.split(' ').slice(0, -1).join(' ');
    if(!nm && !stated) return null;
    if(qty != null) qty *= mult; else if(mult > 1){ qty = mult; unit = 'piece'; }
    const g = qty != null && (unit === 'g' || unit === 'ml') ? Math.round(qty * factor * 10) / 10 : null;
    return { text: text.slice(0, 80), name: nm.slice(0, 60), name_en: (alias(nm) || nm).slice(0, 60), brand: '', qty: g != null ? g : qty, unit: g != null ? unit : unit, grams: g, ml: unit === 'ml',
      kcal: null, protein: null, carbs: null, fat: null, total: null, stated, state };
  }

  // ---- 2. small corrections to the list on screen (no AI) ----
  // rows: [{ name, text }]. The target is the row the words name; with one row, "make it 200g" means that row. Anything unclear → null (the AI decides).
  const stem = w => w.slice(0, Math.max(4, w.length - 2));
  const words = s => N(s).split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 3 && !/^\d/.test(w) && !ART.test(w));
  function target(rest, rows){
    const ws = words(rest).filter(w => !/^(make|change|actually|meant|another|more|extra|remove|delete|drop|was|were|it|its|that|this|one|add|please|instead|cooked|raw|not|grams?|gram|γραμμαρια|wrong|amount|ποσοτητα|λαθοσ|αλλαξε|κανε|ηταν|ακομα|αλλο|αλλη|βγαλε|σβησε)$/.test(w));
    if(!ws.length) return rows.length === 1 ? 0 : -1;
    const sc = rows.map(r => { const rw = words((r.name || '') + ' ' + (r.text || '')); return ws.filter(w => rw.some(x => x.startsWith(stem(w)) || w.startsWith(stem(x)))).length; });
    const best = Math.max(...sc); if(!(best > 0)) return -2;   // named something that is not on the list
    return sc.filter(x => x === best).length === 1 ? sc.indexOf(best) : -1;
  }
  function correction(txt, rows){
    rows = rows || []; if(!rows.length) return null;
    const s = N(txt).replace(/[.!]+$/, '').trim(); if(!s || s.length > 120 || /\?$/.test(s)) return null;
    let m = s.match(/^(?:please\s+)?(?:remove|delete|drop|take out|skip|scratch|βγαλε|σβησε|αφαιρεσε|χωρισ)\s+(?:the\s+|το\s+|τα\s+|την\s+|τη\s+)?(.+)$/);
    if(m){ const i = target(m[1], rows); return i >= 0 ? { type: 'remove', i } : null; }
    m = s.match(/^(?:add\s+|and\s+|plus\s+|βαλε\s+|προσθεσε\s+)?(another|one more|an extra|(?:\d+|two|three) more|ακομα\s+(?:ενα|μια|ενασ|\d+)|αλλο ενα|αλλη μια|αλλον εναν)\s+(.+)$/);
    if(m){ const n = (m[1].match(/\d+/) || [])[0] ? +(m[1].match(/\d+/)[0]) : /two/.test(m[1]) ? 2 : /three/.test(m[1]) ? 3 : 1, i = target(m[2], rows);
      return i >= 0 ? { type: 'inc', i, n } : null; }
    const said = parse(txt)[0] || null, cook = /(?<![\p{L}\p{N}])(cooked|boiled|grilled|μαγειρεμεν\p{L}*|βραστ\p{L}*|ψητ\p{L}*)(?![\p{L}\p{N}])/u.test(s) ? 'cooked' : /(?<![\p{L}\p{N}])(raw|uncooked|dry|ωμ\p{L}*)(?![\p{L}\p{N}])/u.test(s) ? 'raw' : '';
    const fixy = /^(actually|no|nope|make it|make that|change it|change that|it was|it's|its|i meant|meant|sorry|correction|οχι|κανε το|αλλαξε|ηταν|εννοουσα|συγγνωμη)(?![\p{L}\p{N}])/u.test(s) || /(?<![\p{L}\p{N}])(make it|make the|should be|instead|not \d|was \d|ηταν \d|κανε τ)/u.test(s);
    // Coaches 4.0 (owner: "it's not 100 grams, it's 200 grams"): the amount they say it was NOT is dropped, the other one is the new amount
    const s2 = s.replace(/(?<![\p{L}\p{N}])(?:not|instead of|rather than|oxi|οχι|δεν ηταν|δεν ειναι)\s+(?:\d+(?:[.,]\d+)?)\s*(?:g|gr|grams?|γρ|kg|ml|l|lt)?(?![\p{L}\p{N}])/gu, ' ').replace(/[\s,;]+/g, ' ').trim();
    const q = s2.match(/(\d+(?:[.,]\d+)?)\s*(g|gr|grams?|γρ|kg|ml|l|lt|slices?|pieces?|pcs|cups?|tbsp|tsp|servings?|portions?|scoops?|φετεσ|φετα|τεμ\p{L}*|μεριδ\p{L}*)?(?![\p{L}\p{N}])/u);
    const onlyAmount = /^(\d+(?:[.,]\d+)?)\s*(g|gr|grams?|γρ|kg|ml|l|lt)$/.test(s);
    if(q && (fixy || onlyAmount)){
      const rest = s2.replace(q[0], ' '), i = target(rest, rows); if(i < 0) return null;
      const u = q[2] ? unitOf(q[2]) : null, n = parseFloat(q[1].replace(',', '.'));
      if(!(n > 0) || n > 5000) return null;
      if(!u){ return rows[i].counted ? { type: 'set', i, qty: n, unit: 'piece' } : null; }
      return { type: 'set', i, qty: u[0] === 'g' || u[0] === 'ml' ? n * u[1] : n, unit: u[0] === 'g' || u[0] === 'ml' ? u[0] : u[0] };
    }
    if(cook && (fixy || s.split(' ').length <= 3)){ const i = target(s, rows); return i >= 0 ? { type: 'state', i, state: cook } : null; }
    return null;
  }

  // ---- 2b. Refinement Patch 39 (#43): a clear change to foods ALREADY LOGGED (not the list on screen): "I had half the rice", "delete the coffee",
  // "change the chicken to 150g", "I didn't eat the bar", «σβήσε τον καφέ», «έφαγα το μισό ρύζι», «άλλαξε το κοτόπουλο σε 150 γρ».
  // → { op: 'delete' | 'scale' | 'set', what (words naming the food), x (scale factor), qty + unit (set; unit null = not written), nth, yday } or null.
  // "half an avocado" / «μισό αβοκάντο» (no "the") is a new food, not a change. Matching to the diary is pick(); the change itself is the app's (today.js).
  const FRAC = { 'half': .5, 'a half': .5, 'a third': 1 / 3, 'one third': 1 / 3, 'a quarter': .25, 'one quarter': .25, 'two thirds': 2 / 3, 'three quarters': .75, 'double': 2, 'twice': 2,
    'μισο': .5, 'μιση': .5, 'μισα': .5, 'το μισο': .5, 'τη μιση': .5, 'την μιση': .5, 'τα μισα': .5, 'το τριτο': 1 / 3, 'ενα τριτο': 1 / 3, 'το ενα τριτο': 1 / 3, 'το τεταρτο': .25, 'ενα τεταρτο': .25, 'διπλο': 2, 'διπλη': 2, 'διπλα': 2 };
  const FR = Object.keys(FRAC).sort((a, b) => b.length - a.length).map(k => k.replace(/ /g, '\\s+')).join('|');
  const DET = '(?:the|my|that|this|those|these|το|τη|την|τα|τον|τισ|τουσ|ο|η|οι)';
  const NUMU = '(\\d+(?:[.,]\\d+)?)\\s*(g|gr|grams?|γρ|γραμμαρια|kg|ml|l|lt|litres?|liters?|λιτρα?|pieces?|pcs|slices?|τεμ\\p{L}*|φετεσ|φετα)?';
  const LOG_TAIL = /\s+(?:from|off|out of|απο)\s+(?:my\s+|the\s+|today'?s?\s+|το\s+|τη\s+|την\s+)?(?:food\s+)?(?:log|diary|list|today|foods|ημερολογιο|λιστα|σημερα|καταγραφη)$/;
  const ORD = { first: 1, '1st': 1, second: 2, '2nd': 2, third: 3, '3rd': 3, last: -1, latest: -1, πρωτο: 1, πρωτη: 1, πρωτοσ: 1, δευτερο: 2, δευτερη: 2, δευτεροσ: 2, τριτο: 3, τελευταιο: -1, τελευταια: -1, τελευταιοσ: -1 };
  function whatOf(w){
    let nth = null; const ws = N(w).replace(LOG_TAIL, '').replace(/(?<![\p{L}\p{N}])(?:yesterday|today|earlier|this morning|χθεσ|χτεσ|σημερα|νωριτερα)(?![\p{L}\p{N}])/gu, ' ').replace(/['’]s(?![\p{L}\p{N}])/gu, ' ')
      .split(/\s+/).filter(Boolean).filter(x => { if(ORD[x] != null && nth == null){ nth = ORD[x]; return false; } return true; });
    while(ws.length && /^(the|my|that|this|those|these|of|one|ones|some|το|τη|την|τα|τον|τισ|τουσ|ο|η|οι|απο|ενα|μια)$/.test(ws[0])) ws.shift();
    while(ws.length && /^(one|ones|please|too|also|i had|i ate|i logged|παρακαλω|που εφαγα|που ηπια|που καταγραψα)$/.test(ws[ws.length - 1])) ws.pop();
    return { what: ws.join(' ').replace(/\s+(?:i|that i|που)\s+(?:had|ate|logged|εφαγα|ηπια|εβαλα)$/, '').trim(), nth };
  }
  function edit(txt){
    let s = N(txt).replace(/[.!]+$/, '').trim(); if(!s || s.length > 140 || /\?$/.test(s)) return null;
    s = s.replace(/^(?:(?:oh|ok(?:ay)?|sorry|actually|hey|coach|please|pls|no|wait|οχι|συγγνωμη|σε παρακαλω|ρε|λοιπον|για την ακριβεια)[\s,]+)+/, '').replace(/^(?:can|could) you\s+|^μπορεισ να\s+/, '');
    const yday = /(?<![\p{L}\p{N}])(yesterday|χθεσ|χτεσ)(?![\p{L}\p{N}])/u.test(s);
    const R = (op, w, more) => { const o = whatOf(w); return o.what && !/\d/.test(o.what) ? { op, what: o.what, nth: o.nth, yday, ...more } : null; };
    let m;
    // delete
    if((m = s.match(/^(?:delete|remove|erase|take out|take off|drop|scratch|get rid of|undo|σβησε|βγαλε|αφαιρεσε|διαγραψε)\s+(.+)$/))) return R('delete', m[1]);
    if((m = s.match(/^i\s+(?:didn'?t|did not|never)\s+(?:eat|have|drink|finish)\s+(.+)$/)) || (m = s.match(/^δεν\s+(?:εφαγα|ηπια)\s+(.+)$/))) return R('delete', m[1]);
    // half / a third / double of a logged food: needs "the / my / that" (or "only")
    if((m = s.match(new RegExp(`^(?:i\\s+)?(?:only\\s+)?(?:had|ate|drank|finished|eaten)?\\s*(?:only\\s+)?(${FR})\\s+(?:of\\s+)?(${DET}\\s+.+)$`, 'u')))) return R('scale', m[2], { x: FRAC[m[1].replace(/\s+/g, ' ')] });
    if((m = s.match(new RegExp(`^(?:i\\s+)?only\\s+(?:had|ate|drank)\\s+(${FR})\\s+(?:of\\s+)?(?:an?\\s+)?(.+)$`, 'u')))) return R('scale', m[2], { x: FRAC[m[1].replace(/\s+/g, ' ')] });
    if((m = s.match(new RegExp(`^(?:εφαγα|ηπια)?\\s*(?:μονο\\s+)?(το μισο|τη μιση|την μιση|τα μισα|το τριτο|το ενα τριτο|το τεταρτο)\\s+(?:απο\\s+)?(.+)$`, 'u')))) return R('scale', m[2], { x: FRAC[m[1]] });
    if((m = s.match(/^(?:εφαγα|ηπια)\s+μονο\s+(μισο|μιση|μισα)\s+(.+)$/))) return R('scale', m[2], { x: .5 });
    if((m = s.match(new RegExp(`^(halve|double)\\s+(${DET}\\s+.+)$`)))) return R('scale', m[2], { x: m[1] === 'halve' ? .5 : 2 });
    if((m = s.match(new RegExp(`^cut\\s+(${DET}\\s+.+?)\\s+in\\s+half$`)))) return R('scale', m[1], { x: .5 });
    if((m = s.match(new RegExp(`^(?:make|change|κανε|αλλαξε)\\s+(${DET}\\s+.+?)\\s+(?:to\\s+|σε\\s+)?(${FR})$`, 'u')))) return R('scale', m[1], { x: FRAC[m[2].replace(/\s+/g, ' ')] });
    if((m = s.match(new RegExp(`^(${DET}\\s+.+?)\\s+(?:was|were|ηταν)\\s+(?:only\\s+|μονο\\s+)?(${FR})(?:\\s+(?:of it|portion|a portion|μεριδα))?$`, 'u')))) return R('scale', m[1], { x: FRAC[m[2].replace(/\s+/g, ' ')] });
    // a new amount
    const amt = (q, u, o) => { const n = parseFloat(String(q).replace(',', '.')), uu = u ? unitOf(u) : null; if(!(n > 0)) return null;
      return { ...o, qty: uu && (uu[0] === 'g' || uu[0] === 'ml') ? n * uu[1] : n, unit: uu ? uu[0] : null }; };
    const NOT = '(?:\\s*,?\\s+(?:not|instead of|οχι)\\s+\\d+(?:[.,]\\d+)?\\s*\\p{L}*)?';
    if((m = s.match(new RegExp(`^(?:change|make|set|correct|fix|update|edit|αλλαξε|κανε|διορθωσε)\\s+(.+?)\\s+(?:to|into|=|σε|στα)\\s+${NUMU}${NOT}$`, 'u')))){ const r = R('set', m[1]); return r && amt(m[2], m[3], r); }
    if((m = s.match(new RegExp(`^(${DET}\\s+.+?)\\s+(?:was|were|should be|should have been|is|ηταν|ειναι)\\s+(?:only\\s+|actually\\s+|just\\s+|μονο\\s+)?${NUMU}${NOT}$`, 'u')))){ const r = R('set', m[1]); return r && amt(m[2], m[3], r); }
    if((m = s.match(new RegExp(`^(?:i\\s+)?(?:only\\s+)?(?:had|ate|drank)\\s+(?:only\\s+)?${NUMU}\\s+(?:of\\s+)?(${DET}\\s+.+?)${NOT}$`, 'u')))){ const r = R('set', m[3]); return r && m[2] && amt(m[1], m[2], r); }
    return null;
  }
  // the message sounds like a change to what is logged (for the AI and for "couldn't read it" when there is no AI); a new food is not
  const edity = txt => { const s = N(txt); return !/\?$/.test(s.trim()) && /(?<![\p{L}\p{N}])(delete|remove|erase|take (?:out|off)|get rid of|didn'?t (?:eat|have|drink|finish)|did not (?:eat|have|drink)|only (?:had|ate|drank)|halve|half (?:of )?(?:the|my|that)|change (?:the|my)|correct|edit (?:the|my)|should (?:have )?be(?:en)?|was (?:actually|only)|σβησε|βγαλε|αφαιρεσε|διαγραψε|δεν εφαγα|δεν ηπια|αλλαξε|διορθωσε|το μισο|τη μιση|τα μισα|μονο μισ\p{L}*)(?![\p{L}\p{N}])/u.test(s); };
  // which logged foods the words name: [indexes], all equally good ([] = none). rows: [{ name }]
  function pick(what, rows){
    const ws = words(what).filter(w => !/^(food|foods|thing|entry|item|φαγητο|φαγητα|add|another|more|extra|please)$/.test(w)); if(!ws.length || !rows.length) return [];   // command words never name a food ("add" would match "no salt added")
    const al = alias(what), sc = rows.map(r => { const rw = words(r.name || ''), hit = ws.filter(w => rw.some(x => x.startsWith(stem(w)) || w.startsWith(stem(x)))).length;
      return hit + (al && N(r.name).includes(al) ? 1 : 0) - (hit && rw.length > ws.length + 2 ? .1 : 0); });
    const best = Math.max(...sc); if(!(best >= .9)) return [];
    return sc.map((x, i) => [x, i]).filter(([x]) => x === best).map(([, i]) => i);
  }

  // ---- 3. answered without AI ----
  function quick(txt){
    const s = N(txt).replace(/[!.\s]+$/, '').trim();
    if(/^(thanks?|thank you( so much)?|thx|ty|cheers|ευχαριστω( πολυ)?|ευχαριστουμε|merci|great,? thanks|perfect,? thanks|τελεια,? ευχαριστω)$/.test(s)) return { kind: 'thanks' };
    if(/^(hi|hello|hey|hey there|yo|γεια|γεια σου|γεια σασ|καλημερα|καλησπερα|χαιρετω)$/.test(s)) return { kind: 'hi' };
    const key = /protein|πρωτειν/.test(s) ? 'p' : /carb|υδατανθρακ/.test(s) ? 'c' : /(?<![\p{L}\p{N}])fat|λιπαρ|λιπο/u.test(s) ? 'f' : /calor|kcal|θερμιδ/.test(s) ? 'kcal' : null;
    if(!key || !/^(how (much|many)|what(?:'s| is| was)|ποσ[ηοα]|ποσεσ|ποσουσ|τι)(?![\p{L}\p{N}])/u.test(s) || s.split(' ').length > 9) return null;
    if(/(?<![\p{L}\p{N}])(today|so far|left|remaining|σημερα|μεχρι τωρα|μου μενουν|απομενουν|εμειναν)(?![\p{L}\p{N}])/u.test(s)) return { kind: 'today', key };
    if(/(?<![\p{L}\p{N}])(that|this|it|those|these|was|αυτο|αυτα|ηταν|ειχε)(?![\p{L}\p{N}])/u.test(s)) return { kind: 'last', key };
    return null;
  }

  // a clear request for meal ideas ("what should I eat for dinner?", «τι να φάω;», "ti na fao") with nothing eaten in it: the suggestion
  // request is sent straight away (one request, no classification request before it). Anything less clear is left to the one AI request.
  function wantsIdeas(txt){
    const s = N(txt).replace(/[?!.\s]+$/, '').trim(); if(!s || s.split(' ').length > 14) return false;
    if(/(?<![\p{L}\p{N}])(i ate|i had|i've had|i have had|just had|just ate|had a|ate a|εφαγα|ηπια|τσιμπησα|efaga|ipia)(?![\p{L}\p{N}])/u.test(s)) return false;
    return /(?<![\p{L}\p{N}])(what (should|can|could|do) i (eat|have)|what to eat|anything (good )?to eat|(meal|snack|food|dinner|lunch|breakfast) ideas?|ideas? for (a |my )?(meal|snack|dinner|lunch|breakfast)|suggest (me )?(a |some )?(meal|snack|dinner|lunch|breakfast|something to eat)|τι (να|θα|μπορω να) φαω|τι να τσιμπησω|προτεινε (μου )?(ενα |κατι )?(γευμα|φαγητο|σνακ|βραδινο|μεσημεριανο|πρωινο|κατι να φαω)|ιδεες για (φαγητο|γευμα|σνακ|βραδινο|μεσημεριανο|πρωινο)|ti (na|tha|mporo na) (fao|faw|fa(w|o)) ?)(?![\p{L}\p{N}])/u.test(s);
  }

  // ---- 4. one food's values made consistent, deterministically (replaces the old second "retry" AI call) ----
  // kcal per 100 g missing but protein / carbs / fat known → 4/4/9; absurd values → unknown; macros that do not add up, or a whole-portion total
  // that disagrees with per-100 g × grams → kept but marked doubt ("rough estimate, check"). Missing macros stay null (unknown), never 0.
  // Coaches 4.0 (owner 16 Dec 2026: a 200 g stuffed beef patty came back at 12 g protein per 100 g): meat, fish and eggs never come out below a realistic
  // protein. Below the floor it is raised to it (fat gives back the calories, so kcal stays) and the row says so. A composed dish (sauce, burger with bun,
  // soup, rice…) has no floor, and a value read from a label or the web is left alone ({ floor: false }).
  const W = list => new RegExp('(?<![\\p{L}\\p{N}])(?:' + list + ')(?![\\p{L}\\p{N}])', 'u');
  const PROT_FLOOR = [[W('beef|veal|pork|lamb|mince|minced|steak|patty|patties|meatballs?|μοσχαρ\\p{L}*|βοειο\\p{L}*|χοιριν\\p{L}*|αρνι\\p{L}*|κιμα\\p{L}*|μπιφτεκ\\p{L}*|μπριζολ\\p{L}*'), 16],
    [W('chicken|turkey|κοτοπουλ\\p{L}*|γαλοπουλ\\p{L}*'), 20], [W('salmon|tuna|cod|tilapia|trout|seabass|shrimps?|prawns?|fish|σολομ\\p{L}*|τονος|μπακαλιαρ\\p{L}*|γαριδ\\p{L}*|ψαρι\\p{L}*'), 15], [W('eggs?|αυγ\\p{L}*'), 11]];
  const PROT_NOT = W('sauce|soup|stew|curry|pie|pizza|pasta|rice|salad|wrap|burrito|noodles?|sushi|fries|chips|crisps|bread|bun|roll|sandwich|toast|cake|dumplings?|gravy|broth|stock|oil|plant|vegan|vegetarian|substitute|imitation|burger|nuggets|breaded|battered|fingers|sticks|flavou?red|σαλατα|σουπα|πιτσα|ζυμαρικα|ρυζι|ψωμι|σαντουιτς|σως|μπεργκερ');
  function proteinFloor(it){
    if(it.ml || it.protein == null) return 0;
    const nm = N([it.name_en, it.name, it.text].filter(Boolean).join(' '));
    if(!nm || PROT_NOT.test(nm)) return 0;
    const f = (PROT_FLOOR.find(([re]) => re.test(nm)) || [])[1] || 0;
    return f && it.protein < f && (it.kcal == null || it.kcal >= f * 3.6) ? f : 0;   // kcal too low to hold that much protein = not this kind of food
  }
  function check(x, opt){
    const it = { ...x }, num = v => (v === null || v === undefined || v === '' || !isFinite(+v)) ? null : +v;
    ['kcal', 'protein', 'carbs', 'fat', 'grams', 'total'].forEach(k => { const v = num(it[k]); it[k] = v != null && v >= 0 ? v : null; });
    let doubt = '';
    { const fl = !(opt && opt.floor === false) ? proteinFloor(it) : 0;
      if(fl){ const d = fl - it.protein; it.protein = fl; if(it.fat != null) it.fat = Math.max(0, Math.round((it.fat - d * 4 / 9) * 10) / 10); doubt = 'protein raised'; } }
    const known = ['protein', 'carbs', 'fat'].filter(k => it[k] != null), mk = (it.protein || 0) * 4 + (it.carbs || 0) * 4 + (it.fat || 0) * 9;
    if(it.kcal == null && known.length === 3 && mk > 0){ it.kcal = Math.round(mk); doubt = 'kcal from macros'; }
    if(it.kcal != null && it.kcal > 902){ it.kcal = null; doubt = 'kcal above pure fat'; }
    if(known.length && (it.protein || 0) + (it.carbs || 0) + (it.fat || 0) > 101){ doubt = 'macros above 100 g per 100 g'; }
    if(it.kcal != null && known.length === 3 && !it.ml && Math.abs(mk - it.kcal) > Math.max(40, it.kcal * .3)) doubt = doubt || 'kcal and macros disagree';
    if(it.kcal != null && known.length < 3 && it.kcal > 40) doubt = doubt || 'macros unknown';
    if(it.grams != null && it.grams > 5000){ it.grams = null; doubt = doubt || 'amount too large'; }
    if(it.total != null && it.grams && it.kcal != null){ const calc = it.kcal * it.grams / 100;
      if(Math.abs(calc - it.total) > Math.max(60, Math.max(calc, it.total) * .25)) doubt = doubt || 'total disagrees with per 100 g'; }
    // a stated nutrient ("20g protein") wins over the estimate's protein for that amount
    if(it.stated && it.stated.protein > 0 && it.grams > 0 && it.kcal != null){ const p = Math.round(it.stated.protein / it.grams * 1000) / 10; if(p <= 100) it.protein = p; }
    return { item: it, doubt };
  }
  // usable as a food row: kcal known and at least protein, carbs and fat not all unknown
  const usable = x => x && x.kcal != null && ['protein', 'carbs', 'fat'].some(k => x[k] != null);

  // ---- 5. the short context the AI gets (read-only; the app's own numbers; nothing copied anywhere) ----
  // The day's logged totals are Food Coach's own part: Athlete OS skips 'nutrition' for this coach (supervisor.js) because this line has it.
  // facts(): the food side as plain lines (no rules): Food Coach's own briefing, and what the Gym Coach reads too
  // tree (Athlete Tree): the ids of the branches already open; then only the day itself is here, the rest (usual day, earlier days, supplements, meals, kitchen) are branches
  function facts(tree){
    const out = [];
    try{
      const d = curDay, tg = targetFor(d), tot = dayTotals(d), st = dayStatus(d), today = d === todayKey(), n = (dayLog[d] || []).length;
      const trained = (typeof sessions !== 'undefined' ? sessions : []).some(s => s && s.date === d && s.end);
      // Athlete OS (js/athlete) owns today's schedule, workout and recovery and sends them in AI.knows('food'): not repeated here. Without it,
      // or for another day you are logging, the plain Gym / Rest Day label is used.
      if(!(today && typeof AthleteContext !== 'undefined')) out.push(`${today ? 'Today' : 'Day being logged ' + d}: ${st.type === 'gym' ? 'training day' + (trained ? ' (workout done)' : st.time ? ` (gym at ${st.time})` : '') : 'rest day'}.`);
      out.push(n ? `Logged so far (${n} entries; may be incomplete — unlogged food is unknown, never a deficit): ${Math.round(tot.kcal)} kcal, P ${Math.round(tot.p)} g, C ${Math.round(tot.c)} g, F ${Math.round(tot.f)} g.` : 'Nothing logged yet for this day (unknown, not zero eaten).');
      // every logged entry of the day, so the coach can say where the fat / protein / kcal came from; only what is in the diary counts as eaten
      if(n && !(tree && today && tree.includes('today'))){ const rows = (dayLog[d] || []).slice().sort((x, y) => String(x && x.time || '').localeCompare(String(y && y.time || ''))).slice(0, 40)
          .map(e => `${e.time || '?'} ${String(e.name || '?').slice(0, 40)} ${e.amt != null ? Math.round(e.amt) + (e.unit === 'ml' ? ' ml' : ' g') : ''}: ${Math.round(e.kcal || 0)} kcal, P ${Math.round(e.p || 0)}, C ${Math.round(e.c || 0)}, F ${Math.round(e.f || 0)}`);
        out.push(`Logged foods (the only foods eaten; foods you suggested or listed in the chat that are not here were NOT eaten):\n${rows.join('\n')}\n`); }
      // the usual day: average of up to 7 earlier days that have entries, so "more than usual" can be answered
      const full = typeof AthleteState !== 'undefined' && AthleteState.counts ? AthleteState.counts : () => true, prev = Object.keys(dayLog).filter(k => k < d && (dayLog[k] || []).length && full(k)).sort().slice(-7);   // half-logged days are not a usual day
      if(prev.length && !tree){ const sum = prev.reduce((a, k) => { const x = dayTotals(k); return { k: a.k + x.kcal, p: a.p + x.p, c: a.c + x.c, f: a.f + x.f }; }, { k: 0, p: 0, c: 0, f: 0 }), m = prev.length;
        out.push(`Usual logged day (average of ${m} earlier days with entries): ${Math.round(sum.k / m)} kcal, P ${Math.round(sum.p / m)} g, C ${Math.round(sum.c / m)} g, F ${Math.round(sum.f / m)} g.`); }
      // micronutrients, the last 3 days' foods, supplements, saved meals and the fridge: all read-only, all in the app's own words
      if(n && (tot.fib || tot.na || tot.k)) out.push(`Fiber ${Math.round(tot.fib || 0)} g, sodium ${Math.round(tot.na || 0)} mg, potassium ${Math.round(tot.k || 0)} mg so far.`);
      const back = Object.keys(dayLog).filter(k => k < d && (dayLog[k] || []).length).sort().slice(-3);
      if(!tree) back.forEach(k => { const x = dayTotals(k); out.push(`Earlier ${k}: ${Math.round(x.kcal)} kcal, P ${Math.round(x.p)}, C ${Math.round(x.c)}, F ${Math.round(x.f)} — ${(dayLog[k] || []).slice(0, 25).map(e => `${String(e.name || '?').slice(0, 30)} ${Math.round(e.kcal || 0)} kcal F${Math.round(e.f || 0)}`).join('; ')}.`); });
      if(!tree){ try{ if(typeof supps !== 'undefined' && supps.length){ const tk = typeof takesOf === 'function' ? supps.map(x => `${String(x.name || '?').slice(0, 30)}${x.dose ? ' ' + x.dose : ''} (${takesOf(d, x.id).length ? 'taken' : 'not taken'})`) : []; if(tk.length) out.push(`Supplements on ${d}: ${tk.slice(0, 15).join(', ')}.`); } }catch(e){}
      try{ if(typeof SuppAdvice !== 'undefined' && typeof supps !== 'undefined' && supps.length){ const fl = SuppAdvice.review().flags.filter(x => x.level === 'discourage' || x.level === 'caution').slice(0, 4); if(fl.length) out.push(`Supplement notes (from their records, js/supp-advice.js): ${fl.map(x => x.txt).join(' ')}`); } }catch(e){}   // owner 20 Dec 2026
      try{ if(typeof meals !== 'undefined' && meals.length) out.push(`Saved meals: ${meals.slice(0, 20).map(m => String(m.name || '?').slice(0, 30)).join(', ')}.`); }catch(e){}
      try{ const fr = typeof liveItems === 'function' ? liveItems() : []; if(fr.length) out.push(`In the fridge: ${fr.slice(0, 30).map(x => `${String(x.info.name).slice(0, 30)} ${Math.round(x.it.qty)}${x.info.unit === 'ml' ? ' ml' : ' g'}`).join(', ')}.`); }catch(e){} }
      if(tg) out.push(`Targets: ${tg.k} kcal, P ${tg.p} g, C ${tg.c} g, F ${tg.f} g.`);
    }catch(e){}
    return out.join(' ');
  }
  function context(txt, ch){
    const K = ch && typeof Supervisor !== 'undefined' && Supervisor.tree ? Supervisor.tree(ch.id, txt, {}) : null;   // Athlete Tree: the branches this message opens, in place of the sheet
    if(K){ let r = ''; try{ r = AI.dietRules(); }catch(e){} return facts(K.ids) + (K.ids.includes('today') ? ' Only the logged foods listed for today count as eaten; foods you suggested or listed in the chat that are not there were NOT eaten.' : '') + r + K.text; }
    let rules = ''; try{ rules = AI.dietRules() + AI.knows('food'); }catch(e){}
    return facts() + rules;
  }

  // ---- 6. chat memory on this phone ----
  const CHAT_MS = 7 * 864e5, CHAT_MAX = 200;
  function chatLoad(){ const c = Store.load('coachChat', null); if(!c || !Array.isArray(c.msgs) || Date.now() - (c.at || 0) > CHAT_MS) return null; return c; }
  function chatSave(msgs, extra){ const c = Store.load('coachChat', null) || {};
    return Store.save('coachChat', { ...c, ...(extra || {}), at: Date.now(), msgs: (msgs || []).slice(-CHAT_MAX) }); }
  // a check-in card (coach.js checkin(): Monday's "New week" and the rest) kept with the chat: it is shown once a day, so a restart must not lose it.
  // Saved as data only ({ key, text, ask, chart, done }); coach.js rebuilds the card and its buttons. Damaged entries are dropped.
  const CI_CHART = ['kcal', 'protein', 'recovery', 'sets', 'strength', 'weight'], str = (v, n) => typeof v === 'string' && v ? v.slice(0, n) : null;
  function ciLoad(x){ const c = x && x.ci; if(!c || typeof c !== 'object') return null; const key = str(c.key, 120), text = str(c.text, 600), ask = str(c.ask, 600); if(!key || !text || !ask) return null;
    const ch = c.chart && CI_CHART.includes(c.chart.kind) ? { kind: c.chart.kind, ...(c.chart.days > 0 && c.chart.days <= 90 ? { days: Math.round(c.chart.days) } : {}) } : null;
    const day = typeof c.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.day) ? c.day : null;   // Coaches 3.0 B1: the "Was that everything?" day
    // Coaches 3.0 B2: the target change (numbers in range only) and the age question
    const okT = x => x && ['k', 'p', 'c', 'f'].every(k => isFinite(+x[k]) && +x[k] >= 0 && +x[k] <= 9000), tgt = c.tgt && okT(c.tgt.gym) && okT(c.tgt.rest) ? { gym: { k: +c.tgt.gym.k, p: +c.tgt.gym.p, c: +c.tgt.gym.c, f: +c.tgt.gym.f }, rest: { k: +c.tgt.rest.k, p: +c.tgt.rest.p, c: +c.tgt.rest.c, f: +c.tgt.rest.f } } : null;
    // Learning 1.0 batch 5: the Monday review's "What I Learned About You" lines (up to 3) and its one tip
    const learned = Array.isArray(c.learned) ? c.learned.map(v => str(v, 200)).filter(Boolean).slice(0, 3) : [], hint = c.hint && /^[a-z]{2,12}$/.test(c.hint.k || '') && str(c.hint.text, 300) ? { k: c.hint.k, text: str(c.hint.text, 300) } : null;
    return { key, text, ask, chart: ch, done: str(c.done, 80) || '', ...(day ? { day } : {}), ...(tgt ? { tgt } : {}), ...(c.age === true ? { age: true } : {}), ...(c.away && /^\d{4}-\d{2}-\d{2}$/.test(c.away.from || '') ? { away: { from: c.away.from, days: +c.away.days || 0, ...(c.away.rev ? { rev: 1 } : {}), ...(/^\d{4}-\d{2}-\d{2}$/.test(c.away.last || '') ? { last: c.away.last } : {}) } } : {}), ...(typeof c.page === 'string' && typeof AthleteCheckins !== 'undefined' && Object.hasOwn(AthleteCheckins.PAGES, c.page) ? { page: c.page } : {}), ...(learned.length ? { learned } : {}), ...(hint ? { hint } : {}) }; }
  const ciKeep = (ci, done) => { const d = ciLoad({ ci: { ...(ci || {}), done } }); return d ? { who: 'bot', ci: d } : null; };
  const chatClear = () => { const c = Store.load('coachChat', null); Store.save('coachChat', c && c.lat ? { lat: c.lat, at: 0, msgs: [] } : null); };

  // ---- 7. how fast answers are (this phone only; times and the path, never the text) ----
  const LAT_MAX = 200;
  function track(path, ms, calls){ try{ const c = Store.load('coachChat', null) || { msgs: [], at: 0 }; const l = (c.lat || []).concat([[path, Math.round(ms), calls | 0]]).slice(-LAT_MAX);
    Store.save('coachChat', { ...c, lat: l }); }catch(e){} }
  function pct(a, p){ if(!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(p / 100 * s.length) - 1)]; }
  function stats(){ const l = ((Store.load('coachChat', null) || {}).lat || []), by = {};
    l.forEach(([p, ms, c]) => { (by[p] = by[p] || { ms: [], calls: 0 }).ms.push(ms); by[p].calls += c; });
    const row = a => ({ n: a.ms.length, p50: pct(a.ms, 50), p95: pct(a.ms, 95), callsPerAnswer: a.ms.length ? Math.round(a.calls / a.ms.length * 100) / 100 : 0 });
    return { all: row({ ms: l.map(x => x[1]), calls: l.reduce((a, x) => a + x[2], 0) }), ...Object.fromEntries(Object.entries(by).map(([k, v]) => [k, row(v)])) }; }

  // Coaches 3.0 A5: known food brands in a message (Greek letters, Latin or Greeklish, any spelling) → [{ name, what }] (at most 4)
  function brands(txt){
    if(typeof FOOD_BRANDS === 'undefined') return [];
    const f = typeof Search !== 'undefined' && Search.fold ? Search.fold : N, fw = s => ' ' + String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').map(f).join(' ') + ' ';
    const s = fw(txt), out = [];
    FOOD_BRANDS.forEach(b => { if(out.length < 4 && b.al.some(a => s.includes(fw(a)))) out.push({ name: b.name, what: b.what }); });
    return out;
  }
  // the prompt line for the brands found ('' when none)
  const brandHint = txt => { const b = brands(txt); return b.length ? `\nBrands the message may name (what they make; use that brand's real product for estimates): ${b.map(x => `${x.name} = ${x.what}`).join('; ')}.` : ''; };
  return { brands, brandHint, ciKeep, ciLoad, parse, correction, edit, edity, pick, quick, wantsIdeas, when, hasAmount, isFiller, isTalk, alias, FILLER, check, usable, facts, context, chatLoad, chatSave, chatClear, track, stats, pct };
})();
