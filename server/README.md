# Food Track server

Accounts, the online copy of food and workouts, the shared AI key and the control room for Food Track · Gym Buddy. Runs on Cloudflare's **free** plan (Workers + the D1 database).
The app uses it for **Sign In With Google**, the **online copy** and the **shared AI** as soon as the server's address is in `js/data/config.js` (`SERVER_URL`). While that is empty, nobody sees anything of it.

## For Petros: the nine steps (once, at a computer, about 30 minutes)
**First**: the pull request with the server must be merged. The button of step 8 exists only after that.
Never paste a key, token or password in a chat or a file: this repository is public. They go into the boxes of step 7 and nowhere else. Keep a note open while you work: you collect five things for step 7.

**Cloudflare (free, no card)**
1. Make an account at dash.cloudflare.com. Do not choose "Workers Paid".
2. Open **Workers & Pages** once and pick a name for your address (`….workers.dev`). Everybody can see it, and it is hard to change later.
3. On the same page copy your **Account ID** (32 letters and numbers). Then the person icon › My Profile › **API Tokens** › Create Token › **Edit Cloudflare Workers** › Use template, and change three things:
   - Permissions › Add more: **Account · D1 · Edit**
   - Account Resources: **Include · your account**
   - Zone Resources: **Include · All zones** (you have none, that is fine)
   Continue to summary › Create Token. Copy the **token** now: it is shown only once.

**Google (free)**
4. At console.cloud.google.com make a project, then **Google Auth Platform** › Get started: the app's name, your email, audience **External**. Ask for nothing extra. Under **Audience** press **Publish app**, otherwise only people you list there can sign in.
5. **Clients** › Create client › **Web application**. Under Authorised redirect URIs, exactly, with the slash at the end: `https://petrosvertz.github.io/Food-Tracker/`. Copy the **Client ID** (it ends with `.apps.googleusercontent.com`). You do not need the client secret.

**Claude (this one costs money; you can leave it for later)**
6. At platform.claude.com load a small amount of credit, leave automatic reload **off**, and make an **API key**. More under "The shared AI key" below.

**GitHub**
7. Food-Tracker › Settings › Secrets and variables › Actions. Tab **Secrets** › New repository secret, four times: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `ANTHROPIC_API_KEY`, and `CONTROL_KEY`, a password you make up for the control room (20 letters or more; a whole sentence is good, Greek too). Tab **Variables** › New repository variable, once: `GOOGLE_CLIENT_IDS` with the Client ID.
8. Food-Tracker › Actions › **server-deploy** › Run workflow. It tries your settings first and stops with a plain sentence that names the step when one is wrong; you can run it as often as you like. At the end open the run and read its **Summary**: the server's address, the control room's address, and what works.

**Your phone, and Claude**
9. Open the control room on your phone. On an iPhone tap Share › **Add to Home Screen** and open it from there; in its Settings switch on **Tell Me on This Device**. Then tell Claude three things: the **server's address**, the **name** and the **contact address** for the privacy page (everybody can read them, so take an address you are happy to show). Claude connects the app; only then do people see anything of it.

### After that
- **People who use the app already** are asked once at the next start, in a window, to connect an account (again after 3 days and after 14 more, then never). After Google they read what the online copy is and say yes or no. Yes: what is on their phone goes online. It is also in Settings › Account.
- **New people wait for your OK** before they can use the shared AI ("Ask Me First"), so the first one to say yes to is you: control room › Overview.
- **server-watch** looks at the server every morning. When something is wrong, GitHub sends you an email. (GitHub stops such daily jobs when nothing in the repository changed for 60 days, and writes to you first; one tap turns it on again.)
- **server-undo** is the button for a bad day (Actions › server-undo › Run workflow): *program* = the server as it was before the last deploy, nothing saved is touched; *database* = everything saved as it was at a moment of the last 7 days. Phones with the online copy fill in what is newer by themselves, and what people deleted since then (accounts, online copies, a yes) is deleted again. Blocks, limits and settings you changed since then are gone: look at them afterwards.
- **server-deploy** again: whenever you changed something in step 7, or Claude says so.

## The shared AI key (this part costs money)
With prepaid credit and automatic reload **off** the bill can never be more than what you loaded, whatever happens here.
The server's own limits, changed in the control room at any time: 50 requests a day and $0.50 a month per person, **$1 a day and $5 a month for everybody together**. At a limit the AI says no; the rest of the app goes on.
Before a question goes to Claude, the most it can cost is set aside (`ai_holds`) and the real cost replaces it at the end. So many questions at once, a phone that hangs up or an account that is deleted meanwhile cannot get past a limit (one cent of play). "The most" is one token for each letter of the text, several times more than words really need; near a limit the server therefore asks Claude's own counter first (free). An answer that breaks in the middle counts with what was written until then. A question that failed through no fault of the person is given back. One person can have 5 questions running.
Costs are worked out from the prices in `src/ai.js` (checked 28 Dec 2026). The real bill is the one at platform.claude.com.
Only the models listed there can be used; web search is not included.

## The control room (`/control/`)
One private page for the server and its people. To look around without a server: open `/control/?demo` (made-up people, nothing is saved).

| Page | What you see and can do |
|---|---|
| **Overview** | what needs your attention, with a button that fixes it; cost and a forecast for the month; active people; what happened since your last visit; quick controls: AI on / pause for a while, smart models, new accounts, "ask me first", a message to everybody |
| **People** | search, filters (waiting for your OK, at a limit, blocked, quiet for a month), save as a file. One person: cost per day, active days, what they use the AI for, own limits, a fresh day or extra for this month, your private note, when they agreed to the shared AI, devices (sign out one or all), block, a copy of their data, delete |
| **AI** | budget, cost, requests, speed, failures and stopped requests, by helper, model and day |
| **Activity** | who joined, limits reached, problems, every change you made, with **Undo** (the newest 1,000 of each kind, so what people do never pushes your own changes out) |
| **Server** | "Run a Check" (database, Claude, Google; free), today's free limits, app versions, busiest hours |
| **Safety** | is everything locked (brakes, wrong passwords, the most a day can cost, the online copy, clean-up), whose data is here and for how long, let somebody in again who was blocked and then deleted their account, your list of rules to tick off, what to do when something happens |
| **Settings** | limits for everybody, per month and per day, budget saver (from 80% of the budget everybody gets the fast model), new people, the online copy, messages to your own phone, look, emergency |

It shows how much people use, never what they saved or asked. To change the password, change `CONTROL_KEY` in GitHub and run server-deploy again.
Counts are kept 400 days, traffic 100 days, accounts nobody uses 2 years; a nightly job (`src/tidy.js`) removes older ones.

## Why the rest stays free
| Free plan (checked 28 Dec 2026) | What happens at the limit |
|---|---|
| 100,000 requests a day | the server answers with errors until midnight UTC; the app keeps working on the phone |
| 100,000 rows written a day | signing in and the AI stop until midnight UTC; the app keeps working on the phone |
| 5,000,000 rows read a day | the same: nothing that needs the database works until midnight UTC; the app keeps working on the phone |
| 500 MB database, 7 days of undo (Time Travel) | saving to the server stops; phones keep their data |
| 10 ms of work per request | big uploads are split: 500 records / 512 KB a time |

Our own brakes: 50 accounts (control room). So many requests a minute from one internet address and from one person, checked before anything is read or written (`src/brakes.js`, numbers in `wrangler.jsonc`): they stop password guessing and keep a small flood from using up the day; they cannot stop a really big one.
The online copy: 10,000 changes / 20 MB a day and 8 MB in all per person, and 30,000 changes a day for everybody together (`syncDay`; each costs 2 of the 100,000 free writes, so 40,000 stay for sign-in and the AI). When a day is used up the rest is copied the next day. A year of careful logging is roughly 4,000 records, so about 7 people can bring a whole year on the same day.
What each action costs is measured by `npm test` (`test/cost-test.mjs`, with 50 people and a year of data) and has a ceiling there: opening the app reads about 5 rows and waits for the database once, a question to the AI about 70, the control room about 4,000 (90 days: 11,000). The control room refreshes itself every minute only while you use it, and rests after 10 minutes without a touch; a page left open all day would otherwise use up the day's reading for everybody.
Not free: the shared AI key (above) and the app stores (Apple's yearly fee, Google's one-time fee).

## Ready for the Capacitor app
- **Sign-in**: website, iPhone and Android all get an ID token from Google or Apple and send it to the same address. List every platform's client id (`GOOGLE_CLIENT_IDS`, `APPLE_CLIENT_IDS`, commas between).
- **No cookies**: the app sends `Authorization: Bearer <token>`. In the native app the token belongs in the phone's secure storage.
- **Origins**: `capacitor://localhost` (iPhone) and `https://localhost` (Android) are allowed. If the Capacitor config changes its scheme or hostname, change `ALLOWED_ORIGINS`.
- **Old app versions** stay on phones for months: `/v1` never changes its meaning, and data from a newer app answers `update_app` to an older one.
- **Delete My Account** exists; the app stores ask for it inside the app. A blocked person can use it too.
- **Sign in with Apple** must be in the iPhone app next to Google (App Store rule 4.8). The server can do it; the app cannot yet.

## Addresses
The app may send `x-app: ios/0.9.1` (or web, android) so the control room can show versions. Every error is `{ "error": { "code": "…" } }`; the app turns the code into English or Greek.

| Address | What it does |
|---|---|
| `GET /v1/health` | is the server and its database up |
| `GET /v1/config` | what the app needs before sign-in: the website's Google client id (the first in `GOOGLE_CLIENT_IDS`), is the AI set up, is the online copy open |
| `POST /v1/auth/signin` `{ provider: 'google' \| 'apple', idToken, nonce }` | → `{ token, expiresAt, isNew, user }` |
| `POST /v1/auth/signout` | signs this device out |
| `POST /v1/me/consent` `{ yes, adult, text }` | the yes (or no) to the shared AI and to which text; without it the AI answers `ai_consent` |
| `POST /v1/me/copy` `{ yes, adult, text }` | the yes (or no) to the online copy → `{ since }`; a no deletes the copy at once |
| `GET /v1/me/data` · `GET /v1/me/records?since=0` | a copy of everything kept about the person · every record of the online copy, page by page; both work for a blocked person too |
| `GET /v1/me/hub?list=posts\|comments\|fistBumps&after=` | the long lists of the Social Hub for that copy, page by page; also for a blocked person |
| `GET /v1/me` · `DELETE /v1/me` | account facts, how much of the AI is left, the owner's message · delete the account and everything in it |
| `POST /ai/v1/messages` · `GET /ai/v1/models` | the AI, in Claude's own format; the key is the person's sign-in token (`x-api-key`). In the app: `settings.aiBase.anthropic` = `<server>/ai` |
| `POST /v1/hub/join` `{ name, adult, text }` · `leave` · `name` · `card` | join the Social Hub, leave it (deletes everything there), another username, what friends see on the profile |
| `GET /v1/hub/friends` · `POST /v1/hub/find` · `ask` `{ name, code }` · `friend` `{ id, what }` | friends and requests · find by code · send a request · accept, remove, block, mute |
| `GET /v1/hub/feed` · `talk` · `photo` · `faces` | posts (10 a page) · comments and bumps of one · its photo · profile pictures |
| `POST /v1/hub/post` · `unpost` · `bump` · `comment` · `uncomment` · `report` | what they say |
| `POST /v1/hub/beat` `{ live?, got: [ids] }` · `ping` `{ id, text }` | "I train right now" and what is new for me, with `every` = seconds until the next time; `?people=<mark>` brings the friends along when their list is another one · a message to a friend who trains |
| `/control/api/…` | the control room's data (password) |
| `POST /v1/sync/push` `{ schema, changes: [{ name, key, at, value }] }` | save changes (`deleted: true` instead of `value` for a delete) |
| `GET /v1/sync/pull?since=0&schema=2` | → `{ changes, next, more }`; ask again with `since=next` while `more` |

`schema` = `Store.SCHEMA`; `name`, `key` and `at` = what `ft.sync.v1` already keeps (`upd` / `tomb`). The newer change of a record wins; a tie keeps what the server has.
Names are the ones Store marks as synced. Keys, chats and settings are refused. The test fails when the two lists differ.

**Messages to you** (`src/alerts.js`) use the browser's own way (Web Push): free, no account. They say what happened, never a name, and are locked for your device, so Apple or Google only pass them on. The same thing is said once an hour (somebody waits), every 6 hours (server problems) or every 12 to 24 hours (budget, key) at most. Signing out of the control room on a device stops them there; Settings can stop another device.
If the free day of the database is used up, the control room says so (it still opens when only the writing part is used up), the app says when it goes on, and your phone is told when that is still possible. Until the new day nobody can sign in or use the AI, so nothing more is spent.
Two windows or phones can be open at once: only what you really changed is sent, so an old page never turns back a newer change.

## Privacy
The page for everybody is `privacy.html` (English and Greek). What it promises is what the server does; change both together.
Kept: a random account id, the provider's id for the person, their name from Google (renewed at each sign-in), a name of your own for them if you type one (never shown to them in the app, but in the copy of their data), when they agreed to the shared AI and to the online copy, the online copy itself (food, workouts, body data; only with their yes), what they put into the Social Hub (only with their yes), the days they used the app, app version and last use of each signed-in device, your note about them, and AI counts and cost per day, model and helper ("Gym Coach"). Not kept: email, internet address, request logs, and any AI question, answer or photo. AI requests go on to Anthropic to be answered. The database is created in the EU.
After an account is deleted only a code without a name stays (table `gone`), and only if there was AI use this month (until the month ends) or a decision of yours such as a block or an own limit (12 months). Without it, deleting and signing in again would lift every limit. The list of events keeps the account's random number for 8 days, so that server-undo can delete it again.

## The rules
What the law, Google, Apple and Anthropic ask for, and where it is. This is not legal advice; let somebody who knows the law read the privacy page once.

| Rule | Where it is |
|---|---|
| Who is responsible, what is kept, why, how long (GDPR 13, Google sign-in, both stores) | `privacy.html`, linked from sign-in, the consent window, Account and Settings › About |
| A clear yes before health data goes to an AI, and proof of it (GDPR 7 and 9, App Store 5.1.2) | consent window; `users.agreed_at` / `agreed_to`. The text has a number: `AI_TEXT` (js/platform/server.js) = `CONSENT` (src/accounts.js). When the meaning changes, raise both: everybody is asked again |
| Take the yes back as easily as it was given | Account › Stop Using It, or Take Back My Yes while the phone uses another AI; without a connection it is told later, even after signing out |
| The same for the online copy, which keeps health data here (GDPR 6, 7, 8, 9, 13) | its own window and its own yes; `users.copy_at` / `copy_to`; 16 or older; Settings › Account › Turn Off deletes it at once |
| The same for the Social Hub, which shows workouts and photos to friends | its own window and its own yes; `hubs.agreed_at` / `agreed_to`; 16 or older; Settings › Account › Leave The Social Hub deletes it at once |
| What people write to each other can be reported, people blocked, and somebody acts on it (App Store 1.2, Google Play) | the three dots on every post and profile; the flag on a comment; control room › Activity |
| Only adults (Anthropic's rules for AI and minors) | the button says 18 or older; not offered when the profile says younger, and an earlier yes ends when that age is filled in |
| A copy of the data, deletion (GDPR 15, 17, 20, both stores) | Account › Get My Data, Delete Account, also for a blocked person, who can take back the yes too; both also on the person's page in the control room |
| Not longer than needed (GDPR 5) | `src/tidy.js`, numbers on the Safety page |
| People know that they talk with an AI, and that it is no doctor (EU AI Act 50, App Store 1.4.1) | the AI label and first line of every coach chat |
| Your own list (contracts, records, risks, 72 hours after a leak, …) | control room › Safety |

## The online copy
The app's side is `js/platform/online-copy.js` (its first lines explain it), the server's is `src/sync.js`. The phone stays the first place: nothing waits for the server, and the app works the same without it.
- **Who**: signed-in people of 16 or older who said yes in the app. The text has a number like the AI's: `COPY_TEXT` (js/platform/server.js) = `COPY` (src/accounts.js).
- **What**: the lists Store marks as synced (`Store.copy.names()` = `NAMES` in src/sync.js). Never settings, keys, chats, coach memories or a running workout.
- **Two phones**: the newer change of a record wins; two changed profiles are joined field by field; a delete is a change. A list that broke on a phone comes back from the server and is never taken for a delete.
- **Joining** a phone that has a history of its own to a copy that has one too: the longer history leads, the other fills in what is missing. What was on the phone is put aside first (Settings › Account › Save That File).
- **The switch** is in the control room (Settings › Online Copy, or Safety). Off: nothing new is copied, what is here stays.

## The Social Hub
The app's side is `js/social.js` (its first lines explain it), the server's is `src/social.js`. It comes online with the same nine steps; nothing extra to set up.
- **Who**: signed-in people of 16 or older who said yes in the app and picked a username. The text has a number: `HUB_TEXT` (js/platform/server.js) = `HUB` (src/social.js). A person is found only with username **and** hidden code (`name#CODE`, or the QR code).
- **What friends see**: profile (picture, best lifts, ranks, streak, counts), posts, comments, fist bumps, and who trains right now with the set they are on. Everything a phone sends is taken apart and built again (`clean…`): what is not on the list never gets in.
- **Limits** (`MAX` in src/social.js): 100 friends, 10 posts a day, the newest 200 posts and 12 photos per person, a photo of 240,000 letters (about 180 KB), 500 things a day (posts, bumps, comments, messages, requests; taking back, leaving and blocking always work). Of everybody together the newest 1,000 photos stay, at most about 240 MB of the 500 MB; the nightly clean-up takes the oldest.
- **How it stays free**: no line stays open. The app asks (`beat`) only while it is on the screen: every 30 seconds during a workout, every 45 seconds while the hub is open, every 4 minutes otherwise, less often without friends or without a connection. The numbers come from the server (`EVERY` in src/social.js), so they can be changed without a new version of the app. Each question is one trip to the database and about 10 rows; `test/cost-test.mjs` holds a ceiling for every action. So a message arrives a little later, and with the app closed only when it is opened again.
- **Reports** come to the control room's Activity and to your phone, with the words and the person. **Look** shows the post (with its photo) or the comment as it is now, and **Remove It** takes it away for everybody. Block the person on their own page. Everything else people post stays closed to you.
- **The switch** is in the control room (Settings › Social Hub). Off: nobody can open it, what is there stays.

## Working on it
```bash
cd server && npm ci && npm test
```
`npm test` runs the real server in Cloudflare's own engine with a pretend Google and a pretend Claude (nothing is paid), measures what every action costs, then does a dress rehearsal of the GitHub buttons server-deploy and server-undo with the real wrangler against a pretend Cloudflare. `node tools/copy-e2e.js` (from the top folder) runs the app on two pretend phones against the real server; `node tools/copy-fuzz.js` lets up to four pretend phones do thousands of random things to the online copy and compares everything at the end. Never edit a file in `migrations/` that was deployed; add the next number.
The GitHub jobs name their helpers by exact version (a long number), because the deploy holds the keys. To update one: take the number of the new release from its own page.
