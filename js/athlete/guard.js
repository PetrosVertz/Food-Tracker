// Athlete Profile part 2 · the answer checker (plain code, no AI). Food Track · Gym Buddy — plain browser script, after memory.js.
// The AI is told the food rules and the injuries, but an answer is never trusted blindly. Here the app checks what a coach proposes before the
// user sees it:
//   injuries()        ONE list of what hurts: the Gym Coach's muscle marks (red / orange, js/gym.js injFlags) + open injuries the user told a coach
//                     (memory kind 'injury', mapped to a muscle group by its words). Read-only: each stays owned by its own list.
//   partsOf(text)     every muscle a text names (partOf: only the first) · weight(entry) how strongly it counts today · hurt(groups)
//   avoid()           → a test for "does this exercise load something that hurts now" (What Next, swaps, weight increases)
//   workoutRisk(ids)  which exercises of a workout load a muscle on that list (≥ 20% of the exercise's work, from the exercise's own muscle map)
//   foodRules()       the user's allergies (strict) and foods they avoid, as words to look for in English and Greek
//   foodHits(text)    which rules a food name / a line of text breaks
//   ideas(meals) / recipe(r)   Engines 1.0: the same check on meal ideas and recipes: something from the allergy list is left out, an avoided food gets a note
//   reply(text)       a short plain note when a coach's reply suggests something on the allergy / avoid list (not when it says to avoid it)
//   certain(text)     Learning 1.0 batch 6: a note when a reply sounds certain where the Athlete Picture is still learning
//   recovery(text)    item 14: a note when a reply calls a muscle ready that RECOVERY+ says is recovering / unknown, or forbids training as a rule
// Nothing here changes saved data.

const AthleteGuard = (() => {
  const DAY = 864e5, SHARE = 20;
  // Everything below is compared in small letters without Greek accents ("Αμύγδαλα" → "αμυγδαλα")
  const low = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'");
  // words per allergy / avoid chip (stems: "almond" also finds "almonds"; a word with $ at the end counts only as the whole word, so "cream"
  // is not found in "creamy"); free text the user typed is used as it is
  const WORDS = {
    peanuts: ['peanut', 'satay', 'φιστικι', 'φιστικο', 'φυστικι', 'φυστικο', 'αραπικ'],
    tree_nuts: ['almond', 'walnut', 'cashew', 'hazelnut', 'pistachio', 'pecan', 'macadamia', 'brazil nut', 'pine nut', 'nut', 'nutella', 'marzipan', 'praline', 'frangipane', 'baklava', 'trail mix', 'αμυγδαλ', 'καρυδι', 'κασιους', 'φουντουκ', 'ξηροι καρπ', 'ξηρους καρπ', 'ξηρων καρπ', 'κουκουναρ', 'πεκαν', 'μακανταμι', 'μακαντεμι', 'μπακλαβ', 'νουτελα', 'πραλιν', 'κελυφωτ'],
    milk: ['milk$', 'cheese', 'yogurt', 'yoghurt', 'butter$', 'buttermilk', 'cream$', 'whey', 'casein', 'feta', 'mozzarella', 'parmesan', 'cottage', 'kefir', 'halloumi', 'ricotta', 'mascarpone', 'cheddar', 'gouda', 'brie', 'skyr', 'quark', 'labneh', 'tzatziki', 'custard', 'bechamel', 'cappuccino', 'latte', 'flat white', 'milkshake', 'tiramisu', 'cheesecake', 'alfredo',
      'γαλα', 'τυρι', 'τυρια', 'τυρο', 'γιαουρτ', 'βουτυρ', 'κρεμα', 'φετα', 'κεφιρ', 'χαλουμι', 'μοτσαρελ', 'παρμεζαν', 'γραβιερ', 'κασερι', 'ανθοτυρ', 'μυζηθρ', 'τζατζικ', 'παγωτ', 'μπεσαμελ', 'καπουτσιν', 'γκουντα', 'τσενταρ', 'κεφαλογραβιερ', 'ρικοτα', 'σαντιγι', 'τσιζκεικ', 'μπρι$', 'τιραμισου', 'αιρανι', 'σαγανακι', 'μιλκσεικ', 'καλιτσουνι'],
    eggs: ['egg', 'omelet', 'mayonnaise', 'mayo', 'meringue', 'frittata', 'quiche', 'french toast', 'hollandaise', 'shakshuka', 'carbonara', 'αυγ', 'ομελετ', 'μαγιονεζ', 'μαρεγκ', 'καρμποναρ', 'στραπατσαδ', 'σακσουκ'],
    fish: ['fish', 'salmon', 'tuna', 'cod', 'sardine', 'anchov', 'mackerel', 'trout', 'sea bass', 'sea bream', 'haddock', 'halibut', 'tilapia', 'herring', 'hake', 'swordfish', 'monkfish', 'caviar', 'sashimi', 'taramosalata', 'ψαρι', 'ψαρια', 'ψαρο', 'σολομ', 'τονο', 'μπακαλιαρ', 'σαρδελ', 'γαυρ', 'σκουμπρ', 'πεστροφ', 'λαβρακ', 'τσιπουρα', 'τσιπουρες', 'ρεγγα', 'αντζουγ', 'ιππογλωσσ', 'μερλουκ', 'τιλαπι', 'βατραχοψαρ', 'αυγοταραχ', 'ξιφια', 'ταραμ', 'χαβιαρ'],
    shellfish: ['shrimp', 'prawn', 'crab', 'lobster', 'langoustine', 'crayfish', 'scampi', 'mussel', 'clam', 'oyster', 'scallop$', 'squid', 'octopus', 'calamari', 'shellfish', 'γαριδ', 'καβουρι', 'καβουρο', 'καβουρας', 'αχιβαδ', 'αστακ', 'καραβιδ', 'μυδια', 'μυδι$', 'στρειδ', 'χτενι', 'καλαμαρ', 'χταποδ', 'οστρακοειδ', 'θαλασσιν'],
    soy: ['soy', 'soya', 'soybean', 'soymilk', 'soyburger', 'tofu', 'edamame', 'tempeh', 'miso', 'tamari$', 'natto', 'σογι', 'τοφου', 'τεμπε$', 'ενταμαμε', 'ναττο', 'σουπα μισο', 'παστα μισο'],
    gluten: ['gluten', 'wheat', 'bread$', 'breadcrumb', 'breadstick', 'flatbread', 'cornbread', 'shortbread', 'toast$', 'sandwich', 'baguette', 'bun', 'pasta', 'spaghetti', 'macaroni', 'penne', 'fusilli', 'lasagn', 'noodle', 'ramen', 'orzo', 'flour', 'barley', 'rye', 'couscous', 'bulgur', 'semolina', 'seitan', 'bagel', 'tortilla', 'wrap$', 'pita$', 'pitta', 'cracker', 'croissant', 'pastry', 'pizza', 'cake$', 'cookie', 'biscuit', 'muffin', 'brownie', 'pancake', 'waffle', 'beer',
      'γλουτεν', 'σιταρ', 'ψωμ', 'ζυμαρικ', 'μακαρον', 'σπαγγετ', 'λαζανι', 'νουντλ', 'αλευρ', 'κριθαρ', 'πιτα', 'πιτες', 'κουσκους', 'πλιγουρ', 'σιμιγδαλ', 'τραχαν', 'χυλοπιτ', 'τοστ$', 'σαντουιτς', 'φρυγανι', 'παξιμαδ', 'κουλουρ', 'κρουασαν', 'πιτσα', 'πιτσες', 'σπανακοπιτ', 'τυροπιτ', 'μπουγατσ', 'μπισκοτ', 'κεικ', 'παστιτσι', 'μπυρ', 'μπιρα', 'μπιρες', 'μπειγκελ', 'μπαγκετ', 'σικαλη', 'κρακερ', 'τηγανιτες', 'τηγανιτα$', 'βαφλ', 'μαφιν', 'τορτιγ', 'φοκατσι', 'σφολιατ', 'πεννε', 'φιδε$', 'hot dog', 'χοτ ντογκ', 'σορτμπρεντ'],
    sesame: ['sesame', 'tahini', 'hummus', 'houmous', 'halva', 'σουσαμ', 'ταχιν', 'χουμους', 'χαλβα', 'παστελι'],
    pork: ['pork', 'bacon', 'ham', 'prosciutto', 'chorizo', 'salami', 'pepperoni', 'pancetta', 'χοιριν', 'μπεικον', 'ζαμπον', 'προσουτο', 'πανσετ', 'σαλαμι'],
    beef: ['beef', 'steak', 'veal', 'brisket', 'ribeye', 'sirloin', 'μοσχ', 'μπριζολ'],
    lamb: ['lamb', 'mutton', 'αρνι', 'αρνισ'],
    alcohol: ['beer', 'wine', 'vodka', 'whisky', 'whiskey', 'rum', 'gin', 'alcohol', 'μπυρ', 'κρασ', 'βοτκα', 'ουισκι', 'αλκοολ', 'ουζο', 'τσιπουρο'],
    mushrooms: ['mushroom', 'μανιταρ'],
    molluscs: ['mussel', 'clam', 'oyster', 'scallop$', 'squid', 'octopus', 'calamari', 'snail', 'cuttlefish', 'αχιβαδ', 'μυδια', 'μυδι$', 'στρειδ', 'χτενι', 'καλαμαρ', 'χταποδ', 'σουπια', 'σαλιγκαρ', 'θαλασσιν'],
    celery: ['celery', 'celeriac', 'σελιν'], mustard: ['mustard', 'μουσταρδ'], lupin: ['lupin', 'lupine', 'λουπιν'],
    sulphites: ['sulphite', 'sulfite', 'wine', 'dried apricot', 'θειωδ', 'κρασ'],
    chicken: ['chicken', 'κοτοπουλ', 'κοτοσουπ'], onions: ['onion', 'shallot', 'leek', 'κρεμμυδ', 'πρασα', 'πρασο'],
    spicy: ['chili', 'chilli', 'jalapeno', 'sriracha', 'cayenne', 'hot sauce', 'καυτερ', 'τσιλι', 'μπουκοβο'],
    vegetarian: ['chicken', 'beef', 'pork', 'lamb', 'turkey', 'bacon', 'ham', 'steak', 'fish', 'salmon', 'tuna', 'shrimp', 'prawn', 'κοτοπουλ', 'μοσχ', 'χοιριν', 'αρνι', 'γαλοπουλ', 'ψαρι', 'ψαρια', 'σολομ', 'τονο', 'γαριδ', 'ζαμπον', 'μπεικον'],
    pescatarian: ['chicken', 'beef', 'pork', 'lamb', 'turkey', 'bacon', 'ham', 'steak', 'κοτοπουλ', 'μοσχ', 'χοιριν', 'αρνι', 'γαλοπουλ', 'ζαμπον', 'μπεικον'],
  };
  WORDS.vegan = [...WORDS.vegetarian, ...WORDS.milk, ...WORDS.eggs, 'honey', 'μελι'];
  WORDS.seafood = [...WORDS.fish, ...WORDS.shellfish, ...WORDS.molluscs]; WORDS.dairy = [...WORDS.milk]; WORDS.lactose = [...WORDS.milk];
  WORDS.halal = [...WORDS.pork, ...WORDS.alcohol]; WORDS.kosher = [...WORDS.pork, ...WORDS.shellfish, ...WORDS.molluscs];
  // Engines 1.0 fix 2: dishes and products that USUALLY contain it (a recipe can differ). Checked for allergies only, never for a food they just avoid.
  const MAYBE = {
    peanuts: ['nut', 'trail mix', 'ξηροι καρπ', 'ξηρους καρπ'],
    tree_nuts: ['pesto', 'granola', 'muesli', 'nougat', 'amaretto', 'πεστο', 'γρανολα', 'μουσλι'],
    milk: ['pizza', 'pesto', 'chocolate', 'ice cream', 'risotto', 'lasagn', 'moussaka', 'pastitsio', 'croissant', 'pancake', 'waffle', 'cake$', 'cookie', 'brownie', 'muffin', 'carbonara', 'πιτσα', 'πεστο', 'σοκολατ', 'σπανακοπιτ', 'μπουγατσ', 'λαζανι', 'μουσακα', 'παστιτσι', 'κρουασαν', 'κεικ', 'καρμποναρ'],
    eggs: ['pancake', 'waffle', 'custard', 'cake$', 'muffin', 'brownie', 'cookie', 'tiramisu', 'aioli', 'pastitsio', 'moussaka', 'lasagn', 'παστιτσι', 'μουσακα', 'κεικ', 'τσουρεκ', 'χυλοπιτ'],
    fish: ['sushi', 'caesar', 'worcestershire', 'paella', 'bouillabaisse', 'σουσι', 'παεγια', 'θαλασσιν'],
    shellfish: ['paella', 'bouillabaisse', 'seafood', 'παεγια'], molluscs: ['paella', 'seafood', 'παεγια'],
    soy: ['teriyaki', 'ramen', 'vegan mince', 'τεριγιακι'],
    gluten: ['cereal', 'cornflakes', 'muesli', 'granola', 'soy sauce', 'gnocchi', 'moussaka', 'breaded', 'burger', 'gyro', 'pie', 'μπεργκερ', 'χαμπουργκερ', 'πανε$', 'δημητριακ', 'παναρισμ', 'νιοκι', 'μουσακα'],
    sesame: ['falafel', 'bagel', 'κουλουρ', 'φαλαφελ'],
    celery: ['stock cube', 'κυβ'], mustard: ['mayo', 'μαγιονεζ'],
  };
  // names that carry a rule word but are another food. The part that IS a food stays ("almond milk" is not dairy, but it is almond).
  const PLANT = 'oat|soya|soy|almond|coconut|rice|cashew|hemp|pea|hazelnut|macadamia|pistachio', E = '(?![\\p{L}])', B = '(?<![\\p{L}])';
  const SAME = [
    [new RegExp(`${B}(${PLANT})[\\s-]+(?:based\\s+)?(?:milk|yogh?urt|cream|cheese|butter|latte|kefir)${E}`, 'gu'), (m, k) => k === 'coconut' ? ' coco ' : ` ${k} `],
    [/(peanut|sunflower|pumpkin|seed|cocoa|cacao|apple|shea|nut)\s+butter/g, '$1 spread'], [/butter\s?beans?|butternut|butterfly|butterhead/g, ' '], [/cream of (rice|wheat|tartar)/g, '$1'], [/milk thistle/g, ' '],
    [/eggplants?/g, ' '], [/oyster mushrooms?/g, 'mushroom'], [/(tiger nuts?|nutmeg|dough\s?nuts?|coconuts?)/g, ' '], [/go(ing|es)? nuts/g, ' '], [/[\p{L}]+-style/gu, ' '], [/(ginger|root) beer/g, ' '], [/wine vinegar/g, 'vinegar'],
    [/(rice|corn|oat|lentil|chickpea|quinoa|buckwheat|glass|almond|coconut|tapioca|potato|cauliflower|zucchini|courgette|egg)[\s-]+(based\s+)?(cakes?|noodles?|pasta|tortillas?|crackers?|flour|wraps?|pizza|bread|crust)/g, (m, k) => k === 'almond' || k === 'coconut' ? (k === 'coconut' ? ' ' : ' almond ') : k === 'egg' ? m : ' '],
    [/lettuce wraps?|wrap(s|ped|ping)? (it |this |that |things |the )?up/g, ' '], [/(turkey|chicken|beef|veggie)\s+(bacon|ham|sausages?|pepperoni|salami)/g, '$1'], [/(tuna|salmon|swordfish|fish|pork|lamb|cauliflower|mushroom)\s+steaks?/g, '$1'],
    [/(γαλα|γαλατος|γαλακτος|γιαουρτι?|κρεμα|τυρι|βουτυρο|αλευρι)\s+(απο\s+)?(αμυγδαλ|βρωμ|σογι|καρυδας|καρυδα|ρυζι|φουντουκ|κασιους|κακαο|ρεβιθ|καλαμποκ)/gu, (m, a, b2, k) => /καρυδα/.test(k) ? ' ' : ' ' + k], [/φ[ιυ]στικοβουτυρ/g, 'φιστικι'], [/αμυγδαλοβουτυρ/g, 'αμυγδαλ'], [/(μοσχαρ\p{L}*|αρν\p{L}*)\s+γαλακτος/gu, '$1'], [/μαρουλι\p{L}*\s+βουτυρου/gu, ' '], [/αυγα\s+ψαριου/g, 'ψαρι'],
    [/(νουντλς?|τορτιγι?\p{L}*|ζυμαρικα|μακαρονια|κρακερ|αλευρι)\s+(απο\s+|με\s+)?(ρυζι|καλαμποκ|φαγοπυρ|φακ|ρεβιθ)\p{L}*/gu, ' '], [/καρυδα(ς)?(?![\p{L}])/gu, ' '],
    [/φ[ιυ]στικι(α)?\s+αιγιν\p{L}*/gu, 'κελυφωτ'], [/φετα\s+(απο\s+)?(ψωμ|γαλοπ|ζαμπ|μπεικ|πιτσ|κεικ|τοστ|καρπουζ|πεπον|κοτοπ|μοσχ|λεμον|ανανα|πορτοκ|σολομ|καπνιστ)/gu, ' $2'],
  ];
  // "<rule>-free …": says so on the label. Only that rule is let off, for the food it stands next to. A milk allergy is not safe with lactose-free
  // milk (it still has the milk protein), so "lactose-free" counts only for a typed lactose rule.
  const FREEOF = { gluten: 'gluten|wheat', milk: 'dairy|milk', dairy: 'dairy|milk', lactose: 'dairy|milk|lactose', eggs: 'egg', fish: 'fish', shellfish: 'shellfish', soy: 'soya?', tree_nuts: 'nut', peanuts: 'peanut|nut', sesame: 'sesame', vegan: 'dairy|milk|egg', alcohol: 'alcohol' };
  const FREEOFEL = { gluten: 'γλουτενη', milk: 'γαλακτοκομικα|γαλα', dairy: 'γαλακτοκομικα|γαλα', lactose: 'λακτοζη|γαλακτοκομικα|γαλα', eggs: 'αυγ[οα]', alcohol: 'αλκοολ' };
  const ANIMAL = new Set(['milk', 'dairy', 'lactose', 'eggs', 'fish', 'shellfish', 'molluscs', 'seafood', 'pork', 'beef', 'lamb', 'chicken', 'vegetarian', 'pescatarian', 'vegan', 'halal', 'kosher']);
  const FOODW = '(?:\\s+(?!and |with |or |on |in |for )[\\p{L}-]+){1,3}';
  function prep(text, key){
    let s = low(text); SAME.forEach(([re, to]) => { s = s.replace(re, to); });
    if(ANIMAL.has(key)) s = s.replace(new RegExp(`${B}(vegan|plant[\\s-]based|veggie|meat[\\s-]free|dairy[\\s-]free vegan)${FOODW}`, 'gu'), ' ');
    const f = FREEOF[key], fe = FREEOFEL[key];
    if(f) s = s.replace(new RegExp(`(?:[\\p{L}]+\\s+)?[\\p{L}]+\\s*[(,]\\s*(?:${f})[\\s-]free\\)?`, 'gu'), ' ').replace(new RegExp(`${B}(?:${f})[\\s-]free(?:${FOODW})?`, 'gu'), ' ');
    if(fe) s = s.replace(new RegExp(`[\\p{L}]+\\s+(?:[\\p{L}]+\\s+)?χωρις\\s+(?:${fe})${E}|χωρις\\s+(?:γλουτενη|λακτοζη)${E}`, 'gu'), ' ');
    return s;
  }

  // what someone types → the rule it means ("nuts" is every nut, "dairy" is every milk food). Longer texts stay a plain word.
  const FILL = /(?<![\p{L}])(allerg(y|ic|ies)|intoleran(t|ce)|to|i am|i'm|all|any|foods?|products?|αλλεργια|αλλεργικ\p{L}*|δυσανεξια|σε|στα|στο|στη|στην|προϊοντα|προιοντα)(?![\p{L}])/gu;
  const ALIAS = [[/^(tree )?nuts?$|^ξηρ\p{L}* καρπ\p{L}*$/u, ['tree_nuts', 'peanuts']], [/^pea ?nuts?$|^φ[ιυ]στικια?$/, ['peanuts']], [/^(cow'?s )?milk$|^dairy$|^γαλα$|^γαλακτοκομικ\p{L}*$/u, ['milk']], [/^lactose$|^λακτοζη$/, ['lactose']],
    [/^gluten$|^wheat$|^co?eliac( disease)?$|^γλουτενη$|^σιταρι$|^κοιλιοκακη$/, ['gluten']], [/^eggs?$|^αυγ[οα]$/, ['eggs']], [/^fish$|^ψαρια?$/, ['fish']], [/^shellfish$|^οστρακοειδη$/, ['shellfish']], [/^sea ?food$|^θαλασσινα$/, ['seafood']],
    [/^soya?$|^σογια$/, ['soy']], [/^sesame$|^σουσαμι$/, ['sesame']], [/^pork$|^χοιρινο$/, ['pork']], [/^beef$|^μοσχαρι$/, ['beef']], [/^mushrooms?$|^μανιταρια?$/, ['mushrooms']], [/^onions?$|^κρεμμυδια?$/, ['onions']], [/^alcohol$|^αλκοολ$/, ['alcohol']]];
  const NONE = /^(none|no|nope|nothing|n\/?a|nil|not? any|καμια|κανενα|τιποτα|οχι)$/;
  const stem = w => /[α-ω]/.test(w) ? (w.length >= 6 ? w.replace(/(ιεσ|ους|ες|ια|ων|ου|ος|ας|ης|ι|α|ο|η)$/, '') : w) : w.length > 4 ? w.replace(/(ies|es|s)$/, '') : w;

  function foodRules(){
    const fp = (typeof profile !== 'undefined' && profile && profile.foodPrefs) || {}, out = [];
    const extra = s => String(s || '').split(/[,;\n]/).map(x => x.trim()).filter(x => low(x).length >= 3 && !NONE.test(low(x)));
    const add = (k, strict, show) => { if(WORDS[k]) out.push({ key: k, strict, words: WORDS[k], maybe: strict ? MAYBE[k] || [] : [], ...(show ? { show } : {}) }); };
    const typed = (x, strict) => { const w = low(x).replace(FILL, ' ').replace(/\s+/g, ' ').trim() || low(x), a = ALIAS.find(([re]) => re.test(w));
      if(a) a[1].forEach(k => add(k, strict, low(x))); else out.push({ key: low(x), strict, words: [stem(w)], maybe: [] }); };
    (fp.allergies || []).forEach(k => add(k, true)); extra(fp.allergyText).forEach(x => typed(x, true));
    (fp.avoid || []).forEach(k => add(k, false)); extra(fp.avoidText).forEach(x => typed(x, false));
    return out;
  }
  const label = r => { if(r.show) return r.show; const k = (r.strict ? 'fpA_' : 'fpD_') + r.key; try{ const v = t(k); return v && v !== k ? v : r.key; }catch(e){ return r.key; } };
  // where a rule's words stand in a prepared text → [{ at, end, maybe }]
  // words match at a word start ("egg" finds "eggs", not "veggie"; "μυδι" is not in "κρεμμυδι"); short English words and words with $ need the whole word;
  // long Greek stems also match inside one word (γαριδομακαροναδα)
  const RX = new Map();
  function rx(w){ let re = RX.get(w); if(re) return re; const whole = w.endsWith('$') || (/^[a-z]{1,3}$/.test(w)), b = w.replace(/\$$/, ''), el = /[α-ω]/.test(b);
    re = new RegExp((el && b.length >= 6 ? '' : B) + b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (whole ? `(?:s|es)?${E}` : ''), 'gu'); RX.set(w, re); return re; }
  function find(s, r){ const out = []; const run = (l, maybe) => (l || []).forEach(w => { const re = rx(w); re.lastIndex = 0; let m; while((m = re.exec(s))){ out.push({ at: m.index, end: m.index + m[0].length, maybe }); if(!m[0].length) re.lastIndex++; } });
    run(r.words, false); run(r.maybe, true); return out; }
  // the rules a food name / text breaks → [{ key, strict, label, maybe? }]   (maybe = it usually contains it, e.g. pesto and nuts)
  function foodHits(text, rules){
    rules = rules || foodRules(); const hit = []; if(!String(text || '').trim()) return hit;
    rules.forEach(r => { const f = find(prep(text, r.key), r); if(f.length && !hit.some(h => h.key === r.key && h.strict === r.strict)) hit.push({ key: r.key, strict: r.strict, label: label(r), ...(f.every(x => x.maybe) ? { maybe: true } : {}) }); });
    return hit;
  }

  // ---- a coach's reply: is a food on the list SUGGESTED, or is the sentence telling them to avoid it? ----
  // phrases with a "no / not" in them that say nothing about the food
  const IDIOM = new RegExp(`${B}(?:no (?:worries|worry|problem|stress|rush|time|idea|matter|doubt|more than|less than|need to|cooking|excuses?)|(?:do not|don't) (?:worry|stress|need|have time|have to|forget|overthink|mind)|not (?:bad|only|just|that|too|very|so|enough|sure|yet|hungry|late)|\\p{L}+n't (?:bad|only|just|that|too|very|so|enough|late|yet)|(?:not|never|don't|do not) rule out|can't go wrong(?: with)?|why not|(?:never |don't |do not )?(?:skip(?:ping)?|without) (?:breakfast|lunch|dinner|meals?|a meal|too much|much|any (?:prep|cooking|effort))|if not|δεν πειραζει|μην ανησυχεις|μην ξεχασεις|γιατι οχι|οχι μονο|οχι ασχημα|δεν χρειαζεται να)${E}`, 'gu');
  // words that say "leave this food out" by themselves / a "not" that needs an eating word after it
  const OUT = new RegExp(`${B}(?:no|avoid\\p{L}*|without|skip\\p{L}*|instead of|rather than|in place of|the place of|swap\\p{L}*|replac\\p{L}*|free of|leave out|left out|leaving out|cut out|drop|remove\\p{L}*|allergi?c?\\p{L}*|safe from|minus|hold|forget|οχι|ξεχνα\\p{L}*|χωρις|αποφυγ\\p{L}*|αποφευγ\\p{L}*|αντι για|αντι|αλλεργ\\p{L}*|εκτος απο|βγαλ\\p{L}*|αντικαταστ\\p{L}*|παραλειψ\\p{L}*|στη θεση)${E}`, 'gu');
  const NOTV = new RegExp(`${B}(?:not|never|don't|doesn't|didn't|can't|cannot|can not|shouldn't|wouldn't|won't|isn't|aren't|δεν|μην|μη)${E}`, 'gu');
  const EATV = new RegExp(`^\\s*(?:to |be |really |ever |going to |να |εχει |περιεχει )?(?:eat\\p{L}*|hav(?:e|ing)|us(?:e|ing)|add\\p{L}*|includ\\p{L}*|contain\\p{L}*|suggest\\p{L}*|recommend\\p{L}*|touch|buy\\p{L}*|get|take|drink\\p{L}*|put\\p{L}*|go for|try|pick|φας|φαμε|τρως|βαλ\\p{L}*|βαζ\\p{L}*|εχει|εχεις|περιεχ\\p{L}*|παρεις|πιεις|χρησιμοπ\\p{L}*|δοκιμασ\\p{L}*|προσθεσ\\p{L}*|χρειαζ\\p{L}*|need\\p{L}*)${E}`, 'u');
  const DO = new RegExp(`${B}(?:have|eat|add|try|go for|grab|use|get|take|drink|pick|make|scramble|mix|works?|would|could|will do|is fine|is great|is good|φαε|παρε|βαλε|δοκιμασε|πιες|φτιαξε|προσθεσε)${E}`, 'u');
  const TURN = new RegExp(`${B}(?:but|so|then|however|αλλα|οποτε|αρα)${E}|[:]`, 'u');
  // a "not" right before "skip / without / avoid" turns it round: "I would not skip the yogurt" is a suggestion
  const TWICE = new RegExp(`(?:not|never|n't|δεν|μην|μη)\\s+(?:\\p{L}+\\s+){0,4}$`, 'u'), SWAP = /^(?:swap|replac|αντικαταστ)/, FORX = new RegExp(`${B}(?:for|with|με)${E}`, 'u');
  // after the food: "is off the table", "isn't safe for you", "… so avoid it"
  const AFTER = new RegExp(`^\\s*(?:off|out|aside)${E}(?!\\s+of)|^[^.!?;]{0,45}?(?:${B}(?:is|are|was|were)\\s+(?:off|out|not\\s+(?!the only|just|only))|${B}(?:isn't|aren't)${E}|${B}(?:avoid|skip|leave|swap|replace)\\s+(?:it|them|that|those|this)${E}|allerg|αλλεργ|αποφυγε|παραλειψε|δεν (?:βαζ|εχει|τρω|χρειαζ)|\\bout of (?:this|it|the)\\b)`, 'u');
  function rejected(s, h, isFood){
    const pre = s.slice(0, h.at), post = s.slice(h.end);
    if(AFTER.test(post) && !DO.test(post.slice(0, (AFTER.exec(post) || [''])[0].length).replace(/(avoid|skip|leave|swap|replace)[\s\S]*$/, ''))) return true;
    let last = null, m; [[OUT, 1], [NOTV, 0]].forEach(([re, strong]) => { re.lastIndex = 0; while((m = re.exec(pre))) if(!last || m.index >= last.i) last = { i: m.index, end: m.index + m[0].length, strong, w: m[0] }; });
    if(!last) return false;
    if(last.strong && last.w !== 'no' && last.w !== 'οχι' && TWICE.test(pre.slice(0, last.i))) return false;
    let mid = pre.slice(last.end); if(SWAP.test(last.w) && FORX.test(mid)) return false;   // "swap the burger for salmon": the salmon is the suggestion
    const v = EATV.exec(mid);
    if(v) mid = mid.slice(v[0].length); else if(!last.strong && /^\s*(log|hit|reach|had|eaten|finish|miss|made|tried)/.test(mid)) return false; else if(!last.strong && mid.trim().split(/\s+/).filter(Boolean).length > 2) return false;   // "you did not hit your protein, salmon …": the "not" is about something else
    if(TURN.test(mid) || DO.test(mid)) return false;
    // a list ("no nuts, almonds or cashews") goes on; a new part of the sentence ("no big meal, a bowl of skyr") does not
    const parts = mid.split(/,|\p{Pd}\s/u); return parts.length === 1 ? mid.trim().split(/\s+/).length <= 7 : parts.slice(0, -1).every(p => !p.trim() || isFood(p));
  }
  // one short note when a sentence suggests a food on the list (a sentence that says to avoid it is fine). '' when nothing.
  function reply(text){
    const rules = foodRules(); if(!rules.length || !text) return '';
    const hits = new Map(), all = Object.keys(WORDS).map(k => ({ key: k, words: WORDS[k], maybe: MAYBE[k] || [] })), isFood = p => all.some(r => find(p, r).length);
    String(text).split(/(?<=[.!?;\n])\s+|\n/).forEach(sen => rules.forEach(r => { if(hits.has(r.key)) return;
      const s = prep(sen, r.key).replace(IDIOM, ' '), f = find(s, r), bad = f.filter(h => !rejected(s, h, isFood)); if(!bad.length) return;
      if(bad.every(h => h.maybe) && f.length > bad.length && f.some(h => !h.maybe)) return;   // "the burger without the bun", "pesto without nuts": what makes it a problem is left out
      hits.set(r.key, { strict: r.strict, label: label(r) }); }));
    if(!hits.size) return '';
    const l = [...hits.values()], al = [...new Set(l.filter(h => h.strict).map(h => h.label))], av = [...new Set(l.filter(h => !h.strict).map(h => h.label))];
    return al.length ? t('guardAllergy', { n: al.join(', ') }) : t('guardAvoid', { n: av.join(', ') });
  }

  // ---- meal ideas and recipes (Fill My Macros, the Food Coach's ideas, Fridge AI): the AI is told the rules, but its answer is checked too ----
  // items = [{ name, name_en?, note? }]. A name counts when a food in it is on the list and nothing in the item says it is the free-from kind.
  const uniq = l => [...new Set(l)];
  function inItems(title, items, rules){
    const all = Object.keys(WORDS).map(k => ({ key: k, words: WORDS[k], maybe: MAYBE[k] || [] })), isFood = p => all.some(r => find(p, r).length), out = [];
    rules.forEach(r => { const hit = x => { const s = prep(x, r.key).replace(IDIOM, ' '), f = find(s, r).filter(h => !rejected(s, h, isFood)); return f.length ? (f.every(h => h.maybe) ? 1 : 2) : 0; };
      const free = x => FREEOF[r.key] && new RegExp(`${B}(?:${FREEOF[r.key]})[\\s-]free${E}`, 'u').test(low(x)) || FREEOFEL[r.key] && new RegExp(`χωρις\\s+(?:${FREEOFEL[r.key]})${E}`, 'u').test(low(x));
      let top = free(title || '') || (items || []).some(it => it && (free(`${it.name || ''} ${it.note || ''}`) || free(it.name_en || ''))) ? 0 : hit(title || '');   // "Toast" made with gluten-free bread
      (items || []).forEach(it => { const n = String((it && it.name) || ''), en = String((it && it.name_en) || ''), nt = it && it.note ? ` (${it.note})` : ''; if(free(n + nt) || free(en)) return; top = Math.max(top, hit(n + nt), en ? hit(en) : 0); });
      if(top) out.push({ key: r.key, strict: r.strict, label: label(r), ...(top === 1 ? { maybe: true } : {}) }); });
    return out; }
  // meals of a plan → { keep, note }: an idea with something from the allergy list is left out (and the note says so); an avoided food only gets the note
  function ideas(list){
    const rules = foodRules(); if(!rules.length || !Array.isArray(list)) return { keep: list, note: '', cut: 0 };
    const gone = [], soft = []; let cut = 0;
    const keep = list.filter(m => { const h = m ? inItems(m.title, m.items, rules) : [], bad = h.filter(x => x.strict); if(bad.length){ cut++; gone.push(...bad.map(x => x.label)); return false; } soft.push(...h.filter(x => !x.maybe).map(x => x.label)); return true; });
    const none = !keep.length && cut > 0;
    return { keep, cut, none, note: [cut && !none ? t('guardIdeasCut', { c: cut, n: uniq(gone).join(', ') }) : none ? t('guardIdeasNone', { n: uniq(gone).join(', ') }) : '', soft.length ? t('guardIdeasSoft', { n: uniq(soft).join(', ') }) : ''].filter(Boolean).join(' ') };
  }
  // a recipe → { block: labels on the allergy list, note: one line for the recipe sheet ('' = nothing) }
  function recipe(r){
    const rules = foodRules(), h = rules.length && r ? inItems(r.title, r.ingredients, rules) : [], al = h.filter(x => x.strict), sure = uniq(al.filter(x => !x.maybe).map(x => x.label)), may = uniq(al.filter(x => x.maybe).map(x => x.label)), av = uniq(h.filter(x => !x.strict && !x.maybe).map(x => x.label));
    return { block: uniq(al.map(x => x.label)), strict: al.length > 0, note: [sure.length ? t('guardHas', { n: sure.join(', ') }) : '', may.length ? t('guardMay', { n: may.join(', ') }) : '', !al.length && av.length ? t('guardHasSoft', { n: av.join(', ') }) : ''].filter(Boolean).join(' ') };
  }

  // ---- Athlete Profile part 8: numbers vs the app's own. A reply that states the user's CURRENT calorie / protein target or body weight, and
  // gets it wrong, gets one plain note with the app's numbers (the reply is never changed). Only plain statements ("your target is 2,500 kcal",
  // "you weigh 82 kg"); a reply that proposes new targets (a setTargets card) is not checked for targets. '' when nothing is off.
  const NUM = {
    k: [/\byour\s+(?:daily\s+|current\s+)?(?:calorie\s+|kcal\s+)?target\s+(?:is|of)\s+(?:about\s+|around\s+|~\s?)?(\d[\d,.]{2,5})\s*(?:kcal|calories)/i, /ο\s+(?:ημερήσιος\s+)?στόχος\s+σου\s+(?:είναι\s+)?(?:περίπου\s+)?(\d[\d,.]{2,5})\s*(?:kcal|θερμίδ)/i],
    p: [/\byour\s+(?:daily\s+)?protein\s+target\s+(?:is|of)\s+(?:about\s+|around\s+|~\s?)?(\d{2,3})\s*g\b/i, /στόχος\s+πρωτεΐνης\s+(?:σου\s+)?(?:είναι\s+)?(?:περίπου\s+)?(\d{2,3})\s*g/i],
    w: [/\byou(?:'re|\s+are)?\s+(?:currently\s+|now\s+)?(?:weigh(?:ing)?|at)\s+(?:about\s+|around\s+|~\s?)?(\d{2,3}(?:[.,]\d)?)\s*kg\b/i, /ζυγίζεις\s+(?:τώρα\s+)?(?:περίπου\s+)?(\d{2,3}(?:[.,]\d)?)\s*(?:kg|κιλ)/i],
  };
  const said = (text, k) => { for(const re of NUM[k]){ const m = re.exec(text); if(m) return m[1]; } return null; };
  function numbers(text, actions){
    const s = String(text || ''); if(!s) return ''; const out = [];
    const tg = typeof targets !== 'undefined' && targets ? targets : null, tk = typeof todayKey === 'function' ? todayKey() : null;
    const proposes = Array.isArray(actions) && actions.some(a => a && a.id === 'setTargets');
    if(tg && !proposes){ const days = [tg.gym, tg.rest].filter(x => x && +x.k > 0); let now = null; try{ now = typeof targetFor === 'function' && tk ? targetFor(tk) : null; }catch(e){}
      const show = now && +now.k > 0 ? now : days[0];
      const k = said(s, 'k'); if(k != null && days.length){ const v = +String(k).replace(/[.,]/g, ''); if(v > 500 && !days.some(d => Math.abs(v - d.k) <= d.k * .04)) out.push(t('guardNK', { k: Math.round(show.k) })); }
      const p = said(s, 'p'); if(p != null && days.length){ const v = +p; if(!days.some(d => Math.abs(v - (+d.p || 0)) <= 8)) out.push(t('guardNP', { p: Math.round(+show.p || 0) })); } }
    const w = said(s, 'w'); if(w != null && typeof weights !== 'undefined' && weights){
      const kg = d => { const x = weights[d]; return +(x && typeof x === 'object' ? x.kg : x) || 0; };
      const ds = Object.keys(weights).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && kg(d) > 30).sort(), last = ds[ds.length - 1];
      if(last && (!tk || (new Date(tk) - new Date(last)) / 864e5 <= 14)){ const v = +String(w).replace(',', '.'), real = kg(last); let trw = null;
        try{ const tr = typeof AthleteState !== 'undefined' && AthleteState.trendWeight ? AthleteState.trendWeight(weights) : null; trw = tr && tr.kg > 30 ? tr.kg : null; }catch(e){}
        if(Math.abs(v - real) > 1.5 && !(trw && Math.abs(v - trw) <= 1.5)) out.push(t('guardNW', { w: typeof bwOut === 'function' && typeof bwU === 'function' ? `${bwOut(real)} ${bwU()}` : `${real} kg` })); } }
    return out.length ? t('guardNums', { x: out.join(' · ') }) : '';
  }

  // ---- item 14: recovery words vs RECOVERY+. A reply that calls a muscle group ready / recovered while RECOVERY+ says it is still recovering
  // or does not know it gets one plain note with what RECOVERY+ says; a reply that forbids training as a rule (no injury mark to back it) gets
  // a note that it is advice and they decide. The reply itself is never changed. '' when nothing is off.
  const READY = /\b(fully\s+|completely\s+)?(ready|recovered|fresh|good to go|rested|back to (?:100|full))\b|έτοιμ|ξεκούραστ|ανέρρωσ|αποκαταστάθηκ/i;
  const NOTRDY = /\b(not|isn'?t|aren'?t|wasn'?t|weren'?t|still|yet|almost|nearly|until|once|when|if|before|after)\b|όχι|δεν|ακόμα|μόλις|όταν|αν\b|πριν|μετά/i;
  const FORBID = /\b(you\s+(must|should)\s+not|you\s+can(?:no|')t|do\s*n[o']t|never)\s+(train|lift|work\s?out|go to the gym)\b|\bno\s+(training|lifting|gym)\s+(today|at all|until)\b|απαγορεύεται\s+(να\s+)?προπον|μην\s+προπονηθείς|δεν\s+πρέπει\s+να\s+προπονηθείς/i;
  // coach exam on Haiku: "do not train through / with / in pain" is safety advice, not a ban on training: never a note
  const PAINOK = /\b(train|lift|work\s?out)\s+(through|with|in|while in)\s+(the\s+)?pain\b|προπονηθείς\s+με\s+(τον\s+)?πόνο/i;
  function recovery(text){
    const s = String(text || ''); if(!s) return ''; let snap = null; try{ snap = typeof RecoveryPlus !== 'undefined' && RecoveryPlus.snapshot ? RecoveryPlus.snapshot() : null; }catch(e){}
    const G = snap && snap.groups && typeof snap.groups === 'object' ? snap.groups : null, out = [], seen = new Set();
    const name = g => { try{ return typeof ML === 'function' ? ML(g) : g; }catch(e){ return g; } };
    if(G) s.split(/(?<=[.!?;\n])\s+|\n/).forEach(sen => { if(!READY.test(sen) || NOTRDY.test(sen)) return;
      const p = partOf(sen), gs = p ? [p.group] : /\blegs?\b|πόδια/i.test(sen) ? ['quads', 'hamstrings', 'glutes'] : [];   // "legs" = the three leg groups
      const bad = gs.filter(g => !seen.has(g) && G[g]).map(g => { seen.add(g); return [g, G[g]]; }), rec = bad.filter(([, v]) => v.state === 'recovering'), unk = bad.filter(([, v]) => v.state === 'unknown');
      if(rec.length) out.push(t('guardRecR', { m: rec.map(([g]) => name(g)).join(', '), h: Math.max(1, ...rec.map(([, v]) => Math.round(+v.hoursLeft || 0))) }));
      else if(unk.length && unk.length === bad.length) out.push(t('guardRecU', { m: unk.map(([g]) => name(g)).join(', ') })); });
    let red = false; try{ red = injuries().some(i => i.level === 'red'); }catch(e){}
    if(FORBID.test(s.replace(new RegExp(PAINOK.source, 'gi'), ' ')) && !red) out.push(t('guardRecF'));
    return out.length ? out.join(' ') : '';
  }

  // Learning 1.0 batch 6: a reply that sounds CERTAIN about something the Athlete Picture is still learning (maintenance calories, how fast they
  // recover) gets one short note. Certain = exactly / definitely / for sure / certainly / precisely (Greek: σίγουρα / ακριβώς) in the same
  // sentence as the topic; "not exactly / not sure" is not certain. Fair or sure, or the user's own correction → no note.
  const CERT = /\b(exactly|definitely|for sure|certainly|precisely|without (a )?doubt)\b|σίγουρα|ακριβώς|χωρίς αμφιβολία/i, UNCERT = /\bnot\s+(exactly|definitely|certainly|for sure|precisely)\b|όχι\s+(ακριβώς|σίγουρα)|δεν\s+(είμαι\s+)?(ξέρω\s+)?(ακριβώς|σίγουρα)/i;
  const CTOP = [['maintenanceKcal', /\bmaintenance\b|\btdee\b|\bmaintain\w*\s+(at|on)\b|συντήρησ/i], ['recoverySpeed', /\brecover\w*\s+(faster|slower|quick\w*|slow\w*)\b|\brecovery\s+(speed|rate)\b|αναρρών\w*\s+(πιο\s+)?(γρήγορα|αργά)|ρυθμ\w*\s+αποκατάστασης/i]];
  function certain(text){ const s = String(text || ''); if(!s || !CERT.test(s)) return ''; let P = null; try{ P = typeof AthletePicture !== 'undefined' ? AthletePicture : null; }catch(e){} if(!P) return '';
    const hit = new Set(); s.split(/(?<=[.!?;\n])\s+|\n/).forEach(sen => { if(!CERT.test(sen) || UNCERT.test(sen)) return;
      CTOP.forEach(([k, re]) => { if(!re.test(sen)) return; let w = null; try{ w = P.sure(k); }catch(e){} if(w !== 'fair' && w !== 'sure') hit.add(k); }); });
    return hit.size ? t('guardSure') : ''; }

  // ---- injuries: one list, read from both places ----
  const PART = [[/lower back|μέση|οσφυ/i, 'back', 'lower_back'], [/hamstring|οπίσθι/i, 'hamstrings'], [/groin|adductor|inner thigh|βουβων|προσαγωγ/i, 'adductors'],
    [/quad|thigh|knee|τετρακέφαλ|μηρ|γόνατ/i, 'quads'], [/glute|butt|\bhip|γλουτ|ισχί/i, 'glutes'], [/calf|calves|shin|achilles|ankle|γάμπ|αστράγαλ|αχίλλει/i, 'calves'],
    [/chest|\bpecs?\b|στήθ/i, 'chest'], [/shoulder|delt|rotator|ώμ/i, 'shoulders'], [/bicep|tricep|forearm|elbow|wrist|\barms?\b|δικέφαλ|τρικέφαλ|πήχ|αγκών|καρπ|χέρι/i, 'arms'],
    [/\babs\b|\bcore\b|stomach|oblique|κοιλιακ/i, 'core'], [/\bback\b|\blats?\b|\btraps?\b|neck|πλάτη|τραπεζ|αυχέν/i, 'back']];
  function partOf(text){ const s = String(text || ''); const p = PART.find(([re]) => re.test(s)); return p ? { group: p[1], ...(p[2] ? { head: p[2] } : {}) } : null; }
  // Engines 1.0 fix 3: EVERY muscle a text names ("my left knee and shoulder hurt" = both; partOf gives only the first). "Lower back" is not also the
  // back; "my leg" = quads + hamstrings; a foot counts as the calves, a hand as the arms. A part the same text calls fine ("but my back is fine") is
  // left out, unless nothing else is named. exact place first, so an injured lower back never hides a sore upper back.
  const PART2 = [...PART, [/\b(foot|feet|heel|plantar|toes?)\b|πέλμα|φτέρνα|πατούσα/i, 'calves'], [/\b(hands?|fingers?|thumb)\b|δάχτυλ|παλάμη/i, 'arms'], [/\blegs?\b|πόδι/i, 'quads'], [/\blegs?\b|πόδι/i, 'hamstrings']];
  const FINE = /\b(is|are|feels?|it'?s|all)\s+(all\s+)?(fine|ok|okay|good|healed|recovered|better now|100%)\b|\bno (pain|problems?|issues?)\b|\b(does|do)n'?t hurt\b|δεν (με )?πονά|μια χαρά|είναι (καλά|εντάξει)|πέρασε/i;
  // an exercise or a workout day is where it hurt, not what hurt ("my shoulder hurts on chest press / on leg day" = the shoulder)
  const MOVE = /\b(?:chest|shoulders?|back|legs?|calf|arms?|biceps?|triceps?|hips?|hamstrings?|quads?|glutes?|lats?|core)\s+(?:press(?:es)?|curls?|raises?|extensions?|flys?|flies|rows?|thrusts?|kickbacks?|pulldowns?|days?|workouts?|exercises?|machines?)\b|(?<![α-ωά-ώ])(?:η?μέρα|πιέσεις|εκτάσεις|κάμψεις|άρσεις)\s+(?:για\s+)?(?:τ\S+\s+)?[α-ωά-ώ]+/gi;
  function partsOf(text){
    const run = (skip, txt) => { const out = []; txt.split(/[,;.\n]|\bbut\b|αλλά|όμως/i).forEach(c => { if(skip && FINE.test(c)) return; let s = c, leg = false;
      PART2.forEach(([re, g, h], i) => { const isLeg = i >= PART2.length - 2; if(isLeg ? !(re.test(c) && !leg) : !re.test(s)) return; if(!isLeg){ if(['quads', 'hamstrings', 'glutes', 'calves', 'adductors'].includes(g)) leg = true; s = s.replace(new RegExp(re.source, 'gi'), ' '); }
        if(!out.some(o => o.group === g && (o.head || '') === (h || ''))) out.push({ group: g, ...(h ? { head: h } : {}) }); }); }); return out; };
    const all = String(text || ''), body = all.replace(MOVE, ' '); let l = run(true, body); if(!l.length) l = run(false, body); return l.length ? l : run(false, all); }
  // → [{ group, head?, level: 'red' | 'orange' | 'said', src: 'mark' | 'memory' | 'profile', at, id, text? }] (marks first; a said injury on a marked muscle
  // is not repeated; one note that names two muscles gives two entries with the same id)
  function injuries(now){
    now = now || Date.now(); const out = [];
    let F = []; try{ F = typeof injFlags !== 'undefined' ? injFlags : (Store.load('muscleFlags', []) || []); }catch(e){}
    (Array.isArray(F) ? F : []).forEach(f => { if(f && f.group && now < f.at + f.days * DAY) out.push({ group: f.group, ...(f.head ? { head: f.head } : {}), level: f.level === 'red' ? 'red' : 'orange', src: 'mark', at: f.at, id: f.id }); });
    let M = []; try{ M = typeof AthleteMemory !== 'undefined' ? AthleteMemory.all() : []; }catch(e){}
    M.forEach(x => { if(!x || x.kind !== 'injury' || x.open === false) return; partsOf(String(x.key || '').replace(/^\w+:/, '') + ', ' + x.text).forEach(p => {
      if(out.some(o => o.group === p.group && (!p.head || !o.head || o.head === p.head))) return;
      out.push({ ...p, level: 'said', src: 'memory', at: x.last || x.at, id: x.id, text: String(x.text).slice(0, 80) }); }); });
    // Athlete Profile part 5: limits they typed in the profile ("bad left knee") count too, as said injuries, until they remove them
    try{ const L = typeof AthleteProfile !== 'undefined' ? AthleteProfile.visible().limits : ''; String(L || '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean).forEach(txt => partsOf(txt).forEach(p => {
      if(out.some(o => o.group === p.group && (!p.head || !o.head || o.head === p.head))) return; out.push({ ...p, level: 'said', src: 'profile', at: 0, id: 'profile', text: txt.slice(0, 80) }); })); }catch(e){}
    return out;
  }
  // how strongly one entry counts today: 'stop' (red mark) · 'care' (orange mark, or an injury they told a coach in the last 3 weeks) · 'mind' (an older
  // note, or a limit from the profile: they train with it, so it is a reminder, never a reason to call a workout not ready)
  const SAIDDAYS = 21, weight = (i, now) => i.level === 'red' ? 'stop' : i.level === 'orange' ? 'care' : i.src === 'memory' && (now || Date.now()) - (+i.at || 0) < SAIDDAYS * DAY ? 'care' : 'mind';
  // is this whole muscle group being rested because it hurts? (used before the app says "you skipped it")
  const hurt = groups => { try{ return injuries().some(i => groups.includes(i.group)); }catch(e){ return false; } };
  // the exercises nothing should suggest or push today: they load a muscle that is marked, or that they said hurts in the last weeks → fn(exId) → risk | null
  // (null when nothing hurts, so callers can skip the work)
  function avoid(){ let l = []; try{ l = injuries().filter(i => weight(i) !== 'mind'); }catch(e){} if(!l.length) return null; return id => workoutRisk([id], l)[0] || null; }
  // exercises of a workout that load a muscle on the list → [{ exId, group, head?, level, share }] (worst level first)
  function workoutRisk(exIds, list){
    list = list || injuries(); if(!list.length) return [];
    const G = typeof RecoveryCore !== 'undefined' && RecoveryCore.GROUP ? RecoveryCore.GROUP : null; if(!G) return [];
    const rank = { red: 0, said: 1, orange: 2 }, out = [];
    (exIds || []).forEach(id => { let ex = null; try{ ex = typeof exById === 'function' ? exById(id) : null; }catch(e){}
      const mu = ex && ex.mu && typeof ex.mu === 'object' ? ex.mu : null; if(!mu) return;
      const best = list.map(inj => { let share = 0; Object.entries(mu).forEach(([h, v]) => { if(G[h] === inj.group && (!inj.head || h === inj.head)) share += +v || 0; }); return { inj, share }; })
        .filter(x => x.share >= SHARE).sort((a, b) => rank[a.inj.level] - rank[b.inj.level] || b.share - a.share)[0];
      if(best) out.push({ exId: id, group: best.inj.group, ...(best.inj.head ? { head: best.inj.head } : {}), level: best.inj.level, w: weight(best.inj), share: Math.min(100, Math.round(best.share)) }); });
    return out.sort((a, b) => rank[a.level] - rank[b.level]);
  }
  return { injuries, weight, hurt, avoid, partsOf, workoutRisk, foodRules, foodHits, ideas, recipe, reply, numbers, recovery, certain, partOf, _WORDS: WORDS };
})();
