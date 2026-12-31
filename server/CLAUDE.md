# server/ — for the next Claude session

Read `README.md` here first: what it is, the owner's nine steps, addresses, rules. Speak plain words with Petros, who is no programmer.

- **Test**: `npm ci && npm test` here (about 50 s), and from the top folder `node tools/copy-fuzz.js` (after any change to the online copy or `store.js`; `--seed N` repeats one run and says what happened), `node tools/copy-e2e.js`, `social-e2e.js`, `account-e2e.js`, `control-e2e.js`. No account and no internet needed.
- **Never** ask for keys, tokens or passwords in chat, and never write one into a file: the repository is public. They live in GitHub › Settings › Secrets, and you cannot read them.
- **Going online** is always Petros pressing Actions › server-deploy, from `main`. You cannot deploy.
- **Tables**: a file in `migrations/` that was deployed is never edited; add `0002_….sql`. Only add, never drop or rename: server-undo puts the older program on the newer tables. Until the first deploy `0001_init.sql` may still change. Has it been deployed? `SERVER_URL` in `js/data/config.js` is set, or ask.
- **What people agreed to** has a number in two places each: `AI_TEXT` / `CONSENT` and `COPY_TEXT` / `COPY` (js/platform/server.js, src/accounts.js), and `HUB_TEXT` / `HUB` (js/platform/server.js, src/social.js). Raise both when the meaning of the text changes; everybody is asked again. `privacy.html` must say the same, in both languages, with a new date.
- **Free plan**: every extra write or read per request counts for 100,000 writes a day and 10 ms of work. The tests measure the writes of the online copy.

## Connecting the app (after Petros's step 9)
1. `node server/tools/connect.mjs <address> "<name>" "<contact>"` asks the real server and Google, then writes `SERVER_URL` and `PRIVACY`. It needs the network to reach `*.workers.dev` and `accounts.google.com`; if this session may not, ask Petros to allow the address, or edit the two lines by hand once the deploy's Summary says that everything works.
2. `node tools/check.js --boot --strict`, then a pull request; merging it is what opens sign-in for everybody. VERSION and CACHE need no change: `config.js` is always asked for fresh.
3. Ask Petros to try on their own phone, in this order: sign in, yes to the online copy, Settings › Account says "Everything is online", ask a coach something with the shared AI, sign in on a second phone, join the Social Hub on both and add each other.
4. Never tried for real before that day: Google sign-in from an iPhone Home Screen app, a message to a real phone, a real Claude key.
Taking it off again: `node server/tools/connect.mjs --off`.
