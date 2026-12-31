// App settings: version, storage keys, defaults and small lookup tables.
// Food Track · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

const VERSION = '0.8.2.2.5';

// Food Library sections hidden for now (owner, 2026-12-08: "Hide recipes, fridge and shopping"). Their saved data stays untouched and in
// backups; empty this list to bring them back. Hidden = no hub tile, no pill, an old link opens the Food Library hub, no coach card adds to them.
const LIB_HIDDEN = typeof window !== 'undefined' && window.__libAll ? [] : ['meals', 'fridge', 'groc'];   // __libAll: the tests of the hidden sections only
const libShown = key => !LIB_HIDDEN.includes(key);

// Tendon work (0.7.11 #18) is built but hidden for now (owner, 2026-12-15: "have it hidden for now … its own update"). Off = the new tendon
// moves are not in any list, search or coach swap, no Tendon Work tag on cards, no Gym Coach offer. Their rank / Left-Right / alias rows stay,
// and a saved workout that has one still shows it by name. Set true to bring it all back.
const TENDON_ON = typeof window !== 'undefined' && window.__tendonOn ? true : false;   // __tendonOn: the tests of the hidden feature only

const DEFAULT_MODEL = 'gemini-flash-latest';

// The Food Track server (server/README.md): the address server-deploy prints, e.g. 'https://food-track-api.NAME.workers.dev'. Empty = sign-in and the
// shared AI do not exist in the app: nothing on screen, no request.
const SERVER_URL = '';

// Who is responsible for the data on the server, as the privacy page (privacy.html) shows it: the owner's name and an address people can write to.
// The law asks for both, so tools/check.js refuses a SERVER_URL without them. They are public: use an address made for this.
const PRIVACY = { name: '', contact: '' };

const KEY_URL = 'https://aistudio.google.com/apikey';

let lang = 'en';

let toastTimer;

let zTop = 10;

const STATE_KEY = { uncooked:'uncooked', cooked:'cooked', ready:'ready' };

// ======================= food form =======================
const F = { editingId:null, state:'ready', unit:'g', stateTouched:false, unitTouched:false, typeTouched:false, piecesTouched:false, cat:null, sub:null, noBrand:false, packs:[], usual:null, source:'', pieces:'none', display:'auto', serving:null, pieceSkipped:false, gid:null, fromScan:false, onSaved:null };

const NUM = { kcal:'fKcal', protein:'fP', carbs:'fC', fat:'fF', fiber:'fFib', sugar:'fSug', satFat:'fSat', salt:'fSalt' };

let M = { brandMode:null, cat:null, sub:null, needBrand:false, needType:false };

let PC = { mode:'weigh' };

// ======================= add flow =======================
let pendingBarcode = null;

let stream = null, scanLoop = null, scanOn = false, torchOn = false;


let ING = { cb:null, online:[], onlineQ:'', timer:null };

let lastLocal = { mine:[], std:[] };

// ======================= cook a meal =======================
let D = null;

// ---- recipe suggestion ----
let pendingRecipe = null, recCtl = null;

let OWN = null;

let openMealId = null;

let SU = { id:null, qid:null, times:[], often:'daily', icon:null };

// =====================================================================
// v1.5 — FRIDGE · GROCERIES · TODAY'S FOOD · PLAN MY DAY
// =====================================================================

let scanCtx = null;

// ---------- add / edit a fridge item ----------
let FA = null;

// ---------- amount sheet: "use from fridge" and "log to today" share it ----------
let AM = null;

let GS = { mine: [], std: [] };

// ---------- log search ----------
let LS = { meals: [], mine: [], std: [], recent: [], fr: [] };

const TG = { goal: 'bulk' };

// ---------- plan my day (Gemini, builds from the fridge first) ----------
let planCtl = null;

// ---------- key guide ----------
const KEY_STEPS = {
  en: ['Tap <b>Get API key</b> above.', 'Sign in with any Google account (Gmail works) and accept the terms.', 'Tap <b>Create API key</b>. If it asks for a project, the default one is fine.', 'Copy the key. It starts with <code>AIza</code>.', 'Paste it in the box above, tap <b>Save settings</b>, then <b>Test key</b>.'],
  el: ['Πάτα <b>Πάρε κλειδί API</b> από πάνω.', 'Συνδέσου με οποιονδήποτε λογαριασμό Google (και Gmail) και αποδέξου τους όρους.', 'Πάτα <b>Create API key</b>. Αν ζητήσει project, το προεπιλεγμένο είναι μια χαρά.', 'Αντέγραψε το κλειδί. Ξεκινάει με <code>AIza</code>.', 'Επικόλλησέ το στο κουτί από πάνω, πάτα <b>Αποθήκευση ρυθμίσεων</b> και μετά <b>Έλεγχος κλειδιού</b>.']
};

let _exc = null;

// ---------- rest timer (under the set) with a boxing-bell sound ----------
let REST = null;

// ---------- exercise picker (V27, js/expick.js): its state; openExPick() fills it ----------
let PK = { cb: null, region: 'up', mode: 'map', group: null, head: null };

// ---------- 🚫 Taken → same muscle head, different equipment ----------
let SW = null;

let TP = null;

// ---------- fridge: a food you add for the first time goes straight into the fridge ----------
let lastAutoFridge = null;

let sgCtl = null;

const TAB_ROOT = { today: 'today', gym: 'gym', food: 'food', fridge: 'fridge', profile: 'profile' };   // 0.7.7: Settings is a page inside Profile

let LOGON = { q: '', res: [], busy: false, timer: null };

// ---------- quick add ----------
let QA = null;

   // recovery reminders live only in Today now

// ---------- launcher, tab swipes ----------
const TABS = ['today', 'gym', 'food', 'profile'];   // left → right on the bottom bar, as shown now (js/ui.js tabOrder(); the user can move them, ui.tabs). No Kitchen tab: Inventory + Groceries are in Food Library

// ---------- first-time setup ----------
let SUP = { step: 0 };

let SHOP = { items: [], scan: null, busy: false };   // 0.7: the review list (scanned packs or receipt lines) and the live scan

// ---------- gym: straight start on planned days ----------

// ---------- correct-form demos (free-exercise-db, public domain; two photos flip like a GIF) ----------
const FEDB_URLS = ['https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/dist/exercises.json', 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json'];

let FEDB = null, DEMO = { timer: null };


// ---------- in-app yes/no (instead of the phone's own pop-up) ----------
let ASK = null;

// ---------- in-app picker for every dropdown ----------
let PICKSEL = null;

const HAPTIC_SEL = '.rail button,[data-fg],[data-step],[data-ok],[data-plus],[data-minus],[data-addset],[data-endex],#amSave,#qaSave,#shopAddBtn,#tpSave,#wiSave,.sitem,.extile,.exrow,.eqchip,.hchip,.pickopt,#askYes,#gStart,#sesFinish,.btn.primary,.snum,.usebtn';

const KEYATTR = ['data-eid', 'data-fid', 'data-x', 'data-s', 'data-tid', 'data-gid', 'data-mid', 'data-sid', 'data-fkey'];
