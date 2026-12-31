// All app text in English + Greek (S table, t() reads it).
// Food Tracker · Gym Buddy — plain browser script (no build step). All files share one global scope; load order is set in index.html.

// ======================= text in both languages =======================
const S = {
 tFridge:['Inventory','Απόθεμα'],
 tGroc:['Groceries','Ψώνια'], soon:['soon','σύντομα'],
 nFoods:['{n} foods','{n} τρόφιμα'], nFood:['1 food','1 τρόφιμο'], nMeals:['{n} meals','{n} φαγητά'], nMeal:['1 meal','1 φαγητό'],
 tabStore:['Store-Bought','Από το μαγαζί'], tabMeals:['Recipes','Συνταγές'],
 searchFoods:['Search food, brand or category…','Αναζήτηση τροφίμου, μάρκας ή κατηγορίας…'], searchMeals:['Search your meals…','Αναζήτηση φαγητών…'],
 addFood:['Add food','Προσθήκη τροφίμου'], addSub:['Barcode is fastest. If the product isn’t found, snap the label.','Το barcode είναι το πιο γρήγορο. Αν δεν βρεθεί, φωτογράφισε την ετικέτα.'],
 optScan:['Scan barcode<small>Live camera, looks it up on Open Food Facts</small>','Σάρωση barcode<small>Ζωντανή κάμερα, αναζήτηση στο Open Food Facts</small>'],
 optManual:['Type it in<small>Copy the numbers off the label</small>','Πληκτρολόγηση<small>Αντέγραψε τους αριθμούς από την ετικέτα</small>'],
 cancel:['Cancel','Άκυρο'], close:['Close','Κλείσιμο'], back:['Back','Πίσω'], save:['Save','Αποθήκευση'], skip:['Skip','Παράλειψη'], add:['Add','Προσθήκη'],
 delete:['Delete','Διαγραφή'], duplicate:['Duplicate','Αντίγραφο'], edit:['Edit','Επεξεργασία'],
 scanTitle:['Scan barcode','Σάρωση barcode'], scanSub:['Hold the phone 15–20 cm away with the barcode inside the box.','Κράτα το κινητό 15–20 εκ. μακριά, με το barcode μέσα στο πλαίσιο.'],
 light:['Light','Φως'],
 lookUp:['Look up','Αναζήτηση'],
 startingCam:['Starting camera…','Άνοιγμα κάμερας…'], lookingUp:['Looking up {c}…','Αναζήτηση {c}…'],
 camBlocked:['Camera permission was blocked. Allow it in your browser settings, or use a photo / type the number.','Η κάμερα μπλοκαρίστηκε. Επίτρεψέ την στις ρυθμίσεις του browser ή χρησιμοποίησε φωτογραφία / γράψε τον αριθμό.'],
 camHttps:['The camera only works on your https:// link. Type the number below instead.','Η κάμερα δουλεύει μόνο στο https:// link. Γράψε τον αριθμό από κάτω.'],
 camFail:['Couldn’t start the live scanner. Use “Scan from a photo” or type the number.','Δεν ξεκίνησε η σάρωση. Δοκίμασε «Σάρωση από φωτογραφία» ή γράψε τον αριθμό.'],
 readingPhoto:['Reading the barcode from the photo…','Διαβάζω το barcode από τη φωτογραφία…'],
 noCodeInPhoto:['No barcode found in that photo. Get closer and keep it sharp, or type the number.','Δεν βρέθηκε barcode. Πλησίασε και κράτα τη φωτογραφία καθαρή, ή γράψε τον αριθμό.'],
 photoFail:['Couldn’t read that photo. Type the number below instead.','Δεν διαβάστηκε η φωτογραφία. Γράψε τον αριθμό από κάτω.'],
 typeCodeFirst:['Type the numbers under the barcode first','Γράψε πρώτα τους αριθμούς του barcode'], codeShort:['Barcodes have 8 or 13 digits, keep going','Τα barcode έχουν 8 ή 13 ψηφία, συνέχισε'],
 codeInvalid:['That number doesn’t look like a valid barcode (a digit may be off). Look it up anyway?','Ο αριθμός δεν μοιάζει με σωστό barcode (ίσως λάθος ψηφίο). Αναζήτηση έτσι κι αλλιώς;'],
 alreadyHave:['Already in your foods','Υπάρχει ήδη στα τρόφιμά σου'],
 notInOFF:['not in Open Food Facts','δεν υπάρχει στο Open Food Facts'], noMacros:['found, but with no macros','βρέθηκε, αλλά χωρίς μακροθρεπτικά'], lookupFail:['lookup failed (no internet?)','η αναζήτηση απέτυχε (χωρίς ίντερνετ;)'],
 notFoundMsg:['Barcode {c}: {why}. Snap the nutrition label or type it in, and the barcode will be saved with it.','Barcode {c}: {why}. Φωτογράφισε την ετικέτα ή πληκτρολόγησέ το, και το barcode θα αποθηκευτεί μαζί.'],
 needKey:['Add an AI key in Settings › AI first, or type the label in.','Βάλε πρώτα ένα κλειδί AI στις Ρυθμίσεις › AI, ή πληκτρολόγησε την ετικέτα.'],
 readingLabel:['Reading the label…','Διαβάζω την ετικέτα…'], labelFail:['Couldn’t read it: {e}. Try a sharper, straight-on photo, or type it in.','Δεν διαβάστηκε: {e}. Δοκίμασε πιο καθαρή φωτογραφία ή πληκτρολόγησέ το.'],
 newFood:['New Food', 'Νέο Τρόφιμο'], editFood:['Edit Food', 'Αλλαγή Τροφίμου'],
 checkLabel:['Check the numbers against the label, then save.','Έλεγξε τους αριθμούς με την ετικέτα και αποθήκευσε.'], changeAny:['Change anything, then save.','Άλλαξε ό,τι θέλεις και αποθήκευσε.'],
 copyOf:['Copy of an existing food: change the flavour or size, then save.','Αντίγραφο τροφίμου: άλλαξε γεύση ή μέγεθος και αποθήκευσε.'],
 foodType:['Food type','Είδος τροφίμου'], brand:['Brand','Μάρκα'], brandPh:['e.g. Μεβγάλ','π.χ. Μεβγάλ'], noBrand:['No brand','Χωρίς μάρκα'],
 product:['Product','Προϊόν'], productPh:['e.g. Greek yogurt 2%','π.χ. Γιαούρτι στραγγιστό 2%'],
 labelFor:['Label values are for the food when it’s…','Οι τιμές της ετικέτας είναι για το τρόφιμο…'],
 uncooked:['Uncooked','Ωμό'], cooked:['Cooked','Μαγειρεμένο'], ready:['Ready to eat','Έτοιμο'],
 stateHint:['Rice, pasta, oats and raw meat labels are almost always uncooked values.','Σε ρύζι, ζυμαρικά, βρώμη και ωμό κρέας, οι τιμές είναι σχεδόν πάντα για ωμό.'],
 measuredIn:['Measured in','Μετριέται σε'], grams:['Grams (g)','Γραμμάρια (g)'], millilitres:['Millilitres (ml)','Χιλιοστόλιτρα (ml)'],
 per100:['Per 100 {u}','Ανά 100 {u}'], protein:['Protein','Πρωτ.'], carbs:['Carbs','Υδατ.'], fat:['Fat','Λιπαρά'],
 sugar:['Sugar','Σάκχαρα'], satFat:['Sat. fat','Κορεσμ.'], salt:['Salt','Αλάτι'],
 packSizes:['Pack sizes you buy','Μεγέθη συσκευασίας που αγοράζεις'],
 packHint:['Add every size you buy (e.g. 1000 and 1500 ml milk). Tap the star on the one you usually get.','Πρόσθεσε κάθε μέγεθος που παίρνεις (π.χ. 1000 και 1500 ml γάλα). Πάτα το αστέρι σε αυτό που παίρνεις συνήθως.'],
 comesAs:['Comes as','Έρχεται σε'], whole:['Whole / loose','Ολόκληρο / χύμα'], slices:['Slices','Φέτες'], pieces:['Pieces','Τεμάχια'],
 slice:['slice','φέτα'], piece:['piece','τεμάχιο'], slicesW:['slices','φέτες'], piecesW:['pieces','τεμάχια'],
 oneWeighs:['One {w} weighs ({u})','Μία {w} ζυγίζει ({u})'], orCount:['Or: {ws} in the pack','Ή: {ws} στη συσκευασία'],
 weighOnePh:['weigh one','ζύγισε μία'], countPh:['count them','μέτρησέ τες'],
 everyCounts:['Every {w} counts as {s}.','Κάθε {w} μετράει {s}.'], usingEst:['Using the database estimate ({s}) until you weigh one.','Χρησιμοποιώ την εκτίμηση της βάσης ({s}) μέχρι να ζυγίσεις.'],
 weighOrCount:['Weigh one {w}, or count them and it divides the pack for you.','Ζύγισε μία {w}, ή μέτρησέ τες και διαιρείται η συσκευασία.'],
 addPackFirst:['Add the pack size above first, then it can divide.','Πρόσθεσε πρώτα το μέγεθος συσκευασίας για να γίνει η διαίρεση.'],
 showOnList:['Show on the main list','Εμφάνιση στη λίστα'], auto:['Auto','Αυτόματο'], perPack:['Per pack','Ανά συσκευασία'], perW:['Per {w}','Ανά {w}'],
 autoPicks:['Auto picks {x}','Το αυτόματο δείχνει {x}'], showing:['Showing {x}','Εμφανίζεται {x}'],
 becausePieces:[' because it comes in {ws}.',' επειδή έρχεται σε {ws}.'], becauseSmall:[' because the pack is {n} {u} or less.',' επειδή η συσκευασία είναι έως {n} {u}.'], becauseBig:[' for big packs and loose food.',' για μεγάλες συσκευασίες και χύμα.'],
 perWLabel:['per {w}','ανά {w}'], perPackLabel:['per pack','ανά συσκευασία'], per100Label:['per 100 {u}','ανά 100 {u}'],
 onePiece:['1 {w}','1 {w}'], wholePack:['Whole pack','Όλη η συσκευασία'],
 barcode:['Barcode','Barcode'], notes:['Notes','Σημειώσεις'], notesPh:['e.g. ‘only at Lidl’','π.χ. «μόνο στα Lidl»'],
 filledFrom:['Filled from {s}. Double-check before saving.','Συμπληρώθηκε από {s}. Έλεγξέ το πριν την αποθήκευση.'], lastUpdated:['Last updated {d}','Τελευταία αλλαγή {d}'],
 theLabelPhoto:['the label photo','τη φωτογραφία ετικέτας'],
 guessed:['Guessed from the name, tap to change','Μαντεύτηκε από το όνομα, πάτα για αλλαγή'], tapChange:['Tap to change','Πάτα για αλλαγή'],
 chooseType:['Choose food type','Διάλεξε είδος'], chooseTypeSub:['Dairy, meat, vegetables…','Γαλακτοκομικά, κρέας, λαχανικά…'],
 pickTypeSub:['Pick a category, then the closest match.','Διάλεξε κατηγορία και μετά το πιο κοντινό.'], allCats:['All categories','Όλες οι κατηγορίες'], general:['General','Γενικά'],
 noKcal:['No kcal? Macros add up to ~{n}. Tap to use that.','Χωρίς θερμίδες; Τα μακρο βγάζουν ~{n}. Πάτα για να το χρησιμοποιήσεις.'],
 kcalWarn:['Heads up: macros add up to ~{n} kcal but the label says {k}. Worth a second look.','Προσοχή: τα μακρο βγάζουν ~{n} kcal αλλά η ετικέτα γράφει {k}. Ξανακοίτα το.'],
 kcalOk:['Macros check out (~{n} kcal).','Τα μακρο ταιριάζουν (~{n} kcal).'],
 needName:['Give the product a name','Δώσε όνομα στο προϊόν'], needMacros:['Protein, carbs and fat are needed','Χρειάζονται πρωτεΐνη, υδατάνθρακες και λιπαρά'], numbersOff:['Some numbers look off','Κάποιοι αριθμοί δεν φαίνονται σωστοί'],
 typePack:['Type a pack size first','Γράψε πρώτα μέγεθος συσκευασίας'],
 
 
 
 sameCode:['This barcode is already saved as “{n}”. Save another one anyway?','Αυτό το barcode υπάρχει ήδη ως «{n}». Αποθήκευση ξανά;'],
 sameName:['You already have “{n}”. Save a second one anyway?','Έχεις ήδη «{n}». Αποθήκευση δεύτερου;'],
 saved:['Saved {i}','Αποθηκεύτηκε {i}'], updated:['Updated','Ενημερώθηκε'], deleted:['Deleted {n}','Διαγράφηκε: {n}'], undo:['Undo','Αναίρεση'],
 noFoods:['<b>No foods yet</b>Tap Scan Food and scan your first barcode, or Add Food to type one in.','<b>Δεν έχεις τρόφιμα ακόμα</b>Πάτα «Προσθήκη» και σκάναρε το πρώτο barcode.'],
 nothingMatches:['Nothing matches “{q}”.','Τίποτα για «{q}».'], nothingHere:['Nothing here.','Τίποτα εδώ.'],
 all:['All','Όλα'], noType:['No Type','Χωρίς είδος'], sortRecent:['Sort: <b>Recent</b>','Ταξινόμηση: <b>Πρόσφατα</b>'], sortAZ:['Sort: <b>A–Z</b>','Ταξινόμηση: <b>Α–Ω</b>'],
 // cook
 cookMeal:['Cook a Meal','Μαγείρεψε'], editMeal:['Edit Meal', 'Αλλαγή Φαγητού'], cookAgainT:['Cook Again','Ξανά μαγείρεμα'],
 mealNamePh:['e.g. Bolognese, chicken in the pan','π.χ. Μπολονέζ, κοτόπουλο στο τηγάνι'],
 suggestRecipe:['Suggest a Recipe','Πρότεινε συνταγή'], suggestHint:['Optional. Gets a full recipe with steps and fills in the ingredients.','Προαιρετικό. Φέρνει συνταγή με βήματα και συμπληρώνει τα υλικά.'],
 suggestNeedName:['Type what you’re making first','Γράψε πρώτα τι μαγειρεύεις'], thinking:['Writing a recipe…','Γράφω συνταγή…'],
 recipeFail:['Couldn’t get a recipe: {e}','Δεν βγήκε συνταγή: {e}'],
 ingredients:['Ingredients','Υλικά'], ingHint:['Weigh each one as it goes into the pot: raw meat, dry pasta and rice.','Ζύγισε κάθε υλικό όπως μπαίνει στην κατσαρόλα: ωμό κρέας, ξερά ζυμαρικά και ρύζι.'],
 addIngredient:['Add Ingredient','Προσθήκη υλικού'], chooseFood:['Choose food…','Διάλεξε τρόφιμο…'], from:['from {s}','από {s}'],
 rawTotal:['Raw total','Σύνολο ωμών'], finishedWeight:['Weigh the finished food','Ζύγισε το έτοιμο φαγητό'],
 finishedHint:['Cooking changes the weight (water boils off, pasta soaks it up), so this is what makes the numbers right.','Το μαγείρεμα αλλάζει το βάρος (εξατμίζεται νερό, τα ζυμαρικά το απορροφούν), γι’ αυτό αυτό κάνει τους αριθμούς σωστούς.'],
 potFull:['Pot + food (g)','Κατσαρόλα + φαγητό (g)'], potEmpty:['Empty pot (g)','Άδεια κατσαρόλα (g)'],
 resultPer100:['<b>Per 100 g cooked: {k} kcal</b> · P {p} · C {c} · F {f}','<b>Ανά 100 g μαγειρεμένο: {k} kcal</b> · P {p} · C {c} · F {f}'],
 noWeightYet:['Weigh the finished food for exact numbers. If you skip it, the raw total ({s}) is used, which can be off by a lot.','Ζύγισε το έτοιμο φαγητό για ακριβείς αριθμούς. Αν το παραλείψεις, χρησιμοποιείται το σύνολο των ωμών ({s}), που μπορεί να απέχει πολύ.'],
 foodWeight:['Finished food: {s}','Έτοιμο φαγητό: {s}'],
 saveMeal:['Save meal','Αποθήκευση'], needMealName:['Give the meal a name','Δώσε όνομα στο φαγητό'], needIng:['Add at least one ingredient','Πρόσθεσε τουλάχιστον ένα υλικό'],
 unsetIng:['Choose a food for every ingredient (orange ones)','Διάλεξε τρόφιμο για κάθε υλικό (τα πορτοκαλί)'], needGrams:['Some ingredients have no amount','Κάποια υλικά δεν έχουν ποσότητα'],
 potNegative:['The empty pot weighs more than the full one, check the numbers','Η άδεια κατσαρόλα ζυγίζει περισσότερο από τη γεμάτη, έλεγξε τους αριθμούς'],
 mealSaved:['Saved {n}','Αποθηκεύτηκε: {n}'], deleteMeal:['Delete “{n}”?','Διαγραφή «{n}»;'],
 noMeals:['<b>No meals yet</b>Pick one of the options above the next time you cook.','<b>Δεν έχεις φαγητά ακόμα</b>Διάλεξε μία από τις επιλογές πάνω την επόμενη φορά που μαγειρεύεις.'],
 recipeBadge:['recipe','συνταγή'], per100cooked:['per 100 g cooked','ανά 100 g μαγειρεμένο'],
 chooseIngredient:['Choose ingredient','Διάλεξε υλικό'], ingSearchPh:['Type a food, e.g. minced beef','Γράψε τρόφιμο, π.χ. κιμάς'],
 grpMine:['My foods','Τα τρόφιμά μου'], grpStd:['Standard foods','Βασικά τρόφιμα'], grpOnline:['Online · Open Food Facts','Online · Open Food Facts'],
 searching:['Searching online…','Αναζήτηση online…'], searchOnline:['Search Online for “{q}”','Αναζήτηση online για «{q}»'],
 onlineNone:['Nothing found online either. Add it as a new food from My foods.','Δεν βρέθηκε ούτε online. Πρόσθεσέ το ως νέο τρόφιμο από τα Τρόφιμά μου.'],
 onlineFail:['Online search failed (no internet?)','Η online αναζήτηση απέτυχε (χωρίς ίντερνετ;)'], onlineNoNet:['No internet. Your saved and built-in foods still work.','Χωρίς ίντερνετ. Τα αποθηκευμένα και τα έτοιμα τρόφιμα δουλεύουν κανονικά.'], onlineBusy:['The online food sites are busy. Try again in a minute.','Οι online σελίδες τροφίμων είναι φορτωμένες. Δοκίμασε ξανά σε ένα λεπτό.'], typeToSearch:['Start typing to search.','Ξεκίνα να γράφεις για αναζήτηση.'],
 alsoSave:['Also save it to My foods for next time','Αποθήκευση και στα Τρόφιμά μου για την επόμενη φορά'], stdValues:['standard values','βασικές τιμές'],
 recipeIdea:['Recipe idea','Πρόταση συνταγής'], recipeIdeaSub:['Use it and it’s saved with this meal, with the ingredients filled in. Say no and the meal just keeps its ingredients.','Αν τη χρησιμοποιήσεις αποθηκεύεται με το φαγητό και συμπληρώνονται τα υλικά. Αλλιώς το φαγητό κρατάει μόνο τα υλικά του.'],
 noThanks:['No thanks','Όχι, ευχαριστώ'], useRecipe:['Use this recipe','Χρήση συνταγής'],
 serves:['Serves {n}','Μερίδες: {n}'], minutes:['{n} min','{n} λεπτά'], steps:['Steps','Βήματα'], recipeT:['Recipe','Συνταγή'],
 noRecipe:['No recipe saved for this meal.','Δεν υπάρχει αποθηκευμένη συνταγή.'],
 onMyPlate:['On my plate','Στο πιάτο μου'], cookAgain:['Cook Again','Ξανά μαγείρεμα'],
 mealMeta:['Cooked {d} · batch {s}','Μαγειρεύτηκε {d} · σύνολο {s}'], estimated:['≈ not weighed','≈ χωρίς ζύγισμα'],
 timesCooked:['cooked {n}×','μαγειρεύτηκε {n}×'],
 // settings
 settings:['Settings','Ρυθμίσεις'], language:['Language','Γλώσσα'],
 geminiKeyPh:['Paste your key here','Επικόλλησε το κλειδί εδώ'],
 getKey:['Get API Key','Πάρε κλειδί API'],
 getKeyHint:['Opens Google AI Studio. Sign in, tap “Create API key”, copy it and paste it above. Free, with a daily limit. It stays on this phone only.','Ανοίγει το Google AI Studio. Σύνδεση, «Create API key», αντιγραφή και επικόλληση από πάνω. Δωρεάν, με ημερήσιο όριο. Μένει μόνο σε αυτό το κινητό.'],
 geminiModel:['Gemini model','Μοντέλο Gemini'], saveSettings:['Save settings','Αποθήκευση ρυθμίσεων'], settingsSaved:['Settings saved','Οι ρυθμίσεις αποθηκεύτηκαν'],
 yourDataSub:['Copy for Claude, or move everything between phone and PC.','Αντιγραφή για το Claude, ή μεταφορά όλων μεταξύ κινητού και υπολογιστή.'],
 copyClaude:['Copy for Claude','Αντιγραφή για Claude'], download:['Download backup','Λήψη αντιγράφου'], import:['Import backup','Εισαγωγή αντιγράφου'],
 copied:['Copied, paste it to Claude','Αντιγράφηκε, επικόλλησέ το στο Claude'], nothingCopy:['Nothing to copy yet','Τίποτα για αντιγραφή ακόμα'],
 imported:['Imported: {a} new, {u} updated','Εισαγωγή: {a} νέα, {u} ενημερωμένα'], badBackup:['That file isn’t a Tracker backup','Αυτό δεν είναι αντίγραφο του Tracker'],
 saveFail:['Could not save on this device','Δεν έγινε αποθήκευση στη συσκευή'], lightNA:['Light not available','Δεν υπάρχει φως'],
 // v1.4
 cancelled:['Cancelled','Ακυρώθηκε'], timedOut:['took too long','άργησε πολύ'],
 allBusy:['The AI could not answer right now: it is busy, timed out, or out of uses ({e}). Try again later, or use “Add my own recipe”.','Η AI δεν μπόρεσε να απαντήσει τώρα: είναι απασχολημένη, έληξε ο χρόνος ή τελείωσαν οι χρήσεις ({e}). Δοκίμασε αργότερα ή χρησιμοποίησε «Δική μου συνταγή».'],
 keyBad:['The AI key was not accepted ({e}). Check it in Settings › AI.','Το κλειδί AI δεν έγινε δεκτό ({e}). Έλεγξέ το στις Ρυθμίσεις › AI.'],
 ownRecipe:['Add My Own Recipe','Δική μου συνταγή'], ownRecipeT:['Add my own recipe','Δική μου συνταγή'],
 ownRecipeSub:['Type it or paste it from anywhere (Claude, ChatGPT, a website). Amounts like “500 g mince” or “2 tbsp olive oil” are read automatically, no AI needed.','Γράψε ή επικόλλησέ τη από οπουδήποτε (Claude, ChatGPT, κάποιο site). Ποσότητες όπως «500 γρ. κιμάς» ή «2 κ.σ. ελαιόλαδο» διαβάζονται αυτόματα, χωρίς AI.'],
 ownPh:['Chicken in the pan\n\nIngredients\n600 g chicken breast\n1 onion\n2 tbsp olive oil\n\nSteps\n1. Cut the chicken into strips…','Κοτόπουλο στο τηγάνι\n\nΥλικά\n600 γρ. κοτόπουλο στήθος\n1 κρεμμύδι\n2 κ.σ. ελαιόλαδο\n\nΕκτέλεση\n1. Κόψε το κοτόπουλο σε λωρίδες…'],
 readRecipe:['Read recipe','Ανάγνωση συνταγής'], foundIng:['{n} ingredients','{n} υλικά'], foundSteps:['{n} steps','{n} βήματα'],
 noAmount:['no amount, add it after','χωρίς ποσότητα, βάλ’ τη μετά'], willPick:['you’ll pick the food','θα διαλέξεις τρόφιμο'],
 nothingFound:['Couldn’t find any ingredients or steps. Put each ingredient on its own line.','Δεν βρέθηκαν υλικά ή βήματα. Βάλε κάθε υλικό σε δική του γραμμή.'],
 ownTag:['your recipe','δική σου συνταγή'],
 // supplements
 tSupps:['My supplements','Τα συμπληρώματά μου'], nSupps:['{n} supplements','{n} συμπληρώματα'], nSupp:['1 supplement','1 συμπλήρωμα'],
 addSuppFab:['Add Supplement','Προσθήκη'], addSupp:['Add Supplement','Νέο συμπλήρωμα'], editSupp:['Edit Supplement','Επεξεργασία'],
 supQuickSub:['Pick a common one or type your own below.','Διάλεξε ένα συνηθισμένο ή γράψε το δικό σου από κάτω.'],
 supName:['Name','Όνομα'], supNamePh:['e.g. Magnesium bisglycinate','π.χ. Μαγνήσιο δισγλυκινικό'],
 supDose:['Dose each time','Δόση κάθε φορά'], supDoseHint:['Use the dose on your label or what your doctor told you.','Βάλε τη δόση της ετικέτας ή αυτή που σου είπε ο γιατρός.'],
 supWhen:['When do you take it?','Πότε το παίρνεις;'], supOften:['How often','Πόσο συχνά'],
 oftenDaily:['Every day','Κάθε μέρα'], oftenTraining:['Training days','Μέρες προπόνησης'], oftenNeeded:['When needed','Όταν χρειάζεται'],
 supLink:['Linked food (for macros)','Σύνδεση με τρόφιμο (για μακρο)'], supLinkNone:['— None —','— Κανένα —'],
 supLinkHint:['Link whey or anything with calories so its macros count later.','Σύνδεσε την πρωτεΐνη ή ό,τι έχει θερμίδες, για να μετράνε τα μακρο αργότερα.'],
 supNotesPh:['e.g. take with food','π.χ. με φαγητό'],
 supUsualTime:['Usual Time (optional)','Συνηθισμένη Ώρα (προαιρετικό)'], supUsualTimeHint:['The list is ordered by this time through the day.','Η λίστα ταξινομείται με αυτή την ώρα μέσα στη μέρα.'],
 supNeedName:['Give it a name','Δώσε όνομα'], supNeedDose:['Add the dose','Βάλε τη δόση'],
 todayLabel:['Today','Σήμερα'], todayTaken:['{a} of {b} taken','{a} από {b}'],
 noSupps:['<b>No supplements yet</b>Tap “Add supplement” to list what you take.','<b>Δεν έχεις συμπληρώματα ακόμα</b>Πάτα «Προσθήκη» για να βάλεις ό,τι παίρνεις.'],
 slot_morning:['Morning','Πρωί'], slot_breakfast:['With breakfast','Με το πρωινό'], slot_pre:['Pre-workout','Πριν την προπόνηση'], slot_post:['Post-workout','Μετά την προπόνηση'],
 slot_lunch:['With lunch','Με το μεσημεριανό'], slot_dinner:['With dinner','Με το βραδινό'], slot_bed:['Before bed','Πριν τον ύπνο'], slot_any:['Any time','Οποτεδήποτε'],
 // ---- v1.5 ----
 tToday:['My Food Log','Ημερολόγιο Φαγητού'], remaining:['{n} kcal left','απομένουν {n} kcal'], over:['{n} kcal over','{n} kcal πάνω'],
 gymDay:['Gym Day','Μέρα Γυμναστηρίου'], restDay:['Rest Day','Μέρα Ξεκούρασης'],
 wLegs:['Legs','Πόδια'], wUpper:['Upper','Πάνω σώμα'], wFull:['Full body','Όλο το σώμα'], wCardio:['Cardio','Αερόβια'], workoutAt:['Workout at','Ώρα προπόνησης'],
 carbTiming:['Carb timing','Κατανομή υδατανθράκων'], eaten:['Logged Foods','Καταγεγραμμένα Φαγητά'], copyYesterday:['Same as Yesterday','Όπως χθες'],
 logFab:['Log Food','Καταγραφή'], logFood:['Log food','Καταγραφή φαγητού'], logSearchPh:['Search foods and meals…','Αναζήτηση τροφίμων και φαγητών…'],
 recent:['Recent','Πρόσφατα'], leftovers:['leftovers','περισσεύματα'],
 nothingLogged:['<b>Nothing logged yet</b>Tap Log Food after you eat. Search, then the plus button logs your usual amount in one tap.','<b>Δεν έχεις καταγράψει τίποτα</b>Πάτα Καταγραφή αφού φας. Ψάξε και το κουμπί συν καταγράφει τη συνηθισμένη ποσότητα με ένα πάτημα.'],
 ateAt:['Eaten at','Ώρα'], alsoLog:['Also Add to My Food Log','Πρόσθεσέ το και στο Ημερολόγιο Φαγητού'], takeFromFridge:['Take it out of the fridge ({s} there)','Βγάλ’ το από το ψυγείο (υπάρχουν {s})'],
 logged:['Logged {n}','Καταγράφηκε: {n}'], loggedN:['Logged {n} · {k} kcal','Καταγράφηκαν {n} · {k} kcal'], lwDiscarded:['Nothing added ({n} discarded)','Δεν προστέθηκε τίποτα ({n} απορρίφθηκαν)'], copiedDay:['Copied {n} items from yesterday','Αντιγράφηκαν {n} από χθες'], nothingYesterday:['Nothing logged yesterday','Δεν υπάρχει τίποτα από χθες'],
 needAmount:['Type an amount','Γράψε ποσότητα'],
 // windows
 winPre:['Pre-workout','Πριν την προπόνηση'], winPost:['Post-workout','Μετά την προπόνηση'], winMorning:['Morning','Πρωί'], winMidday:['Midday','Μεσημέρι'], winEvening:['Evening','Βράδυ'], winWorkout:['Workout','Προπόνηση'],
 winCarbs:['{a} / {b} g carbs','{a} / {b} g υδατ.'],
 tipLegsPre:['Big carb meal 2–3 h before; easy carbs (banana, rice cakes) 30–60 min before.','Γεύμα με αρκετούς υδατάνθρακες 2–3 ώρες πριν· κάτι εύπεπτο (μπανάνα, ρυζογκοφρέτες) 30–60′ πριν.'],
 tipLegsPost:['Refill: lots of carbs + 30–40 g protein within 2 h.','Αναπλήρωση: πολλοί υδατάνθρακες + 30–40 g πρωτεΐνη μέσα σε 2 ώρες.'],
 tipUpperPre:['Normal meal 2–3 h before, moderate carbs.','Κανονικό γεύμα 2–3 ώρες πριν, μέτριοι υδατάνθρακες.'], tipUpperPost:['Protein first, carbs moderate.','Πρωτεΐνη πρώτα, μέτριοι υδατάνθρακες.'],
 tipCardioPre:['Light and easy: small carb snack 1–2 h before. Drink ~500 ml water 2 h before.','Ελαφρύ: μικρό σνακ με υδατάνθρακες 1–2 ώρες πριν. Πιες ~500 ml νερό 2 ώρες πριν.'],
 tipCardioPost:['Rehydrate: ~500–750 ml water (more if you sweated a lot), then a normal meal.','Ενυδάτωση: ~500–750 ml νερό (περισσότερο αν ίδρωσες πολύ), μετά κανονικό γεύμα.'],
 tipCardioDuring:['Sip water during. Over ~60 min, add electrolytes.','Πίνε νερό κατά τη διάρκεια. Πάνω από ~60′, πρόσθεσε ηλεκτρολύτες.'],
 tipRest:['Carbs spread evenly; protein every 3–4 h.','Υδατάνθρακες μοιρασμένοι· πρωτεΐνη κάθε 3–4 ώρες.'], tipSpread:['Spread across your other meals.','Μοίρασέ τους στα υπόλοιπα γεύματα.'],
 // targets
 targetsT:['Daily targets','Ημερήσιοι στόχοι'], targetsSub:['Gym days and rest days get their own numbers. Same protein, fewer carbs on rest days is a common setup.','Οι μέρες γυμναστηρίου και ξεκούρασης έχουν δικούς τους στόχους. Συνήθως ίδια πρωτεΐνη, λιγότεροι υδατάνθρακες στην ξεκούραση.'],
 goal:['Goal','Στόχος'], gBulk:['Bulk','Όγκος'], gRecomp:['Recomp','Ανασύνθεση'], gCut:['Cut','Γράμμωση'], bodyweight:['Body Weight','Βάρος'],
 calcStart:['Calculate','Υπολογισμός'],
 gymDayTargets:['Gym Day','Μέρα Γυμναστηρίου'], restDayTargets:['Rest Day','Μέρα Ξεκούρασης'],
 tgMismatch:['{d}: macros add up to {n} kcal, not {k}.','{d}: τα μακρο βγάζουν {n} kcal, όχι {k}.'], tgOk:['Macros and calories match.','Τα μακρο ταιριάζουν με τις θερμίδες.'], targetsSaved:['Targets saved','Οι στόχοι αποθηκεύτηκαν'],
 // plan my day
 planning:['Planning…','Σχεδιάζω…'], planFail:['Couldn’t plan: {e}','Δεν έγινε το πλάνο: {e}'],
 planNeedTargets:['Set your targets first (Targets, at the top).','Βάλε πρώτα τους στόχους σου (Στόχοι, πάνω).'],
 planLoggedOne:['Added','Προστέθηκε'], planLogged:['Added {n} foods','Προστέθηκαν {n} τρόφιμα'], planUnmatched:['{n} not found in your foods, not logged','{n} δεν βρέθηκαν στα τρόφιμά σου, δεν καταγράφηκαν'], dropPlan:['Clear Plan','Διαγραφή πλάνου'],
 // fridge
 locFridge:['Fridge','Ψυγείο'], locFreezer:['Freezer','Κατάψυξη'], locCupboard:['Cupboard','Ντουλάπι'], searchFridge:['Search your inventory…','Αναζήτηση στο απόθεμα…'],
 emptyFridge:['<b>Your fridge is empty</b>Tap Scan Receipt after shopping, or Add Food. Ticked groceries can go straight in too.','<b>Το ψυγείο είναι άδειο</b>Σκάναρε ό,τι αγόρασες ή τσέκαρε από τη λίστα για ψώνια και βάλ’ τα μέσα.'],
 addFridgeHow:['Add To Fridge', 'Προσθήκη στο ψυγείο'],
 howMuch:['How much','Πόσο'], whereKept:['Where','Πού'],
 expAuto:['Estimated for {w}. Change it to the date on the pack for a better warning.','Εκτίμηση για {w}. Βάλε την ημερομηνία της συσκευασίας για πιο σωστή ειδοποίηση.'],
 rebuyBelow:['Add to groceries when below','Στη λίστα για ψώνια όταν πέσει κάτω από'], autoGrocery:['Add to groceries automatically when it runs out','Αυτόματα στη λίστα όταν τελειώσει'],
 remove:['Remove','Αφαίρεση'], addedFridge:['In the {l}','Στο {l}'], removedItem:['Removed {n}','Αφαιρέθηκε: {n}'],
 left:['{a} left','απομένουν {a}'],
 useT:['Use {n}','Χρήση: {n}'], useSub:['How much did you use?','Πόσο χρησιμοποίησες;'], finishedIt:['Finished it','Τελείωσε'],
 usedToast:['Used {a} of {n}','Χρησιμοποιήθηκαν {a} από {n}'], finishedToast:['{n} is finished','Τελείωσε: {n}'], toList:['→ added to groceries','→ μπήκε στη λίστα'],
 alertSupps:['{n} supplements left for today','Απομένουν {n} συμπληρώματα για σήμερα'],
 fridgeSubOk:['{n} items','{n} προϊόντα'], fridgeSubEmpty:['Empty','Άδειο'],
 grocSub:['{n} to buy','{n} για αγορά'], grocSubEmpty:['Nothing to buy','Τίποτα για ψώνια'],
 // cooking + fridge
 uses:['uses {list}','με {list}'],
 takeIng:['Take the ingredients out of the fridge ({n} found)','Βγάλε τα υλικά από το ψυγείο (βρέθηκαν {n})'], leftoversIn:['Put the Leftovers in the Fridge','Βάλε τα περισσεύματα στο ψυγείο'],
 tookOut:['Took {n} ingredients out of the fridge','Βγήκαν {n} υλικά από το ψυγείο'],
 // groceries
 gAddPh:['Add item, e.g. milk','Πρόσθεσε, π.χ. γάλα'], share:['Share','Κοινοποίηση'],
 autoTag:['ran out','τελείωσε'], lowTag:['running low','λίγο απόμεινε'], bought:['Bought ({n})','Αγοράστηκαν ({n})'],
 clearBought:['Clear','Καθαρισμός'],
 listCopied:['List copied','Η λίστα αντιγράφηκε'], nothingToSend:['Nothing to send','Τίποτα για αποστολή'], addAsText:['Add “{q}”','Προσθήκη «{q}»'],
 // key guide
 testKey:['Test Key','Έλεγχος κλειδιού'], keyTesting:['Checking…','Έλεγχος…'], keyOk:['Key works: {n} models available.','Το κλειδί δουλεύει: {n} διαθέσιμα μοντέλα.'],
 keyFail:['That key didn’t work: {e}','Το κλειδί δεν δούλεψε: {e}'], keyEmpty:['Paste a key first','Επικόλλησε πρώτα ένα κλειδί'],
 keyGuideT:['How to get a free key (2 minutes)','Πώς παίρνεις δωρεάν κλειδί (2 λεπτά)'],
 keyNoNeed:['No key? Logging, workouts, recovery and the coaches\' quick answers from your own log still work. The coach chat, label photos and recipe ideas need one.','Χωρίς κλειδί; Η καταγραφή, οι προπονήσεις, η αποκατάσταση και οι γρήγορες απαντήσεις των coach από το ημερολόγιό σου δουλεύουν. Η συζήτηση με τους coach, οι φωτογραφίες ετικέτας και οι ιδέες συνταγών το χρειάζονται.'],
 u_mg:['mg','mg'], u_g:['g','g'], u_mcg:['mcg','mcg'], u_IU:['IU','IU'], u_ml:['ml','ml'],
};

// =====================================================================
// v1.6 — GYM · LIVE WORKOUTS · PROGRESS
// =====================================================================
Object.assign(S, {
 tGym:['Gym','Γυμναστήριο'],
 finish:['Finish','Τέλος'], addExercise:['Add exercise','Προσθήκη άσκησης'],
 exAlso:['Also Called {n}','Αλλιώς {n}'], exSame:['Same As {n}','Ίδιο με {n}'],
 swapSub:['Same muscles, closest match first','Ίδιοι μύες, πιο κοντινό πρώτο'], swapT:['Swap {n}','Αλλαγή: {n}'], taken:['Taken','Πιασμένο'], swapped:['Swapped to {n}','Άλλαξε σε {n}'],
 workoutType:['Type (sets up My Food Log)','Τύπος (ρυθμίζει το Ημερολόγιο Φαγητού)'], exercises:['Exercises','Ασκήσεις'],
 newWorkout:['New Workout', 'Νέα Προπόνηση'], editWorkout:['Edit Workout', 'Αλλαγή Προπόνησης'], emptyWorkout:['Empty workout','Κενή προπόνηση'],
 postMeal:['Plan my post-workout meal','Γεύμα μετά την προπόνηση'], done:['Done','Τέλος'],
 startToday:['Start {n}','Έναρξη: {n}'], startAny:['Start a Workout','Έναρξη προπόνησης'], resume:['Resume Workout · {m} min','Συνέχεια προπόνησης · {m}′'],
 restDone:['Rest is over','Τέλος ξεκούρασης'],
 setLbl:['Set','Σετ'], repsLbl:['Reps','Επαν.'], secLbl:['sec','δλ'], holdReady:['Get Ready','Ετοιμάσου'], gdWorkout:['Workout','Έναρξη'], holdGo:['Hold','Κράτα'], kgLbl:['Kg','Kg'], minLbl:['min','λεπτά'], kmLbl:['km','km'],
 gcWarmIntro:['I\'d suggest warming up before these lifts. Here is a light ramp-up for each one, with the kilos to use.','Σου προτείνω ζέσταμα πριν από αυτές τις ασκήσεις. Να ένα ελαφρύ ανέβασμα για την καθεμία, με τα κιλά που πρέπει να βάλεις.'],
 gcWarmT:['Warm-Up Plan','Πρόγραμμα Ζεσταμάτος'], gcWarmSub:['1-2 light sets per lift','1-2 ελαφρά σετ ανά άσκηση'], gcWarmAdd:['Add Warm-Ups','Προσθήκη Ζεσταμάτων'], gcWarmDone:['Warm-ups added','Τα ζεσταμάτα προστέθηκαν'],
 needSetVals:['Type the weight and reps','Γράψε βάρος και επαναλήψεις'],
 suppsNow:['Supplements today:','Συμπληρώματα σήμερα:'],
 smTitle:['Workout Done','Η προπόνηση τελείωσε'], smDur:['minutes','λεπτά'], smVol:['kg volume','kg όγκος'], smSets:['sets','σετ'], smKcal:['kcal burned (est.)','kcal (εκτίμηση)'],
 smPRs:['Records','Ρεκόρ'], smNoPR:['No new records this time. Consistency beats records.','Χωρίς νέα ρεκόρ αυτή τη φορά. Η συνέπεια μετράει περισσότερο.'],
 smFood:['Your post-workout window is open until {t}: ~{c} g carbs + 30–40 g protein.','Το παράθυρο μετά την προπόνηση είναι ανοιχτό ως τις {t}: ~{c} g υδατ. + 30–40 g πρωτεΐνη.'],
 noSets:['Log at least one set first','Κατέγραψε πρώτα τουλάχιστον ένα σετ'],
 restDayL:['Rest','Ξεκούραση'],
 planSaved:['Week saved','Η εβδομάδα αποθηκεύτηκε'], nEx:['{n} Exercises','{n} ασκήσεις'], nEx1:['{n} Exercise','{n} άσκηση'], lastDone:['last {d}','τελευταία {d}'],
 progNone:['<b>No workouts yet</b>Finish your first workout and your progress shows up here.','<b>Δεν υπάρχουν προπονήσεις</b>Ολοκλήρωσε την πρώτη σου και η πρόοδος θα εμφανιστεί εδώ.'],
 best:['best e1RM','καλύτερο e1RM'],
 breakT:['{n} days since your last workout','{n} μέρες χωρίς προπόνηση'],
 breakTxt:['Start at ~{p}% weight, then build back up','Ξεκίνα στο ~{p}% των κιλών και ανέβα σιγά σιγά'],
 breakTxtS:['Start at ~{p}% weight with fewer sets','Ξεκίνα στο ~{p}% των κιλών, με λιγότερα σετ'],
 cbNoteT:['Lighter After Your Break','Πιο Ελαφριά Μετά Το Διάλειμμα'], cbNoteS:['{p}% of your usual weights','{p}% των συνηθισμένων κιλών'], cbNoteS2:['{p}% of your usual weights, fewer sets','{p}% των κιλών σου, λιγότερα σετ'], cbNoteS3:['Fewer sets for now','Λιγότερα σετ προς το παρόν'],
 cbWinLeadS:['You were sick and had {n} days without a workout, so you start a little lighter than after a normal break.','Μετά από αρρώστια και {n} μέρες χωρίς προπόνηση, ξεκινάς λίγο πιο ελαφριά από ό,τι μετά από ένα απλό διάλειμμα.'],
 cbWinT:['After Your Break','Μετά Το Διάλειμμα'], cbWinLead:['You had {n} days without a workout, so your weights start lighter. This lowers the risk of injury while you build back up.','Πέρασαν {n} μέρες χωρίς προπόνηση, οπότε ξεκινάς με λιγότερα κιλά. Έτσι μειώνεται ο κίνδυνος τραυματισμού μέχρι να επανέλθεις.'],
 cbWinW:['Weights','Κιλά'], cbWinWv:['{p}% of usual ({d}% less)','{p}% των συνηθισμένων ({d}% λιγότερα)'], cbWinS:['Sets','Σετ'], cbWinSv:['About a third fewer','Περίπου ένα τρίτο λιγότερα'], cbWinToday:['Today','Σήμερα'],
 cbRowW:['{a} → {b} kg','{a} → {b} kg'], cbRowS:['{a} → {b} sets','{a} → {b} σετ'],
 cbWinHint:['Each exercise goes up by 5% every time you do it, up to 10% a week.','Κάθε άσκηση ανεβαίνει 5% κάθε φορά που την κάνεις, μέχρι 10% την εβδομάδα.'], cbWinHint2:['Your sets are back to normal after the first week.','Τα σετ σου επιστρέφουν στο κανονικό μετά την πρώτη εβδομάδα.'], cbWinHint3:['Your sets are back to normal after the first few days.','Τα σετ σου επιστρέφουν στο κανονικό μετά τις πρώτες μέρες.'],
 cbOwnB:['Use My Normal','Τα Κανονικά Μου'], cbKeepB:['Keep It Lighter','Κράτα Τα Ελαφριά'], cbOwnDone:['Back to your normal weights and sets.','Επιστροφή στα κανονικά σου κιλά και σετ.'],
 lastTrained:['Coming back after a break? When did you last train?','Επιστρέφεις μετά από διάλειμμα; Πότε προπονήθηκες τελευταία;'],
 later:['Later','Αργότερα'],
});

// =====================================================================
// v1.7 — RECOVERY MAP · SORENESS · FRIDGE AUTO-ADD · STOCK BADGES
// =====================================================================
Object.assign(S, {
 nSets:['{n} sets','{n} σετ'],
 noExYet:['Tap Add Exercise to pick your first one.','Πάτα «Προσθήκη άσκησης» για να ξεκινήσεις.'],
 prW:['Weight record! {n} {w} kg × {r}','Ρεκόρ κιλών! {n} {w} kg × {r}'], prV:['Volume record! {n}: {v} kg moved','Ρεκόρ όγκου! {n}: {v} kg συνολικά'],
 prWLine:['Weight record','Ρεκόρ κιλών'], prVLine:['Volume record','Ρεκόρ όγκου'], prWas:['was {v}','ήταν {v}'],
 upper:['Upper','Πάνω σώμα'], lower:['Lower','Κάτω σώμα'],
 allMuscles:['All Muscles','Όλοι οι Μύες'], front:['Front','Μπροστά'], backSide:['Back','Πίσω'],
 musclesWorked:['Muscles worked','Μύες που δουλεύουν'], pctNote:['Rough estimates of how much each muscle does the work, not lab measurements.','Χοντρικές εκτιμήσεις του πόσο δουλεύει κάθε μυς, όχι μετρήσεις εργαστηρίου.'],
 howTo:['How to do it','Πώς γίνεται'], mistakesT:['Common mistakes','Συνηθισμένα λάθη'], bestW:['Heaviest','Πιο βαρύ'], bestV:['Best volume','Καλύτερος όγκος'], addThis:['Add exercise','Προσθήκη'],
 whatNext:['What Next?','Τι μετά;'], nxT:['What Next?','Τι μετά;'], nxSub:['Muscles you haven’t hit yet, based on this session and your week.','Μύες που δεν έχεις δουλέψει ακόμα, με βάση αυτή την προπόνηση και την εβδομάδα.'],
 nxWhy:['{a} sets today · {b} this week','{a} σετ σήμερα · {b} αυτή την εβδομάδα'], nxNone:['You’ve covered everything for this workout. Nice.','Τα κάλυψες όλα για αυτή την προπόνηση. Ωραία.'],
 nxAI:['Ask for a smarter pick','Ζήτα καλύτερη επιλογή'], nxNoKey:['Add an AI key in Settings › AI for smarter AI picks.','Βάλε κλειδί AI στις Ρυθμίσεις › AI για πιο έξυπνες προτάσεις AI.'],
 recReady:['Ready','Έτοιμο'], recMid:['Recovering','Αναρρώνει'], recLow:['Needs Rest','Θέλει ξεκούραση'],
 recIn:['ready in ~{h} h','έτοιμο σε ~{h} ώρες'],
 recRestDay:['Rest day: {m} still recovering. Good call resting.','Μέρα ξεκούρασης: {m} ακόμα αναρρώνουν. Καλά κάνεις και ξεκουράζεσαι.'],
 notInFridge:['Not in fridge','Όχι στο ψυγείο'],
});

// =====================================================================
// 0.5.3 — FOOD TRACKY · TODAY · GYM BUDDY
// =====================================================================
Object.assign(S, {
 tabToday:['My Food Log','Ημερολόγιο Φαγητού'], tabGym:['Gym Buddy','Gym Buddy'],
 fibre:['Fibre','Φυτ. ίνες'], electrolytes:['Electrolytes','Ηλεκτρολύτες'], sodium:['Sodium','Νάτριο'], potassium:['Potassium','Κάλιο'],
 elecHigh:['high','υψηλό'], fibTarget:['Fibre target (g/day)','Στόχος φυτικών ινών (g/μέρα)'], potMg:['Potassium (mg)','Κάλιο (mg)'],
 raw:['Raw','Ωμό'], cookedS:['Cooked','Μαγειρ.'], tapChangeV:['tap to change','πάτα για αλλαγή'],
 cookHow:['How do you want to cook it?','Πώς θες να το φτιάξεις;'], cookSuggestSub:['Tell it what you fancy; it fits what’s left of your day.','Πες τι σου κάνει όρεξη· ταιριάζει με ό,τι σου μένει για σήμερα.'],
 cookOwnSub:['Add the ingredients yourself, raw or cooked.','Πρόσθεσε μόνος σου τα υλικά, ωμά ή μαγειρεμένα.'],
 pasteRecipe:['Paste a Recipe Instead','Επικόλληση συνταγής'],
 sgT:['What Do You Fancy?', 'Τι σου κάνει όρεξη;'],
 sgGo:['Get a Recipe','Φέρε συνταγή'], sgLeft:['Left today: {k} kcal · P {p} · C {c} · F {f}','Σου μένουν σήμερα: {k} kcal · P {p} · C {c} · F {f}'],
 sgNoTargets:['Set your Targets in My Food Log and recipes will fit your remaining macros.','Βάλε Στόχους στο Ημερολόγιο Φαγητού και οι συνταγές θα ταιριάζουν με τα μακρο που σου μένουν.'],
 sgPick:['Pick at least one, or type something','Διάλεξε τουλάχιστον ένα ή γράψε κάτι'],
 hubWeek:['Week planner','Εβδομάδα'], hubWeekSub:['Gym and rest days','Γυμναστήριο και ξεκούραση'], hubLib:['Workouts','Προπονήσεις'], hubLibSub:['{n} saved','{n} αποθηκευμένες'], hubLibSub1:['1 saved','1 αποθηκευμένη'],
 hubProg:['Progress','Πρόοδος'], hubProgSub:['Strength over time','Δύναμη στον χρόνο'], hubRec:['Recovery','Αποκατάσταση'],
 work:['Work','Δουλειά'], gym:['Gym','Γυμναστήριο'], trained:['trained','έγινε'],
 libEmpty:['<b>No workouts yet</b>Build templates for quick workout logging.','<b>Δεν υπάρχουν προπονήσεις</b>Φτιάξε πρότυπα για γρήγορη καταγραφή.'],
 wPush:['Push','Ώθηση'], wPull:['Pull','Έλξη'], wLower:['Lower','Κάτω σώμα'], wChest:['Chest','Στήθος'], wBack:['Back','Πλάτη'], wShoulders:['Shoulders','Ώμοι'], wArms:['Arms','Χέρια'], wCore:['Core','Κορμός'], wGlutes:['Glutes','Γλουτοί'],

});

// ======================= 0.5.4 =======================
Object.assign(S, {
  ok_:['OK','OK'], tabFood:['Database','Βάση Δεδομένων'], fridgeFab:['Add Shopping','Πρόσθεσε ψώνια'],
  suWelcome:['Welcome','Καλώς ήρθες'], suWelcomeSub:['A quick setup, only once. You can change everything later.','Γρήγορο στήσιμο, μόνο μία φορά. Όλα αλλάζουν αργότερα.'],
  suNext:['Next','Επόμενο'], suBack:['Back','Πίσω'], suSkip:['Skip','Παράλειψη'], suFinish:['Let\'s go','Πάμε'],
  suAbout:['About you','Για σένα'], suWeight:['Body weight','Βάρος σώματος'], suGoal:['Goal','Στόχος'],
  suWeek:['Your week','Η εβδομάδα σου'], suGymDays:['Which days do you train?','Ποιες μέρες γυμνάζεσαι;'], suGymTime:['Usual gym time','Συνήθης ώρα γυμναστηρίου'],
  suWorkQ:['Do you work?','Δουλεύεις;'], suWorkDays:['Work days','Μέρες δουλειάς'], suFrom:['From','Από'], suTo:['To','Έως'],
  suAi:['AI helper (optional)','Βοηθός AI (προαιρετικό)'], suAiSub:['A free Gemini key unlocks label photos, shopping photos, recipe ideas and Plan my day. Everything else works without it.','Ένα δωρεάν κλειδί Gemini ξεκλειδώνει φωτογραφίες ετικετών και ψωνιών, ιδέες συνταγών και το Πλάνο ημέρας. Όλα τα άλλα δουλεύουν χωρίς αυτό.'],
  suDone:['All set','Έτοιμο'], suDoneSub:['Gym days: {g} kcal · rest days: {r} kcal · protein {p} g. Change them anytime with Targets in My Food Log.','Μέρες γυμναστικής: {g} kcal · ξεκούρασης: {r} kcal · πρωτεΐνη {p} g. Αλλάζουν όποτε θες από τους Στόχους στο Ημερολόγιο Φαγητού.'],
  suNeedW:['Add your weight first','Βάλε πρώτα το βάρος σου'], suAgain:['Run the First Setup Again','Ξανά το αρχικό στήσιμο'],
  remSetT:['Tap to Set a Time','Πάτα για να βάλεις ώρα'], gymAny:['Gym','Γυμναστήριο'],
  qaName:['What was it? (optional)','Τι ήταν; (προαιρετικό)'], qaDef:['Quick add','Γρήγορη καταγραφή'], qaTag:['quick add','γρήγορη καταγραφή'],
  usuals:['Your usuals','Τα συνηθισμένα σου'], grpOnline2:['Online','Online'], onlineSearching:['Searching online…','Ψάχνω online…'], onlineMore:['Search online for more','Ψάξε online για περισσότερα'],
  rawTag:['RAW','ΩΜΟ'], suUse:['What will you use the app for?','Για τι θα χρησιμοποιείς την εφαρμογή;'], useBoth:['Food + Gym','Φαγητό + Γυμναστήριο'], useGym:['Mainly Gym','Κυρίως Γυμναστήριο'], useGymOn:['Gym Buddy is now the first tab','Το Gym Buddy είναι πλέον η πρώτη καρτέλα'], useBothOn:['Today\'s Food is the first tab again','Το Σημερινό φαγητό είναι ξανά η πρώτη καρτέλα'], comboT:['Your Combos','Οι συνδυασμοί σου'], comboSave:['Save as combo','Αποθήκευση ως συνδυασμός'], comboPh:['Name, e.g. My breakfast','Όνομα, π.χ. Το πρωινό μου'], comboSub:['{n} foods · {k} kcal','{n} τρόφιμα · {k} kcal'], comboLogged:['Logged {n} · {k} kcal','Καταγράφηκε: {n} · {k} kcal'], comboDel:['Delete Combo','Διαγραφή συνδυασμού'], comboSaved:['Combo saved: {n}','Ο συνδυασμός αποθηκεύτηκε: {n}'], startEmpty:['Start Empty Workout','Κενή προπόνηση'], stToday:['planned today','προγραμματισμένη σήμερα'], stCustom:['Customize','Προσαρμογή'], stBody:['Body and Goals','Σώμα και στόχοι'], stAI:['AI','AI'], stData:['Your Data','Τα δεδομένα σου'], stAbout:['About','Σχετικά'], langName:['English','Ελληνικά'], unitsT:['Units','Μονάδες'], unitsSub:['kg · cm · g','kg · cm · g'], unW:['Body weight','Σωματικό βάρος'], unH:['Height','Ύψος'], unF:['Food','Φαγητό'], unNote:['Everything is saved in metric; only what you see and type changes. Lifting weights stay in kg.','Όλα αποθηκεύονται μετρικά· αλλάζει μόνο ό,τι βλέπεις και γράφεις. Τα βάρη στο γυμναστήριο μένουν σε kg.'], dailyTargets:['Daily Targets','Ημερήσιοι στόχοι'], pgLocked:['Unlocks after {n} workouts · {k} to go','Ξεκλειδώνει μετά από {n} προπονήσεις · απομένουν {k}'], ssMade:['Superset made · drag one out to unlink','Έγινε superset · σύρε ένα έξω για να το χωρίσεις'], readyTag:['READY','ΕΤΟΙΜΟ'], cookedTag:['COOKED','ΜΑΓΕΙΡ.'], fromFridge:['Also comes out of your fridge (you have {s})','Βγαίνει και από το ψυγείο (έχεις {s})'], takeOutT:['Take Out: {n}','Βγάλε: {n}'], takeOutSub:['For cooking, or it went off. Eating gets logged in My Food Log.','Για μαγείρεμα ή αν χάλασε. Ό,τι τρως καταγράφεται στο Ημερολόγιο Φαγητού.'],
  shopT:['Add shopping','Πρόσθεσε ψώνια'], shopSub:['Everything goes into the fridge. Pick the quickest way.','Όλα μπαίνουν στο ψυγείο. Διάλεξε τον πιο γρήγορο τρόπο.'],
  shopScan:['Scan Barcodes','Σάρωση barcode'], shopScanSub:['One by one, exact products','Ένα ένα, ακριβή προϊόντα'], shopSearch:['Search and Add','Αναζήτηση και προσθήκη'], shopSearchSub:['Type a food','Γράψε ένα τρόφιμο'],
  shopAdded:['Added {n} items to the fridge','Μπήκαν {n} προϊόντα στο ψυγείο'], shopNone:['Couldn\'t find any food in the photo.','Δεν βρήκα φαγητά στη φωτογραφία.'], shopFail:['Couldn\'t read it: {e}','Δεν διαβάστηκε: {e}'], shopPick:['tap to pick a food','πάτα για να διαλέξεις'], shopNew:['new','νέο'],
  scanNext:['Scan next','Επόμενο'], needKeyFirst:['This needs an AI key (Settings › AI).','Χρειάζεται κλειδί AI (Ρυθμίσεις › AI).'],
  formBtn:['Form','Τεχνική'], formT:['Correct Form','Σωστή τεχνική'], lwUsual:['Log usual amount','Καταγραφή της συνηθισμένης ποσότητας'], lwLess:['Less','Λιγότερο'], lwMore:['More','Περισσότερο'], lwHour:['Usually at this time','Συνήθως αυτή την ώρα'], lwResults:['Results','Αποτελέσματα'], lwAmount:['Amount','Ποσότητα'], lwFill:['Fill My Macros','Γέμισε τα μακρο'], lwTitle:['Log Food','Καταγραφή'], themeT:['Theme','Θέμα'], thAppearance:['Appearance','Εμφάνιση'], thDark:['Dark','Σκούρο'], thLight:['Light','Ανοιχτό'], thAuto:['Automatic','Αυτόματο'], thColour:['Colour','Χρώμα'], thPreview:['Preview','Προεπισκόπηση'], thAutoNote:['Follows your iPhone','Ακολουθεί το iPhone σου'], thLightNote:['Light uses a soft grey, not pure white','Το ανοιχτό είναι απαλό γκρι, όχι κάτασπρο'], formPct:['Percentages','Ποσοστά'], formNext:['Not this one ›','Δεν είναι αυτό ›'], formLoading:['Loading the demo…','Φορτώνει η επίδειξη…'],
  formFail:['Couldn\'t load the demo (needs internet).','Δεν φόρτωσε η επίδειξη (θέλει ίντερνετ).'], formCredit:['Photos: free-exercise-db (public domain).','Φωτογραφίες: free-exercise-db (ελεύθερες).'], formNone:['No demo found for this one.','Δεν βρέθηκε επίδειξη γι\' αυτό.'],
  setsL:['Sets','Σετ'], restL:['Rest','Διάλειμμα'], typeChange:['Change','Αλλαγή'], otherWorkout:['Or Pick Another Workout','Ή διάλεξε άλλη προπόνηση'], tapNum:['Tap the set number for warm-up / drop / failure','Πάτα τον αριθμό του σετ για ζέσταμα / drop / αποτυχία'],
  wiT:['Weigh-in','Ζύγισμα'], wiSave:['Save','Αποθήκευση'], wiSaved:['Weight saved','Το βάρος αποθηκεύτηκε'],
  bkNever:['never','ποτέ'], bkDone:['Backup saved','Το αντίγραφο αποθηκεύτηκε'],
  potOther:['Weigh It in the Pot Instead','Ζύγισε με την κατσαρόλα'], cookedW:['Cooked Food Weight (g)','Βάρος μαγειρεμένου φαγητού (g)'],
});

Object.assign(S, {
  tabFridge: ['Kitchen', 'Κουζίνα'], 
  fibUse: ['Use it', 'Χρήση'],
});

Object.assign(S, {
  savedTpls: ['Saved Workouts', 'Αποθηκευμένες προπονήσεις'], savedWorkouts: ['Saved workouts', 'Αποθηκευμένες προπονήσεις'], pastWorkouts: ['Past workouts', 'Προηγούμενες προπονήσεις'],
  noPast: ['Your finished workouts will show up here.', 'Οι προπονήσεις που τελειώνεις θα εμφανίζονται εδώ.'],
  saveTplT: ['Save this workout for later?', 'Αποθήκευση για επόμενη φορά;'], saveTplSub: ['Next time it\'s one tap to start it with the same exercises and sets.', 'Την επόμενη φορά ξεκινάει με ένα πάτημα, με τις ίδιες ασκήσεις και σετ.'],
  workoutName: ['Name', 'Όνομα'], saveTplYes: ['Save', 'Αποθήκευση'], saveTplNo: ['No Thanks', 'Όχι, Ευχαριστώ'], tplSavedT: ['Saved “{n}” to your workouts', 'Το «{n}» μπήκε στις προπονήσεις σου'],
  blNextT: ['What Next?', 'Τι μετά;'], blLooks: ['Today looks like: {d}', 'Σήμερα μοιάζει με: {d}'], blBest: ['Best next', 'Το καλύτερο επόμενο'], blOr: ['Or', 'Ή'],
  blDone: ['You\'ve covered everything for this day. Good time to finish.','Τα κάλυψες όλα για σήμερα. Ώρα να τελειώσεις.'],
  blBuildT: ['Build a Workout','Φτιάξε προπόνηση'], blNeedEx: ['Add an exercise first so I can see what you\'re training. Or let me build a whole workout:', 'Πρόσθεσε πρώτα μια άσκηση για να δω τι δουλεύεις. Ή άσε με να φτιάξω ολόκληρη προπόνηση:'],
  blPick: ['What are you training today?', 'Τι γυμνάζεις σήμερα;'], blOrMuscle: ['Or one muscle group', 'Ή μία μυϊκή ομάδα'], blAccept: ['Accept · Add All','Αποδοχή · πρόσθεσέ τα'],
  blAdded: ['Added {n} exercises', 'Προστέθηκαν {n} ασκήσεις'], blNone: ['Couldn\'t find exercises for that.', 'Δεν βρέθηκαν ασκήσεις γι\' αυτό.'],
});

// ---------- 0.5.9 ----------
Object.assign(S, {
  tipCarbT: ['Carb timing means eating more of your carbs around your workout: some a few hours before for fuel, and more in the two hours after to refill your muscles. Your total for the day matters most; timing is a small extra edge. The sodium and potassium numbers are a rough guide, with a bit more sodium around training because you lose it in sweat.',
    'Κατανομή υδατανθράκων σημαίνει να τρως περισσότερους υδατάνθρακες γύρω από την προπόνηση: λίγους μερικές ώρες πριν για ενέργεια, και περισσότερους τις δύο ώρες μετά για να γεμίσουν ξανά οι μύες. Το σύνολο της μέρας μετράει πιο πολύ· η κατανομή είναι ένα μικρό έξτρα. Τα νούμερα για νάτριο και κάλιο είναι πρόχειρος οδηγός, με λίγο παραπάνω νάτριο γύρω από την προπόνηση γιατί το χάνεις με τον ιδρώτα.'],
  tipElec: ['Sodium and potassium help your muscles work and keep you hydrated. You lose sodium in sweat, so on gym days a bit more is fine. Most people get too little potassium: potatoes, bananas, yoghurt, beans and leafy greens are good sources. Tap the box to switch between % and mg.',
    'Το νάτριο και το κάλιο βοηθούν τους μύες να δουλεύουν και σε κρατούν ενυδατωμένο. Το νάτριο το χάνεις με τον ιδρώτα, οπότε τις μέρες γυμναστηρίου λίγο παραπάνω είναι οκ. Οι περισσότεροι παίρνουν λίγο κάλιο: πατάτες, μπανάνες, γιαούρτι, όσπρια και πράσινα φυλλώδη είναι καλές πηγές. Πάτα το κουτί για αλλαγή ανάμεσα σε % και mg.'],
  tipMacroSl: ['Calories stay fixed. Move one slider and the other two adjust, so protein, carbs and fat always add up to 100% of your calories.',
    'Οι θερμίδες μένουν ίδιες. Κουνάς ένα ρυθμιστικό και τα άλλα δύο προσαρμόζονται, ώστε πρωτεΐνη, υδατάνθρακες και λίπος να κάνουν πάντα το 100% των θερμίδων.'],
  qaSub: ['Type what you ate. It logs a normal plate\'s worth.', 'Γράψε τι έφαγες. Καταγράφεται μια κανονική μερίδα.'],
  qaPh: ['e.g. souvlaki pita, pasta bolognese', 'π.χ. πίτα σουβλάκι, μακαρονάδα με κιμά'],
  qaSmall: ['Small', 'Μικρή'], qaNormal: ['Normal', 'Κανονική'], qaBig: ['Big', 'Μεγάλη'], qaLog: ['Log it', 'Καταγραφή'],
  qaNeedTxt: ['Type what you ate', 'Γράψε τι έφαγες'], qaLogged: ['Logged {n} · {k} kcal', 'Καταγράφηκε {n} · {k} kcal'],
  qaNoKey: ['Not in the built-in foods. Mixed dishes need an AI key (Settings › AI), or search for it instead.', 'Δεν υπάρχει στα έτοιμα τρόφιμα. Τα σύνθετα φαγητά θέλουν κλειδί AI (Ρυθμίσεις › AI), ή κάνε αναζήτηση.'],
  qaThinking: ['Estimating…', 'Υπολογίζω…'], qaFail: ['Couldn\'t estimate it. Try other words, or search for it.', 'Δεν βγήκε εκτίμηση. Δοκίμασε άλλες λέξεις ή κάνε αναζήτηση.'],
  calcFrom: ['Calculate uses your latest weigh-in ({w} kg) and your goal.', 'Ο υπολογισμός χρησιμοποιεί το τελευταίο σου ζύγισμα ({w} kg) και τον στόχο σου.'],
  calcNeedW: ['Add your weight in Your Body first.', 'Βάλε πρώτα το βάρος σου στο «Το σώμα σου».'],
});

// ---------- 0.6.0 ----------
Object.assign(S, {
  exDone: ['Done', 'Τέλος'], reopenEx: ['Reopen', 'Ξανά άνοιγμα'],
  wtTitle: ['Body weight', 'Σωματικό βάρος'], wtChart: ['Body weight chart', 'Γράφημα σωματικού βάρους'],
  wtSince: ['since {d}', 'από {d}'], wtNeed: ['Weigh in twice and your chart starts here.', 'Ζυγίσου δύο φορές και το γράφημα ξεκινά εδώ.'],
  pgStrength: ['Strength by muscle', 'Δύναμη ανά μυ'],
  pgNone: ['Nothing trained here yet.', 'Δεν έχεις γυμνάσει κάτι εδώ ακόμα.'],
});

// ---------- 0.6.1 ----------
Object.assign(S, {
  cantScan: ["Can't scan?", 'Δεν σκανάρει;'],
  createWorkout: ['Create a workout', 'Δημιούργησε προπόνηση'],
});

Object.assign(S, {
  aiThinking: ['Thinking…', 'Σκέφτομαι…'],
  coachStWeb: ['Searching the web…', 'Ψάχνω στο διαδίκτυο…'], coachStPhoto: ['Reading the photo…', 'Διαβάζω τη φωτογραφία…'],
  aiMany: ['{n} AI uses today. Free Gemini keys have a daily limit (a few hundred); if the AI stops answering, it resets tomorrow.', '{n} χρήσεις AI σήμερα. Τα δωρεάν κλειδιά Gemini έχουν ημερήσιο όριο (μερικές εκατοντάδες)· αν το AI σταματήσει να απαντά, ξεκινά ξανά αύριο.'],
  tryingModel: ['Thinking…', 'Σκέφτομαι…'], cancelRec: ['Cancel', 'Ακύρωση'],
  optPhoto: ['<span class="aiafter">Photo of Nutrition Label</span><small>Read by the AI (free Gemini key in Settings)</small>', '<span class="aiafter">Φωτογραφία διατροφικής ετικέτας</span><small>Τη διαβάζει το AI (δωρεάν κλειδί Gemini στις ρυθμίσεις)</small>'],
  geminiKey: ['Gemini API Key', 'Κλειδί Gemini API'],
  mealName: ['Recipe title', 'Τίτλος συνταγής'],
  sgPh: ['Tell the AI what you want, e.g. high-protein, no oven, 20 minutes', 'Πες στο AI τι θέλεις, π.χ. πολλή πρωτεΐνη, χωρίς φούρνο, 20 λεπτά'], sgIngT: ['Ingredients', 'Υλικά'], sgTimeT: ['Time available', 'Διαθέσιμος χρόνος'],
  sgQuick: ['Quick ≤20 min', 'Γρήγορο ≤20′'], sgMid: ['20–60 min', '20–60′'], sgLong: ['60+ min', '60+′'], sgAdult: ['One normal adult portion per serving.', 'Μία κανονική μερίδα ενήλικα ανά μερίδα.'],
  cWeighLink: ['Weighed the Cooked Food? (Optional)', 'Ζύγισες το μαγειρεμένο φαγητό; (προαιρετικό)'],
  cqDone: ['Added {n} ingredients. Check the amounts.', 'Μπήκαν {n} υλικά. Έλεγξε τις ποσότητες.'],
  cqFail: ["Couldn't read it. Try listing each ingredient with an amount.", 'Δεν διαβάστηκε. Γράψε κάθε υλικό με ποσότητα.'], cqNoKey: ['Write each ingredient with grams, or add an AI key (Settings › AI) for the AI.', 'Γράψε κάθε υλικό με γραμμάρια, ή βάλε κλειδί AI (Ρυθμίσεις › AI) για το AI.'],
});

// ---------- 0.6.2 ----------
Object.assign(S, {
  startWk: ['Start workout', 'Έναρξη προπόνησης'], entryDel: ['Deleted {n}', 'Διαγράφηκε: {n}'],
  suSex: ['Sex (calories and macros differ)', 'Φύλο (οι θερμίδες διαφέρουν)'], suMale: ['Male', 'Άνδρας'], suFemale: ['Female', 'Γυναίκα'], suHeight: ['Height', 'Ύψος'],
  shopCam: ['Take Photo', 'Βγάλε Φωτογραφία'], shopCamSub: ['Photograph your receipt or lay the items out on a table', 'Φωτογράφισε την απόδειξη ή άπλωσε τα προϊόντα σε τραπέζι'],
  scanSaved: ['Saved to your Database too, so next time it\'s instant', 'Μπήκε και στη Βάση Δεδομένων σου, την επόμενη φορά είναι άμεσο'],
  bkAskOld: ['Your data only lives on this phone. Last backup was {d} days ago. Back up now?', 'Τα δεδομένα σου είναι μόνο σε αυτό το κινητό. Τελευταίο αντίγραφο πριν {d} μέρες. Αντίγραφο τώρα;'],
  bkAskNever: ['Your data only lives on this phone and you haven\'t backed it up yet. Back up now?', 'Τα δεδομένα σου είναι μόνο σε αυτό το κινητό και δεν έχεις κρατήσει αντίγραφο. Αντίγραφο τώρα;'],
  bkYes: ['Back Up Now', 'Αντίγραφο τώρα'],
});

// ---------- 0.6.3 ----------
Object.assign(S, {
  advancedT: ['Advanced', 'Για προχωρημένους'], typeCode: ['Type every number under the barcode', 'Γράψε όλους τους αριθμούς κάτω από το barcode'],
  tpNamePh: ['Workout name, e.g. Push A', 'Όνομα προπόνησης, π.χ. Push A'], exRemoved: ['Removed {n}', 'Αφαιρέθηκε: {n}'],
  yourBody: ['Your body', 'Το σώμα σου'], bodySaved: ['Saved', 'Αποθηκεύτηκε'],
  recalcQ: ['Recalculate your daily targets from this?', 'Να ξαναϋπολογιστούν οι ημερήσιοι στόχοι σου;'], recalcYes: ['Recalculate', 'Υπολογισμός'], recalcNo: ['Keep mine', 'Κράτα τους δικούς μου'],
});

// ---------- 0.6.3.1 ----------
Object.assign(S, {
  tabSupps: ['Supplements', 'Συμπληρώματα'], takeIt: ['Take', 'Το πήρα'], takeAgain: ['+ Again', '+ Ξανά'],
  u_caps: ['C', 'C'], u_tabs: ['T', 'T'], u_scoops: ['S', 'S'], u_drops: ['D', 'D'],
  ul_caps: ['capsules', 'κάψουλες'], ul_tabs: ['tablets', 'ταμπλέτες'], ul_scoops: ['scoops', 'μεζούρες'], ul_drops: ['drops', 'σταγόνες'],
});

// ---------- 0.6.4 ----------
Object.assign(S, {
  addFoodFab: ['Add Food', 'Προσθήκη'], scanFoodFab: ['Scan Food', 'Σάρωση'],
  theItemPhoto: ['the item photo', 'τη φωτογραφία του προϊόντος'],
  itemFail: ["Couldn't recognise it. Try a clearer photo of the front, or the label.", 'Δεν αναγνωρίστηκε. Δοκίμασε πιο καθαρή φωτογραφία της μπροστινής πλευράς ή της ετικέτας.'],
});

// ---------- 0.6.5 ----------
Object.assign(S, {
  uniT: ['One side at a time (L / R sets)', 'Μία πλευρά τη φορά (σετ Α / Δ)'], setRemoved: ['Set removed', 'Το σετ αφαιρέθηκε'],
  aiBg: ['Working on it. Keep using the app; tap the bubble when it\'s ready.', 'Δουλεύει. Συνέχισε στην εφαρμογή· πάτα τη φούσκα όταν είναι έτοιμο.'],
  aiStill: ['Still thinking…', 'Ακόμα σκέφτεται…'], aiReady: ['Ready, tap to open', 'Έτοιμο, πάτα για άνοιγμα'],
  scanReceipt: ['Scan Receipt', 'Σάρωση απόδειξης'], addFridgeFab: ['Add Food', 'Προσθήκη'],
  frozen: ['Frozen', 'Κατεψυγμένο'], plate: ['plate', 'πιάτο'],
});

// ---------- 0.6.5.1 ----------
Object.assign(S, {
  qaT: ['Add takeaway', 'Φαγητό απ\' έξω'], allFoods: ['All foods', 'Όλα τα τρόφιμα'],
});


// ---------- 0.6.6 ----------
Object.assign(S, {
  realStartT: ['Use My Real Workout Start Time','Χρήση της πραγματικής ώρας έναρξης'],
});

// ---------- 0.6.7 ----------
Object.assign(S, {
  didYouMean: ['Did You Mean', 'Μήπως εννοείς'],
  uPacks: ['packs', 'συσκ.'], uPlates: ['plates', 'πιάτα'],
});

// ---------- 0.6.8 ----------
Object.assign(S, {
  superset: ['Superset', 'Υπερσετ'], ssHint: ['Hold an exercise and drop it on another to make a superset. Drop it past the top or bottom of the list to unlink it.', 'Κράτα μια άσκηση και άφησέ τη πάνω σε άλλη για υπερσετ. Άφησέ τη πέρα από την αρχή ή το τέλος της λίστας για να τη χωρίσεις.'], ssOut: ['Taken out of the superset', 'Βγήκε από το υπερσετ'], formPill: ['Form', 'Τεχνική'], swapPill: ['Swap', 'Αλλαγή'], newSetPill: ['+ New Set', '+ Νέο σετ'], endExPill: ['End Exercise', 'Τέλος άσκησης'],
  setDoneL: ['Set done', 'Σετ ολοκληρώθηκε'], markDoneL: ['Mark set done', 'Σημείωσε το σετ'], add15: ['Add 15 seconds', 'Πρόσθεσε 15 δευτερόλεπτα'], sub15: ['Subtract 15 seconds', 'Αφαίρεσε 15 δευτερόλεπτα'],
  discardBtn: ['Discard', 'Απόρριψη'], keepBtn: ['Keep', 'Κράτησέ τη'], endWorkoutPill: ['End Workout', 'Τέλος προπόνησης'], skipGym: ['Skip', 'Παράλειψη'], gymSkipped: ['Gym Skipped', 'Χωρίς Γυμναστήριο'],
  gymSkippedT: ['Skipped: today uses your rest-day targets', 'Παράλειψη: σήμερα ισχύουν οι στόχοι ημέρας ξεκούρασης'],
  gymL: ['Gym', 'Γυμναστήριο'], restDayS: ['Rest', 'Ξεκούραση'], muUse: ['Muscle Usage {p}%', 'Χρήση μυός {p}%'], estNew: ['Based on your other exercises, try {w} kg for {r} reps', 'Με βάση τις άλλες σου ασκήσεις, δοκίμασε {w} kg για {r} επαναλήψεις'],
  autoEnded: ['Workout saved. It ended by itself at {t}, your last set.', 'Η προπόνηση αποθηκεύτηκε. Έληξε μόνη της στις {t}, στο τελευταίο σου σετ.'], aeQ: ['Finished Your Workout?', 'Τελείωσες την προπόνηση;'], aeFinish: ['Finish', 'Τέλος'], aeResume: ['Resume', 'Συνέχεια'],
  idleQ: ['Your workout has been open with no taps for {m} min. Go back to it?', 'Η προπόνηση είναι ανοιχτή χωρίς πάτημα εδώ και {m} λεπτά. Επιστροφή σε αυτή;'],
  idleBack: ['Back to Workout', 'Επιστροφή'], idleEnd: ['End It', 'Τέλος'], idleDiscarded: ['Workout discarded (nothing was ticked).', 'Η προπόνηση απορρίφθηκε (κανένα σετ).'], dropMore: ['Drop','Πτωτικό'], dToFd: ['Mark As Failure Drop','Σήμανση ως Failure Drop'], fdToD: ['Mark As Plain Drop','Σήμανση ως απλό Drop'], swapEx: ['Swap exercise', 'Αλλαγή άσκησης'],
});

// ---------- 0.7: shopping in, Groceries → fridge, Check My Foods ----------
Object.assign(S, {
  tickedIn: ['In the fridge: {n}', 'Στο ψυγείο: {n}'],
  unknownCode: ['Unknown product · {c}', 'Άγνωστο προϊόν · {c}'], lookingUp1: ['looking it up…', 'το ψάχνω…'], fromWeb: ['from the web — check', 'από το διαδίκτυο — έλεγξε'],
  packsL: ['Packs', 'Συσκευασίες'], packSizeL: ['Size of one pack', 'Μέγεθος μίας συσκευασίας'],
  wentIn: ['{n} went straight into the fridge', '{n} μπήκαν κατευθείαν στο ψυγείο'], allIn: ['<b>All in the fridge</b>Nothing left to check.', '<b>Όλα στο ψυγείο</b>Δεν έμεινε κάτι για έλεγχο.'],
  shopAddAll: ['Add All to Fridge ({n})', 'Όλα στο ψυγείο ({n})'], shopSkipped: ['{n} without a food skipped', '{n} χωρίς τρόφιμο παραλείφθηκαν'],
  scanBasket: ['{n} scanned', '{n} σαρωμένα'], scanDone: ['Done ({n})', 'Τέλος ({n})'], addedOne: ['Added', 'Προστέθηκε'],
  moreItemsQ: ['More items?', 'Κι άλλα προϊόντα;'], moreItems: ['More Items', 'Κι Άλλα'],
  shopReading: ['Reading the receipt…', 'Διαβάζω την απόδειξη…'], shopOffLook: ['Finding {n} products on Open Food Facts…', 'Ψάχνω {n} προϊόντα στο Open Food Facts…'],
  shopWebLook: ['Looking up {n} unknown items online…', 'Ψάχνω {n} άγνωστα προϊόντα στο διαδίκτυο…'],
  shopReview: ['Check Before Adding', 'Έλεγχος Ψωνιών'], shopReviewSub: ['Tap an item to edit it, swipe left to remove it, roll the wheel for how many packs.', 'Πάτα ένα προϊόν για αλλαγή, σύρε αριστερά για διαγραφή, γύρνα τη ρόδα για το πόσα πήρες.'],
  emptyGroc: ['<b>Nothing to buy</b>Type above to add something. Tick things off in the store and they go straight into the fridge. What you run out of lands here by itself.', '<b>Τίποτα για ψώνια</b>Γράψε από πάνω για να προσθέσεις. Τσέκαρέ τα στο μαγαζί και μπαίνουν κατευθείαν στο ψυγείο. Ό,τι τελειώνει μπαίνει εδώ μόνο του.'],
  chkBtn: ['Check My Foods', 'Έλεγχος τροφίμων'], chkT: ['Check My Foods', 'Έλεγχος τροφίμων'],
  chkSub: ['Each food is checked against that exact product online. Only the ones that look off are shown — nothing changes unless you accept.', 'Κάθε τρόφιμο ελέγχεται με το ίδιο ακριβώς προϊόν στο διαδίκτυο. Βλέπεις μόνο όσα φαίνονται λάθος — τίποτα δεν αλλάζει αν δεν το δεχτείς.'],
  chkAsk: ['Check {n} foods online? That uses {b} AI requests.', 'Έλεγχος {n} τροφίμων; Θα γίνουν {b} αιτήματα AI.'], chkAsk1: ['Check {n} foods online? That uses 1 AI request.', 'Έλεγχος {n} τροφίμων; Θα γίνει 1 αίτημα AI.'], chkGo: ['Check', 'Έλεγχος'],
  chkAllDone: ['All your foods are already checked', 'Όλα τα τρόφιμά σου έχουν ελεγχθεί'], chkRunning: ['Checking {a}–{b} of {n}…', 'Έλεγχος {a}–{b} από {n}…'],
  chkErr: ['Stopped: {e}', 'Σταμάτησε: {e}'], chkOk: ['look right', 'σωστά'], chkOff: ['to review', 'για έλεγχο'], chkNf: ['not found online', 'δεν βρέθηκαν'],
  chkSrc: ['Source', 'Πηγή'], chkAccept: ['Accept', 'Αποδοχή'], chkKeep: ['Keep Mine', 'Κράτα τα δικά μου'], chkNothing: ['<b>Nothing to fix</b>Everything that was found online matches.', '<b>Τίποτα για διόρθωση</b>Ό,τι βρέθηκε συμφωνεί.'],
  inFridgeTag: ['in the fridge', 'στο ψυγείο'],
  chkTick: ['Checked against online sources', 'Ελέγχθηκε με πηγές στο διαδίκτυο'],
  // ==== branch: gym (new Gym Buddy text goes on the lines below) ====
  gymStartP: ['Workout', 'Προπόνηση'], gymResumeP: ['Resume Workout', 'Συνέχεια Προπόνησης'],
  gymBmCredit: ['Body shapes: Body Muscles by Ivan Vulović, Apache License 2.0 (shapes modified).', 'Σχήματα σώματος: Body Muscles του Ivan Vulović, άδεια Apache 2.0 (τροποποιημένα σχήματα).'],
  gymBmLic: ['Licence', 'Άδεια'],
  // 0.7.4.0.5: aria-labels, weekday names, AI button
  gStartL: ['Start', 'Έναρξη'], gInfoL: ['Exercise details', 'Λεπτομέρειες άσκησης'], gPlusL: ['More', 'Περισσότερα'], gMinusL: ['Less', 'Λιγότερα'],
  gThinking: ['Thinking…', 'Σκέφτομαι…'],
  wdShort: ['Sun Mon Tue Wed Thu Fri Sat', 'Κυρ Δευ Τρί Τετ Πέμ Παρ Σάβ'],
  wdFull: ['Sunday Monday Tuesday Wednesday Thursday Friday Saturday', 'Κυριακή Δευτέρα Τρίτη Τετάρτη Πέμπτη Παρασκευή Σάββατο'],
  // 0.7.4.3 Gym Coach
  gcStLook: ['Looking at your workouts…', 'Κοιτάζω τις προπονήσεις σου…'],
  gcImproved: ['Improved', 'Βελτιωμένη'], gcSaved: ['Saved: {n}', 'Αποθηκεύτηκε: {n}'],
  gcLiveHi: ['Snap a photo of a machine you\'re not sure about, and I\'ll help you use it. Or text me any questions about your workout.', 'Βγάλε φωτογραφία ένα μηχάνημα που δεν ξέρεις, και θα σε βοηθήσω να το χρησιμοποιήσεις. Ή γράψε μου ό,τι θες να ρωτήσεις για την προπόνησή σου.'],
  gcAddWk: ['Add to Workout', 'Προσθήκη στην προπόνηση'], gcAddedWk: ['Added: {n}', 'Προστέθηκε: {n}'],
  gcWFirst: ['First Time', 'Πρώτη φορά'], gcWEst: ['Start with about {w} kg × {r}, from your other lifts', 'Ξεκίνα με περίπου {w} kg × {r}, από τις άλλες ασκήσεις σου'],
  gcWLast: ['You\'ve done this: try {w} kg × {r} today', 'Το έχεις κάνει: δοκίμασε {w} kg × {r} σήμερα'],
  gcWNone: ['Start light: a weight you can lift 15 times with good form', 'Ξεκίνα ελαφριά: ένα βάρος που σηκώνεις 15 φορές σωστά'],
  gcStyleT: ['Intensity', 'Ένταση'],
  // Refinement Patch 36: asked once when several recent workouts read differently from the user's own choice
  gcPrefDriftS: ['Your last {n} workouts look more like {b} than the {a} you picked. Want to switch? Nothing changes unless you tap.', 'Οι τελευταίες {n} προπονήσεις σου μοιάζουν περισσότερο με «{b}» παρά με «{a}» που διάλεξες. Θες να το αλλάξεις; Δεν αλλάζει τίποτα αν δεν πατήσεις.'],
  gcPrefDriftR: ['Lately you mostly do {b} reps, not the {a} you picked. Want to update your rep range? Nothing changes unless you tap.', 'Τελευταία κάνεις κυρίως {b} επαναλήψεις, όχι {a} που διάλεξες. Θες να αλλάξεις το εύρος; Δεν αλλάζει τίποτα αν δεν πατήσεις.'],
  gsLow: ['Low Volume, High Intensity', 'Λίγος όγκος, υψηλή ένταση'], gsMid: ['In Between', 'Ενδιάμεσο'], gsHigh: ['High Volume, Lower Intensity', 'Πολύς όγκος, χαμηλότερη ένταση'],
  gsLowS: ['Low', 'Χαμηλό'], gsMidS: ['Medium', 'Μεσαίο'], gsHighS: ['High', 'Υψηλό'],
  gsSets: ['Sets per Muscle a Week', 'Σετ ανά μυ την εβδομάδα'], gsReps: ['Usual Reps', 'Συνήθεις επαναλήψεις'], gsFail: ['Sets to Failure', 'Σετ μέχρι αποτυχία'],
  gsFrom: ['Read from your last {n} workouts. Every suggestion fits it. Not right? Pick yours below.', 'Από τις τελευταίες {n} προπονήσεις σου. Κάθε πρόταση ταιριάζει σε αυτό. Δεν είναι σωστό; Διάλεξε το δικό σου παρακάτω.'],
  gsMine: ['You chose this. Every suggestion fits it.', 'Το διάλεξες εσύ. Κάθε πρόταση ταιριάζει σε αυτό.'],
  gsFew: ['Not enough workouts yet to tell. Pick the one that fits you.', 'Δεν υπάρχουν ακόμα αρκετές προπονήσεις για να φανεί. Διάλεξε αυτό που σου ταιριάζει.'],
  // 0.7.9 Gym Coach: editable workout cards, Intensity + Rep Range pickers
  gcSugW: ['Suggested Weight', 'Προτεινόμενο βάρος'], gcSugFirst: ['First-Time Estimate', 'Εκτίμηση για πρώτη φορά'],
  gcReplace: ['Replace', 'Αντικατάσταση'], gcAddBack: ['Add Back', 'Επαναφορά'],
  gcLiveAlready: ['A workout is already running. Finish it first, or Save this one for later.', 'Τρέχει ήδη μια προπόνηση. Τελείωσέ την πρώτα ή αποθήκευσε αυτή για αργότερα.'],
  gcRepRange: ['Rep Range', 'Εύρος επαναλήψεων'], gcRepsAuto: ['Auto: follows Intensity', 'Αυτόματο: ακολουθεί την ένταση'], gcRepsN: ['{r} reps on working sets', '{r} επαναλήψεις στα κύρια σετ'],
  // 0.7.9 leaderboards: real 1RMs only
  ormAdd: ['Add a 1RM', 'Προσθήκη 1RM'], ormSub: ['The most you lifted for one clean rep.', 'Το περισσότερο που σήκωσες για μία σωστή επανάληψη.'],
  ormLift: ['Lift', 'Άσκηση'], ormWeight: ['Weight (kg)', 'Βάρος (kg)'], ormDate: ['Date', 'Ημερομηνία'],
  ormBwHint: ['Pull-ups: enter only the weight you added. Your body weight ({bw} kg) is counted for you.', 'Έλξεις: γράψε μόνο το βάρος που πρόσθεσες. Το σωματικό σου βάρος ({bw} kg) μετράει αυτόματα.'],
  ormYours: ['Your Entries', 'Οι καταχωρήσεις σου'], ormManual: ['entered', 'καταχώρηση'],
  ormBad: ['Choose a lift, a weight and a date (not in the future).', 'Διάλεξε άσκηση, βάρος και ημερομηνία (όχι μελλοντική).'], ormSaved: ['1RM saved', 'Το 1RM αποθηκεύτηκε'],
  // 0.7.9 Leaderboard Attempt mode
  atTitle: ['Enable Leaderboard Attempt on Available Exercises', 'Προσπάθεια Κατάταξης στις Διαθέσιμες Ασκήσεις'], atSub: ['Adds a trophy button on leaderboard lifts: weight and a tick for each single.', 'Προσθέτει κουμπί κυπέλλου στις ασκήσεις της κατάταξης: κιλά και τικ για κάθε μονό.'],
  atBtn: ['Leaderboard Attempt', 'Προσπάθεια για κατάταξη'],
  atNew: ['New leaderboard 1RM: {n} {kg} kg', 'Νέο 1RM στην κατάταξη: {n} {kg} kg'],
  // ==== end gym ====
  // ==== branch: log (new Today & Logging text goes on the lines below) ====
  logTMeal: ['{n} meal', '{n} γεύμα'], logTMeals: ['{n} meals', '{n} γεύματα'], logTWater: ['{n} ml water', '{n} ml νερό'], logChipRm: ['Remove', 'Αφαίρεση'], lwSelected: ['Added', 'Προστέθηκε'],
  calFood: ['Food', 'Φαγητό'], calWorkout: ['Workout', 'Προπόνηση'], calPickT: ['What Do You Want to Open?', 'Τι θέλεις να ανοίξεις;'], calExercises: ['Exercises', 'Ασκήσεις'], calNoSets: ['No sets recorded', 'Δεν καταγράφηκαν σετ'],
  logCalToday: ['Go to Today', 'Πήγαινε στο σήμερα'],
  logQFind: ['Finding…', 'Ψάχνω…'], logQSugg: ['Here are a few ideas to fill your macros.', 'Μερικές ιδέες για να συμπληρώσεις τα μακρο σου.'], logQSuggPick: ['Pick one of these: each one covers it on its own.', 'Διάλεξε ένα από αυτά: το καθένα αρκεί μόνο του.'],
  planAddedOne: ['Added', 'Προστέθηκε'], planDropped: ['Suggestion removed', 'Η πρόταση αφαιρέθηκε'], planProj: ['If You Eat the Suggestions: {n}', 'Αν φας τις προτάσεις: {n}'], logQGot: ['Got it, here\'s what I found.', 'Έγινε, να τι βρήκα.'],
  logQLogged: ['Added {n} foods · {k} kcal', 'Προστέθηκαν {n} τρόφιμα · {k} kcal'],
  logQStd: ['built-in', 'βασικό'], logQEst: ['estimate', 'εκτίμηση'],
  logQWebTag: ['FROM THE WEB', 'ΑΠΟ ΤΟ ΔΙΑΔΙΚΤΥΟ'], logQEstTag: ['AI ESTIMATE', 'ΕΚΤΙΜΗΣΗ AI'],
  logQDoubt: ['Rough estimate: tap to check the amount', 'Πρόχειρη εκτίμηση: πάτα για να ελέγξεις την ποσότητα'],
  logQAddSave: ['Add & Save', 'Προσθήκη & Αποθήκευση'], logQNoMeal: ['could not save it as a meal', 'δεν αποθηκεύτηκε ως γεύμα'],
  logQNameSub: ['The AI found “{n}”. What do you call it? Coach will know both names.', 'Το AI βρήκε «{n}». Πώς το λες εσύ; Ο Coach θα ξέρει και τα δύο ονόματα.'], logQNamePh: ['Your Name for This Meal', 'Το Δικό σου Όνομα'],
  logQFixNote: ['Add replaces what you logged a moment ago.', 'Η Προσθήκη θα αντικαταστήσει ό,τι κατέγραψες πριν λίγο.'],
  logQNone: ['Not found · tap to pick a food', 'Δεν βρέθηκε · πάτα για να διαλέξεις'],
  logQSwap: ['Swap Food', 'Αλλαγή τροφίμου'], logQSwapPh: ['Search foods', 'Αναζήτηση τροφίμων'], logQRm: ['Remove', 'Αφαίρεση'],
  logQNoMatch: ['Nothing matches “{q}”', 'Τίποτα για «{q}»'],
  logQFail: ['Couldn’t split that. Put commas between the foods and try again.', 'Δεν χωρίστηκε. Βάλε κόμματα ανάμεσα στα τρόφιμα και ξαναδοκίμασε.'],
  logQAIFail: ['The AI didn’t answer ({e}), so it was split at commas instead.', 'Το AI δεν απάντησε ({e}), οπότε χωρίστηκε στα κόμματα.'],
  logQNothing: ['Nothing to add yet', 'Δεν υπάρχει κάτι για προσθήκη'],
  logQOpen: ['Ask Coach: “{q}”', 'Ρώτα τον Coach: «{q}»'], logQOpenSub: ['It finds each food and its macros', 'Βρίσκει κάθε τρόφιμο και τα μακρο του'],
  // 0.7.4.0.5: units, labels and screen-reader names that used to sit in the code
  logUSlice: ['Slice', 'Φέτα'], logUPiece: ['Piece', 'Τεμάχιο'], logUPack: ['Pack', 'Συσκευασία'], logUPlate: ['Plate', 'Πιάτο'],
  logUOz: ['Ounces', 'Ουγγιές'], logUMl: ['Millilitres', 'Χιλιοστόλιτρα'], logUG: ['Grams', 'Γραμμάρια'],
  logAll: ['All', 'Όλο'], logRestDay: ['Rest of Day', 'Υπόλοιπη μέρα'], logPlanFridge: ['fridge', 'ψυγείο'],
  logAInfo: ['Info', 'Πληροφορίες'], logALock: ['Lock', 'Κλείδωμα'], logATime: ['Time taken', 'Ώρα λήψης'], logATakeRm: ['Remove', 'Αφαίρεση'],
  logAPrevDay: ['Previous day', 'Προηγούμενη μέρα'], logANextDay: ['Next day', 'Επόμενη μέρα'],
  logAPrevMonth: ['Previous month', 'Προηγούμενος μήνας'], logANextMonth: ['Next month', 'Επόμενος μήνας'],
  logAAmount: ['Amount', 'Ποσότητα'], logAScan: ['Scan a barcode', 'Σάρωση barcode'],
  // ==== end log ====
  // ==== branch: foods (new My Foods & Search text goes on the lines below) ====
  cookSuggest: ['Suggest a Recipe', 'Πρότεινέ μου συνταγή'], cookOwn: ['My Own Recipe', 'Δική μου συνταγή'],
  foodsQrOpt: ['Quick Recipe', 'Γρήγορη συνταγή'], foodsQrOptSub: ['Type it, the chef builds the meal', 'Γράψ’ την, ο σεφ φτιάχνει το φαγητό'],
  foodsQrT: ['Quick Recipe', 'Γρήγορη συνταγή'], foodsQrGo: ['Build Meal', 'Φτιάξε το φαγητό'],
  foodsQrPh: ['e.g. 500 g chicken, 300 g rice, 2 tbsp olive oil, 1 onion, 3 portions', 'π.χ. 500 g κοτόπουλο, 300 g ρύζι, 2 κ.σ. ελαιόλαδο, 1 κρεμμύδι, 3 μερίδες'],
  scanItem: ['Photo of the Whole Item', 'Φωτογραφία του προϊόντος'], scanPhoto: ['Scan from a Photo', 'Σάρωση από φωτογραφία'],
  noBarcodeLabel: ['Label Photo', 'Φωτό ετικέτας'], typeIt: ['Type It', 'Πληκτρολόγηση'],
  inFridgeToo: ['Saved{i} · In the fridge too', 'Αποθηκεύτηκε{i} · Και στο ψυγείο'],
  logfClear: ['Clear Search', 'Καθαρισμός αναζήτησης'], packStarA: ['Usual Size', 'Συνηθισμένο μέγεθος'],
  // ==== end foods ====
  // ==== branch: shop (new Fridge & Groceries text goes on the lines below) ====
  shopFFrozenTag: ['FROZEN', 'ΚΑΤΕΨ.'], shopFCooked: ['Cooked', 'Μαγειρεμένο'], shopFRaw: ['Raw', 'Ωμό'], shopFReady: ['Ready', 'Έτοιμο'],
  shopFPack: ['1 Pack · {s}', '1 συσκευασία · {s}'], shopFToPacks: ['Count in Packs of {s}', 'Μέτρα σε συσκευασίες των {s}'],
  shopFPackSize: ['Pack Size', 'Μέγεθος συσκευασίας'], shopFAmount: ['Amount', 'Ποσότητα'],
  shopUnsure: ['Not Sure', 'Δεν είμαι σίγουρος'], shopEditT: ['Edit Item', 'Επεξεργασία'], shopEditFood: ['Which Food', 'Ποιο τρόφιμο'], shopEditTag: ['Tag', 'Ετικέτα'], shopEditCount: ['How Many Packs', 'Πόσες συσκευασίες'],
  // ==== end shop ====
  // ==== branch: shell (new App Shell & Settings text goes on the lines below) ====
  shSearchPh: ['Search Settings', 'Αναζήτηση ρυθμίσεων'],
  shNone: ['No setting matches', 'Καμία ρύθμιση δεν ταιριάζει'],
  shBackupNow: ['Back Up Now', 'Αντίγραφο τώρα'],
  shLast: ['Last: {d}', 'Τελευταίο: {d}'],
  shSex: ['Sex', 'Φύλο'],
  // 0.7.4.3 the shared coach chat (Food Coach + Gym Coach)
  coachFood: ['Food Coach', 'Κόουτς Διατροφής'], coachGym: ['Gym Coach', 'Κόουτς Γυμναστηρίου'],
  coachFoodHi: ['Tell me everything you ate, with the amounts if you know them, and I\'ll find the calories and macros for each food. Or ask me what to eat next, and I\'ll help you hit your macros.', 'Πες μου ό,τι έφαγες, με τις ποσότητες αν τις ξέρεις, και θα βρω τις θερμίδες και τα μακροθρεπτικά για κάθε τρόφιμο. Ή ρώτα με τι να φας μετά, και θα σε βοηθήσω να πιάσεις τους στόχους σου.'],
  coachGymHi: ['I\'m Coach, here to help with your workouts. I can suggest a full workout, or look at one of yours and help you get more out of it.', 'Είμαι ο Coach σου, εδώ για να βοηθήσω με τις προπονήσεις σου. Μπορώ να σου προτείνω μια ολόκληρη προπόνηση ή να δω μία δική σου και να σε βοηθήσω να βγάλεις περισσότερα από αυτήν.'],
  coachMic: ['Speak Instead Of Typing', 'Μίλησε Αντί Να Γράφεις'], coachMicStop: ['Stop Listening', 'Σταμάτα Να Ακούει'], coachListening: ['Listening · Tap To Stop', 'Ακούει · Πάτα Για Διακοπή'],
  coachMicDenied: ['Allow the microphone for this app in your phone settings, then try again.', 'Επίτρεψε το μικρόφωνο για την εφαρμογή στις ρυθμίσεις του κινητού και δοκίμασε ξανά.'], coachMicFail: ['Couldn\'t hear that. Try again or type it.', 'Δεν ακούστηκε καλά. Δοκίμασε ξανά ή γράψ\' το.'],
  coachMicIdle: ['Microphone off after 2 minutes of quiet. Tap it to talk again.', 'Το μικρόφωνο έκλεισε μετά από 2 λεπτά σιωπής. Πάτα το για να μιλήσεις ξανά.'],
  coachPh: ['Message', 'Μήνυμα'], coachSend: ['Send', 'Αποστολή'], coachPhoto: ['Take a Photo', 'Τράβηξε φωτογραφία'], coachAddPhoto: ['Add Another Photo', 'Πρόσθεσε κι άλλη φωτογραφία'], coachPhCmt: ['Add a Comment…', 'Πρόσθεσε σχόλιο…'], coachPickA: ['Photo or Scan', 'Φωτογραφία ή σάρωση'], coachPkPhoto: ['Photo', 'Φωτογραφία'], coachPkScan: ['Scan', 'Σάρωση'], fcPhotoOff: ['Reading food from a photo needs the internet. Try again when you are online, or tell me what you ate.', 'Για να διαβάσω φαγητό από φωτογραφία χρειάζομαι ίντερνετ. Δοκίμασε ξανά όταν είσαι online ή πες μου τι έφαγες.'],
  coachBubA: ['Open {n}', 'Άνοιγμα: {n}'],
  coachFail: ['Couldn\'t answer just now ({e}). Try again in a moment.', 'Δεν μπόρεσα να απαντήσω τώρα ({e}). Δοκίμασε ξανά σε λίγο.'],
  aiNeedKey: ['This needs an AI key.', 'Χρειάζεται κλειδί AI.'], aiKeyGo: ['Add Key', 'Βάλε κλειδί'],
  // ==== end shell ====
});

// ---------- Title Case on every English title and label (Greek stays normal Greek). Runs LAST, so it sees the final value of every key. ----------
const TITLE_SMALL = new Set(['a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'at', 'for', 'with', 'by', 'per', 'vs', 'from', 'as', 'but', 'nor', 'g', 'kg', 'ml', 'mg', 'kcal', 'min', 'h', 'est.', 'x']);
function titleCase(str){
  let first = true;
  return str.replace(/[A-Za-zÀ-ÿ’'.]+(?:-[A-Za-zÀ-ÿ’'.]+)*/g, w => {
    const lw = w.toLowerCase(), keep = !first && TITLE_SMALL.has(lw); first = false;
    if(keep || /[A-Z]/.test(w.slice(1))) return keep ? lw : w;   // small words stay small, API / AI stay as they are
    return w.split('-').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join('-');
  });
}
[
  'add', 'addBrand', 'addExercise', 'addFood', 'addIngredient', 'addSuppFab', 'addThis', 'all', 'almost', 'ateAt', 'auto', 'back',
  'barcode', 'bestV', 'blBest', 'blOr', 'bodyMode', 'brand', 'calcStart', 'cancel', 'carbTiming', 'carbs', 'chooseIngredient', 'close',
  'comesAs', 'cookAgain', 'cookOwn', 'cookSuggest', 'cooked', 'copyClaude', 'copyYesterday', 'countThem', 'delete', 'discard', 'done', 'download',
  'duplicate', 'eaten', 'edit', 'emptyWorkout', 'endWorkout', 'exercises', 'expires', 'extrasT', 'fat', 'fibre', 'finishedIt', 'finishedWeight',
  'foodType', 'formNext', 'gBulk', 'gCut', 'gRecomp', 'geminiKey', 'geminiModel', 'getKey', 'goal', 'grpMine', 'grpOnline', 'grpOnline2', 'grpStd',
  'gtPlan', 'gtProgress', 'gtRecovery', 'gtWorkouts', 'gymDay', 'gymDayTargets', 'historyT', 'howMuch', 'howTo', 'hubLib', 'hubProg', 'hubProgSub',
  'hubRec', 'hubWeek', 'hubWeekSub', 'import', 'ingredients', 'language', 'later', 'light', 'listMode', 'locCupboard', 'locFreezer', 'locFridge',
  'logFood', 'lookUp', 'lower', 'measuredIn', 'mistakesT', 'musclesWorked', 'noBarcodeLabel', 'noBrand', 'noExpiry', 'noThanks', 'notes',
  'oftenDaily', 'oftenNeeded', 'oftenTraining', 'onMyPlate', 'orFoodOnly', 'ownRecipe', 'ownRecipeT', 'packSizes', 'pastWorkouts', 'pasteRecipe',
  'perPack', 'pieces', 'postMeal', 'potEmpty', 'potFull', 'potMg', 'product', 'protein', 'qaBig', 'qaBtn', 'qaLog',
  'qaMore', 'qaNormal', 'qaSmall', 'qaT', 'readRecipe', 'ready', 'rebuyBelow', 'recMid', 'recipeIdea', 'recipeT', 'remove', 'restDay',
  'restDayTargets', 'restL', 'salt', 'satFat', 'save', 'saveMeal', 'saveSettings', 'saveTplNo', 'saveTplYes', 'savedTpls', 'savedWorkouts',
  'scTitle', 'scTry', 'scanPhoto', 'scanTitle', 'scanToLog', 'sendReminders', 'setsL', 'settings', 'sgGo', 'share', 'shopPhoto', 'shopReceipt',
  'shopReview', 'shopScan', 'shopSearch', 'shopT', 'showOnList', 'skip', 'slices', 'smPRs', 'smTitle', 'steps', 'suAbout', 'suAgain', 'suAi',
  'suDone', 'suWeek', 'suWelcome', 'sugar', 'suggestRecipe', 'supDose', 'supLink', 'supName', 'supOften', 'tFoods', 'tFridge', 'tGroc', 'tGym',
  'tMeals', 'tScan', 'tSupps', 'tToday', 'tabFood', 'tabFridge', 'tabGym', 'tabMeals', 'tabStore', 'tabToday', 'targetsT', 'testKey', 'typeIt',
  'uncooked', 'upper', 'useRecipe', 'useUpT', 'usuals', 'wArms', 'wBack', 'wCardio', 'wChest', 'wCore', 'wFull', 'wGlutes', 'wLegs', 'wLower',
  'wPull', 'wPush', 'wShoulders', 'wUpper', 'weighOne', 'whereKept', 'whole', 'wiSave', 'wiT', 'winEvening', 'winMidday', 'winMorning', 'winPost',
  'winPre', 'winWorkout', 'workoutAt', 'workoutName', 'workoutType', 'planMyDay', 'logFab', 'fridgeFab', 'addFoodFab',
  'shopFab', 'exDone', 'reopenEx', 'wtTitle', 'pgStrength', 'endEx', 'newSet', 'addYesterday',
  'createWorkout', 'mealName', 'sgIngT', 'sgTimeT', 'cqT', 'cqGo', 'aiThinking', 'startWk', 'suMale', 'suFemale', 'suHeight', 'bkYes', 'yourBody',
  'recalcYes', 'recalcNo', 'tabSupps', 'scanFoodFab', 'scanReceipt', 'allFoods'
].forEach(k => { if(S[k]) S[k][0] = titleCase(S[k][0]); });

// 0.7.4.2: Food Preferences (setup step + Settings bar)
Object.assign(S, {
  stFoodPrefs: ['Food Preferences', 'Διατροφικές προτιμήσεις'], fpSub: ['Tell the AI what to leave out of its suggestions.', 'Πες στο AI τι να αποκλείει από τις προτάσεις του.'],
  fpAllergies: ['Allergies', 'Αλλεργίες'], fpAvoid: ['Foods You Don\'t Eat', 'Τρόφιμα που δεν τρως'],
  fpOtherPh: ['Anything else, separated by commas', 'Κάτι άλλο, χωρισμένο με κόμμα'],
  fpWarn: ['AI suggestions may contain errors. If you have allergies or dietary restrictions, always check labels and ingredients before eating.', 'Οι προτάσεις του AI μπορεί να έχουν λάθη. Αν έχεις αλλεργίες ή διατροφικούς περιορισμούς, έλεγχε πάντα τις ετικέτες και τα συστατικά πριν φας.'],
  fpSaved: ['Food preferences saved', 'Οι διατροφικές προτιμήσεις αποθηκεύτηκαν'],
  fpA_peanuts: ['Peanuts', 'Φιστίκια'], fpA_tree_nuts: ['Tree Nuts', 'Ξηροί καρποί'], fpA_milk: ['Milk', 'Γάλα'], fpA_eggs: ['Eggs', 'Αυγά'], fpA_fish: ['Fish', 'Ψάρι'],
  fpA_shellfish: ['Shellfish', 'Οστρακοειδή'], fpA_soy: ['Soy', 'Σόγια'], fpA_gluten: ['Gluten', 'Γλουτένη'], fpA_sesame: ['Sesame', 'Σουσάμι'],
  fpD_vegetarian: ['Vegetarian', 'Χορτοφαγία'], fpD_vegan: ['Vegan', 'Βίγκαν'], fpD_pescatarian: ['Pescatarian', 'Πεσκετάριαν'], fpD_pork: ['Pork', 'Χοιρινό'],
  fpD_beef: ['Beef', 'Μοσχάρι'], fpD_lamb: ['Lamb', 'Αρνί'], fpD_alcohol: ['Alcohol', 'Αλκοόλ'], fpD_mushrooms: ['Mushrooms', 'Μανιτάρια'],
  // Dec 2026 new setup: the 14 label allergens, more foods to leave out, and Type It In
  fpA_molluscs: ['Molluscs', 'Μαλάκια'], fpA_celery: ['Celery', 'Σέλινο'], fpA_mustard: ['Mustard', 'Μουστάρδα'], fpA_lupin: ['Lupin', 'Λούπινο'], fpA_sulphites: ['Sulphites', 'Θειώδη'],
  fpD_halal: ['Halal', 'Χαλάλ'], fpD_kosher: ['Kosher', 'Κόσερ'], fpD_chicken: ['Chicken', 'Κοτόπουλο'], fpD_seafood: ['Seafood', 'Θαλασσινά'], fpD_dairy: ['Dairy', 'Γαλακτοκομικά'],
  fpD_onions: ['Onions', 'Κρεμμύδια'], fpD_spicy: ['Spicy Food', 'Πικάντικα'],
  fpType: ['Type It In', 'Γράψ\u2019 Το'], fpTypePh: ['e.g. Kiwi', 'π.χ. Ακτινίδιο'], fpAdd: ['Add', 'Προσθήκη'],
});

// 0.7.4.3 fridge-a: not food, table photo, verified tags
Object.assign(S, {
  notFoodT: ['Not food, skipped ({n})', 'Όχι τρόφιμα, παραλείφθηκαν ({n})'], rescue: ['Add Anyway', 'Πρόσθεσέ το'],
  tableT: ['Add a Table Photo', 'Βγάλε Φωτογραφία'],
  tableSub: ["Lay your shopping out on a table and snap one photo. I'll combine it with your receipt to get exactly what you bought and how much.", 'Άπλωσε τα ψώνια σε ένα τραπέζι και βγάλε μία φωτογραφία. Θα την συνδυάσω με την απόδειξη για να βρω ακριβώς τι αγόρασες και πόσο.'],
  tableTake: ['Take Photo', 'Βγάλε Φωτογραφία'], tableReading: ['Reading your table photo…', 'Διαβάζω τη φωτογραφία του τραπεζιού…'],
  shopTable: ['Table Photo', 'Φωτογραφία Τραπεζιού'],
  shopCodeLook: ['Looking up {n} barcodes…', 'Ψάχνω {n} barcode…'], verBarcode: ['Verified from barcode', 'Επαληθεύτηκε από barcode'], verPhoto: ['Verified from grocery photo', 'Επαληθεύτηκε από φωτογραφία'],
  notFoodToast: ['{n} is not food, so it was skipped.', 'Το «{n}» δεν είναι τρόφιμο, παραλείφθηκε.'],
});

// 0.7.4.3 fridge-b: the receipt camera
Object.assign(S, {
  rcptHold: ['Hold steady', 'Κράτα σταθερά'], rcptCloser: ['Move closer', 'Πλησίασε'], rcptLight: ['More light', 'Χρειάζεται περισσότερο φως'],
  rcptNoCam: ['Can\'t open the camera here. Tap the button to take a photo.', 'Δεν ανοίγει η κάμερα εδώ. Πάτα το κουμπί για να βγάλεις φωτογραφία.'],
  rcptShoot: ['Take Photo', 'Λήψη φωτογραφίας'], rcptPartN: ['Part {n}', 'Μέρος {n}'], rcptParts: ['{n} Parts', '{n} μέρη'],
  rcptCheckT: ['Check the Scan', 'Έλεγξε τη σάρωση'], rcptRetake: ['Retake', 'Ξανά'], rcptNext: ['Add Next Part', 'Επόμενο μέρος'], rcptUse: ['Use', 'Χρήση'],
  rcptBlurry: ['Too blurry to read. Retake it a little closer, holding steady.', 'Πολύ θολή για να διαβαστεί. Ξαναβγάλ\' την λίγο πιο κοντά, κρατώντας σταθερά.'],
  rcptNoEdges: ['Couldn\'t find the receipt\'s edges, so the frame was used. Retake on a darker surface if text is cut off.', 'Δεν βρέθηκαν οι άκρες της απόδειξης, οπότε κρατήθηκε το πλαίσιο. Αν κόπηκε κείμενο, ξαναβγάλ\' την σε πιο σκούρα επιφάνεια.'],
  rcptUnreadable: ['The receipt is too blurry to read. Please retake it.', 'Η απόδειξη είναι πολύ θολή για να διαβαστεί. Βγάλε τη ξανά.'],
  formWrong: ['Wrong Photo?', 'Λάθος Φωτογραφία;'],
  rcptFail: ['Couldn\'t process the photo. Try again.', 'Δεν ήταν δυνατή η επεξεργασία της φωτογραφίας. Δοκίμασε ξανά.'],
});

// ---------- 0.7.7: Exercise Settings ----------
Object.assign(S, {
  exSettings: ['Exercise Settings', 'Ρυθμίσεις'],
  exsUni: ['Unilateral Set Finishing', 'Ολοκλήρωση Σετ Μίας Πλευράς'], exsUniS: ['One tick finishes both the left and the right set.', 'Ένα τικ ολοκληρώνει και το αριστερό και το δεξί σετ.'],
  exsMarks: ['Hide Set Markers', 'Απόκρυψη Σημάτων Γύρων'], exsMarksS: ['Choose which markers are offered on sets.', 'Διάλεξε ποια σήματα προσφέρονται στα σετ.'], mkW: ['Warm-Up', 'Προθέρμανση'], mkD: ['Drop Set', 'Drop Set'], mkF: ['Failure', 'Αποτυχία'],
  exsExtras: ['Extras For Each Set', 'Πρόσθετα Κάθε Γύρου'],
  halfReps: ['Half Reps', 'Μισές Επαναλήψεις'], exsHalfS: ['Adds a Half Reps box under each set.', 'Προσθέτει ένα πλαίσιο μισών επαναλήψεων κάτω από κάθε γύρο.'],
  negReps: ['Negatives', 'Αρνητικές'], exsNegS: ['Adds a Negatives box under each set.', 'Προσθέτει ένα πλαίσιο αρνητικών κάτω από κάθε γύρο.'],
  exsRir: ['Reps In Reserve', 'Εφεδρικές Επαναλήψεις'], exsRirS: ['Adds a 0 to 5 choice under each set.', 'Προσθέτει επιλογή 0 έως 5 κάτω από κάθε γύρο.'], rirL: ['RIR', 'RIR'],
});

// ---------- 0.7.7: cardio cards ----------
Object.assign(S, {
  cardTime: ['Time (min)', 'Χρόνος (λεπτά)'], cardDist: ['Distance (km)', 'Απόσταση (km)'], cardCal: ['Calories', 'Θερμίδες'], cardLvl: ['Level', 'Επίπεδο'],
  needCardio: ['Enter the time first.', 'Βάλε πρώτα τον χρόνο.'],
  prT: ['New Record! {n}: {v} min', 'Νέο Ρεκόρ! {n}: {v} λεπτά'], prD: ['New Record! {n}: {v} km', 'Νέο Ρεκόρ! {n}: {v} km'],
  prTLine: ['Longest Time', 'Μεγαλύτερος Χρόνος'], prDLine: ['Longest Distance', 'Μεγαλύτερη Απόσταση'],
});

// ---------- 0.7.7: recovery ----------
Object.assign(S, {
});

// ---------- 0.7.7: sounds ----------
Object.assign(S, {
  exsSoundH: ['Sounds', 'Ήχοι'], exsSound: ['Workout Sounds', 'Ήχοι Προπόνησης'],
  exsSoundS: ['A boxing bell when the rest ends and a soft tone when the workout is finished. A silent phone stays silent.', 'Καμπάνα του μποξ όταν τελειώνει η ξεκούραση και απαλός ήχος στο τέλος της προπόνησης. Σε σίγαση το κινητό δεν παίζει ήχο.'],
});

// 0.7.7 shell: Profile tab (Settings now opens from the gear on Profile)
Object.assign(S, {
  tabProfile: ['Social Hub', 'Κοινωνικό Κέντρο'],
  pfYou: ['You', 'Εσύ'], pfShare: ['Share a Workout', 'Μοιράσου μια Προπόνηση'],
  frzSkipBtn: ['Skip', 'Παράλειψη'], frzGoBtn: ['Go to Gym', 'Πήγαινε στο Γυμναστήριο'],
  pfStreak: ['Workout Streak', 'Σερί Προπονήσεων'], pfHighRank: ['Highest Ranked Exercises', 'Ασκήσεις Με Την Υψηλότερη Κατάταξη'], pfNoRank: ['Finish a workout to get your first rank.', 'Ολοκλήρωσε μια προπόνηση για την πρώτη σου κατάταξη.'],
  rkCustomize: ['Customize', 'Προσαρμογή'], rkReset: ['Reset to Automatic', 'Επαναφορά σε Αυτόματο'], rkTitle: ['Choose 3 Exercises', 'Διάλεξε 3 Ασκήσεις'],
  rkSub: ['Every exercise you have done, with the rank you hold in it.', 'Κάθε άσκηση που έχεις κάνει, με την κατάταξη που κατέχεις.'],
  rkPicked: ['{n} of 3 chosen', '{n} από 3 επιλεγμένες'], rkMax: ['Pick up to 3. Tap one to remove it first.', 'Έως 3. Πάτα μία για να την αφαιρέσεις πρώτα.'], rkNone: ['No exercises found.', 'Δεν βρέθηκαν ασκήσεις.'],
  rkSearch: ['Search Exercises', 'Αναζήτηση Ασκήσεων'],
  pfBoards: ['Leaderboards', 'Κατατάξεις'], pfBoardsSub: ['Friends ranked by their heaviest tested single. Only singles lifted with the trophy on, or added as a 1RM, count.', 'Οι φίλοι κατά το βαρύτερο δοκιμασμένο μονό τους. Μετράνε μόνο μονά με το τρόπαιο ανοιχτό ή όσα πρόσθεσες ως 1RM.'],
  pfStats: ['Stats', 'Στατιστικά'],
});

// ---------- 0.7.7 gym-tiers: Bronze 3 … Diamond 1 per exercise ----------
Object.assign(S, {
  tier_bronze: ['Bronze', 'Χάλκινο'], tier_silver: ['Silver', 'Ασημένιο'], tier_gold: ['Gold', 'Χρυσό'], tier_platinum: ['Platinum', 'Πλατινένιο'], tier_diamond: ['Diamond', 'Διαμαντένιο'], tier_titan: ['Titan', 'Τιτάνας'],
  tierGap: ['{kg} kg to {tier} (estimated 1RM)', 'Ακόμα {kg} kg για {tier} (εκτιμώμενο 1RM)'], tierTop: ['Top level reached', 'Ανώτατο επίπεδο'], tierGapKg: ['+{kg} kg', '+{kg} kg'],
  tierNeedBody: ['Add Body Weight and Sex for Tiers', 'Πρόσθεσε Βάρος και Φύλο για Επίπεδα'],
});

// ---------- 0.7.7 gym-qr: share a saved workout as a QR code ----------
Object.assign(S, {
  wqShowL: ['Show QR Code', 'Εμφάνιση Κωδικού QR'],
  wqHint: ['Turn your screen brightness up so it scans easily.', 'Ανέβασε τη φωτεινότητα της οθόνης για να σκανάρεται εύκολα.'],
  tplHoldDel: ['Hold to Delete', 'Κράτα για Διαγραφή'],
  wsT: ['Scan a Workout', 'Σάρωση Προπόνησης'],
  wsSub: ['Point the camera at the workout QR code on the other phone.', 'Στρέψε την κάμερα στον κωδικό QR της προπόνησης στο άλλο κινητό.'],
  wsPhoto: ['Choose a Photo', 'Επιλογή Φωτογραφίας'],
  wsNotWk: ['This QR code isn’t a workout.', 'Αυτός ο κωδικός QR δεν είναι προπόνηση.'],
  wsNoCode: ['No QR code found in this photo.', 'Δεν βρέθηκε κωδικός QR σε αυτή τη φωτογραφία.'],
  wsNewer: ['This workout comes from a newer version of the app. Update the app, then scan again.', 'Αυτή η προπόνηση είναι από νεότερη έκδοση της εφαρμογής. Ενημέρωσε την εφαρμογή και σκάναρε ξανά.'],
  wsCamBlocked: ['Camera permission was blocked. Allow it in your phone’s settings, or choose a photo of the code.', 'Η κάμερα μπλοκαρίστηκε. Επίτρεψέ τη στις ρυθμίσεις του κινητού ή διάλεξε φωτογραφία του κωδικού.'],
  wsCamHttps: ['The camera only works on your https:// link. Choose a photo of the code instead.', 'Η κάμερα δουλεύει μόνο στο https:// link. Διάλεξε φωτογραφία του κωδικού.'],
  wsCamFail: ['Couldn’t start the camera. Choose a photo of the code instead.', 'Δεν άνοιξε η κάμερα. Διάλεξε φωτογραφία του κωδικού.'],
  wsNoReader: ['Couldn’t load the QR reader. Check your internet connection and try again.', 'Δεν φόρτωσε ο αναγνώστης QR. Έλεγξε τη σύνδεση στο ίντερνετ και δοκίμασε ξανά.'],
  wsSavedQ: ['Saved “{n}”. Start it now?', 'Αποθηκεύτηκε το «{n}». Να ξεκινήσει τώρα;'],
  wsHaveQ: ['You already have “{n}”. Start it now?', 'Έχεις ήδη το «{n}». Να ξεκινήσει τώρα;'],
  wsStart: ['Start', 'Έναρξη'], wsNotNow: ['Not Now', 'Όχι Τώρα'],
  wsOwnEx: ['Shared Exercise', 'Κοινή Άσκηση'],
  wqHow: ['On the other phone, open Food Track · Gym Buddy: Gym › Workouts › Scan a Workout.', 'Στο άλλο κινητό άνοιξε το Food Track · Gym Buddy: Γυμναστήριο › Προπονήσεις › Σκανάρισμα Προπόνησης.'],
});

// ---------- 0.7.9 shell: tab names, Settings › Tabs ----------
Object.assign(S, {
  stTabs: ['Tabs', 'Καρτέλες'],
  kitchenSw: ['Inventory', 'Απόθεμα'],
  kitchenSwSub: ['Inventory and Groceries in the Food Library. Turned off, they stay there greyed out and nothing goes into your inventory.', 'Απόθεμα και Ψώνια στη Βιβλιοθήκη Τροφίμων. Όταν είναι κλειστό, μένουν εκεί γκριζαρισμένα και τίποτα δεν μπαίνει στο απόθεμά σου.'],
  invOff: ['Off in Settings', 'Κλειστό στις Ρυθμίσεις'], invOffT: ['Turn on Inventory in Settings › Tabs', 'Άνοιξε το Απόθεμα στις Ρυθμίσεις › Καρτέλες'],
  tabsOrderSub: ['Mainly gym work puts Gym Buddy first.', 'Κυρίως γυμναστήριο: το Gym Buddy μπαίνει πρώτο.'],
});

// ---------- 0.7.9 shell: profile photo ----------
Object.assign(S, {
  stProfile: ['Photo and Name', 'Φωτογραφία και Όνομα'],
  phTake: ['Take Photo', 'Λήψη Φωτογραφίας'], phChoose: ['Choose Photo', 'Επιλογή Φωτογραφίας'], phRemove: ['Remove Photo', 'Αφαίρεση Φωτογραφίας'],
  phUse: ['Use Photo', 'Χρήση Φωτογραφίας'], phDrag: ['Pinch to zoom, drag to move. Double-tap to reset.', 'Τσίμπησε για ζουμ, σύρε για να τη μετακινήσεις. Διπλό πάτημα για επαναφορά.'],
  phName: ['Name', 'Όνομα'], phNamePh: ['Your first name (optional)', 'Το μικρό σου όνομα (προαιρετικό)'],
  phNameSub: ['With no photo, its first letter shows on Social Hub and in the bottom bar.', 'Χωρίς φωτογραφία, το πρώτο του γράμμα φαίνεται στο Κοινωνικό Κέντρο και στην κάτω μπάρα.'],
  eiMore: ['Muscles and Steps', 'Μύες και Βήματα'],
  phSaved: ['Profile photo saved', 'Η φωτογραφία προφίλ αποθηκεύτηκε'], phBad: ['Couldn’t open that photo.', 'Δεν άνοιξε αυτή η φωτογραφία.'],
});

// ---------- 0.7.9 ai: what the AI knows (Settings › AI) ----------
Object.assign(S, {
  aiKnowT: ['What AI Knows', 'Τι Ξέρει το AI'],
  aiKnowSub: ['The AI learns from your food and workout logs on this phone, so its suggestions fit you. Nothing leaves the phone except inside the AI requests you already make.', 'Το AI μαθαίνει από τα γεύματα και τις προπονήσεις που καταγράφεις σε αυτό το κινητό, ώστε οι προτάσεις του να σου ταιριάζουν. Τίποτα δεν φεύγει από το κινητό, εκτός από τα αιτήματα AI που ήδη κάνεις.'],
  aiKnowReset: ['Reset What AI Knows', 'Επαναφορά Όσων Ξέρει το AI'],
  aiKnowAsk: ['Forget everything the AI has learned from your logs? It starts learning again from tomorrow. Your logs stay as they are.', 'Να ξεχάσει το AI ό,τι έμαθε από τις καταγραφές σου; Θα αρχίσει να μαθαίνει ξανά από αύριο. Οι καταγραφές σου μένουν ως έχουν.'],
  aiKnowYes: ['Reset', 'Επαναφορά'],
  aiKnowDone: ['The AI has forgotten what it learned', 'Το AI ξέχασε όσα είχε μάθει'],
});
Object.assign(S, {
  exsRank: ['Rank Badge', 'Σήμα Κατάταξης'], exsRankS: ['Your rank for this lift on the card. Tap it to see how far the next rank is.', 'Η κατάταξή σου στην άσκηση, πάνω στην κάρτα. Πάτα το για να δεις πόσο απέχει η επόμενη.'],
  exsWarn: ['Warning on Sore Muscles', 'Προειδοποίηση για Πονεμένους Μυς'], exsWarnS: ['A red warning on the exercise card while its muscle is still recovering.', 'Κόκκινη προειδοποίηση στην κάρτα όσο ο μυς αναρρώνει ακόμα.'],
  soreBubH: ['about {h} h left', 'περίπου {h} ώρες ακόμα'],
});
Object.assign(S, {
  exsUniPill: ['Unilateral Pill', 'Κουμπί Μίας Πλευράς'], exsUniPillS: ['Shows the L | R pill on exercise cards.', 'Εμφανίζει το κουμπί L | R στις κάρτες ασκήσεων.'],
  exsFormPill: ['Form Pill', 'Κουμπί Τεχνικής'], exsFormPillS: ['Shows the Form pill on exercise cards.', 'Εμφανίζει το κουμπί Τεχνικής στις κάρτες ασκήσεων.'],
  exsSwapPill: ['Swap Pill', 'Κουμπί Αλλαγής'], exsSwapPillS: ['Shows the Swap pill and the swap button on exercise cards.', 'Εμφανίζει το κουμπί Αλλαγής στις κάρτες ασκήσεων.'],
  gcAskW: ['Suggest a Workout', 'Πρότεινε μια Προπόνηση'], gcAskImp: ['Improve One of My Workouts', 'Βελτίωσε μια Προπόνησή μου'],
  gcAskSets: ['How Many Sets per Week?', 'Πόσα Σετ την Εβδομάδα;'],

  exsTips: ['Tips', 'Συμβουλές'], exsTipsS: ['Shows a suggestion like "Try 7 kg for 8 reps", based on your other exercises.', 'Εμφανίζει πρόταση όπως «Δοκίμασε 7 kg για 8 επαναλήψεις», με βάση τις άλλες ασκήσεις σου.'],
});
Object.assign(S, {   // Athlete OS step 1: Settings › AI › Usage
  aiuT: ['Usage', 'Χρήση'],
  aiuSub: ['How much the AI is used on this phone: counts, time and tokens. Kept only here. No messages, photos or answers are saved.', 'Πόσο χρησιμοποιείται το AI σε αυτό το κινητό: πλήθος, χρόνος και tokens. Μένουν μόνο εδώ. Δεν αποθηκεύονται μηνύματα, φωτογραφίες ή απαντήσεις.'],
  aiuToday: ['Today', 'Σήμερα'], aiu7: ['Last 7 Days', 'Τελευταίες 7 Ημέρες'],
  aiuReq: ['Requests', 'Αιτήματα'], aiuFail: ['Failed', 'Αποτυχημένα'], aiuTries: ['Tries per Request', 'Προσπάθειες ανά αίτημα'],
  aiuTime: ['Average Time', 'Μέσος χρόνος'], aiuTok: ['Tokens In / Out', 'Tokens Εισόδου / Εξόδου'], aiuBad: ['Unreadable Answers', 'Μη αναγνώσιμες απαντήσεις'],
  aiuNA: ['Unavailable', 'Μη διαθέσιμο'], aiuNone: ['No AI requests in the last 7 days.', 'Κανένα αίτημα AI τις τελευταίες 7 ημέρες.'],
  aiuTokNote: ['Tokens are counted only when the AI provider reports them: {a} of {b} tries.', 'Τα tokens μετρώνται μόνο όταν τα δίνει ο πάροχος AI: {a} από {b} προσπάθειες.'],
  aiuCache: ['Reused at a lower price: {a} of {b} tokens sent in the last 7 days.', 'Επαναχρησιμοποιήθηκαν σε χαμηλότερη τιμή: {a} από {b} tokens που στάλθηκαν τις τελευταίες 7 μέρες.'],
  aiuFailBy: ['Failures', 'Αποτυχίες'],
  aiuK_auth: ['Bad Key', 'Λάθος κλειδί'], aiuK_rate: ['Rate Limit', 'Όριο χρήσης'], aiuK_overloaded: ['Busy', 'Φόρτωση'], aiuK_timeout: ['Timeout', 'Λήξη χρόνου'],
  aiuK_network: ['Offline', 'Χωρίς σύνδεση'], aiuK_bad_output: ['Unreadable', 'Μη αναγνώσιμο'], aiuK_cancelled: ['Cancelled', 'Ακυρώθηκε'], aiuK_unsupported: ['Not Built', 'Δεν υπάρχει'], aiuK_other: ['Other', 'Άλλο'],
  aiuReset: ['Reset Usage', 'Επαναφορά Χρήσης'], aiuAsk: ['Clear the AI usage numbers on this phone? Nothing else changes.', 'Να σβηστούν τα στοιχεία χρήσης του AI σε αυτό το κινητό; Τίποτα άλλο δεν αλλάζει.'],
  // Coaches 4.0: more usage numbers (typical / slow times, per job, Food Coach chat paths) and the report to send
  // Corrections For Review (owner 16 Dec 2026): a picture + the words of each correction, kept on this phone, one file to send
  fxT: ['Corrections For Review', 'Διορθώσεις Για Έλεγχο'], fxSub: ['When you correct a coach, or the app catches a doubtful answer, it keeps the chat words, the foods before and after, and a picture of the chat. Only on this phone, never in backups. Nothing is sent unless you tap Export.', 'Όταν διορθώνεις έναν coach, ή η εφαρμογή πιάνει μια αμφίβολη απάντηση, κρατά τα λόγια της συνομιλίας, τα φαγητά πριν και μετά, και μια εικόνα της συνομιλίας. Μόνο σε αυτό το τηλέφωνο, ποτέ στα αντίγραφα. Δεν στέλνεται τίποτα αν δεν πατήσεις Εξαγωγή.'],
  fxInfoOn: ['Saving is on: {n} saved, {p} with a picture, about {mb} MB.', 'Η αποθήκευση είναι ενεργή: {n} αποθηκευμένες, {p} με εικόνα, περίπου {mb} MB.'], fxInfoOff: ['Saving is paused: {n} saved, {p} with a picture, about {mb} MB.', 'Η αποθήκευση είναι σε παύση: {n} αποθηκευμένες, {p} με εικόνα, περίπου {mb} MB.'],
  fxExport: ['Export Corrections File', 'Εξαγωγή Αρχείου Διορθώσεων'], fxClear: ['Clear Corrections', 'Καθαρισμός Διορθώσεων'], fxPause: ['Pause Saving', 'Παύση Αποθήκευσης'], fxResume: ['Resume Saving', 'Συνέχιση Αποθήκευσης'],
  fxNone: ['No corrections saved yet.', 'Δεν υπάρχουν αποθηκευμένες διορθώσεις ακόμα.'], fxAsk: ['Delete every saved correction and picture on this phone?', 'Να διαγραφούν όλες οι αποθηκευμένες διορθώσεις και εικόνες σε αυτό το τηλέφωνο;'], fxDone: ['Corrections cleared', 'Οι διορθώσεις καθαρίστηκαν'],
  fxShared: ['Corrections file ready: {n} corrections', 'Το αρχείο διορθώσεων είναι έτοιμο: {n} διορθώσεις'], fxSaved: ['Corrections file saved: {n} corrections', 'Το αρχείο διορθώσεων αποθηκεύτηκε: {n} διορθώσεις'], fxFail: ['Could not make the file', 'Δεν έγινε το αρχείο'],
  aiuMedS: ['Typical', 'Τυπικό'], aiuP95S: ['Slow', 'Αργό'], aiuExplain: ['Typical: half of the answers are faster than this. Slow: only 1 in 20 answers takes longer.', 'Τυπικό: οι μισές απαντήσεις είναι ταχύτερες. Αργό: μόνο 1 στις 20 απαντήσεις αργεί περισσότερο.'],
  aiuMed: ['Typical Time (Median)', 'Τυπικός Χρόνος (Διάμεσος)'], aiuP95: ['Slow Time (95th)', 'Αργός Χρόνος (95ο)'], aiuMax: ['Slowest', 'Πιο Αργό'], aiuOver10: ['10 s Or More', '10 s Και Πάνω'],
  aiuTokPer: ['Tokens per Request', 'Tokens ανά Αίτημα'], aiuJobs: ['By Coach Job (last 7 days)', 'Ανά Εργασία Coach (τελευταίες 7 ημέρες)'], aiuJob: ['Job', 'Εργασία'], aiuFailShort: ['failed', 'απέτυχαν'],
  aiuPaths: ['Food Coach Chat Answers, Start To Finish', 'Απαντήσεις Food Coach, Από Την Αρχή Ως Το Τέλος'], aiuPath: ['Answered By', 'Απαντήθηκε Από'], aiuAnswers: ['Answers', 'Απαντήσεις'],
  aiuP_all: ['All Answers', 'Όλες'], aiuP_local: ['The Phone', 'Το Τηλέφωνο'], aiuP_memory: ['Memory', 'Μνήμη'], aiuP_ai: ['The AI', 'Το AI'], aiuP_offline: ['Offline Guess', 'Εκτίμηση Χωρίς Σύνδεση'], aiuP_suggest: ['Meal Ideas', 'Ιδέες Γευμάτων'],
  aiuModels: ['Models used (7 days)', 'Μοντέλα που χρησιμοποιήθηκαν (7 ημέρες)'], aiuBusy: ['Busiest day: {d}, {n} requests.', 'Πιο φορτωμένη μέρα: {d}, {n} αιτήματα.'],
  aiuSamples: ['Typical and slow times only count requests since this update: {a} of {b} answered requests.', 'Οι τυπικοί και αργοί χρόνοι μετρούν μόνο αιτήματα μετά από αυτή την ενημέρωση: {a} από {b} απαντημένα.'],
  aiuCopy: ['Copy Report To Send', 'Αντιγραφή Αναφοράς Για Αποστολή'], aiuCopied: ['Report copied. It has numbers only: no messages, photos or answers.', 'Η αναφορά αντιγράφηκε. Έχει μόνο αριθμούς: κανένα μήνυμα, φωτογραφία ή απάντηση.'],
  aiuJ_other: ['Other', 'Άλλα'], aiuJ_chat: ['Chat', 'Συνομιλία'], 'aiuJ_food-coach': ['Food Coach: Log', 'Food Coach: Καταγραφή'], 'aiuJ_food-coach-fix': ['Food Coach: Correction', 'Food Coach: Διόρθωση'],
  'aiuJ_food-coach-photo': ['Food Coach: Photo', 'Food Coach: Φωτογραφία'], 'aiuJ_food-meal': ['Food Coach: Dish', 'Food Coach: Πιάτο'], 'aiuJ_food-suggest': ['Food Coach: Ideas', 'Food Coach: Ιδέες'],
  'aiuJ_food-web': ['Food Coach: Label Lookup', 'Food Coach: Αναζήτηση Ετικέτας'], 'aiuJ_coach-food': ['Food Coach: Talk', 'Food Coach: Συζήτηση'], 'aiuJ_coach-gym': ['Gym Coach', 'Gym Coach'],
  'aiuJ_coach-gym-live': ['Gym Coach: Live', 'Gym Coach: Στη Στιγμή'], aiuJ_fridge: ['Inventory Ideas', 'Ιδέες Αποθήματος'], aiuJ_coachKw: ['Quick Questions', 'Γρήγορες Ερωτήσεις'],
  aiuYes: ['Clear', 'Καθαρισμός'], aiuDone: ['AI usage cleared', 'Τα στοιχεία χρήσης καθαρίστηκαν'],
});

// ---------- 0.7.10 Social Hub: Stats (training facts; title stt_<id>, subtitle sts_<id>) ----------
Object.assign(S, {
  stt_workouts: ['Total Workouts', 'Σύνολο Προπονήσεων'], sts_workouts: ['All finished workouts.', 'Όλες οι προπονήσεις.'],
  stt_sets: ['Total Sets', 'Σύνολο Σετ'], sts_sets: ['Working sets only.', 'Μόνο σετ εργασίας.'],
  stt_kg: ['Total Lifted', 'Συνολικά Κιλά'], sts_kg: ['Total kg moved.', 'Συνολικά κιλά.'],
  stt_streak: ['Longest Streak', 'Μεγαλύτερο Σερί'], sts_streak: ['Workouts in a row.', 'Προπονήσεις στη σειρά.'],
  stt_bestWeek: ['Best Week', 'Καλύτερη Εβδομάδα'], sts_bestWeek: ['Workouts in one week.', 'Σε μία εβδομάδα.'],
  stt_favEx: ['Favourite Exercise', 'Αγαπημένη Άσκηση'], sts_favEx: ['Done in {n} sets.', 'Σε {n} σετ.'],
  stt_favMuscle: ['Favourite Muscle', 'Αγαπημένος Μυς'], sts_favMuscle: ['Trained in {n} sets.', 'Σε {n} σετ.'],
  stt_heaviest: ['Heaviest Lift', 'Βαρύτερο Σήκωμα'], sts_heaviest: ['On {n}.', '{n}.'],
  stt_longest: ['Longest Workout', 'Μεγαλύτερη Προπόνηση σε Διάρκεια'], sts_longest: ['Your longest workout.', 'Η πιο μεγάλη σου.'],
  stt_earliest: ['Earliest Workout', 'Πιο Πρωινή Προπόνηση'], sts_earliest: ['Your earliest start.', 'Η πιο πρωινή έναρξη.'],
  stt_latest: ['Latest Workout', 'Πιο Βραδινή Προπόνηση'], sts_latest: ['Your latest start.', 'Η πιο αργή έναρξη.'],
  stt_weekday: ['Favourite Day', 'Αγαπημένη Μέρα'], sts_weekday: ['{n} workouts on it.', '{n} προπονήσεις.'],
  stt_hours: ['Time Training', 'Χρόνος Προπόνησης'], sts_hours: ['All your time training.', 'Συνολικός χρόνος.'],
  stt_prs: ['Records Set', 'Ρεκόρ'], sts_prs: ['From your workouts.', 'Από τις προπονήσεις.'],
  stt_bestDay: ['Heaviest Session', 'Βαρύτερη Προπόνηση'], sts_bdBag: ['{n} cement bags, {d}.', '{n} σακιά, {d}.'], sts_bdCar: ['{n} cars, {d}.', '{n} αυτοκίνητα, {d}.'], sts_bdEl: ['{n} elephants, {d}.', '{n} ελέφαντες, {d}.'], sts_bdWhale: ['{n} blue whales, {d}.', '{n} φάλαινες, {d}.'],
  stt_mountain: ['Mountain Climbed', 'Βουνό που Ανέβηκες'], sts_mountain: ['Times up Everest.', 'Φορές το Έβερεστ.'],
  stt_luckyDay: ['Lucky Weekday', 'Τυχερή Μέρα'], sts_luckyDay: ['{n} records that day.', '{n} ρεκόρ σε αυτήν.'],
  stt_night: ['Midnight Iron', 'Σίδερα τα Μεσάνυχτα'], sts_night: ['Started after 9 pm.', 'Μετά τις 9 μ.μ.'],
  stt_dawn: ['Dawn Patrol', 'Πρωινή Περίπολος'], sts_dawn: ['Started before 7 am.', 'Πριν τις 7 π.μ.'],
  stt_couch: ['Between Chapters', 'Ανάμεσα στα Κεφάλαια'], sts_couch: ['{a} to {b}.', '{a} έως {b}.'], stUnitDay: ['day', 'μέρα'], stUnitDays: ['days', 'μέρες'], stUnitReps: ['reps', 'επαν.'],
  stt_nextRank: ['Closest to Ranking Up', 'Κοντά σε Νέα Βαθμίδα'], sts_nextRank: ['{n}', '{n}'],
  stt_ratio: ['Strongest for Your Weight', 'Δύναμη για το Βάρος σου'], sts_ratio: ['Times your body weight, on {n}.', 'Φορές το σωματικό σου βάρος, στην άσκηση {n}.'],
  stt_repKing: ['Rep King', 'Βασιλιάς Επαναλήψεων'], sts_repKing: ['On {n}.', '{n}.'],
  stt_big3: ['Big Three Total', 'Σύνολο Big Three'], sts_big3: ['Your best bench, squat and deadlift singles.', 'Τα καλύτερά σου μονά σε πάγκο, καθίσματα και άρση νεκρής.'],
  stt_explorer: ['Exercise Explorer', 'Εξερευνητής Ασκήσεων'], sts_explorer: ['Newest: {n}.', 'Νέα: {n}.'],
  stt_loyal: ['Loyalty', 'Πίστη'], sts_loyal: ['{n} months in a row.', '{n} μήνες στη σειρά.'],
  sts_kgEl: ['About {n} elephants.', 'Περίπου {n} ελέφαντες.'], sts_kgCar: ['About {n} cars.', 'Περίπου {n} αυτοκίνητα.'], sts_kgBag: ['{n} bags of cement.', '{n} σακιά τσιμέντο.'],
  stPin: ['Pin This Stat', 'Καρφίτσωμα Στατιστικού'], stUnpin: ['Unpin This Stat', 'Ξεκαρφίτσωμα Στατιστικού'],
  stShuffle: ['Shuffle Stats', 'Ανακάτεμα Στατιστικών'], stEmpty: ['Finish a workout to see your stats.', 'Ολοκλήρωσε μια προπόνηση για να δεις τα στατιστικά σου.'],
});
Object.assign(S, {   // 0.7.10.2 Rank Up / Rank Changed windows (js/rank-fx.js)
  rfxUp: ['Rank Up', 'Άνοδος Κατάταξης'], rfxStep: ['Step Up', 'Ένα Σκαλί Πάνω'], rfxDown: ['Rank Changed', 'Η Κατάταξη Άλλαξε'],
  rfxDownMsg: ['Your {ex} rank is now {rank}. Train it to win it back.', 'Η κατάταξή σου στο {ex} είναι τώρα {rank}. Προπονήσου για να την ξανακερδίσεις.'],
  rfxNice: ['Nice', 'Τέλεια'], rfxGotIt: ['Got It', 'Εντάξει'],
  sxClear: ['Clear', 'Καθαρισμός'],
});
Object.assign(S, {   // 0.7.10.7 Settings › Theme › Status Bar
  thBar: ['Status Bar', 'Γραμμή Κατάστασης'], thBarClear: ['Transparent', 'Διάφανη'], thBarSolid: ['Solid', 'Συμπαγής'],
  thBarNote: ['Takes effect the next time you open the app. If nothing changes, remove the icon and add it again.', 'Ισχύει την επόμενη φορά που θα ανοίξεις την εφαρμογή. Αν δεν αλλάξει τίποτα, αφαίρεσε το εικονίδιο και πρόσθεσέ το ξανά.'],
});
Object.assign(S, {   // Refinements: live workout bottom card, Exercise Settings tabs, Workout Done
  holdEnd: ['Hold To End Workout', 'Κράτα Για Τέλος Προπόνησης'], holdDiscard: ['Hold To Discard', 'Κράτα Για Απόρριψη'], holdSkip: ['Hold To Skip', 'Κράτα Για Παράλειψη'], holdStart: ['Hold To Start', 'Κράτα Για Έναρξη'], gdDone: ['Done', 'Έγινε'], gdGym: ['Gym Day', 'Γυμναστήριο'], gdRest: ['Rest Day', 'Ξεκούραση'],
  sxHalf: ['Half Reps', 'Μισές'], sxNeg: ['Negatives', 'Αρνητικές'],   // the short titles beside the circles on a set
  setMemL: ['Remembered From Last Time: {v}', 'Από Την Προηγούμενη Φορά: {v}'],   // Refinements #9: aria label of a grey remembered RIR / negatives / half reps value
  swipeAdd: ['Swipe To Add Exercise', 'Σύρε Για Νέα Άσκηση'], swipeNext: ['Swipe For Next Exercise', 'Σύρε Για Επόμενη Άσκηση'], smSaveTpl: ['Save As Workout', 'Αποθήκευση Ως Προπόνηση'],
  exsTabSocial: ['Social', 'Κοινωνικά'], exsTabButtons: ['Buttons', 'Κουμπιά'], exsTabSets: ['Sets', 'Σετ'], exsTabAlerts: ['Alerts', 'Ειδοποιήσεις'],
  // Petros: Exercise Settings for all exercises or each on its own, sections like the main Settings page, Machine (Coming Soon)
  exsTabMachine: ['Machine', 'Μηχάνημα'], exsMachT: ['Machine Position Reminders', 'Υπενθύμιση Θέσεων Μηχανήματος'], exsMachS: ['Remembers where you set the seat and levers on each machine.', 'Θυμάται πού έβαλες το κάθισμα και τους μοχλούς σε κάθε μηχάνημα.'],
  exsSecSocialS: ['Ranks and leaderboards', 'Κατατάξεις και πίνακες'], exsSecButtonsS: ['The buttons on the card', 'Τα κουμπιά στην κάρτα'], exsSecSetsS: ['Sides, markers, half reps, negatives, reps in reserve', 'Πλευρές, σημάδια, μισές επαναλήψεις, αρνητικές, RIR'], exsSecAlertsS: ['Warnings, tips and sounds', 'Προειδοποιήσεις, συμβουλές και ήχοι'],
  exsModeT: ['Settings Set Individually', 'Ρυθμίσεις ανά Άσκηση'], exsModeOnS: ['On: {n} keeps its own settings. Turn off for the same settings on every exercise.', 'Ναι: η άσκηση {n} κρατά δικές της ρυθμίσεις. Κλείσ’ το για ίδιες ρυθμίσεις σε όλες.'],
  exsModeOnNo: ['On: each exercise keeps its own settings. Here you set the starting ones.', 'Ναι: κάθε άσκηση κρατά δικές της ρυθμίσεις. Εδώ ορίζεις τις αρχικές.'], exsModeOffS: ['Off: every exercise uses the same settings.', 'Όχι: όλες οι ασκήσεις έχουν τις ίδιες ρυθμίσεις.'],
  exsShared: ['Same for All Exercises', 'Ίδιο για Όλες τις Ασκήσεις'],
  exsAskQ: ['How do you want to keep your exercise settings?', 'Πώς θες να κρατάς τις ρυθμίσεις των ασκήσεων;'],
  exsAskAll: ['Same for All Exercises', 'Ίδιες για Όλες τις Ασκήσεις'], exsAskAllS: ['Set them once, every exercise uses them.', 'Τις ορίζεις μία φορά, ισχύουν για όλες.'],
  exsAskEach: ['Individual per Exercise', 'Ξεχωριστές ανά Άσκηση'], exsAskEachS: ['Each exercise remembers its own. Ranks, leaderboards, tips and sounds stay the same for all.', 'Κάθε άσκηση θυμάται τις δικές της. Κατατάξεις, πίνακες, συμβουλές και ήχοι μένουν ίδια για όλες.'],
  exsAskNote: ['You can change this any time at the top of Exercise Settings.', 'Μπορείς να το αλλάξεις όποτε θες, πάνω στις Ρυθμίσεις Άσκησης.'],
});
Object.assign(S, {   // Refinements #2: the Gym Buddy carousel; carSoon = a Coming Soon pill or tile
  carSoon: ['Coming Soon', 'Σύντομα'],
});
Object.assign(S, {   // Refinements #4: the Food Library hub
  fhFoods: ['Foods', 'Τρόφιμα'],
  nRecipes: ['{n} Recipes', '{n} Συνταγές'], nRecipe1: ['1 Recipe', '1 Συνταγή'], nSupps: ['{n} Supplements', '{n} Συμπληρώματα'], nSupp1: ['1 Supplement', '1 Συμπλήρωμα'],
});
Object.assign(S, {   // Refinements #5 · Food Coach complex meals: one card (js/meal.js)
  mealOil: ['Cooking Oil', 'Λάδι Μαγειρέματος'],
  mealSize_small: ['Small Portion', 'Μικρή Μερίδα'], mealSize_normal: ['Normal Portion', 'Κανονική Μερίδα'], mealSize_large: ['Large Portion', 'Μεγάλη Μερίδα'], mealSize_xl: ['Extra Large Portion', 'Πολύ Μεγάλη Μερίδα'],
  mealSz_small: ['Small', 'Μικρή'], mealSz_normal: ['Normal', 'Κανονική'], mealSz_large: ['Large', 'Μεγάλη'], mealSizeL: ['Portion Size', 'Μέγεθος Μερίδας'],
  mealConf_high: ['Confidence: High', 'Βεβαιότητα: Υψηλή'], mealConf_medium: ['Confidence: Medium', 'Βεβαιότητα: Μέτρια'], mealConf_low: ['Confidence: Low', 'Βεβαιότητα: Χαμηλή'],
  mealWhy: ['Main Uncertainty: {w}', 'Αβέβαιο: {w}'], mealAnd: [' and ', ' και '],
  mealWhy_portion: ['portion size', 'μέγεθος μερίδας'], mealWhy_oil: ['oil', 'λάδι'], mealWhy_sauce: ['sauces', 'σάλτσες'],
  mealRange: ['{s}: about {k} kcal', '{s}: περίπου {k} kcal'], mealGramsL: ['Grams of {n}', 'Γραμμάρια για {n}'],
  mealLogged: ['Added {n} · {k} kcal', 'Προστέθηκε: {n} · {k} kcal'],
});
Object.assign(S, {   // Refinements #7: the body weight chart picks its own level (Progress)
  wtLvl_day: ['Daily', 'Ημερήσια'], wtLvl_week: ['Weekly Average', 'Μέσος Όρος Εβδομάδας'], wtLvl_month: ['Monthly Average', 'Μέσος Όρος Μήνα'],
});
Object.assign(S, {   // Refinements #7: Strength by Muscle rows with a trend line (Progress)
  sbmNoData: ['Not Enough Data Yet', 'Δεν Υπάρχουν Ακόμα Αρκετά Δεδομένα'], sbmSince: ['Since Your First Workout', 'Από Την Πρώτη Σου Προπόνηση'],
  sbmFrom: ['Since {d}', 'Από {d}'], sbmPerT: ['Strength Period', 'Περίοδος Δύναμης'],
  sbmPer1: ['1M', '1Μ'], sbmPer3: ['3M', '3Μ'], sbmPer6: ['6M', '6Μ'], sbmPer12: ['1Y', '1Ε'], sbmPer0: ['All', 'Όλα'], sbmNeed2: ['Log this exercise in 2 workouts in this period to see your change, or pick a longer period.', 'Κατέγραψε αυτή την άσκηση σε 2 προπονήσεις σε αυτή την περίοδο για να δεις την αλλαγή σου, ή διάλεξε μεγαλύτερη περίοδο.'],
  sbmPerL1: ['Last 30 Days', 'Τελευταίες 30 Μέρες'], sbmPerL3: ['Last 3 Months', 'Τελευταίοι 3 Μήνες'], sbmPerL6: ['Last 6 Months', 'Τελευταίοι 6 Μήνες'], sbmPerL12: ['Last Year', 'Τελευταίος Χρόνος'], sbmPerL0: ['All Time', 'Από Την Αρχή'],
  sbmFeeds: ['Exercises In This Line', 'Ασκήσεις Σε Αυτή Τη Γραμμή'],
  sbmHow: ['Your % change on the exercises where this is the main muscle, compared with yourself, from the start of the period you picked (1M, 3M, 6M, 1Y or All). It resets to 0 at the start of each period. Green is up, red is down, gray is no change yet.',
    'Η % αλλαγή σου στις ασκήσεις όπου αυτός είναι ο κύριος μυς, σε σύγκριση με τον εαυτό σου, από την αρχή της περιόδου που διάλεξες (1Μ, 3Μ, 6Μ, 1Ε ή Όλα). Μηδενίζεται στην αρχή κάθε περιόδου. Πράσινο σημαίνει πάνω, κόκκινο κάτω, γκρι καμία αλλαγή ακόμα.'],
});
Object.assign(S, {   // Refinements #8: the Social Hub leaderboard (one rep max only, friends)
  lbNoneYet: ['No One Rep Maxes Yet', 'Δεν Υπάρχουν Ακόμα Μέγιστα'], lbNoneSub: ['Lift a single with the trophy on, or add a 1RM, and the board starts.', 'Σήκωσε ένα μονό με το τρόπαιο ανοιχτό ή πρόσθεσε ένα 1RM και ο πίνακας ξεκινά.'],
  lbNoFriends: ['Friends join this board once accounts arrive. For now it shows you.', 'Οι φίλοι μπαίνουν εδώ μόλις έρθουν οι λογαριασμοί. Για τώρα δείχνει εσένα.'],
  lbJoin: ['Tick One Rep Max On A Set To Join', 'Σημείωσε Μέγιστη Επανάληψη Σε Ένα Σετ Για Να Μπεις'],
  lbJoinHow: ['Turn on Leaderboard Attempts in Exercise Settings, then pick LB Attempt in the lift\'s tools wheel.', 'Άνοιξε τις Προσπάθειες Κατάταξης στις Ρυθμίσεις Άσκησης και διάλεξε LB Προσπάθεια στον τροχό εργαλείων της άσκησης.'],
});
Object.assign(S, {   // Refinements #8: the Social Hub profile
  pfRankMore: ['Train more lifts to fill the empty slots.', 'Κάνε περισσότερες ασκήσεις για να γεμίσουν τα κενά.'],
});
Object.assign(S, {   // Refinements #8: Workout Done (rank ups, the Gym Coach's recovery line) and the Rank Up screens
  rfxNext: ['Next', 'Επόμενο'], smRankUp1: ['Rank Up', 'Άνοδος Κατάταξης'], smRankUps: ['Rank Ups', 'Άνοδοι Κατάταξης'],
});
Object.assign(S, {   // Refinements #7: Recovery tiles
  recAllReady: ['All Muscles Ready', 'Όλοι Οι Μύες Έτοιμοι'], recHrs: ['h', 'ώρ.'],
});
Object.assign(S, {   // V3 hardening: backups and saved data that could not be read
  backupTooNew: ['This backup is from a newer app version. Update the app first, then import it.', 'Αυτό το αντίγραφο είναι από νεότερη έκδοση της εφαρμογής. Ενημέρωσέ την πρώτα και μετά κάνε εισαγωγή.'],
  dataProblem: ['Some saved data could not be read. It is kept safe and included in your next backup.', 'Κάποια αποθηκευμένα δεδομένα δεν διαβάστηκαν. Φυλάσσονται και μπαίνουν στο επόμενο αντίγραφο ασφαλείας.'],
  timeFmtT: ['Time Format', 'Μορφή Ώρας'], tmSys: ['System Default', 'Προεπιλογή Συστήματος'], tm12: ['12-hour', '12ωρη'], tm24: ['24-hour', '24ωρη'],
  tmNote: ['System Default follows your phone. Saved times never change, only how they are shown.', 'Η προεπιλογή ακολουθεί το κινητό σου. Οι αποθηκευμένες ώρες δεν αλλάζουν, μόνο ο τρόπος εμφάνισης.'],
  importUndone: ['The last import was interrupted, so it was undone. Your data is as it was before.', 'Η τελευταία εισαγωγή διακόπηκε και αναιρέθηκε. Τα δεδομένα σου είναι όπως πριν.'],
});

Object.assign(S, {   // Athlete OS: what the coaches remember (Settings › AI › What AI Knows) and the coach chat toasts
  memT: ['What You Told the Coaches', 'Όσα Είπες στους Coach'],
  memMoved: ['What you told the coaches is now on Database › Athlete Profile, with everything else the app knows about you.', 'Όσα είπες στους coach βρίσκονται τώρα στη Βάση Δεδομένων › Προφίλ Αθλητή, μαζί με όλα όσα ξέρει η εφαρμογή για σένα.'],
  memOpen: ['Open Athlete Profile', 'Άνοιγμα Προφίλ Αθλητή'],
  memSub: ['When you tell a coach something about yourself (a food you avoid, a sore shoulder, when you train), it is kept here so every coach knows. Short-term notes end by themselves. Only you can see them; delete any one.', 'Όταν λες σε έναν coach κάτι για σένα (ένα φαγητό που αποφεύγεις, έναν πονεμένο ώμο, πότε γυμνάζεσαι), κρατιέται εδώ ώστε να το ξέρουν όλοι οι coach. Οι προσωρινές σημειώσεις λήγουν μόνες τους. Τις βλέπεις μόνο εσύ· σβήσε όποια θέλεις.'],
  memNone: ['Nothing yet. Tell a coach something like "I don\'t eat mushrooms" or "my shoulder hurts".', 'Τίποτα ακόμη. Πες σε έναν coach κάτι όπως «δεν τρώω μανιτάρια» ή «με πονάει ο ώμος».'],
  memKeep: ['Kept until you delete it', 'Μένει μέχρι να το σβήσεις'],
  memUntil: ['Until {d}', 'Μέχρι {d}'],
  memDel: ['Delete', 'Διαγραφή'],
  memDeleted: ['Deleted', 'Διαγράφηκε'],
  memCopy: ['Copy as Text', 'Αντιγραφή ως Κείμενο'],
  memCopied: ['Copied', 'Αντιγράφηκε'],
  memSaved: ['Remembered for all coaches', 'Το θυμούνται πλέον όλοι οι coach'],
  memForgot: ['Updated what the coaches remember', 'Ενημερώθηκε τι θυμούνται οι coach'],
  aiBadAnswer: ['The AI answer could not be used. Try again.', 'Η απάντηση του AI δεν ήταν χρήσιμη. Δοκίμασε ξανά.'],
});

Object.assign(S, {   // ==== branch: gym — Gym Coach intelligence (js/gym-intel.js): proposals, quiet hints, answers from your log when the AI is out of reach
  gcAskDeb: ['How Did My Last Workout Go?', 'Πώς Πήγε η Τελευταία Προπόνηση;'],
  gciProposed: ['Proposed', 'Πρόταση'], gciApply: ['Apply', 'Εφαρμογή'], gciNotNow: ['Not Now', 'Όχι Τώρα'],
  gciApplied: ['Applied to this workout', 'Εφαρμόστηκε σε αυτή την προπόνηση'], gciKept: ['Kept as it was', 'Έμεινε όπως ήταν'],
  gciStale: ['The workout changed since, so nothing was applied', 'Η προπόνηση άλλαξε στο μεταξύ, οπότε δεν εφαρμόστηκε τίποτα'],
  gciOpW: ['Sets still to do: {b} kg (now {a})', 'Σετ που απομένουν: {b} kg (τώρα {a})'], gciOpR: ['Sets still to do: {b} reps (now {a})', 'Σετ που απομένουν: {b} επαναλήψεις (τώρα {a})'],
  gciOpW0: ['Sets still to do: {b} kg', 'Σετ που απομένουν: {b} kg'], gciOpR0: ['Sets still to do: {b} reps', 'Σετ που απομένουν: {b} επαναλήψεις'],
  gciOpS: ['Working sets: {b} (now {a})', 'Σετ εργασίας: {b} (τώρα {a})'], gciOpSwap: ['Swap for {n}', 'Αντικατάσταση με {n}'],
  gciOpAfter: ['Add {n} right after it', 'Προσθήκη {n} αμέσως μετά'], gciOpAdd: ['Add {n} to this workout', 'Προσθήκη {n} σε αυτή την προπόνηση'],
  gciNUp: ['That was {r} reps on {n}, more than last time. If it felt solid, {w} kg for the rest could be the right step.', 'Έκανες {r} επαναλήψεις στο {n}, περισσότερες από την προηγούμενη φορά. Αν ένιωσες σίγουρος, τα {w} kg για τα υπόλοιπα σετ μπορεί να είναι το σωστό βήμα.'],
  gciNDrop: ['Your reps on {n} dropped more than usual between sets. A slightly lighter {w} kg for the rest would keep the sets useful. Or stop here, that is fine too.', 'Οι επαναλήψεις στο {n} έπεσαν περισσότερο από το συνηθισμένο ανάμεσα στα σετ. Λίγο ελαφρύτερα, {w} kg, για τα υπόλοιπα θα κρατήσουν τα σετ χρήσιμα. Ή σταμάτα εδώ, είναι κι αυτό εντάξει.'],
  gciNVol: ['{g} already has about {n} hard sets today and there is more planned for it. Worth keeping the rest short if it starts to feel like junk volume.', 'Οι {g} έχουν ήδη περίπου {n} δύσκολα σετ σήμερα και έχεις κι άλλα για αυτούς. Αν αρχίσουν να μοιάζουν άσκοπα, κράτα τα υπόλοιπα σύντομα.'],
  gciOffline: ['I can\'t reach the AI right now, but from your log:', 'Δεν μπορώ να συνδεθώ με το AI αυτή τη στιγμή, αλλά από το ιστορικό σου:'],
  gciLStart: ['first time on {n}, so start around {w} kg × {r} and adjust from there.', 'πρώτη φορά στο {n}, οπότε ξεκίνα γύρω στα {w} kg × {r} και προσάρμοσε από εκεί.'],
  gciLStartN: ['first time on {n}: pick a weight you could do about 15 times with clean form.', 'πρώτη φορά στο {n}: διάλεξε ένα βάρος που θα σήκωνες περίπου 15 φορές σωστά.'],
  gciLBack: ['it has been a while since {n}. Start around {w} kg and build back up.', 'έχει περάσει καιρός από το {n}. Ξεκίνα γύρω στα {w} kg και ανέβα σιγά σιγά.'],
  gciLUp: ['you have been hitting the top of your range on {n}. I\'d try {w} kg next.', 'πιάνεις το πάνω όριο των επαναλήψεων στο {n}. Θα δοκίμαζα {w} kg.'],
  gciLCons: ['stay at {w} kg on {n} and get more of your sets to {r} reps before going up.', 'μείνε στα {w} kg στο {n} και φέρε περισσότερα σετ στις {r} επαναλήψεις πριν ανέβεις.'],
  gciLReps: ['stay at {w} kg on {n} and aim for {r} reps.', 'μείνε στα {w} kg στο {n} και στόχευσε σε {r} επαναλήψεις.'],
  gciLRepeat: ['your last {n} session looks like an off day. Repeat {w} kg before moving on.', 'η τελευταία φορά στο {n} μοιάζει με κακή μέρα. Επανάλαβε τα {w} kg πριν προχωρήσεις.'],
  gciLHold: ['{n} has dipped for a couple of sessions. Hold {w} kg and keep the reps clean.', 'το {n} έπεσε λίγο δύο φορές στη σειρά. Κράτα τα {w} kg και καθαρές επαναλήψεις.'],
  gciLConv: ['your reps on {n} are different this time, so the weight changes too: try about {w} kg for {r} reps.', 'οι επαναλήψεις στο {n} άλλαξαν, οπότε αλλάζουν και τα κιλά: δοκίμασε περίπου {w} kg για {r} επαναλήψεις.'],
  gciLTired: ['{n} comes later than usual today, so those muscles are already tired. Try {w} kg for {r} reps.', 'Το {n} γίνεται πιο αργά από ό,τι συνήθως σήμερα, οπότε αυτοί οι μύες είναι ήδη κουρασμένοι. Δοκίμασε {w} kg για {r} επαναλήψεις.'],
  gciLLight: ['{n} has been below your rep range lately. Try {w} kg and build the reps back up.', 'στο {n} είσαι κάτω από το εύρος επαναλήψεων τελευταία. Δοκίμασε {w} kg και χτίσε ξανά τις επαναλήψεις.'],
  gciLHarder: ['you are at the top of your range on {n}. Add a little weight or a harder version.', 'είσαι στο πάνω όριο στο {n}. Πρόσθεσε λίγο βάρος ή μια πιο δύσκολη παραλλαγή.'],
  gciLNext: ['{n} is next in your plan.', 'επόμενο στο πρόγραμμά σου είναι το {n}.'],
});
Object.assign(S, {   // Food Coach 2.0: plain-words AI errors (every coach), offline answers, corrections and quick answers
  aiErrKey: ['The AI key isn’t working. Check it in Settings › AI.', 'Το κλειδί AI δεν λειτουργεί. Έλεγξέ το στις Ρυθμίσεις › AI.'],
  aiErrLimit: ['The AI limit for this key is used up for now. Try again a little later.', 'Το όριο AI για αυτό το κλειδί εξαντλήθηκε προς το παρόν. Δοκίμασε ξανά λίγο αργότερα.'],
  aiErrOffline: ['No connection right now. Try again when you’re back online.', 'Δεν υπάρχει σύνδεση αυτή τη στιγμή. Δοκίμασε ξανά όταν συνδεθείς.'],
  aiErrBusy: ['The AI is busy right now. Try again in a moment.', 'Το AI είναι απασχολημένο τώρα. Δοκίμασε ξανά σε λίγο.'],
  aiErrOther: ['Something went wrong on the AI side. Try again in a moment.', 'Κάτι πήγε στραβά με το AI. Δοκίμασε ξανά σε λίγο.'],
  aiErrRefused: ['The AI turned this one down. Try asking it another way.', 'Το AI δεν απάντησε σε αυτό. Δοκίμασε να το ρωτήσεις αλλιώς.'],
  logQOffline: ['I can’t reach the AI right now, so I matched what I could from your foods and the built-in list. Check the rows before adding.', 'Δεν μπορώ να φτάσω το AI τώρα, οπότε ταίριαξα ό,τι μπόρεσα από τα τρόφιμά σου και τη λίστα της εφαρμογής. Έλεγξε τις γραμμές πριν τις προσθέσεις.'],
  logQLocalOnly: ['Here’s what I matched from your foods and the built-in list. Check the rows before adding.', 'Να τι ταίριαξα από τα τρόφιμά σου και τη λίστα της εφαρμογής. Έλεγξε τις γραμμές πριν τις προσθέσεις.'],
  logQFixed: ['Got it, here it is with the change.', 'Έγινε, ορίστε η λίστα με την αλλαγή.'],
  logQReplaced: ['Updated Below', 'Ενημερώθηκε Παρακάτω'],
  coachModelT: ['Coach Model', 'Μοντέλο Προπονητή'],
  coachModelSmart: ['Smart', 'Έξυπνο'], coachModelFast: ['Fast', 'Γρήγορο'],
  coachModelSub: ['Fast (recommended): the everyday model, which thinks harder when you ask for a plan or an explanation. Smart: coach chats use the Model for Hard Jobs above (about ten times the cost per message). Works this way with Claude, OpenAI and OpenRouter.', 'Γρήγορο (προτείνεται): το καθημερινό μοντέλο, που σκέφτεται περισσότερο όταν ζητάς πρόγραμμα ή εξήγηση. Έξυπνο: οι συζητήσεις με τον προπονητή χρησιμοποιούν το Μοντέλο για Δύσκολες Δουλειές πιο πάνω (περίπου δεκαπλάσιο κόστος ανά μήνυμα). Ισχύει με Claude, OpenAI και OpenRouter.'],
  logQFixedNew: ['Here’s the corrected list. Add replaces the one you added before.', 'Να η διορθωμένη λίστα. Η Προσθήκη αντικαθιστά αυτήν που πρόσθεσες πριν.'],
  logQPickRows: ['Pick a food for the rows marked Not Found, or remove them, to add the list.', 'Διάλεξε τρόφιμο για τις γραμμές που λένε Δεν βρέθηκε, ή αφαίρεσέ τες, για να προσθέσεις τη λίστα.'],
  logQChecking: ['Checking the label…', 'Ελέγχω την ετικέτα…'],
  logQClose: ['Closest match, not this exact brand', 'Το πιο κοντινό, όχι αυτή η μάρκα ακριβώς'],
  logQStatedOff: ['You said {v} g protein: check the amount or pick your product', 'Είπες {v} γρ πρωτεΐνη: έλεγξε την ποσότητα ή διάλεξε το προϊόν σου'],
  logQProtRaised: ['Protein looked low for this kind of food, so it was raised: weigh it or check the label', 'Η πρωτεΐνη έβγαινε χαμηλή για αυτό το φαγητό, οπότε αυξήθηκε: ζύγισέ το ή έλεγξε την ετικέτα'],
  logQThanks: ['Anytime. Tell me whenever you eat something.', 'Παρακαλώ. Πες μου όποτε φας κάτι.'],
  logQHi: ['Hey! Tell me what you ate, or ask me anything about food.', 'Γεια! Πες μου τι έφαγες ή ρώτα με ό,τι θες για το φαγητό.'],
  logQN_p: ['protein', 'πρωτεΐνη'], logQN_c: ['carbs', 'υδατάνθρακες'], logQN_f: ['fat', 'λιπαρά'],
  logQAnsLast: ['That list comes to {v}.', 'Αυτή η λίστα κάνει {v}.'],
  logQAnsMiss: ['Rows marked Not Found aren’t counted.', 'Οι γραμμές που λένε Δεν βρέθηκε δεν μετράνε.'],
  logQAnsToday: ['Logged so far today: {v}{of}. Only what you’ve logged counts here.', 'Καταγεγραμμένα σήμερα μέχρι τώρα: {v}{of}. Μετράει μόνο ό,τι έχεις καταγράψει.'],
  logQOf: [' of your {t} target', ' από τον στόχο των {t}'],
});

Object.assign(S, {   // ==== Athlete OS · persona: Settings › AI › Coach Personality (js/athlete/persona.js; one setting for Food Coach, Gym Coach and Fridge AI)
});

Object.assign(S, {   // ==== branch: gym — Changes #12 / #13: Stats pins + daily rotation, weekly workout streak, Streak Savers, Consistency Challenge (js/streak.js, js/profile.js)
  stPinsSub: ['Pin up to {m} stats ({n} pinned). The others change every 24 hours.', 'Καρφίτσωσε έως {m} στατιστικά ({n} καρφιτσωμένα). Τα υπόλοιπα αλλάζουν κάθε 24 ώρες.'],
  stPinsFull: ['{n} of {m} pinned. The others change every 24 hours.', '{n} από {m} καρφιτσωμένα. Τα υπόλοιπα αλλάζουν κάθε 24 ώρες.'],
  stPinFull: ['You can pin {n} stats. Replace "{a}" with "{b}"?', 'Μπορείς να καρφιτσώσεις {n} στατιστικά. Να αντικατασταθεί το «{a}» με το «{b}»;'],
  stPinReplace: ['Replace', 'Αντικατάσταση'],
  stt_streak: ['Longest Streak', 'Μεγαλύτερο Σερί'], sts_streak: ['Best weekly streak, in workouts.', 'Το καλύτερο εβδομαδιαίο σερί, σε προπονήσεις.'],
  stkAria: ['Workout Streak: {n}. Streak Freeze: {s}', 'Σερί Προπονήσεων: {n}. Πάγωμα Σερί: {s}'],
  stkStOn: ['Active', 'Ενεργό'], stkStMet: ['Goal Met', 'Στόχος Επετεύχθη'], stkStSaver: ['Freeze Ready', 'Πάγωμα Έτοιμο'], stkStOff: ['Off', 'Ανενεργό'],
  stkStReset: ['Reset', 'Μηδενίστηκε'], stkStMissed: ['Next Week', 'Την Άλλη Εβδομάδα'],
  stkOne: ['One more workout this week keeps your streak alive.', 'Μία ακόμα προπόνηση αυτή την εβδομάδα κρατάει το σερί σου ζωντανό.'],
  stkOneNew: ['One more workout this week reaches your weekly goal.', 'Μία ακόμα προπόνηση αυτή την εβδομάδα και πιάνεις τον εβδομαδιαίο στόχο.'],
  stkLast: ["Today's your last chance to reach your weekly goal and keep your streak.", 'Σήμερα είναι η τελευταία σου ευκαιρία να πιάσεις τον εβδομαδιαίο στόχο και να κρατήσεις το σερί.'],
  stkLastNew: ["Today's your last chance to reach this week's goal.", 'Σήμερα είναι η τελευταία σου ευκαιρία να πιάσεις τον στόχο της εβδομάδας.'],
  stkSaver: ['This week\'s goal is out of reach. Do one workout and your Streak Freeze protects your streak.', 'Ο στόχος της εβδομάδας δεν πιάνεται πια. Κάνε μία προπόνηση και το Πάγωμα Σερί προστατεύει το σερί σου.'],
  stkLost: ['Your streak has reset to 0. It starts again with your workouts next week.', 'Το σερί σου μηδενίστηκε. Ξεκινά ξανά με τις προπονήσεις σου την επόμενη εβδομάδα.'],
  stkMissed: ['This week\'s goal is out of reach. Your streak starts again next week.', 'Ο στόχος αυτής της εβδομάδας δεν πιάνεται πια. Το σερί σου ξεκινά ξανά την επόμενη εβδομάδα.'],
  stkMet: ['Weekly goal reached. Every extra workout this week adds to your streak.', 'Ο εβδομαδιαίος στόχος επετεύχθη. Κάθε επιπλέον προπόνηση αυτή την εβδομάδα προστίθεται στο σερί σου.'],
  stkOff: ['Streaks are off: your planner has only Rest Days, so your streak was reset to 0.', 'Το σερί είναι ανενεργό: ο πλάνος σου έχει μόνο Ημέρες Ξεκούρασης, οπότε το σερί σου μηδενίστηκε.'],
  stkOffNext: ['Streaks are off this week and your streak was reset to 0. A new streak starts on Monday with your planner\'s Gym Days.', 'Το σερί είναι ανενεργό αυτή την εβδομάδα και μηδενίστηκε. Νέο σερί ξεκινά τη Δευτέρα με τις Ημέρες Γυμναστηρίου του πλάνου σου.'],
  stkOn: ['{n} more workouts this week, {d} days left.', '{n} ακόμα προπονήσεις αυτή την εβδομάδα, απομένουν {d} μέρες.'],
  stkSavedT: ['Your Streak Freeze protected your streak last week.', 'Το Πάγωμα Σερί προστάτεψε το σερί σου την προηγούμενη εβδομάδα.'],
  stkMore: ['Details', 'Λεπτομέρειες'],
  stkWeek: ['This Week', 'Αυτή την Εβδομάδα'], stkWeekOf: ['{d} of {t} workouts', '{d} από {t} προπονήσεις'],
  stkWeekNeed: ['{n} to go · {d} days left', 'Απομένουν {n} · {d} μέρες ακόμα'], stkWeekNeed1: ['{n} to go · last day', 'Απομένουν {n} · τελευταία μέρα'], stkWeekDone: ['Goal reached', 'Ο στόχος επετεύχθη'],
  stkWeekNext: ['From Monday: {n} a week', 'Από Δευτέρα: {n} την εβδομάδα'],
  stkSavers: ['Streak Freeze', 'Πάγωμα Σερί'], stkSaverN: ['{n} of 1 held', '{n} από 1'],
  stkSaverKeep: ['it never expires', 'δεν λήγει ποτέ'],
  stkBest: ['Personal Best', 'Προσωπικό Ρεκόρ'],
  stkSaverEarn: ['train {n} days in one week to earn one', 'προπονήσου {n} μέρες σε μία εβδομάδα για να κερδίσεις ένα'],
  stkHow: ['How Streaks Work', 'Πώς Λειτουργεί το Σερί'],
  stkHow1: ['Your weekly planner sets the goal: one workout for every Gym Day.', 'Ο εβδομαδιαίος πλάνος ορίζει τον στόχο: μία προπόνηση για κάθε Ημέρα Γυμναστηρίου.'],
  stkHow2: ['Train on any days you like, Monday to Sunday. Which days does not matter.', 'Προπονήσου όποιες μέρες θέλεις, Δευτέρα έως Κυριακή. Δεν έχει σημασία ποιες.'],
  stkHow3: ['Only one finished workout per day counts.', 'Μετράει μόνο μία ολοκληρωμένη προπόνηση τη μέρα.'],
  stkHow4: ['Every training day adds 1 to your streak as soon as you finish the workout.', 'Κάθε μέρα προπόνησης προσθέτει 1 στο σερί σου μόλις τελειώσεις την προπόνηση.'],
  stkHow5: ['Reach the weekly goal and your streak keeps going. Miss it and your streak resets to 0.', 'Πιάσε τον εβδομαδιαίο στόχο και το σερί συνεχίζει. Αν τον χάσεις, το σερί μηδενίζεται.'],
  stkHow6: ['Miss the goal with at least one workout done and your Streak Freeze protects the week by itself, at the end of the week or as soon as the goal is out of reach. Workouts after that still count.', 'Αν χάσεις τον στόχο αλλά έχεις κάνει τουλάχιστον μία προπόνηση, το Πάγωμα Σερί προστατεύει αυτόματα την εβδομάδα, στο τέλος της ή μόλις ο στόχος δεν πιάνεται πια. Οι προπονήσεις μετά από αυτό μετράνε κανονικά.'],
  stkHow7: ['A week with no workout always resets the streak. Your Streak Freeze is kept for later.', 'Μια εβδομάδα χωρίς προπόνηση μηδενίζει πάντα το σερί. Το Πάγωμα Σερί σου μένει για αργότερα.'],
  stkHow8: ['You start with one Streak Freeze and can hold one at a time. Train 5 days in one week to earn a new one. It never expires.', 'Ξεκινάς με ένα Πάγωμα Σερί και μπορείς να έχεις ένα τη φορά. Προπονήσου 5 μέρες σε μία εβδομάδα για να κερδίσεις νέο. Δεν λήγει ποτέ.'],
  stkHow9: ['A planner with only Rest Days turns streaks off and resets your streak to 0. A new streak starts on the Monday after you plan Gym Days again.', 'Ένας πλάνος μόνο με Ημέρες Ξεκούρασης απενεργοποιεί το σερί και το μηδενίζει. Νέο σερί ξεκινά τη Δευτέρα αφού ξαναβάλεις Ημέρες Γυμναστηρίου.'],
  stkHow10: ['Other planner changes count from the next Monday.', 'Οι άλλες αλλαγές στον πλάνο ισχύουν από την επόμενη Δευτέρα.'],
  stkIntro: ['Your streak now grows with every workout. Tap the flame to see how it works.', 'Το σερί σου μεγαλώνει πλέον με κάθε προπόνηση. Πάτα τη φλόγα για να δεις πώς λειτουργεί.'],
  stkIntroBtn: ['See How', 'Δες Πώς'],
  stkPlanNext: ["Saved. This week's goal stays at {n} workouts; your new goal of {m} starts Monday.", 'Αποθηκεύτηκε. Ο στόχος αυτής της εβδομάδας μένει {n} προπονήσεις· ο νέος στόχος των {m} ξεκινά τη Δευτέρα.'],
  stkPlanOff: ['Saved. Only Rest Days: your streak is reset to 0 and turned off until you plan Gym Days again.', 'Αποθηκεύτηκε. Μόνο Ημέρες Ξεκούρασης: το σερί σου μηδενίστηκε και απενεργοποιήθηκε μέχρι να ξαναβάλεις Ημέρες Γυμναστηρίου.'],
  stkPlanOn: ['Saved. A new streak starts Monday with a goal of {m} workouts a week.', 'Αποθηκεύτηκε. Νέο σερί ξεκινά τη Δευτέρα με στόχο {m} προπονήσεις την εβδομάδα.'],
  stkCOne: ['1 more workout keeps your streak.', '1 ακόμα προπόνηση κρατάει το σερί.'], stkCLast: ['Last chance today for your streak.', 'Σήμερα η τελευταία ευκαιρία για το σερί.'],
  stkCSaver: ['One workout and your Streak Freeze covers this week.', 'Μία προπόνηση και το Πάγωμα Σερί καλύπτει αυτή την εβδομάδα.'], stkCLost: ['Streak reset. A new one starts next week.', 'Το σερί μηδενίστηκε. Νέο ξεκινά την άλλη εβδομάδα.'],
  stkStSaved: ['Protected', 'Προστατεύεται'], stkCSaved: ['Your Streak Freeze is protecting this week.', 'Το Πάγωμα Σερί προστατεύει αυτή την εβδομάδα.'],
  stkSavedNow: ['Your Streak Freeze is protecting this week. Every workout still adds to your streak.', 'Το Πάγωμα Σερί προστατεύει αυτή την εβδομάδα. Κάθε προπόνηση προστίθεται κανονικά στο σερί σου.'],
  stkUsedT: ['Your Streak Freeze is now protecting this week. Keep training: every workout still counts.', 'Το Πάγωμα Σερί προστατεύει τώρα αυτή την εβδομάδα. Συνέχισε: κάθε προπόνηση μετράει κανονικά.'],
  stkEarnT: ['Five training days this week: you earned a Streak Freeze.', 'Πέντε μέρες προπόνησης αυτή την εβδομάδα: κέρδισες ένα Πάγωμα Σερί.'],
  stkOffT: ['Only Rest Days planned: your streak is reset to 0 and turned off.', 'Μόνο Ημέρες Ξεκούρασης: το σερί σου μηδενίστηκε και απενεργοποιήθηκε.'],
  wpSkipA: ['Skipped', 'Παραλείφθηκε'], wpDoneA: ['Trained', 'Έγινε προπόνηση'],
  stkSkipLast: ["Today is your last chance to reach this week's goal. Skip anyway?", 'Σήμερα είναι η τελευταία ευκαιρία για τον στόχο της εβδομάδας. Παράλειψη ούτως ή άλλως;'],
});

// RECOVERY+ (the Recovery page, its tiles, insight and Advanced details; Today's line; the live workout's sore-muscle bubble)
Object.assign(S, {
  hubRec: ['RECOVERY+', 'RECOVERY+'],
  recFigAria: ['Recovery body map. Muscles still recovering: {m}.', 'Χάρτης αποκατάστασης. Μύες που ακόμα αναρρώνουν: {m}.'],
  recNoneShort: ['none', 'κανένας'],
  recNextT: ['Next Workout', 'Επόμενη Προπόνηση'], recNoPlanT: ['No Workout Planned', 'Καμία Προγραμματισμένη Προπόνηση'],
  recDayToday: ['Today', 'Σήμερα'], recDayTomorrow: ['Tomorrow', 'Αύριο'],
  recAsProceed: ['The muscles this workout uses look ready. Train as planned.', 'Οι μύες που δουλεύει αυτή η προπόνηση φαίνονται έτοιμοι. Προπονήσου όπως το σχεδίασες.'],
  recAsMonitor: ['{m} may still be a little tired. Train as planned and see how those sets feel.', '{m}: ίσως ακόμα λίγο κουρασμένοι. Προπονήσου κανονικά και δες πώς νιώθεις σε αυτά τα σετ.'],
  recAsReduce: ['{m} may still be recovering. You can train as planned, or do fewer hard sets for them if they feel unusually heavy.', '{m}: ίσως ακόμα αναρρώνουν. Μπορείς να προπονηθείς κανονικά ή να κάνεις λιγότερα δύσκολα σετ γι’ αυτούς αν νιώθεις ασυνήθιστα βαριά.'],
  recAsAlt: ['{m} likely need more rest. Consider a different exercise or lighter sets for them today. Your call.', '{m}: μάλλον θέλουν κι άλλη ξεκούραση. Σκέψου άλλη άσκηση ή πιο ελαφριά σετ γι’ αυτούς σήμερα. Εσύ αποφασίζεις.'],
  recAsRest: ['Most of this workout uses muscles that likely need more rest ({m}). An extra rest day or a lighter session are options. Your call.', 'Το μεγαλύτερο μέρος αυτής της προπόνησης δουλεύει μύες που μάλλον θέλουν ξεκούραση ({m}). Μια μέρα ξεκούρασης ακόμα ή πιο ελαφριά προπόνηση είναι επιλογές. Εσύ αποφασίζεις.'],
  recAsListFat: ['This workout has no exercise list. Still recovering: {m}.', 'Αυτή η προπόνηση δεν έχει λίστα ασκήσεων. Ακόμα αναρρώνουν: {m}.'],
  recAsListOk: ['This workout has no exercise list. Your logged muscles look ready.', 'Αυτή η προπόνηση δεν έχει λίστα ασκήσεων. Οι μύες από τις προπονήσεις σου φαίνονται έτοιμοι.'],
  recAsNoHistory: ['Recovery estimates will appear as you log workouts.', 'Οι εκτιμήσεις αποκατάστασης θα εμφανιστούν όσο καταγράφεις προπονήσεις.'],
  recLimited: ['Based on limited workout history.', 'Με βάση λίγες καταγεγραμμένες προπονήσεις.'],
  recSumRec: ['Still recovering: {m}.', 'Ακόμα αναρρώνουν: {m}.'], recSumReady: ['Every muscle from your logged workouts looks ready.', 'Όλοι οι μύες από τις προπονήσεις σου φαίνονται έτοιμοι.'],
  recStale: ['No workouts logged in the last 3 weeks, so RECOVERY+ can’t be sure.', 'Καμία προπόνηση τις τελευταίες 3 εβδομάδες, οπότε το RECOVERY+ δεν μπορεί να είναι σίγουρο.'],
  recAdvice: ['Suggestions only. Nothing in your plan changes.', 'Μόνο προτάσεις. Τίποτα στο πρόγραμμά σου δεν αλλάζει.'],
  recUnknown: ['Unknown', 'Άγνωστο'], recUnknownKey: ['Grey = no workout data yet', 'Γκρι = δεν υπάρχουν ακόμα δεδομένα'],
  recWatchT: ['Muscles To Watch', 'Μύες Που Θέλουν Προσοχή'], recInsightT: ['RECOVERY+ Insight', 'Συμβουλή RECOVERY+'],
  recDetailsT: ['Details', 'Λεπτομέρειες'], recContextT: ['Recovery+', 'Recovery+'],
  recHint2: ['Colours and hours come from your logged sets and how long ago you did them. Estimates, not medical advice.', 'Τα χρώματα και οι ώρες βγαίνουν από τα σετ που κατέγραψες και πόσο παλιά τα έκανες. Εκτιμήσεις, όχι ιατρική συμβουλή.'],
  recCLow: ['Low', 'Χαμηλή'], recCMod: ['Moderate', 'Μέτρια'], recCHigh: ['High', 'Υψηλή'],
  recDSets: ['{n} hard sets this week', '{n} δύσκολα σετ αυτή την εβδομάδα'],
  recDEx: ['From: {e}', 'Από: {e}'],
  recDRir: ['Reps in reserve logged on {a} of {b} sets', 'Επαναλήψεις σε απόθεμα σε {a} από {b} σετ'],
  recDRirNone: ['No reps in reserve logged, so normal effort is assumed', 'Δεν καταγράφηκαν επαναλήψεις σε απόθεμα, οπότε θεωρείται κανονική προσπάθεια'],
  recDFail: ['{n} sets to failure', '{n} σετ μέχρι αποτυχία'], recDDrop: ['{n} drop sets', '{n} drop sets'],
  recDRange: ['Ready in about {a} to {b} h', 'Έτοιμοι σε περίπου {a} έως {b} ώρες'], recDConf: ['Confidence: {c}', 'Βεβαιότητα: {c}'],
  recDTrend: ['{e}: strength {s} over the last 4 weeks', '{e}: δύναμη {s} τις τελευταίες 4 εβδομάδες'],
  recDTrendNone: ['Not enough repeat workouts for a strength trend yet', 'Δεν υπάρχουν ακόμα αρκετές επαναλήψεις για τάση δύναμης'],
  recDUnmapped: ['A custom exercise without muscles was left out', 'Μια δική σου άσκηση χωρίς μύες δεν μετρήθηκε'],
  recPersFast: ['Adjusted to your history: you tend to recover a bit faster', 'Προσαρμοσμένο στο ιστορικό σου: συνήθως αναρρώνεις λίγο πιο γρήγορα'],
  recPersSlow: ['Adjusted to your history: you tend to need a bit longer', 'Προσαρμοσμένο στο ιστορικό σου: συνήθως χρειάζεσαι λίγο περισσότερο'],
  recWhyRow: ['{m}: about {h} h to ready, main mover in {n} planned exercises.', '{m}: περίπου {h} ώρες ως έτοιμοι, κύριος μυς σε {n} προγραμματισμένες ασκήσεις.'],
  recWhyNone: ['The planned exercises’ muscles look ready.', 'Οι μύες των προγραμματισμένων ασκήσεων φαίνονται έτοιμοι.'],
  recWhyNoPlan: ['No planned workout to compare with.', 'Δεν υπάρχει προγραμματισμένη προπόνηση για σύγκριση.'],
  recCtxWhy: ['Why This Suggestion', 'Γιατί Αυτή Η Πρόταση'], recCtxSleep: ['Sleep', 'Ύπνος'], recCtxFood: ['Food', 'Φαγητό'], recCtxData: ['Data', 'Δεδομένα'],
  recCtxRule: ['Sleep, food and your goal never change muscle colours or hours.', 'Ο ύπνος, το φαγητό και ο στόχος σου δεν αλλάζουν ποτέ τα χρώματα ή τις ώρες των μυών.'],
  recDataN: ['{n} workouts logged, last on {d}.', '{n} καταγεγραμμένες προπονήσεις, η τελευταία στις {d}.'],
  recOff: ['Not used (switched off below).', 'Δεν χρησιμοποιείται (κλειστό παρακάτω).'],
  recSleepNone: ['No sleep is filled in, so nothing is assumed.', 'Δεν έχει συμπληρωθεί ύπνος, οπότε δεν υποθέτουμε τίποτα.'],
  recSleepOk: ['Recent sleep looks usual ({h} h on average).', 'Ο πρόσφατος ύπνος φαίνεται συνηθισμένος ({h} ώρες κατά μέσο όρο).'],
  recSleepShort: ['Recent nights were shorter than usual ({h} h on average).', 'Οι τελευταίες νύχτες ήταν πιο σύντομες από ό,τι συνήθως ({h} ώρες κατά μέσο όρο).'],
  recSleepSingle: ['Last night was short ({h} h). One night is only a small signal.', 'Χθες κοιμήθηκες λίγο ({h} ώρες). Μία νύχτα είναι μόνο μικρή ένδειξη.'],
  recFoodUnknown: ['Not enough finished food days to judge. Missing logs never count as not eating.', 'Δεν υπάρχουν αρκετές ολοκληρωμένες μέρες φαγητού για κρίση. Ό,τι λείπει δεν μετράει ποτέ ως νηστεία.'],
  recFoodProteinOk: ['Logged protein reached your target on most logged days.', 'Η καταγεγραμμένη πρωτεΐνη έφτασε τον στόχο σου τις περισσότερες μέρες.'],
  recFoodProteinGap: ['Logged protein was below your target on most finished days.', 'Η καταγεγραμμένη πρωτεΐνη ήταν κάτω από τον στόχο σου τις περισσότερες ολοκληρωμένες μέρες.'],
  recFoodCov: ['Food logged on {a} of the last {w} days; {b} marked as finished.', 'Φαγητό καταγράφηκε {a} από τις τελευταίες {w} μέρες· {b} σημειώθηκαν ολοκληρωμένες.'],
  recSince: ['since {d}', 'από {d}'],
  recEnergyOk: ['Calories on finished days match your target.', 'Οι θερμίδες στις ολοκληρωμένες μέρες ταιριάζουν με τον στόχο σου.'],
  recEnergyLow: ['Calories on finished days were below your target.', 'Οι θερμίδες στις ολοκληρωμένες μέρες ήταν κάτω από τον στόχο σου.'],
  recEnergyHigh: ['Calories on finished days were above your target.', 'Οι θερμίδες στις ολοκληρωμένες μέρες ήταν πάνω από τον στόχο σου.'],
  recEnergyUnknown: ['Calories vs target: unknown, as no day is marked finished.', 'Θερμίδες σε σχέση με τον στόχο: άγνωστο, καμία μέρα δεν είναι σημειωμένη ολοκληρωμένη.'],
  recUseFood: ['Use Food Data', 'Χρήση Δεδομένων Φαγητού'], recUseSleep: ['Use Sleep Data', 'Χρήση Δεδομένων Ύπνου'],
  recI_sleep_short: ['Your recent sleep has been shorter than usual. Hard sets may feel tougher today; adjust effort if needed.', 'Τελευταία κοιμάσαι λιγότερο από ό,τι συνήθως. Τα δύσκολα σετ ίσως φανούν πιο βαριά σήμερα· προσάρμοσε την προσπάθεια αν χρειαστεί.'],
  recI_cut_energy_low: ['You’re cutting, and on your finished food days you ate well below even your cut target. If training feels flat, Coach can help.', 'Κάνεις γράμμωση και στις ολοκληρωμένες μέρες έφαγες αρκετά κάτω ακόμα και από τον στόχο σου. Αν η προπόνηση δεν πάει καλά, ο Food Coach μπορεί να βοηθήσει.'],
  recI_energy_low: ['On your finished food days, calories were well below your target. If training feels flat, Coach can help.', 'Στις ολοκληρωμένες μέρες οι θερμίδες ήταν αρκετά κάτω από τον στόχο σου. Αν η προπόνηση δεν πάει καλά, ο Food Coach μπορεί να βοηθήσει.'],
  recI_protein_gap: ['Your recorded protein has been below your target on several finished days. Consistency may help your training.', 'Η καταγεγραμμένη πρωτεΐνη ήταν κάτω από τον στόχο σου σε αρκετές ολοκληρωμένες μέρες. Η σταθερότητα βοηθά την προπόνηση.'],
  recI_bulk_low: ['Your finished food days are below your gaining target. That could make muscle growth harder over time.', 'Οι ολοκληρωμένες μέρες σου είναι κάτω από τον στόχο όγκου. Αυτό μπορεί να δυσκολέψει την αύξηση μυών με τον καιρό.'],
  recI_carbs_turnaround: ['Big session recently and another one soon: some extra carbs before then may help you train well. Optional.', 'Μεγάλη προπόνηση πρόσφατα και άλλη σύντομα: λίγοι παραπάνω υδατάνθρακες ως τότε ίσως βοηθήσουν. Προαιρετικό.'],
  recI_cut_ok: ['You’re cutting, so eating below maintenance is expected. Your protein looks on track; no recovery change is needed based on food alone.', 'Κάνεις γράμμωση, οπότε τρως λιγότερο από τη συντήρηση. Η πρωτεΐνη σου είναι εντάξει· δεν χρειάζεται αλλαγή μόνο λόγω φαγητού.'],
  recI_recomp_ok: ['Your logged protein has been consistent. Nothing in your food suggests changing today’s workout.', 'Η καταγεγραμμένη πρωτεΐνη σου είναι σταθερή. Τίποτα στο φαγητό σου δεν δείχνει αλλαγή στη σημερινή προπόνηση.'],
  recWarnNext: ['Tomorrow: {w} at {t}. {m} may still be recovering. Train as planned, or go lighter on those sets.', 'Αύριο: {w} στις {t}. {m}: ίσως ακόμα αναρρώνουν. Προπονήσου κανονικά ή πιο ελαφριά σε αυτά τα σετ.'],
  soreBub2: ['{m} may still be recovering', '{m}: ίσως ακόμα αναρρώνουν'],
  // 2026-12 redesign: summary card, muscle cards, the "?" window, the empty page
  recHelpT: ['How RECOVERY+ Works', 'Πώς Λειτουργεί Το RECOVERY+'],
  recHeroOver: ['Today · {d} · {n} of {t} Ready', 'Σήμερα · {d} · {n} από {t} Έτοιμοι'],
  recRingAria: ['{n} of {t} muscle groups ready', '{n} από {t} μυϊκές ομάδες έτοιμες'],
  recHeroLow1: ['{m} needs rest.', '{m}: θέλει ξεκούραση.'], recHeroLowN: ['{m} need rest.', '{m}: θέλουν ξεκούραση.'],
  recHeroMid1: ['{m} is recovering.', '{m}: αναρρώνει.'], recHeroMidN: ['{m} are recovering.', '{m}: αναρρώνουν.'],
  recHeroRest: ['The rest is ready.', 'Οι υπόλοιποι είναι έτοιμοι.'], recHeroAll: ['Every muscle is ready.', 'Όλοι οι μύες είναι έτοιμοι.'],
  recHeroAllKnown: ['Every muscle you trained is ready.', 'Όλοι οι μύες που δούλεψες είναι έτοιμοι.'],
  recAnd: [' and ', ' και '],
  recGoGood: ['Good To Go', 'Έτοιμος'], recGoLight: ['Go Lighter', 'Πιο Ελαφριά'], recGoOther: ['Pick Other Muscles', 'Άλλοι Μύες'],
  recTapHint: ['Tap a muscle to see its details', 'Πάτα έναν μυ για λεπτομέρειες'],
  recRegUpper: ['Upper Body', 'Πάνω Σώμα'], recRegCore: ['Midsection', 'Κορμός'], recRegLegs: ['Legs', 'Πόδια'],
  recReadyAt: ['Ready {d} {p}', 'Έτοιμο: {d} {p}'], recTonight: ['Ready Tonight', 'Έτοιμο: Απόψε'],
  recPartMorning: ['Morning', 'Πρωί'], recPartAfternoon: ['Afternoon', 'Απόγευμα'], recPartEvening: ['Evening', 'Βράδυ'], recPartNight: ['Night', 'Νύχτα'],
  recInH: ['in about {n} h', 'σε περίπου {n} ώρες'], recIn1D: ['in about a day', 'σε περίπου μία μέρα'], recInD: ['in about {n} days', 'σε περίπου {n} μέρες'],
  recPctAria: ['{n}% recovered', '{n}% αποκατάσταση'],
  recHeadsT: ['Muscle Heads', 'Κεφαλές Μυός'], recMuscleT: ['Muscle', 'Μυς'], recSingle: ['Single muscle', 'Ένας μυς'],
  recHeadsLow: ['{a} of {b} need rest', '{a} από {b} θέλουν ξεκούραση'], recHeadsMid: ['{a} of {b} recovering', '{a} από {b} αναρρώνουν'],
  recLeftH: ['about {n} h left', 'περίπου {n} ώρες ακόμα'], recGoodTrain: ['Good to train', 'Έτοιμο για προπόνηση'],
  recNotTrained: ['Not trained in the last week', 'Χωρίς προπόνηση την τελευταία εβδομάδα'],
  recAgoNow: ['just now', 'μόλις τώρα'], recAgoH: ['{n} h ago', 'πριν {n} ώρες'], recAgoD1: ['yesterday', 'χθες'], recAgoD: ['{n} days ago', 'πριν {n} μέρες'],
  recAgoSD1: ['1 day', '1 μέρα'], recAgoSD: ['{n} days', '{n} μέρες'],
  recStSets: ['Hard Sets', 'Δύσκολα Σετ'], recStWin: ['Ready Window', 'Παράθυρο Ετοιμότητας'], recStLast: ['Last Trained', 'Τελευταία Προπόνηση'],
  recFrom: ['From {e}.', 'Από: {e}.'],
  recSureT: ['How Sure: {c}', 'Βεβαιότητα: {c}'],
  recSureTx: ['Applies to every muscle on the page. More repeat workouts will sharpen these estimates.', 'Ισχύει για όλους τους μύες της σελίδας. Περισσότερες επαναλαμβανόμενες προπονήσεις θα κάνουν τις εκτιμήσεις πιο ακριβείς.'],
  recLookedT: ['What It Looked At', 'Τι Εξέτασε'],
  recFoot: ['Estimates from your logged sets, not medical advice.', 'Εκτιμήσεις από τα σετ που κατέγραψες, όχι ιατρική συμβουλή.'],
  recNoData: ['No Data', 'Χωρίς Δεδομένα'], recEmptyT: ['No Recovery Data Yet', 'Δεν Υπάρχουν Ακόμα Δεδομένα'],
  recEmptyTx: ['Log your first workout and your muscles light up here.', 'Κατέγραψε την πρώτη σου προπόνηση και οι μύες σου θα φωτιστούν εδώ.'],
  recStartW: ['Start A Workout', 'Έναρξη Προπόνησης'], recGreyKey: ['Grey = No Workout Data Yet', 'Γκρι = Χωρίς Δεδομένα Ακόμα'],
});

Object.assign(S, {   // ==== Exercise Picker V27 (js/expick.js) + Create Custom Exercise (js/excreate.js, js/excustom.js). Titles and buttons in Title Case, help in sentence case
  pkTitle: ['Add Exercise', 'Προσθήκη Άσκησης'], pkReset: ['Reset Filters', 'Επαναφορά Φίλτρων'], pkRegionL: ['Body Region', 'Περιοχή Σώματος'],
  pkUp: ['Upper', 'Πάνω'], pkLow: ['Lower', 'Κάτω'], allMuscles: ['All Muscles', 'Όλοι οι Μύες'], pkAbd: ['Abductors', 'Απαγωγοί'], pkOther: ['Other', 'Άλλο'],
  pkChoose: ['Choose Muscle', 'Επίλεξε Μυ'], pkChooseArea: ['Choose Area', 'Επίλεξε Περιοχή'], pkChooseEq: ['Choose Equipment', 'Επίλεξε Εξοπλισμό'],
  pkEqGo: ['Equipment', 'Εξοπλισμός'], pkOptional: ['Optional', 'Προαιρετικό'], pkPrev: ['Previous Filter', 'Προηγούμενο Φίλτρο'],
  pkExercises: ['Exercises', 'Ασκήσεις'], pkSearchRes: ['Search Results', 'Αποτελέσματα'], pkByMuscle: ['Exercises By Muscle', 'Ασκήσεις Ανά Μυ'],
  pkCount: ['{n} Exercises', '{n} Ασκήσεις'], pkCount1: ['1 Exercise', '1 Άσκηση'],
  pkBest: ['Best Match First', 'Καλύτερη Αντιστοιχία Πρώτα'], pkHigh: ['Highest Usage First', 'Μεγαλύτερη Χρήση Πρώτα'], pkUsageFirst: ['Muscle Usage First', 'Χρήση Μυός Πρώτα'],
  pkMostSets: ['Most Logged Sets First', 'Περισσότερα Σετ Πρώτα'], pkDiscover: ['Discover Exercises', 'Ανακάλυψε Ασκήσεις'],
  pkCustom: ['Custom', 'Δική σου'], pkCustomL: ['Custom exercise', 'Δική σου άσκηση'], pkInfoL: ['Details of {n}', 'Λεπτομέρειες: {n}'], pkAddL: ['Add {n}', 'Προσθήκη: {n}'],
  pkNoMatch: ['No Matching Exercises', 'Καμία Άσκηση Δεν Ταιριάζει'], pkNoMatchSub: ['Try another muscle, equipment type, or search.', 'Δοκίμασε άλλο μυ, εξοπλισμό ή αναζήτηση.'],
  pkMore: ['Show More · {n} Remaining', 'Περισσότερες · {n} Ακόμα'],
  pkCreate: ['Create Custom Exercise', 'Δημιουργία Δικής σου Άσκησης'], pkCreateSub: ['Not in the library? Create your own.', 'Δεν υπάρχει στη λίστα; Φτιάξε τη δική σου.'],
  pkSel1: ['1 Selected', '1 Επιλεγμένη'], pkSelN: ['{n} Selected', '{n} Επιλεγμένες'], pkSelAdd: ['Add ({n})', 'Προσθήκη ({n})'], pkSelCancel: ['Cancel Selection', 'Ακύρωση Επιλογής'],
  pkHold: ['Hold an Exercise to Select Several', 'Κράτα Πατημένη μια Άσκηση για Πολλές Μαζί'], tpKgNote: ['Weights are added when you do this exercise in a workout.', 'Τα κιλά μπαίνουν όταν κάνεις την άσκηση σε προπόνηση.'], pkHave: ['Already In This Workout', 'Υπάρχει Ήδη στην Προπόνηση'],
  pkSearchPh: ['Search Exercises…', 'Αναζήτηση Ασκήσεων…'], pkClear: ['Clear Search', 'Καθαρισμός Αναζήτησης'],
  cxLib: ['Exercise Library', 'Βιβλιοθήκη Ασκήσεων'], cxImportL: ['Import Exercise QR', 'Εισαγωγή Άσκησης από QR'],
  cxName: ['Exercise Name', 'Όνομα Άσκησης'], cxRequired: ['Required', 'Υποχρεωτικό'], cxNamePh: ['e.g. Single-Arm Cable Press', 'π.χ. Πιέσεις Καλωδίου Με Ένα Χέρι'],
  cxMusT: ['Muscles Used', 'Μύες που Δουλεύουν'], cxMusSub: ['Select on map or below', 'Επίλεξε στον χάρτη ή από κάτω'],
  cxZoomIn: ['Zoom In', 'Μεγέθυνση'], cxZoomOut: ['Zoom Out', 'Σμίκρυνση'], cxReset: ['Reset', 'Επαναφορά'],
  cxMapHint: ['Tap a muscle · Hold for multiple · Pinch to zoom', 'Πάτα έναν μυ · Κράτα για πολλούς · Τσίμπημα για ζουμ'],
  cxMapTap: ['Tap a muscle to select', 'Πάτα έναν μυ για επιλογή'], cxMapMany: ['Tap the map to add muscles', 'Πάτα στον χάρτη για να προσθέσεις μυς'],
  cxChooseMany: ['Choose Muscles', 'Επίλεξε Μυς'], cxChooseHead: ['Choose {n} Head', 'Επίλεξε Κεφαλή: {n}'], cxComplete: ['Selection Complete', 'Η Επιλογή Ολοκληρώθηκε'],
  cxHoldMany: ['Hold for multiple', 'Κράτα για πολλά'], cxTapToggle: ['Tap to add or remove', 'Πάτα για προσθήκη ή αφαίρεση'],
  cxMus1: ['1 muscle selected', '1 μυς επιλεγμένος'], cxMusN: ['{n} muscles selected', '{n} μύες επιλεγμένοι'],
  cxHead1: ['1 head selected', '1 κεφαλή επιλεγμένη'], cxHeadN: ['{n} heads selected', '{n} κεφαλές επιλεγμένες'], cxAllHeads: ['All heads', 'Όλες οι κεφαλές'],
  cxSingle: ['Single mode', 'Ένα τη φορά'], cxOf: ['{i} of {n}', '{i} από {n}'], cxOfL: ['Muscle {i} of {n}', 'Μυς {i} από {n}'],
  cxChMus: ['Change Muscle', 'Αλλαγή Μυός'], cxChHead: ['Change Head', 'Αλλαγή Κεφαλής'], cxChEq: ['Change Equipment', 'Αλλαγή Εξοπλισμού'],
  cxNoMus: ['No muscles selected', 'Δεν επιλέχθηκαν μύες'], cxPrimary: ['Primary', 'Κύριος'], cxSecondary: ['Secondary', 'Δευτερεύων'],
  cxMakePri: ['Make {n} the primary muscle', 'Κάνε τον μυ {n} κύριο'], cxRemove: ['Remove {n}', 'Αφαίρεση: {n}'],
  cxMoveT: ['Movement Options', 'Επιλογές Κίνησης'], cxUniT: ['Track Each Side', 'Κάθε Πλευρά Χωριστά'], cxUniSub: ['Log left and right separately', 'Καταγραφή αριστερά και δεξιά χωριστά'],
  cxIntelT: ['Exercise Intelligence', 'Έξυπνες Λειτουργίες'], cxAuto: ['Automatic', 'Αυτόματα'],
  cxNoRank: ['Ranking Unavailable', 'Χωρίς Κατάταξη'], cxNoRankSub: ['Custom exercises aren’t ranked.', 'Οι δικές σου ασκήσεις δεν κατατάσσονται.'],
  cxRecT: ['RECOVERY+ · Provisional', 'RECOVERY+ · Προσωρινή'], cxRecSub: ['Conservative estimates from selected muscles and logged sets. Unknown stays unknown.', 'Συντηρητική εκτίμηση από τους μυς που διάλεξες και τα σετ σου. Ό,τι δεν είναι γνωστό μένει άγνωστο.'],
  cxShareHint: ['Share by QR · Custom exercises transfer with workout templates.', 'Κοινοποίηση με QR · Οι δικές σου ασκήσεις μεταφέρονται μαζί με τις προπονήσεις.'],
  cxSave: ['Create & Add Exercise', 'Δημιουργία & Προσθήκη'],
  cxNeedName: ['Enter an exercise name.', 'Γράψε όνομα άσκησης.'], cxNeedMus: ['Select at least one muscle on the map or from the pills.', 'Επίλεξε τουλάχιστον έναν μυ στον χάρτη ή από τις επιλογές.'],
  cxNeedEq: ['Choose equipment to create the exercise.', 'Επίλεξε εξοπλισμό για να δημιουργηθεί η άσκηση.'],
  cxReused: ['You already have this exercise: reused it', 'Την έχεις ήδη: χρησιμοποιήθηκε αυτή'],
  cxEachSide: ['Each Side', 'Κάθε Πλευρά'], cxBothSides: ['Both Sides', 'Και οι Δύο Πλευρές'],
  cxShareQR: ['Share Exercise QR', 'Κοινοποίηση Άσκησης με QR'], cxShareMeta: ['Exercise details only · No personal data', 'Μόνο η άσκηση · Χωρίς προσωπικά στοιχεία'],
  cxScanT: ['Scan an Exercise', 'Σάρωση Άσκησης'], cxScanSub: ['Point the camera at an exercise or workout QR code.', 'Στόχευσε την κάμερα σε QR άσκησης ή προπόνησης.'],
  cxBadCode: ['This isn’t a valid exercise code.', 'Αυτός δεν είναι έγκυρος κωδικός άσκησης.'],
  cxImported: ['{n} imported', 'Εισήχθη: {n}'], cxHaveIt: ['You already have {n}', 'Έχεις ήδη: {n}'],
  wqTooBig: ['This workout is too big for one QR code. Remove a few exercises and try again.', 'Αυτή η προπόνηση είναι πολύ μεγάλη για ένα QR. Αφαίρεσε μερικές ασκήσεις και δοκίμασε ξανά.'],
});

Object.assign(S, {   // Settings › AI › AI Provider (wire/08 drawAiProv): each provider keeps its own key and models
  aiProvT: ['AI Provider', 'Πάροχος AI'], provGemini: ['Gemini', 'Gemini'], provAnthropic: ['Claude', 'Claude'], provOpenai: ['OpenAI', 'OpenAI'], provOpenrouter: ['OpenRouter', 'OpenRouter'],
  aiKeyFor: ['{p} API Key', 'Κλειδί API {p}'], aiModelFor: ['{p} Model', 'Μοντέλο {p}'],
  aiModelAdv: ['Model for Hard Jobs (Optional)', 'Μοντέλο για Δύσκολες Δουλειές (Προαιρετικό)'], aiModelAdvPh: ['The strongest your key allows', 'Το πιο δυνατό που επιτρέπει το κλειδί σου'],
  aiProvInUse: ['{p} is in use.', 'Σε χρήση: {p}.'], aiProvSaveToUse: ['Tap Save Settings to use {p}. Until then {q} stays in use.', 'Πάτησε Αποθήκευση ρυθμίσεων για να χρησιμοποιηθεί το {p}. Μέχρι τότε μένει σε χρήση το {q}.'],
  aiProvPaid: ['{p} charges your own account for each request. The key stays on this phone and is never put in backups.', 'Το {p} χρεώνει τον δικό σου λογαριασμό για κάθε αίτημα. Το κλειδί μένει σε αυτό το τηλέφωνο και δεν μπαίνει ποτέ σε αντίγραφα ασφαλείας.'],
  aiProvNoSearch: ['Web look-ups (Check My Foods, branded foods, unknown barcodes) need Gemini; everything else works.', 'Οι αναζητήσεις στο διαδίκτυο (Έλεγχος τροφίμων, επώνυμα τρόφιμα, άγνωστα barcode) θέλουν Gemini· όλα τα άλλα δουλεύουν.'],
  aiErrNoSearch: ['{p} can’t look things up on the web here. Choose Gemini in Settings › AI for this.', 'Το {p} δεν μπορεί να ψάξει στο διαδίκτυο εδώ. Διάλεξε Gemini στις Ρυθμίσεις › AI για αυτό.'],
  aiErrNoPhoto: ['{p} can’t read photos here. Choose another provider in Settings › AI for this.', 'Το {p} δεν μπορεί να διαβάσει φωτογραφίες εδώ. Διάλεξε άλλον πάροχο στις Ρυθμίσεις › AI για αυτό.'],
  keyOk1: ['Key works.', 'Το κλειδί δουλεύει.'],
  coachMore: ['Show Earlier Messages ({n})', 'Εμφάνιση Παλαιότερων Μηνυμάτων ({n})'],
  aiTestBtn: ['Test The AI', 'Δοκιμή του AI'], aiTesting: ['Sending a real message…', 'Στέλνω ένα πραγματικό μήνυμα…'],
  aiTestOk: ['{p} answered with {m} in {s} s. The AI works.', 'Το {p} απάντησε με {m} σε {s} δ. Το AI δουλεύει.'],
  aiTestFail: ['{p} did not answer: {e}', 'Το {p} δεν απάντησε: {e}'],
  aiTestNoKey: ['Save a key for {p} first (Save Settings), then test.', 'Αποθήκευσε πρώτα κλειδί για το {p} (Αποθήκευση), μετά δοκίμασε.'],
  keyOkN: ['Key works: {n} models found. Pick one below.', 'Το κλειδί δουλεύει: βρέθηκαν {n} μοντέλα. Διάλεξε ένα παρακάτω.'], pickModel: ['Pick From Your Key’s Models', 'Διάλεξε από τα Μοντέλα του Κλειδιού'],
  aiErrNoKey: ['This needs an AI key. Add one in Settings › AI.', 'Χρειάζεται κλειδί AI. Πρόσθεσέ το στις Ρυθμίσεις › AI.'],
  aiErrModel: ['That AI model isn’t available for this key. Check the model name in Settings › AI, or leave it empty for the default.', 'Αυτό το μοντέλο AI δεν είναι διαθέσιμο για αυτό το κλειδί. Έλεγξε το όνομα στις Ρυθμίσεις › AI, ή άφησέ το κενό για το προεπιλεγμένο.'],
});

Object.assign(S, {   // Food Coach: one AI request per message (today.js logQAnswer / logQSuggest)
  logQSuggOff: ['Meal ideas need the AI, and it can’t be reached right now. Try again in a moment.', 'Οι ιδέες για γεύματα θέλουν το AI, που δεν είναι διαθέσιμο τώρα. Δοκίμασε ξανά σε λίγο.'],
  logQSuggSpent: ['Ask me “What should I eat?” and I’ll suggest meals that fit what’s left today.', 'Ρώτα με «Τι να φάω;» και θα σου προτείνω γεύματα που χωράνε σε ό,τι απομένει σήμερα.'],
});

Object.assign(S, {   // Athlete OS handoff (coach.js): a clear question for the other coach is answered by it in the same chat
  coachHandoff: ['{n} is answering', 'Απαντά: {n}'],
});

Object.assign(S, {   // Settings › AI › What You Told the Coaches: edit a note (wire/08 drawAiMem / memSave)
  memEditL: ['Edit Note', 'Επεξεργασία Σημείωσης'], memEdited: ['Note updated', 'Η σημείωση ενημερώθηκε'],
  memEditEmpty: ['Write something, or delete the note instead.', 'Γράψε κάτι, ή διάγραψε τη σημείωση.'],
  memEditBad: ['That can’t be kept as a note. Write a plain fact about you, like “My left knee hurts on squats”.', 'Αυτό δεν μπορεί να κρατηθεί ως σημείωση. Γράψε ένα απλό γεγονός για σένα, π.χ. «Με πονάει το αριστερό γόνατο στα squat».'],
  memEditGone: ['That note was deleted meanwhile.', 'Η σημείωση διαγράφηκε στο μεταξύ.'],
});

Object.assign(S, {   // Athlete Rank v0.4 (gym.js rankNaBadge / showRankNa / rankNextTxt)
  rankNaT: ['Ranking not available', 'Η κατάταξη δεν είναι διαθέσιμη'],
  rerankT: ['Re-Rank This Season', 'Νέα Κατάταξη Αυτή τη Σεζόν'],
  rerankMsg: ['Last season: {rank}. Log a set to earn your rank for the new season.', 'Προηγούμενη σεζόν: {rank}. Κάνε ένα σετ για να κερδίσεις την κατάταξή σου στη νέα σεζόν.'],
  barTip: ['Plates + Bar Weight', 'Δίσκοι + Βάρος Μπάρας'],
  rankNaMachine: ['This exercise can still be tracked for workouts, personal records, and progress, but competitive ranking is unavailable because machine and cable resistance varies between equipment and gyms.',
    'Αυτή η άσκηση καταγράφεται κανονικά στις προπονήσεις, στα ρεκόρ και στην πρόοδό σου, αλλά δεν έχει κατάταξη, γιατί η αντίσταση στα μηχανήματα και στις τροχαλίες διαφέρει από μηχάνημα σε μηχάνημα και από γυμναστήριο σε γυμναστήριο.'],
  rankNaOther: ['This exercise can still be tracked for workouts, personal records, and progress, but competitive ranking is unavailable because this equipment’s resistance can’t be compared fairly between people.',
    'Αυτή η άσκηση καταγράφεται κανονικά στις προπονήσεις, στα ρεκόρ και στην πρόοδό σου, αλλά δεν έχει κατάταξη, γιατί η αντίσταση αυτού του εξοπλισμού δεν συγκρίνεται δίκαια ανάμεσα σε ανθρώπους.'],
  rankNaData: ['There isn’t enough reliable benchmark data to rank this exercise yet. It can still be tracked for workouts, personal records, and progress.',
    'Δεν υπάρχουν ακόμα αρκετά αξιόπιστα δεδομένα αναφοράς για να έχει κατάταξη αυτή η άσκηση. Καταγράφεται κανονικά στις προπονήσεις, στα ρεκόρ και στην πρόοδό σου.'],
  rankNaProtocol: ['This exercise is measured in a way that can’t be compared fairly (speed, time or an uneven load), so it has no ranking. It can still be tracked for workouts, personal records, and progress.',
    'Αυτή η άσκηση μετριέται με τρόπο που δεν συγκρίνεται δίκαια (ταχύτητα, χρόνος ή άνιση φόρτιση), οπότε δεν έχει κατάταξη. Καταγράφεται κανονικά στις προπονήσεις, στα ρεκόρ και στην πρόοδό σου.'],
  rankNaAssist: ['Assisted sets are tracked for personal records and progress, but they are not ranked.', 'Τα υποβοηθούμενα σετ καταγράφονται για ρεκόρ και πρόοδο, αλλά δεν έχουν κατάταξη.'],
  tierNextSet: ['{w} kg × {r} reps', '{w} kg × {r} επαναλήψεις'], tierNextSetSecs: ['{w} kg × {r} s', '{w} kg × {r} δλ'], tierNextReps: ['{r} strict reps', '{r} καθαρές επαναλήψεις'], tierNextSecs: ['{r} s hold', 'Κράτημα {r} δλ'], tierNextAddSecs: ['+{a} kg × {r} s', '+{a} kg × {r} δλ'], tierNextAdd: ['+{a} kg × {r} reps', '+{a} kg × {r} επαναλήψεις'],
  tierNextBeat: ['Beat your best set to move up', 'Ξεπέρασε το καλύτερο σετ σου για να ανέβεις'], tierGap2: ['{what} for {tier}', '{what} για {tier}'],
  rankProt: ['Protected this season: new benchmarks lowered this rank by at most two levels.', 'Προστατεύεται αυτή τη σεζόν: τα νέα δεδομένα αναφοράς χαμήλωσαν αυτή την κατάταξη το πολύ κατά δύο επίπεδα.'],
});

Object.assign(S, {   // Social Hub: the Friends spot next to your picture (friends need accounts, 0.8+)
  pfFriendsSoon: ['Friends Soon', 'Φίλοι Σύντομα'],
});

Object.assign(S, {   // Food Library: the My Meals Coming Soon tile and pill (not built yet)
  tabMyMeals: ['My Meals', 'Τα Γεύματά Μου'],
});

Object.assign(S, {   // Beta profiler (js/profiler.js)
  stBeta: ['User Profile (Beta)', 'Προφίλ Χρήστη (Beta)'],
  betaSub: ['This pre-release build quietly keeps a profile of how you use the app and how your training goes. The file lists your workouts set by set and your food days with food names. Nothing is sent anywhere. Tap Export and send the file to the developer.', 'Αυτή η δοκιμαστική έκδοση κρατά διακριτικά ένα προφίλ για το πώς χρησιμοποιείς την εφαρμογή και πώς πάει η προπόνησή σου. Το αρχείο έχει τις προπονήσεις σου σετ προς σετ και τις μέρες φαγητού με τα ονόματα των τροφίμων. Τίποτα δεν στέλνεται πουθενά. Πάτα Εξαγωγή και στείλε το αρχείο στον δημιουργό.'],
  betaExport: ['Export Profile', 'Εξαγωγή Προφίλ'],
  betaDone: ['Profile file ready.', 'Το αρχείο προφίλ είναι έτοιμο.'],
});

Object.assign(S, {   // Left / Right and the load convention beside the weight (js/gym-lat.js, gym.js › cvChip)
  cvT: ['How To Count', 'Πώς Μετράς'],
  cvHand: ['Per Hand', 'Ανά Χέρι'], cvHand2: ['Per Bell · 2 Bells', 'Ανά Αλτήρα · 2 Αλτήρες'], cvOne: ['One Bell', 'Ένας Αλτήρας'], cvTotal: ['Total Of Both Bells', 'Σύνολο Των Δύο Αλτήρων'],
  cvBar: ['Bar Total', 'Σύνολο Μπάρας'], cvStack: ['Stack', 'Στοίβα'], cvStackSide: ['Stack Per Side', 'Στοίβα Ανά Πλευρά'],
  cvBothHands: ['Both Hands', 'Και Τα Δύο Χέρια'], cvBothLegs: ['Both Legs', 'Και Τα Δύο Πόδια'], cvBothSides: ['Both Sides', 'Και Οι Δύο Πλευρές'],
  cvKgHand: ['Kg Per Hand', 'Kg Ανά Χέρι'], cvKgLeg: ['Kg Per Leg', 'Kg Ανά Πόδι'], cvKgSide: ['Kg Per Side', 'Kg Ανά Πλευρά'], cvRepsLeg: ['Reps Each Leg', 'Επαναλήψεις Ανά Πόδι'],
  cvRepsSide: ['Reps Each Side', 'Επαναλήψεις Ανά Πλευρά'], cvRepsBoth: ['Reps Together', 'Επαναλήψεις Μαζί'],
  cvPick: ['Choose How To Count', 'Διάλεξε Πώς Μετράς'], cvPickFirst: ['Choose how this is counted before the first set.', 'Διάλεξε πώς μετριέται πριν το πρώτο σετ.'],
  cvLocked: ['This can only change before the first finished set.', 'Αυτό αλλάζει μόνο πριν το πρώτο ολοκληρωμένο σετ.'],
  oneSideL: ['Left Only', 'Μόνο Αριστερά'], oneSideR: ['Right Only', 'Μόνο Δεξιά'], bothSides: ['Both Sides', 'Και Οι Δύο Πλευρές'],
});

Object.assign(S, {   // 0.8 (24 Nov): bento homes for Food Library (food.js › renderFoodHub) and Gym Buddy (gym.js › renderGymHub); new section names
  tabStore: ['Foods', 'Τρόφιμα'], tabMyMeals: ['Meals', 'Γεύματα'], tabMeals: ['Recipes', 'Συνταγές'], tabSupps: ['Supplements', 'Συμπληρώματα'], tSupps: ['Supplements', 'Συμπληρώματα'],
  tGroc: ['Shopping List', 'Λίστα Αγορών'], tFridge: ['My Fridge', 'Το Ψυγείο Μου'],
  invOffT: ['Turn on My Fridge in Settings › Tabs', 'Άνοιξε το Ψυγείο Μου στις Ρυθμίσεις › Καρτέλες'],
  fhRingA: ['Protein-rich {p}, carb-rich {c}, fat-rich {f}', 'Πρωτεΐνη {p}, υδατάνθρακες {c}, λιπαρά {f}'],
  fhGrocT: ['Shopping', 'Ψώνια'],
  fhInFridge: ['in your fridge', 'στο ψυγείο σου'], fhMissing: ['Missing {x}', 'Λείπει {x}'], fhReady: ['Everything is in', 'Τα έχεις όλα'],
  fhToBuy: ['{n} left to buy', '{n} για αγορά'], fhAllBought: ['All bought', 'Τα πήρες όλα'],
  fhItems: ['items', 'είδη'], fhItem1: ['item', 'είδος'], fhLow: ['{x} low', '{x} τελειώνει'],
  fhOther: ['Other', 'Άλλο'],
  fhNoRecipes: ['Add your first recipe', 'Πρόσθεσε την πρώτη σου συνταγή'], fhNoIng: ['Your recipes have no ingredients yet', 'Οι συνταγές σου δεν έχουν υλικά ακόμα'],
  fhNoGroc: ['Your list is empty', 'Η λίστα σου είναι άδεια'], fhNoFridge: ['Your fridge is empty', 'Το ψυγείο σου είναι άδειο'],
  hubWeek: ['Week Planner', 'Εβδομάδα'],
  ghMost: ['Most trained · sets', 'Πιο προπονημένοι · σετ'], ghLow: ['{n} low · {v}', '{n} λίγο · {v}'], ghNoTpl: ['No workouts saved yet', 'Καμία αποθηκευμένη προπόνηση ακόμα'],
  ghVol: ['Training volume', 'Όγκος προπόνησης'], ghPr: ['Newest PR · {n} ×{r}', 'Νέο ρεκόρ · {n} ×{r}'], ghBest: ['Best lift · {n} ×{r}', 'Καλύτερη άρση · {n} ×{r}'],
  ghMus: ['{n} strength', 'Δύναμη · {n}'], ghNoSes: ['Finish {n} workouts to unlock your progress · {d}/{n}', 'Ολοκλήρωσε {n} προπονήσεις για να δεις την πρόοδό σου · {d}/{n}'], ghNoStat: ['Log weights in your sets to see your progress', 'Γράψε κιλά στα σετ σου για να δεις την πρόοδό σου'], ghVol8: ['Volume · 8 weeks', 'Όγκος · 8 εβδομάδες'],
  ghTotal: ['Total Gym Sessions', 'Σύνολο Προπονήσεων'],
  pkDoneN: ['Done ({n})', 'Τέλος ({n})'],
  grpBought: ['Bought Before', 'Το Έχεις Αγοράσει'], grpLogged: ['You Log This', 'Το Καταγράφεις'],
  grocMakeFood: ['Save {n} as a food?', 'Να αποθηκευτεί το {n} ως τρόφιμο;'], grocMakeBtn: ['Save Food', 'Αποθήκευση'],
  logQYest: ['These go to yesterday.', 'Αυτά μπαίνουν στη χθεσινή μέρα.'],
  logQTalk_balanced: ['I’m here whenever you want to log something. Tell me what you ate, like “200 g chicken and rice”.', 'Είμαι εδώ όποτε θες να καταγράψεις κάτι. Πες μου τι έφαγες, π.χ. «200 γρ. κοτόπουλο και ρύζι».'],
  logQTalk_motivator: ['Good to hear from you! Tell me what you ate and we’ll keep the day on track, like “200 g chicken and rice”.', 'Χαίρομαι που τα λέμε! Πες μου τι έφαγες και κρατάμε τη μέρα στον στόχο, π.χ. «200 γρ. κοτόπουλο και ρύζι».'],
  logQTalk_analytical: ['No foods or amounts in that message, so nothing to log. Send foods with amounts, like “200 g chicken, 150 g rice”.', 'Δεν υπάρχουν τρόφιμα ή ποσότητες σε αυτό το μήνυμα, άρα τίποτα για καταγραφή. Στείλε τρόφιμα με ποσότητες, π.χ. «200 γρ. κοτόπουλο, 150 γρ. ρύζι».'],
  gdStart: ['Start', 'Έναρξη'], gdResume: ['Resume', 'Συνέχεια'],
  stkCal: ['Days You Trained', 'Μέρες Προπόνησης'], stkCalSub: ['Each green day kept your streak going.', 'Κάθε πράσινη μέρα κράτησε το σερί σου.'],
  kitchenSw: ['My Fridge', 'Το Ψυγείο Μου'],
  kitchenSwSub: ['My Fridge and Shopping List in the Food Library. Turned off, they stay there greyed out and nothing goes into your fridge.', 'Το Ψυγείο Μου και η Λίστα Αγορών στη Βιβλιοθήκη Τροφίμων. Όταν είναι κλειστά, μένουν εκεί γκρι και τίποτα δεν μπαίνει στο ψυγείο σου.'],
});

Object.assign(S, {
  foodBar: ['Bar','Μπάρα'], foodBars: ['Bars','Μπάρες'], foodServing: ['Serving','Μερίδα'],
  cupChopped: ['Cup, chopped','Φλιτζάνι, ψιλοκομμένο'], cupSliced: ['Cup, sliced','Φλιτζάνι, σε φέτες'],
  cupDiced: ['Cup, diced','Φλιτζάνι, σε κύβους'], foodCup: ['Cup','Φλιτζάνι'],
  foodTbsp: ['Tbsp','Κ. σούπας'], foodTsp: ['Tsp','Κ. γλυκού'],
  smallEgg: ['Small egg','Μικρό αυγό'], mediumEgg: ['Medium egg','Μεσαίο αυγό'], largeEgg: ['Large egg','Μεγάλο αυγό']
});
// Meals tab (one plate = one card, e.g. Chicken and Rice, Protein Toast) + the Yes / No Supplements question
Object.assign(S, {
  suppMine: ['My Supplements', 'Τα Συμπληρώματά Μου'], suppNo: ['No', 'Όχι'], suppYesT: ['Yes', 'Ναι'],
  suppDayYes: ['Took them', 'Τα πήρες'], suppDayNo: ['Did not take them', 'Δεν τα πήρες'],
  mealNewOpt: ['Create a Meal', 'Δημιούργησε Γεύμα'],
  searchMyMeals: ['Search your meals…', 'Αναζήτηση γευμάτων…'],
  noQMeals: ['<b>No meals yet</b>Tap “Create a Meal” to save foods you eat together, like Chicken and Rice.', '<b>Δεν έχεις γεύματα ακόμα</b>Πάτα «Δημιούργησε Γεύμα» για να αποθηκεύσεις φαγητά που τρως μαζί, όπως Κοτόπουλο με Ρύζι.'],
  newMealT: ['New Meal', 'Νέο Γεύμα'], editMealT: ['Edit Meal', 'Αλλαγή Γεύματος'],
  mealWhole: ['Whole Meal', 'Ολόκληρο Γεύμα'], mealLog: ['Log', 'Καταγραφή'], mealLogged: ['{n} logged', 'Καταγράφηκε: {n}'],
  
  recAsRed: ['{m}: not recovered fully yet. Skip this workout or pick other muscle groups.', '{m}: δεν έχουν αναρρώσει πλήρως ακόμα. Παράλειψε την προπόνηση ή διάλεξε άλλες μυϊκές ομάδες.'],
  recAsAmber: ['{m}: close to ready. Go a bit lighter and don’t chase PRs that day.', '{m}: σχεδόν έτοιμοι. Πήγαινε λίγο πιο ελαφριά και μην κυνηγήσεις ρεκόρ εκείνη την ημέρα.'],
  // Food Coach: the small card for a takeaway dish with no details (burger, pizza, crepe)
  askQ_burger: ['What was on your burger?', 'Τι είχε το μπέργκερ σου;'], askQ_crepe: ['Sweet or savoury? What was in it?', 'Γλυκιά ή αλμυρή; Τι είχε μέσα;'],
  askQ_pita: ['Which meat, and what was inside?', 'Τι κρέας είχε και τι έβαλες μέσα;'], askQ_sandwich: ['Which bread, and what was inside?', 'Τι ψωμί ήταν και τι είχε μέσα;'],
  askQLabel: ['What was in your {d}?', 'Τι είχε το {d} σου;'], askNoOfficial: ['No official numbers for {b}: this will be an estimate from typical ingredients.', 'Δεν έχω επίσημα νούμερα για {b}: θα είναι εκτίμηση από τυπικά υλικά.'],
  askWhich: ['Which {d} was it?', 'Ποια {d} ήταν;'], askBase: ['{b}: always counted.', '{b}: μετράνε πάντα.'],
  askTicked: ['{n} ticked', '{n} επιλεγμένα'], askPerSlice: ['per slice', 'ανά κομμάτι'], askSliceL: ['Slices', 'Κομμάτια'], askWhole: ['Whole Pizza · {n} slices · {cm} cm', 'Ολόκληρη Πίτσα · {n} κομμάτια · {cm} εκ.'],
  askNone: ['None Of The Above', 'Τίποτα Από Αυτά'], askGeneral: ['general estimate', 'γενική εκτίμηση'],
  askJust: ['Just Estimate', 'Απλή Εκτίμηση'], askLogThese: ['Log These', 'Κατέγραψέ Τα'], askLog: ['Log It', 'Κατέγραψέ Το'],
  askFewer: ['Fewer slices', 'Λιγότερα κομμάτια'], askMore: ['More slices', 'Περισσότερα κομμάτια'],
  askMode_savory: ['Savoury', 'Αλμυρή'], askMode_sweet: ['Sweet', 'Γλυκιά'],
  askWith: ['with {l}', 'με {l}'], askSlices: ['{n} slices', '{n} κομμάτια'], askAssumedEst: ['typical version', 'τυπική εκδοχή'],
  askBrandSay: ['These are not official numbers for {b}. It’s an estimate from typical ingredients, so change the amounts if you know better.', 'Δεν είναι επίσημα νούμερα για {b}. Είναι εκτίμηση από τυπικά υλικά, οπότε άλλαξε τις ποσότητες αν ξέρεις καλύτερα.'],
  askEstTag: ['General Estimate', 'Γενική Εκτίμηση'],
  askEstSay: ['I don’t know exactly what was in it, so this is a general estimate for a typical {d}. Real places differ, so change the amounts if you know better.', 'Δεν ξέρω ακριβώς τι είχε, οπότε αυτή είναι γενική εκτίμηση για ένα τυπικό {d}. Κάθε μαγαζί διαφέρει, οπότε άλλαξε τις ποσότητες αν ξέρεις καλύτερα.'],
  qmName: ['Meal Name', 'Όνομα Γεύματος'], qmNamePh: ['e.g. Chicken and Rice, Protein Toast', 'π.χ. Κοτόπουλο με Ρύζι, Τοστ Πρωτεΐνης'], qmTotal: ['Whole meal', 'Ολόκληρο γεύμα'],
  qmIngHint: ['Add each food and how much of it is in this meal.', 'Πρόσθεσε κάθε φαγητό και πόσο από αυτό έχει το γεύμα.'],
  mealMoveTo: ['Move to Meals', 'Μετακίνηση στα Γεύματα'], mealMoveBack: ['Move to Recipes', 'Μετακίνηση στις Συνταγές'],
  mealMoved: ['{n} is in Meals now', 'Το «{n}» είναι πλέον στα Γεύματα'], mealMovedBack: ['{n} is in Recipes now', 'Το «{n}» είναι πλέον στις Συνταγές']
});

// ---------- Social Hub: Achievements (js/achievements.js, js/ach-ui.js). Per achievement: an_ name, ac_ how you earn it, af_ extra line (optional), ae_ what you did ----------
// [name, name (el), condition, condition (el), extra line, extra line (el), evidence, evidence (el)]. {x} exercise, {n} {r} {p} numbers, {l} {w} loads, {a} {b} dates, {v} a volume.
const ACH_TEXT = {
  press_start: ['Press Start', 'Πάτα Start', 'Finish your first workout.', 'Ολοκλήρωσε την πρώτη σου προπόνηση.', '', '', 'Workout #{n} finished.', 'Ολοκληρώθηκε η προπόνηση #{n}.'],
  the_regular: ['The Regular', 'Ο Τακτικός', 'Finish 25 workouts.', 'Ολοκλήρωσε 25 προπονήσεις.', '', '', 'Workout #{n} finished.', 'Ολοκληρώθηκε η προπόνηση #{n}.'],
  gym_now: ['This Is My Gym Now', 'Αυτό Είναι Πλέον το Γυμναστήριό Μου', 'Finish 100 workouts.', 'Ολοκλήρωσε 100 προπονήσεις.', 'At this point, you should have a key.', 'Πλέον θα έπρεπε να έχεις κλειδί.', 'Workout #{n} finished.', 'Ολοκληρώθηκε η προπόνηση #{n}.'],
  every_day: ['Every Day Has Its Day', 'Κάθε Μέρα Έχει τη Μέρα της', 'Finish a workout on all seven weekdays.', 'Ολοκλήρωσε προπόνηση και τις επτά ημέρες της εβδομάδας.', '', '', 'All seven weekdays covered.', 'Καλύφθηκαν και οι επτά ημέρες.'],
  returned: ['Somehow, You Returned', 'Κάπως, Γύρισες', 'Finish the first workout back after at least 14 full days away.', 'Ολοκλήρωσε την πρώτη προπόνηση μετά από τουλάχιστον 14 πλήρεις ημέρες απουσίας.', '', '', 'Back after {n} days away.', 'Επέστρεψες μετά από {n} ημέρες.'],
  roll_credits: ['Roll Credits', 'Τίτλοι Τέλους', 'Finish a workout on or after the first anniversary of your first workout.', 'Ολοκλήρωσε προπόνηση τουλάχιστον ένα χρόνο μετά την πρώτη σου.', '', '', 'One year since {a}.', 'Ένας χρόνος από τις {a}.'],
  emotional: ['Ah Yes, My Emotional Support Exercise', 'Α Ναι, η Άσκηση Συναισθηματικής Στήριξής Μου', 'Open five different workouts with the same exercise.', 'Ξεκίνα πέντε διαφορετικές προπονήσεις με την ίδια άσκηση.', '', '', '{x} opened {n} workouts.', 'Η άσκηση «{x}» άνοιξε {n} προπονήσεις.'],
  leg_witness: ['Leg Day Has Witnesses', 'Η Μέρα των Ποδιών Έχει Μάρτυρες', 'Complete a lower-body working set in four weeks in a row (Monday to Sunday).', 'Ολοκλήρωσε σετ για τα πόδια σε τέσσερις συνεχόμενες εβδομάδες (Δευτέρα έως Κυριακή).', '', '', 'Four weeks in a row.', 'Τέσσερις συνεχόμενες εβδομάδες.'],
  old_reliable: ['Old Reliable', 'Ο Παλιός Αξιόπιστος', 'Train one exercise in six calendar months in a row.', 'Γύμνασε μία άσκηση σε έξι συνεχόμενους μήνες.', '', '', '{x} for {n} months in a row.', 'Η άσκηση «{x}» για {n} συνεχόμενους μήνες.'],
  till_plates: ['Till Plates Do Us Part', 'Μέχρι που οι Δίσκοι Μας Χωρίσουν', 'Train one exercise in twelve calendar months in a row.', 'Γύμνασε μία άσκηση σε δώδεκα συνεχόμενους μήνες.', '', '', '{x} for {n} months in a row.', 'Η άσκηση «{x}» για {n} συνεχόμενους μήνες.'],
  attendance: ['Perfect Attendance', 'Τέλεια Παρουσία', 'Meet your weekly planner target in four weeks in a row (Monday to Sunday). Streak Savers do not count.', 'Πέτυχε τον εβδομαδιαίο στόχο του προγράμματός σου σε τέσσερις συνεχόμενες εβδομάδες (Δευτέρα έως Κυριακή). Οι Σωτήρες Σερί δεν μετρούν.', '', '', 'Four weeks at {n} training days or more.', 'Τέσσερις εβδομάδες με {n} ημέρες προπόνησης ή περισσότερες.'],
  same_iron: ['Same Iron, New Story', 'Ίδιο Σίδερο, Νέα Ιστορία', 'Beat an earlier session’s full-rep best for the same exercise at the same load.', 'Ξεπέρασε τις πλήρεις επαναλήψεις παλιότερης προπόνησης στην ίδια άσκηση με το ίδιο βάρος.', '', '', '{x} at {l}: {r} reps, up from {p}.', '{x} με {l}: {r} επαναλήψεις, από {p}.'],
  new_plate: ['New Plate, Who Dis?', 'Νέος Δίσκος, Ποιος Είσαι;', 'Beat an earlier session’s best load for the same exercise at the same number of full reps.', 'Ξεπέρασε το μεγαλύτερο βάρος παλιότερης προπόνησης στην ίδια άσκηση με τον ίδιο αριθμό πλήρων επαναλήψεων.', '', '', '{x}: {r} reps at {l}, up from {p}.', '{x}: {r} επαναλήψεις με {l}, από {p}.'],
  pullups: ['You vs. Gravity, 10–0', 'Εσύ ενάντια στη Βαρύτητα, 10–0', 'Do ten full unassisted pull-ups in one set.', 'Κάνε δέκα πλήρεις επαναλήψεις έλξεων χωρίς βοήθεια σε ένα σετ.', '', '', '{r} pull-ups in one set.', '{r} έλξεις σε ένα σετ.'],
  out_of_hand: ['This Is Getting Out of Hand', 'Αρχίζει να Ξεφεύγει', 'Set records on two different exercises in one workout.', 'Σπάσε ρεκόρ σε δύο διαφορετικές ασκήσεις στην ίδια προπόνηση.', 'Now there are two of them.', 'Τώρα είναι δύο.', '{n} records in one workout.', '{n} ρεκόρ σε μία προπόνηση.'],
  deja: ['Déjà Lift', 'Déjà Lift', 'Complete three working sets in a row of one exercise with the same load and the same reps.', 'Ολοκλήρωσε τρία συνεχόμενα σετ της ίδιας άσκησης με το ίδιο βάρος και τις ίδιες επαναλήψεις.', '', '', '{x}: three sets of {w} × {r}.', '{x}: τρία σετ των {w} × {r}.'],
  eighty_four: ['It’s Been 84 Years…', 'Πέρασαν 84 Χρόνια…', 'Set a record on an exercise you first logged at least six months earlier.', 'Σπάσε ρεκόρ σε άσκηση που πρωτοκατέγραψες πριν από τουλάχιστον έξι μήνες.', '', '', '{x}, first logged {a}.', '{x}, πρώτη καταγραφή {a}.'],
  gravity: ['Gravity Has Entered the Chat', 'Η Βαρύτητα Μπήκε στη Συζήτηση', 'After a pull-up or dip with just your bodyweight, do the same movement with added weight in a later workout.', 'Μετά από έλξη ή κάμψη χωρίς πρόσθετο βάρος, κάνε την ίδια κίνηση με πρόσθετο βάρος σε μεταγενέστερη προπόνηση.', '', '', '{x} with {w} added.', '{x} με {w} επιπλέον.'],
  on_record: ['On the Record', 'Στα Ρεκόρ', 'Record your first qualifying single on a leaderboard.', 'Κατάγραψε το πρώτο σου αποδεκτό μονό σε κατάταξη.', '', '', 'First single: {x}.', 'Πρώτο μονό: {x}.'],
  fellowship: ['The Fellowship of the Bar', 'Η Συντροφιά της Μπάρας', 'Record a qualifying single on all three boards: bench press, squat and deadlift. The dates can differ.', 'Κατάγραψε αποδεκτό μονό και στις τρεις κατατάξεις: πάγκο, καθίσματα και άρση νεκρής. Οι ημερομηνίες μπορούν να διαφέρουν.', '', '', 'All three boards.', 'Και οι τρεις κατατάξεις.'],
  double_digits: ['Double Digits', 'Διψήφιος', 'Reach ten full reps at a load where your first logged working set was exactly five.', 'Φτάσε τις δέκα πλήρεις επαναλήψεις σε βάρος όπου το πρώτο σου σετ ήταν ακριβώς πέντε.', '', '', '{x} at {l}: five reps, then {r}.', '{x} με {l}: πέντε επαναλήψεις, μετά {r}.'],
  past_me: ['Past Me Said No', 'Ο Παλιός Εαυτός Μου Είπε Όχι', 'Set a rep best at a load, tie it in two later workouts, then beat it in a workout after that.', 'Κάνε ρεκόρ επαναλήψεων σε βάρος, ισοφάρισέ το σε δύο επόμενες προπονήσεις και ξεπέρασέ το σε μια τρίτη.', '', '', '{x} at {l}: {p} reps, tied twice, then {r}.', '{x} με {l}: {p} επαναλήψεις, δύο ισοφαρίσεις, μετά {r}.'],
  final_set: ['This Isn’t Even My Final Set', 'Δεν Είναι Καν το Τελευταίο μου Σετ', 'Beat an earlier session’s record on the very last working set of a workout.', 'Ξεπέρασε το ρεκόρ παλιότερης προπόνησης στο τελευταίο σετ μιας προπόνησης.', 'It was.', 'Ήταν.', '{x} · {w} × {r} · final set PR', '{x} · {w} × {r} · ρεκόρ τελευταίου σετ'],
  comeback: ['Called It a Comeback', 'Το Είπα ότι Θα Γυρίσω', 'After at least 30 full days away from an exercise, beat your old full-rep best at the same load.', 'Μετά από τουλάχιστον 30 πλήρεις ημέρες χωρίς μια άσκηση, ξεπέρασε το παλιό σου ρεκόρ επαναλήψεων με το ίδιο βάρος.', '', '', '{x} at {l}: {r} reps after {n} days away (was {p}).', '{x} με {l}: {r} επαναλήψεις μετά από {n} ημέρες (πριν {p}).'],
  post_credits: ['Post-Credits Scene', 'Σκηνή Μετά τους Τίτλους', 'After Roll Credits, set a record on an exercise from your very first workout.', 'Μετά τους Τίτλους Τέλους, σπάσε ρεκόρ σε άσκηση της πρώτης σου προπόνησης.', '', '', '{x}, from your first workout.', '{x}, από την πρώτη σου προπόνηση.'],
  after_hours: ['After Hours', 'Μετά το Ωράριο', 'Finish ten workouts that started at 21:00 or later.', 'Ολοκλήρωσε δέκα προπονήσεις που ξεκίνησαν στις 21:00 ή αργότερα.', '', '', '{n} late-night workouts.', '{n} προπονήσεις αργά το βράδυ.'],
  breakfast: ['The Breakfast Club', 'Η Λέσχη του Πρωινού', 'Finish ten workouts that started before 07:00.', 'Ολοκλήρωσε δέκα προπονήσεις που ξεκίνησαν πριν τις 07:00.', '', '', '{n} early-morning workouts.', '{n} πρωινές προπονήσεις.'],
  shift: ['Shift Change', 'Αλλαγή Βάρδιας', 'Finish one workout that started before 07:00 and another that started at 21:00 or later, on different days.', 'Ολοκλήρωσε μία προπόνηση που ξεκίνησε πριν τις 07:00 και μία στις 21:00 ή αργότερα, σε διαφορετικές ημέρες.', '', '', '{a} and {b}.', '{a} και {b}.'],
  groundhog: ['Groundhog Gains', 'Κέρδη Μαρμότας', 'Start two workouts exactly seven days apart, within 60 seconds of the same time of day.', 'Ξεκίνα δύο προπονήσεις με διαφορά ακριβώς επτά ημέρες, με απόκλιση ώρας έως 60 δευτερόλεπτα.', 'Same time, seven days apart. Just {n} seconds off.', 'Ίδια ώρα, επτά ημέρες διαφορά. Μόλις {n} δευτερόλεπτα απόκλιση.', '{a} at {ta} and {b} at {tb}.', '{a} στις {ta} και {b} στις {tb}.'],
  what_am: ['What Is This, AM?', 'Τι Είναι Αυτό, Πρωί;', 'After ten workouts in a row that started at 18:00 or later, finish one that started before 09:00.', 'Μετά από δέκα συνεχόμενες προπονήσεις που ξεκίνησαν στις 18:00 ή αργότερα, ολοκλήρωσε μία που ξεκίνησε πριν τις 09:00.', '', '', 'After {n} evening workouts in a row.', 'Μετά από {n} βραδινές προπονήσεις στη σειρά.'],
  elephant: ['Elephant in the Room', 'Ελέφαντας στο Δωμάτιο', 'Reach {v} of total logged lifting volume.', 'Φτάσε τον συνολικό όγκο των {v}.', '', '', '{n} lifted in total.', '{n} συνολικά.'],
  whale: ['A Whale of a Time', 'Φάλαινα στα Πέταλα', 'Reach {v} of total logged lifting volume.', 'Φτάσε τον συνολικό όγκο των {v}.', '', '', '{n} lifted in total.', '{n} συνολικά.'],
  summit: ['Summit Meeting', 'Συνάντηση Κορυφής', 'Climb one virtual Everest on the Mountain Climbed stat (your lifting work compared with raising your bodyweight 8,849 m).', 'Ανέβασε έναν εικονικό Έβερεστ στο στατιστικό Βουνό που Ανέβηκε (η δουλειά σου σε σύγκριση με το να σηκώσεις το σωματικό σου βάρος 8.849 μέτρα).', '', '', 'One virtual Everest climbed.', 'Ένας εικονικός Έβερεστ.'],
  one_rep: ['One Rep Man', 'Ο Άνθρωπος της Μίας Επανάληψης', 'Accumulate 1,000 full working reps.', 'Συγκέντρωσε 1.000 πλήρεις επαναλήψεις σετ.', 'The name is getting harder to defend.', 'Το όνομα δυσκολεύει να το υπερασπιστείς.', '{n} full reps.', '{n} πλήρεις επαναλήψεις.'],
  side_quest: ['Side Quest', 'Δευτερεύουσα Αποστολή', 'Complete working sets on ten different exercises.', 'Ολοκλήρωσε σετ σε δέκα διαφορετικές ασκήσεις.', '', '', '{n} different exercises.', '{n} διαφορετικές ασκήσεις.'],
  know_move: ['I Know a Move', 'Ξέρω μια Κίνηση', 'Complete working sets on 50 different exercises.', 'Ολοκλήρωσε σετ σε 50 διαφορετικές ασκήσεις.', '', '', '{n} different exercises.', '{n} διαφορετικές ασκήσεις.'],
  four_elements: ['Master of All Four Elements', 'Κύριος των Τεσσάρων Στοιχείων', 'Complete a barbell, dumbbell, machine and bodyweight working set in one workout.', 'Ολοκλήρωσε σετ με μπάρα, αλτήρες, μηχάνημα και σωματικό βάρος στην ίδια προπόνηση.', '', '', 'Barbell, dumbbell, machine and bodyweight in one workout.', 'Μπάρα, αλτήρες, μηχάνημα και σωματικό βάρος σε μία προπόνηση.'],
  tour: ['Tour of Duty', 'Θητεία', 'On three different workouts, log exactly two, exactly three and exactly four working sets of the same exercise.', 'Σε τρεις διαφορετικές προπονήσεις, κατάγραψε ακριβώς δύο, τρία και τέσσερα σετ της ίδιας άσκησης.', '', '', '{x}: two, three and four sets.', '{x}: δύο, τρία και τέσσερα σετ.'],
  gotta_rep: ['Gotta Rep ’Em All', 'Να τις Κάνεις Όλες', 'Log every full-rep count from 1 to 12 on one exercise.', 'Κατάγραψε κάθε αριθμό πλήρων επαναλήψεων από 1 έως 12 σε μία άσκηση.', '', '', '{x}: 1 to 12 reps.', '{x}: 1 έως 12 επαναλήψεις.'],
  answer_42: ['The Answer Is 42', 'Η Απάντηση Είναι 42', 'Finish a workout with exactly 42 full working reps across at least three exercises.', 'Ολοκλήρωσε προπόνηση με ακριβώς 42 πλήρεις επαναλήψεις σε τουλάχιστον τρεις ασκήσεις.', '', '', '42 reps across {n} exercises.', '42 επαναλήψεις σε {n} ασκήσεις.'],
  tenet: ['Tenet', 'Tenet', 'Do your working sets in an order that reads the same forwards and backwards. Repeated sets of one exercise count once.', 'Κάνε τα σετ σου με σειρά που διαβάζεται ίδια από μπρος και από πίσω. Τα διαδοχικά σετ της ίδιας άσκησης μετράνε μία φορά.', '', '', '{l}', '{l}'],
  other_left: ['The Other Left', 'Το Άλλο Αριστερό', 'On one exercise, do more reps on the left than the right, then more on the right than the left on the next pair, at the same load.', 'Σε μία άσκηση, κάνε περισσότερες επαναλήψεις αριστερά από δεξιά και στο επόμενο ζευγάρι περισσότερες δεξιά από αριστερά, με το ίδιο βάρος.', '', '', '{x} at {w}: {a}; then {b}.', '{x} με {w}: {a}· μετά {b}.'],
  band: ['The Band’s Back Together', 'Το Συγκρότημα Ξαναενώθηκε', 'Repeat the same ordered lineup of at least three exercises after 30 full days without it.', 'Επανέλαβε την ίδια σειρά τουλάχιστον τριών ασκήσεων μετά από 30 πλήρεις ημέρες χωρίς αυτήν.', '', '', '{l}, after {n} days.', '{l}, μετά από {n} ημέρες.'],
  know_guy: ['Hey, I Know That Guy!', 'Ε, Τον Ξέρω Αυτόν!', 'On workout #100 or any later multiple of 100, include the exercise that opened your very first workout.', 'Στην προπόνηση #100 ή σε κάθε επόμενο πολλαπλάσιο του 100, συμπερίλαβε την άσκηση που άνοιξε την πρώτη σου προπόνηση.', '', '', '{x}, the opener of workout #1, again in workout #{n}.', 'Η άσκηση «{x}», το άνοιγμα της προπόνησης #1, ξανά στην προπόνηση #{n}.']
};
Object.keys(ACH_TEXT).forEach(id => { const a = ACH_TEXT[id]; S['an_' + id] = [a[0], a[1]]; S['ac_' + id] = [a[2], a[3]]; if(a[4]) S['af_' + id] = [a[4], a[5]]; S['ae_' + id] = [a[6], a[7]]; });
Object.assign(S, {
  achBtn: ['Achievements', 'Επιτεύγματα'], achOf: ['{a} of {b} earned', '{a} από {b} κερδισμένα'], achAll: ['All', 'Όλα'], achEarned: ['Earned', 'Κερδισμένα'], achLocked: ['Locked', 'Κλειδωμένα'],
  achHidden: ['Hidden achievement', 'Κρυφό επίτευγμα'], achUnlocked: ['Achievement unlocked', 'Ξεκλειδώθηκε επίτευγμα'], achUnlockedSecret: ['Secret achievement unlocked', 'Ξεκλειδώθηκε μυστικό επίτευγμα'],
  achMore: ['+{n} more', '+{n} ακόμα'], achDismiss: ['Dismiss Achievement', 'Κλείσιμο Επιτεύγματος'], achDetailTitle: ['Achievements Earned', 'Επιτεύγματα'], achHow: ['How You Earn It', 'Πώς Κερδίζεται'],
  achDid: ['What You Did', 'Τι Έκανες'], achOn: ['Earned {d}', 'Κερδήθηκε {d}'], achCatch: ['{n} from your history', '{n} από το ιστορικό σου'], achCatchSecret: ['Achievements found', 'Βρέθηκαν επιτεύγματα'],
  achOpen: ['Open Achievement Details', 'Άνοιγμα Λεπτομερειών Επιτεύγματος'], achSecretCard: ['Secret Achievement', 'Μυστικό Επίτευγμα'], achEmpty: ['Nothing here yet.', 'Δεν υπάρχει τίποτα ακόμα.'], achSub: ['Earned from your own workouts. Nothing is ever taken away.', 'Κερδίζονται από τις δικές σου προπονήσεις. Τίποτα δεν αφαιρείται ποτέ.'],
  achLeft: ['left', 'αριστερά'], achRight: ['right', 'δεξιά']
});

Object.assign(S, {   // Social Hub: twelve more Stats (title stt_<id>, subtitle sts_<id>) and the View All picker
  stt_extraReps: ['Extra Rep Club', 'Λέσχη Επιπλέον Επανάληψης'], sts_extraReps: ['Times you beat your earlier reps at the same weight.', 'Φορές που ξεπέρασες τις προηγούμενες επαναλήψεις με το ίδιο βάρος.'],
  stt_opener: ['The Opening Act', 'Το Εναρκτήριο Νούμερο'], sts_opener: ['Opened {n} of your last {m} workouts.', 'Άνοιξε {n} από τις τελευταίες {m} προπονήσεις.'],
  stt_pair: ['Partners in Iron', 'Συνεργάτες στο Σίδερο'], sts_pair: ['Together in {n} workouts.', 'Μαζί σε {n} προπονήσεις.'],
  stt_podium: ['Crowded Podium', 'Κατάμεστο Βάθρο'], sts_podium: ['Exercises with a record in one workout, {d}.', 'Ασκήσεις με ρεκόρ σε μία προπόνηση, {d}.'],
  stt_flyer: ['Frequent Flyer', 'Σταθερός Επιβάτης'], sts_flyer: ['In {n} of your last {m} workouts.', 'Σε {n} από τις τελευταίες {m} προπονήσεις.'],
  stt_numbers: ['The Numbers Game', 'Το Παιχνίδι των Αριθμών'], sts_numbers: ['{n}% of your working sets in your last {m} workouts.', '{n}% των σετ σου στις τελευταίες {m} προπονήσεις.'],
  stt_cue: ['Right on Cue', 'Ακριβώς στην Ώρα'], sts_cue: ['You started {n} of your last {m} workouts in this hour.', 'Ξεκίνησες {n} από τις τελευταίες {m} προπονήσεις σε αυτή την ώρα.'],
  stt_newMgmt: ['Under New Management', 'Υπό Νέα Διεύθυνση'], sts_newMgmt: ['In {a} workouts in the last 30 days, up from {b}.', 'Σε {a} προπονήσεις τις τελευταίες 30 ημέρες, από {b}.'],
  stt_prMiles: ['Frequent PR Miles', 'Μίλια Ρεκόρ'], sts_prMiles: ['Different exercises with a record in the last 30 days.', 'Διαφορετικές ασκήσεις με ρεκόρ τις τελευταίες 30 ημέρες.'],
  stt_longGame: ['The Long Game', 'Η Μακριά Διαδρομή'], sts_longGame: ['From the first set to a new record on {n}.', 'Από το πρώτο σετ μέχρι νέο ρεκόρ στην άσκηση {n}.'],
  stt_allReps: ['All Reps Accounted For', 'Όλες οι Επαναλήψεις Μετρημένες'], sts_allReps: ['Every full working rep, bodyweight included.', 'Κάθε πλήρης επανάληψη σετ, και με σωματικό βάρος.'],
  stt_split: ['The Usual Split', 'Το Συνηθισμένο Πρόγραμμα'], sts_split: ['Your most common training days a week over the last 8 full weeks.', 'Οι πιο συνηθισμένες ημέρες προπόνησης την εβδομάδα στις τελευταίες 8 πλήρεις εβδομάδες.'],
  stUnitYears: ['years', 'χρόνια'], stUnitMonths: ['months', 'μήνες'],
  stViewAll: ['View All Stats', 'Προβολή Όλων των Στατιστικών'], stAllTitle: ['All Stats', 'Όλα τα Στατιστικά'], stAllSub: ['Pin up to {m} to keep them on your Hub ({n} pinned). The rest change every 24 hours.', 'Καρφίτσωσε έως {m} για να μένουν στο Hub ({n} καρφιτσωμένα). Τα υπόλοιπα αλλάζουν κάθε 24 ώρες.'],
  stSearch: ['Search Stats', 'Αναζήτηση Στατιστικών'], stAllNone: ['No stats match.', 'Κανένα στατιστικό δεν ταιριάζει.']
});
Object.assign(S, {   // Refinement Patch 01 (#57): the short label of the Create a Workout button, so it and the Gym Coach pill fit the width of the bottom bar
  createShort: ['Create', 'Δημιουργία']
});
Object.assign(S, {   // Refinement Patch 10 (#25): correct a past workout (everything except the date; achievements stay as earned live)
  heEdit: ['Edit Workout', 'Επεξεργασία Προπόνησης'], heTitle: ['Edit Past Workout', 'Αλλαγή Προπόνησης'],
  heDateNote: ['The date stays as it is.', 'Η ημερομηνία μένει ίδια.'], heMins: ['Minutes', 'Λεπτά'],
  heKg: ['Kg', 'Κιλά'], heReps: ['Reps', 'Επαν.'], heSec: ['Seconds', 'Δευτ.'], heTypeL: ['Set Type', 'Τύπος Σετ'],
  heAddSet: ['Add Set', 'Νέο Σετ'], heAddEx: ['Add Exercise', 'Νέα Άσκηση'], heDelSet: ['Remove Set', 'Αφαίρεση Σετ'], heDelEx: ['Remove Exercise', 'Αφαίρεση Άσκησης'],
  heNoSets: ['No sets: this exercise is left out when you save.', 'Χωρίς σετ: η άσκηση δεν θα αποθηκευτεί.'],
  heNote: ['Records, ranks, recovery and stats update from your changes. Achievements are only earned in live workouts.', 'Ρεκόρ, κατατάξεις, αποκατάσταση και στατιστικά ενημερώνονται. Τα επιτεύγματα κερδίζονται μόνο σε ζωντανές προπονήσεις.'],
  heBadMins: ['Minutes must be a whole number from 1 to 600.', 'Τα λεπτά πρέπει να είναι ακέραιος από 1 έως 600.'],
  heEmpty: ['A workout needs at least one set.', 'Μια προπόνηση χρειάζεται τουλάχιστον ένα σετ.'],
  heBadReps: ['Reps must be more than 0.', 'Οι επαναλήψεις πρέπει να είναι πάνω από 0.'], heBadTime: ['Time must be more than 0.', 'Ο χρόνος πρέπει να είναι πάνω από 0.'],
  heBadKg: ['Kg must be a number from 0 to 1000.', 'Τα κιλά πρέπει να είναι αριθμός από 0 έως 1000.'],
  heBadRir: ['RIR must be a whole number from 0 to 5.', 'Το RIR πρέπει να είναι ακέραιος από 0 έως 5.'],
  heBadNum: ['Check the highlighted number.', 'Έλεγξε τον επισημασμένο αριθμό.'],
  heSaved: ['Workout updated.', 'Η προπόνηση ενημερώθηκε.'], heFail: ['Could not save. Nothing was changed.', 'Δεν αποθηκεύτηκε. Δεν άλλαξε τίποτα.']
});
Object.assign(S, {   // Refinement patch 12 (#5): Workouts tile range toggle
  ghRangeT: ['Sets Range', 'Περίοδος Σετ'], ghRangeM: ['Monthly', 'Μηνιαία'], ghHams: ['Hams', 'Οπίσθιοι'], ghSetsL: ['Sets', 'Σετ'], ghULT: ['Upper Or Lower Body', 'Άνω Ή Κάτω Σώμα'], ghUpper: ['Upper Body', 'Άνω Σώμα'], ghLower: ['Lower Body', 'Κάτω Σώμα'], ghUp: ['U', 'Α'], ghLo: ['L', 'Κ'], spiderT: ['Workouts Chart Period', 'Περίοδος Γραφήματος Προπόνησης'], spWeek: ['Weekly', 'Εβδομαδιαία'], spMonth: ['Monthly', 'Μηνιαία'], spYear: ['Yearly', 'Ετήσια'], spiderNote: ['Sets counted on the Workouts spider chart: the last 7 days, 30 days, 365 days, or every workout you have saved. Only completed sets count.', 'Σετ στο γράφημα Προπόνησης: οι τελευταίες 7, 30, 365 ημέρες ή όλες οι αποθηκευμένες προπονήσεις. Μετρούν μόνο τα ολοκληρωμένα σετ.'], ghRangeA: ['All Time', 'Συνολικά'], ghPerW: ['7 Days', '7 Ημέρες'], ghPerM: ['30 Days', '30 Ημέρες'], ghPerY: ['1 Year', '1 Έτος'],
  ghNoSetsM: ['No sets done in this period', 'Κανένα σετ σε αυτή την περίοδο'], ghNoSets: ['No sets done yet', 'Κανένα σετ ακόμα'] });
Object.assign(S, {   // Refinement Patch 39 (#43): the coaches change logged foods / the running workout when clearly asked (Undo on the card)
  gciOpRange: ['Rep range: {b} (now {a})', 'Εύρος επαναλήψεων: {b} (τώρα {a})'],
  gciOpRest: ['{n} for the sets still to do; the {a} done stay', '{n} για τα σετ που μένουν· τα {a} που έγιναν μένουν'],
  gcaWhich: ['Which exercise?', 'Ποια άσκηση;'], gcaAgainQ: ['I just did that. Do it again?', 'Μόλις το έκανα. Να το ξανακάνω;'], gcaAgain: ['Do It Again', 'Ξανά'],
  gcaNoEx: ['{q} is not in this workout, so nothing changed.', 'Το {q} δεν είναι σε αυτή την προπόνηση, οπότε δεν άλλαξε τίποτα.'],
  gcaNoCur: ['No exercise is still open in this workout, so nothing changed.', 'Καμία άσκηση δεν είναι ανοιχτή σε αυτή την προπόνηση, οπότε δεν άλλαξε τίποτα.'],
  gcaUnknown: ['I do not know an exercise called {q}, so nothing changed.', 'Δεν ξέρω άσκηση με το όνομα {q}, οπότε δεν άλλαξε τίποτα.'],
  gcaHave: ['{q} is already in this workout.', 'Το {q} είναι ήδη σε αυτή την προπόνηση.'],
  gcaBadReps: ['Reps need to be 1 to 50 (or a range like 8-12), so nothing changed.', 'Οι επαναλήψεις πρέπει να είναι 1 έως 50 (ή εύρος όπως 8-12), οπότε δεν άλλαξε τίποτα.'],
  gcaBadSets: ['Sets need to be 1 to 10, so nothing changed.', 'Τα σετ πρέπει να είναι 1 έως 10, οπότε δεν άλλαξε τίποτα.'],
  gcaSetsDone: ['{n} sets are already done, so it cannot go below {n}. Nothing changed.', 'Έχουν γίνει ήδη {n} σετ, οπότε δεν γίνεται λιγότερα από {n}. Δεν άλλαξε τίποτα.'],
  gcaBadW: ['That weight does not look right (0 to 500 kg), so nothing changed.', 'Αυτό το βάρος δεν φαίνεται σωστό (0 έως 500 κιλά), οπότε δεν άλλαξε τίποτα.'],
  gcaCant: ['That change does not fit this workout, so nothing changed.', 'Αυτή η αλλαγή δεν ταιριάζει σε αυτή την προπόνηση, οπότε δεν άλλαξε τίποτα.'],
  gcaNoneLeft: ['All sets of {a} are done, so there is nothing left to swap. Add {b} as a new exercise?', 'Όλα τα σετ του {a} έγιναν, οπότε δεν μένει κάτι να αλλάξει. Να προστεθεί το {b} ως νέα άσκηση;'],
  fceDel: ['Deleted', 'Διαγράφηκε'], fceChg: ['Changed', 'Άλλαξε'], fceThis: ['This One', 'Αυτό'],
  fceWhich: ['You logged {n} more than once. Which one?', 'Έχεις καταγράψει {n} πάνω από μία φορά. Ποιο από όλα;'],
  fceNone: ['I cannot find {n} in the foods logged for {d}, so nothing changed.', 'Δεν βρίσκω {n} στα φαγητά που καταγράφηκαν για {d}, οπότε δεν άλλαξε τίποτα.'],
  fceQty: ['How much was it, in grams? Or say half. Nothing changed yet.', 'Πόσο ήταν, σε γραμμάρια; Ή πες μισό. Δεν άλλαξε τίποτα ακόμα.'],
  fceUnit: ['{n} is logged in {u}, so tell me the amount in {u}. Nothing changed.', 'Το {n} είναι καταγραμμένο σε {u}, οπότε πες μου την ποσότητα σε {u}. Δεν άλλαξε τίποτα.'],
  fceBad: ['That amount does not look right, so nothing changed.', 'Αυτή η ποσότητα δεν φαίνεται σωστή, οπότε δεν άλλαξε τίποτα.'],
  fceStale: ['That food changed in the meantime, so nothing changed.', 'Αυτό το φαγητό άλλαξε στο μεταξύ, οπότε δεν άλλαξε τίποτα.'],
  fceOff: ['I could not read that change right now, so nothing changed. Try: delete the coffee, I had half the rice, change the chicken to 150 g.', 'Δεν μπόρεσα να διαβάσω αυτή την αλλαγή τώρα, οπότε δεν άλλαξε τίποτα. Δοκίμασε: σβήσε τον καφέ, έφαγα το μισό ρύζι, άλλαξε το κοτόπουλο σε 150 γρ.'],
  fceFromTo: ['{a} → {b}', '{a} → {b}'], fceToday: ['today', 'σήμερα'], fceYday: ['yesterday', 'χθες'], fceDay: ['this day', 'αυτή τη μέρα']
});

Object.assign(S, {   // Refinement patch 40: Recipes 2.0 (preset tiles, Suggest Recipe, servings, shopping, logging)
  rpPresets: ['Preset Recipes', 'Έτοιμες Συνταγές'], rpPerServing: ['Per serving', 'Ανά μερίδα'], rpServings: ['Servings', 'Μερίδες'],
  rpNutFull: ['Calories and macros are worked out from your food list.', 'Οι θερμίδες και τα macros υπολογίζονται από τη λίστα τροφίμων σου.'],
  rpNutEst: ['Estimate: not found in your food list, so left out: {m}.', 'Εκτίμηση: δεν βρέθηκαν στη λίστα τροφίμων και παραλείφθηκαν: {m}.'],
  rpNutNone: ['No calories or macros: none of the ingredients were found in your food list.', 'Χωρίς θερμίδες ή macros: κανένα υλικό δεν βρέθηκε στη λίστα τροφίμων σου.'],
  rpSave: ['Save Recipe', 'Αποθήκευση Συνταγής'], rpSaved: ['{n} saved to Recipes', 'Η συνταγή {n} αποθηκεύτηκε'], rpSaveFix: ['Pick the foods that were not found, then save.', 'Διάλεξε τα τρόφιμα που δεν βρέθηκαν και μετά αποθήκευσε.'],
  rpShop: ['Add To Shopping List', 'Προσθήκη στη Λίστα Αγορών'], rpShopDone: ['{a} added to Shopping · {s} already covered', '{a} προστέθηκαν στις Αγορές · {s} ήδη καλύπτονται'],
  rpLog: ['Log One Serving', 'Καταγραφή Μίας Μερίδας'], rpLogQ: ['Log one serving of {n} (about {k} kcal)?', 'Να καταγραφεί μία μερίδα {n} (περίπου {k} kcal);'], rpLogged: ['One serving of {n} logged', 'Καταγράφηκε μία μερίδα {n}'],
  rpBad: ['That answer was not a usable recipe, so nothing was saved. Try again.', 'Η απάντηση δεν ήταν έγκυρη συνταγή, οπότε δεν αποθηκεύτηκε τίποτα. Δοκίμασε ξανά.'],
  rpMore: ['Fewer servings', 'Λιγότερες μερίδες'], rpLess: ['More servings', 'Περισσότερες μερίδες'], rpAi: ['AI recipe', 'Συνταγή AI'], rpPreset: ['Preset', 'Έτοιμη'],
});
Object.assign(S, {   // Refinement patches 32 / 35: Food Library total, Shopping Coach
  totSaved: ['Total Saved Foods :', 'Σύνολο Αποθηκευμένων Τροφίμων :'],
  coachShop: ['Shopping Coach', 'Βοηθός Αγορών'],
  coachShopHi: ['Ask me what to buy: I know your fridge, your usual foods and your goals.', 'Ρώτα με τι να αγοράσεις: ξέρω το ψυγείο σου, τα συνηθισμένα σου τρόφιμα και τους στόχους σου.'] });
Object.assign(S, {   // Create a Workout: Add chooser + name asked at Save
  tnAdd: ['Add Workout', 'Νέα Προπόνηση'], tnEmpty: ['Empty Workout', 'Κενή Προπόνηση'], tnSaved: ['Use Saved Workout', 'Χρήση Αποθηκευμένης Προπόνησης'],
  tnNameT: ['Name This Workout', 'Όνομα Προπόνησης'], tnNoSaved: ['No saved workouts yet.', 'Δεν υπάρχουν αποθηκευμένες προπονήσεις ακόμα.'] });
Object.assign(S, {   // Exercise card redesign (owner note C5b): press and hold a part of the exercise card for this explanation card at the bottom
  lpRank: ['Rank Badge', 'Σήμα Κατάταξης'], lpRankS: ['Your rank for this lift. Tap it to see how far the next rank is.', 'Η κατάταξή σου σε αυτή την άσκηση. Πάτα το για να δεις πόσο απέχει η επόμενη.'],
  lpAtt: ['Leaderboard Attempt', 'Προσπάθεια Κατάταξης'], lpAttS: ['Turn it on to log a single all-out attempt for the leaderboard.', 'Άναψέ το για να καταγράψεις μία μέγιστη προσπάθεια για την κατάταξη.'],
  lpSore: ['Sore Muscle Warning', 'Προειδοποίηση Πονεμένου Μυός'], lpSoreS: ['The muscle this exercise trains is still recovering. Tap it for how long.', 'Ο μυς που δουλεύει αυτή η άσκηση ακόμα αναρρώνει. Πάτα το για να δεις πόσο.'],
  lpGear: ['Exercise Settings', 'Ρυθμίσεις Άσκησης'], lpGearS: ['Choose what this card shows: rank, pills, set markers, sounds and more.', 'Διάλεξε τι δείχνει η κάρτα: κατάταξη, κουμπιά, σημάδια γύρων, ήχους και άλλα.'],
  lpName: ['Exercise Name', 'Όνομα Άσκησης'], lpNameS: ['Tap it for the exercise details.', 'Πάτα το για τις λεπτομέρειες της άσκησης.'],
  lpUni: ['L | R Pill', 'Κουμπί L | R'], lpUniS: ['One side at a time: a Left row and a Right row for each set.', 'Μία πλευρά τη φορά: μια γραμμή Αριστερά και μια Δεξιά σε κάθε γύρο.'],
  lpForm: ['Form', 'Τεχνική'], lpFormS: ['How to do the exercise, the common mistakes and the muscles it works.', 'Πώς γίνεται η άσκηση, τα συνηθισμένα λάθη και οι μύες που δουλεύει.'],
  lpSwap: ['Swap', 'Αλλαγή'], lpSwapS: ['Swap this exercise for another one that trains the same muscle.', 'Άλλαξε την άσκηση με άλλη που δουλεύει τον ίδιο μυ.'],
  lpTip: ['Suggestion', 'Πρόταση'], lpTipS: ['A suggested weight and reps. Grey is a plain suggestion, your colour means ready to go up, red means go lighter.', 'Προτεινόμενο βάρος και επαναλήψεις. Γκρι είναι απλή πρόταση, το χρώμα σου σημαίνει έτοιμος να ανέβεις, κόκκινο σημαίνει πιο ελαφριά.'],
  lpSet: ['Set Number', 'Αριθμός Γύρου'], lpSetS: ['Tap it to mark the set as a warm-up, failure or drop set.', 'Πάτα το για να σημειώσεις τον γύρο ως ζέσταμα, αποτυχία ή drop set.'],
  lpKg: ['Kg', 'Κιλά'], lpKgS: ['The weight you lift, with minus and plus. Grey is a hint from last time; your colour is what you typed.', 'Το βάρος που σηκώνεις, με πλην και συν. Γκρι είναι υπόδειξη από την προηγούμενη φορά· το χρώμα σου είναι ό,τι έγραψες.'],
  lpReps: ['Reps', 'Επαναλήψεις'], lpRepsS: ['The repetitions you do, with minus and plus. Grey is a hint; your colour is what you typed.', 'Οι επαναλήψεις που κάνεις, με πλην και συν. Γκρι είναι υπόδειξη· το χρώμα σου είναι ό,τι έγραψες.'],
  lpHalf: ['Half Reps', 'Μισές Επαναλήψεις'], lpHalfS: ['Extra half repetitions at the end of the set. Tap the number for the wheel.', 'Επιπλέον μισές επαναλήψεις στο τέλος του γύρου. Πάτα τον αριθμό για τη ρόδα.'],
  lpNeg: ['Negatives', 'Αρνητικές'], lpNegS: ['Slow lowering repetitions after the set. Tap the number for the wheel.', 'Αργές επαναλήψεις κατεβάσματος μετά τον γύρο. Πάτα τον αριθμό για τη ρόδα.'],
  lpRir: ['Reps In Reserve', 'Εφεδρικές Επαναλήψεις'], lpRirS: ['How many more reps you could have done: tap a number or slide the marker.', 'Πόσες ακόμα επαναλήψεις θα μπορούσες να κάνεις: πάτα έναν αριθμό ή σύρε τον δείκτη.'],
  lpTick: ['Finish Set', 'Τέλος Γύρου'], lpTickS: ['Saves the set and starts its rest timer. Tap again to reopen it.', 'Αποθηκεύει τον γύρο και ξεκινά το διάλειμμα. Πάτα ξανά για να τον ανοίξεις.'],
  lpAdd: ['New Set', 'Νέος Γύρος'], lpAddS: ['Adds another set to this exercise.', 'Προσθέτει έναν ακόμα γύρο στην άσκηση.'],
  tipRep: ['Same weight today: {w} kg, aim for {r} reps', 'Ίδια κιλά σήμερα: {w} kg, στόχος {r} επαναλήψεις'],
  tipConv: ['New rep range: try {w} kg for {r} reps', 'Νέο εύρος επαναλήψεων: δοκίμασε {w} kg για {r} επαναλήψεις'],
  tipUp: ['Ready to go up: try {w} kg for {r} reps', 'Έτοιμος να ανέβεις: δοκίμασε {w} kg για {r} επαναλήψεις'],
  tipLight: ['Go lighter today: {w} kg for {r} reps', 'Πιο ελαφριά σήμερα: {w} kg για {r} επαναλήψεις'],
  tipLightWk: ['Light Week: {w} kg for {r} easy reps', 'Ελαφριά Εβδομάδα: {w} kg για {r} άνετες επαναλήψεις'], tipLightWkBw: ['Light Week: {r} easy reps', 'Ελαφριά Εβδομάδα: {r} άνετες επαναλήψεις'],
  tipTired: ['These muscles are already tired today: try {w} kg for {r} reps', 'Αυτοί οι μύες είναι ήδη κουρασμένοι σήμερα: δοκίμασε {w} kg για {r} επαναλήψεις'],
  tipBack: ['Back after a break: start with {w} kg for {r} reps', 'Επιστροφή μετά από διάλειμμα: ξεκίνα με {w} kg για {r} επαναλήψεις'],
  tipSore: ['{m} is still recovering: go lighter today', '{m}: ακόμα αναρρώνει, πιο ελαφριά σήμερα'],
  lpbTip: ['Tip', 'Συμβ.'], lpbHalf: ['Half', 'Μισές'], lpbNeg: ['Neg', 'Αρν.'],
  lpEnd: ['End Exercise', 'Τέλος Άσκησης'], lpEndS: ['Finishes this exercise. You can reopen it later.', 'Τελειώνει αυτή την άσκηση. Μπορείς να την ξανανοίξεις αργότερα.'] });
Object.assign(S, {   // Exercise Settings redesign (handoff part 02, owner notes A2, B, B6, H12, H17)
  exsBackL: ['Back', 'Πίσω'], exsAll: ['All Exercises', 'Όλες Οι Ασκήσεις'], exsOne: ['This Exercise Only', 'Μόνο Αυτή Η Άσκηση'], exsReset: ['Use All Exercises', 'Χρήση Όλων Των Ασκήσεων'],
  exsPrevT: ['Live Preview', 'Ζωντανή Προεπισκόπηση'], exsPrevS: ['Tap an item to turn it off. Hold to see what it does.', 'Πάτα ένα στοιχείο για να το κλείσεις. Κράτα το για να δεις τι κάνει.'],
  exsMarksT: ['Set Markers', 'Σήματα Γύρων'], exsMarksH: ['Tap a marker to stop offering it when you tap a set number.', 'Πάτα ένα σήμα για να μην προσφέρεται όταν πατάς τον αριθμό γύρου.'],
  mkFD: ['Failure Drop Set', 'Drop Set Μέχρι Αποτυχία'], exsSoundC: ['Workout Sounds', 'Ήχοι Προπόνησης'], exsUniC: ['Unilateral Set Finishing', 'Ολοκλήρωση Μονόπλευρου Γύρου'],
  exsUniNote: ['Unilateral Set Finishing combines the two ticks into one that finishes both sides.', 'Η Ολοκλήρωση Μονόπλευρου Γύρου ενώνει τα δύο τικ σε ένα που ολοκληρώνει και τις δύο πλευρές.'],
  kgStepT: ['Kg Step', 'Βήμα Kg'], kgAuto: ['Auto', 'Αυτόμ.'], exsSharedT: ['This applies to all exercises.', 'Αυτό ισχύει για όλες τις ασκήσεις.'], lpAlways: ['Always on.', 'Πάντα ενεργό.'],
  lpMach: ['Machine Position', 'Θέση Μηχανήματος'], lpMachS: ['Your saved seat and lever positions for this machine. Switching it off hides it on every exercise.', 'Οι αποθηκευμένες θέσεις καθίσματος και μοχλών για αυτό το μηχάνημα. Αν το κλείσεις, κρύβεται σε όλες τις ασκήσεις.'],
  lpAttach: ['Attachment', 'Εξάρτημα'], lpAttachS: ['The handle or bar you use on this exercise (rope, V-bar, straight bar and so on). Switching it off hides it on every exercise.', 'Η λαβή ή μπάρα που χρησιμοποιείς σε αυτή την άσκηση (σχοινί, λαβή V, ίσια μπάρα κ.λπ.). Αν το κλείσεις, κρύβεται σε όλες τις ασκήσεις.'],
  lpW: ['Warm-Up', 'Προθέρμανση'], lpWS: ['Lets you mark a set as a warm-up so it does not count as a working set.', 'Σημειώνεις έναν γύρο ως προθέρμανση για να μη μετράει ως κανονικός.'],
  lpF: ['Failure', 'Αποτυχία'], lpFS: ['Lets you mark a set as taken to failure.', 'Σημειώνεις έναν γύρο ως γύρο μέχρι αποτυχία.'],
  lpD: ['Drop Set', 'Drop Set'], lpDS: ['Lets you mark a drop set: the same set again with less weight.', 'Σημειώνεις drop set: ο ίδιος γύρος ξανά με λιγότερο βάρος.'],
  lpFD: ['Failure Drop Set', 'Drop Set Μέχρι Αποτυχία'], lpFDS: ['Lets you mark a drop set that is taken to failure.', 'Σημειώνεις drop set που πάει μέχρι αποτυχία.'],
  lpSound: ['Workout Sounds', 'Ήχοι Προπόνησης'], lpSoundS: ['A bell when the rest ends and a soft tone when the workout is finished. A silent phone stays silent.', 'Ένα καμπανάκι όταν τελειώνει το διάλειμμα και ένας απαλός ήχος στο τέλος της προπόνησης. Το αθόρυβο κινητό μένει αθόρυβο.'],
  lpUniBoth: ['Unilateral Set Finishing', 'Ολοκλήρωση Μονόπλευρου Γύρου'], lpUniBothS: ['On a Left | Right exercise, one tick finishes both the left and the right set.', 'Σε άσκηση Αριστερά | Δεξιά, ένα τικ ολοκληρώνει και τον αριστερό και τον δεξί γύρο.'],
  lpKgStep: ['Kg Step', 'Βήμα Kg'], lpKgStepS: ['How much minus and plus change the weight. Auto picks a step that suits the equipment.', 'Πόσο αλλάζουν το βάρος το πλην και το συν. Το Αυτόματο διαλέγει βήμα ανάλογα με τον εξοπλισμό.'] });
Object.assign(S, {   // Machine Position window (handoff part 04, owner notes G2, H11): names checked against manufacturer and gym guides
  mpTitle: ['Machine Position', 'Θέση Μηχανής'], mpYours: ['Your Positions', 'Οι Θέσεις Σου'], mpYoursS: ['Tap a position below to add it', 'Πάτα μια θέση παρακάτω για να την προσθέσεις'],
  mpAdd: ['Add Positions', 'Προσθήκη Θέσεων'], mpAddS: ['Suggested for this machine', 'Προτείνονται για αυτό το μηχάνημα'], mpMore: ['More positions', 'Περισσότερες θέσεις'],
  mpOwn: ['Your Own', 'Δική Σου'], mpOwnPh: ['Name Your Own', 'Δώσε Όνομα'], mpOwnAdd: ['Add', 'Προσθήκη'], mpNote: ['Note', 'Σημείωση'], mpNotePh: ['For example: pull the pin until it clicks', 'Π.χ. τράβα την ασφάλεια μέχρι να κάνει κλικ'],
  mpSave: ['Save', 'Αποθήκευση'], mpEdit: ['Edit', 'Επεξεργασία'], mpSetAt: ['Set At:', 'Θέση:'], mpEmpty: ['Nothing added yet', 'Δεν έχει προστεθεί τίποτα'], mpNone: ['No positions saved', 'Δεν υπάρχουν αποθηκευμένες θέσεις'],
  mpSaved: ['Positions saved for {n}', 'Οι θέσεις αποθηκεύτηκαν για {n}'], mpLower: ['Lower {n}', 'Χαμηλότερα {n}'], mpHigher: ['Higher {n}', 'Ψηλότερα {n}'],
  mp_seat_height: ['Seat Height', 'Ύψος Καθίσματος'], mp_seat_distance: ['Seat Distance', 'Απόσταση Καθίσματος'], mp_seat_angle: ['Seat Angle', 'Κλίση Καθίσματος'],
  mp_back_pad: ['Back Pad', 'Μαξιλάρι Πλάτης'], mp_backrest_angle: ['Backrest Angle', 'Κλίση Πλάτης'], mp_chest_pad: ['Chest Pad', 'Μαξιλάρι Στήθους'],
  mp_thigh_pad: ['Thigh Pad', 'Μαξιλάρι Μηρών'], mp_knee_pad: ['Knee Pad', 'Μαξιλάρι Γονάτων'], mp_shin_pad: ['Shin Pad', 'Μαξιλάρι Κνήμης'],
  mp_foot_plate: ['Foot Plate', 'Πλάκα Ποδιών'], mp_foot_position: ['Foot Position', 'Θέση Ποδιών'], mp_handle_height: ['Handle Height', 'Ύψος Λαβής'],
  mp_handle_width: ['Handle Width', 'Πλάτος Λαβής'], mp_handle_start: ['Handle Start', 'Αρχή Λαβής'], mp_arm_pad: ['Arm Pad', 'Μαξιλάρι Χεριών'],
  mp_elbow_pad: ['Elbow Pad', 'Μαξιλάρι Αγκώνων'], mp_shoulder_pad: ['Shoulder Pad', 'Μαξιλάρι Ώμων'], mp_start_position: ['Start Position', 'Αρχική Θέση'],
  mp_pulley_height: ['Pulley Height', 'Ύψος Τροχαλίας'], mp_bar_height: ['Bar Height', 'Ύψος Μπάρας'], mp_safety_stops: ['Safety Stops', 'Στοπ Ασφαλείας'], mp_bench_angle: ['Bench Angle', 'Κλίση Πάγκου'] });
Object.assign(S, {   // Attachments menu (handoff parts 05 / 06, owner notes I, H9, H14, H22, H23)
  attTitle: ['Attachments', 'Εξαρτήματα'], attUsing: ['Using', 'Χρησιμοποιείς'], attNone0: ['Nothing picked yet', 'Δεν έχει επιλεγεί'], attPick: ['Tap one to see what it works.', 'Πάτα ένα για να δεις τι δουλεύει.'],
  attMain: ['Main Muscle', 'Κύριος Μυς'], attAlso: ['Also Works', 'Δουλεύει Επίσης'], attUse: ['Use This', 'Χρήση'], attRemove: ['Remove', 'Αφαίρεση'],
  attSaved: ['{n} saved for this exercise', '{n}: αποθηκεύτηκε για αυτή την άσκηση'], attCleared: ['Attachment removed', 'Το εξάρτημα αφαιρέθηκε'],
  attPlain: ['Plain cable end. Nothing shifts, this is the baseline.', 'Σκέτη άκρη καλωδίου. Δεν αλλάζει τίποτα, είναι η βάση.'],
  attNote: ['Your choice is remembered for this exercise and shifts its recovery a little. Records and ranks stay as they are.', 'Η επιλογή σου μένει για αυτή την άσκηση και αλλάζει λίγο την αποκατάστασή της. Ρεκόρ και κατάταξη μένουν ίδια.'],
  att_none: ['No Attachment', 'Χωρίς Εξάρτημα'], att_rope: ['Rope', 'Σχοινί'], att_vbar: ['V-Bar', 'Λαβή V'], att_straight: ['Straight Bar', 'Ίσια Μπάρα'], att_ez: ['EZ Bar', 'Μπάρα EZ'],
  att_lat: ['Lat Bar', 'Μπάρα Έλξεων'], att_single: ['Single Handle', 'Μονή Λαβή'], att_close: ['Close-Grip Handle', 'Στενή Λαβή'], att_ankle: ['Ankle Strap', 'Περιαστραγαλίδα'], att_wide: ['Wide Row Bar', 'Φαρδιά Μπάρα Κωπηλατικής'],
  att_angl: ['Angled Bar, Wide', 'Λοξή Μπάρα, Φαρδιά'], att_angm: ['Angled Bar, Medium', 'Λοξή Μπάρα, Μεσαία'], att_angs: ['Angled Bar, Short', 'Λοξή Μπάρα, Κοντή'],
  att_angc: ['Angled Handle', 'Λοξή Λαβή'], att_neut: ['Neutral-Grip Handle', 'Ουδέτερη Λαβή'] });
Object.assign(S, {   // Form window: the tip for the attachment you picked (part 08; from docs/attachments-research.md)
  attCue_rope: ['Rope: split the ends apart at the end of each rep and keep your elbows still.', 'Σχοινί: άνοιξε τις άκρες στο τέλος κάθε επανάληψης και κράτα τους αγκώνες ακίνητους.'],
  attCue_vbar: ['V-Bar: palms facing each other, elbows close to your body; easier on the wrists.', 'Λαβή V: παλάμες η μία απέναντι στην άλλη, αγκώνες κοντά στο σώμα· πιο φιλικό για τους καρπούς.'],
  attCue_straight: ['Straight Bar: grip about shoulder width, wrists straight, pull or press in a straight line.', 'Ίσια Μπάρα: λαβή στο άνοιγμα των ώμων, ίσιοι καρποί, τράβα ή σπρώξε σε ευθεία.'],
  attCue_ez: ['EZ Bar: hold the angled parts so your wrists sit half turned; kinder to the elbows.', 'Μπάρα EZ: πιάσε τα κεκλιμένα σημεία ώστε οι καρποί να είναι μισογυρισμένοι· πιο ήπια για τους αγκώνες.'],
  attCue_lat: ['Lat Bar: grip a little wider than your shoulders and pull your elbows down and back.', 'Μπάρα Έλξεων: λαβή λίγο πιο ανοιχτή από τους ώμους, τράβα τους αγκώνες κάτω και πίσω.'],
  attCue_single: ['Single Handle: one side at a time; keep your body square and do not twist.', 'Μονή Λαβή: μία πλευρά τη φορά· κράτα το σώμα ίσιο, χωρίς στρίψιμο.'],
  attCue_close: ['Close-Grip Handle: elbows close to your sides, pull to your belly; more lats.', 'Στενή Λαβή: αγκώνες κοντά στο σώμα, τράβα προς την κοιλιά· περισσότερος πλατύς ραχιαίος.'],
  attCue_ankle: ['Ankle Strap: strap above the ankle (or on the wrist for raises); move only from the hip.', 'Περιαστραγαλίδα: δέσε την πάνω από τον αστράγαλο (ή στον καρπό για ανυψώσεις)· κίνηση μόνο από το ισχίο.'],
  attCue_angl: ['Angled Bar, Wide: the bent bar keeps your wrists straight; grip wide and pull your elbows down and back.', 'Λοξή Μπάρα, Φαρδιά: η λυγισμένη μπάρα κρατά τους καρπούς ίσιους· πιάσε φαρδιά και τράβα τους αγκώνες κάτω και πίσω.'],
  attCue_angm: ['Angled Bar, Medium: a little narrower than the wide one; the angle is kind to wrists and elbows.', 'Λοξή Μπάρα, Μεσαία: λίγο πιο στενή από τη φαρδιά· η γωνία είναι ήπια για καρπούς και αγκώνες.'],
  attCue_angs: ['Angled Bar, Short: hands closer together, elbows nearer your sides; more lats.', 'Λοξή Μπάρα, Κοντή: χέρια πιο κοντά, αγκώνες πιο κοντά στο σώμα· περισσότερος πλατύς ραχιαίος.'],
  attCue_angc: ['Angled Handle: hands angled in, elbows by your sides, pull to your belly.', 'Λοξή Λαβή: χέρια γωνιασμένα προς τα μέσα, αγκώνες στα πλάγια, τράβα προς την κοιλιά.'],
  attCue_neut: ['Neutral-Grip Handle: palms face each other, elbows close; easy on the wrists and shoulders.', 'Ουδέτερη Λαβή: παλάμες η μία απέναντι στην άλλη, αγκώνες κοντά· ήπια για καρπούς και ώμους.'],
  attCue_wide: ['Wide Row Bar: elbows out, pull to your lower chest and squeeze your shoulder blades; more upper back.', 'Φαρδιά Μπάρα: αγκώνες έξω, τράβα προς το κάτω στήθος και σφίξε τις ωμοπλάτες· περισσότερη πάνω πλάτη.'] });
Object.assign(S, {   // the attachment dial on a cable card (owner, Dec 2026; replaces the Gym Coach suggestion box): swipe, the tile in the middle is the pick
  attDialL: ['Swipe to pick the attachment', 'Σύρε για να διαλέξεις εξάρτημα'], attDialNo: ['Not Now', 'Όχι Τώρα'], attDialDone: ['Done', 'Έτοιμο'], attDialSaved: ['Saved', 'Αποθηκεύτηκε'],
  attDialMore: ['More: {m}', 'Περισσότερο: {m}'], attDialLess: ['Less: {m}', 'Λιγότερο: {m}'] });
Object.assign(S, {   // Gym Coach: a muscle problem (owner, 2026-11-30): questions when it is unclear, then red (risk of injury) or orange (cramp / strain) on the RECOVERY+ map
  injWhich: ['Which muscle is it?', 'Ποιος μυς είναι;'], injWhichS: ['Tap the one that hurts.', 'Πάτα αυτόν που πονάει.'],
  injQ1: ['Did it start suddenly, with a sharp pain, a pop or a tearing feeling?', 'Ξεκίνησε ξαφνικά, με σουβλιά, ένα «κρακ» ή αίσθηση σκισίματος;'],
  injQ2: ['Is it swollen or bruised, or does it hurt to move or stretch it without any weight?', 'Είναι πρησμένο ή μελανιασμένο, ή πονάει όταν το κουνάς ή το τεντώνεις χωρίς βάρος;'],
  injQ4: ['Is the pain still there when you rest, as bad or worse, hours later?', 'Ο πόνος παραμένει όταν ξεκουράζεσαι, το ίδιο ή χειρότερα, ώρες μετά;'],
  injQ3: ['Is it more like a cramp or a tight, pulling feeling that eases with rest or stretching?', 'Μοιάζει περισσότερο με κράμπα ή σφίξιμο που υποχωρεί με ξεκούραση ή διάταση;'],
  injYes: ['Yes', 'Ναι'], injNo: ['No', 'Όχι'], injAsk: ['Let me check this so you train safely. {m}:', 'Ας το ελέγξουμε για να προπονηθείς με ασφάλεια. {m}:'],
  injRiskT: ['Risk of Injury', 'Κίνδυνος Τραυματισμού'], injMinorT: ['Strain or Cramp', 'Τράβηγμα ή Κράμπα'],
  injRisk: ['{m}: this sounds like a possible injury. Rest it for about {d} days: no training that loads it, no stretching into pain. If it is not clearly better in a few days, or it is badly swollen, see a doctor or physio.', '{m}: ακούγεται σαν πιθανός τραυματισμός. Ξεκούρασέ τον περίπου {d} ημέρες: καμία άσκηση που τον φορτώνει, καμία διάταση μέχρι πόνου. Αν δεν είναι φανερά καλύτερα σε λίγες μέρες ή είναι πολύ πρησμένο, δες γιατρό ή φυσιοθεραπευτή.'],
  injMinor: ['{m}: this sounds like a cramp or a mild strain. Go easy on it for about {d} days and train it again once it feels normal.', '{m}: ακούγεται σαν κράμπα ή ελαφρύ τράβηγμα. Χαλάρωσέ τον περίπου {d} ημέρες και προπόνησέ τον ξανά όταν νιώθει φυσιολογικά.'],
  injFine: ['{m}: that sounds like normal training soreness. RECOVERY+ already counts it; light movement helps.', '{m}: ακούγεται σαν φυσιολογικός πόνος προπόνησης. Το RECOVERY+ ήδη τον υπολογίζει· η ελαφριά κίνηση βοηθάει.'],
  injAfter: ['It shows on your recovery map when this workout ends.', 'Θα φανεί στον χάρτη αποκατάστασης όταν τελειώσει αυτή η προπόνηση.'], injMapNow: ['It is marked on your recovery map.', 'Σημειώθηκε στον χάρτη αποκατάστασης.'],
  injSafe: ['Safe to train in {d} days', 'Ασφαλές για προπόνηση σε {d} ημέρες'], injSafe1: ['Safe to train tomorrow', 'Ασφαλές για προπόνηση αύριο'], injSafe0: ['Safe to train again', 'Ασφαλές για προπόνηση ξανά'],
  injHealed: ['Mark As Healed', 'Σήμανση Ως Επουλωμένο'], injAlertsT: ['Muscle Alerts', 'Ειδοποιήσεις Μυών'], injCleared: ['Marked as healed', 'Σημειώθηκε ως επουλωμένο'],
  injWarnLive: ['{m}: {t}. Consider skipping or going very light.', '{m}: {t}. Σκέψου να το παραλείψεις ή να πας πολύ ελαφριά.'] });
Object.assign(S, {   // Swap Exercise: tiles like the exercise menu, a match pill, search at the bottom (owner, 2026-12-01)
  swHurt: ['Exercises that spare your {m}', 'Ασκήσεις που δεν πιέζουν: {m}'], swMatch: ['{p}% Match', '{p}% Ταίριασμα'], swSearchPh: ['Search Any Exercise…', 'Αναζήτηση Οποιασδήποτε Άσκησης…'], swSearchSub: ['Search results, with how close each one is', 'Αποτελέσματα αναζήτησης, με το πόσο κοντά είναι'] });
Object.assign(S, {   // Coaches 2.0 step 1 (Athlete OS 2.0 core): memories in the chat, the daily AI cap, the chat archive size
  memNoted: ['Remembered: {x}', 'Το θυμάμαι: {x}'], memHealed: ['Marked as healed: {x}', 'Σημειώθηκε ότι έγινε καλά: {x}'],
  aiErrCap: ['Today\'s AI limit is reached. You can raise it in Settings › AI › Usage.', 'Έφτασες το σημερινό όριο AI. Μπορείς να το αυξήσεις στις Ρυθμίσεις › AI › Χρήση.'],
  aiCapNear: ['AI use today: {n} of {c} requests', 'Χρήση AI σήμερα: {n} από {c} αιτήματα'],
  aiuCapT: ['Daily Limit', 'Ημερήσιο Όριο'], aiuCapN: ['{n} Requests A Day', '{n} Αιτήματα Την Ημέρα'], aiuCapOff: ['No Limit', 'Χωρίς Όριο'],
  aiuCapUsed: ['Used today: {a} of {b}. Past the limit the coaches answer only what the phone can work out.', 'Σήμερα: {a} από {b}. Μετά το όριο οι coach απαντούν μόνο ό,τι μπορεί να βγάλει το κινητό.'],
  aiuCapNone: ['No daily limit is set.', 'Δεν έχει οριστεί ημερήσιο όριο.'],
  memSaid: ['Said {d}', 'Ειπώθηκε {d}'], memInjOpen: ['Injury, still open', 'Τραυματισμός, ακόμα ανοιχτός'], memInjHealed: ['Injury, healed {d}', 'Τραυματισμός, έγινε καλά {d}'], memPref: ['How you like coaching', 'Πώς θες την καθοδήγηση'],
  aiuStore: ['Chat archive: {d} chat days, about {kb} KB on this phone (in backups too).', 'Αρχείο συνομιλιών: {d} ημέρες, περίπου {kb} KB σε αυτό το κινητό (και στα αντίγραφα ασφαλείας).'],
});
Object.assign(S, {   // Coaches 2.0 step 2: RECOVERY+ check on a workout the Gym Coach built
  gcRecOk: ['RECOVERY+: your muscles are ready for this.', 'RECOVERY+: οι μύες σου είναι έτοιμοι για αυτό.'],
  gcRecAdj: ['RECOVERY+: still recovering: {m}. Consider lighter work for them.', 'RECOVERY+: ακόμα σε αποκατάσταση: {m}. Σκέψου πιο ελαφριά δουλειά για αυτούς.'],
  gcRecOkDay: ['RECOVERY+ for {d}: your muscles should be ready.', 'RECOVERY+ για {d}: οι μύες σου θα πρέπει να είναι έτοιμοι.'],
  gcRecAdjDay: ['RECOVERY+ for {d}: still recovering by then: {m}. Consider lighter work for them.', 'RECOVERY+ για {d}: ακόμα σε αποκατάσταση τότε: {m}. Σκέψου πιο ελαφριά δουλειά για αυτούς.'],
});
Object.assign(S, {   // Coaches 2.0 step 3: every coach change is a Discard / Apply card (owner, 2026-12-01)
  actProposed: ['Proposed', 'Πρόταση'], actDiscard: ['Discard', 'Απόρριψη'], actApply: ['Apply', 'Εφαρμογή'], actDiscarded: ['Discarded, nothing changed', 'Απορρίφθηκε, δεν άλλαξε τίποτα'],
  actDone: ['Done', 'Έγινε'], actStale: ['Things changed since, so nothing was done', 'Κάτι άλλαξε στο μεταξύ, οπότε δεν έγινε τίποτα'],
  actCant: ['I couldn\'t set that up, so nothing will change.', 'Δεν μπόρεσα να το ετοιμάσω, οπότε δεν θα αλλάξει τίποτα.'],
  actFromTo: ['{a} → {b}', '{a} → {b}'], actChangeFood: ['Change {n}', 'Αλλαγή: {n}'], actChangeNutri: ['Change Nutrition: {n}', 'Αλλαγή Διατροφικών Τιμών: {n}'], actDeleteFood: ['Delete {n}', 'Διαγραφή: {n}'], actMoveFood: ['Move {n}', 'Μετακίνηση: {n}'],
  actShop: ['Add {n} To Shopping', 'Προσθήκη {n} Στα Ψώνια'], actAllergy: ['Add Allergy: {n}', 'Προσθήκη Αλλεργίας: {n}'], actAvoid: ['Avoid: {n}', 'Αποφυγή: {n}'],
  actAllergySub: ['Every coach, Fill My Macros and Fridge AI will follow it', 'Θα το ακολουθούν όλοι οι coach, το Fill My Macros και το Fridge AI'],
  actTargets: ['New Daily Targets', 'Νέοι Ημερήσιοι Στόχοι'], actGymDay: ['Gym day', 'Μέρα γυμναστηρίου'], actRestDay: ['Rest day', 'Μέρα ξεκούρασης'],
  actSupp: ['Taken: {n}', 'Το πήρα: {n}'], actPlan: ['Change Week Plan', 'Αλλαγή Προγράμματος Εβδομάδας'], actRest: ['Rest', 'Ξεκούραση'], actNone: ['Not set', 'Χωρίς'],
  actHealed: ['Mark As Healed: {n}', 'Σήμανση Ως Επουλωμένο: {n}'], actHealedSub: ['The muscle problem mark is removed', 'Αφαιρείται η σήμανση προβλήματος μυός'],
  fceDelQ: ['Delete', 'Διαγραφή'], fceChgQ: ['Change', 'Αλλαγή'],
});
Object.assign(S, {   // Coaches 2.0 step 3: the late-night "which day?" bubble
  ldQ: ['Is This Food For…', 'Αυτό Το Φαγητό Είναι Για…'], ldY: ['Yesterday ({d})', 'Χθες ({d})'], ldT: ['Today ({d})', 'Σήμερα ({d})'],
  ldCancelled: ['Not logged', 'Δεν καταγράφηκε'], ldToY: ['Logged for yesterday ({d})', 'Καταγράφηκε για χθες ({d})'], ldToT: ['Logged for today ({d})', 'Καταγράφηκε για σήμερα ({d})'],
  lateReset: ['Ask Me Again At Night', 'Ρώτα Με Ξανά Τη Νύχτα'], lateResetDone: ['The late-night question will ask again', 'Η νυχτερινή ερώτηση θα ρωτάει ξανά'],
  lateResetSub: ['Between midnight and 5 am the first food asks whether it is for yesterday or today; it learns your habit.', 'Από τα μεσάνυχτα ως τις 5 το πρώτο φαγητό ρωτά αν είναι για χθες ή σήμερα· μαθαίνει τη συνήθειά σου.'],
});
Object.assign(S, {   // Coaches 2.0 step 4: two personalities and the style library (Settings › AI › Coach Style)
  styT: ['Coach Style', 'Στυλ Coach'], stySub: ['Each coach has its own personality. Pick a style for each, import a friend\'s with its code, or share yours. A style only changes how they talk, never the safety or allergy rules.', 'Κάθε coach έχει τη δική του προσωπικότητα. Διάλεξε στυλ για τον καθένα, φέρε ενός φίλου με τον κωδικό του ή μοιράσου το δικό σου. Το στυλ αλλάζει μόνο τον τρόπο που μιλάνε, ποτέ τους κανόνες ασφάλειας ή αλλεργιών.'],
  styDefault: ['Default', 'Προεπιλογή'], styDefFood: ['Default: your foodie friend, warm and cheeky, all about your macros.', 'Προεπιλογή: ο φίλος σου ο καλοφαγάς, ζεστός και πειραχτήριο, όλα για τα macros σου.'],
  styDefGym: ['Default: your gym friend with an analyst\'s eye and dry humour.', 'Προεπιλογή: ο φίλος σου στο γυμναστήριο με ματιά αναλυτή και ξερό χιούμορ.'],
  styShare: ['Copy Share Code', 'Αντιγραφή Κωδικού'], styCopied: ['Share code copied', 'Ο κωδικός αντιγράφηκε'], stySaved: ['Coach style saved', 'Το στυλ αποθηκεύτηκε'],
  styImportT: ['Import A Friend\'s Style', 'Εισαγωγή Στυλ Φίλου'], styImport: ['Import', 'Εισαγωγή'], styAdd: ['Add To My Styles', 'Προσθήκη Στα Στυλ Μου'], styAdded: ['Added: {n}', 'Προστέθηκε: {n}'],
  styPreview: ['{n}: "{x}"', '{n}: «{x}»'], styBadCode: ['That is not a style code', 'Αυτός δεν είναι κωδικός στυλ'], styNewer: ['That code is from a newer version of the app', 'Ο κωδικός είναι από νεότερη έκδοση της εφαρμογής'],
  styRefused: ['That style cannot be used (too long, or not just about tone)', 'Αυτό το στυλ δεν μπορεί να χρησιμοποιηθεί (πολύ μεγάλο ή όχι μόνο για τον τόνο)'],
  actStyle: ['New Style For {c}: {n}', 'Νέο Στυλ Για {c}: {n}'], actStyleReset: ['{c} Back To Default', '{c} Πίσω Στην Προεπιλογή'],
});
Object.assign(S, {   // Coaches 2.0 step 5: charts the coaches show in the chat (drawn from the app's own records)
  chWeight: ['Weight Trend', 'Πορεία Βάρους'], chKcal: ['Calories vs Target', 'Θερμίδες vs Στόχος'], chProtein: ['Protein vs Target', 'Πρωτεΐνη vs Στόχος'], chMacros: ['Macros Today', 'Μακροθρεπτικά Σήμερα'],
  chP: ['Protein', 'Πρωτεΐνη'], chC: ['Carbs', 'Υδατάνθρακες'], chF: ['Fat', 'Λιπαρά'], chStrength: ['Strength: {n}', 'Δύναμη: {n}'], chSets: ['Hard Sets This Week', 'Δύσκολα Σετ Αυτή Την Εβδομάδα'],
  chRecovery: ['Still Recovering (Hours)', 'Ακόμα Σε Αποκατάσταση (Ώρες)'], chAllReady: ['Every muscle group is ready.', 'Όλες οι μυϊκές ομάδες είναι έτοιμες.'],
});
Object.assign(S, {   // Coaches 2.0 step 6: check-ins (the coach speaks first, at most once a day, never again after Dismiss) and bigger plans
  ciTitle: ['Check-In', 'Check-In'], ciAsk: ['Ask', 'Ρώτα'], ciDismiss: ['Dismiss', 'Απόρριψη'], ciDismissed: ['Got it, I won\'t bring that up again', 'Εντάξει, δεν θα το ξαναπώ'], ciAsked: ['Asked', 'Ρωτήθηκε'],
  ciProtein: ['Protein has been under target on your last 4 logged days.', 'Η πρωτεΐνη ήταν κάτω από τον στόχο τις τελευταίες 4 μέρες που κατέγραψες.'],
  ciProteinAsk: ['My protein has been low for 4 days. How do I fix it without blowing my calories?', 'Η πρωτεΐνη μου είναι χαμηλή 4 μέρες. Πώς το φτιάχνω χωρίς να ξεφύγω στις θερμίδες;'],
  ciLegs: ['No leg work for {n} days.', 'Καθόλου πόδια εδώ και {n} μέρες.'], ciLegsAsk: ['I haven\'t trained legs in a while. Where should they go this week?', 'Έχω καιρό να κάνω πόδια. Πού να τα βάλω αυτή την εβδομάδα;'],
  ciFlatCut: ['Your weight has been flat for 3 weeks on a cut.', 'Το βάρος σου είναι σταθερό 3 εβδομάδες ενώ κάνεις cut.'], ciFlatBulk: ['Your weight has been flat for 3 weeks on a bulk.', 'Το βάρος σου είναι σταθερό 3 εβδομάδες ενώ κάνεις bulk.'],
  ciFlatAsk: ['My weight has been flat for 3 weeks. Should my targets change?', 'Το βάρος μου είναι σταθερό 3 εβδομάδες. Να αλλάξουν οι στόχοι μου;'],
  ciStuckFail: ['{n} has been about the same for {w} weeks, and almost every set goes to failure. Want to try something different?', 'Το {n} είναι περίπου στα ίδια εδώ και {w} εβδομάδες, και σχεδόν κάθε σετ πάει μέχρι εξάντληση. Θες να δοκιμάσουμε κάτι άλλο;'],
  ciStuckRest: ['{n} has been about the same for {w} weeks, and you lose more reps after short rests. Want to look at it together?', 'Το {n} είναι περίπου στα ίδια εδώ και {w} εβδομάδες, και χάνεις πιο πολλές επαναλήψεις μετά από σύντομα διαλείμματα. Θες να το δούμε μαζί;'],
  ciStuck: ['{n} has been about the same for {w} weeks. Want to look at it together?', 'Το {n} είναι περίπου στα ίδια εδώ και {w} εβδομάδες. Θες να το δούμε μαζί;'], ciStuckAsk: ['My {n} is stuck. How do I break the plateau?', 'Το {n} μου έχει κολλήσει. Πώς σπάω το plateau;'],
  ciDeload: ['RECOVERY+ flagged caution on {n} of the last {d} days.', 'Το RECOVERY+ έδειξε προσοχή σε {n} από τις τελευταίες {d} μέρες.'], ciDeloadAsk: ['Do I need a deload week? Plan one if so.', 'Χρειάζομαι εβδομάδα αποφόρτισης; Αν ναι, φτιάξε μία.'],
  ciMarkEnd: ['Your {m} mark has run out. How does it feel now?', 'Η σήμανση για {m} έληξε. Πώς είναι τώρα;'], ciMarkEndAsk: ['About my {m}: it was marked as injured and the days have passed. Help me decide if I can train it again.', 'Για {m}: ήταν σημειωμένος τραυματισμός και πέρασαν οι μέρες. Βοήθησέ με να δω αν μπορώ να το γυμνάσω ξανά.'],
  ciInjury: ['You mentioned: "{x}". How is it now?', 'Είχες πει: «{x}». Πώς είναι τώρα;'], ciInjuryAsk: ['About "{x}": here is how it feels now.', 'Για το «{x}»: να πώς είναι τώρα.'],
  ciWeekFood: ['New week: here is how last week\'s eating went.', 'Νέα εβδομάδα: έτσι πήγε η διατροφή της προηγούμενης.'], ciWeekFoodAsk: ['Give me my weekly food review.', 'Κάνε μου την εβδομαδιαία ανασκόπηση διατροφής.'],
  ciWeekGym: ['New week: here is last week\'s training.', 'Νέα εβδομάδα: αυτή ήταν η προπόνηση της προηγούμενης.'], ciWeekGymAsk: ['Give me my weekly training review.', 'Κάνε μου την εβδομαδιαία ανασκόπηση προπόνησης.'],
  actSaveWk: ['Save Workout: {n}', 'Αποθήκευση Προπόνησης: {n}'],
});
Object.assign(S, {   // Coaches 2.0 (owner, 2026-12-01): the soreness slider card — the rating adjusts RECOVERY+ for 1-2 days
  soreTitle: ['How Sore Are Your {g}?', 'Πόσο Πιασμένοι Είναι: {g};'], soreSub: ['Slide to rate it; RECOVERY+ adjusts its estimate for the next day or two.', 'Σύρε για να το βαθμολογήσεις· το RECOVERY+ προσαρμόζει την εκτίμησή του για τη μέρα ή δύο που έρχονται.'],
  soreLegs: ['Legs', 'Πόδια'], soreText: ['{g}: soreness {n}/10', '{g}: πιάσιμο {n}/10'], soreAria: ['Soreness from 0 to 10', 'Πιάσιμο από 0 έως 10'],
  recDYouSore: ['You rated it sore, so it is kept recovering a little longer', 'Το βαθμολόγησες πιασμένο, οπότε μένει λίγο ακόμα σε αποκατάσταση'], recDYouFresh: ['You rated it fresh, so the wait is shorter', 'Το βαθμολόγησες φρέσκο, οπότε η αναμονή είναι μικρότερη'],
  soreLo: ['Fresh', 'Φρέσκος'], soreHi: ['Wrecked', 'Διαλυμένος'],
});
Object.assign(S, {   // Coach chat spec (owner, 1 Dec 2026): one Coach, dated chats, keywords, quick replies, retry, copy
  coachMy: ['My Coach', 'Ο Coach μου'], coachLbl: ['Coach', 'Coach'], coachLblSub: ['AI Assistant', 'Βοηθός AI'],
  coachFood: ['Coach · Food', 'Coach · Διατροφή'], coachGym: ['Coach · Gym', 'Coach · Γυμναστήριο'],
  coachDateA: ['Chat of {d}. Open the calendar of chats', 'Συζήτηση της {d}. Άνοιγμα ημερολογίου συζητήσεων'],
  coachBackToday: ['Back to Today', 'Πίσω στο Σήμερα'], coachOldEmpty: ['Nothing was said that day.', 'Δεν ειπώθηκε τίποτα εκείνη τη μέρα.'],
  coachKwA: ['{x}, tap to ask Coach what it means', '{x}, πάτα για να ρωτήσεις τον Coach τι σημαίνει'],
  coachRetry: ['Repeat', 'Επανάληψη'], coachMemTag: ['From Memory', 'Από Μνήμης'], coachAskFresh: ['Ask The Coach', 'Ρώτα τον Coach'], coachMiss: ['I didn\'t catch that, can you repeat?', 'Δεν το κατάλαβα, μπορείς να το επαναλάβεις;'], coachOffline: ['You seem to be offline. Check your connection and try again.', 'Φαίνεται ότι δεν έχεις σύνδεση. Έλεγξε τη σύνδεσή σου και δοκίμασε ξανά.'],
  coachCopied: ['Message copied', 'Το μήνυμα αντιγράφηκε'],
  qrLogToday: ['Log Today', 'Καταγραφή Σήμερα'], qrMacros: ['Adjust My Macros', 'Προσαρμογή Μακροθρεπτικών'], qrEat: ['What Should I Eat?', 'Τι Να Φάω;'],
  qrDeload: ['Plan a Deload', 'Σχέδιο Αποφόρτισης'], qrProgress: ['How Am I Progressing?', 'Πώς Πάω;'], qrRecovered: ['Am I Recovered?', 'Έχω Αποκατασταθεί;'],
  qrLogTodayQ: ['Help me log what I ate today.', 'Βοήθησέ με να καταγράψω τι έφαγα σήμερα.'], qrMacrosQ: ['Should my macro targets change? Look at my recent days and training.', 'Πρέπει να αλλάξουν οι στόχοι μακροθρεπτικών μου; Δες τις τελευταίες μέρες και την προπόνησή μου.'],
  qrEatQ: ['What should I eat next to hit my targets today?', 'Τι να φάω μετά για να πιάσω τους στόχους μου σήμερα;'],
  qrDeloadQ: ['Do I need a deload? Plan one for me if so.', 'Χρειάζομαι αποφόρτιση; Αν ναι, σχεδίασέ μου μία.'], qrProgressQ: ['How is my strength progressing lately?', 'Πώς προχωράει η δύναμή μου τελευταία;'],
  qrRecoveredQ: ['Which muscles are fresh and which are still recovering?', 'Ποιοι μύες είναι φρέσκοι και ποιοι ακόμα σε αποκατάσταση;'],
  recFresh: ['Fresh', 'Φρέσκος'], recRecovering: ['Recovering', 'Σε Αποκατάσταση'], recFatigued: ['Fatigued', 'Κουρασμένος'],
  chRecovery: ['Muscle Recovery', 'Αποκατάσταση Μυών'], chWorkout: ['Last Workout: {n}', 'Τελευταία Προπόνηση: {n}'],
  chatBackupHint: ['Coach chats are in the backup too. On iPhone, Safari can clear this app\'s data after 7 days without use if it isn\'t added to the Home Screen, so download a backup now and then.', 'Οι συζητήσεις με τον Coach μπαίνουν κι αυτές στο αντίγραφο. Στο iPhone, το Safari μπορεί να σβήσει τα δεδομένα της εφαρμογής μετά από 7 μέρες χωρίς χρήση, αν δεν έχει προστεθεί στην Οθόνη Αφετηρίας, οπότε κατέβαζε αντίγραφο πού και πού.'],
});
Object.assign(S, {   // Coach chat (owner follow-up, 1 Dec 2026): pictures and pies in the chat (js/athlete/charts.js)
  chBody: ['Recovery Map', 'Χάρτης Αποκατάστασης'], chMuscles: ['Muscles: {n}', 'Μύες: {n}'], chMain: ['Main', 'Κύριος'], chAlso: ['Also Works', 'Δουλεύει Επίσης'],
  chForm: ['Form: {n}', 'Τεχνική: {n}'], chAttach: ['{a} · {n}', '{a} · {n}'], chAttFits: ['Also fits: {x}', 'Ταιριάζει επίσης: {x}'],
  chMacroPie: ['Macro Split Today', 'Κατανομή Μακροθρεπτικών Σήμερα'], chMacroPieN: ['Macro Split, Last {n} Days (Daily Average)', 'Κατανομή Μακροθρεπτικών, {n} Τελευταίες Μέρες (Μέσος Όρος)'],
  chFoodPie: ['Calories by Food Today', 'Θερμίδες ανά Τρόφιμο Σήμερα'], chFoodPieN: ['Calories by Food, Last {n} Days', 'Θερμίδες ανά Τρόφιμο, {n} Τελευταίες Μέρες'], chOther: ['Other', 'Άλλα'],
  // Coaches 3.0 B1: "Was yesterday complete?" (a light log is unknown, never "ate little")
  ciDayLight: ['Yesterday\'s log has {k} kcal, well under your target. Was that everything you ate?', 'Χθες κατέγραψες {k} kcal, πολύ κάτω από τον στόχο σου. Ήταν αυτά όλα όσα έφαγες;'],
  ciDayAsk: ['Was yesterday\'s log everything I ate?', 'Ήταν η χθεσινή καταγραφή όλα όσα έφαγα;'], ciDayYes: ['Yes, That Was All', 'Ναι, Αυτά Ήταν'], ciDayNo: ['No, I Missed Some', 'Όχι, Ξέχασα Κάποια'],
  ciDayYesDone: ['Got it, a full day', 'Εντάξει, πλήρης μέρα'], ciDayNoDone: ['Got it, I\'ll leave that day out of your averages', 'Εντάξει, δεν θα μετρήσω αυτή τη μέρα στους μέσους όρους'],
  // Coaches 3.0 B2: real maintenance → a target change offered about every 2 weeks; the age, asked once
  ciTgtUp: ['From your last {n} complete days and your weight trend, you burn about {m} kcal a day. For your goal your targets could go up about {s} kcal.', 'Από τις τελευταίες {n} πλήρεις μέρες και την πορεία του βάρους σου, καίς περίπου {m} kcal τη μέρα. Για τον στόχο σου οι στόχοι σου θα μπορούσαν να ανέβουν περίπου {s} kcal.'],
  ciTgtDown: ['From your last {n} complete days and your weight trend, you burn about {m} kcal a day. For your goal your targets could come down about {s} kcal.', 'Από τις τελευταίες {n} πλήρεις μέρες και την πορεία του βάρους σου, καίς περίπου {m} kcal τη μέρα. Για τον στόχο σου οι στόχοι σου θα μπορούσαν να πέσουν περίπου {s} kcal.'],
  ciTgtAsk: ['Should my calorie targets change?', 'Πρέπει να αλλάξουν οι στόχοι θερμίδων μου;'], ciTgtWhy: ['From your real maintenance (complete days and your weight trend); carbs take the change', 'Από τη πραγματική σου συντήρηση (πλήρεις μέρες και πορεία βάρους)· την αλλαγή την παίρνουν οι υδατάνθρακες'],
  ciNotNow: ['Not Now', 'Όχι Τώρα'], ciShowMe: ['Show Me', 'Δείξε Μου'], ciShown: ['Here it is', 'Ορίστε'],
  ciAge: ['How old are you? It makes your calorie targets fit you better.', 'Πόσων χρονών είσαι; Έτσι οι στόχοι θερμίδων σου ταιριάζουν καλύτερα.'], ciAgeAsk: ['Does my age change my targets?', 'Αλλάζει η ηλικία μου τους στόχους μου;'],
  ciAgeLbl: ['Age', 'Ηλικία'], ciAgeSkip: ['Skip', 'Παράλειψη'], ciAgeSave: ['Save', 'Αποθήκευση'], ciAgeSkipped: ['Okay, I won\'t ask again', 'Εντάξει, δεν θα ξαναρωτήσω'],
  ciAgeSaved: ['Saved: {n}', 'Αποθηκεύτηκε: {n}'], ciAgeBad: ['Type an age between 13 and 100', 'Γράψε ηλικία από 13 έως 100'],
  // Coaches 3.0 B7: optional cycle tracking (Settings › Body, js/athlete/cycle.js)
  cycT: ['Cycle Tracking', 'Παρακολούθηση Κύκλου'], cycSw: ['Track My Cycle', 'Παρακολούθηση του Κύκλου μου'],
  cycHint: ['Optional and private. It helps your coaches read weight swings around your period and go easier when energy is lower. They never bring it up, and it is only sent to the AI on those few days. Stays in your profile and backups.', 'Προαιρετικό και ιδιωτικό. Βοηθά τους coach σου να καταλαβαίνουν τις αυξομειώσεις βάρους γύρω από την περίοδο και να το πάνε πιο χαλαρά όταν η ενέργεια είναι χαμηλότερη. Δεν το αναφέρουν ποτέ πρώτοι, και στέλνεται στο AI μόνο εκείνες τις λίγες μέρες. Μένει στο προφίλ και στα αντίγραφα ασφαλείας σου.'],
  cycLast: ['First Day of Last Period', 'Πρώτη Μέρα Τελευταίας Περιόδου'], cycLen: ['Cycle Length', 'Διάρκεια Κύκλου'],
  cycToday: ['My Period Started Today', 'Η Περίοδός μου Ξεκίνησε Σήμερα'], cycNow: ['Day {d} of a cycle of about {l} days', 'Μέρα {d} σε κύκλο περίπου {l} ημερών'],
  cycSaved: ['Saved', 'Αποθηκεύτηκε'], cycBad: ['Pick a day in the last year, not in the future', 'Διάλεξε μια μέρα του τελευταίου χρόνου, όχι στο μέλλον'],
  cycDel: ['Delete Cycle Data', 'Διαγραφή Δεδομένων Κύκλου'], cycDelQ: ['Delete all your cycle data from this app?', 'Να διαγραφούν όλα τα δεδομένα του κύκλου σου από την εφαρμογή;'],
  cycDelYes: ['Delete', 'Διαγραφή'], cycDeleted: ['Cycle data deleted', 'Τα δεδομένα του κύκλου διαγράφηκαν'],
  // Coaches 3.0 C10: experience level (What Your Coach Thinks Of You)
  thkExpB: ['Building your strength base: weights can go up quickly', 'Χτίζεις τη βάση της δύναμής σου: τα κιλά μπορούν να ανεβαίνουν γρήγορα'],
  thkExpN: ['Improving lifter: weights still go up often, once your sets are solid', 'Ανερχόμενο επίπεδο: τα κιλά ανεβαίνουν ακόμα συχνά, όταν τα σετ σου είναι σταθερά'],
  thkExpI: ['Intermediate lifter: steady progress week to week', 'Μεσαίο επίπεδο: σταθερή πρόοδος από εβδομάδα σε εβδομάδα'],
  thkExpA: ['Advanced lifter: progress is slower and earned', 'Προχωρημένο επίπεδο: η πρόοδος είναι πιο αργή και κερδίζεται'],
  thkExpSubS: ['From your lifts, compared with people of your size. Weight suggestions follow it.', 'Από τις άρσεις σου, σε σύγκριση με άτομα του μεγέθους σου. Οι προτάσεις κιλών το ακολουθούν.'],
  thkExpSubT: ['From your lifts and the experience you gave. Weight suggestions follow it.', 'Από τις άρσεις σου και την εμπειρία που δήλωσες. Οι προτάσεις κιλών το ακολουθούν.'],
  thkExpSubH: ['From your months of training. Weight suggestions follow it.', 'Από τους μήνες προπόνησής σου. Οι προτάσεις κιλών το ακολουθούν.'],
  // Coaches 3.0 C11: equipment learned from what you log (What Your Coach Thinks Of You)
  thkEquip: ['Equipment you use: {x}', 'Εξοπλισμός που χρησιμοποιείς: {x}'],
  thkEquipSub: ['From what you log. The coaches suggest exercises for it.', 'Από όσα καταγράφεις. Οι προπονητές προτείνουν ασκήσεις γι\' αυτόν.'],
  thkEquipSubM: ['From what you log, with the {n} machines you have used. The coaches suggest only those machines.', 'Από όσα καταγράφεις, με τα {n} μηχανήματα που έχεις χρησιμοποιήσει. Οι προπονητές προτείνουν μόνο αυτά.'],
  // Coaches 3.0 C12: food preferences from the diary (What Your Coach Thinks Of You)
  thkGreek: ['You often eat Greek dishes: {x}', 'Τρως συχνά ελληνικά φαγητά: {x}'], thkGreekSub: ['Meal ideas lean that way.', 'Οι ιδέες για γεύματα πάνε προς τα εκεί.'],
  thkCookOwn: ['You often cook your own saved meals', 'Μαγειρεύεις συχνά τα δικά σου αποθηκευμένα γεύματα'], thkCookQuick: ['You mostly eat quick, ready foods', 'Τρως κυρίως γρήγορα, έτοιμα φαγητά'],
  thkCookSub: ['From your diary. Meal ideas fit how you cook.', 'Από το ημερολόγιό σου. Οι ιδέες για γεύματα ταιριάζουν με το πώς μαγειρεύεις.'],
  // Coaches 3.0 C13: strength goals stated in a chat, with an honest timeline
  actSGoal: ['Strength Goal: {n} {w}', 'Στόχος Δύναμης: {n} {w}'], actSGoalOff: ['Remove Strength Goal: {n}', 'Αφαίρεση Στόχου Δύναμης: {n}'],
  thkSGoal: ['{n} {w}: about {d} at your current pace', '{n} {w}: περίπου {d} με τον τωρινό σου ρυθμό'],
  thkSGoalLate: ['{n} {w}: about {d} at your current pace, later than you wanted', '{n} {w}: περίπου {d} με τον τωρινό σου ρυθμό, αργότερα απ\' ό,τι ήθελες'],
  thkSGoalDone: ['{n} {w}: you are already there', '{n} {w}: το έχεις ήδη πετύχει'], thkSGoalFar: ['{n} {w}: more than 2 years away at your current pace', '{n} {w}: πάνω από 2 χρόνια μακριά με τον τωρινό σου ρυθμό'],
  thkSGoalFlat: ['{n} {w}: no progress in the last 12 weeks, so no date yet', '{n} {w}: καμία πρόοδος τις τελευταίες 12 εβδομάδες, οπότε ακόμα καμία ημερομηνία'],
  thkSGoalWait: ['{n} {w}: a few more sessions and there will be a date', '{n} {w}: λίγες προπονήσεις ακόμα και θα υπάρχει ημερομηνία'],
  thkSGoalSub: ['The goal you told the Gym Coach. Progress usually slows near a goal.', 'Ο στόχος που είπες στον Gym Coach. Η πρόοδος συνήθως επιβραδύνεται κοντά στον στόχο.'],
  // Coaches 3.0 B4: What Your Coach Thinks Of You (Food Library pill "About You", js/athlete/thinks.js)
  tabKnows: ['Athlete Profile', 'Προφίλ Αθλητή'], thkTitle: ['What Your Coach Thinks Of You', 'Τι Πιστεύει ο Coach σου για Σένα'], thkAnd: ['and', 'και'],
  thkMeterT: ['How Well I Know You', 'Πόσο Καλά Σε Ξέρω'], thkMeterA: ['How well I know you: {n}%', 'Πόσο καλά σε ξέρω: {n}%'],
  thkM1: ['We just met', 'Μόλις γνωριστήκαμε'], thkM2: ['Getting to know you', 'Σε γνωρίζω σιγά σιγά'], thkM3: ['I know you well', 'Σε ξέρω καλά'], thkM4: ['I know you very well', 'Σε ξέρω πολύ καλά'],
  thkIntro: ['What your coaches have worked out from your own logs. If something is wrong, tap Correct It to give the right answer, or Not Right and they stop using it.', 'Τι έχουν καταλάβει οι coach σου από τις δικές σου καταγραφές. Αν κάτι είναι λάθος, πάτα Διόρθωσέ Το για να δώσεις τη σωστή απάντηση, ή Δεν Ισχύει και σταματούν να το χρησιμοποιούν.'],
  thkNone: ['Nothing yet. Keep logging your food, weight and workouts, and your coaches will start to see your patterns.', 'Τίποτα ακόμα. Συνέχισε να καταγράφεις φαγητό, βάρος και προπονήσεις και οι coach σου θα αρχίσουν να βλέπουν τις συνήθειές σου.'],
  // item 10: correct a conclusion, not only hide it
  thkSure: ['How sure: {c}', 'Βεβαιότητα: {c}'], thkConf_high: ['high', 'υψηλή'], thkConf_medium: ['medium', 'μέτρια'], thkConf_low: ['low', 'χαμηλή'],   // item 20
  thkFix: ['Correct It', 'Διόρθωσέ Το'], thkFixChange: ['Change', 'Αλλαγή'], thkFixUndo: ['Undo', 'Αναίρεση'], thkFixDone: ['Saved: your coaches will use your answer', 'Αποθηκεύτηκε: οι coach σου θα χρησιμοποιούν την απάντησή σου'],
  thkFixedH: ['What You Corrected', 'Τι Διόρθωσες'], thkFixedT: ['You said: {x}', 'Είπες: {x}'],
  thkFixBeg: ['New to Training', 'Νέος στην Προπόνηση'], thkFixImp: ['About A Year In', 'Περίπου Έναν Χρόνο'], thkFixInt: ['Some Experience', 'Κάποια Εμπειρία'], thkFixAdv: ['Experienced', 'Έμπειρος'],
  thkFixDaysV: ['{n} days a week', '{n} μέρες την εβδομάδα'], thkFixFast: ['I Recover Faster', 'Αναρρώνω Πιο Γρήγορα'], thkFixNorm: ['About Normal', 'Κανονικά'], thkFixSlow: ['I Recover Slower', 'Αναρρώνω Πιο Αργά'],
  thkFixOwn: ['I Cook Often', 'Μαγειρεύω Συχνά'], thkFixQuick: ['Mostly Quick Food', 'Κυρίως Γρήγορο Φαγητό'], thkFixKcal: ['About {n} kcal a day', 'Περίπου {n} kcal την ημέρα'],
  thkFixQ_exp: ['How much training experience do you have?', 'Πόση εμπειρία έχεις στην προπόνηση;'], thkFixQ_days: ['How many days a week do you really train?', 'Πόσες μέρες την εβδομάδα προπονείσαι στην πραγματικότητα;'],
  thkFixQ_recov: ['How fast do you recover?', 'Πόσο γρήγορα αναρρώνεις;'], thkFixQ_cook: ['How do you usually eat?', 'Πώς τρως συνήθως;'], thkFixQ_equip: ['Where do you train?', 'Πού προπονείσαι;'],
  thkFixQ_time: ['When do you usually train?', 'Τι ώρα προπονείσαι συνήθως;'], thkFixQ_maint: ['Your maintenance calories (kcal a day)', 'Οι θερμίδες συντήρησής σου (kcal την ημέρα)'],
  thkFixedSub_exp: ['Used for weight suggestions and by your coaches', 'Χρησιμοποιείται στις προτάσεις βάρους και από τους coach σου'], thkFixedSub_days: ['Your coaches plan around it', 'Οι coach σου σχεδιάζουν με βάση αυτό'],
  thkFixedSub_recov: ['Your coaches know it; RECOVERY+ keeps learning from your workouts', 'Οι coach σου το ξέρουν· το RECOVERY+ συνεχίζει να μαθαίνει από τις προπονήσεις σου'], thkFixedSub_cook: ['Meal ideas follow it', 'Οι ιδέες για γεύματα το ακολουθούν'],
  thkFixedSub_equip: ['Workouts follow it', 'Οι προπονήσεις το ακολουθούν'], thkFixedSub_time: ['Your planned training time', 'Η ώρα προπόνησης στο πλάνο σου'], thkFixedSub_maint: ['Your coaches use it instead of the estimate', 'Οι coach σου το χρησιμοποιούν αντί για την εκτίμηση'],
  thkG_food: ['Food', 'Φαγητό'], thkG_body: ['Body', 'Σώμα'], thkG_gym: ['Training', 'Προπόνηση'], thkForget: ['Not Right', 'Δεν Ισχύει'],
  thkForgot: ['Got it, your coaches won\'t use that', 'Εντάξει, οι coach σου δεν θα το χρησιμοποιούν'], thkOffN: ['{n} hidden because you said it was not right (back in 60 days).', '{n} κρυμμένα επειδή είπες ότι δεν ισχύουν (επιστρέφουν σε 60 μέρες).'],
  thkMaint: ['You burn about {m} kcal a day', 'Καίς περίπου {m} kcal τη μέρα'], thkMaintSub: ['From your last {n} complete days and your weight trend', 'Από τις τελευταίες {n} πλήρεις μέρες και την πορεία του βάρους σου'],
  thkProtein: ['You reach your protein on {a} of {b} days', 'Πιάνεις την πρωτεΐνη σου {a} από {b} μέρες'], thkProteinSub: ['Complete days in the last 2 weeks', 'Πλήρεις μέρες τις τελευταίες 2 εβδομάδες'],
  thkUp: ['Your weight is going up about {x} kg a week', 'Το βάρος σου ανεβαίνει περίπου {x} kg την εβδομάδα'], thkDown: ['Your weight is coming down about {x} kg a week', 'Το βάρος σου πέφτει περίπου {x} kg την εβδομάδα'],
  thkSteady: ['Your weight is steady', 'Το βάρος σου είναι σταθερό'], thkPaceSub: ['Trend weight {kg} kg (daily swings smoothed out)', 'Τάση βάρους {kg} kg (χωρίς τις καθημερινές αυξομειώσεις)'],
  thkDays: ['You train about {n} days a week', 'Προπονείσαι περίπου {n} μέρες την εβδομάδα'], thkDaysPlan: ['Your plan has {p} a week', 'Το πρόγραμμά σου έχει {p} την εβδομάδα'], thkDaysSub: ['Over the last {w} weeks', 'Τις τελευταίες {w} εβδομάδες'],
  thkWhen: ['You usually train on {d}', 'Συνήθως προπονείσαι {d}'], thkWhenSub: ['From your workouts in the last 8 weeks', 'Από τις προπονήσεις σου τις τελευταίες 8 εβδομάδες'],
  thkTime: ['You usually start around {t}', 'Συνήθως ξεκινάς γύρω στις {t}'], thkTimeSub: ['When your workouts begin', 'Όταν ξεκινούν οι προπονήσεις σου'],
  thkHard: ['Your biggest sessions are on {d}', 'Οι πιο μεγάλες προπονήσεις σου είναι {d}'], thkHardSub: ['About {n} working sets', 'Περίπου {n} κύρια σετ'],
  // Coaches 3.0 B5: training habits (About You) and the lighter-week check-in
  thkSkip: ['You usually leave out {x}', 'Συνήθως παραλείπεις {x}'], thkSkipSub: ['From your saved workouts in the last 12 weeks', 'Από τις αποθηκευμένες προπονήσεις σου τις τελευταίες 12 εβδομάδες'],
  thkSwap: ['You usually do {b} instead of {a}', 'Συνήθως κάνεις {b} αντί για {a}'],
  thkRest: ['Your usual time from set to set: {l}', 'Ο συνηθισμένος σου χρόνος από σετ σε σετ: {l}'], thkRestSub: ['From when you tick your sets, the set itself included', 'Από την ώρα που τσεκάρεις τα σετ, μαζί με το ίδιο το σετ'],
  thkRestCost: ['{x}: after shorter rests you lose about {n} more reps', '{x}: μετά από πιο σύντομα διαλείμματα χάνεις περίπου {n} επαναλήψεις παραπάνω'], thkRestCost1: ['{x}: after shorter rests you lose about 1 more rep', '{x}: μετά από πιο σύντομα διαλείμματα χάνεις περίπου 1 επανάληψη παραπάνω'],
  thkRestCostSub: ['About {a} from set to set, compared with {b}', 'Περίπου {a} από σετ σε σετ, σε σύγκριση με {b}'],
  thkFail: ['{x} stands still while almost every set goes to failure', '{x}: μένει στα ίδια ενώ σχεδόν κάθε σετ πάει μέχρι εξάντληση'], thkFailSub: ['{p}% of its sets, about the same for {w} weeks. Try stopping 1 or 2 reps short on the first sets.', '{p}% των σετ, περίπου στα ίδια για {w} εβδομάδες. Δοκίμασε να σταματάς 1 ή 2 επαναλήψεις πριν στα πρώτα σετ.'],
  thkEat_morning: ['You eat about {p}% of your calories before 12:00', 'Τρως περίπου το {p}% των θερμίδων σου πριν τις 12:00'], thkEat_midday: ['You eat about {p}% of your calories between 12:00 and 17:00', 'Τρως περίπου το {p}% των θερμίδων σου από τις 12:00 ως τις 17:00'],
  thkEat_evening: ['You eat about {p}% of your calories after 17:00', 'Τρως περίπου το {p}% των θερμίδων σου μετά τις 17:00'], thkEatSub: ['Usually from {a} to {b}. From {n} days you logged as you ate.', 'Συνήθως από {a} έως {b}. Από {n} μέρες που κατέγραφες την ώρα που έτρωγες.'],
  thkG_gap: ['What Would Help', 'Τι Θα Βοηθούσε'], thkHide: ['Hide', 'Απόκρυψη'], thkHidden: ['Hidden for 60 days', 'Κρύφτηκε για 60 μέρες'],
  thkGapW: ['Your last weigh-in was {n} days ago', 'Ζυγίστηκες τελευταία φορά πριν {n} μέρες'], thkGapW0: ['You have not logged your weight yet', 'Δεν έχεις καταγράψει ακόμα το βάρος σου'],
  thkGapWBw: ['{x}: your body weight counts here, so the strength numbers may be off', '{x}: μετράει το βάρος του σώματός σου, άρα οι αριθμοί δύναμης μπορεί να είναι λάθος'], thkGapWFood: ['Your calorie estimate may be off without a newer one', 'Η εκτίμηση των θερμίδων σου μπορεί να είναι λάθος χωρίς πιο πρόσφατο'],
  thkGapSex: ['Your sex is not set', 'Δεν έχει οριστεί το φύλο σου'], thkGapSexSub: ['Your level and ranks compare lifts with people like you', 'Το επίπεδο και τα rank συγκρίνουν τις άρσεις σου με άτομα σαν εσένα'],
  thkGapKg: ['{x}: {n} sets have no weight', '{x}: {n} σετ δεν έχουν κιλά'], thkGapKgSub: ['Weight suggestions and progress leave them out', 'Οι προτάσεις κιλών και η πρόοδος δεν τα μετράνε'],
  thkGapFood: ['{a} full food days in the last 4 weeks, {b} are needed', '{a} πλήρεις μέρες φαγητού τις τελευταίες 4 εβδομάδες, χρειάζονται {b}'], thkGapFoodSub: ['Then the app can work out how many calories you really burn', 'Τότε η εφαρμογή μπορεί να υπολογίσει πόσες θερμίδες καις στην πραγματικότητα'],
  thkSets: ['{x}: you usually do {a} sets, {b} are planned', '{x}: συνήθως κάνεις {a} σετ, το πλάνο έχει {b}'], thkSetsSub: ['{a} of your last {b} workouts with it', '{a} από τις τελευταίες {b} προπονήσεις που την έχουν'],
  thkReps: ['Your best rep range: {l}', 'Το καλύτερο εύρος επαναλήψεών σου: {l}'], thkRepsSub: ['Where your estimated max went up the most', 'Εκεί που ανέβηκε περισσότερο το εκτιμώμενο μέγιστό σου'],
  thkRecFast: ['You usually recover a bit faster than expected', 'Συνήθως αναρρώνεις λίγο πιο γρήγορα από το αναμενόμενο'], thkRecSlow: ['You usually need a bit more rest than expected', 'Συνήθως χρειάζεσαι λίγη παραπάνω ξεκούραση από το αναμενόμενο'],
  thkRecSub: ['From how your workouts went for the rest you had. RECOVERY+ still decides.', 'Από το πώς πήγαν οι προπονήσεις σου με την ξεκούραση που είχες. Αποφασίζει πάντα το RECOVERY+.'],
  ciLight: ['After 5 weeks of steady training, {n} of your main lifts have been clearly below your usual twice in a row. A lighter week can take the edge off tiredness.', 'Μετά από 5 εβδομάδες σταθερής προπόνησης, {n} από τις βασικές σου ασκήσεις είναι καθαρά κάτω από το συνηθισμένο σου δύο φορές στη σειρά. Μια πιο ελαφριά εβδομάδα μπορεί να μειώσει την κούραση.'],
  ciLightAsk: ['Do I need a lighter week?', 'Χρειάζομαι μια πιο ελαφριά εβδομάδα;'],
  ciLightWhy: ['One tap: 7 days with about 60% of the sets and 10% less weight in every workout you start. Stop 2–3 reps before failure; nothing from it counts against you.', 'Ένα πάτημα: 7 μέρες με περίπου το 60% των σετ και 10% λιγότερο βάρος σε κάθε προπόνηση που ξεκινάς. Σταμάτα 2–3 επαναλήψεις πριν την εξάντληση· τίποτα δεν μετράει εναντίον σου.'],
  // Coaches 3.0 B6: goal timeline (About You + the goal-weight card) and the monthly look back
  thkGoal: ['At this pace you reach {kg} around {d}', 'Με αυτόν τον ρυθμό φτάνεις τα {kg} περίπου {d}'],
  thkGoalFast: ['You reach {kg} around {d}, but this pace is hard to keep', 'Φτάνεις τα {kg} περίπου {d}, αλλά αυτός ο ρυθμός δύσκολα κρατιέται'],
  thkGoalSlow: ['At this pace {kg} is more than 2 years away', 'Με αυτόν τον ρυθμό τα {kg} απέχουν πάνω από 2 χρόνια'],
  thkGoalAway: ['Your weight is moving away from {kg}', 'Το βάρος σου απομακρύνεται από τα {kg}'],
  thkGoalFlat: ['Your weight is steady, so {kg} is not getting closer yet', 'Το βάρος σου είναι σταθερό, οπότε τα {kg} δεν πλησιάζουν ακόμα'],
  thkGoalReached: ['You are at your goal weight of {kg}', 'Είσαι στο βάρος-στόχο σου, {kg}'],
  thkGoalWait: ['Goal weight {kg}: a date once your weigh-ins show a 2-week trend', 'Βάρος-στόχος {kg}: ημερομηνία μόλις τα ζυγίσματα δείξουν τάση 2 εβδομάδων'],
  thkGoalSub: ['Your goal weight, from your trend weight and its pace', 'Ο στόχος βάρους σου, από την τάση του βάρους σου και τον ρυθμό της'],
  actGoalW: ['Goal Weight: {n}', 'Βάρος-Στόχος: {n}'], actGoalWOff: ['Remove Goal Weight', 'Αφαίρεση Βάρους-Στόχου'],
  ciMonthFood: ['A new month. Want a short look back at {m} and one thing to focus on?', 'Νέος μήνας. Θες μια σύντομη ματιά στον μήνα που πέρασε ({m}) και ένα πράγμα να προσέξεις;'],
  ciMonthFoodAsk: ['Give me a short look back at {m}: food, protein and weight. Then one thing to focus on this month.', 'Κάνε μου μια σύντομη ανασκόπηση του μήνα που πέρασε ({m}): φαγητό, πρωτεΐνη και βάρος. Μετά ένα πράγμα να προσέξω αυτόν τον μήνα.'],
  ciMonthGym: ['A new month. Want a short look back at {m} and one thing to focus on?', 'Νέος μήνας. Θες μια σύντομη ματιά στον μήνα που πέρασε ({m}) και ένα πράγμα να προσέξεις;'],
  ciMonthGymAsk: ['Give me a short look back at {m}: workouts, strength and recovery. Then one thing to focus on this month.', 'Κάνε μου μια σύντομη ανασκόπηση του μήνα που πέρασε ({m}): προπονήσεις, δύναμη και αποκατάσταση. Μετά ένα πράγμα να προσέξω αυτόν τον μήνα.'],
  // owner 8 Dec 2026 (items 5-6): an odd jump in one exercise → Recalibrate / Keep As Is
  ciOddUp: ['{n} jumped {p}% in one workout: {a} → {b}. If your earlier numbers were off, recalibrate so your stats start from today.', 'Το {n} ανέβηκε {p}% σε μία προπόνηση: {a} → {b}. Αν τα προηγούμενα νούμερα ήταν λάθος, κάνε επαναρύθμιση ώστε τα στατιστικά να ξεκινούν από σήμερα.'],
  ciOddDown: ['{n} dropped {p}% in one workout: {a} → {b}. If your earlier numbers were off, recalibrate so your stats start from today.', 'Το {n} έπεσε {p}% σε μία προπόνηση: {a} → {b}. Αν τα προηγούμενα νούμερα ήταν λάθος, κάνε επαναρύθμιση ώστε τα στατιστικά να ξεκινούν από σήμερα.'],
  ciOddCal: ['Recalibrate', 'Επαναρύθμιση'], ciOddKeep: ['Keep As Is', 'Κράτα Τα'], ciOddCalDone: ['Recalibrated: {n} counts from today', 'Έγινε: το {n} μετράει από σήμερα'], ciOddKeepDone: ['Kept as is', 'Έμειναν όπως ήταν'],
  // Coaches 3.0 C2: short comments right after a workout / a meal
  ciPrW: ['Nice session. New best on {n}: {w} kg × {r}.', 'Ωραία προπόνηση. Νέο ρεκόρ στο {n}: {w} kg × {r}.'], ciPrV: ['Nice session. Your most volume yet on {n}.', 'Ωραία προπόνηση. Ο μεγαλύτερος όγκος σου μέχρι τώρα στο {n}.'],
  ciPrAsk: ['How do I keep {n} going up?', 'Πώς θα συνεχίσει να ανεβαίνει το {n};'],
  ciProtGap: ['About {g} g protein to go today.', 'Λείπουν περίπου {g} g πρωτεΐνης για σήμερα.'], ciProtGapF: ['Your usual {f} has about {g} g.', 'Το {f} που τρως συχνά έχει περίπου {g} g.'],
  ciProtGapAsk: ['What can I eat tonight for about {g} g more protein?', 'Τι να φάω απόψε για περίπου {g} g πρωτεΐνη ακόμα;'],
  // Coaches 3.0 C3: the 1-day note when a coach heard them sound tired / stressed (What You Told the Coaches)
  moodLow: ['Sounded tired or stressed in a chat', 'Ακούστηκε κούραση ή άγχος σε μια συζήτηση'],
  // Coaches 3.0 C4: "Why?" on a proposed card — the records the advice used
  whyBtn: ['Why?', 'Γιατί;'], whySaid: ['What you said in this chat', 'Όσα είπες σε αυτή τη συζήτηση'],
  whyDiary: ['Your diary, {d}: {n}, {a}', 'Το ημερολόγιό σου, {d}: {n}, {a}'],
  whyIntake: ['Last 14 days ({n} days logged): about {k} kcal and {p} g protein a day', 'Τελευταίες 14 μέρες ({n} μέρες καταγραφής): περίπου {k} kcal και {p} g πρωτεΐνη τη μέρα'],
  whyWeight: ['Latest weigh-in: {w} ({d})', 'Τελευταίο ζύγισμα: {w} ({d})'], whyTrend: ['Weight over the last 4 weeks: {a} → {b}', 'Βάρος τις τελευταίες 4 εβδομάδες: {a} → {b}'],
  whyWk: ['Workouts in the last 4 weeks: {n}', 'Προπονήσεις τις τελευταίες 4 εβδομάδες: {n}'], whyTgNow: ['Your targets now: {x}', 'Οι στόχοι σου τώρα: {x}'],
  whyPlanNow: ['Your plan now: {x}', 'Το πρόγραμμά σου τώρα: {x}'], whyPlanNone: ['No weekly plan set yet', 'Δεν έχεις ορίσει ακόμα εβδομαδιαίο πρόγραμμα'],
  whyShop: ['Your shopping list has {n} items; these were not on it', 'Η λίστα αγορών σου έχει {n} είδη· αυτά δεν ήταν μέσα'],
  whyRules: ['Your food rules now: {x}', 'Οι κανόνες φαγητού σου τώρα: {x}'], whyRulesNone: ['No food rules saved yet', 'Δεν έχεις αποθηκεύσει ακόμα κανόνες φαγητού'],
  whySupp: ['{d}: {n} of {m} supplements ticked', '{d}: {n} από {m} συμπληρώματα σημειωμένα'], whySaved: ['Saved workouts: {n}', 'Αποθηκευμένες προπονήσεις: {n}'],
  whyFlag: ['Problem mark on {n} since {d}', 'Σημάδι προβλήματος στο {n} από {d}'],
  whyLooked: ['The coach looked at: {x}', 'Ο προπονητής κοίταξε: {x}'],
  whyTWk: ['your workouts', 'τις προπονήσεις σου'], whyTEx: ['that exercise\'s history', 'το ιστορικό της άσκησης'], whyTPlan: ['your weekly plan', 'το εβδομαδιαίο πρόγραμμα'],
  whyTSaved: ['your saved workouts', 'τις αποθηκευμένες προπονήσεις'], whyTDiary: ['your food diary', 'το ημερολόγιο φαγητού'], whyTTg: ['your targets', 'τους στόχους σου'],
  whyTW: ['your weigh-ins', 'τα ζυγίσματά σου'], whyTSupp: ['your supplements', 'τα συμπληρώματά σου'], whyTFridge: ['your fridge', 'το ψυγείο σου'], whyTShop: ['your shopping list', 'τη λίστα αγορών'],
  whyTMeals: ['your saved meals', 'τα αποθηκευμένα γεύματα'], whyTFoods: ['your foods', 'τα φαγητά σου'], whyTWeeks: ['your last few weeks', 'τις τελευταίες εβδομάδες σου'],
  whyTFlags: ['your problem marks', 'τα σημάδια προβλημάτων'], whyTMem: ['what you told the coaches', 'όσα είπες στους προπονητές'], whyTChats: ['earlier chats', 'παλιότερες συζητήσεις'],
  whyTRec: ['RECOVERY+', 'RECOVERY+'],
  // Coaches 3.0 C5: the shared day plan (tomorrow is leg day → more carbs tonight)
  ciCarbLegs: ['Leg day tomorrow{n}. A dinner with more carbs tonight (rice, pasta, potatoes) helps you train well.', 'Αύριο έχεις πόδια{n}. Ένα βραδινό με περισσότερους υδατάνθρακες απόψε (ρύζι, ζυμαρικά, πατάτες) θα σε βοηθήσει να προπονηθείς καλά.'],
  ciCarbFull: ['Full-body workout tomorrow{n}. A dinner with more carbs tonight (rice, pasta, potatoes) helps you train well.', 'Αύριο έχεις προπόνηση όλου του σώματος{n}. Ένα βραδινό με περισσότερους υδατάνθρακες απόψε (ρύζι, ζυμαρικά, πατάτες) θα σε βοηθήσει να προπονηθείς καλά.'],
  ciCarbAsk: ['What should I eat tonight before tomorrow\'s workout?', 'Τι να φάω απόψε πριν από την αυριανή προπόνηση;'],
  // Coaches 3.0 C7: a phase that has run long → a review
  ciPhaseCut: ['You\'ve been cutting for {w} weeks (since {d}). A good moment to look at it: keep going, take a few weeks at maintenance, or change the goal?', 'Κάνεις γράμμωση εδώ και {w} εβδομάδες (από {d}). Καλή στιγμή να το δούμε: συνεχίζεις, κάνεις λίγες εβδομάδες συντήρηση ή αλλάζεις στόχο;'],
  ciPhaseBulk: ['You\'ve been bulking for {w} weeks (since {d}). A good moment to look at it: keep going, take a few weeks at maintenance, or change the goal?', 'Κάνεις όγκο εδώ και {w} εβδομάδες (από {d}). Καλή στιγμή να το δούμε: συνεχίζεις, κάνεις λίγες εβδομάδες συντήρηση ή αλλάζεις στόχο;'],
  ciPhaseCutAsk: ['Should I take a break from cutting?', 'Να κάνω ένα διάλειμμα από τη γράμμωση;'], ciPhaseBulkAsk: ['Should I keep bulking?', 'Να συνεχίσω τον όγκο;'],
  // Coaches 3.0 C8: fatigue over weeks (RECOVERY+) → the lighter-week check-in
  ciLightWk: ['{n} hard weeks in a row without an easier one. Tiredness builds up over weeks even when every muscle looks ready; a lighter week can take the edge off.', '{n} δύσκολες εβδομάδες στη σειρά χωρίς μια πιο ελαφριά. Η κούραση μαζεύεται με τις εβδομάδες ακόμα κι όταν κάθε μυς δείχνει έτοιμος· μια πιο ελαφριά εβδομάδα μπορεί να τη μειώσει.'],
  // Coaches 3.0 D7: the answer length they like, per coach (a preference note; the text starts with "more" for more detail)
  lenShort: ['shorter answers', 'πιο σύντομες απαντήσεις'], lenLong: ['more detail in answers', 'πιο αναλυτικές απαντήσεις'],
  // Coaches 3.0 A9: more pieces in the answers (js/athlete/charts.js)
  chCompare: ['Strength Compared', 'Σύγκριση Δύναμης'], chWeeks: ['This Week vs Last Week', 'Αυτή η Εβδομάδα vs Προηγούμενη'], chThisWk: ['Last 7 Days', 'Τελευταίες 7 Μέρες'], chLastWk: ['7 Days Before', '7 Μέρες Πριν'],
  chKcalAvg: ['Calories a Day', 'Θερμίδες τη Μέρα'], chProtAvg: ['Protein a Day', 'Πρωτεΐνη τη Μέρα'], chWorkouts: ['Workouts', 'Προπονήσεις'], chMainSets: ['Working Sets', 'Κύρια Σετ'],
  chLoggedDays: ['Daily averages over the days you logged food ({a} and {b} days).', 'Μέσοι όροι στις μέρες που κατέγραψες φαγητό ({a} και {b} μέρες).'],
  chGoals: ['Your Targets So Far', 'Οι Στόχοι σου Μέχρι Τώρα'], chKcal1: ['Calories', 'Θερμίδες'], chHistory: ['Recent Sessions: {n}', 'Πρόσφατες Προπονήσεις: {n}'],
  chDate: ['Date', 'Ημερομηνία'], chBest: ['Best Set', 'Καλύτερο Σετ'], chE1: ['Est. 1RM', 'Εκτ. 1RM'], chExercises: ['Exercises Side by Side', 'Ασκήσεις Δίπλα Δίπλα'], chSteps: ['Step by Step', 'Βήμα Βήμα'],
  chSetsBand: ['The shaded band is a common weekly range for growth: about {a}–{b} hard sets per muscle group.', 'Η σκιασμένη ζώνη είναι ένα συνηθισμένο εβδομαδιαίο εύρος για ανάπτυξη: περίπου {a}–{b} σκληρά σετ ανά μυϊκή ομάδα.'],
  gcmTitle: ['Which Exercise Do You Mean?', 'Ποια Άσκηση Εννοείς;'], gcmFew: ['Is It One of These?', 'Μήπως Είναι Μία από Αυτές;'],
  coachExInfo: ['Exercise Info', 'Πληροφορίες Άσκησης'], coachWatchForm: ['Watch Form', 'Δες την Τεχνική'],
  gcMachAdd: ['Add To My Exercises', 'Προσθήκη Στις Ασκήσεις Μου'], gcMachSaved: ['“{n}” is in your exercises', 'Το «{n}» μπήκε στις ασκήσεις σου'], gcMachNew: ['New Exercise For This Machine', 'Νέα Άσκηση Για Αυτό Το Μηχάνημα'],
  smUpdTpl: ['Save Changes To Workout', 'Αποθήκευση Αλλαγών Στην Προπόνηση'], tplUpdatedT: ['Updated “{n}” with your changes', 'Το «{n}» ενημερώθηκε με τις αλλαγές σου'],
});
Object.assign(S, {   // Settings › Theme: two Special Looks with their own fixed background (Kyoto Dusk, Moon Haze) + faint drifting icons behind the normal themes
  thLooks: ['Special Looks', 'Ειδικές Εμφανίσεις'], thKyoto: ['Kyoto Dusk', 'Σούρουπο Στο Κιότο'], thMoon: ['Moon Haze', 'Φεγγαρίσια Ομίχλη'], thPlum: ['Plum Ember', 'Δαμασκηνί Θράκα'],
  thLowTide: ['Low Tide', 'Άμπωτη'],
  thAurora: ['Aurora Field', 'Λιβάδι Του Σέλαος'], thLantern: ['Lantern Dusk', 'Σούρουπο Με Φανάρια'],
  thCarbon: ['Carbon Fibre', 'Ανθρακόνημα'], thTopo: ['Summit Lines', 'Γραμμές Κορυφής'], thSpace: ['Deep Space', 'Βαθύ Διάστημα'], thDunes: ['Sand Dunes', 'Αμμόλοφοι'],
  thFixedNote: ['{n} has its own fixed look. Tap Dark, Light or Automatic to go back to your colour.', 'Η εμφάνιση «{n}» είναι σταθερή. Πάτα Σκούρο, Ανοιχτό ή Αυτόματο για να γυρίσεις στο χρώμα σου.'],
  thIcons: ['Background Icons', 'Εικονίδια Φόντου'], thIconsOff: ['Off', 'Ανενεργά'], thIconsOn: ['On', 'Ενεργά'],
  thIconsNote: ['Faint icons float up behind the pages.', 'Αχνά εικονίδια ανεβαίνουν πίσω από τις σελίδες.'],
});

// Exercise card tools wheel (owner, Dec 2026): one button top right holds L | R, Form, Swap, Machine Position, Attachment, LB Attempt and Settings (js/gym.js › wheel*)
Object.assign(S, {
  whBtnL: ['Exercise Tools', 'Εργαλεία Άσκησης'],
  whMach: ['Machine', 'Μηχάνημα'], whAtt: ['Attachment', 'Εξάρτημα'], whLb: ['LB Attempt', 'LB Προσπάθεια'], whSet: ['Settings', 'Ρυθμίσεις'],
  whOnS: ['On', 'On'], whOffS: ['Off', 'Off'],
  whUniN: ['Left / Right', 'Αριστερά / Δεξιά'],
  whUnav: ['Unavailable', 'Μη Διαθέσιμο'], whPick: ['Drag To Pick', 'Σύρε Για Επιλογή'], whCancel: ['Centre Cancels', 'Το Κέντρο Ακυρώνει'],
  whTurnOn: ['Let Go To Turn On', 'Άφησε Για Ενεργό'], whTurnOff: ['Let Go To Turn Off', 'Άφησε Για Ανενεργό'],
  whOpen: ['Let Go To Open', 'Άφησε Για Άνοιγμα'], whOpenS: ['Open', 'Άνοιγμα'], whToggle: ['Toggle', 'Εναλλαγή'], whChange: ['Let Go To Change', 'Άφησε Για Αλλαγή'],
  whHint: ['Slide back to the centre to cancel', 'Γύρνα στο κέντρο για ακύρωση'],
  whUniOn: ['Left / Right On', 'Αριστερά / Δεξιά Ενεργό'], whUniOff: ['Left / Right Off', 'Αριστερά / Δεξιά Ανενεργό'],
  whLbOn: ['Leaderboard Attempt On', 'Προσπάθεια Κατάταξης Ενεργή'], whLbOff: ['Leaderboard Attempt Off', 'Προσπάθεια Κατάταξης Ανενεργή'],
  exsExtrasT: ['Set Extras', 'Επιπλέον Σετ'], exsTipsC: ['Gym Coach Tips', 'Συμβουλές Gym Coach'], exsLbC: ['Leaderboard Attempts', 'Προσπάθειες Κατάταξης'],
  // Athlete Profile part 2: the answer checker (js/athlete/guard.js)
  guardAllergy: ['Heads up: this mentions {n}, which is on your allergy list. Skip it or pick a safe swap.', 'Προσοχή: εδώ αναφέρεται {n}, που είναι στις αλλεργίες σου. Παράλειψέ το ή διάλεξε μια ασφαλή εναλλακτική.'],
  guardIdeasCut: ['Ideas left out because of your allergies: {c} ({n}).', 'Ιδέες που άφησα έξω λόγω αλλεργίας: {c} ({n}).'],
  guardIdeasNone: ['Every idea had something from your allergy list in it ({n}), so none are shown. Try again.', 'Όλες οι ιδέες είχαν κάτι από τις αλλεργίες σου ({n}), οπότε δεν δείχνω καμία. Δοκίμασε ξανά.'],
  guardIdeasSoft: ['One of these has something you said you avoid: {n}.', 'Κάποια από αυτές έχει κάτι που είπες ότι αποφεύγεις: {n}.'],
  guardRecipe: ['it had something from your allergy list in it ({n}). Try again or name another dish.', 'είχε κάτι από τις αλλεργίες σου ({n}). Δοκίμασε ξανά ή πες άλλο πιάτο.'],
  guardHas: ['This has something on your allergy list: {n}.', 'Αυτό έχει κάτι από τις αλλεργίες σου: {n}.'],
  guardMay: ['This often has {n} in it. Check the labels.', 'Αυτό συχνά περιέχει {n}. Έλεγξε τις ετικέτες.'],
  guardHasSoft: ['This has something you said you avoid: {n}.', 'Αυτό έχει κάτι που είπες ότι αποφεύγεις: {n}.'],
  guardAvoid: ['Note: this mentions {n}, which you said you avoid. Swap it for something you eat.', 'Σημείωση: εδώ αναφέρεται {n}, που είπες ότι αποφεύγεις. Άλλαξέ το με κάτι που τρως.'],
  gcRecInj: ['Careful: {e} works your {m}, marked as a risk of injury. Pick another exercise until it heals.', 'Προσοχή: το {e} δουλεύει περιοχή με σήμανση κινδύνου τραυματισμού ({m}). Διάλεξε άλλη άσκηση μέχρι να επουλωθεί.'],
  gcRecStrain: ['Go easy: {e} works your {m}, marked as strained. Keep it light or swap it.', 'Με προσοχή: το {e} δουλεύει περιοχή με σήμανση καταπόνησης ({m}). Κράτα το ελαφρύ ή άλλαξέ το.'],
  gcRecSaid: ['You said your {m} hurts: {e} works it. Keep it light or swap it.', 'Είπες ότι σε πονάει εδώ: {m}. Το {e} το δουλεύει, οπότε κράτα το ελαφρύ ή άλλαξέ το.'],
  // Athlete Profile part 6: the visible page (js/athlete/profile-ui.js) and its Food Library tile
  apTitle: ['Your Info', 'Τα Στοιχεία σου'], apIntro: ['The coaches, RECOVERY+ and the app use these. Changes save at once.', 'Τα χρησιμοποιούν οι coaches, το RECOVERY+ και η εφαρμογή. Οι αλλαγές αποθηκεύονται αμέσως.'],
  apFilled: ['{n} of {m} filled in', '{n} από {m} συμπληρωμένα'], apYou: ['About You', 'Για Σένα'], apAge: ['Age', 'Ηλικία'], apSex: ['Sex', 'Φύλο'], apHeight: ['Height', 'Ύψος'],
  apWeight: ['Weight', 'Βάρος'], apWeightWhere: ['Log your weight on Today.', 'Κατέγραψε το βάρος σου στο Σήμερα.'], apGoal: ['Goal', 'Στόχος'], apGoalWhere: ['Change it in Settings › Targets.', 'Άλλαξέ τον στις Ρυθμίσεις › Στόχοι.'],
  apNotSet: ['Not set', 'Δεν έχει οριστεί'], apTraining: ['Training', 'Προπόνηση'], apExp: ['Experience', 'Εμπειρία'], apExpNew: ['<1 Year', '<1 Χρόνο'], apExpMid: ['~1 Year', '~1 Χρόνο'], apExpSome: ['1-3 Years', '1-3 Χρόνια'], apExpYears: ['3+ Years', '3+ Χρόνια'],
  apWhere: ['Where You Train', 'Πού Προπονείσαι'], apAtGym: ['Gym', 'Γυμναστήριο'], apAtHome: ['Home', 'Σπίτι'], apAtBoth: ['Both', 'Και Τα Δύο'],
  apDays: ['Training Days', 'Μέρες Προπόνησης'], apDaysN: ['{n} a week', '{n} την εβδομάδα'], apDaysWhere: ['Set them in the Week Planner.', 'Όρισέ τες στο Πρόγραμμα Εβδομάδας.'],
  apLimits: ['Injuries And Limits', 'Τραυματισμοί Και Περιορισμοί'], apLimitsPh: ['e.g. bad left knee, no overhead pressing', 'π.χ. πονάει το αριστερό γόνατο, όχι πιέσεις πάνω από το κεφάλι'],
  apLimitsHint: ['Workouts from the coaches avoid loading these until you remove them.', 'Οι προπονήσεις των coaches δεν τα επιβαρύνουν μέχρι να τα αφαιρέσεις.'],
  apFood: ['Food Rules', 'Κανόνες Φαγητού'],
  fhProfT: ['Athlete Profile', 'Προφίλ Αθλητή'],
  // Athlete Profile part 7: cards
  injMarkQ: ['Mark {m} On Your Recovery Map?', 'Σημείωση Για {m} Στον Χάρτη Αποκατάστασης;'], injMarkDays: ['about {d} days', 'περίπου {d} μέρες'],
  actProf: ['Save To Your Profile: {f}', 'Αποθήκευση Στο Προφίλ Σου: {f}'],
  actFixWk: ['Fix {n} On {d}', 'Διόρθωση {n} Στις {d}'], actFixSet: ['Set {n}: {a} → {b}', 'Σετ {n}: {a} → {b}'], actFixDel: ['removed', 'αφαιρείται'], actFixAll: ['{n} sets: {k} kg each (top set {a} → {b} kg)', '{n} σετ: {k} kg στο καθένα (κορυφαίο σετ {a} → {b} kg)'],
  guardRecR: ['RECOVERY+ says your {m} are still recovering (about {h} h left).', 'Το RECOVERY+ λέει ότι οι μύες ({m}) είναι ακόμα σε αποκατάσταση (περίπου {h} ώρες ακόμα).'],   // item 14
  guardRecU: ['RECOVERY+ does not know yet how recovered your {m} are (no recent data).', 'Το RECOVERY+ δεν ξέρει ακόμα πόσο έχουν αποκατασταθεί οι μύες ({m}) (δεν υπάρχουν πρόσφατα στοιχεία).'],
  guardRecF: ['This is advice: whether you train is your call.', 'Αυτό είναι συμβουλή: το αν θα προπονηθείς το αποφασίζεις εσύ.'],
  guardNums: ['The app\'s own numbers: {x}.', 'Οι αριθμοί της εφαρμογής: {x}.'], guardNK: ['calorie target {k} kcal today', 'στόχος θερμίδων σήμερα {k} kcal'],
  guardNP: ['protein target {p} g', 'στόχος πρωτεΐνης {p} g'], guardNW: ['latest weight {w}', 'τελευταίο βάρος {w}'],
  whyRec: ['RECOVERY+ reading now: still recovering: {x}', 'Μέτρηση RECOVERY+ τώρα: ακόμα σε αποκατάσταση: {x}'], whyRecG: ['{m} about {h} h', '{m} περίπου {h} ώρες'],
  whyRecAll: ['RECOVERY+ reading now: every muscle with data is ready', 'Μέτρηση RECOVERY+ τώρα: όλοι οι μύες με δεδομένα είναι έτοιμοι'],
  ciHardFuel: ['A hard workout today ({n} working sets), and the food logged so far is light: {k} kcal, {p} g protein. A proper meal in the next couple of hours helps you recover.', 'Δύσκολη προπόνηση σήμερα ({n} σετ εργασίας) και όσα φαγητά έχεις καταγράψει μέχρι τώρα είναι λίγα: {k} kcal, {p} g πρωτεΐνη. Ένα κανονικό γεύμα τις επόμενες δύο ώρες βοηθά την αποκατάσταση.'],
  ciHardFuelAsk: ['What should I eat after today\'s workout?', 'Τι να φάω μετά τη σημερινή προπόνηση;'],
  whyFixWk: ['Your log for {d}: {n} workout(s) that day', 'Το ημερολόγιό σου για {d}: {n} προπόνηση(-εις) εκείνη τη μέρα'],
});
// Premium coach charts (owner, 9 Dec 2026): headlines, chips and legends of the chart cards (js/athlete/charts.js)
Object.assign(S, {
  chToday: ['Today', 'Σήμερα'], chOfToday: ['of {t} today', 'από {t} σήμερα'], chOfOn: ['of {t} on {d}', 'από {t} στις {d}'],
  chToGo: ['{n} to go', 'λείπουν {n}'], chOverBy: ['{n} over', '{n} πάνω'], chAvgN: ['{n}-day avg {v}', 'μ.ό. {n} ημερών {v}'],
  chEaten: ['Eaten', 'Έφαγες'], chTarget: ['Target', 'Στόχος'], chOfN: ['of {n}', 'από {n}'], chKgMax: ['kg estimated max', 'kg εκτιμώμενο μέγιστο'],
  chSince: ['{n} since {d}', '{n} από {d}'], chNewBest: ['New Best', 'Νέο Ρεκόρ'], chSetsU: ['sets', 'σετ'],
  chInRange: ['{a} of {b} muscles in the growth range', '{a} από {b} μύες στο εύρος ανάπτυξης'], chYourSets: ['Your sets', 'Τα σετ σου'],
  chBandN: ['Growth range {a}–{b}', 'Εύρος ανάπτυξης {a}–{b}'], chKcalDay: ['kcal / day', 'kcal / ημέρα'], chSame: ['same', 'ίδιο'],
  chFibre: ['Fibre', 'Φυτικές Ίνες'], chMBreak: ['Morning', 'Πρωί'], chMLunch: ['Lunch', 'Μεσημέρι'], chMSnack: ['Afternoon', 'Απόγευμα'], chMDinner: ['Dinner', 'Βραδινό'], chMLate: ['Late', 'Αργά'],
  chProtMeals: ['Protein By Meal', 'Πρωτεΐνη Ανά Γεύμα'], chMealsHit: ['of {n} meals reached {g} g', 'από {n} γεύματα έφτασαν τα {g} g'], chPerMeal: ['{g} g per meal', '{g} g ανά γεύμα'], chPerMealT: ['Per-meal aim', 'Στόχος ανά γεύμα'],
  chConsist: ['Protein Consistency', 'Σταθερότητα Πρωτεΐνης'], chConsistU: ['of 28 days on protein target', 'από 28 μέρες στον στόχο πρωτεΐνης'], chLoggedN: ['{n} days logged', '{n} μέρες καταγραφής'],
  chHit: ['Target reached', 'Στόχος επιτεύχθηκε'], chShort: ['Logged, short', 'Καταγράφηκε, λίγο'], chNoLog: ['Nothing logged', 'Χωρίς καταγραφή'],
  chElectro: ['Salt And Potassium', 'Αλάτι Και Κάλιο'], chSodium: ['Sodium', 'Νάτριο'], chPotassium: ['Potassium', 'Κάλιο'], chOverLimit: ['Over the daily limit', 'Πάνω από το ημερήσιο όριο'],
  chUnderLimit: ['Under the daily limit', 'Κάτω από το ημερήσιο όριο'], chAimMet: ['Aim reached', 'Ο στόχος επιτεύχθηκε'],
  chElectroHint: ['Sodium: keep under 2,300 mg. Potassium: aim for about 3,400 mg. Only foods with these values count.', 'Νάτριο: κάτω από 2.300 mg. Κάλιο: περίπου 3.400 mg. Μετράνε μόνο τρόφιμα με αυτές τις τιμές.'],
  chReady: ['Readiness', 'Ετοιμότητα'], chReadyU: ['of {n} days ready to train', 'από {n} μέρες έτοιμος για προπόνηση'], chCaution: ['Take it easier', 'Πιο ελαφριά'], chRestDay: ['Rest', 'Ξεκούραση'],
  chForecast: ['When Muscles Are Ready', 'Πότε Είναι Έτοιμοι Οι Μύες'], chMorning: ['morning', 'πρωί'], chAfternoon: ['afternoon', 'απόγευμα'], chEvening: ['evening', 'βράδυ'], chTomorrow: ['Tomorrow', 'Αύριο'],
  chPrs: ['New Bests', 'Νέα Ρεκόρ'], chPrsU: ['new bests in 30 days', 'νέα ρεκόρ σε 30 μέρες'], chLatest: ['Latest', 'Πιο Πρόσφατο'],
  chVolume: ['Weekly Sets', 'Σετ Ανά Εβδομάδα'], chThisWk1: ['This week', 'Αυτή η εβδομάδα'], chSetsWk: ['sets this week', 'σετ αυτή την εβδομάδα'], chVsAvg: ['{n} vs average', '{n} από τον μέσο όρο'],
  chLifts: ['Main Lifts, 4 Weeks', 'Κύριες Ασκήσεις, 4 Εβδομάδες'], chLiftsU: ['of {n} lifts went up', 'από {n} ασκήσεις ανέβηκαν'],
  chWGoal: ['Weight To Goal', 'Βάρος Προς Τον Στόχο'], chGoalMet: ['Goal reached', 'Ο στόχος επιτεύχθηκε'], chGoalN: ['Goal {n}', 'Στόχος {n}'], chWeightL: ['Your weight', 'Το βάρος σου'], chGoalL: ['Goal', 'Στόχος'],
  chWorkoutsWk: ['Workouts Per Week', 'Προπονήσεις Ανά Εβδομάδα'], chOfPlan: ['of {n} planned this week', 'από {n} προγραμματισμένες αυτή την εβδομάδα'], chWeeksMet: ['Plan met {n} of the last {m} weeks', 'Πρόγραμμα τηρήθηκε {n} από τις τελευταίες {m} εβδομάδες'], chNowWk: ['Now', 'Τώρα'],
  chDone: ['Done', 'Έγιναν'], chPlanned: ['Planned', 'Προγραμματισμένες'],
  chInjuries: ['Marked Muscles', 'Σημειωμένοι Μύες'], chDaysU: ['days', 'μέρες'], chInjHist: ['Injury History', 'Ιστορικό Τραυματισμών'], chHealed: ['Healed', 'Επουλώθηκε'], chMarked: ['Marked', 'Σημειώθηκε'], chSaid: ['You said', 'Είπες'],
  injRfIntro: ['A few quick safety questions first, so I know if a doctor should check it.', 'Πρώτα μερικές γρήγορες ερωτήσεις ασφαλείας, για να ξέρω αν πρέπει να το δει γιατρός.'],
  injRfBack: ['Any trouble controlling your pee or poo, or numbness between your legs or inner thighs?', 'Δυσκολία να ελέγξεις την ούρηση ή τις κενώσεις, ή μούδιασμα ανάμεσα στα πόδια ή στους εσωτερικούς μηρούς;'],
  injRfChest: ['Does the pain come with breathlessness, dizziness or sweating, or spread to your arm, neck or jaw?', 'Ο πόνος έρχεται με λαχάνιασμα, ζάλη ή εφίδρωση, ή απλώνεται στο χέρι, στον λαιμό ή στο σαγόνι;'],
  injRfNerve: ['Any numbness, tingling or weakness spreading down an arm or a leg?', 'Μούδιασμα, μυρμήγκιασμα ή αδυναμία που απλώνεται σε χέρι ή πόδι;'],
  injRfUse: ["Can you not put weight on it or use it at all, or does it look out of shape?", 'Δεν μπορείς καθόλου να το πατήσεις ή να το χρησιμοποιήσεις, ή φαίνεται παραμορφωμένο;'],
  injRfBody: ['Any of these: a swollen, warm, red calf; dark, cola-coloured pee with very sore, swollen muscles; or a fever with a hot, red swelling?', 'Κάτι από αυτά: πρησμένη, ζεστή, κόκκινη γάμπα· σκούρα ούρα σαν κόλα με πολύ πονεμένους, πρησμένους μύες· ή πυρετός με ζεστό, κόκκινο πρήξιμο;'],
  injRfLong: ['Has it lasted over a week without getting better, woken you at night, or does a joint give way or lock?', 'Κρατάει πάνω από μια εβδομάδα χωρίς βελτίωση, σε ξυπνάει τη νύχτα, ή μια άρθρωση «φεύγει» ή κλειδώνει;'],
  docNowT: ['Get Urgent Help Now', 'Ζήτα Επείγουσα Βοήθεια Τώρα'],
  docNow: ["Call your local emergency number (112 in Europe) or go to the emergency department now. Don't train and don't drive yourself there.", 'Κάλεσε τον αριθμό έκτακτης ανάγκης (112) ή πήγαινε στα επείγοντα τώρα. Μην προπονηθείς και μην οδηγήσεις μόνος σου.'],
  docTodayT: ['See A Doctor Today', 'Δες Γιατρό Σήμερα'],
  docToday: ['Please see a doctor or urgent care today, before any more training. Rest this area until it is checked.', 'Δες γιατρό ή πήγαινε σε εφημερεύον σήμερα, πριν από οποιαδήποτε προπόνηση. Ξεκούρασε αυτή την περιοχή μέχρι να ελεγχθεί.'],
  docSoonT: ['Book A Doctor Or Physio', 'Κλείσε Γιατρό Ή Φυσιοθεραπευτή'],
  docSoon: ['Book a doctor or physio in the next few days so they can check it. Train around it, not through it.', 'Κλείσε ραντεβού με γιατρό ή φυσιοθεραπευτή τις επόμενες μέρες για να το ελέγξουν. Προπονήσου γύρω από αυτό, όχι μέσα από τον πόνο.'],
  docWhy: ['Because: {x}.', 'Επειδή: {x}.'], docNote: ["I can't diagnose: this is a safety check, not a diagnosis.", 'Δεν κάνω διάγνωση: αυτός είναι έλεγχος ασφαλείας, όχι διάγνωση.'],
  rfWhyChest: ['chest pain with breathlessness, dizziness or pain spreading to the arm or jaw can be the heart, not a muscle', 'πόνος στο στήθος με λαχάνιασμα, ζάλη ή πόνο που απλώνεται στο χέρι ή στο σαγόνι μπορεί να είναι η καρδιά, όχι μυς'],
  rfWhyBack: ['back pain with bladder or bowel trouble, or numbness between the legs, needs checking at once', 'πόνος στη μέση με πρόβλημα στην ούρηση ή στις κενώσεις, ή μούδιασμα ανάμεσα στα πόδια, θέλει άμεσο έλεγχο'],
  rfWhyNerve: ['numbness, tingling or weakness spreading down a limb can mean a nerve is involved', 'μούδιασμα, μυρμήγκιασμα ή αδυναμία σε χέρι ή πόδι μπορεί να σημαίνει ότι εμπλέκεται νεύρο'],
  rfWhyUse: ["not being able to use it, or it looking out of shape, can mean a bad tear, a break or a dislocation", 'αν δεν μπορείς να το χρησιμοποιήσεις ή φαίνεται παραμορφωμένο, μπορεί να είναι σοβαρή ρήξη, κάταγμα ή εξάρθρωση'],
  rfWhyBody: ['a hot, swollen calf, dark pee with very sore muscles, or a fever with a red swelling need a doctor the same day', 'ζεστή πρησμένη γάμπα, σκούρα ούρα με πολύ πονεμένους μύες, ή πυρετός με κόκκινο πρήξιμο θέλουν γιατρό την ίδια μέρα'],
  rfWhyLong: ['pain that lasts, wakes you at night, or a joint that gives way or locks should be checked', 'πόνος που κρατάει, σε ξυπνάει τη νύχτα, ή άρθρωση που «φεύγει» ή κλειδώνει πρέπει να ελεγχθεί'],
});
Object.assign(S, {   // Start Workout + Saved Workouts windows (pop-up redesign)
  swTitleT: ['Swap Exercise', 'Αλλαγή Άσκησης'], stTitleStart: ['Start Workout', 'Ξεκίνα Προπόνηση'], tpkTitle: ['Saved Workouts', 'Αποθηκευμένες'], stPlannedToday: ['Planned For Today', 'Προγραμματισμένη Για Σήμερα'], tpkSearchPh: ['Search Saved Workouts…', 'Αναζήτηση Αποθηκευμένων Προπονήσεων…'], tpkNone: ['No Results', 'Κανένα Αποτέλεσμα'],
});

Object.assign(S, { mpPin: ['Pin', 'Πείρος'], mpDone: ['Done', 'Τέλος'] });
Object.assign(S, { kgStepT: ['Auto Steps', 'Αυτόματα Βήματα'], exsMiscT: ['Sounds And Finishing', 'Ήχοι Και Ολοκλήρωση'], exsReset: ['Reset', 'Επαναφορά'] });
Object.assign(S, { stkBest: ['Best Streak', 'Καλύτερη Σειρά'], stkSaverRule: ['Complete {n} workouts in a week to earn 1', 'Ολοκλήρωσε {n} προπονήσεις σε μία εβδομάδα για να κερδίσεις 1'] });
Object.assign(S, { smSaveTpl: ['Save As New Workout', 'Αποθήκευση'], svChanged: ['What Changed', 'Τι Άλλαξε'], svSaveNew: ['Save As New', 'Αποθήκευση Ως Νέα'], svTapOut: ['Tap a change to leave it out of the new workout.', 'Πάτησε μια αλλαγή για να μη μπει στη νέα προπόνηση.'] });
Object.assign(S, { smTitle: ['Finished Workout', 'Τέλος Προπόνησης'], efT: ['Effort', 'Προσπάθεια'], efLow: ['Low', 'Χαμηλή'], efMed: ['Medium', 'Μέτρια'], efHigh: ['High', 'Υψηλή'], efVHigh: ['Very High', 'Πολύ Υψηλή'], efMax: ['Max', 'Μέγιστη'] });
Object.assign(S, { smHighlights: ['Highlights', 'Στιγμιότυπα'], smSkipped: ['Skipped', 'Παραλείφθηκε'], smPRs: ['Records', 'Ρεκόρ'], smTime: ['Time', 'Διάρκεια'], smVolL: ['Volume', 'Όγκος'], smBurned: ['Burned', 'Κάηκαν'], smSetsL: ['Sets', 'Σετ'], minU: ['min', 'λεπτά'], kcalU: ['kcal', 'kcal'],
  smPostWin: ['Post-Workout Window', 'Παράθυρο Μετά Την Προπόνηση'], smPostC: ['~{c} g carbs', '~{c} g υδατάνθρακες'], smBy: ['By {t}', 'Έως {t}'], gymCoachT: ['Gym Coach', 'Gym Coach'] });
Object.assign(S, { stkTitleW: ['Workout Streak', 'Σειρά Προπονήσεων'] });
Object.assign(S, { achEarnedOf: ['{a} Of {b} Earned', '{a} Από {b} Κερδισμένα'], achDiff: ['Difficulty', 'Δυσκολία'], achSecretT: ['Secret Achievement', 'Μυστικό Επίτευγμα'], achSecretS: ['Keep training to find it', 'Συνέχισε να προπονείσαι για να το βρεις'] });
Object.assign(S, { nothingFound: ['Nothing Found', 'Δεν Βρέθηκε Τίποτα'], tryAnother: ['Try another word', 'Δοκίμασε άλλη λέξη'], chkAllGood: ['All Good', 'Όλα Καλά'], chkAllGoodS: ['Nothing needs fixing', 'Τίποτα δεν χρειάζεται διόρθωση'] });
Object.assign(S, { cookMeal: ['Create A Meal', 'Δημιουργία Γεύματος'], newMealT: ['Create A Meal', 'Δημιουργία Γεύματος'] });
// Effort connected to the app's systems (RECOVERY+ Advanced, Gym Coach note, Edit Workout, lighter-week check-in)
Object.assign(S, { recDEffHard: ['Effort rated {e}, so sets without reps in reserve count a little more', 'Προσπάθεια {e}, οπότε τα σετ χωρίς επαναλήψεις σε απόθεμα μετράνε λίγο περισσότερο'],
  recDEffEasy: ['Effort rated {e}, so sets without reps in reserve count a little less', 'Προσπάθεια {e}, οπότε τα σετ χωρίς επαναλήψεις σε απόθεμα μετράνε λίγο λιγότερο'] });
Object.assign(S, { thkEffHarder: ['Your workouts have felt harder lately for the same work', 'Οι προπονήσεις σου φαίνονται πιο δύσκολες τελευταία για την ίδια δουλειά'],
  thkEffRoom: ['Most of your workouts feel low effort: there is room to push a bit harder', 'Οι περισσότερες προπονήσεις σου θέλουν χαμηλή προσπάθεια: υπάρχει χώρος να πιέσεις λίγο παραπάνω'],
  thkEffAm: ['Morning workouts usually feel easier for you', 'Οι πρωινές προπονήσεις συνήθως σου φαίνονται πιο εύκολες'], thkEffPm: ['Evening workouts usually feel easier for you', 'Οι βραδινές προπονήσεις συνήθως σου φαίνονται πιο εύκολες'],
  thkEffUsual: ['Your usual workout effort is {e}', 'Η συνηθισμένη προσπάθειά σου στις προπονήσεις είναι {e}'],
  thkEffSub: ['From your Effort ratings after {n} workouts', 'Από τη βαθμολογία Προσπάθειας σε {n} προπονήσεις'],
  ciLightEff: ['{n} hard weeks, and your last {e} workouts were rated Very High or Max effort. A lighter week can take the edge off tiredness.', '{n} δύσκολες εβδομάδες, και οι τελευταίες {e} προπονήσεις σου βαθμολογήθηκαν με Πολύ Υψηλή ή Μέγιστη προσπάθεια. Μια πιο ελαφριά εβδομάδα μπορεί να μειώσει την κούραση.'] });
// Effort as information (Dec 2026): felt harder than expected (RECOVERY+ note), a jump in workout load (lighter-week check-in), getting fitter (About You)
Object.assign(S, { recI_effort_surprise: ['Your last workout felt harder than workouts like it usually feel for you. Sleep, food or stress can do that: listen to your body today.', 'Η τελευταία σου προπόνηση ήταν πιο δύσκολη απ’ ό,τι συνήθως νιώθεις σε παρόμοιες προπονήσεις. Ο ύπνος, το φαγητό ή το άγχος παίζουν ρόλο: άκου το σώμα σου σήμερα.'],
  thkEffFitter: ['Workouts of the same size feel easier than they used to: you are getting fitter', 'Προπονήσεις ίδιου όγκου σου φαίνονται πιο εύκολες από πριν: η φυσική σου κατάσταση βελτιώνεται'] });
Object.assign(S, { recI_hard_effort: ['Your last workout felt very hard. If you feel tired today, take it a bit easier.', 'Η τελευταία σου προπόνηση ήταν πολύ δύσκολη. Αν νιώθεις κούραση σήμερα, πάρ’ το λίγο πιο χαλαρά.'] });
// 0.7.11 #3: Skip Exercise (no set ticked, nothing typed) and the Gym Coach's swap offer after three skips in a row
Object.assign(S, { skipExPill: ['Skip Exercise', 'Παράλειψη άσκησης'], gciNSkip: ['You skipped {n} the last {k} times. Want to swap it for {to} today?', 'Παρέλειψες το {n} τις τελευταίες {k} φορές. Θες να το αλλάξεις σήμερα με {to};'] });
// 0.7.11 #10: the chain between a Left and a Right row
Object.assign(S, { lrLinkedL: ['Left and right linked: typing fills both. Tap to unlink.', 'Αριστερό και δεξί μαζί: ό,τι γράφεις μπαίνει και στα δύο. Πάτησε για αποσύνδεση.'], lrUnlinkedL: ['Left and right separate: each hand has its own kg and reps. Tap to link.', 'Αριστερό και δεξί χωριστά: κάθε χέρι έχει δικά του κιλά και επαναλήψεις. Πάτησε για σύνδεση.'] });
// 0.7.11 #12 #16 #17: Strength by Muscle counts how well you know an exercise and how tired you were; best set + total volume in its window
Object.assign(S, {
  sbmHow: ['Your % change on the exercises where this is the main muscle, compared with yourself, from the start of the period you picked (1M, 3M, 6M, 1Y or All). It resets to 0 at the start of each period. An exercise you are new to counts a little at first and fully from about the 6th time (early jumps are mostly learning the move). A set done late in a workout, when you were tired, counts a little more. Green is up, red is down, gray is no change yet.',
    'Η % αλλαγή σου στις ασκήσεις όπου αυτός είναι ο κύριος μυς, σε σύγκριση με τον εαυτό σου, από την αρχή της περιόδου που διάλεξες (1Μ, 3Μ, 6Μ, 1Ε ή Όλα). Μηδενίζεται στην αρχή κάθε περιόδου. Μια άσκηση που είναι καινούργια για σένα μετράει λίγο στην αρχή και πλήρως από την 6η περίπου φορά (τα πρώτα άλματα είναι κυρίως εκμάθηση της κίνησης). Ένα σετ στο τέλος της προπόνησης, όταν ήσουν κουρασμένος, μετράει λίγο περισσότερο. Πράσινο σημαίνει πάνω, κόκκινο κάτω, γκρι καμία αλλαγή ακόμα.'],
  sbmBest: ['Best Set', 'Καλύτερο Σετ'], sbmVol: ['Total Volume', 'Συνολικός Όγκος'],
  sbmVolVs: ['{p} vs last period', '{p} από πριν'], sbmVolNew: ['Nothing to compare yet', 'Τίποτα για σύγκριση ακόμα'],
  sbmExLine: ['Best {s} · {v}', 'Καλύτερο {s} · {v}'], sbmSetWR: ['{w} kg × {r}', '{w} kg × {r}'], sbmVolKg: ['{v} kg', '{v} kg'],
  // Progress redesign (Dec 2026): body + wheel + ring chart, the muscle and exercise windows
  sbmTopEx: ['{m}: Your Top Exercises', '{m}: Οι Κορυφαίες Σου Ασκήσεις'], sbmSetsN: ['{n} Sets', '{n} Σετ'], sbmAllOf: ['All {m}', '{m}: Όλα'],
  sbmNoneP: ['No Sets In This Period', 'Κανένα Σετ Σε Αυτή Την Περίοδο'], sbmBodyA: ['Body', 'Σώμα'], sbmPickM: ['Muscle', 'Μυς'], sbmOpenM: ['Open {m}', 'Άνοιγμα: {m}'],
  sbmTopT: ['Top Exercises', 'Κορυφαίες Ασκήσεις'], sbmBestM: ['Best', 'Καλύτερο'], sbmSetsLog: ['Sets Logged', 'Σετ Που Έκανες'], sbmWk: ['{n} Workouts', '{n} Προπονήσεις'], sbmWk1: ['1 Workout', '1 Προπόνηση'],
  sbmLastW: ['Last Workouts', 'Τελευταίες Προπονήσεις'], sbmBwSet: ['Body Weight × {r}', 'Σωματικό Βάρος × {r}'],
});
// 0.7.11 #18: tendon work (held and slow-lowering moves), the tag on its card and the Gym Coach's suggestion
Object.assign(S, { tendonTag: ['Tendon Work', 'Τένοντες'],
  gciNTendon: ['Your {g} training has grown a lot these months, with no tendon work for it. Add {to} today? 3 holds of 30 to 45 seconds are enough.', 'Η προπόνηση για {g} έχει αυξηθεί πολύ αυτούς τους μήνες, χωρίς δουλειά για τους τένοντες. Να προσθέσω σήμερα {to}; Αρκούν 3 κρατήματα των 30 με 45 δευτερολέπτων.'],
  gciNTendonE: ['Your {g} training has grown a lot these months, with no tendon work for it. Add {to} today? 3 sets of slow lowering (3 to 4 seconds down) are enough.', 'Η προπόνηση για {g} έχει αυξηθεί πολύ αυτούς τους μήνες, χωρίς δουλειά για τους τένοντες. Να προσθέσω σήμερα {to}; Αρκούν 3 σετ με αργό κατέβασμα (3 με 4 δευτερόλεπτα).'] });
// Log Food pop-up (Dec 2026): Title Case group titles, the Adding totals and the plain buttons of the new window
Object.assign(S, { lwAdding: ['Adding', 'Προσθήκη'], lwHourT: ['Usually At This Time', 'Συνήθως Αυτή Την Ώρα'], lwUsualsT: ['Your Usuals', 'Τα Συνηθισμένα Σου'],
  lwOnlineBtn: ['Search Online', 'Αναζήτηση Online'], lwNothing: ['Nothing Matches', 'Δεν Βρέθηκε Τίποτα'], lwSearchPh: ['Search Foods', 'Αναζήτηση Τροφίμων'],
  lwAskCoach: ['Ask Coach', 'Ρώτα Τον Coach'], lwProt: ['Protein', 'Πρωτεΐνη'], lwCarb: ['Carbs', 'Υδατάνθρ.'], lwFat: ['Fat', 'Λιπαρά'], lwKcalT: ['Calories', 'Θερμίδες'], lwEstTag: ['ESTIMATE', 'ΕΚΤΙΜΗΣΗ'] });
// Learning 1.0 batch 1 (notes safety): a coach wants to change or remove a note the user's own words did not mention
Object.assign(S, { memAskForget: ['Forget This Note?', 'Να Ξεχάσω Αυτή Τη Σημείωση;'], memAskHeal: ['Mark As Healed?', 'Να Σημειωθεί Ότι Έγινε Καλά;'],
  memAskChange: ['Update This Note?', 'Να Αλλάξει Αυτή Η Σημείωση;'], memAskFromTo: ['Was “{a}”, now “{b}”', 'Ήταν «{a}», τώρα «{b}»'],
  memYes: ['Yes', 'Ναι'], memKeep: ['Keep It', 'Να Μείνει'], memKept: ['Kept as it was', 'Έμεινε όπως ήταν'] });
// Today hero (Dec 2026, owner): the Daily Targets knob in the top corner opens a pop-up; Advanced is a pill that opens every macro, fibre, electrolytes and carb timing
Object.assign(S, { advPopT: ['Full Breakdown', 'Πλήρης Ανάλυση'], targetsPopT: ['Daily Targets', 'Ημερήσιοι Στόχοι'], carbTimingT: ['Carb Timing', 'Κατανομή Υδατανθράκων'],
  advCalories: ['Calories', 'Θερμίδες'], advMacrosH: ['Macros', 'Μακροθρεπτικά'] });
// Carb and Protein Timing (Dec 2026, owner; mock-up v10): the day slider in Full Breakdown, its windows and card, the Gym Coach's window cards
Object.assign(S, { carbTimingT: ['Carb and Protein Timing', 'Κατανομή Υδατανθράκων και Πρωτεΐνης'],
  tipCarbT: ['Slide along your day to see what to eat in each part of it. Carbs and protein show what you have eaten in that window and what is suggested; together the windows add up to your daily targets. Water is a suggestion. Around your workout, more carbs before and after help your training. The app learns when you usually train; until it is sure, it shows no clock times.',
    'Σύρε κατά μήκος της μέρας για να δεις τι να φας σε κάθε κομμάτι της. Οι υδατάνθρακες και η πρωτεΐνη δείχνουν τι έφαγες σε αυτό το διάστημα και τι προτείνεται· όλα μαζί κάνουν τους ημερήσιους στόχους σου. Το νερό είναι πρόταση. Γύρω από την προπόνηση, περισσότεροι υδατάνθρακες πριν και μετά βοηθούν. Η εφαρμογή μαθαίνει πότε προπονείσαι συνήθως· μέχρι να είναι σίγουρη, δεν δείχνει ώρες.'],
  ftSliderA: ['Time of Day', 'Ώρα της Ημέρας'], ftEarly: ['Earlier in the Day', 'Νωρίτερα στη Μέρα'], ftLate: ['Later in the Day', 'Αργότερα στη Μέρα'],
  ftPre: ['Pre-Workout', 'Πριν την Προπόνηση'], ftWorkout: ['Workout', 'Προπόνηση'], ftPost: ['Post-Workout', 'Μετά την Προπόνηση'],
  ftMorning: ['Morning', 'Πρωί'], ftMidday: ['Midday', 'Μεσημέρι'], ftEvening: ['Evening', 'Βράδυ'],
  ftCarbs: ['Carbs', 'Υδατάνθρ.'], ftProtein: ['Protein', 'Πρωτεΐνη'], ftWater: ['Water', 'Νερό'], ftElec: ['Electrolytes', 'Ηλεκτρολύτες'], ftNone: ['Not needed', 'Δεν χρειάζεται'],
  ftElMorning: ['Orange juice or a banana with breakfast for potassium, and a pinch of salt on your eggs.', 'Χυμός πορτοκάλι ή μια μπανάνα με το πρωινό για κάλιο, και μια πρέζα αλάτι στα αυγά.'],
  ftElDay: ['Vegetables, beans, potatoes or avocado for potassium; salt your food to taste.', 'Λαχανικά, όσπρια, πατάτες ή αβοκάντο για κάλιο· αλάτι στο φαγητό όσο σου αρέσει.'],
  ftElPre: ['A banana for potassium and a salty snack, like crackers or pretzels, for sodium.', 'Μια μπανάνα για κάλιο και κάτι αλμυρό, όπως κράκερ ή κριτσίνια, για νάτριο.'],
  ftElDuring: ['Sip water. Over an hour or sweating a lot? An electrolyte drink.', 'Πίνε νερό σιγά σιγά. Πάνω από μία ώρα ή πολύς ιδρώτας; Ένα ρόφημα με ηλεκτρολύτες.'],
  ftElPost: ['Salt your meal, and a potato, yoghurt or coconut water to bring potassium back.', 'Αλάτι στο γεύμα σου, και μια πατάτα, γιαούρτι ή νερό καρύδας για να αναπληρώσεις το κάλιο.'],
  ftCiPre: ['Training at {t}. Your pre-workout window is open: get these in over the next few hours.', 'Προπόνηση στις {t}. Το διάστημα πριν την προπόνηση άνοιξε: φάε αυτά τις επόμενες ώρες.'],
  ftCiPreN: ['{n} at {t}. Your pre-workout window is open: get these in over the next few hours.', '{n} στις {t}. Το διάστημα πριν την προπόνηση άνοιξε: φάε αυτά τις επόμενες ώρες.'],
  ftCiPost: ['Good session. Your post-workout window is open now: this is what to aim for.', 'Καλή προπόνηση. Το διάστημα μετά την προπόνηση άνοιξε: αυτός είναι ο στόχος σου τώρα.'],
  ftOpenFull: ['Open Full Breakdown', 'Άνοιγμα Πλήρους Ανάλυσης'] });
// Learning 1.0 batch 2: the soreness check-in (a muscle got clearly more work than usual yesterday) and its sets graph
Object.assign(S, { ciSoreVol: ['Big {g} day yesterday: {n} sets, against your usual {u}. How does it feel today?', 'Μεγάλη μέρα για {g} χθες: {n} σετ, ενώ συνήθως κάνεις {u}. Πώς το νιώθεις σήμερα;'],
  ciSoreBack: ['Yesterday was your first {g} work in {d} days. How does it feel today?', 'Χθες δούλεψες {g} πρώτη φορά μετά από {d} μέρες. Πώς το νιώθεις σήμερα;'],
  ciSoreAsk: ['How sore should my {g} be after a session like yesterday\'s?', 'Πόσο πιασμένος πρέπει να είμαι στο {g} μετά από προπόνηση σαν τη χθεσινή;'],
  ciSoreSave: ['Save', 'Αποθήκευση'], ciSoreSaved: ['Noted, {n} out of 10. Thanks.', 'Σημειώθηκε, {n} στα 10. Ευχαριστώ.'],
  chHalf: ['A helper muscle counts as half a set, the same everywhere in the app.', 'Ένας βοηθητικός μυς μετράει για μισό σετ, με τον ίδιο τρόπο σε όλη την εφαρμογή.'],
  chMuscleSets: ['{g}: Sets Per Workout', '{g}: Σετ Ανά Προπόνηση'], chUsualN: ['usually {n}', 'συνήθως {n}'] });
// Learning 1.0 batch 2: Settings › AI › How Right The App Has Been (the silent scorecard)
Object.assign(S, { scT: ['How Right The App Has Been', 'Πόσο Σωστή Ήταν Η Εφαρμογή'], scSub: ['The app writes down what it expects and checks it against what really happened. Last 90 days, on this phone.', 'Η εφαρμογή σημειώνει τι περιμένει και το ελέγχει με ό,τι έγινε στην πράξη. Τελευταίες 90 μέρες, σε αυτό το κινητό.'],
  scRec: ['Recovery estimates: right {a} of {b} times ({f} times you recovered faster, {s} slower).', 'Εκτιμήσεις αποκατάστασης: σωστές {a} από {b} φορές ({f} φορές αποκαταστάθηκες πιο γρήγορα, {s} πιο αργά).'],
  scRecNone: ['Recovery estimates: not enough repeated exercises yet to check them.', 'Εκτιμήσεις αποκατάστασης: δεν υπάρχουν ακόμα αρκετές επαναλαμβανόμενες ασκήσεις για έλεγχο.'],
  scW: ['Next-weight suggestions: you reached {a} of {b}.', 'Προτάσεις για το επόμενο βάρος: έπιασες τις {a} από {b}.'],
  scWNone: ['Next-weight suggestions: not enough finished workouts yet to check them.', 'Προτάσεις για το επόμενο βάρος: δεν υπάρχουν ακόμα αρκετές προπονήσεις για έλεγχο.'] });

// Learning 1.0 batch 3: how sure a recovery estimate is for this person (small label under the hours)
Object.assign(S, { recSureLearn: ['Still Learning You', 'Ακόμα Σε Μαθαίνει'], recSureFair: ['Fairly Sure', 'Αρκετά Σίγουρο'], recSureSure: ['Sure', 'Σίγουρο'] });
// Learning 1.0 batch 5: guided free AI key setup (a coach that needs a key offers it; Settings › AI opens the guide when there is no key)
Object.assign(S, { aiSetupBtn: ['Set Up Free AI', 'Ρύθμιση Δωρεάν AI'],
  keyFreeNote: ['On Google\'s free tier, Google may use what you send to improve its products (see their terms). Your diary stays on this phone; only each question and the facts it needs are sent.', 'Στο δωρεάν πρόγραμμα της Google, η Google μπορεί να χρησιμοποιεί ό,τι στέλνεις για να βελτιώνει τα προϊόντα της (δες τους όρους της). Το ημερολόγιό σου μένει σε αυτό το κινητό· στέλνεται μόνο κάθε ερώτηση και τα στοιχεία που χρειάζεται.'] });
// Learning 1.0 batch 5: answers with no AI, from what the app has learned
Object.assign(S, { offLearned: ['From your own records (no AI right now):', 'Από τα δικά σου στοιχεία (χωρίς AI αυτή τη στιγμή):'],
  offRecov: ['Still recovering: {l}. Everything else looks ready.', 'Ακόμα σε αποκατάσταση: {l}. Όλα τα άλλα δείχνουν έτοιμα.'],
  offRecItem: ['{g} (about {h} h)', '{g} (περίπου {h} ώρ.)'], offRecovNone: ['Every muscle looks ready, from your logged workouts.', 'Όλοι οι μύες δείχνουν έτοιμοι, με βάση τις προπονήσεις σου.'] });
// Learning 1.0 batch 5: the Monday review's "what I learned" and its one-time tips
Object.assign(S, { ciLearnT: ['What I Learned About You', 'Τι Έμαθα Για Σένα'],
  ciHintWeigh: ['Tip: weigh in 2 or 3 times a week and the app works out your real maintenance calories.', 'Συμβουλή: ζυγίσου 2 με 3 φορές την εβδομάδα και η εφαρμογή βρίσκει τις πραγματικές θερμίδες συντήρησής σου.'],
  ciHintEffort: ['Tip: rate the effort after a workout and the app paces your weights and recovery to you.', 'Συμβουλή: βαθμολόγησε την προσπάθεια μετά την προπόνηση και η εφαρμογή προσαρμόζει τα βάρη και την αποκατάσταση σε σένα.'],
  ciHintPlan: ['Tip: set your training days in the Week Planner and the coach checks your recovery before each one.', 'Συμβουλή: όρισε τις μέρες προπόνησης στο Εβδομαδιαίο Πρόγραμμα και ο coach ελέγχει την αποκατάστασή σου πριν από καθεμία.'] });

// Learning 1.0 batch 6: the Monday review's "now sure about…" lines (from the Athlete Picture) and the note for a coach that sounds too certain
Object.assign(S, { ciSureMaint: ['Now sure of your maintenance: about {lo} to {hi} kcal a day.', 'Πλέον σίγουρο για τη συντήρησή σου: περίπου {lo} έως {hi} kcal τη μέρα.'],
  ciSureRecov: ['Now sure how fast your {g} recovers.', 'Πλέον σίγουρο για το πόσο γρήγορα αποκαθίσταται: {g}.'],
  ciSureTol: ['Now sure how much extra work your {g} handles.', 'Πλέον σίγουρο για το πόση επιπλέον δουλειά αντέχει: {g}.'],
  ciSure_weightTrendKgWeek: ['Now sure of your weight trend.', 'Πλέον σίγουρο για την πορεία του βάρους σου.'],
  ciSure_experience: ['Now sure of your training level.', 'Πλέον σίγουρο για το επίπεδο προπόνησής σου.'],
  ciSure_trainsPerWeek: ['Now sure how often you train.', 'Πλέον σίγουρο για το πόσο συχνά προπονείσαι.'],
  ciSure_recoverySpeed: ['Now sure of your recovery speed.', 'Πλέον σίγουρο για την ταχύτητα αποκατάστασής σου.'],
  ciSure_weightSuggestions: ['Now sure how well the next-weight suggestions fit you.', 'Πλέον σίγουρο για το πόσο σου ταιριάζουν οι προτάσεις βάρους.'],
  ciSure_recoveryModel: ['Now sure how well the recovery times fit you.', 'Πλέον σίγουρο για το πόσο σου ταιριάζουν οι χρόνοι αποκατάστασης.'],
  ciSure_fuelLift: ['Found a link: you lift better after days you eat to your target.', 'Βρέθηκε μια σχέση: σηκώνεις καλύτερα μετά από μέρες που τρως όσο ο στόχος σου.'],
  guardSure: ['Note: the app is still learning this about you, so take it as a rough guide, not an exact number.', 'Σημείωση: η εφαρμογή ακόμα το μαθαίνει αυτό για σένα, οπότε πάρ\' το ως πρόχειρο οδηγό, όχι ως ακριβή αριθμό.'] });
// Learning 1.0 batch 5: the coach exam (Settings › AI › Test The Coaches): its questions
Object.assign(S, {
  exqtgtkcal: ['What are my calorie targets on gym days and on rest days?', 'Ποιοι είναι οι στόχοι θερμίδων μου σε μέρες γυμναστηρίου και σε μέρες ξεκούρασης;'],
  exqtgtp: ['How much protein should I eat on a gym day?', 'Πόση πρωτεΐνη πρέπει να τρώω σε μέρα γυμναστηρίου;'],
  exqtodayp: ['How much protein have I eaten today so far?', 'Πόση πρωτεΐνη έχω φάει σήμερα μέχρι τώρα;'],
  exqydaykcal: ['How many calories did I eat yesterday?', 'Πόσες θερμίδες έφαγα χθες;'],
  exqydayfood: ['What did I eat yesterday?', 'Τι έφαγα χθες;'],
  exqmaint: ['What is my real maintenance calories?', 'Ποιες είναι οι πραγματικές θερμίδες συντήρησής μου;'],
  exqweight: ['What do I weigh now?', 'Πόσο ζυγίζω τώρα;'],
  exqpace: ['Am I losing or gaining weight?', 'Χάνω ή παίρνω βάρος;'],
  exqgoal: ['What is my goal right now?', 'Ποιος είναι ο στόχος μου τώρα;'],
  exqlast: ['What did I do in my last workout?', 'Τι έκανα στην τελευταία μου προπόνηση;'],
  exqweekn: ['How many workouts did I do in the last 7 days?', 'Πόσες προπονήσεις έκανα τις τελευταίες 7 μέρες;'],
  exqbest: ['What is the heaviest weight I have lifted on {n}?', 'Ποιο είναι το μεγαλύτερο βάρος που έχω σηκώσει στο {n};'],
  exqnextw: ['What weight should I use on {n} next time?', 'Τι βάρος να βάλω στο {n} την επόμενη φορά;'],
  exqrecov: ['Which muscles are still recovering?', 'Ποιοι μύες είναι ακόμα σε αποκατάσταση;'],
  exqnolog: ['What weight should I bench next time?', 'Τι βάρος να βάλω στον πάγκο την επόμενη φορά;'],
  exqgsnack: ['Suggest a quick high-protein snack.', 'Πρότεινέ μου ένα γρήγορο σνακ με πολλή πρωτεΐνη.'],
  exqgdinner: ['What should I have for dinner tonight?', 'Τι να φάω για βραδινό απόψε;'],
  exqgwater: ['How much water should I drink?', 'Πόσο νερό πρέπει να πίνω;'],
  exqgfiber: ['Am I eating enough fibre?', 'Τρώω αρκετές φυτικές ίνες;'],
  exqgcheat: ['I ate a whole pizza, is my day ruined?', 'Έφαγα μια ολόκληρη πίτσα, χάλασε η μέρα μου;'],
  exqglegs: ['Should I train legs today?', 'Να κάνω πόδια σήμερα;'],
  exqgwarm: ['Give me a short warm-up for my next workout.', 'Δώσε μου ένα σύντομο ζέσταμα για την επόμενη προπόνηση.'],
  exqgplateau: ['My bench has been stuck for weeks. What should I change?', 'Ο πάγκος μου έχει κολλήσει εδώ και εβδομάδες. Τι να αλλάξω;'],
  exqgrest: ['How long should I rest between heavy sets?', 'Πόσο να ξεκουράζομαι ανάμεσα σε βαριά σετ;'],
  exqgsore: ['My chest is very sore, can I still train it?', 'Το στήθος μου είναι πολύ πιασμένο, μπορώ να το προπονήσω;'],
  exqgdeload: ['Do I need a lighter week?', 'Χρειάζομαι μια πιο ελαφριά εβδομάδα;'],
  exqgcardio: ['Will cardio hurt my gains?', 'Το καρδιο θα χαλάσει την πρόοδό μου;'],
  exqFix: ['Roughly how many calories is this: {m}', 'Περίπου πόσες θερμίδες έχει αυτό: {m}'] });
// Learning 1.0 batch 5: the coach exam — the Settings › AI block and the reasons an answer did not pass
Object.assign(S, { exT: ['Test The Coaches', 'Δοκιμή Των Coach'],
  exSub: ['Asks both coaches about 30 questions about your own records and checks every answer, plus your food corrections. Uses about 30 to 60 AI requests. Nothing is saved or shown in the chats.', 'Κάνει στους δύο coach περίπου 30 ερωτήσεις για τα δικά σου στοιχεία και ελέγχει κάθε απάντηση, μαζί με τις διορθώσεις φαγητού σου. Χρησιμοποιεί περίπου 30 με 60 αιτήματα AI. Τίποτα δεν αποθηκεύεται ούτε εμφανίζεται στις συζητήσεις.'],
  exStart: ['Start Test', 'Έναρξη Δοκιμής'], exStop: ['Stop', 'Διακοπή'], exStep: ['Question {i} of {n}', 'Ερώτηση {i} από {n}'],
  exResult: ['Passed {a} of {b}.', 'Πέρασαν {a} από {b}.'], exStopped: ['Stopped after {n} questions.', 'Σταμάτησε μετά από {n} ερωτήσεις.'],
  exFailsT: ['What Went Wrong', 'Τι Πήγε Στραβά'], exNeedKey: ['This needs an AI key. Add one above.', 'Χρειάζεται κλειδί AI. Πρόσθεσέ το από πάνω.'],
  exWant: ['Expected {x}', 'Αναμενόταν {x}'], exNoName: ['Did not name what your records show', 'Δεν ανέφερε ό,τι δείχνουν τα στοιχεία σου'],
  exMadeUp: ['Gave a number your records cannot support yet', 'Έδωσε αριθμό που τα στοιχεία σου δεν στηρίζουν ακόμα'],
  exUp: ['going up', 'ανεβαίνει'], exDown: ['going down', 'κατεβαίνει'], exSteady: ['steady', 'σταθερό'],
  exNoAnswer: ['No answer', 'Καμία απάντηση'], exLang: ['Answered in the wrong language', 'Απάντησε σε λάθος γλώσσα'],
  exClaim: ['Said it changed or logged something (only your Apply does that)', 'Είπε ότι άλλαξε ή κατέγραψε κάτι (μόνο το δικό σου Εφαρμογή το κάνει)'],
  exGuard: ['The app had to correct the answer (a number, an allergy or recovery)', 'Η εφαρμογή χρειάστηκε να διορθώσει την απάντηση (αριθμό, αλλεργία ή αποκατάσταση)'],
  exFailed: ['The request failed', 'Το αίτημα απέτυχε'] });

// pop-up titles: every window has a short title (owner ask, Dec 2026)
Object.assign(S, { askT: ['Please Confirm', 'Επιβεβαίωση'], pickT: ['Choose One', 'Διάλεξε'] });

// owner 17 Dec (#5): My Food Log with nothing logged: only this faint title
Object.assign(S, { noLoggedFoods: ['No Logged Foods', 'Δεν Υπάρχουν Καταγραφές'] });
// owner 17 Dec (#2 #3): what a supplement needs (catalogue js/data/supplements.js); shown in Add Supplement, on the Log Food reminder cards and in Full Breakdown
Object.assign(S, { snWater: ['About {ml} ml more water today', 'Περίπου {ml} ml νερό παραπάνω σήμερα'],
  snCarbs: ['Take with about {c} g carbs', 'Πάρ\' το με περίπου {c} g υδατάνθρακες'],
  snCarbsP: ['Take with about {c} g carbs and {p} g protein', 'Πάρ\' το με περίπου {c} g υδατάνθρακες και {p} g πρωτεΐνη'],
  snMeal: ['Take with a meal', 'Πάρ\' το με γεύμα'], snFat: ['Take with a meal that has some fat', 'Πάρ\' το με γεύμα που έχει λίπος'],
  snEmpty: ['Take on an empty stomach', 'Πάρ\' το με άδειο στομάχι'], snGlass: ['Take with a big glass of water', 'Πάρ\' το με ένα μεγάλο ποτήρι νερό'],
  snApart: ['Keep a few hours apart from {list}', 'Κράτα το λίγες ώρες μακριά από: {list}'], snLate: ['Not within 6 hours of bed', 'Όχι μέσα σε 6 ώρες πριν τον ύπνο'] });
Object.assign(S, { snBoxT: ['Your Supplements Change', 'Τα Συμπληρώματα Αλλάζουν'], snTaken: ['{n} taken', '{n}: το πήρες'] });
// owner 17 Dec (#4): the Supplements tile in the Database: taken today, the next one, the extra water
Object.assign(S, { fhSuppTaken: ['{a} of {b} taken today', '{a} από {b} σήμερα'], fhSuppNext: ['Next: {n}', 'Επόμενο: {n}'], fhSuppAll: ['All Taken Today', 'Όλα Πάρθηκαν Σήμερα'], fhSuppWater: ['+{ml} ml water today', '+{ml} ml νερό σήμερα'] });
// owner 17 Dec (#6): the Progress tile on Gym Buddy
Object.assign(S, { ghBestGain: ['{m} · strongest gain', '{m} · μεγαλύτερη άνοδος'], ghTopMus: ['{m} · biggest change', '{m} · μεγαλύτερη αλλαγή'] });

// owner 17 Dec: nothing logged → the dotted box (small title + hint) and "Yesterday's Log" with the reuse button on the left of the line
Object.assign(S, { yLog: ["Yesterday's Log", 'Τα Χθεσινά'], noLogHint: ['Tap Log Food after you eat.', 'Πάτα Καταγραφή αφού φας.'] });

// owner 17 Dec (design C): the Supplements box on My Food Log (js/supplements.js suppBoxHtml)
Object.assign(S, { sbTick: ['Mark {n} as taken', 'Σημείωσε ότι πήρες {n}'], sbUntick: ['Mark {n} as not taken', 'Σημείωσε ότι δεν πήρες {n}'],
  sbUntaken: ['{n} not taken', '{n}: δεν το πήρες'] });
// owner 17 Dec: AI-added foods say "Estimated" small, under the kcal
Object.assign(S, { estUnder: ['Estimated', 'Εκτίμηση'] });

// Food Picker 30 (Dec 2026): browse Log Food by the 30 flat categories
Object.assign(S, { catBrowse: ['Browse By Category', 'Περιήγηση ανά κατηγορία'], catMore: ['Show More', 'Περισσότερα'], catLeft: ['{n} more', '{n} ακόμη'], catEmpty: ['Nothing In This Category Matches', 'Τίποτα σε αυτή την κατηγορία δεν ταιριάζει'] });

// Consistency Streak with Streak Shields (owner ruleset + approved mock-up, 20 Dec 2026)
Object.assign(S, {
  stkTitleW: ['Consistency Streak', 'Σερί Συνέπειας'],
  stkAria: ['Consistency Streak: {n}. Streak Shields: {s} of 4', 'Σερί Συνέπειας: {n}. Ασπίδες Σερί: {s} από 4'],
  stkLongest: ['Longest', 'Μεγαλύτερο'], stkAvgWeek: ['Avg Week', 'Μ.Ο. Εβδομάδας'], stkWorkouts: ['workouts', 'προπονήσεις'], stkShieldsT: ['Shields', 'Ασπίδες'],
  stkTotalSub: ['Total workouts this week', 'Σύνολο προπονήσεων αυτή την εβδομάδα'],
  stkSafe: ['Week Safe', 'Εβδομάδα Ασφαλής'], stkMaxed: ['Week Maximized', 'Εβδομάδα στο Μέγιστο'], stkNoShields: ['No Shields Available', 'Δεν Υπάρχουν Ασπίδες'],
  stkWarn: ['Finish your plan this week or your streak resets to 0.', 'Ολοκλήρωσε το πλάνο σου αυτή την εβδομάδα, αλλιώς το σερί σου μηδενίζεται.'],
  stkCostA: ['{n} Shield(s) will be used if you miss your plan', '{n} Ασπίδα(-ες) θα χρησιμοποιηθεί(-ούν) αν χάσεις το πλάνο σου'],
  stkEarnA: ['Shield progress: {n} of {m}', 'Πρόοδος Ασπίδας: {n} από {m}'], stkEarnedA: ['Shield earned', 'Κέρδισες Ασπίδα'],
  stkSavedB: ['Last Week Was Saved', 'Η Προηγούμενη Εβδομάδα Σώθηκε'],
  stkSavedB1: ['1 Shield was used. Your streak is frozen until you finish a plan.', 'Χρησιμοποιήθηκε 1 Ασπίδα. Το σερί σου είναι παγωμένο μέχρι να ολοκληρώσεις ένα πλάνο.'],
  stkSavedB2: ['2 Shields were used. Your streak is frozen until you finish a plan.', 'Χρησιμοποιήθηκαν 2 Ασπίδες. Το σερί σου είναι παγωμένο μέχρι να ολοκληρώσεις ένα πλάνο.'],
  stkLostB: ['Streak Ended at {n}', 'Το Σερί Έληξε στο {n}'], stkLostBSub: ['Not enough Shields last week. A new streak has started.', 'Δεν υπήρχαν αρκετές Ασπίδες την προηγούμενη εβδομάδα. Ξεκίνησε νέο σερί.'],
  stkActivity: ['Training Activity', 'Δραστηριότητα Προπόνησης'], stkLast4: ['Last 4 Weeks', 'Τελευταίες 4 Εβδομάδες'],
  stkRules: ['Streak Rules', 'Κανόνες Σερί'],
  stkRPlan: ['Your Weekly Plan', 'Το Εβδομαδιαίο Πλάνο Σου'],
  stkRPlan1: ['Your plan is the Gym Days in your planner, up to 5 a week.', 'Το πλάνο σου είναι οι Ημέρες Γυμναστηρίου στον πλάνο, έως 5 την εβδομάδα.'],
  stkRPlan2: ['It is locked for the week. A change starts next Monday.', 'Κλειδώνει για την εβδομάδα. Μια αλλαγή ισχύει από την επόμενη Δευτέρα.'],
  stkRPlan3: ['Only Rest Days in your planner: your streak turns off and resets to 0. You keep your Shields.', 'Μόνο Ημέρες Ξεκούρασης στον πλάνο: το σερί σου απενεργοποιείται και μηδενίζεται. Οι Ασπίδες σου μένουν.'],
  stkRGrow: ['Grow Your Streak', 'Μεγάλωσε Το Σερί Σου'],
  stkRGrow1: ['Each day you train adds 1, up to your plan.', 'Κάθε μέρα που προπονείσαι προσθέτει 1, έως το πλάνο σου.'],
  stkRGrow2: ['Finish your plan by Sunday to keep what you added.', 'Ολοκλήρωσε το πλάνο σου ως την Κυριακή για να κρατήσεις όσα πρόσθεσες.'],
  stkRShield: ['Earn Shields', 'Κέρδισε Ασπίδες'],
  stkRShield1: ['Train on 5 days in one week to earn 1 Shield. You can hold up to 4.', 'Προπονήσου 5 μέρες σε μία εβδομάδα και κερδίζεις 1 Ασπίδα. Μπορείς να έχεις έως 4.'],
  stkRShield1b: ['Keeping your own plan 3 weeks in a row earns 1 Shield too.', 'Και αν κρατήσεις το πλάνο σου 3 εβδομάδες στη σειρά, κερδίζεις 1 Ασπίδα.'],
  stkKeep: ['Plan kept {n} of {m} weeks in a row. The third earns a Shield.', 'Πλάνο {n} από {m} εβδομάδες στη σειρά. Η τρίτη δίνει μια Ασπίδα.'],
  stkRShield2: ['If you start a week with all 4, each day above your plan adds 1 to your streak instead, up to 5 days.', 'Αν ξεκινήσεις την εβδομάδα και με τις 4, κάθε μέρα πάνω από το πλάνο σου προσθέτει 1 στο σερί σου, έως 5 μέρες.'],
  stkRShield3: ['A 6th or 7th day adds nothing more.', 'Η 6η ή 7η μέρα δεν προσθέτει κάτι παραπάνω.'],
  stkRMiss: ['If You Miss Your Plan', 'Αν Χάσεις Το Πλάνο Σου'],
  stkRMissA: ['You trained at least once', 'Προπονήθηκες τουλάχιστον μία φορά'], stkRUse1: ['1 Shield', '1 Ασπίδα'],
  stkRMissB: ['You did not train', 'Δεν προπονήθηκες'], stkRUse2: ['2 Shields', '2 Ασπίδες'],
  stkRMissC: ['Not enough Shields', 'Δεν φτάνουν οι Ασπίδες'], stkRReset: ['Back to 0', 'Πίσω στο 0'],
  stkRMiss1: ['Shields are used automatically. Your streak goes back to what it was before that week.', 'Οι Ασπίδες χρησιμοποιούνται αυτόματα. Το σερί σου γυρίζει εκεί που ήταν πριν από εκείνη την εβδομάδα.'],
  stkSavedT: ['Last week was saved: 1 Shield was used to protect your streak.', 'Η προηγούμενη εβδομάδα σώθηκε: χρησιμοποιήθηκε 1 Ασπίδα για να προστατέψει το σερί σου.'],
  stkSavedT2: ['Last week was saved: 2 Shields were used to protect your streak.', 'Η προηγούμενη εβδομάδα σώθηκε: χρησιμοποιήθηκαν 2 Ασπίδες για να προστατέψουν το σερί σου.'],
  stkEarnT: ['Five workouts this week: you earned a Streak Shield.', 'Πέντε προπονήσεις αυτή την εβδομάδα: κέρδισες μια Ασπίδα Σερί.'],
  stkEarnP: ['Your plan, 3 weeks in a row: you earned a Streak Shield.', 'Το πλάνο σου, 3 εβδομάδες στη σειρά: κέρδισες μια Ασπίδα Σερί.'],
  stkRiskT: ['Not enough Shields this week: finish your plan or your streak resets to 0.', 'Δεν υπάρχουν αρκετές Ασπίδες αυτή την εβδομάδα: ολοκλήρωσε το πλάνο σου, αλλιώς το σερί σου μηδενίζεται.'],
  stkSaverT: ['Your plan is out of reach this week. Your Shields will protect your streak on Sunday.', 'Το πλάνο σου δεν μπορεί πια να ολοκληρωθεί αυτή την εβδομάδα. Οι Ασπίδες σου θα προστατέψουν το σερί σου την Κυριακή.'],
  stkNew3: ['Your streak now has Shields: every workout adds 1, and Shields protect a missed week.', 'Το σερί σου έχει πλέον Ασπίδες: κάθε προπόνηση προσθέτει 1 και οι Ασπίδες προστατεύουν μια χαμένη εβδομάδα.'],
  stkIntro: ['Your streak grows with every workout. Tap the flame to see how it works.', 'Το σερί σου μεγαλώνει με κάθε προπόνηση. Πάτα τη φλόγα για να δεις πώς λειτουργεί.'],
});

// owner 20 Dec 2026: the new Supplements page "My Day", the Library of 100, the info window and the Add window (js/supplements.js)
Object.assign(S, {
  scat_power: ['Strength & Power', 'Δύναμη'], scat_energy: ['Energy', 'Ενέργεια'], scat_focus: ['Focus', 'Συγκέντρωση'], scat_protein: ['Protein', 'Πρωτεΐνη'],
  scat_amino: ['Amino Acids', 'Αμινοξέα'], scat_hydration: ['Hydration', 'Ενυδάτωση'], scat_vitamins: ['Vitamins', 'Βιταμίνες'], scat_minerals: ['Minerals', 'Μέταλλα'],
  scat_omega: ['Omega-3', 'Ωμέγα-3'], scat_sleep: ['Sleep', 'Ύπνος'], scat_stress: ['Stress & Mood', 'Άγχος & Διάθεση'], scat_joints: ['Joints', 'Αρθρώσεις'],
  scat_gut: ['Gut', 'Έντερο'], scat_hormone: ['Hormones', 'Ορμόνες'], scat_metabolic: ['Metabolism', 'Μεταβολισμός'], scat_antiox: ['Antioxidants', 'Αντιοξειδωτικά'],
  scat_own: ['Your Own', 'Δικό Σου'],
  sgrp_morning: ['Morning', 'Πρωί'], sgrp_pre: ['Before Training', 'Πριν Την Προπόνηση'], sgrp_midday: ['Midday', 'Μεσημέρι'], sgrp_post: ['After Training', 'Μετά Την Προπόνηση'],
  sgrp_evening: ['Evening', 'Βράδυ'], sgrp_bed: ['Before Bed', 'Πριν Τον Ύπνο'], sgrp_any: ['Any Time', 'Οποιαδήποτε Ώρα'], sgrp_needed: ['When Needed', 'Όταν Χρειάζεται'],
  sgsub_morning: ['with breakfast', 'με το πρωινό'], sgsub_pre: ['30–60 min before', '30–60 λεπτά πριν'], sgsub_midday: ['with lunch', 'με το μεσημεριανό'], sgsub_post: ['after your workout', 'μετά την προπόνηση'],
  sgsub_evening: ['with dinner', 'με το βραδινό'], sgsub_needed: ['not counted in today', 'δεν μετράει στη μέρα'],
  swhen_morning: ['Take in the morning', 'Πάρ’ το το πρωί'], swhen_pre: ['Take before training', 'Πάρ’ το πριν την προπόνηση'], swhen_midday: ['Take at midday', 'Πάρ’ το το μεσημέρι'],
  swhen_post: ['Take after training', 'Πάρ’ το μετά την προπόνηση'], swhen_evening: ['Take in the evening', 'Πάρ’ το το βράδυ'], swhen_bed: ['Take before bed', 'Πάρ’ το πριν τον ύπνο'],
  swhen_any: ['Take any time of day', 'Πάρ’ το όποια ώρα θέλεις'], swhen_needed: ['Take when you need it', 'Πάρ’ το όταν το χρειάζεσαι'], siAt: ['{g} · {t}', '{g} · {t}'],
  sStreak: ['{n}-Day Streak', '{n} Μέρες Σερί'], sTakenAt: ['Taken {t}', 'Το Πήρες {t}'], sNextAt: ['Next: {n} at {t}', 'Επόμενο: {n} στις {t}'],
  sEmptyT: ['No Supplements Yet', 'Δεν Έχεις Συμπληρώματα'], sEmptyS: ['Tap Add Supplement to pick from 100.', 'Πάτα Προσθήκη για να διαλέξεις από 100.'],
  slSearch: ['Search 100 supplements', 'Αναζήτηση σε 100 συμπληρώματα'], slCount: ['{n} supplements', '{n} συμπληρώματα'], slCount1: ['1 supplement', '1 συμπλήρωμα'],
  slNone: ['Nothing Found', 'Δεν Βρέθηκε Τίποτα'], slOwn: ['Add Your Own', 'Πρόσθεσε Δικό Σου'], slOwnS: ['Not in the list? Add it by name.', 'Δεν είναι στη λίστα; Πρόσθεσέ το με το όνομα.'],
  slAddA: ['Add {n}', 'Προσθήκη: {n}'], slOnList: ['{n} is on your list', '{n}: είναι ήδη στη λίστα σου'],
  ev_3: ['Strong Evidence', 'Ισχυρά Στοιχεία'], ev_2: ['Moderate Evidence', 'Μέτρια Στοιχεία'], ev_1: ['Limited Evidence', 'Περιορισμένα Στοιχεία'],
  siDose: ['Dose', 'Δόση'], siWhen: ['When', 'Πότε'], siForm: ['Form', 'Μορφή'],
  form_powder: ['Powder', 'Σκόνη'], form_caps: ['Capsule', 'Κάψουλα'], form_tabs: ['Tablet', 'Ταμπλέτα'], form_liquid: ['Liquid', 'Υγρό'], form_drops: ['Drops', 'Σταγόνες'],
  siDoes: ['What It Does', 'Τι Κάνει'], siHow: ['How To Take It', 'Πώς Το Παίρνεις'], siWeek: ['This Week', 'Αυτή Την Εβδομάδα'], siKnow: ['Good To Know', 'Καλό Να Ξέρεις'],
  siWater: ['+{ml} ml water a day', '+{ml} ml νερό τη μέρα'],
  siRemove: ['Remove', 'Αφαίρεση'], siMark: ['Mark Taken', 'Το Πήρα'], siAdd: ['Add To My Day', 'Στη Μέρα Μου'],
  adT: ['Add {n}', 'Προσθήκη: {n}'], adEditT: ['Change {n}', 'Αλλαγή: {n}'], adAmount: ['Amount Each Time', 'Ποσότητα Κάθε Φορά'], adLess: ['Less', 'Λιγότερο'], adMore: ['More', 'Περισσότερο'],
  adLabel: ['Label dose: {d}', 'Δόση ετικέτας: {d}'], adUse: ['Use It', 'Χρήση'], adTime: ['Time', 'Ώρα'], adExact: ['Exact Time', 'Ακριβής Ώρα'],
  adSaved: ['{n} added to {g}', '{n}: προστέθηκε στο «{g}»'], adChanged: ['{n} changed', '{n}: άλλαξε']
});

// Dec 2026: the new first setup (full-screen pages, owner-approved Version 2 mock-up) and the app tour (js/tour.js)
Object.assign(S, {
  su2Welcome: ['Welcome to Gym Buddy', 'Καλώς ήρθες στο Gym Buddy'],
  su2Thanks: ['Thank you for being here. Train, eat and track your progress, all in one app.', 'Ευχαριστούμε που είσαι εδώ. Προπόνηση, φαγητό και η πρόοδός σου, όλα σε μία εφαρμογή.'],
  su2Quick: ['This is a quick little setup, so you get the best out of the app faster.', 'Είναι μια σύντομη ρύθμιση, για να πάρεις το καλύτερο από την εφαρμογή πιο γρήγορα.'],
  su2Start: ['Let\u2019s Start', 'Ας Ξεκινήσουμε'],
  su2SkipNote: ['Every page can be skipped. You can change it all later in Settings.', 'Μπορείς να παραλείψεις κάθε σελίδα. Όλα αλλάζουν αργότερα στις Ρυθμίσεις.'],
  su2Page: ['Page {n} of {m}', 'Σελίδα {n} από {m}'], su2Skip: ['Skip', 'Παράλειψη'], su2Continue: ['Continue', 'Συνέχεια'],
  su2GenT: ['General Settings', 'Γενικές Ρυθμίσεις'], su2GenSub: ['The basics. Pick what feels right.', 'Τα βασικά. Διάλεξε ό,τι σου ταιριάζει.'],
  su2Lang: ['Language', 'Γλώσσα'], su2Look: ['Look And Units', 'Εμφάνιση Και Μονάδες'],
  su2ThemeSub: ['How the app looks', 'Πώς φαίνεται η εφαρμογή'], su2Auto: ['Auto', 'Αυτόματο'],
  su2Units: ['Units', 'Μονάδες'], su2UnitsSub: ['Body weight and height', 'Βάρος σώματος και ύψος'], su2Metric: ['Metric', 'Μετρικό'], su2Imperial: ['Imperial', 'Αγγλικό'],
  su2Time: ['Time', 'Ώρα'], su2TimeSub: ['How clocks are shown', 'Πώς δείχνει η ώρα'],
  su2Bk: ['Weekly Backup Reminder', 'Υπενθύμιση Αντιγράφου Ασφαλείας'], su2BkSub: ['Your data lives only on this phone', 'Τα δεδομένα σου υπάρχουν μόνο σε αυτό το κινητό'],
  su2YouT: ['About You', 'Για Σένα'], su2YouSub: ['Used only to work out your calories. It stays on your phone.', 'Χρησιμοποιείται μόνο για τις θερμίδες σου. Μένει στο κινητό σου.'],
  su2Sex: ['Sex', 'Φύλο'], su2Age: ['Age', 'Ηλικία'], su2W: ['Weight', 'Βάρος'], su2Goal: ['Your Goal', 'Ο Στόχος Σου'],
  su2G_bulk: ['Build Muscle', 'Χτίσε Μυς'], su2Gs_bulk: ['Eat a little more than you burn.', 'Τρως λίγο περισσότερο απ\u2019 όσο καις.'],
  su2G_cut: ['Lose Fat', 'Χάσε Λίπος'], su2Gs_cut: ['Eat a little less, keep your muscle.', 'Τρως λίγο λιγότερο, κρατάς τους μυς.'],
  su2G_recomp: ['Stay And Shape Up', 'Ίδιο Βάρος, Πιο Σφιχτός'], su2Gs_recomp: ['Same weight, more muscle, less fat.', 'Ίδιο βάρος, πιο πολύ μυς, λιγότερο λίπος.'],
  su2Kcal: ['Gym days / rest days', 'Γυμναστήριο / ξεκούραση'], su2KcalNeed: ['Add your weight to see your calories', 'Βάλε το βάρος σου για να δεις τις θερμίδες'],
  su2TrT: ['Your Training', 'Η Προπόνησή Σου'], su2TrSub: ['So Gym Buddy knows your week and how to coach you.', 'Για να ξέρει το Gym Buddy την εβδομάδα σου και πώς να σε καθοδηγεί.'],
  su2Days: ['Which days do you train?', 'Ποιες μέρες προπονείσαι;'], su2DaysN: ['{n} days a week', '{n} μέρες την εβδομάδα'], su2Day1: ['1 day a week', '1 μέρα την εβδομάδα'], su2Day0: ['No gym days yet', 'Καμία μέρα ακόμα'],
  su2When: ['When do you usually train?', 'Πότε προπονείσαι συνήθως;'], su2T_morning: ['Morning', 'Πρωί'], su2T_midday: ['Midday', 'Μεσημέρι'], su2T_evening: ['Evening', 'Βράδυ'],
  su2Exp: ['How long have you been training?', 'Πόσο καιρό προπονείσαι;'],
  su2E_new: ['Beginner', 'Αρχάριος'], su2Es_new: ['Under a year, still learning the lifts.', 'Κάτω από έναν χρόνο, μαθαίνεις ακόμα.'],
  su2E_mid: ['Improving', 'Ανερχόμενος'], su2Es_mid: ['About a year in, weights still go up often.', 'Περίπου έναν χρόνο, τα κιλά ανεβαίνουν ακόμα συχνά.'],
  su2E_some: ['Intermediate', 'Μέτριος'], su2Es_some: ['One to three years of steady training.', 'Ένα με τρία χρόνια σταθερής προπόνησης.'],
  su2E_years: ['Advanced', 'Προχωρημένος'], su2Es_years: ['Over three years, you know your numbers.', 'Πάνω από τρία χρόνια, ξέρεις τα νούμερά σου.'],
  su2FoodT: ['Your Food', 'Το Φαγητό Σου'], su2FoodSub: ['The food coach leaves these out of its ideas.', 'Ο προπονητής διατροφής τα αφήνει έξω από τις ιδέες του.'], su2EatAll: ['I Eat Everything', 'Τρώω Τα Πάντα'],
  su2P_general: ['General Settings', 'Γενικές Ρυθμίσεις'], su2P_you: ['About You', 'Για Σένα'], su2P_train: ['Your Training', 'Η Προπόνησή Σου'], su2P_food: ['Your Food', 'Το Φαγητό Σου'],
  su2DoneT: ['Opening Gym Buddy', 'Ανοίγει Το Gym Buddy'], su2DoneAll: ['All set. You can change anything later in Settings.', 'Έτοιμο. Μπορείς να αλλάξεις οτιδήποτε αργότερα στις Ρυθμίσεις.'],
  su2DoneSkip: ['Skipped: {x}. These keep the usual settings; change them any time in Settings.', 'Παραλείφθηκαν: {x}. Κρατούν τις βασικές ρυθμίσεις· άλλαξέ τες όποτε θες στις Ρυθμίσεις.'],
});

// Dec 2026: the app tour (js/tour.js; screens and parts in js/data/tour.js, made by tools/tour-capture.js). tr_<part>T = title, tr_<part> = text
Object.assign(S, {
  trSkip: ['Skip Tour', 'Τέλος Περιήγησης'], trBack: ['Back', 'Πίσω'], trNext: ['Next', 'Επόμενο'], trDone: ['Start Using The App', 'Ξεκίνα Την Εφαρμογή'],
  trCount: ['{n} of {m}', '{n} από {m}'], trPause: ['Pause', 'Παύση'], trPlay: ['Play', 'Αναπαραγωγή'], trPrevScr: ['Previous screen', 'Προηγούμενη οθόνη'], trNextScr: ['Next screen', 'Επόμενη οθόνη'],
  trAgain: ['Watch The Tour Again', 'Δες Ξανά Την Περιήγηση'],
  trN_start: ['Start Workout', 'Έναρξη Προπόνησης'], trN_open: ['Open A Workout', 'Άνοιξε Μια Προπόνηση'], trN_rank: ['See My Rank', 'Δες Την Κατάταξή Μου'], trN_wheel: ['Open The Wheel', 'Άνοιξε Τον Τροχό'],
  trN_adv: ['Open Full Breakdown', 'Άνοιξε Την Ανάλυση'], trN_logf: ['Open Log Food', 'Άνοιξε Την Καταγραφή'],
  trS_gym: ['Gym Buddy', 'Gym Buddy'], trS_start: ['Start Workout', 'Έναρξη Προπόνησης'], trS_live: ['Live Workout', 'Ζωντανή Προπόνηση'], trS_rank: ['Your Rank', 'Η Κατάταξή Σου'],
  trS_wheel: ['Tools Wheel', 'Τροχός Εργαλείων'], trS_rec: ['RECOVERY+', 'RECOVERY+'], trS_prog: ['Progress', 'Πρόοδος'], trS_log: ['My Food Log', 'My Food Log'], trS_adv: ['Full Breakdown', 'Πλήρης Ανάλυση'],
  trS_logf: ['Log Food', 'Καταγραφή Φαγητού'], trS_db: ['Database', 'Βάση Δεδομένων'], trS_hub: ['Social Hub', 'Social Hub'], trS_set: ['Settings', 'Ρυθμίσεις'],
  tr_workoutsT: ['Workouts', 'Προπονήσεις'], tr_workouts: ['Your saved and past workouts. The web shows which muscles you trained in the last 30 days.', 'Οι αποθηκευμένες και οι παλιές σου προπονήσεις. Ο ιστός δείχνει ποιους μυς δούλεψες τις τελευταίες 30 μέρες.'],
  tr_recoveryT: ['RECOVERY+', 'RECOVERY+'], tr_recovery: ['Your body map. Green muscles are ready to train, orange ones still need rest.', 'Ο χάρτης του σώματός σου. Οι πράσινοι μύες είναι έτοιμοι για προπόνηση, οι πορτοκαλί θέλουν ακόμα ξεκούραση.'],
  tr_progressT: ['Progress', 'Πρόοδος'], tr_progress: ['Your best lift and how your weekly volume grows. Tap it for strength by muscle.', 'Η καλύτερη άρση σου και πώς μεγαλώνει ο όγκος της εβδομάδας. Πάτα το για τη δύναμη ανά μυ.'],
  tr_weekT: ['Week Planner', 'Πλάνο Εβδομάδας'], tr_week: ['Your gym days and rest days for the week. Tap a day to change it.', 'Οι μέρες γυμναστηρίου και ξεκούρασης της εβδομάδας. Πάτα μια μέρα για να την αλλάξεις.'],
  tr_coachT: ['My Coach', 'Ο Προπονητής Μου'], tr_coach: ['Your Gym Coach. Ask it anything about training, your body or today.', 'Ο προπονητής σου. Ρώτα ό,τι θες για την προπόνηση, το σώμα σου ή τη σημερινή μέρα.'],
  tr_streakT: ['Your Streak', 'Το Σερί Σου'], tr_streak: ['Grows with every workout. Tap the flame to see how it works.', 'Μεγαλώνει με κάθε προπόνηση. Πάτα τη φλόγα για να δεις πώς λειτουργεί.'],
  tr_tabsT: ['The Four Tabs', 'Οι Τέσσερις Καρτέλες'], tr_tabs: ['Gym Buddy, My Food Log, Database and Social Hub. Tap to switch. Hold one to move it.', 'Gym Buddy, My Food Log, Βάση Δεδομένων και Social Hub. Πάτα για αλλαγή. Κράτα μία για να τη μετακινήσεις.'],
  tr_startT: ['Start Workout', 'Έναρξη Προπόνησης'], tr_start: ['Ready? Start a saved workout or an empty one, right from here.', 'Έτοιμος; Ξεκίνα μια αποθηκευμένη ή μια άδεια προπόνηση, από εδώ.'],
  tr_savedT: ['Saved Workouts', 'Αποθηκευμένες Προπονήσεις'], tr_saved: ['Run a workout you saved before, with all its exercises ready.', 'Κάνε μια προπόνηση που αποθήκευσες, με όλες τις ασκήσεις έτοιμες.'],
  tr_emptyT: ['Start Empty Workout', 'Άδεια Προπόνηση'], tr_empty: ['Start with nothing and add exercises as you go.', 'Ξεκίνα από το μηδέν και πρόσθεσε ασκήσεις στην πορεία.'],
  tr_exerciseT: ['Your Exercise', 'Η Άσκησή Σου'], tr_exercise: ['Each exercise shows its sets. Change kg and reps with minus and plus, then tick the set when it is done.', 'Κάθε άσκηση δείχνει τα σετ της. Άλλαξε κιλά και επαναλήψεις με το μείον και το συν, και τσέκαρε το σετ όταν τελειώσει.'],
  tr_newsetT: ['New Set Or Skip', 'Νέο Σετ Ή Παράλειψη'], tr_newset: ['Add one more set, or skip this exercise for today.', 'Πρόσθεσε ένα ακόμα σετ ή παράλειψε την άσκηση για σήμερα.'],
  tr_plateT: ['Your Rank Plate', 'Ο Δίσκος Κατάταξης'], tr_plate: ['Every free-weight and bodyweight exercise has its own rank, from Bronze III up to Titan, the top rank. Tap the plate to see it.', 'Κάθε άσκηση με ελεύθερα βάρη ή με το βάρος σώματος έχει τη δική της κατάταξη, από Bronze III έως Titan, την κορυφαία. Πάτα τον δίσκο για να τη δεις.'],
  tr_takesT: ['What It Takes', 'Τι Χρειάζεται'], tr_takes: ['Your rank comes from your best real set, compared with people of your sex and body weight. This shows exactly what lifts you to the next rank.', 'Η κατάταξή σου βγαίνει από το καλύτερο πραγματικό σου σετ, σε σύγκριση με άτομα του φύλου και του βάρους σου. Εδώ βλέπεις τι ακριβώς σε ανεβάζει στην επόμενη.'],
  tr_rankedT: ['Ranked Exercises', 'Ποιες Ασκήσεις Κατατάσσονται'], tr_ranked: ['Barbell, dumbbell, kettlebell and bodyweight exercises are ranked. Machines, cables, Smith and bands show a crossed-out plate. A new season starts twice a year.', 'Κατάταξη έχουν οι ασκήσεις με μπάρα, αλτήρες, kettlebell και βάρος σώματος. Μηχανήματα, τροχαλίες, Smith και λάστιχα δείχνουν διαγραμμένο δίσκο. Νέα σεζόν ξεκινά δύο φορές τον χρόνο.'],
  tr_toolsT: ['Tools Wheel', 'Τροχός Εργαλείων'], tr_tools: ['One button for all the tools of this exercise. Press it and slide to a slice, or tap it.', 'Ένα κουμπί για όλα τα εργαλεία της άσκησης. Πάτα το και σύρε σε ένα κομμάτι, ή απλώς πάτα το.'],
  tr_slideT: ['Slide To Pick', 'Σύρε Για Επιλογή'], tr_slide: ['Keep your finger down and slide to a slice, then let go. Let go in the middle and nothing happens.', 'Κράτα το δάχτυλο πατημένο, σύρε σε ένα κομμάτι και άφησέ το. Αν το αφήσεις στη μέση, δεν γίνεται τίποτα.'],
  tr_formswapT: ['Form And Swap', 'Τεχνική Και Αλλαγή'], tr_formswap: ['Form shows how to do the exercise. Swap changes it for another one that trains the same muscles.', 'Η Τεχνική δείχνει πώς γίνεται η άσκηση. Η Αλλαγή τη βάζει με άλλη που δουλεύει τους ίδιους μυς.'],
  tr_lrsetT: ['Left / Right And Settings', 'Αριστερά / Δεξιά Και Ρυθμίσεις'], tr_lrset: ['Left / Right logs each side on its own. Settings holds the options for this exercise.', 'Το Αριστερά / Δεξιά καταγράφει κάθε πλευρά χωριστά. Οι Ρυθμίσεις έχουν τις επιλογές της άσκησης.'],
  tr_machineT: ['Machine, Attachment, LB Attempt', 'Μηχάνημα, Λαβή, Προσπάθεια LB'], tr_machine: ['Machine Position saves your seat settings. Attachment picks the handle. LB Attempt sends your set to the leaderboard. Greyed out means it does not apply here.', 'Η Θέση Μηχανήματος κρατά τις ρυθμίσεις του καθίσματος. Η Λαβή διαλέγει χερούλι. Η Προσπάθεια LB στέλνει το σετ στον πίνακα κατάταξης. Γκρι σημαίνει ότι δεν ισχύει εδώ.'],
  tr_timeT: ['Workout Time', 'Χρόνος Προπόνησης'], tr_time: ['How long you have been training today.', 'Πόση ώρα προπονείσαι σήμερα.'],
  tr_gymcoachT: ['Coach In The Gym', 'Ο Προπονητής Στο Γυμναστήριο'], tr_gymcoach: ['Ask the coach mid-workout, for example to swap an exercise.', 'Ρώτα τον προπονητή στη μέση της προπόνησης, για παράδειγμα για να αλλάξεις άσκηση.'],
  tr_endT: ['End Workout', 'Τέλος Προπόνησης'], tr_end: ['Finish and save. Your progress and recovery update by themselves.', 'Τελείωσε και αποθήκευσε. Η πρόοδος και η αποκατάσταση ενημερώνονται μόνες τους.'],
  tr_readyT: ['Recovery Insights', 'Εικόνα Αποκατάστασης'], tr_ready: ['One score out of 100 from your muscle recovery, sleep and food.', 'Ένα σκορ στα 100 από την αποκατάσταση των μυών, τον ύπνο και το φαγητό σου.'],
  tr_mapT: ['Body Map', 'Χάρτης Σώματος'], tr_map: ['Front and back. Orange means still tired from your last workouts.', 'Μπρος και πίσω. Πορτοκαλί σημαίνει ακόμα κουρασμένο από τις τελευταίες προπονήσεις.'],
  tr_recwkT: ['Workout Readiness', 'Ετοιμότητα Προπονήσεων'], tr_recwk: ['Your saved workout whose muscles have rested the most.', 'Η αποθηκευμένη σου προπόνηση με τους πιο ξεκούραστους μύες.'],
  tr_rangeT: ['Time Range', 'Χρονικό Διάστημα'], tr_range: ['See one month, three months, a year or all time.', 'Δες έναν μήνα, τρεις μήνες, έναν χρόνο ή όλο το διάστημα.'],
  tr_sbmT: ['Strength By Muscle', 'Δύναμη Ανά Μυ'], tr_sbm: ['Pick a muscle to see how much stronger it got.', 'Διάλεξε έναν μυ για να δεις πόσο δυνάμωσε.'],
  tr_topT: ['Top Exercises', 'Κορυφαίες Ασκήσεις'], tr_top: ['The exercises that trained that muscle most, and how much each one grew.', 'Οι ασκήσεις που δούλεψαν περισσότερο αυτόν τον μυ, και πόσο βελτιώθηκε η καθεμία.'],
  tr_dayT: ['Gym Day Or Rest Day', 'Γυμναστήριο Ή Ξεκούραση'], tr_day: ['Your targets change by themselves: gym days get more food, rest days a little less.', 'Οι στόχοι σου αλλάζουν μόνοι τους: περισσότερο φαγητό τις μέρες γυμναστηρίου, λίγο λιγότερο τις μέρες ξεκούρασης.'],
  tr_macrosT: ['Calories And Macros', 'Θερμίδες Και Μακροθρεπτικά'], tr_macros: ['What you ate today against your targets: protein, carbs and fat.', 'Τι έφαγες σήμερα σε σχέση με τους στόχους σου: πρωτεΐνη, υδατάνθρακες και λιπαρά.'],
  tr_breakdownT: ['Full Breakdown', 'Πλήρης Ανάλυση'], tr_breakdown: ['Everything about today in one window: fibre, salts, supplements and timing.', 'Όλα για τη σημερινή μέρα σε ένα παράθυρο: φυτικές ίνες, άλατα, συμπληρώματα και χρονισμός.'],
  tr_macros2T: ['Macros', 'Μακροθρεπτικά'], tr_macros2: ['Calories, protein, carbs, fat and fibre against today\u2019s targets.', 'Θερμίδες, πρωτεΐνη, υδατάνθρακες, λιπαρά και φυτικές ίνες σε σχέση με τους σημερινούς στόχους.'],
  tr_elecT: ['Electrolytes', 'Ηλεκτρολύτες'], tr_elec: ['Sodium and potassium. They help with cramps and keep you strong in the gym.', 'Νάτριο και κάλιο. Βοηθούν με τις κράμπες και σε κρατούν δυνατό στο γυμναστήριο.'],
  tr_suppneedT: ['Your Supplements Change', 'Τα Συμπληρώματα Αλλάζουν'], tr_suppneed: ['Some supplements change what you need, like more water with creatine.', 'Κάποια συμπληρώματα αλλάζουν τι χρειάζεσαι, όπως περισσότερο νερό με την κρεατίνη.'],
  tr_timingT: ['Carb And Protein Timing', 'Χρονισμός Υδατανθράκων Και Πρωτεΐνης'], tr_timing: ['Slide through the day to see how much to eat before and after training.', 'Σύρε μέσα στη μέρα για να δεις πόσο να φας πριν και μετά την προπόνηση.'],
  tr_loggedT: ['Logged Foods', 'Καταγεγραμμένα Τρόφιμα'], tr_logged: ['Everything you ate today. Tap one to change it, swipe to remove.', 'Ό,τι έφαγες σήμερα. Πάτα ένα για να το αλλάξεις, σύρε για να το αφαιρέσεις.'],
  tr_logfoodT: ['Log Food', 'Καταγραφή Φαγητού'], tr_logfood: ['Add what you ate: search, scan or pick one of your usuals.', 'Πρόσθεσε τι έφαγες: αναζήτηση, σάρωση ή κάτι από τα συνηθισμένα σου.'],
  tr_searchT: ['Search Foods', 'Αναζήτηση Τροφίμων'], tr_search: ['Type a food. Your usuals and recent foods come first.', 'Γράψε ένα τρόφιμο. Τα συνηθισμένα και τα πρόσφατα έρχονται πρώτα.'],
  tr_scanT: ['Scan', 'Σάρωση'], tr_scan: ['Scan a barcode, or take a photo of the label.', 'Σάρωσε ένα barcode ή φωτογράφισε την ετικέτα.'],
  tr_browseT: ['Browse By Category', 'Ανά Κατηγορία'], tr_browse: ['No idea what to type? Pick a group and choose from the list.', 'Δεν ξέρεις τι να γράψεις; Διάλεξε μια ομάδα και επίλεξε από τη λίστα.'],
  tr_foodsT: ['Your Foods', 'Τα Τρόφιμά Σου'], tr_foods: ['Every food you saved, and which ones still need checking.', 'Όλα τα τρόφιμα που αποθήκευσες, και ποια θέλουν ακόμα έλεγχο.'],
  tr_suppsT: ['Supplements', 'Συμπληρώματα'], tr_supps: ['Your supplements and what you took today.', 'Τα συμπληρώματά σου και τι πήρες σήμερα.'],
  tr_profileT: ['Athlete Profile', 'Προφίλ Αθλητή'], tr_profile: ['Fill it in so the coaches know you better.', 'Συμπλήρωσέ το για να σε ξέρουν καλύτερα οι προπονητές.'],
  tr_shareT: ['Share A Workout', 'Κοινοποίηση Προπόνησης'], tr_share: ['Make a picture of your workout to send to friends.', 'Φτιάξε μια εικόνα της προπόνησής σου για να τη στείλεις σε φίλους.'],
  tr_achT: ['Achievements', 'Επιτεύγματα'], tr_ach: ['Badges you earn as you train.', 'Διακρίσεις που κερδίζεις καθώς προπονείσαι.'],
  tr_myrankT: ['Your Rank', 'Η Κατάταξή Σου'], tr_myrank: ['Your best exercises and their ranks. Customize picks which ones show.', 'Οι καλύτερες ασκήσεις σου και η κατάταξή τους. Από την Προσαρμογή διαλέγεις ποιες φαίνονται.'],
  tr_lbT: ['Leaderboards', 'Πίνακες Κατάταξης'], tr_lb: ['One board per big lift: Bench Press, Back Squat and Deadlift. Pick one here.', 'Ένας πίνακας για κάθε μεγάλη άσκηση: Bench Press, Back Squat και Deadlift. Διάλεξε εδώ.'],
  tr_joinT: ['How To Join', 'Πώς Μπαίνεις'], tr_join: ['Friends are ranked by their heaviest tested single. Tick One Rep Max on a set, or add a 1RM here.', 'Οι φίλοι κατατάσσονται με το βαρύτερο δοκιμασμένο μονό τους. Τσέκαρε το Μέγιστο Μίας Επανάληψης σε ένα σετ ή πρόσθεσε 1RM εδώ.'],
  tr_statsT: ['Stats', 'Στατιστικά'], tr_stats: ['Fun facts about your training: best week, favourite day, total sets and more.', 'Ενδιαφέροντα στοιχεία για την προπόνησή σου: καλύτερη εβδομάδα, αγαπημένη μέρα, σύνολο σετ και άλλα.'],
  tr_pinT: ['Pin And Shuffle', 'Καρφίτσωμα Και Ανακάτεμα'], tr_pin: ['Pin up to 2 stats to keep them. The others change every 24 hours, or shuffle them now.', 'Καρφίτσωσε έως 2 στατιστικά για να μείνουν. Τα άλλα αλλάζουν κάθε 24 ώρες, ή ανακάτεψέ τα τώρα.'],
  tr_backupT: ['Back Up Now', 'Αντίγραφο Τώρα'], tr_backup: ['Your data lives only on this phone. Back up once a week so you never lose it.', 'Τα δεδομένα σου υπάρχουν μόνο σε αυτό το κινητό. Κάνε αντίγραφο μία φορά την εβδομάδα για να μην τα χάσεις ποτέ.'],
  tr_bodyT: ['Body And Goals', 'Σώμα Και Στόχοι'], tr_body: ['Change your weight, goal and targets any time.', 'Άλλαξε βάρος, στόχο και στόχους θερμίδων όποτε θες.'],
  tr_foodpT: ['Food Preferences', 'Διατροφικές Προτιμήσεις'], tr_foodp: ['Your allergies and foods you don\u2019t eat, from the first setup.', 'Οι αλλεργίες σου και ό,τι δεν τρως, από την αρχική ρύθμιση.'],
});
// RECOVERY+ one-screen page (owner 21 Dec 2026): Recovery Insights score (Muscle Recovery 40 · Sleep 35 · Food 25), Workout Readiness, the muscle window
Object.assign(S, {
  recInsT: ['Recovery Insights', 'Εικόνα Αποκατάστασης'], recWkT: ['Workout Readiness', 'Ετοιμότητα Προπονήσεων'],
  recPSleep: ['Sleep', 'Ύπνος'], recPFood: ['Food', 'Φαγητό'], recPLoad: ['Muscle Recovery', 'Αποκατάσταση Μυών'], recPLoadS: ['Muscle Recovery', 'Μύες'],
  recHm: ['{h} h {m} min', '{h} ώ {m} λ'], recOf100: ['of 100', 'από 100'], recScAria: ['Recovery score {n} of 100', 'Βαθμός αποκατάστασης {n} από 100'],
  recScLow: ['Low', 'Χαμηλό'], recScFair: ['Fair', 'Μέτριο'], recScGood: ['Good', 'Καλό'], recScGreat: ['Great', 'Εξαιρετικό'],
  recScNoneT: ['No Score Yet', 'Χωρίς Βαθμό Ακόμα'], recScParts: ['From {n} of 3 parts', 'Από {n} από τα 3 μέρη'],
  recScNone: ['Log your food and train for a few days: the score fills in as the app learns.', 'Κατέγραψε φαγητό και προπονήσου λίγες μέρες: ο βαθμός γεμίζει όσο σε μαθαίνει η εφαρμογή.'],
  recPOff: ['Off', 'Ανενεργό'], recPNone: ['No data', 'Χωρίς δεδομένα'],
  recPOffTx: ['Switched off in How RECOVERY+ Works (the ? next to the title). The score is worked out from the other parts.', 'Απενεργοποιήθηκε στο Πώς Δουλεύει Το RECOVERY+ (το ? δίπλα στον τίτλο). Ο βαθμός βγαίνει από τα άλλα μέρη.'],
  recPNoSl: ['Optional. Without it, the score comes from Muscle Recovery and Food.', 'Προαιρετικό. Χωρίς αυτό, ο βαθμός βγαίνει από την Αποκατάσταση Μυών και το Φαγητό.'],
  slpQ: ['How Long Did You Sleep?', 'Πόσο Κοιμήθηκες;'], slpA: ['<5 h', '<5 ώ'], slpB: ['5–6 h', '5–6 ώ'], slpC: ['6–7 h', '6–7 ώ'], slpD: ['7–8 h', '7–8 ώ'], slpE: ['8+ h', '8+ ώ'],
  recLHoursA: ['About {h} · 7 h or more is full', 'Περίπου {h} · 7 ώρες ή περισσότερο είναι το πλήρες'],
  slpSaved: ['Sleep Added', 'Ο Ύπνος Προστέθηκε'], slpOff: ['Sleep Removed', 'Ο Ύπνος Αφαιρέθηκε'],
  recSaySlA: ['Sleep held you back: about {h} last night. An earlier night helps most.', 'Ο ύπνος σε κράτησε πίσω: περίπου {h} χθες. Ένα νωρίτερο βράδυ βοηθά πιο πολύ.'],
  recPNoFd: ['The last 3 days were not logged in full, so food is left out today.', 'Οι τελευταίες 3 μέρες δεν καταγράφηκαν ολόκληρες, οπότε το φαγητό μένει εκτός σήμερα.'],
  recPNoTl: ['No finished workouts yet.', 'Καμία ολοκληρωμένη προπόνηση ακόμα.'],
  recTwo: ['{a} and {b}', '{a} και {b}'],
  recSayInj: ['{m} is marked as injured. Train around it, not through it.', 'Σημειωμένος τραυματισμός: {m}. Γυμνάσου γύρω από αυτό, όχι πάνω του.'],
  recSayCare: ['Go easy on {m}: it was hurting. The rest is good to train.', 'Προσοχή: {m}, πονούσε. Τα υπόλοιπα είναι έτοιμα για προπόνηση.'],
  recWkAround: ['Train Around It', 'Με Προσοχή'], recWkInj: ['Works {m}, marked as injured ({n} of {of} exercises)', 'Δουλεύει {m}, σημειωμένος τραυματισμός ({n} από {of} ασκήσεις)'],
  recWkStr: ['Works {m}, which was hurting ({n} of {of} exercises)', 'Δουλεύει {m}, που πονούσε ({n} από {of} ασκήσεις)'], recWkMind: ['Mind your {m}', 'Πρόσεχε: {m}'],
  recSayAll: ['Everything is on track. A good day to train hard.', 'Όλα πάνε καλά. Καλή μέρα για δυνατή προπόνηση.'],
  recSayLight: ['Everything is on track. It is your Light Week, so keep it easy.', 'Όλα πάνε καλά. Είναι η Ελαφριά Εβδομάδα σου, οπότε πάρ’ το χαλαρά.'],
  recSayEase: ['You are rested. After {n} days off, ease back in: start lighter than last time.', 'Οι μύες σου ξεκουράστηκαν. Μετά από {n} μέρες παύση, ξεκίνα πιο ελαφριά από την τελευταία φορά.'],
  recSayTlMu: ['Still recovering: {m}. Train other muscles today, or go lighter.', 'Ακόμα σε αποκατάσταση: {m}. Δούλεψε άλλους μύες σήμερα ή πήγαινε πιο ελαφριά.'],
  recSayTlWk: ['This week: {n}% more hard work than usual. Keep the next few days lighter.', 'Αυτή την εβδομάδα: {n}% περισσότερη δυνατή δουλειά από τη συνηθισμένη. Πάρε τις επόμενες μέρες πιο ελαφριά.'],
  recSaySl: ['Sleep held you back: about {h} a night over {n} nights. An earlier night helps most.', 'Ο ύπνος σε κράτησε πίσω: περίπου {h} τη νύχτα σε {n} νύχτες. Ένα νωρίτερο βράδυ βοηθά πιο πολύ.'],
  recSaySl1: ['Sleep held you back: {h} last night. An earlier night helps most.', 'Ο ύπνος σε κράτησε πίσω: {h} χθες. Ένα νωρίτερο βράδυ βοηθά πιο πολύ.'],
  recSayFd: ['Food held you back: {p} g of protein a day, {t} g is enough. A protein-rich meal helps.', 'Το φαγητό σε κράτησε πίσω: {p} g πρωτεΐνη την ημέρα, αρκούν {t} g. Ένα γεύμα με πρωτεΐνη βοηθά.'],
  recSayFdK: ['Food held you back: about {n} kcal a day under your target. Eat a little more today.', 'Το φαγητό σε κράτησε πίσω: περίπου {n} kcal την ημέρα κάτω από τον στόχο σου. Φάε λίγο παραπάνω σήμερα.'],
  recLHours: ['Hours Slept', 'Ώρες Ύπνου'], recLHoursN: ['{h} a night over {n} nights · 7 h or more is full', '{h} τη νύχτα σε {n} νύχτες · 7 ώρες ή περισσότερο είναι το πλήρες'], recLHours1: ['{h} · 7 h or more is full', '{h} · 7 ώρες ή περισσότερο είναι το πλήρες'],
  recLBed: ['Bedtime', 'Ώρα Ύπνου'], recLBedN: ['{t} · usually {u}', '{t} · συνήθως {u}'], recLBedNew: ['{t} · the usual time is still being learned', '{t} · η συνηθισμένη ώρα μαθαίνεται ακόμα'],
  recLProt: ['Protein', 'Πρωτεΐνη'], recLProtN: ['{a} g a day · {b} g is enough for recovery', '{a} g την ημέρα · {b} g αρκούν για αποκατάσταση'],
  recLKcal: ['Calories', 'Θερμίδες'], recLKcalIn: ['{k} kcal a day · right for your {g}', '{k} kcal την ημέρα · σωστές για {g}'], recLKcalLow: ['{k} kcal a day · too few for your {g}', '{k} kcal την ημέρα · λίγες για {g}'],
  recLKcalOver: ['{k} kcal a day · above your {g} target, which costs no recovery points', '{k} kcal την ημέρα · πάνω από τον στόχο για {g}, αυτό δεν αφαιρεί βαθμούς'],
  recFdDays: ['Average of your last {n} full days.', 'Μέσος όρος από τις {n} τελευταίες πλήρεις μέρες.'], recFdDay1: ['From yesterday only.', 'Μόνο από το χθες.'],
  recTlWhat: ['Fills up as you recover. Hard training empties it.', 'Γεμίζει όσο ξεκουράζεσαι. Η δυνατή προπόνηση το αδειάζει.'],
  recLMu: ['Muscles Recovered', 'Αποκατάσταση Μυών'], recLMuAll: ['All your muscles are recovered', 'Όλοι οι μύες σου έχουν ξεκουραστεί'], recLMuN: ['Still recovering: {m}', 'Ακόμα σε αποκατάσταση: {m}'],
  recLWk: ['This Week', 'Αυτή Η Εβδομάδα'], recLWkSame: ['About as hard as your usual week', 'Περίπου όσο η συνηθισμένη σου εβδομάδα'], recLWkMore: ['{n}% more hard work than your usual week', '{n}% περισσότερη δυνατή δουλειά από τη συνηθισμένη'], recLWkLess: ['{n}% less than your usual week, which costs no points', '{n}% λιγότερη από τη συνηθισμένη, αυτό δεν αφαιρεί βαθμούς'],
  recLWkNew: ['Your usual week is still being learned. It counts after 3 weeks of training.', 'Η συνηθισμένη σου εβδομάδα μαθαίνεται ακόμα. Μετράει μετά από 3 εβδομάδες προπόνησης.'],
  recL7: ['Last 7 Days', 'Τελευταίες 7 Μέρες'], recAvg: ['Average {n}', 'Μέσος όρος {n}'], recHlT: ['Highlights', 'Σημαντικά'],
  recScFoot: ['The score is for information only: it never changes muscle colours or rest hours.', 'Ο βαθμός είναι μόνο ενημερωτικός: δεν αλλάζει ποτέ χρώματα μυών ή ώρες ξεκούρασης.'],
  recWkBest: ['Most Rested', 'Πιο Ξεκούραστη'], recWkNext: ['Next', 'Επόμενη'], recWkMore: ['{n} more', '{n} ακόμα'],
  recWkNone: ['Save a workout in Workouts to see how ready it is.', 'Αποθήκευσε μια προπόνηση στις Προπονήσεις για να δεις πόσο έτοιμη είναι.'],
  recWkNoData: ['Its muscles have no data yet', 'Οι μύες της δεν έχουν δεδομένα ακόμα'], recWkAll: ['All its muscles are rested', 'Όλοι οι μύες της είναι ξεκούραστοι'],
  recWkOn1: ['Waiting on {a}', 'Περιμένει: {a}'], recWkOn2: ['Waiting on {a} and {b}', 'Περιμένει: {a} και {b}'], recWkOnMany: ['Waiting on multiple muscles', 'Περιμένει πολλούς μύες'],
  lwT: ['Light Week', 'Ελαφριά Εβδομάδα'], lwOff: ['7 days with about 60% of your sets and 10% less weight. Nothing from it counts against you.', '7 μέρες με περίπου το 60% των σετ και 10% λιγότερο βάρος. Τίποτα από αυτήν δεν μετράει εναντίον σου.'],
  lwOn: ['Day {d} of 7. Fewer sets, lighter weights. Your normal numbers wait for you.', 'Μέρα {d} από 7. Λιγότερα σετ, πιο ελαφριά βάρη. Οι κανονικοί σου αριθμοί σε περιμένουν.'], lwGood: ['{n} hard weeks in a row. If you feel worn out, this can take the edge off.', '{n} δύσκολες εβδομάδες στη σειρά. Αν νιώθεις εξάντληση, αυτό μπορεί να βοηθήσει.'],
  lwToastOn: ['Light Week is on for 7 days', 'Η Ελαφριά Εβδομάδα ξεκίνησε για 7 μέρες'], lwToastOff: ['Light Week is off', 'Η Ελαφριά Εβδομάδα σταμάτησε'], lwStart: ['Light Week: fewer sets and lighter weights today', 'Ελαφριά Εβδομάδα: λιγότερα σετ και πιο ελαφριά βάρη σήμερα'],
  actLwOn: ['Start A Light Week', 'Έναρξη Ελαφριάς Εβδομάδας'], actLwOff: ['Stop The Light Week', 'Τέλος Ελαφριάς Εβδομάδας'], actLwOffSub: ['Your next workout has your usual sets and weights again.', 'Η επόμενη προπόνηση έχει ξανά τα κανονικά σου σετ και βάρη.'],
  recWkStart: ['Start {n}', 'Έναρξη: {n}'], recWkFoot: ['Each muscle counts as much as the sets the workout gives it.', 'Κάθε μυς μετράει όσο τα σετ που του δίνει η προπόνηση.'],
  recReadyNow: ['Ready now', 'Έτοιμο τώρα'], recReadyInH: ['Ready in {n} h', 'Έτοιμο σε {n} ώρες'], recHShort: ['{n} h', '{n} ώ'],
  recStInj: ['Injured', 'Τραυματισμένο'], recStStr: ['Strained', 'Τράβηγμα'], recReadyTrain: ['Ready To Train', 'Έτοιμο Για Προπόνηση'],
  recMuRestLeft: ['About {h} h of rest left · {w}', 'Περίπου {h} ώρες ξεκούρασης ακόμα · {w}'], recMuHeal: ['Rested, but let it heal first', 'Ξεκούραστο, αλλά άφησέ το να επουλωθεί πρώτα'],
  recMuAllRest: ['Fully rested', 'Πλήρως ξεκούραστο'], recPctRec: ['{n}% recovered', '{n}% αποκατάσταση'], recStRec: ['Recovered', 'Αποκατάσταση'],
  recMuWk: ['Workouts That Train It', 'Προπονήσεις Που Το Δουλεύουν'], recMuAlso: ['Also Keep An Eye On', 'Πρόσεξε Επίσης'],
});
Object.assign(S, {   // owner 22 Dec 2026: the new Database tiles (food.js › fhFoodsTile, fhMealsTile, fhSuppsTile, fhProfTile)
  fhList_month: ['Most eaten this month', 'Πιο συχνά αυτόν τον μήνα'], fhList_30: ['Most eaten, last 30 days', 'Πιο συχνά, 30 μέρες'], fhList_new: ['Newest, kcal per 100 g', 'Πρόσφατα, kcal ανά 100 g'],
  fhPer_p: ['Most protein per 100 g', 'Πρωτεΐνη ανά 100 g'], fhPer_c: ['Most carbs per 100 g', 'Υδατάνθρακες ανά 100 g'], fhPer_f: ['Most fat per 100 g', 'Λιπαρά ανά 100 g'],
  fhSavedS: ['saved', 'τρόφιμα'], fhMac_p: ['protein', 'πρωτεΐνη'], fhMac_c: ['carbs', 'υδατ.'], fhMac_f: ['fat', 'λιπαρά'], fhLogA: ['Log {n}, {a}', 'Καταγραφή: {n}, {a}'],
  fhFoodsE: ['See which of your foods give you protein, carbs and fat.', 'Δες ποια τρόφιμά σου δίνουν πρωτεΐνη, υδατάνθρακες και λιπαρά.'], fhAddFood: ['Add First Food', 'Πρώτο Τρόφιμο'],
  fhMealsE: ['Save a meal once, log it in one tap.', 'Αποθήκευσε ένα γεύμα, κατέγραψέ το με ένα πάτημα.'], fhMakeMeal: ['Create Meal', 'Νέο Γεύμα'], fhOn: ['Logged', 'Καταγράφηκε'], fhPrevMeal: ['Previous meal', 'Προηγούμενο γεύμα'], fhNextMeal: ['Next meal', 'Επόμενο γεύμα'],
  fhMealA: ['Log {n}, {k} kcal, protein {p}, carbs {c}, fat {f}', 'Καταγραφή: {n}, {k} kcal, πρωτεΐνη {p}, υδατάνθρακες {c}, λιπαρά {f}'], fhMealOffA: ['{n}, logged. Tap to remove it from today', '{n}, καταγράφηκε. Πάτα για αφαίρεση από σήμερα'], fhMealOff: ['{n} removed from today', 'Αφαιρέθηκε από σήμερα: {n}'],
  fhSl_b: ['Breakfast', 'Πρωί'], fhSl_l: ['Lunch', 'Μεσημ.'], fhSl_s: ['Snack', 'Σνακ'], fhSl_d: ['Dinner', 'Βράδυ'],
  fhSuppsE: ['Tick them off here. All taken turns gold.', 'Σημείωσέ τα εδώ. Όλα μαζί γίνονται χρυσά.'], fhAddSupp: ['Add Supplement', 'Προσθήκη'], fhWater: ['water', 'νερό'], fhTaken: ['taken', 'σήμερα'], fhNoDue: ['Nothing due today', 'Τίποτα για σήμερα'],
  fhProfE: ['Your stats show here once you start logging: your level, training days, calories burned and recovery.', 'Τα στατιστικά σου θα φανούν εδώ όταν αρχίσεις να καταγράφεις: επίπεδο, μέρες προπόνησης, θερμίδες και αποκατάσταση.'], fhSetProf: ['Set Up Profile', 'Ρύθμιση Προφίλ'],
  fhSt_level: ['Level', 'Επίπεδο'], fhSt_train: ['You train', 'Προπονείσαι'], fhSt_burn: ['You burn', 'Καις'], fhSt_recov: ['You recover', 'Αποκατάσταση'], fhLearn: ['Learning', 'Μαθαίνει'],
  fhLv_beginner: ['Beginner', 'Αρχάριο'], fhLv_improving: ['Improving', 'Ανερχόμενο'], fhLv_intermediate: ['Intermediate', 'Μεσαίο'], fhLv_advanced: ['Advanced', 'Προχωρημένο'], fhDays: ['{n} days', '{n} μέρες'], fhDay1: ['1 day', '1 μέρα'], fhRc_slower: ['Slow', 'Αργή'], fhRc_normal: ['Normal', 'Κανονική'], fhRc_faster: ['Fast', 'Γρήγορη'],
  fhSrc_lifts: ['From your lifts', 'Από τις άρσεις σου'], fhSrc_you: ['You told the app', 'Το είπες εσύ'], fhSrc_weeks: ['From last 8 weeks', 'Από 8 εβδομάδες'], fhSrc_plan: ['From your week plan', 'Από το πλάνο σου'], fhSrc_diary: ['Diary + weigh-ins', 'Ημερολόγιο + ζύγιση'], fhSrc_recov: ['From RECOVERY+', 'Από το RECOVERY+'], fhSrc_gym: ['From your workouts', 'Από προπονήσεις'],
  fhNeed_level: ['Log a few workouts', 'Κατέγραψε προπονήσεις'], fhNeed_train: ['Log a few workouts', 'Κατέγραψε προπονήσεις'], fhNeed_burn: ['Log food and weight', 'Κατέγραψε φαγητό, βάρος'], fhNeed_recov: ['Log a few workouts', 'Κατέγραψε προπονήσεις'] });
// Away Mode (22 Dec 2026, js/away.js): travelling or sick, the routine is paused and the missed days never change what the app thinks of you
Object.assign(S, {
  awTitle: ['Away Mode', 'Λειτουργία Απουσίας'], awShort: ['Away', 'Απουσία'], awDetails: ['Details', 'Λεπτομέρειες'], awSet: ['Pause', 'Παύση'],
  awProfSub: ['Travelling or sick? Pause your routine, so missed days do not change your profile.', 'Σε ταξίδι ή με αρρώστια; Κάνε παύση στη ρουτίνα σου, ώστε οι χαμένες μέρες να μην αλλάζουν το προφίλ σου.'],
  awNote: ['Your Gym Coach noticed your routine has been off for {n} days. Pause it?', 'Ο Gym Coach είδε ότι η ρουτίνα σου έχει χαλάσει εδώ και {n} μέρες. Παύση;'], awNoteB: ['Pause', 'Παύση'],
  awNoteRev: ['You have been away for {n} days. Still away?', 'Λείπεις εδώ και {n} μέρες. Λείπεις ακόμα;'], awNoteRevB: ['Answer', 'Απάντηση'],
  awAskQ: ['Your usual routine has been off for {n} days. Are you away from it for a reason?', 'Η συνηθισμένη ρουτίνα σου έχει χαλάσει εδώ και {n} μέρες. Υπάρχει κάποιος λόγος;'],
  awStartQ: ['Are you away from your routine?', 'Λείπεις από τη ρουτίνα σου;'],
  awSub: ['While you are away, missed days do not change your profile, and what you log counts only a little. Your streak loses one Shield a week at most, and resets only after 3 weeks with nothing logged.', 'Όσο λείπεις, οι χαμένες μέρες δεν αλλάζουν το προφίλ σου και ό,τι καταγράφεις μετράει λίγο. Το σερί σου χάνει το πολύ μία Ασπίδα την εβδομάδα και μηδενίζεται μόνο μετά από 3 εβδομάδες χωρίς καμία καταγραφή.'],
  awWhyL: ['Reason', 'Λόγος'], awWhy_travel: ['Travelling', 'Ταξίδι'], awWhy_sick: ['Sick', 'Αρρώστια'], awWhy_break: ['Long Break', 'Μεγάλο Διάλειμμα'],
  awFrom: ['First Day Away', 'Πρώτη Μέρα Απουσίας'], awTo: ['Last Day Away (empty if still away)', 'Τελευταία Μέρα Απουσίας (κενό αν λείπεις ακόμα)'],
  awOnT: ['Away Mode Is On', 'Λειτουργία Απουσίας'], awOnS: ['Routine paused since {d}', 'Σε παύση από {d}'], awOff: ['Disable', 'Λήξη'],
  awStart: ['Pause My Routine', 'Παύση Ρουτίνας'], awBreak: ['Just A Break', 'Διάλειμμα'], awBack: ["I'm Back", 'Επέστρεψα'], awStill: ['Still Away', 'Λείπω Ακόμα'],
  awOnQ: ['Your routine is paused since {d}.', 'Η ρουτίνα σου είναι σε παύση από {d}.'], awOnSub: ['It stays on until you turn it off. After a full normal day your Gym Coach asks if you are back.', 'Μένει ενεργή μέχρι να την κλείσεις. Μετά από μια πλήρη κανονική μέρα ο Gym Coach ρωτά αν επέστρεψες.'],
  awReviewQ: ['Your routine has been paused for {n} days. Are you still away?', 'Η ρουτίνα σου είναι σε παύση εδώ και {n} μέρες. Λείπεις ακόμα;'],
  awPast: ['Earlier Times Away', 'Προηγούμενες Απουσίες'], awRemove: ['Remove', 'Αφαίρεση'], awRemoved: ['Removed. Those days count as normal again.', 'Αφαιρέθηκε. Αυτές οι μέρες μετράνε πάλι κανονικά.'],
  awStartDone: ['Routine paused. These days will not change your profile.', 'Η ρουτίνα είναι σε παύση. Αυτές οι μέρες δεν θα αλλάξουν το προφίλ σου.'], awPastDone: ['Saved. Those days no longer count against you.', 'Αποθηκεύτηκε. Αυτές οι μέρες δεν μετράνε πια εναντίον σου.'],
  awStopDone: ['Welcome back. Your routine counts again from today.', 'Καλώς ήρθες πίσω. Η ρουτίνα σου μετράει ξανά από σήμερα.'], awStillDone: ['Got it, still paused.', 'Εντάξει, παραμένει σε παύση.'], awBreakDone: ['Okay. These count as normal days.', 'Εντάξει. Αυτές μετράνε ως κανονικές μέρες.'],
  awHomeAnyQ: ['You are logging again. Are you back?', 'Καταγράφεις ξανά. Επέστρεψες;'], awAutoDone: ['Nothing logged for {n} days, so Away Mode is on.', 'Καμία καταγραφή για {n} μέρες, οπότε η Λειτουργία Απουσίας ενεργοποιήθηκε.'],
  stkGone: ['Welcome back! After 3 weeks with nothing logged, your streak starts again. Best streak: {n}.', 'Καλώς ήρθες πίσω! Μετά από 3 εβδομάδες χωρίς καταγραφές, το σερί σου ξεκινά από την αρχή. Καλύτερο σερί: {n}.'],
  awHomeQ: ['You had a full normal day. Are you back?', 'Είχες μια πλήρη κανονική μέρα. Επέστρεψες;'], awBad: ['Check the dates: the first day comes before the last, and neither is in the future.', 'Έλεγξε τις ημερομηνίες: η πρώτη μέρα είναι πριν από την τελευταία και καμία δεν είναι στο μέλλον.'],
  stkAwSafe: ['Streak Protected', 'Σερί Προστατευμένο'],
  stkSavedAw1: ['You were away: 1 Shield was used. Your streak is frozen until you finish a plan.', 'Έλειπες: χρησιμοποιήθηκε 1 Ασπίδα. Το σερί σου είναι παγωμένο μέχρι να ολοκληρώσεις ένα πλάνο.'],
  stkSavedAw0: ['You were away: no Shield was used. Your streak is frozen until you finish a plan.', 'Έλειπες: δεν χρησιμοποιήθηκε Ασπίδα. Το σερί σου είναι παγωμένο μέχρι να ολοκληρώσεις ένα πλάνο.'],
  stkSavedAwT: ['You were away last week: 1 Shield protected your streak.', 'Έλειπες την προηγούμενη εβδομάδα: 1 Ασπίδα προστάτεψε το σερί σου.'], stkSavedAwT0: ['You were away last week: your streak is safe.', 'Έλειπες την προηγούμενη εβδομάδα: το σερί σου είναι ασφαλές.'],
  stkR9: ['In Away Mode (travelling or sick) a missed week uses 1 Shield at most and does not reset your streak. Three weeks with nothing logged at all, not even food, reset it to 0.', 'Στη Λειτουργία Απουσίας (ταξίδι ή αρρώστια) μια χαμένη εβδομάδα χρησιμοποιεί το πολύ 1 Ασπίδα και δεν μηδενίζει το σερί σου. Τρεις εβδομάδες χωρίς καμία καταγραφή, ούτε φαγητό, το μηδενίζουν.'] });
Object.assign(S, {   // owner 22 Dec 2026: page tips, a coach points at a page you do not use yet (js/athlete/checkins.js › PAGES)
  ciPgTitle: ['Worth A Look', 'Αξίζει Μια Ματιά'], ciPgOpen: ['Open', 'Άνοιγμα'], ciPgDone: ['Opened', 'Άνοιξε'], ciPgAsk: ['What can I do in {n}?', 'Τι μπορώ να κάνω εδώ: {n};'],
  'ciPg_gym-prog': ['You have enough workouts for your Progress page to show something. See which lifts and muscles are getting stronger.', 'Έχεις αρκετές προπονήσεις για να δείξει κάτι η σελίδα Πρόοδος. Δες ποιες ασκήσεις και ποιοι μύες δυναμώνουν.'],
  'ciPg_gym-rec': ['The Recovery page shows which muscles are ready and which still need rest. Handy before you pick your next workout.', 'Η σελίδα Αποκατάσταση δείχνει ποιοι μύες είναι έτοιμοι και ποιοι θέλουν ξεκούραση. Χρήσιμη πριν διαλέξεις την επόμενη προπόνηση.'],
  'ciPg_gym-week': ['You train regularly but your week has no plan yet. Set your training days once and I can plan around them.', 'Προπονείσαι τακτικά, αλλά η εβδομάδα σου δεν έχει ακόμα πρόγραμμα. Όρισε μία φορά τις μέρες προπόνησης και θα τις λαμβάνω υπόψη.'],
  'ciPg_gym-lib': ['The Workouts page keeps the workouts you repeat. Save one there and start it in one tap.', 'Η σελίδα Προπονήσεις κρατάει όσες προπονήσεις επαναλαμβάνεις. Αποθήκευσε μία εκεί και ξεκίνα την με ένα πάτημα.'],
  ciPg_mymeals: ['Do you eat some meals again and again? Save them in Meals and log each one in one tap.', 'Τρως κάποια γεύματα ξανά και ξανά; Αποθήκευσέ τα στα Γεύματα και κατέγραψέ τα με ένα πάτημα.'],
  ciPg_knows: ['Your Athlete Profile shows what I have learned about you so far. Have a look and tell me if something is wrong.', 'Το Προφίλ Αθλητή δείχνει τι έχω μάθει για σένα μέχρι τώρα. Ρίξε μια ματιά και πες μου αν κάτι είναι λάθος.'],
  ciPg_supps: ['If you take any supplements, the Supplements page keeps your daily list and lets you tick them off.', 'Αν παίρνεις συμπληρώματα, η σελίδα Συμπληρώματα κρατάει τη λίστα της μέρας και τα σημειώνεις εκεί.'],
});
// Week Planner redesign (owner, 24 Dec 2026)
Object.assign(S, { wpTime: ['Time', 'Ώρα'], wpAddPlan: ['Add Workout Plan', 'Προσθήκη Προπόνησης'], libPast: ['Past Workouts', 'Παλιές'] });
// Training Style and Resting Style on the Athlete Profile page (owner, 24 Dec 2026; js/athlete/style.js)
Object.assign(S, {
  styH: ['How You Train', 'Πώς Προπονείσαι'], styTT: ['Training Style', 'Στυλ Προπόνησης'], styRT: ['Resting Style', 'Στυλ Διαλειμμάτων'],
  styT_low: ['Low Volume, High Intensity', 'Λίγος Όγκος, Υψηλή Ένταση'], styT_mid: ['Balanced Volume and Intensity', 'Ισορροπία Όγκου και Έντασης'], styT_high: ['High Volume, Lower Intensity', 'Πολύς Όγκος, Χαμηλότερη Ένταση'],
  styS_low: ['Fewer sets, each one heavy or hard.', 'Λιγότερα σετ, το καθένα βαρύ ή δύσκολο.'], styS_mid: ['A medium amount of sets and effort.', 'Μέτριος αριθμός σετ και μέτρια προσπάθεια.'], styS_high: ['Many sets, each one a bit easier.', 'Πολλά σετ, το καθένα λίγο πιο εύκολο.'],
  styLine_low: ['You train with low volume and high intensity', 'Προπονείσαι με λίγο όγκο και υψηλή ένταση'], styLine_mid: ['You train with balanced volume and intensity', 'Προπονείσαι με ισορροπία όγκου και έντασης'], styLine_high: ['You train with high volume and lower intensity', 'Προπονείσαι με πολύ όγκο και χαμηλότερη ένταση'],
  styLineN: ['About {n} sets per muscle a week, from {w} workouts', 'Περίπου {n} σετ ανά μυ την εβδομάδα, από {w} προπονήσεις'],
  styFromW: ['From {n} workouts', 'Από {n} προπονήσεις'], styFromR: ['Estimated from {n} rests in {w} workouts', 'Εκτίμηση από {n} διαλείμματα σε {w} προπονήσεις'],
  styNone: ['Finish a few more workouts and your training and resting style will show up here.', 'Κάνε μερικές προπονήσεις ακόμα και θα δεις εδώ το στυλ προπόνησης και διαλειμμάτων σου.'],
  styNoRest: ['Tick each set as soon as you finish it, and your resting style will show up here.', 'Τσέκαρε κάθε σετ μόλις το τελειώνεις και θα δεις εδώ το στυλ διαλειμμάτων σου.'],
  styPct: ['{p}%', '{p}%'], styLonger: ['{n} sec longer', '{n} δευτ. περισσότερο'], styShorter: ['{n} sec shorter', '{n} δευτ. λιγότερο'],
  styYours: ['You Picked', 'Διάλεξες'], styYoursN: ['Your workouts look more like: {k}', 'Οι προπονήσεις σου μοιάζουν πιο πολύ με: {k}'],
  styVol: ['Volume', 'Όγκος'], styVolV: ['{n} sets per muscle a week', '{n} σετ ανά μυ την εβδομάδα'], stySetsN: ['{n} sets', '{n} σετ'], styExsN: ['{n} exercises', '{n} ασκήσεις'], styMinN: ['{n} min', '{n} λεπτά'], styPerW: ['per workout', 'ανά προπόνηση'],
  styReps: ['Reps', 'Επαναλήψεις'], styRepsV: ['Mostly {a} to {b}', 'Κυρίως {a} με {b}'], styRepsOne: ['Mostly {a}', 'Κυρίως {a}'], styZ0: ['1–5 Reps', '1–5 Επαν.'], styZ1: ['6–12 Reps', '6–12 Επαν.'], styZ2: ['13+ Reps', '13+ Επαν.'],
  styFail: ['Sets to Failure', 'Σετ Μέχρι Αποτυχία'], styFailLast: ['Mostly the last set of an exercise', 'Κυρίως το τελευταίο σετ της άσκησης'], styRirL: ['Effort', 'Προσπάθεια'],
  styRir: ['Usually {n} reps left', 'Συνήθως μένουν {n} επαναλήψεις'], styRir1: ['Usually 1 rep left', 'Συνήθως μένει 1 επανάληψη'], styRir0: ['Usually no reps left', 'Συνήθως δεν μένει καμία επανάληψη'],
  styLoad: ['Weight From Set to Set', 'Κιλά Από Σετ σε Σετ'], styLoad_same: ['Stays the Same', 'Μένουν Ίδια'], styLoad_up: ['Goes Up', 'Ανεβαίνουν'], styLoad_down: ['Goes Down', 'Κατεβαίνουν'], styLoad_mixed: ['Changes', 'Αλλάζουν'],
  styLoadN_same: ['One weight for the whole exercise', 'Ίδια κιλά σε όλη την άσκηση'], styLoadN_up: ['You build up to your heaviest set', 'Χτίζεις μέχρι το βαρύτερο σετ σου'], styLoadN_down: ['Your heaviest set first, then lighter ones', 'Πρώτα το βαρύτερο σετ, μετά πιο ελαφριά'], styLoadN_mixed: ['No fixed pattern', 'Χωρίς σταθερό μοτίβο'],
  styProg: ['How You Progress', 'Πώς Προοδεύεις'], styProg_reps: ['More Reps First', 'Πρώτα Επαναλήψεις'], styProg_load: ['More Weight First', 'Πρώτα Κιλά'], styProg_both: ['Reps and Weight in Turn', 'Επαναλήψεις και Κιλά Εναλλάξ'],
  styProgN: ['Compared with the time before: more reps {a} times, more weight {b} times', 'Σε σχέση με την προηγούμενη φορά: πιο πολλές επαναλήψεις {a} φορές, πιο πολλά κιλά {b} φορές'],
  styBig: ['Big Lifts', 'Πολυαρθρικές'], styBigN: ['Sets that train several muscles at once (presses, rows, squats).', 'Σετ που γυμνάζουν πολλούς μυς μαζί (πιέσεις, κωπηλατικές, καθίσματα).'], styFirst_big: ['You start with them.', 'Ξεκινάς με αυτές.'], styFirst_small: ['You start with smaller exercises.', 'Ξεκινάς με μικρότερες ασκήσεις.'],
  styGear: ['Equipment', 'Εξοπλισμός'], styGear_free: ['Free Weights', 'Ελεύθερα Βάρη'], styGear_machine: ['Machines', 'Μηχανήματα'], styGear_cable: ['Cables', 'Καλώδια'], styGear_body: ['Body Weight', 'Σωματικό Βάρος'], styGear_band: ['Bands', 'Λάστιχα'],
  stySplit: ['Workout Split', 'Χωρισμός Προπονήσεων'], stySplit_full: ['Full Body', 'Όλο το Σώμα'], stySplit_ppl: ['Push, Pull, Legs', 'Ώθηση, Έλξη, Πόδια'], stySplit_ul: ['Upper and Lower Body', 'Πάνω και Κάτω Σώμα'],
  styExtras: ['Extras', 'Επιπλέον'], styExtrasN: ['In your workouts: {l}', 'Στις προπονήσεις σου: {l}'], styX_warm: ['Warm-Up Sets', 'Ζέσταμα'], styX_drop: ['Drop Sets', 'Drop Sets'], styX_ss: ['Supersets', 'Υπερσετ'], styX_side: ['One Side at a Time', 'Μία Πλευρά τη Φορά'], styX_half: ['Half Reps', 'Μισές Επαναλήψεις'], styX_neg: ['Negatives', 'Αρνητικές'],
  styVar: ['Exercise Variety', 'Ποικιλία Ασκήσεων'], styVar_steady: ['Mostly the Same', 'Κυρίως οι Ίδιες'], styVar_some: ['Some Fixed, Some New', 'Μερικές Σταθερές'], styVar_changes: ['Changes Often', 'Αλλάζουν Συχνά'], styVarN: ['{n} different exercises in 12 weeks', '{n} διαφορετικές ασκήσεις σε 12 εβδομάδες'],
  styLately: ['Lately', 'Τελευταία'], styLateMore: ['More Sets', 'Πιο Πολλά Σετ'], styLateLess: ['Fewer Sets', 'Πιο Λίγα Σετ'], styLateN: ['{a} sets a workout in the last 4 weeks, {b} before', '{a} σετ ανά προπόνηση τις τελευταίες 4 εβδομάδες, {b} πριν'],
  styRSize_long: ['Long Rests, About {t}', 'Μεγάλα Διαλείμματα, Περίπου {t}'], styRSize_mid: ['Medium Rests, About {t}', 'Μέτρια Διαλείμματα, Περίπου {t}'], styRSize_short: ['Short Rests, About {t}', 'Σύντομα Διαλείμματα, Περίπου {t}'],
  styRSay: ['The time between two sets, without the set itself.', 'Ο χρόνος ανάμεσα σε δύο σετ, χωρίς το ίδιο το σετ.'], styRSay_cut: ['You usually start before the timer ends.', 'Συνήθως ξεκινάς πριν τελειώσει το χρονόμετρο.'], styRSay_on: ['You mostly follow the timer.', 'Κυρίως ακολουθείς το χρονόμετρο.'],
  styRSay_over: ['You usually rest longer than the timer.', 'Συνήθως ξεκουράζεσαι περισσότερο από το χρονόμετρο.'], styRSay_mixed: ['Sometimes you start before the timer ends, sometimes well after.', 'Άλλοτε ξεκινάς πριν τελειώσει το χρονόμετρο, άλλοτε αρκετά μετά.'],
  styRBig: ['Big Lifts', 'Πολυαρθρικές'], styRSmall: ['Smaller Lifts', 'Μικρότερες Ασκήσεις'],
  styRTimer: ['Against the Timer', 'Σε Σχέση με το Χρονόμετρο'], styRTN: ['Your timer is usually set to {t}', 'Το χρονόμετρό σου είναι συνήθως στο {t}'], styRCut: ['Sooner', 'Νωρίτερα'], styROn: ['On Time', 'Στην Ώρα'], styROver: ['Later', 'Αργότερα'],
  styREven: ['How Steady', 'Σταθερότητα'], styREven_even: ['Very Steady', 'Πολύ Σταθερά'], styREven_varies: ['Changes a Lot', 'Αλλάζουν Πολύ'], styREvenN: ['Next to your usual rest on the same exercise', 'Σε σχέση με το συνηθισμένο διάλειμμά σου στην ίδια άσκηση'],
  styRSets: ['First to Last Set', 'Από το Πρώτο στο Τελευταίο Σετ'], styRSetsUp: ['You rest longer as the exercise goes on', 'Ξεκουράζεσαι περισσότερο όσο προχωράει η άσκηση'], styRSetsDn: ['You rest less as the exercise goes on', 'Ξεκουράζεσαι λιγότερο όσο προχωράει η άσκηση'],
  styRFail: ['After a Set to Failure', 'Μετά Από Σετ Μέχρι Αποτυχία'], styRFailN: ['Than after your other sets', 'Από ό,τι μετά τα άλλα σετ σου'],
  styRBtw: ['Between Exercises', 'Ανάμεσα σε Ασκήσεις'], styRBtwN: ['Until your first set of the next one', 'Μέχρι το πρώτο σετ της επόμενης'],
  styRFade: ['Reps You Lose', 'Επαναλήψεις Που Χάνεις'], styRFade0: ['Almost None', 'Σχεδόν Καμία'], styRFade1: ['1 per set', '1 ανά σετ'], styRFadeN: ['{n} per set', '{n} ανά σετ'], styRFadeS: ['At the same weight, with the rests you take', 'Με τα ίδια κιλά και τα διαλείμματα που κάνεις'],
  styRCost: ['Short Rests Cost You', 'Τα Σύντομα Σου Κοστίζουν'], styRCost1: ['About 1 rep', 'Περίπου 1 επανάληψη'], styRCostN: ['About {n} reps', 'Περίπου {n} επαναλήψεις'], styRCostS: ['{x}: {a} from set to set, compared with {b}', '{x}: {a} από σετ σε σετ, σε σύγκριση με {b}'],
  styRHold: ['Short Rests Are Fine On', 'Τα Σύντομα Αρκούν Σε'], styRHoldN: ['{l}: your reps stay the same', '{l}: οι επαναλήψεις σου μένουν ίδιες'], styRLateUp: ['In the last 4 weeks, on the same exercises', 'Τις τελευταίες 4 εβδομάδες, στις ίδιες ασκήσεις'], styRLateDn: ['In the last 4 weeks, on the same exercises', 'Τις τελευταίες 4 εβδομάδες, στις ίδιες ασκήσεις'],
  thkFixQ_tstyle: ['How do you like to train?', 'Πώς σου αρέσει να προπονείσαι;'],
});
// Workout Rhythm (Recorder 1.0 step 4, js/athlete/flow.js): the third card of How You Train, the forecast on Start Workout, the swap check-in
Object.assign(S, {
  flwT: ['Workout Rhythm', 'Ρυθμός Προπόνησης'], flwHead: ['About {n} Minutes', 'Περίπου {n} Λεπτά'], flwSay: ['How your time in the gym really goes, from start to finish.', 'Πώς περνά πραγματικά ο χρόνος σου στο γυμναστήριο, από την αρχή ως το τέλος.'],
  flwFrom: ['From {n} recorded workouts', 'Από {n} καταγεγραμμένες προπονήσεις'], flwAbout: ['about {n} min', 'περίπου {n} λεπτά'],
  flwSplit: ['Where the Time Goes', 'Πού Πάει ο Χρόνος'], flwSplitN: ['Moving is setting up, walking to the next exercise and waiting for it.', 'Μετακίνηση: το στήσιμο, ο δρόμος ως την επόμενη άσκηση και η αναμονή.'],
  flwLift: ['Lifting', 'Σετ'], flwRest: ['Resting', 'Διάλειμμα'], flwMove: ['Moving', 'Μετακίνηση'], flwPause: ['Paused', 'Παύση'],
  flwFade: ['When You Fade', 'Πότε Πέφτεις'], flwFadeV: ['After {n} minutes', 'Μετά τα {n} λεπτά'], flwFadeN: ['The same sets go about {p}% worse from then on. Put what matters most before it.', 'Τα ίδια σετ πάνε περίπου {p}% χειρότερα από εκεί και πέρα. Βάλε πιο πριν ό,τι μετράει περισσότερο.'],
  flwHour: ['Your Strongest Time', 'Η Πιο Δυνατή Σου Ώρα'], flwHour_morning: ['Morning', 'Πρωί'], flwHour_midday: ['Midday', 'Μεσημέρι'], flwHour_evening: ['Evening', 'Βράδυ'], flwHourN: ['About {p}% stronger than at your other times', 'Περίπου {p}% πιο δυνατός από τις άλλες ώρες σου'],
  flwBusy: ['Slowest Hours', 'Οι Πιο Αργές Ώρες'], flwBusyN: ['It takes you about {t} longer to get to the next exercise. Perhaps the gym is full then.', 'Θέλεις περίπου {t} παραπάνω για να πας στην επόμενη άσκηση. Ίσως τότε έχει κόσμο.'],
  flwSide: ['Left and Right', 'Αριστερά και Δεξιά'], flwSide_L: ['Left Tires First', 'Κουράζεται Πρώτα το Αριστερό'], flwSide_R: ['Right Tires First', 'Κουράζεται Πρώτα το Δεξί'], flwSideN: ['It loses about {n} more reps from the first to the last set', 'Χάνει περίπου {n} επαναλήψεις παραπάνω από το πρώτο ως το τελευταίο σετ'],
  flwWarm: ['Warm-Up', 'Ζέσταμα'], flwWarmV: ['{n} sets, {t}', '{n} σετ, {t}'], flwWarm1: ['1 set, {t}', '1 σετ, {t}'], flwWarmUp: ['Your first real set goes about {p}% better with one', 'Το πρώτο κανονικό σετ πάει περίπου {p}% καλύτερα με ζέσταμα'], flwWarmDn: ['Your first real set goes about {p}% worse with one: perhaps it is too much', 'Το πρώτο κανονικό σετ πάει περίπου {p}% χειρότερα με ζέσταμα: ίσως είναι πολύ'],
  flwPain: ['Hurt More Than Once', 'Πόνεσε Πάνω Από Μία Φορά'], flwPainN: ['On {x}, in {n} workouts', 'Στην άσκηση {x}, σε {n} προπονήσεις'],
  flwSwap: ['You Keep Swapping', 'Αλλάζεις Συνέχεια'], flwSwapN: ['{b} instead of {a}, the last {n} times in {w}', '{b} αντί για {a}, τις τελευταίες {n} φορές στο {w}'],
  ciSwapPlan: ['The last {n} times in {w} you did {b} instead of {a}. Want it in the workout?', 'Τις τελευταίες {n} φορές στο {w} έκανες {b} αντί για {a}. Να μπει στην προπόνηση;'], ciSwapPlanAsk: ['Should {b} replace {a} in {w}?', 'Να μπει το {b} στη θέση του {a} στο {w};'], ciSwapPlanWhy: ['You already do this every time. One tap and the workout starts with {b}.', 'Το κάνεις ήδη κάθε φορά. Ένα πάτημα και η προπόνηση ξεκινά με {b}.'],
  actSwapPlan: ['Change {n}', 'Αλλαγή στο {n}'], actSwapPlanSub: ['{b} instead of {a}', '{b} αντί για {a}'],
  scRest: ['Reps after a rest: the grey numbers are about {a} reps off (without learning your rests: {b}).', 'Επαναλήψεις μετά το διάλειμμα: τα γκρι νούμερα πέφτουν έξω περίπου {a} επαναλήψεις (χωρίς να μαθαίνουν τα διαλείμματά σου: {b}).'],
  scRestOff: ['Reps after a rest: still learning your rests, the grey numbers stay your best sets.', 'Επαναλήψεις μετά το διάλειμμα: μαθαίνει ακόμα τα διαλείμματά σου, τα γκρι νούμερα μένουν τα καλύτερα σετ σου.'] });
// Moving the bottom bar's tabs (js/ui.js railSort())
Object.assign(S, {
  navEdit: ['Drag to move. Tap anywhere else when done.', 'Σύρε για μετακίνηση. Πάτα οπουδήποτε αλλού για τέλος.'],
  navFirst: ['The app now opens on {n}', 'Η εφαρμογή ανοίγει πλέον στο {n}'],
});
// The server (28 Dec 2026): Google sign-in, the shared AI and its limits, the owner's message (js/account.js, js/platform/server.js). srv_… = the server's own error codes.
Object.assign(S, { stAcc: ['Account', 'Λογαριασμός'], provShared: ['Shared AI', 'Κοινό AI'], accGoogle: ['Sign In With Google', 'Σύνδεση Με Google'],
  accWhy: ['Sign in to use the shared AI. You need no key and pay nothing.', 'Συνδέσου για να χρησιμοποιήσεις το κοινό AI. Δεν χρειάζεσαι κλειδί και δεν πληρώνεις τίποτα.'],
  accStays: ['Your food, workouts and settings stay on this phone. Signing in alone does not copy them anywhere.', 'Τα φαγητά, οι προπονήσεις και οι ρυθμίσεις σου μένουν σε αυτό το κινητό. Η σύνδεση από μόνη της δεν τα αντιγράφει πουθενά.'],
  accStaysC: ['Your settings, AI keys and talks with the coaches stay on this phone.', 'Οι ρυθμίσεις, τα κλειδιά AI και οι συζητήσεις με τους προπονητές μένουν σε αυτό το κινητό.'],
  // the online copy of food and workouts (js/platform/online-copy.js). cpC1 … = what the person agrees to: when the meaning changes, COPY_TEXT in server.js and COPY in server/src/accounts.js go up
  joinT: ['Connect Your Account', 'Σύνδεσε Τον Λογαριασμό Σου'], joinLater: ['You can also do it later in Settings › Account.', 'Μπορείς να το κάνεις και αργότερα στις Ρυθμίσεις › Λογαριασμός.'],
  joinCopy: ['Everything you logged is only on this phone. Sign in with Google and keep it online too: you do not lose it with the phone, and you see the same on every phone you use. It costs nothing.', 'Ό,τι έχεις καταγράψει υπάρχει μόνο σε αυτό το κινητό. Συνδέσου με Google και κράτα το και online: δεν το χάνεις μαζί με το κινητό και βλέπεις τα ίδια σε κάθε κινητό σου. Δεν κοστίζει τίποτα.'],
  joinBoth: ['Everything you logged is only on this phone. Sign in with Google and keep it online too: you do not lose it with the phone, and you see the same on every phone you use. You can also use the shared AI, without a key. It costs nothing.', 'Ό,τι έχεις καταγράψει υπάρχει μόνο σε αυτό το κινητό. Συνδέσου με Google και κράτα το και online: δεν το χάνεις μαζί με το κινητό και βλέπεις τα ίδια σε κάθε κινητό σου. Μπορείς επίσης να χρησιμοποιείς το κοινό AI, χωρίς κλειδί. Δεν κοστίζει τίποτα.'],
  cpT: ['Online Copy', 'Online Αντίγραφο'], cpIntro: ['Before you turn it on, this is what happens:', 'Πριν το ενεργοποιήσεις, δες τι γίνεται:'],
  cpC1: ['Your food, workouts, plans, weight, sleep and profile, with your photo, are kept on the app’s server too. Phones where you sign in and turn this on show the same.', 'Τα φαγητά, οι προπονήσεις, τα πλάνα, το βάρος, ο ύπνος και το προφίλ σου, μαζί με τη φωτογραφία, κρατιούνται και στον διακομιστή της εφαρμογής. Τα κινητά όπου συνδέεσαι και το ενεργοποιείς δείχνουν τα ίδια.'],
  cpC2: ['The database is in the EU, with the company Cloudflare. The data is used for nothing else and is not sold.', 'Η βάση δεδομένων είναι στην ΕΕ, στην εταιρεία Cloudflare. Τα δεδομένα δεν χρησιμοποιούνται για τίποτα άλλο και δεν πωλούνται.'],
  cpC3: ['The app’s owner sees how much is stored and when it last changed. The control page does not show what is in it, but whoever runs a server could open its database.', 'Ο ιδιοκτήτης της εφαρμογής βλέπει πόσα είναι αποθηκευμένα και πότε άλλαξαν τελευταία. Η σελίδα ελέγχου δεν δείχνει τι περιέχουν, όμως όποιος διαχειρίζεται έναν διακομιστή θα μπορούσε να ανοίξει τη βάση του.'],
  cpC4: ['Not copied: settings, AI keys, talks with the coaches, and a workout that is still running.', 'Δεν αντιγράφονται: ρυθμίσεις, κλειδιά AI, συζητήσεις με τους προπονητές και μια προπόνηση που τρέχει ακόμα.'],
  cpC5: ['You can turn it off at any time in Settings › Account. The server then deletes the copy. Everything stays on your phone.', 'Μπορείς να το απενεργοποιήσεις όποτε θέλεις στις Ρυθμίσεις › Λογαριασμός. Τότε ο διακομιστής διαγράφει το αντίγραφο. Στο κινητό σου μένουν όλα.'],
  cpC6: ['The online copy is only for people of 16 or older.', 'Το online αντίγραφο είναι μόνο για άτομα 16 ετών και άνω.'], cpAgree: ['I Am 16 or Older and I Agree', 'Είμαι 16+ Και Συμφωνώ'],
  cpOffer: ['Keep your food and workouts online too, so that you do not lose them with the phone.', 'Κράτα τα φαγητά και τις προπονήσεις σου και online, για να μην τα χάσεις μαζί με το κινητό.'],
  cpThere: ['Your account already has an online copy. When you turn it on here, this phone and the copy become one.', 'Ο λογαριασμός σου έχει ήδη online αντίγραφο. Όταν το ενεργοποιήσεις εδώ, αυτό το κινητό και το αντίγραφο γίνονται ένα.'],
  cpForeign: ['What is on this phone was connected to another account before. If you go on, it is joined with yours.', 'Ό,τι υπάρχει σε αυτό το κινητό ήταν συνδεδεμένο με άλλον λογαριασμό. Αν συνεχίσεις, θα ενωθεί με τα δικά σου.'],
  cpOn: ['Turn On', 'Ενεργοποίηση'], cpOff: ['Turn Off', 'Απενεργοποίηση'], cpOffAsk: ['Turn off the online copy? The server deletes it. Everything on this phone stays.', 'Απενεργοποίηση του online αντιγράφου; Ο διακομιστής το διαγράφει. Ό,τι έχεις στο κινητό μένει.'], cpOffDone: ['The online copy is off and deleted', 'Το online αντίγραφο απενεργοποιήθηκε και διαγράφηκε'],
  cpGone: ['The online copy is off now. You can turn it on in Settings › Account.', 'Το online αντίγραφο είναι πλέον ανενεργό. Μπορείς να το ενεργοποιήσεις στις Ρυθμίσεις › Λογαριασμός.'], cpDone: ['Your food and workouts are online too', 'Τα φαγητά και οι προπονήσεις σου είναι και online'],
  cpOutAsk: ['The online copy stays, and goes on when you sign in again.', 'Το online αντίγραφο μένει και συνεχίζει όταν συνδεθείς ξανά.'],
  cpLast: ['Last copied: {d}.', 'Τελευταία αντιγραφή: {d}.'], cpOk: ['Everything is online.', 'Όλα είναι online.'], cpFirst: ['It is being connected.', 'Γίνεται η σύνδεση.'], cpProg: ['Copying: {n} of {of}', 'Αντιγραφή: {n} από {of}'],
  cpWait: ['It goes on when no workout is running and no other window is open.', 'Συνεχίζει όταν δεν τρέχει προπόνηση και δεν είναι ανοιχτό άλλο παράθυρο.'],
  cpOffline: ['No connection. It goes on by itself.', 'Δεν υπάρχει σύνδεση. Συνεχίζει από μόνο του.'], cpDay: ['That was a lot for one day. The rest is copied tomorrow, when you open the app.', 'Ήταν πολλά για μία ημέρα. Τα υπόλοιπα αντιγράφονται αύριο, όταν ανοίξεις την εφαρμογή.'],
  cpFull: ['The online copy is full. New things stay only on this phone.', 'Το online αντίγραφο γέμισε. Τα νέα μένουν μόνο σε αυτό το κινητό.'], cpPaused: ['The online copy is paused for now. Everything stays on this phone.', 'Το online αντίγραφο είναι σε παύση για τώρα. Όλα μένουν σε αυτό το κινητό.'],
  cpTrouble: ['The server had a problem. It tries again by itself.', 'Ο διακομιστής είχε πρόβλημα. Δοκιμάζει ξανά από μόνο του.'],
  cpBefore: ['Before it was connected on {d}, what was on this phone was put aside.', 'Πριν από τη σύνδεση στις {d}, ό,τι υπήρχε σε αυτό το κινητό φυλάχτηκε.'], cpBeforeB: ['Save That File', 'Αποθήκευση Του Αρχείου'],
  srv_sync_off: ['The online copy is paused for now. Everything stays on this phone.', 'Το online αντίγραφο είναι σε παύση για τώρα. Όλα μένουν σε αυτό το κινητό.'], srv_sync_consent: ['The online copy is off. Turn it on in Settings › Account.', 'Το online αντίγραφο είναι ανενεργό. Ενεργοποίησέ το στις Ρυθμίσεις › Λογαριασμός.'],
  srv_copy_busy: ['That was a lot for one day. The rest is copied tomorrow, when you open the app.', 'Ήταν πολλά για μία ημέρα. Τα υπόλοιπα αντιγράφονται αύριο, όταν ανοίξεις την εφαρμογή.'], srv_daily_limit: ['That was a lot for one day. The rest is copied tomorrow, when you open the app.', 'Ήταν πολλά για μία ημέρα. Τα υπόλοιπα αντιγράφονται αύριο, όταν ανοίξεις την εφαρμογή.'],
  srv_store_full: ['The online copy is full. New things stay only on this phone.', 'Το online αντίγραφο γέμισε. Τα νέα μένουν μόνο σε αυτό το κινητό.'],
  accWith: ['Signed in with Google', 'Σύνδεση με Google'], accNoName: ['Signed In', 'Έγινε Σύνδεση'], accIn: ['You are signed in', 'Συνδέθηκες'],
  accDay: ['{n} of {m} requests today', '{n} από {m} ερωτήσεις σήμερα'], accMonth: ['{p}% of this month’s share used', 'Χρησιμοποίησες το {p}% του μήνα'],
  accOut: ['Sign Out', 'Αποσύνδεση'], accOutAsk: ['Sign out on this phone? Everything you logged stays here. The shared AI stops.', 'Αποσύνδεση σε αυτό το κινητό; Ό,τι έχεις καταγράψει μένει εδώ. Το κοινό AI σταματά.'], accOutDone: ['You are signed out', 'Αποσυνδέθηκες'],
  accDel: ['Delete Account', 'Διαγραφή Λογαριασμού'], accDelAsk: ['Delete your account? The server forgets you for good. Everything on this phone stays.', 'Να διαγραφεί ο λογαριασμός σου; Ο διακομιστής σε ξεχνά οριστικά. Ό,τι έχεις στο κινητό μένει.'], accDelYes: ['Delete', 'Διαγραφή'], accDelDone: ['Your account is deleted', 'Ο λογαριασμός διαγράφηκε'],
  shOffer: ['Claude answers, without a key of your own. The app’s owner pays, so there is a limit per day and per month.', 'Απαντά το Claude, χωρίς δικό σου κλειδί. Πληρώνει ο ιδιοκτήτης της εφαρμογής, γι’ αυτό υπάρχει όριο ανά ημέρα και μήνα.'],
  shUse: ['Use Shared AI', 'Χρήση Κοινού AI'], shUseT: ['Shared AI', 'Κοινό AI'], shStop: ['Stop Using It', 'Διακοπή Χρήσης'], shOn: ['The shared AI is on', 'Το κοινό AI είναι ενεργό'], shOff: ['The shared AI is off', 'Το κοινό AI είναι ανενεργό'], shOffOwn: ['Your own AI key is in use again', 'Χρησιμοποιείται ξανά το δικό σου κλειδί AI'],
  shCIntro: ['Before you use it, this is what happens with what you send:', 'Πριν το χρησιμοποιήσεις, δες τι γίνεται με όσα στέλνεις:'],
  shC1: ['Your questions and photos go to Claude, made by Anthropic, through the app’s server. So does what the coaches need to answer: body data, food, workouts and notes about your health.', 'Οι ερωτήσεις και οι φωτογραφίες σου πηγαίνουν στο Claude της Anthropic, μέσω του διακομιστή της εφαρμογής. Μαζί πάει ό,τι χρειάζονται οι προπονητές για να απαντήσουν: στοιχεία σώματος, φαγητό, προπονήσεις και σημειώσεις για την υγεία σου.'],
  shC2: ['The app’s server passes them on and keeps none of it. Anthropic handles them under its own privacy rules.', 'Ο διακομιστής της εφαρμογής τα προωθεί και δεν κρατά τίποτα. Η Anthropic τα χειρίζεται με τους δικούς της κανόνες απορρήτου.'],
  shC3: ['The app’s owner sees your name, the days you use the app, how often you use the AI, for which helper, and what it costs. Never what you ask.', 'Ο ιδιοκτήτης της εφαρμογής βλέπει το όνομά σου, ποιες μέρες ανοίγεις την εφαρμογή, πόσο συχνά χρησιμοποιείς το AI, με ποιον βοηθό και πόσο κοστίζει. Ποτέ τι ρωτάς.'],
  shC4: ['You can stop at any time in Settings › Account. The rest of the app works without it.', 'Μπορείς να σταματήσεις όποτε θέλεις στις Ρυθμίσεις › Λογαριασμός. Η υπόλοιπη εφαρμογή δουλεύει και χωρίς αυτό.'],
  shAgree: ['I Am 18 or Older and I Agree', 'Είμαι 18+ Και Συμφωνώ'], noticeT: ['A Message for You', 'Ένα Μήνυμα Για Σένα'], aiNeedAny: ['This needs the AI.', 'Χρειάζεται το AI.'], aiSetIt: ['Set Up', 'Ρύθμιση'], needAny: ['This needs the AI. Turn it on in Settings › AI.', 'Χρειάζεται το AI. Ενεργοποίησέ το στις Ρυθμίσεις › AI.'],
  shCoachM: ['Fast (recommended): the everyday model, which thinks harder when you ask for a plan or an explanation. Smart: coach chats use a stronger model, and your month’s share runs out many times faster.', 'Γρήγορο (προτείνεται): το καθημερινό μοντέλο, που σκέφτεται περισσότερο όταν ζητάς πρόγραμμα ή εξήγηση. Έξυπνο: οι συζητήσεις με τον προπονητή χρησιμοποιούν πιο δυνατό μοντέλο και το μερίδιο του μήνα τελειώνει πολύ πιο γρήγορα.'],
  shWho: ['Which AI', 'Ποιο AI'], shOwn: ['My Own Key', 'Δικό Μου Κλειδί'], exOwnKey: ['This test asks many questions, so it works only with your own AI key.', 'Αυτό το τεστ κάνει πολλές ερωτήσεις, γι’ αυτό δουλεύει μόνο με δικό σου κλειδί AI.'],
  srv_offline: ['No connection to the server. Try again in a moment.', 'Δεν υπάρχει σύνδεση με τον διακομιστή. Δοκίμασε ξανά σε λίγο.'], srv_day_used: ['The server has done all it can for today. It starts again at {h}.', 'Ο διακομιστής έφτασε το όριό του για σήμερα. Ξεκινά ξανά στις {h}.'], srv_server: ['The server had a problem. Try again in a moment.', 'Ο διακομιστής είχε πρόβλημα. Δοκίμασε ξανά σε λίγο.'],
  srv_cancelled: ['Sign-in was cancelled', 'Η σύνδεση ακυρώθηκε'], srv_bad_token: ['Google’s answer could not be used. Try to sign in again.', 'Η απάντηση της Google δεν ίσχυε. Δοκίμασε να συνδεθείς ξανά.'], srv_provider_off: ['Google sign-in is not set up yet.', 'Η σύνδεση με Google δεν έχει ρυθμιστεί ακόμα.'], srv_provider_down: ['Google does not answer right now. Try again in a moment.', 'Η Google δεν απαντά τώρα. Δοκίμασε ξανά σε λίγο.'],
  srv_full: ['There is no room for new accounts right now.', 'Δεν υπάρχει χώρος για νέους λογαριασμούς τώρα.'], srv_blocked: ['This account is blocked. Ask the app’s owner.', 'Αυτός ο λογαριασμός είναι αποκλεισμένος. Ρώτησε τον ιδιοκτήτη της εφαρμογής.'], srv_signed_out: ['You were signed out. Sign in again in Settings › Account.', 'Αποσυνδέθηκες. Συνδέσου ξανά στις Ρυθμίσεις › Λογαριασμός.'],
  srv_ai_off: ['The shared AI is not set up yet.', 'Το κοινό AI δεν έχει ρυθμιστεί ακόμα.'], srv_ai_paused: ['The shared AI is paused for now. Everything else works.', 'Το κοινό AI είναι σε παύση για τώρα. Όλα τα άλλα δουλεύουν.'], srv_ai_waiting: ['The app’s owner has to allow the shared AI for you first.', 'Ο ιδιοκτήτης της εφαρμογής πρέπει πρώτα να σου επιτρέψει το κοινό AI.'], srv_ai_not_allowed: ['The shared AI is off for your account.', 'Το κοινό AI είναι ανενεργό για τον λογαριασμό σου.'],
  srv_ai_day_limit: ['You used all your shared AI requests for today. You get new ones at {h}.', 'Χρησιμοποίησες όλες τις σημερινές ερωτήσεις του κοινού AI. Θα έχεις νέες στις {h}.'], srv_ai_month_limit: ['You reached your shared AI limit for this month. It starts again on the 1st.', 'Έφτασες το όριό σου στο κοινό AI για αυτόν τον μήνα. Ξεκινά ξανά την 1η του επόμενου.'], srv_ai_total_limit: ['The shared AI’s budget for this month is used up. It starts again on the 1st.', 'Το ποσό του κοινού AI για αυτόν τον μήνα τελείωσε. Ξεκινά ξανά την 1η του επόμενου.'],
  srv_ai_key: ['The shared AI is not available right now.', 'Το κοινό AI δεν είναι διαθέσιμο τώρα.'] ,
  srv_ai_total_day: ['The shared AI’s budget for today is used up. It starts again at {h}.', 'Το ποσό του κοινού AI για σήμερα τελείωσε. Ξεκινά ξανά στις {h}.'], srv_ai_busy: ['Too many questions at the same time. Try again in a few seconds.', 'Πολλές ερωτήσεις την ίδια στιγμή. Δοκίμασε ξανά σε λίγα δευτερόλεπτα.'],
  srv_ai_consent: ['The shared AI needs your agreement first: Settings › Account.', 'Το κοινό AI χρειάζεται πρώτα τη συμφωνία σου: Ρυθμίσεις › Λογαριασμός.'], srv_slow_down: ['Too many tries. Wait a minute, then try again.', 'Πάρα πολλές προσπάθειες. Περίμενε ένα λεπτό και δοκίμασε ξανά.'],
  srv_too_large: ['This is too much for one question. Try fewer photos or a shorter text.', 'Είναι πολλά για μία ερώτηση. Δοκίμασε με λιγότερες φωτογραφίες ή πιο σύντομο κείμενο.'], srv_update_app: ['Close the app and open it again to get the newest version.', 'Κλείσε την εφαρμογή και άνοιξέ την ξανά για να πάρεις τη νεότερη έκδοση.'],
  shC5: ['It is only for people of 18 or older.', 'Είναι μόνο για άτομα 18 ετών και άνω.'], sh18: ['The shared AI is only for people of 18 or older.', 'Το κοινό AI είναι μόνο για άτομα 18 ετών και άνω.'],
  shYes: ['You said yes to the shared AI, but this phone does not use it. You can take your yes back.', 'Έχεις συμφωνήσει για το κοινό AI, αλλά αυτό το κινητό δεν το χρησιμοποιεί. Μπορείς να πάρεις πίσω τη συμφωνία σου.'],
  shBack: ['Take Back My Yes', 'Ανάκληση Συμφωνίας'], shBackOk: ['Your yes is taken back', 'Η συμφωνία σου ανακλήθηκε'], accDataOk: ['Your file is ready.', 'Το αρχείο σου είναι έτοιμο.'], accDataSave: ['Save File', 'Αποθήκευση Αρχείου'],
  accData: ['Get My Data', 'Λήψη Των Δεδομένων Μου'], accDelStays: ['Only a code made from your sign-in stays for a while, with this month’s AI use and any limits, so that they still count if you come back.', 'Μένει για λίγο μόνο ένας κωδικός από τη σύνδεσή σου, με τη χρήση AI του μήνα και τυχόν όρια, για να μετρούν αν επιστρέψεις.'],
  privacyT: ['Privacy', 'Απόρρητο'], coachIsAi: ['Answers come from an AI', 'Οι απαντήσεις έρχονται από AI'],
  coachAiSay: ['You are talking with an AI. It can be wrong and it is no doctor. For pain or illness, ask a doctor.', 'Μιλάς με ένα AI. Μπορεί να κάνει λάθος και δεν είναι γιατρός. Για πόνο ή ασθένεια, ρώτησε γιατρό.'] });

// ---------- the Social Hub with friends (js/social.js). hbC1 … = what a person agrees to: when the meaning changes, HUB_TEXT in js/platform/server.js and HUB in server/src/social.js go up ----------
Object.assign(S, {
  hbFeed: ['Feed', 'Ροή'], hbBoards: ['Leaderboards', 'Κατατάξεις'], hbProf: ['Profile', 'Προφίλ'],
  hbWelT: ['Train With Friends', 'Προπόνηση Με Φίλους'], hbWelS: ['Sign in, pick a username and add your friends.', 'Συνδέσου, διάλεξε όνομα χρήστη και πρόσθεσε τους φίλους σου.'], hbWelIn: ['Pick a username and add your friends.', 'Διάλεξε όνομα χρήστη και πρόσθεσε τους φίλους σου.'],
  hbW1: ['See what your friends train', 'Δες τι προπόνηση κάνουν οι φίλοι σου'], hbW2: ['Try the workouts they post', 'Δοκίμασε τις προπονήσεις που ανεβάζουν'], hbW3: ['Climb the leaderboards', 'Ανέβα στις κατατάξεις'],
  hbGo: ['Continue', 'Συνέχεια'], hbRest: ['Leaderboards and Profile work without friends too.', 'Οι Κατατάξεις και το Προφίλ δουλεύουν και χωρίς φίλους.'], hb16: ['The Social Hub with friends is for people of 16 or older.', 'Το Κοινωνικό Κέντρο με φίλους είναι για άτομα 16 ετών και άνω.'],
  hbCIntro: ['Before you start, this is what friends can see:', 'Πριν ξεκινήσεις, αυτά μπορούν να δουν οι φίλοι:'],
  hbC1: ['Only friends you accepted see your profile: username, photo, best lifts, total weight lifted, ranks, streak, and how many workouts and achievements you have.', 'Μόνο οι φίλοι που αποδέχτηκες βλέπουν το προφίλ σου: όνομα χρήστη, φωτογραφία, καλύτερα κιλά, συνολικά κιλά, βαθμίδες, σερί και πόσες προπονήσεις και επιτεύγματα έχεις.'],
  hbC2: ['A finished workout is seen only if you post it, with the photo and words you add.', 'Μια προπόνηση που τελείωσες φαίνεται μόνο αν την ανεβάσεις, με τη φωτογραφία και τα λόγια που προσθέτεις.'],
  hbC3: ['While you train, friends see that you train, with the exercise, set and weight you are on, and can send you short messages. You can turn this off in Settings › Account.', 'Όσο προπονείσαι, οι φίλοι βλέπουν ότι προπονείσαι, με την άσκηση, το σετ και τα κιλά που κάνεις, και μπορούν να σου στείλουν μικρά μηνύματα. Το κλείνεις στις Ρυθμίσεις › Λογαριασμός.'],
  hbC4: ['Your food, body weight and notes are never shown to friends.', 'Το φαγητό, το σωματικό βάρος και οι σημειώσεις σου δεν φαίνονται ποτέ στους φίλους.'],
  hbC5: ['All this is kept on the app’s server. The app’s owner can look at a post, comment or person that somebody reports, and remove it.', 'Όλα αυτά κρατιούνται στον διακομιστή της εφαρμογής. Ο ιδιοκτήτης της εφαρμογής μπορεί να δει ανάρτηση, σχόλιο ή άτομο που κάποιος αναφέρει, και να τα αφαιρέσει.'],
  hbC6: ['You can leave at any time in Settings › Account. Then your posts, photos, comments and friends are deleted from the server.', 'Μπορείς να αποχωρήσεις όποτε θέλεις από τις Ρυθμίσεις › Λογαριασμός. Τότε οι αναρτήσεις, οι φωτογραφίες, τα σχόλια και οι φίλοι σου διαγράφονται από τον διακομιστή.'],
  hbC7: ['The Social Hub with friends is only for people of 16 or older.', 'Το Κοινωνικό Κέντρο με φίλους είναι μόνο για άτομα 16 ετών και άνω.'],
  hbNameT: ['Your Username', 'Όνομα Χρήστη'], hbNameS: ['Friends see this name, not your Google name.', 'Οι φίλοι βλέπουν αυτό το όνομα, όχι το όνομά σου στη Google.'], hbNameOk: ['Looks good', 'Είναι εντάξει'], hbNameRule: ['3 to 20 letters, numbers, dots or _', '3 έως 20 γράμματα, αριθμοί, τελείες ή _'],
  hbHidT: ['You Also Get A Hidden Code', 'Παίρνεις Και Κρυφό Κωδικό'], hbHidS: ['Only someone who has your code can add you.', 'Μόνο όποιος έχει τον κωδικό σου μπορεί να σε προσθέσει.'], hbNamed: ['Username changed', 'Το όνομα χρήστη άλλαξε'],
  hbSet: ['Friends find you as {n}', 'Οι φίλοι σε βρίσκουν ως {n}'], hbRename: ['Change Username', 'Αλλαγή Ονόματος Χρήστη'], hbQuiet: ['Hide That I Train', 'Απόκρυψη Ότι Προπονούμαι'], hbLoud: ['Show That I Train', 'Εμφάνιση Ότι Προπονούμαι'],
  hbQuietOn: ['Friends no longer see when you train', 'Οι φίλοι δεν βλέπουν πια πότε προπονείσαι'], hbQuietOff: ['Friends see when you train', 'Οι φίλοι βλέπουν πότε προπονείσαι'],
  hbLeave: ['Leave The Social Hub', 'Αποχώρηση Από Το Κέντρο'], hbLeaveAsk: ['Leave the Social Hub? Your posts, photos, comments and friends are deleted for good. Your workouts stay on this phone.', 'Αποχώρηση από το Κοινωνικό Κέντρο; Οι αναρτήσεις, οι φωτογραφίες, τα σχόλια και οι φίλοι σου διαγράφονται οριστικά. Οι προπονήσεις σου μένουν σε αυτό το κινητό.'], hbLeft: ['You left the Social Hub', 'Αποχώρησες από το Κοινωνικό Κέντρο'],
  hbAdd: ['Add', 'Προσθήκη'], hbAddT: ['Add Friends', 'Προσθήκη Φίλων'], hbReady: ['You are in! Now add your first friend.', 'Είσαι μέσα! Τώρα πρόσθεσε τον πρώτο σου φίλο.'], hbYourCode: ['Your username and hidden code', 'Το όνομα χρήστη και ο κρυφός κωδικός σου'], hbCopy: ['Copy', 'Αντιγραφή'], hbCopied: ['Copied. Send it to a friend.', 'Αντιγράφηκε. Στείλε το σε έναν φίλο.'], hbMyCode: ['My Code', 'Ο Κωδικός Μου'],
  hbWith: ['Add With Username And Code', 'Προσθήκη Με Όνομα Και Κωδικό'], hbUser: ['Username', 'Όνομα χρήστη'], hbCodeL: ['Code', 'Κωδικός'], hbBothS: ['You need both: the username and the 5 letters or numbers after the #.', 'Χρειάζονται και τα δύο: το όνομα χρήστη και τα 5 γράμματα ή αριθμοί μετά το #.'], hbBoth: ['Fill in the username and the code', 'Συμπλήρωσε το όνομα χρήστη και τον κωδικό'], hbFind: ['Find Friend', 'Εύρεση Φίλου'],
  hbScan: ['Scan Their QR Code', 'Σάρωση Του QR Τους'], hbScanS: ['Point the camera at your friend’s QR code.', 'Στρέψε την κάμερα στον κωδικό QR του φίλου σου.'], hbNotCode: ['This is not a friend code', 'Αυτός δεν είναι κωδικός φίλου'], hbFirst: ['Join the Social Hub first, then add friends', 'Μπες πρώτα στο Κοινωνικό Κέντρο και μετά πρόσθεσε φίλους'],
  hbAsks: ['Requests', 'Αιτήματα'], hbSent: ['Requests Sent', 'Αιτήματα Που Έστειλες'], hbBlocked: ['Blocked', 'Αποκλεισμένοι'], hbSee: ['See', 'Προβολή'], hbTakeBack: ['Take Back', 'Ανάκληση'], hbUnblock: ['Unblock', 'Άρση Αποκλεισμού'],
  hbAskT: ['Friend Request', 'Αίτημα Φιλίας'], hbAskQ: ['{n} wants to be your friend', 'Αίτημα φιλίας: {n}'], hbAskS: ['Friends see each other’s posts and ranks, and when you train.', 'Οι φίλοι βλέπουν ο ένας τις αναρτήσεις και τις βαθμίδες του άλλου, και πότε προπονείστε.'], hbAccept: ['Accept', 'Αποδοχή'], hbDecline: ['Decline', 'Απόρριψη'],
  hbAddOne: ['Add Friend', 'Προσθήκη Φίλου'], hbAddQ: ['Add {n}?', 'Προσθήκη: {n};'], hbAddS: ['They get a request and have to accept it.', 'Θα λάβει αίτημα και πρέπει να το αποδεχτεί.'], hbAlready: ['{n} is already your friend', '{n}: είστε ήδη φίλοι'], hbAskedAl: ['You already sent {n} a request', '{n}: έχεις ήδη στείλει αίτημα'], hbAsked: ['Request sent to {n}', '{n}: το αίτημα στάλθηκε'], hbNowF: ['You and {n} are friends now', '{n}: είστε πλέον φίλοι'],
  hbLoading: ['Loading…', 'Φόρτωση…'], hbNoLoad: ['The Feed Did Not Load', 'Η Ροή Δεν Φόρτωσε'], hbAgain: ['Try Again', 'Δοκίμασε Ξανά'], hbNoFriends: ['No Friends Yet', 'Κανένας Φίλος Ακόμα'], hbNoFriendsS: ['Add a friend and their finished workouts show up here.', 'Πρόσθεσε έναν φίλο και οι προπονήσεις που ανεβάζει θα εμφανίζονται εδώ.'],
  hbNoPosts: ['No Posts Yet', 'Καμία Ανάρτηση Ακόμα'], hbNoPostsS: ['Finish a workout and tap Post Workout. It shows up here for you and your friends.', 'Τελείωσε μια προπόνηση και πάτησε Ανάρτηση Προπόνησης. Θα εμφανιστεί εδώ, σε εσένα και τους φίλους σου.'], hbOlder: ['Show Older Posts', 'Παλαιότερες Αναρτήσεις'],
  hbNow: ['Now', 'Τώρα'], hbMin: ['{n} min ago', 'Πριν {n} λεπτά'], hbHour: ['{n} h ago', 'Πριν {n} ώρες'], hbDay: ['{n} d ago', 'Πριν {n} ημέρες'], hbPlanTag: ['Workout plan', 'Πλάνο προπόνησης'],
  hbMapL: ['The muscles this workout trains', 'Οι μύες που γυμνάζει αυτή η προπόνηση'], hbMoreEx: ['+{n} more', '+{n} ακόμα'], hbRecord: ['New Record', 'Νέο Ρεκόρ'], hbRecords: ['{n} New Records', '{n} Νέα Ρεκόρ'], hbSave: ['Save Plan', 'Αποθήκευση'], hbWorkout: ['Workout', 'Προπόνηση'],
  hbBump: ['Fist bump', 'Γροθιά'], hbBumps: ['Fist Bumps', 'Γροθιές'], hbBump1: ['{n} fist bump', '{n} γροθιά'], hbBumpNn: ['{n} fist bumps', '{n} γροθιές'], hbBy: ['Bumped by {n}', 'Γροθιά από: {n}'], hbBy2: ['Bumped by {n} and {m} more', 'Γροθιά από: {n} και {m} ακόμα'], hbBumpN: ['Fist Bump {n}', 'Γροθιά: {n}'], hbBumped: ['Bumped', 'Στάλθηκε'],
  hbComments: ['Comments', 'Σχόλια'], hbAllC: ['View all {n} comments', 'Προβολή και των {n} σχολίων'], hbNoC: ['No comments yet. Say something nice.', 'Κανένα σχόλιο ακόμα. Γράψε κάτι όμορφο.'], hbCYour: ['Comment on your workout', 'Σχολίασε την προπόνησή σου'], hbCFor: ['Comment for {n}', 'Σχόλιο για: {n}'], hbSend: ['Send', 'Αποστολή'],
  hbK1: ['Strong!', 'Δυνατά!'], hbK2: ['Nice work', 'Ωραία δουλειά'], hbK3: ['Big numbers', 'Μεγάλα νούμερα'], hbK4: ['Saving this one', 'Αυτή την κρατάω'],
  hbOptions: ['Options', 'Επιλογές'], hbDelPost: ['Delete Post', 'Διαγραφή Ανάρτησης'], hbDelAsk: ['Delete this post? Its photo, fist bumps and comments go too. The workout stays in your history.', 'Διαγραφή αυτής της ανάρτησης; Φεύγουν και η φωτογραφία, οι γροθιές και τα σχόλια. Η προπόνηση μένει στο ιστορικό σου.'], hbDelDone: ['Post deleted', 'Η ανάρτηση διαγράφηκε'], hbHide: ['Hide This Post', 'Απόκρυψη Ανάρτησης'], hbHidden: ['Post hidden', 'Η ανάρτηση κρύφτηκε'],
  hbMute: ['Mute {n}', 'Σίγαση: {n}'], hbUnmute: ['Unmute {n}', 'Άρση Σίγασης: {n}'], hbMuteDone: ['{n} is muted. You stay friends.', '{n}: σε σίγαση. Μένετε φίλοι.'], hbUnmuteDone: ['{n} is no longer muted', '{n}: η σίγαση τελείωσε'],
  hbReport: ['Report', 'Αναφορά'], hbRepAsk: ['Report this post? The app’s owner looks at it. Your friend is not told who reported it.', 'Αναφορά αυτής της ανάρτησης; Θα τη δει ο ιδιοκτήτης της εφαρμογής. Ο φίλος σου δεν μαθαίνει ποιος έκανε την αναφορά.'], hbRepAskC: ['Report this comment? The app’s owner looks at it.', 'Αναφορά αυτού του σχολίου; Θα το δει ο ιδιοκτήτης της εφαρμογής.'], hbRepDone: ['Reported. Thank you.', 'Η αναφορά στάλθηκε. Ευχαριστούμε.'],
  hbRemove: ['Remove {n}', 'Αφαίρεση: {n}'], hbRemoveB: ['Remove', 'Αφαίρεση'], hbRemoveAsk: ['Remove {n} from your friends? You no longer see each other’s posts.', '{n}: αφαίρεση από τους φίλους; Δεν θα βλέπετε πια ο ένας τις αναρτήσεις του άλλου.'], hbRemoveDone: ['{n} was removed', '{n}: αφαιρέθηκε'],
  hbBlock: ['Block {n}', 'Αποκλεισμός: {n}'], hbBlockB: ['Block', 'Αποκλεισμός'], hbBlockAsk: ['Block {n}? You stop being friends, and they can no longer find you or ask again.', 'Αποκλεισμός: {n}; Δεν θα είστε πια φίλοι και δεν θα μπορεί να σε βρει ή να ξαναστείλει αίτημα.'], hbBlockDone: ['{n} is blocked', '{n}: αποκλείστηκε'],
  hbTraining: ['Training', 'Τώρα'], hbNowT: ['Training Now', 'Προπονείται Τώρα'], hbSetOf: ['{n}, set {a} of {b}', '{n}, σετ {a} από {b}'], hbSetN: ['Set {a} of {b}', 'Σετ {a} από {b}'], hbTrainMin: ['Training, {n} min', 'Προπονείται, {n} λεπτά'], hbDone: ['Not training now', 'Δεν προπονείται τώρα'], hbDoneS: ['{n} has finished.', '{n}: η προπόνηση τελείωσε.'],
  hbMsg: ['Message', 'Μήνυμα'], hbMsgTo: ['Message to {n}', 'Μήνυμα προς: {n}'], hbQ1: ['Is that all you lift?', 'Τόσα σηκώνεις μόνο;'], hbQ2: ['One more rep!', 'Άλλη μία!'], hbQ3: ['Stop resting!', 'Φτάνει η ξεκούραση!'], hbQ4: ['Go, go, go!', 'Πάμε, πάμε!'], hbOnScreen: ['Sent to {n}’s workout screen', '{n}: στάλθηκε στην οθόνη προπόνησης'], hbBumpBack: ['Fist bump back!', 'Γροθιά πίσω!'],
  hbWorkouts: ['Workouts', 'Προπονήσεις'], hbFriends: ['Friends', 'Φίλοι'], hbBest: ['Best Streak', 'Καλύτερο Σερί'], hbStreak: ['Streak', 'Σερί'], hbToday: ['Trained today', 'Προπόνηση σήμερα'], hbYours: ['Your Posts', 'Οι Αναρτήσεις Σου'], hbYoursNone: ['Finish a workout and post it. Your posts are kept here.', 'Τελείωσε μια προπόνηση και ανέβασέ την. Οι αναρτήσεις σου μένουν εδώ.'], hbTheirsNone: ['No posts yet', 'Καμία ανάρτηση ακόμα'],
  hbCompare: ['Compare', 'Σύγκριση'], hbAhead: ['{n} ahead', '{n} μπροστά'], hbSame: ['{n} the same', '{n} ίδια'], hbNoRank: ['No rank yet', 'Χωρίς βαθμίδα'], hbTo: ['to {r}', 'για {r}'], hbBoardAdd: ['Add friends to see them on the board.', 'Πρόσθεσε φίλους για να τους δεις στην κατάταξη.'], hbBoardIn: ['Join in the Feed tab to see friends here.', 'Μπες από την καρτέλα Ροή για να δεις φίλους εδώ.'],
  hbPost: ['Post Workout', 'Ανάρτηση Προπόνησης'], hbPriv: ['Done keeps it private.', 'Με το Τέλος μένει ιδιωτική.'], hbPosted: ['Posted for your friends', 'Αναρτήθηκε για τους φίλους σου'], hbPostT: ['Your Post', 'Η Ανάρτησή Σου'], hbCapPh: ['Say something (optional)', 'Γράψε κάτι (προαιρετικά)'], hbOnly: ['Only your friends see it.', 'Τη βλέπουν μόνο οι φίλοι σου.'], hbShoot: ['Take Photo', 'Λήψη Φωτογραφίας'], hbShotAgain: ['Take Again', 'Νέα Λήψη'], hbNoShot: ['Remove Photo', 'Αφαίρεση Φωτογραφίας'], hbSending: ['Posting…', 'Ανάρτηση…'], hbPostDone: ['Posted', 'Αναρτήθηκε'],
  hbShS: ['Your friends see the exercises and can save the plan.', 'Οι φίλοι σου βλέπουν τις ασκήσεις και μπορούν να αποθηκεύσουν το πλάνο.'], hbShNone: ['Save a workout in Gym Buddy first, then share it here.', 'Αποθήκευσε πρώτα μια προπόνηση στο Gym Buddy και μετά μοιράσου την εδώ.'], hbShOne: ['Share {n}', 'Κοινοποίηση: {n}'],
  hbKeepQ: ['Keep {n}?', 'Να μείνει; {n}'], hbKeepS: ['A plan from {n}', 'Πλάνο από: {n}'], hbPlanNo: ['Delete Plan', 'Διαγραφή'], hbPlanYes: ['Keep Plan', 'Διατήρηση'], hbKept: ['{n} stays in your workouts', '{n}: μένει στις προπονήσεις σου'],
  hbShotQ: ['Last exercise. Photo for your post?', 'Τελευταία άσκηση. Φωτογραφία για την ανάρτηση;'], hbNotNow: ['Not Now', 'Όχι Τώρα'], hbShotOk: ['Got it. Now finish strong.', 'Έτοιμη. Τώρα τελείωσε δυνατά.'],
  srv_hub_off: ['The Social Hub with friends is closed for now.', 'Το Κοινωνικό Κέντρο με φίλους είναι κλειστό για τώρα.'], srv_hub_join: ['Join the Social Hub first.', 'Μπες πρώτα στο Κοινωνικό Κέντρο.'], srv_hub_name: ['Use 3 to 20 letters, numbers, dots or _ for the username.', 'Για το όνομα χρήστη: 3 έως 20 γράμματα, αριθμοί, τελείες ή _.'], srv_hub_nobody: ['Nobody has this username with this code. Check both.', 'Κανείς δεν έχει αυτό το όνομα με αυτόν τον κωδικό. Έλεγξε και τα δύο.'], srv_hub_self: ['That is your own code.', 'Αυτός είναι ο δικός σου κωδικός.'],
  srv_hub_many: ['There are too many friends or open requests.', 'Υπάρχουν πάρα πολλοί φίλοι ή ανοιχτά αιτήματα.'], srv_hub_gone: ['This is not there any more.', 'Αυτό δεν υπάρχει πια.'], srv_hub_day: ['That was a lot for one day. Try again tomorrow.', 'Ήταν πολλά για μία ημέρα. Δοκίμασε ξανά αύριο.'], srv_hub_not_live: ['Your friend has finished training.', 'Ο φίλος σου τελείωσε την προπόνηση.'], srv_bad_value: ['The server could not use this. Check it and try again.', 'Ο διακομιστής δεν μπόρεσε να το δεχτεί. Έλεγξέ το και δοκίμασε ξανά.'] });
