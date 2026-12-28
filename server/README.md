# Food Track server

Accounts, sync, the shared AI key and the control room for Food Track · Gym Buddy. Runs on Cloudflare's **free** plan (Workers + the D1 database).
The app uses it for **Sign In With Google** and the **shared AI** as soon as the server's address is in `js/data/config.js` (`SERVER_URL`). While that is empty, nobody sees anything of it. Copying food and workouts to the server is built here but not in the app yet.

## For Petros: put it online (once, about 15 minutes)
1. Make a free account at dash.cloudflare.com. No card is needed. Do not choose "Workers Paid".
2. Open **Workers & Pages** once and pick a name for your address (`….workers.dev`).
3. Copy your **Account ID** (shown on that page). Then My Profile › **API Tokens** › Create Token › template **Edit Cloudflare Workers**; add the permission **Account · D1 · Edit**; create it and copy the token.
4. GitHub › Food-Tracker › Settings › Secrets and variables › Actions › **New repository secret**, four times: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CONTROL_KEY` (a password you make up for the control room, 20 letters or more) and `ANTHROPIC_API_KEY` (the shared AI key, see below; can come later). Never paste a key or token in a chat or a file: this repository is public.
5. GitHub › Actions › **server-deploy** › Run workflow. The last lines show the server's address. Open it with `/v1/health` behind it: `{"ok":true}` means it works. Your control room is the same address with `/control/` behind it.

### Then sign-in with Google (free, about 10 minutes)
6. Open console.cloud.google.com, make a project, then **Google Auth Platform** › Get started: the app's name, your email, audience **External**. Ask for nothing extra: the app only uses the name. Under Audience press **Publish app**, otherwise only people you list there can sign in.
7. **Clients** › Create client › **Web application**. Authorised redirect URI, exactly, with the slash at the end: `https://petrosvertz.github.io/Food-Tracker/`. Copy the **Client ID** (it is not secret; the client secret is not needed).
8. GitHub, same page as step 4, tab **Variables** › New repository variable `GOOGLE_CLIENT_IDS` with that id. Run server-deploy again.
9. Tell Claude the server's address, to put it in the app (`SERVER_URL` in `js/data/config.js`). Try it on your own phone first: until then everything in the app stays as it was.

## The shared AI key (this part costs money)
Make the key at platform.claude.com. Load a small amount of prepaid credit and leave automatic reload **off**: then the bill can never be more than what you loaded, whatever happens here.
The server's own limits, changed in the control room at any time: 50 requests a day and $0.50 a month per person, **$5 a month for everybody together**. At a limit the AI says no; the rest of the app goes on. Requests already running when a limit is reached still finish, so the total can end a few cents over.
Costs are worked out from the prices in `src/ai.js` (checked 28 Dec 2026). The real bill is the one at platform.claude.com.
Only the models listed there can be used; web search is not included.

## The control room (`/control/`)
One private page for the server and its people. To look around without a server: open `/control/?demo` (made-up people, nothing is saved).

| Page | What you see and can do |
|---|---|
| **Overview** | what needs your attention, with a button that fixes it; cost and a forecast for the month; active people; quick controls: AI on / pause for a while, smart models, new accounts, "ask me first", a message to everybody |
| **People** | search, filters (waiting for your OK, at a limit, blocked, quiet for a month), save as a file. One person: cost per day, active days, what they use the AI for, own limits, a fresh day or extra for this month, your private note, devices (sign out one or all), block, delete |
| **AI** | budget, cost, requests, speed, failures and stopped requests, by helper, model and day |
| **Activity** | who joined, limits reached, problems, every change you made (the newest 1,000) |
| **Server** | "Run a Check" (database, Claude, Google; free), today's free limits, app versions, busiest hours |
| **Settings** | limits for everybody, budget saver (from 80% of the budget everybody gets the fast model), new people, look, emergency |

It shows how much people use, never what they saved or asked. To change the password, change `CONTROL_KEY` in GitHub and run server-deploy again.
Counts are kept 400 days, traffic 100 days; a nightly job removes older ones.

## Why the rest stays free
| Free plan (checked 28 Dec 2026) | What happens at the limit |
|---|---|
| 100,000 requests a day | the server answers with errors until midnight UTC; the app keeps working on the phone |
| 500 MB database, 7 days of undo (Time Travel) | saving to the server stops; phones keep their data |
| 10 ms of work per request | big uploads are split: 500 records / 512 KB a time |

Our own brakes: 50 accounts (control room), and 20,000 changes / 20 MB per account per day. One server change writes about two database rows.
Not free: the shared AI key (above) and the app stores (Apple's yearly fee, Google's one-time fee).

## Ready for the Capacitor app
- **Sign-in**: website, iPhone and Android all get an ID token from Google or Apple and send it to the same address. List every platform's client id (`GOOGLE_CLIENT_IDS`, `APPLE_CLIENT_IDS`, commas between).
- **No cookies**: the app sends `Authorization: Bearer <token>`. In the native app the token belongs in the phone's secure storage.
- **Origins**: `capacitor://localhost` (iPhone) and `https://localhost` (Android) are allowed. If the Capacitor config changes its scheme or hostname, change `ALLOWED_ORIGINS`.
- **Old app versions** stay on phones for months: `/v1` never changes its meaning, and data from a newer app answers `update_app` to an older one.
- **Delete My Account** exists; the app stores ask for it inside the app.

## Addresses
The app may send `x-app: ios/0.9.1` (or web, android) so the control room can show versions. Every error is `{ "error": { "code": "…" } }`; the app turns the code into English or Greek.

| Address | What it does |
|---|---|
| `GET /v1/health` | is the server and its database up |
| `GET /v1/config` | what the app needs before sign-in: the website's Google client id (the first in `GOOGLE_CLIENT_IDS`), is the AI set up |
| `POST /v1/auth/signin` `{ provider: 'google' \| 'apple', idToken, nonce }` | → `{ token, expiresAt, isNew, user }` |
| `POST /v1/auth/signout` | signs this device out |
| `GET /v1/me` · `DELETE /v1/me` | account facts, how much of the AI is left, the owner's message · delete the account and everything in it |
| `POST /ai/v1/messages` · `GET /ai/v1/models` | the AI, in Claude's own format; the key is the person's sign-in token (`x-api-key`). In the app: `settings.aiBase.anthropic` = `<server>/ai` |
| `/control/api/…` | the control room's data (password) |
| `POST /v1/sync/push` `{ schema, changes: [{ name, key, at, value }] }` | save changes (`deleted: true` instead of `value` for a delete) |
| `GET /v1/sync/pull?since=0&schema=2` | → `{ changes, next, more }`; ask again with `since=next` while `more` |

`schema` = `Store.SCHEMA`; `name`, `key` and `at` = what `ft.sync.v1` already keeps (`upd` / `tomb`). The newer change of a record wins; a tie keeps what the server has.
Names are the ones Store marks as synced. Keys, chats and settings are refused. The test fails when the two lists differ.

## Privacy
Kept: a random account id, the provider's id for the person, their name from Google (so you know who is who in the control room), the days they used the app, app version and last use of each signed-in device, the synced records, and AI counts and cost per day, model and helper ("Gym Coach"). Not kept: email, address, request logs, and any AI question, answer or photo. AI requests go on to Anthropic to be answered. The database is created in the EU. This is health data: before other people sign in, the app needs a consent screen and a privacy page.

## Working on it
```bash
cd server && npm ci && npm test
```
The test runs the real server in Cloudflare's own engine with a pretend Google and a pretend Claude (nothing is paid). Never edit a file in `migrations/` that was deployed; add the next number.
