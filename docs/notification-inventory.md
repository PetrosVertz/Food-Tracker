# Food Track · Notifications Inventory

Generated 2026-12-17 from the code. Every message here is the small pop-up at the top of the screen (a "toast"), made by `toast()` in `js/ui.js`.

**How the icon works today:** the icon on the left is chosen when the message appears, by the page you are on (`toastKind()` in `js/ui.js`): My Food Log = bowl, Gym (and the live workout window) = dumbbell, Food Library = fridge, Profile/Settings = person. A caller can force its own icon by passing a 4th value, e.g. `toast(msg, label, undo, 'capsule')`. **Today no message passes its own icon**, so every message in a page shows that page's icon.

**Reading the tables:** "Area" is the page the message normally appears on. "Button" shows the action pill (Undo, Scan Next, etc.). Messages with several wordings (A / B) are one place that picks one of them. "(built in code)" means the text is made on the spot.

**Not covered:** the app has no phone/push notifications (no Notification API). Other alerts that are not toasts: confirm dialogs (`ask()`, about 30 places) and the AI "bubble". Say if you want those listed too.

Total: 211 places, in 25 files.


## Gym: 37 places (shows: dumbbell)

| # | Message (English) | Where | Function | Button |
|---|---|---|---|---|
| 1 | You already have this exercise: reused it | `js/excreate.js:240` | bad |  |
| 2 | {n} imported  /  You already have {n} | `js/excreate.js:258` | cxScanned |  |
| 3 | Hint text shown when a hold-button is only tapped (e.g. "hold to finish") | `js/gym.js:369` | stop |  |
| 4 | Enter the time first.  /  Type the weight and reps | `js/gym.js:525` | tickSet |  |
| 5 | Choose how this is counted before the first set. | `js/gym.js:527` | tickSet |  |
| 6 | New Record! {n}: {v} min  /  New Record! {n}: {v} km | `js/gym.js:536` | tickSet |  |
| 7 | Weight record! {n} {w} kg × {r} | `js/gym.js:546` | tickSet |  |
| 8 | Volume record! {n}: {v} kg moved | `js/gym.js:550` | tickSet |  |
| 9 | Left / Right On  /  Left / Right Off | `js/gym.js:645` | wheelAct | Undo |
| 10 | Leaderboard Attempt On  /  Leaderboard Attempt Off | `js/gym.js:647` | wheelAct | Undo |
| 11 | New leaderboard 1RM: {n} {kg} kg | `js/gym.js:657` | boardCheer |  |
| 12 | Taken out of the superset | `js/gym.js:678` | ssMove |  |
| 13 | Rest is over | `js/gym.js:716` | tickRest |  |
| 14 | Positions saved for {n} | `js/gym.js:1614` | mpSave |  |
| 15 | Attachment removed | `js/gym.js:1756` | attChoose | Undo |
| 16 | {n} saved for this exercise | `js/gym.js:1757` | attChoose |  |
| 17 | Edit-finished-workout check message (bad minutes / bad set values) | `js/gym.js:2456` | heSave |  |
| 18 | Could not save. Nothing was changed. | `js/gym.js:2459` | heSave |  |
| 19 | Workout updated. | `js/gym.js:2461` | heSave |  |
| 20 | Added {n} exercises | `js/gym.js:2569` | acceptBulbPlan |  |
| 21 | Saved “{n}” to your workouts | `js/gym.js:2625` | saveSessionAsTpl |  |
| 22 | A workout is already running. Finish it first, or Save this one for later. | `js/gym.js:2795` | gcWorkoutCards |  |
| 23 | Week saved | `js/wire/04-gym.js:78` | WD |  |
| 24 | Swapped to {n} | `js/wire/04-gym.js:215` | exScore |  |
| 25 | Log at least one set first | `js/wire/04-gym.js:264` | finishWorkout |  |
| 26 | Workout saved. It ended by itself at {t}, your last set. | `js/wire/04-gym.js:285` | finishWorkout |  |
| 27 | Workout discarded (nothing was ticked). | `js/wire/04-gym.js:330` | checkEmptyIdle |  |
| 28 | No saved workouts yet. | `js/wire/04-gym.js:453` | openTplNew |  |
| 29 | Updated | `js/wire/04-gym.js:462` | commitTpl |  |
| 30 | Deleted {n} | `js/wire/04-gym.js:473` | delTpl | Undo |
| 31 | Superset made · drag one out to unlink | `js/wire/04-gym.js:509` | delTpl |  |
| 32 | Removed {n} | `js/wire/04-gym.js:516` | delTpl | Undo |
| 33 | Removed {n} | `js/wire/04-gym.js:518` | delTpl | Undo |
| 34 | Set removed | `js/wire/04-gym.js:524` | delTpl | Undo |
| 35 | Marked as healed | `js/wire/04-gym.js:624` | cancel | Undo |
| 36 | Updated “{n}” with your changes | `js/wire/10-workout.js:181` | markLive |  |
| 37 | This applies to all exercises. | `js/wire/10-workout.js:268` | exsChanged |  |

## My Food Log (Today, Log, Supplements): 51 places (shows: bowl)

| # | Message (English) | Where | Function | Button |
|---|---|---|---|---|
| 1 | Nothing to add yet | `js/meal.js:296` | askGo |  |
| 2 | Nothing to add yet | `js/meal.js:401` | mealLog |  |
| 3 | Message built when a suggested meal is logged (with Undo) | `js/meal.js:418` | undo | undo |
| 4 | {n} not taken  /  {n} taken | `js/supplements.js:102` | suppTick | Undo |
| 5 | {n} not found in your foods, not logged | `js/today.js:128` | planLogItems |  |
| 6 | Added  /  Added {n} foods  /  {n} not found in your foods, not logged | `js/today.js:142` | planAddMeal | Undo |
| 7 | Added  /  Added {n} foods  /  {n} not found in your foods, not logged | `js/today.js:147` | planAddItem | Undo |
| 8 | Suggestion removed | `js/today.js:180` | done | Undo |
| 9 | Type an amount | `js/today.js:375` | lwAdd |  |
| 10 | Logged {n} · {k} kcal  /  → added to groceries | `js/today.js:411` | lwDone | Undo |
| 11 | Type an amount | `js/today.js:454` | lwEditSave |  |
| 12 | No internet. Your saved and built-in foods still work.  /  The online food sites are busy. Try again in a minute. | `js/today.js:514` | runLogOnline |  |
| 13 | Type what you ate | `js/today.js:637` | saveQuick |  |
| 14 | Logged {n} · {k} kcal | `js/today.js:642` | done | Undo |
| 15 | Deleted {n} | `js/today.js:884` | delEntry | Undo |
| 16 | Finding… | `js/today.js:1547` | logQNameAsk |  |
| 17 | Nothing to add yet | `js/today.js:1548` | logQNameAsk |  |
| 18 | Give the meal a name | `js/today.js:1555` | logQNameOk |  |
| 19 | Finding… | `js/today.js:1578` | logQLogAll |  |
| 20 | Pick a food for the rows marked Not Found, or remove them, to add the list.  /  Nothing to add yet | `js/today.js:1579` | logQLogAll |  |
| 21 | Type an amount | `js/today.js:1597` | logQLogAll |  |
| 22 | Message built when a suggested meal is logged (with Undo) | `js/today.js:1607` | logQLogAll | undo |
| 23 | Nothing added ({n} discarded) | `js/today.js:1726` | logFabWire |  |
| 24 | Type an amount | `js/wire/03-fridge-today.js:45` | nowHM |  |
| 25 | In the {l} | `js/wire/03-fridge-today.js:51` | nowHM | Scan Next |
| 26 | Updated | `js/wire/03-fridge-today.js:56` | nowHM |  |
| 27 | Removed {n}  /  → added to groceries | `js/wire/03-fridge-today.js:64` | nowHM | Undo |
| 28 | Type an amount | `js/wire/03-fridge-today.js:78` | nowHM |  |
| 29 | Used {a} of {n} | `js/wire/03-fridge-today.js:85` | nowHM |  |
| 30 | Logged {n} | `js/wire/03-fridge-today.js:90` | nowHM |  |
| 31 | Updated | `js/wire/03-fridge-today.js:94` | nowHM |  |
| 32 | Deleted {n} | `js/wire/03-fridge-today.js:102` | nowHM | Undo |
| 33 | {n} is finished  /  → added to groceries | `js/wire/03-fridge-today.js:106` | nowHM |  |
| 34 | Deleted {n} | `js/wire/03-fridge-today.js:146` | del | Undo |
| 35 | Deleted {n} | `js/wire/03-fridge-today.js:155` | shopDockText | Undo |
| 36 | Deleted {n} | `js/wire/03-fridge-today.js:157` | shopDockText | Undo |
| 37 | Nothing logged yesterday | `js/wire/03-fridge-today.js:192` | armMidnight |  |
| 38 | Copied {n} items from yesterday | `js/wire/03-fridge-today.js:195` | armMidnight | Undo |
| 39 | Combo saved: {n} | `js/wire/03-fridge-today.js:204` | armMidnight |  |
| 40 | Deleted {n} | `js/wire/03-fridge-today.js:210` | armMidnight | Undo |
| 41 | Add your weight in Your Body first. | `js/wire/03-fridge-today.js:252` | lwStepRow |  |
| 42 | Targets saved | `js/wire/03-fridge-today.js:268` | rd |  |
| 43 | Set your targets first (Targets, at the top). | `js/wire/03-fridge-today.js:289` | planBusy |  |
| 44 | Add an AI key in Settings › AI first, or type the label in. | `js/wire/03-fridge-today.js:290` | planBusy |  |
| 45 | Couldn’t plan: {e} | `js/wire/03-fridge-today.js:296` | planBusy |  |
| 46 | Skipped: today uses your rest-day targets | `js/wire/06-launcher-logging-shop.js:32` | skipGymDay |  |
| 47 | Add your weight first | `js/wire/06-launcher-logging-shop.js:57` | WD1 |  |
| 48 | This needs an AI key (Settings › AI). | `js/wire/06-launcher-logging-shop.js:69` | WD1 |  |
| 49 | This needs an AI key (Settings › AI). | `js/wire/06-launcher-logging-shop.js:78` | WD1 |  |
| 50 | This needs an AI key (Settings › AI). | `js/wire/06-launcher-logging-shop.js:79` | WD1 |  |
| 51 | Weight saved | `js/wire/06-launcher-logging-shop.js:158` | tokz |  |

## Food Library (Foods, Recipes, Fridge, Groceries): 61 places (shows: fridge)

| # | Message (English) | Where | Function | Button |
|---|---|---|---|---|
| 1 | Type a pack size first | `js/food.js:229` | addPack |  |
| 2 | Updated | `js/food.js:332` | commit |  |
| 3 | Saved{i} · In the fridge too  /  Saved {i} | `js/food.js:333` | commit | Scan Next |
| 4 | Saved{i} · In the fridge too | `js/food.js:334` | commit | notInFridge |
| 5 | Saved {i} | `js/food.js:335` | commit |  |
| 6 | Already in your foods | `js/food.js:482` | lookup |  |
| 7 | Saved to your Database too, so next time it's instant | `js/food.js:500` | lookup |  |
| 8 | Couldn't read it. Try listing each ingredient with an amount. | `js/food.js:603` | foodsQuickRecipe |  |
| 9 | Couldn't read it. Try listing each ingredient with an amount.  /  Write each ingredient with grams, or add an AI key (Settings › AI) for the AI. | `js/food.js:605` | foodsQuickRecipe |  |
| 10 | Added {n} ingredients. Check the amounts. | `js/food.js:609` | foodsQuickRecipe |  |
| 11 | {n} logged | `js/food.js:689` | logQuickMeal | Undo |
| 12 | {n} is in Meals now  /  {n} is in Recipes now | `js/food.js:703` | moveMeal | Undo |
| 13 | Nothing to send | `js/food.js:737` | shareList |  |
| 14 | List copied | `js/food.js:739` | shareList |  |
| 15 | Give the product a name | `js/food.js:855` | trySave |  |
| 16 | Protein, carbs and fat are needed | `js/food.js:856` | trySave |  |
| 17 | Some numbers look off | `js/food.js:857` | trySave |  |
| 18 | Deleted {n}  /  → added to groceries | `js/fridge.js:178` | shopFDone | Undo |
| 19 | → added to groceries | `js/fridge.js:179` | shopFDone |  |
| 20 | Deleted {n} | `js/fridge.js:202` | shopFClick | Undo |
| 21 | Updated | `js/fridge.js:211` | shopFChange |  |
| 22 | This needs an AI key (Settings › AI). | `js/fridge.js:215` | shopCamera |  |
| 23 | Light not available | `js/receipt.js:201` | torch |  |
| 24 | Couldn't process the photo. Try again. | `js/receipt.js:212` | process |  |
| 25 | Couldn't process the photo. Try again. | `js/receipt.js:220` | fromFile |  |
| 26 | In the fridge: {n} | `js/shop.js:31` | grocTick |  |
| 27 | Save {n} as a food? | `js/shop.js:32` | grocTick | grocMakeBtn |
| 28 | Deleted {n} | `js/shop.js:70` | shopRemove | Undo |
| 29 | Added {n} items to the fridge  /  {n} without a food skipped | `js/shop.js:122` | shopAddAll | Undo |
| 30 | This needs an AI key (Settings › AI). | `js/shop.js:337` | checkFoods |  |
| 31 | {p} can’t look things up on the web here. Choose Gemini in Settings › AI for this. | `js/shop.js:338` | checkFoods |  |
| 32 | All your foods are already checked | `js/shop.js:339` | checkFoods |  |
| 33 | Updated | `js/shop.js:389` | checkDecide |  |
| 34 | Turn on My Fridge in Settings › Tabs | `js/wire/02-food.js:30` | dist |  |
| 35 | Deleted {n} | `js/wire/02-food.js:113` | dist | Undo |
| 36 | Light not available | `js/wire/02-food.js:135` | dist |  |
| 37 | Type the numbers under the barcode first | `js/wire/02-food.js:153` | dist |  |
| 38 | Barcodes have 8 or 13 digits, keep going | `js/wire/02-food.js:154` | dist |  |
| 39 | Give the meal a name | `js/wire/02-food.js:239` | newRow |  |
| 40 | Add at least one ingredient | `js/wire/02-food.js:241` | newRow |  |
| 41 | Choose a food for every ingredient (orange ones) | `js/wire/02-food.js:242` | newRow |  |
| 42 | Some ingredients have no amount | `js/wire/02-food.js:243` | newRow |  |
| 43 | The empty pot weighs more than the full one, check the numbers | `js/wire/02-food.js:244` | newRow |  |
| 44 | Saved {n} | `js/wire/02-food.js:257` | newRow |  |
| 45 | Deleted {n} | `js/wire/02-food.js:264` | newRow | Undo |
| 46 | Type what you’re making first | `js/wire/02-food.js:270` | newRow |  |
| 47 | Pick the foods that were not found, then save. | `js/wire/02-food.js:313` | openRecipeInCook |  |
| 48 | {a} added to Shopping · {s} already covered | `js/wire/02-food.js:314` | openRecipeInCook |  |
| 49 | One serving of {n} logged | `js/wire/02-food.js:322` | logServing | Undo |
| 50 | {n} saved to Recipes | `js/wire/02-food.js:343` | renderRecipeTiles |  |
| 51 | Give it a name | `js/wire/02-food.js:423` | unitLabel |  |
| 52 | Add the dose | `js/wire/02-food.js:424` | unitLabel |  |
| 53 | Updated  /  Saved {i} | `js/wire/02-food.js:432` | unitLabel |  |
| 54 | Deleted {n} | `js/wire/02-food.js:438` | unitLabel | Undo |
| 55 | This needs an AI key (Settings › AI). | `js/wire/02-food.js:450` | unitLabel |  |
| 56 | {n} is not food, so it was skipped. | `js/wire/02-food.js:459` | unitLabel |  |
| 57 | Saved to your Database too, so next time it's instant | `js/wire/02-food.js:475` | unitLabel |  |
| 58 | Couldn't recognise it. Try a clearer photo of the front, or the label. | `js/wire/02-food.js:477` | unitLabel |  |
| 59 | Pick at least one, or type something | `js/wire/05-nav-cook-gym.js:67` | refState |  |
| 60 | Add an AI key in Settings › AI first, or type the label in. | `js/wire/05-nav-cook-gym.js:68` | refState |  |
| 61 | That answer was not a usable recipe, so nothing was saved. Try again.  /  Couldn’t get a recipe: {e} | `js/wire/05-nav-cook-gym.js:80` | refState |  |

## Profile and Settings: 38 places (shows: person (user))

| # | Message (English) | Where | Function | Button |
|---|---|---|---|---|
| 1 | Pick a day in the last year, not in the future | `js/athlete/cycle.js:57` | wire |  |
| 2 | Saved | `js/athlete/cycle.js:59` | wire |  |
| 3 | Cycle data deleted | `js/athlete/cycle.js:60` | wire |  |
| 4 | Not logged | `js/athlete/lateday.js:59` | answer |  |
| 5 | Logged for yesterday ({d})  /  Logged for today ({d}) | `js/athlete/lateday.js:63` | answer |  |
| 6 | Saved: your coaches will use your answer | `js/athlete/thinks.js:162` | wire | Undo |
| 7 | Got it, your coaches won't use that | `js/athlete/thinks.js:165` | wire | Undo |
| 8 | Pick up to 3. Tap one to remove it first. | `js/profile.js:45` | togglePick |  |
| 9 | Choose a lift, a weight and a date (not in the future). | `js/profile.js:294` | saveOrm |  |
| 10 | 1RM saved | `js/profile.js:295` | saveOrm |  |
| 11 | The AI has forgotten what it learned | `js/wire/08-settings-boot.js:35` | fillModelPicks |  |
| 12 | That note was deleted meanwhile. | `js/wire/08-settings-boot.js:53` | memSave |  |
| 13 | Note updated | `js/wire/08-settings-boot.js:55` | memSave |  |
| 14 | Deleted | `js/wire/08-settings-boot.js:61` | memSave | Undo |
| 15 | Coach style saved | `js/wire/08-settings-boot.js:78` | sel |  |
| 16 | Share code copied | `js/wire/08-settings-boot.js:80` | sel |  |
| 17 | Added: {n} | `js/wire/08-settings-boot.js:85` | sel |  |
| 18 | Copied | `js/wire/08-settings-boot.js:88` | sel |  |
| 19 | The late-night question will ask again | `js/wire/08-settings-boot.js:89` | sel |  |
| 20 | No corrections saved yet. | `js/wire/08-settings-boot.js:90` | sel |  |
| 21 | Corrections file ready: {n} corrections  /  Corrections file saved: {n} corrections | `js/wire/08-settings-boot.js:91` | sel |  |
| 22 | Could not make the file | `js/wire/08-settings-boot.js:91` | sel |  |
| 23 | No corrections saved yet. | `js/wire/08-settings-boot.js:92` | sel |  |
| 24 | Corrections cleared | `js/wire/08-settings-boot.js:92` | sel |  |
| 25 | Report copied. It has numbers only: no messages, photos or answers. | `js/wire/08-settings-boot.js:94` | sel |  |
| 26 | AI usage cleared | `js/wire/08-settings-boot.js:95` | sel |  |
| 27 | Settings saved | `js/wire/08-settings-boot.js:101` | sel |  |
| 28 | Nothing to copy yet | `js/wire/08-settings-boot.js:109` | sel |  |
| 29 | Copied, paste it to Claude | `js/wire/08-settings-boot.js:111` | sel |  |
| 30 | That file isn’t a Tracker backup | `js/wire/08-settings-boot.js:123` | sel |  |
| 31 | That file isn’t a Tracker backup | `js/wire/08-settings-boot.js:126` | sel |  |
| 32 | This backup is from a newer app version. Update the app first, then import it.  /  That file isn’t a Tracker backup | `js/wire/08-settings-boot.js:127` | sel |  |
| 33 | Imported: {a} new, {u} updated | `js/wire/08-settings-boot.js:136` | sel |  |
| 34 | Import result message (varies) | `js/wire/08-settings-boot.js:148` | sel |  |
| 35 | Saved | `js/wire/08-settings-boot.js:169` | sel |  |
| 36 | Targets saved | `js/wire/08-settings-boot.js:171` | sel |  |
| 37 | Gym Buddy is now the first tab  /  Today's Food is the first tab again | `js/wire/08-settings-boot.js:257` | drawSpiderRange |  |
| 38 | Food preferences saved | `js/wire/08-settings-boot.js:263` | drawSpiderRange |  |

## Any page (shared): 24 places (shows: follows whichever tab is open)

| # | Message (English) | Where | Function | Button |
|---|---|---|---|---|
| 1 | Still thinking… | `js/coach.js:347` | send |  |
| 2 | Remembered for all coaches  /  Updated what the coaches remember | `js/coach.js:409` | memNote | Undo |
| 3 | Recalibrated: {n} counts from today | `js/coach.js:452` | ciMsg | Undo |
| 4 | Type an age between 13 and 100 | `js/coach.js:470` | ciMsg |  |
| 5 | Message copied | `js/coach.js:507` | stop |  |
| 6 | Microphone off after 2 minutes of quiet. Tap it to talk again. | `js/coach.js:586` | micGo |  |
| 7 | Allow the microphone for this app in your phone settings, then try again.  /  Couldn't hear that. Try again or type it. | `js/coach.js:587` | micGo |  |
| 8 | Couldn't answer just now ({e}). Try again in a moment. | `js/coach.js:770` | init |  |
| 9 | {n} AI uses today. Free Gemini keys have a daily limit (a few hundred); if the AI stops answering, it resets tomorrow. | `js/platform/ai.js:22` | count |  |
| 10 | Still thinking… | `js/platform/ai.js:102` | bubble |  |
| 11 | AI use today: {n} of {c} requests | `js/platform/ai.js:199` | ask |  |
| 12 | Working on it. Keep using the app; tap the bubble when it's ready. | `js/platform/ai.js:203` | ask |  |
| 13 | Could not save on this device | `js/platform/store.js:58` | write |  |
| 14 | Could not save on this device | `js/platform/store.js:60` | write |  |
| 15 | Could not save on this device | `js/platform/store.js:168` | saveMany |  |
| 16 | Could not save on this device | `js/platform/store.js:177` | saveMany |  |
| 17 | Streak note after the gym plan changes (planNote) | `js/streak.js:240` | markSeen |  |
| 18 | Your streak now grows with every workout. Tap the flame to see how it works. | `js/streak.js:308` | streakNotify | stkIntroBtn |
| 19 | Streak news (milestone / level message) | `js/streak.js:312` | streakNotify | stkMore |
| 20 | This needs an AI key. | `js/ui.js:320` | aiNeedKey | aiKeyGo |
| 21 | Backup saved | `js/ui.js:837` | backupNow |  |
| 22 | Backup error text (error message from the browser) | `js/ui.js:838` | backupNow |  |
| 23 | Couldn’t open that photo. | `js/ui.js:1008` | phPick |  |
| 24 | Profile photo saved | `js/ui.js:1015` | phSave |  |
