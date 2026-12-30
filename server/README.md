# Food Track server

Accounts, sync, the shared AI key and the control room for Food Track · Gym Buddy. Runs on Cloudflare's **free** plan (Workers + the D1 database).
The app uses it for **Sign In With Google** and the **shared AI** as soon as the server's address is in `js/data/config.js` (`SERVER_URL`). While that is empty, nobody sees anything of it. Copying food and workouts to the server is built here but not in the app yet.

## For Petros: put it online (once, about 15 minutes)
1. Make a free account at dash.cloudflare.com. No card is needed. Do not choose "Workers Paid".
2. Open **Workers & Pages** once and pick a name for your address (`….workers.dev`).
3. Copy your **Account ID** (shown on that page). Then My Profile › **API Tokens** › Create Token › template **Edit Cloudflare Workers**; add the permission **Account · D1 · Edit**; create it and copy the token.
4. GitHub › Food-Tracker › Settings › Secrets and variables › Actions › **New repository secret**, four times: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CONTROL_KEY` (a password you make up for the control room, 20 letters or more, Greek ones too) and `ANTHROPIC_API_KEY` (the shared AI key, see below; can come later). Never paste a key or token in a chat or a file: this repository is public.
5. GitHub › Actions › **server-deploy** › Run workflow. It looks at your settings first and stops with a plain sentence when one is wrong. At the end it asks the real server whether it works; open the run and read its **Summary**: the address, the control room's address, and what is still to do.
   Then open the control room on your phone. On an iPhone tap Share › **Add to Home Screen** and open it from there. In its Settings switch on **Tell Me on This Device**: you get a message when somebody waits for your OK, the AI budget runs out, or something stops working.

### Then sign-in with Google (free, about 10 minutes)
6. Open console.cloud.google.com, make a project, then **Google Auth Platform** › Get started: the app's name, your email, audience **External**. Ask for nothing extra: the app only uses the name. Under Audience press **Publish app**, otherwise only people you list there can sign in.
7. **Clients** › Create client › **Web application**. Authorised redirect URI, exactly, with the slash at the end: `https://petrosvertz.github.io/Food-Tracker/`. Copy the **Client ID** (it is not secret; the client secret is not needed).
8. GitHub, same page as step 4, tab **Variables** › New repository variable `GOOGLE_CLIENT_IDS` with that id. Run server-deploy again.
9. Tell Claude the server's address, and the **name and contact address** for the privacy page (public, so take an address you are happy to show). They go into `js/data/config.js` (`SERVER_URL`, `PRIVACY`); `check.js` refuses the first without the second. Try it on your own phone first: until then everything in the app stays as it was.

## The shared AI key (this part costs money)
Make the key at platform.claude.com. Load a small amount of prepaid credit and leave automatic reload **off**: then the bill can never be more than what you loaded, whatever happens here.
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
| **Safety** | is everything locked (brakes, wrong passwords, the most a day can cost, sync, clean-up), whose data is here and for how long, let somebody in again who was blocked and then deleted their account, your list of rules to tick off, what to do when something happens |
| **Settings** | limits for everybody, per month and per day, budget saver (from 80% of the budget everybody gets the fast model), new people, messages to your own phone, look, emergency |

It shows how much people use, never what they saved or asked. To change the password, change `CONTROL_KEY` in GitHub and run server-deploy again.
Counts are kept 400 days, traffic 100 days, accounts nobody uses 2 years; a nightly job (`src/tidy.js`) removes older ones.

## Why the rest stays free
| Free plan (checked 28 Dec 2026) | What happens at the limit |
|---|---|
| 100,000 requests a day | the server answers with errors until midnight UTC; the app keeps working on the phone |
| 100,000 rows written a day | signing in and the AI stop until midnight UTC; the app keeps working on the phone |
| 500 MB database, 7 days of undo (Time Travel) | saving to the server stops; phones keep their data |
| 10 ms of work per request | big uploads are split: 500 records / 512 KB a time |

Our own brakes: 50 accounts (control room). So many requests a minute from one internet address and from one person, checked before anything is read or written (`src/brakes.js`, numbers in `wrangler.jsonc`): they stop password guessing and keep a small flood from using up the day; they cannot stop a really big one. Sync is **shut** (`syncOn`) until the app has it; then 20,000 changes / 20 MB a day and 8 MB in all per account.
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
| `GET /v1/config` | what the app needs before sign-in: the website's Google client id (the first in `GOOGLE_CLIENT_IDS`), is the AI set up |
| `POST /v1/auth/signin` `{ provider: 'google' \| 'apple', idToken, nonce }` | → `{ token, expiresAt, isNew, user }` |
| `POST /v1/auth/signout` | signs this device out |
| `POST /v1/me/consent` `{ yes, adult, text }` | the yes (or no) to the shared AI and to which text; without it the AI answers `ai_consent` |
| `GET /v1/me/data` | a copy of everything kept about the person, as a file |
| `GET /v1/me` · `DELETE /v1/me` | account facts, how much of the AI is left, the owner's message · delete the account and everything in it |
| `POST /ai/v1/messages` · `GET /ai/v1/models` | the AI, in Claude's own format; the key is the person's sign-in token (`x-api-key`). In the app: `settings.aiBase.anthropic` = `<server>/ai` |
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
Kept: a random account id, the provider's id for the person, their name from Google (renewed at each sign-in), a name of your own for them if you type one (never shown to them in the app, but in the copy of their data), when they agreed to the shared AI, the days they used the app, app version and last use of each signed-in device, your note about them, and AI counts and cost per day, model and helper ("Gym Coach"). Not kept: email, address, request logs, and any AI question, answer or photo. AI requests go on to Anthropic to be answered. The database is created in the EU.
After an account is deleted only a code without a name stays (table `gone`), and only if there was AI use this month (until the month ends) or a decision of yours such as a block or an own limit (12 months). Without it, deleting and signing in again would lift every limit.

## The rules
What the law, Google, Apple and Anthropic ask for, and where it is. This is not legal advice; let somebody who knows the law read the privacy page once.

| Rule | Where it is |
|---|---|
| Who is responsible, what is kept, why, how long (GDPR 13, Google sign-in, both stores) | `privacy.html`, linked from sign-in, the consent window, Account and Settings › About |
| A clear yes before health data goes to an AI, and proof of it (GDPR 7 and 9, App Store 5.1.2) | consent window; `users.agreed_at` / `agreed_to`. The text has a number: `AI_TEXT` (js/platform/server.js) = `CONSENT` (src/accounts.js). When the meaning changes, raise both: everybody is asked again |
| Take the yes back as easily as it was given | Account › Stop Using It, or Take Back My Yes while the phone uses another AI; without a connection it is told later, even after signing out |
| Only adults (Anthropic's rules for AI and minors) | the button says 18 or older; not offered when the profile says younger, and an earlier yes ends when that age is filled in |
| A copy of the data, deletion (GDPR 15, 17, 20, both stores) | Account › Get My Data, Delete Account, also for a blocked person, who can take back the yes too; both also on the person's page in the control room |
| Not longer than needed (GDPR 5) | `src/tidy.js`, numbers on the Safety page |
| People know that they talk with an AI, and that it is no doctor (EU AI Act 50, App Store 1.4.1) | the AI label and first line of every coach chat |
| Your own list (contracts, records, risks, 72 hours after a leak, …) | control room › Safety |

**Before sync opens**: it stores health data on the server, which is a new purpose. It needs its own yes, the records in Get My Data, a new part on the privacy page, and only then `syncOn`.

## Working on it
```bash
cd server && npm ci && npm test
```
The test runs the real server in Cloudflare's own engine with a pretend Google and a pretend Claude (nothing is paid). Never edit a file in `migrations/` that was deployed; add the next number.
The two GitHub jobs name their helpers by exact version (a long number), because the deploy holds the keys. To update one: take the number of the new release from its own page.
