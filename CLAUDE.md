# Café Lab Business: notes for working on this repo

A static PWA (no framework, no build step except `cloud.js`). Files: `index.html` (markup, styles, CSP),
`app.js` (the whole app), `app-extras.js` (dialog fallback, offline bar, erase-device, start-up rescue), `update.js` (updates),
`lock.js` (loaded before `app.js`: the manager's code), `cafe-plus.js` (loaded before `app.js`: hygiene record, allergens, extra coffees, shot timer, weekly card, example café),
`art.js` (drink pictures), `milk.js`, `ui-kit.js`, `config.js` (public Firebase config), `cloud.js` (built from `src/cloud.js`),
`sw.js` (service worker), `firestore.rules`, `tests/`. Texts are in English, Dutch, Portuguese and Italian: keep all four (see Languages).

## Languages

**Languages:** English, Portuguese and Dutch are written in the code; Italian is `lang/it.js` (English text -> Italian), fetched only by people who use it and looked up by `lang.js` (the same file in both repos; its first lines say how to add another language). Every new visible string needs EN, NL and PT in the code (`L()`/`T()`/`T3()`) and IT in `lang/it.js`. The terms, processing agreement, contact and licences pages are English and Dutch only. A changed English text needs its key in `lang/it.js` changed too. `npm run test:lang` walks through every screen in all four languages and fails on a text in the wrong language or without a translation. Short interface words must stay the same everywhere (Dutch *instellen* for dial in, Portuguese *proporção* for ratio, Italian *macinatura*, *estrazione*, *rapporto*).

## Security conventions

- **Escape everything with `esc()`.** Any value that is not a fixed string in the code (synced or stored data,
  names, usernames, anything typed, anything from the server) goes through `esc()` before it reaches
  `innerHTML` or an attribute. Only `L()`/`T()`/`T3()` texts written in the code may go in unescaped.
- **Lookups use `own(table, key)`**, never `table[key]`, when the key comes from data (so keys like
  `constructor` or `__proto__` can't reach the prototype).
- **Work logs:** merged shots are keyed by login and time (`byAt`), the daily log is bounded (`pruneLog`), and
  `docFields` keeps every café save under the rules' size limit. A refused save only signs someone out when
  `access()` confirms the login lost the café.
- **Stored or synced data never bricks the app.** New fields get a type check in `fixCafe()`/`fixState()`
  (and `parseRemote()` for server data). `npm run test:chaos` must still pass.
- **Manager code** (`lock.js`): a 4 or 6 digit code per device, never synced. Going to `S.role="boss"` from a tap goes through
  `askCode()`. While `S.role` is `trainee` and `lockGet()` is set, never show the manager's account, logins or exports.
- **Example café (`DEMO`)** never saves anything and never reaches an account. The hygiene record merges phones by time:
  add entries, never edit old ones, and keep `cleanHyg` giving the same result in any order.
- **No inline scripts or handlers.** No `<script>` blocks, `onclick="…"`, `javascript:` URLs, `eval` or
  `new Function`. The CSP is `script-src 'self'`; wire events in JS.
- **New network hosts** go in the CSP `connect-src` in `index.html` (the test server adds the emulator ports).
- **Service worker:** add every new file the app needs offline to `SHELL` in `sw.js`, and **bump `VERSION`
  in `sw.js` on every release**.
- **Updates** (`update.js`, the same file in both repos, first script on the page): the service worker saves a version as a whole and never mixes releases; `update.js` switches to it by itself when nothing is running, open or typed. **A change without a higher `VERSION` in `sw.js` never reaches a phone**: `npm run check:version` (GitHub runs it too) refuses that, also when two pull requests picked the same number. New timers or anything else an update may not interrupt go in `window.updateHooks.busy` (`app-extras.js`).
- **New icon artwork gets a new file name** (`icon-v2-…` to `icon-v3-…`) in `manifest.webmanifest`, `sw.js` and the pages.
  Chrome on Android compares the icon's address, not the picture, so a phone keeps the old home-screen icon otherwise.
- **Rules changes need tests.** Add cases to `tests/rules.test.js` and run `npm test` (emulator only).
  `firestore.rules` is shared with the Café Lab home app and must stay identical in both repos; the
  consumer section is copied verbatim. The owner deploys rules from their own machine (see README).
- **`cloud.js` is generated:** edit `src/cloud.js`, run `npm run build`, commit both.
- **No personal data or secrets** in code, tests, fixtures or commits. Use `example.com` addresses and the
  emulator project `demo-cafelab-biz`. The Firebase web config in `config.js` is public by design.
- **Staff logins use `staffDomain`** (`config.js`, default `staff.cafelab.invalid`): staff e-mails are
  `<username>@staffDomain`, never real addresses. Staff can't reset passwords by e-mail; the manager removes
  the login and makes a new one. Never send mail to staff or team addresses.
- **Own web address** (https://cafe-lab-business.web.app), apart from the home app since January 2027. At the old shared address people can still have data of both apps, so keep to the prefixes: use this app's
  prefixes (`clb…`, `cafeWork…`, Firebase app name `clb`) and only ever erase this app's keys.
- **Deleting and erasing:** await every step (terminate Firestore before deleting its databases), and
  reload only at the end.
- **Never test against the live project or site.** Tests use the local emulators only.

## Commands

- **GitHub runs the tests by itself** (`.github/workflows/tests.yml`): once, when a pull request is opened, in groups side by side, about 3 minutes, one result called `test`. **Free minutes:** the code is private, and GitHub gives 12 dollars of free machine time a month for both repos together (a normal machine costs $0.006 a minute, a Mac $0.062; one pull request with its merge costs about $0.16). When it is used up, tests and the deploy stop until the next month; nothing is ever charged. So: run the tests your change touches on your own machine first, open the pull request when it is finished, and don't expect a new run after another push. Another run: put the label `run-tests` on the pull request (take it off first if it is there), or re-run only the failed jobs. Dependabot's pull requests run only with that label. After a merge only the version check and the damaged-data test in the Safari engine run on `main`: check the `tests` run there and fix what fails first. A new test script must be added to a group in that file.
- **Going online** (`.github/workflows/deploy.yml`): every merge to `main` puts the app on Firebase Hosting (https://cafe-lab-business.web.app) in about a minute and checks that the new `VERSION` is there. Only files from `scripts/build-www.mjs` are published, so a new file for the app must be listed in `SHELL` (`sw.js`). Headers are in `firebase.json`. If the free minutes are used up, see README, "Putting the app online".
- **firestore.rules** must be the same in both repos: `npm run check:rules` compares them when both are cloned side by side (GitHub can't any more, because the code is private).
- `npm run build`: rebuild `cloud.js` from `src/cloud.js`.
- `npm test`: Firestore rules tests (starts the Firestore emulator).
- `npm run e2e`: end-to-end test in Chromium and WebKit (starts the Auth and Firestore emulators).
- `npm run test:plus`: hygiene record, allergens, extra coffees, timer, adding a barista, weekly card, example café (offline).
- `npm run test:xss`, `npm run test:chaos`, `npm run test:stress`, `npm run test:update`, `npm run test:worklog`: HTML-injection fuzz,
  damaged-data test, odd numbers and names, updates (whole, by themselves, never in the way), work-log merge and café size limits (offline, no emulators). `E2E_BROWSER=webkit` runs them in Safari's engine.
- `npm run test:keyboard`: what you type stays above the on-screen keyboard, in every field and window, on phones and tablets (`keyboard.js`, the same file in both repos). A new bar fixed to the bottom must be hidden there while the keyboard is open.
- Emulator ports (firebase.json): Firestore 8181, Auth 9199, hub 4410, logging 4510, UI off.
