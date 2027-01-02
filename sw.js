// Keeps the app shell available offline. Network first, so updates show up straight away.
const CACHE = 'tracker-v0.8.2.2.9';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'icon-maskable-512.png',
  'css/base.css',
  'css/achievements.css',
  'css/social.css',
  'css/glass.css',
  'css/motion.css',
  'css/layout.css',
  'css/workout.css',
  'css/theme.css',
  'js/data/config.js',
  'js/platform/store.js',
  'js/platform/backup.js',
  'js/platform/phone.js',
  'js/platform/server.js',
  'js/platform/online-copy.js',
  'js/platform/ai-provider.js',
  'js/platform/ai-usage.js',
  'js/platform/ai.js',
  'js/data/strings.js',
  'js/data/coach-kw.js',
  'js/data/foods.js',
  'js/data/foods-more.js',
  'js/data/recipes.js',
  'js/data/foods-sr.js', 'js/data/foods-sr-more.js',
  'js/data/foods-labels.js', 'js/data/food-picker.js', 'js/data/foods-survey.js',
  'js/data/portions.js',
  'js/data/supplements.js',
  'js/data/gym.js',
  'js/data/gym-lat.js',
  'js/data/gym-anatomy.js',
  'js/data/recovery-anatomy.js',
  'js/data/rank-bench.js', 'js/data/rank-v04.js',
  'licenses/body-muscles/LICENSE.txt',
  'licenses/body-muscles/NOTICE.txt',
  'js/core.js',
  'js/draft.js', 'js/toast-icons.js', 'js/ui.js', 'js/data/tour.js', 'js/tour.js', 'js/coach.js', 'js/fixlog.js',
  'js/food.js',
  'js/search.js', 'js/exsearch.js',
  'js/supplements.js',
  'js/supp-advice.js',
  'js/food-coach.js',
  'js/today.js',
  'js/fuel.js',
  'js/meal.js',
  'js/fridge.js',
  'js/shop.js',
  'js/receipt.js',
  'js/recovery-anatomy.js',
  'js/recovery-plus.js',
  'js/gym-lat.js',
  'js/gym.js',
  'js/workout-log.js', 'js/meal-log.js', 'js/gym-intel.js',
  'js/recipes.js',
  'js/profiler.js',
  'js/away.js', 'js/athlete/usage.js', 'js/streak.js',
  'js/vendor/qrcode.js',
  'js/scan-worker.js', 'js/vendor/zxing-reader.js', 'js/vendor/zxing-reader.wasm',   // the code reader (js/platform/phone.js readCodes): scanning works offline
  'js/gym-share.js', 'js/scan.js', 'js/excustom.js', 'js/expick.js', 'js/excreate.js', 'js/progress.js', 'js/profile.js', 'js/achievements.js', 'js/ach-ui.js', 'js/rank-fx.js', 'js/rank-engine.js', 'js/rank-v04.js', 'js/know.js', 'js/athlete/events.js', 'js/athlete/memory.js', 'js/athlete/guard.js', 'js/athlete/chats.js', 'js/athlete/tools.js', 'js/athlete/rechist.js', 'js/athlete/scorecard.js', 'js/athlete/actions.js', 'js/athlete/lateday.js', 'js/athlete/charts.js', 'js/athlete/checkins.js', 'js/athlete/state.js', 'js/athlete/profile.js', 'js/athlete/timeline.js', 'js/athlete/context.js', 'js/athlete/persona.js', 'js/athlete/supervisor.js', 'js/athlete/thinks.js', 'js/athlete/style.js', 'js/athlete/livelearn.js', 'js/athlete/flow.js', 'js/athlete/mealflow.js', 'js/athlete/picture.js', 'js/athlete/tree.js', 'js/athlete/tree-branches.js', 'js/athlete/tree-open.js', 'js/athlete/tree-learn.js', 'js/athlete/tree-guard.js', 'js/athlete/exam.js', 'js/athlete/profile-ui.js', 'js/athlete/cycle.js',
  'js/social.js',
  'js/account.js', 'privacy.html',
  'js/wire/01-core.js',
  'js/wire/02-food.js',
  'js/wire/03-fridge-today.js',
  'js/wire/04-gym.js',
  'js/wire/05-nav-cook-gym.js',
  'js/wire/06-launcher-logging-shop.js',
  'js/wire/07-fridge-stack-motion.js',
  'js/wire/08-settings-boot.js',
  'js/wire/09-tabs-targets-recovery.js',
  'js/wire/10-workout.js',
  // 0.7.10.2 rank plates (rankIcon in gym.js): 15 ranks, large (36 px and up) and small
  'img/icons/food/dairy.svg', 'img/icons/food/meat.svg', 'img/icons/food/fish.svg', 'img/icons/food/bread.svg', 'img/icons/food/rice.svg', 'img/icons/food/veg.svg', 'img/icons/food/fruit.svg', 'img/icons/food/nuts.svg', 'img/icons/food/oil.svg', 'img/icons/food/sweets.svg', 'img/icons/food/drink.svg', 'img/icons/food/meal.svg', 'img/icons/food/caps.svg', 'img/icons/food30/baking.svg', 'img/icons/food30/beef-veal.svg', 'img/icons/food30/bread.svg', 'img/icons/food30/cakes.svg', 'img/icons/food30/cereals.svg', 'img/icons/food30/cheese.svg', 'img/icons/food30/dairy.svg', 'img/icons/food30/deli.svg', 'img/icons/food30/desserts.svg', 'img/icons/food30/drinks.svg', 'img/icons/food30/eggs.svg', 'img/icons/food30/fruit.svg', 'img/icons/food30/juice.svg', 'img/icons/food30/lamb.svg', 'img/icons/food30/legumes.svg', 'img/icons/food30/meals.svg', 'img/icons/food30/mince.svg', 'img/icons/food30/nuts.svg', 'img/icons/food30/oils.svg', 'img/icons/food30/pasta.svg', 'img/icons/food30/pork.svg', 'img/icons/food30/potatoes.svg', 'img/icons/food30/poultry-game.svg', 'img/icons/food30/rice-grains.svg', 'img/icons/food30/sauces.svg', 'img/icons/food30/seafood.svg', 'img/icons/food30/snacks.svg', 'img/icons/food30/soups-salads.svg', 'img/icons/food30/supplements.svg', 'img/icons/food30/vegetables.svg', 'img/icons/food30/no-type.svg', 'img/icons/food30/coach-chat.svg', 'img/icons/equip/dark/barbell.svg', 'img/icons/equip/dark/dumbbell.svg', 'img/icons/equip/dark/machine.svg', 'img/icons/equip/dark/cable.svg', 'img/icons/equip/dark/bodyweight.svg', 'img/icons/equip/dark/kettlebell.svg', 'img/icons/equip/dark/band.svg', 'img/icons/equip/light/barbell.svg', 'img/icons/equip/light/dumbbell.svg', 'img/icons/equip/light/machine.svg', 'img/icons/equip/light/cable.svg', 'img/icons/equip/light/bodyweight.svg', 'img/icons/equip/light/kettlebell.svg', 'img/icons/equip/light/band.svg', 
  'img/bg/gray/band.svg', 'img/bg/gray/barbell.svg', 'img/bg/gray/bench.svg', 'img/bg/gray/bodyweight.svg', 'img/bg/gray/boxing-glove.svg', 'img/bg/gray/bread.svg', 'img/bg/gray/cable.svg', 'img/bg/gray/caps.svg', 'img/bg/gray/dairy.svg', 'img/bg/gray/drink.svg', 'img/bg/gray/dumbbell.svg', 'img/bg/gray/fish.svg', 'img/bg/gray/fruit.svg', 'img/bg/gray/gym-bag.svg', 'img/bg/gray/heart-rate.svg', 'img/bg/gray/kettlebell.svg', 'img/bg/gray/machine.svg', 'img/bg/gray/mat.svg', 'img/bg/gray/meal.svg', 'img/bg/gray/meat.svg', 'img/bg/gray/nuts.svg', 'img/bg/gray/oil.svg', 'img/bg/gray/plate.svg', 'img/bg/gray/pull-up-rings.svg', 'img/bg/gray/rice.svg', 'img/bg/gray/rope.svg', 'img/bg/gray/scale.svg', 'img/bg/gray/shaker.svg', 'img/bg/gray/shoe.svg', 'img/bg/gray/stopwatch.svg', 'img/bg/gray/sweets.svg', 'img/bg/gray/timer.svg', 'img/bg/gray/treadmill.svg', 'img/bg/gray/trophy.svg', 'img/bg/gray/veg.svg',
  'img/rank/large/bronze-III.svg', 'img/rank/large/bronze-II.svg', 'img/rank/large/bronze-I.svg',
  'img/rank/large/silver-III.svg', 'img/rank/large/silver-II.svg', 'img/rank/large/silver-I.svg',
  'img/rank/large/gold-III.svg', 'img/rank/large/gold-II.svg', 'img/rank/large/gold-I.svg',
  'img/rank/large/platinum-III.svg', 'img/rank/large/platinum-II.svg', 'img/rank/large/platinum-I.svg',
  'img/rank/large/diamond-III.svg', 'img/rank/large/diamond-II.svg', 'img/rank/large/diamond-I.svg', 'img/rank/large/titan.svg',
  'img/rank/small/bronze-III.svg', 'img/rank/small/bronze-II.svg', 'img/rank/small/bronze-I.svg',
  'img/rank/small/silver-III.svg', 'img/rank/small/silver-II.svg', 'img/rank/small/silver-I.svg',
  'img/rank/small/gold-III.svg', 'img/rank/small/gold-II.svg', 'img/rank/small/gold-I.svg',
  'img/rank/small/platinum-III.svg', 'img/rank/small/platinum-II.svg', 'img/rank/small/platinum-I.svg',
  'img/rank/small/diamond-III.svg', 'img/rank/small/diamond-II.svg', 'img/rank/small/diamond-I.svg', 'img/rank/small/titan.svg'];

// Update policy (V3 hardening, deliberate): a new version installs and takes over at once (skipWaiting + clients.claim). An open page is
// NOT reloaded: it keeps the code it already loaded, so a live workout carries on; the new version is used at the next start.
// Saved data lives in localStorage, never in this cache, so updates cannot touch it.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Only the app's own files in SHELL are cached, and only good answers (200): an error page or a 404 can never replace a working offline copy.
const BASE = new URL('./', self.location).href, SHELL_URLS = new Set(SHELL.map(p => new URL(p, BASE).href));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // the Inter font: cached the first time, so it works offline (the stylesheet answer is opaque, so it cannot be checked; errors are not kept)
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) { e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; }))); return; }
  if (url.origin !== location.origin) return; // never touch API calls
  const key = url.origin + url.pathname, shell = SHELL_URLS.has(key);
  // pictures (rank plates, icons): from the phone first, so they never vanish while a weak or missing connection makes the network answer slowly;
  // they change only with a new CACHE (which installs fresh copies), so cache-first never shows an old one for long
  if (shell && /\.(svg|png)$/.test(url.pathname)) { e.respondWith(caches.match(key).then(hit => hit || fetch(e.request).then(r => { if (r.ok && r.type === 'basic') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); } return r; }))); return; }
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => {   // always ask GitHub whether the file changed (a cheap 304 when not): the page and its scripts can never come from different versions
      if (shell && r.ok && r.type === 'basic') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
      // an error page instead of an app file (a busy or half-updated server): the copy on the phone, or the app would start with a piece missing
      if (shell && r.status >= 400) return caches.match(key).then(hit => hit || r);
      return r;
    }).catch(() => caches.match(shell ? key : e.request, { ignoreSearch: true }).then(hit => hit || (e.request.mode === 'navigate' ? caches.match(BASE) : hit)))
  );
});
