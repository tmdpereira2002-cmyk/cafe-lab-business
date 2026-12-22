# Café Lab Business: notes for working on this repo

A static PWA (no framework, no build step except `cloud.js`). Files: `index.html` (markup, styles, CSP),
`app.js` (the whole app), `app-extras.js` (dialog fallback, offline bar, erase-device, start-up rescue),
`milk.js`, `ui-kit.js`, `config.js` (public Firebase config), `cloud.js` (built from `src/cloud.js`),
`sw.js` (service worker), `firestore.rules`, `tests/`. Texts are in English, Dutch and Portuguese: keep all three.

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
- **No inline scripts or handlers.** No `<script>` blocks, `onclick="…"`, `javascript:` URLs, `eval` or
  `new Function`. The CSP is `script-src 'self'`; wire events in JS.
- **New network hosts** go in the CSP `connect-src` in `index.html` (the test server adds the emulator ports).
- **Service worker:** add every new file the app needs offline to `SHELL` in `sw.js`, and **bump `VERSION`
  in `sw.js` on every release**.
- **Rules changes need tests.** Add cases to `tests/rules.test.js` and run `npm test` (emulator only).
  `firestore.rules` is shared with the Café Lab home app and must stay identical in both repos; the
  consumer section is copied verbatim. The owner deploys rules from their own machine (see README).
- **`cloud.js` is generated:** edit `src/cloud.js`, run `npm run build`, commit both.
- **No personal data or secrets** in code, tests, fixtures or commits. Use `example.com` addresses and the
  emulator project `demo-cafelab-biz`. The Firebase web config in `config.js` is public by design.
- **Staff logins use `staffDomain`** (`config.js`, default `staff.cafelab.invalid`): staff e-mails are
  `<username>@staffDomain`, never real addresses. Staff can't reset passwords by e-mail; the manager removes
  the login and makes a new one. Never send mail to staff or team addresses.
- **Same origin as the home app** (`/cafe-lab/`): localStorage and IndexedDB are shared. Use this app's
  prefixes (`clb…`, `cafeWork…`, Firebase app name `clb`) and only ever erase this app's keys.
- **Deleting and erasing:** await every step (terminate Firestore before deleting its databases), and
  reload only at the end.
- **Never test against the live project or site.** Tests use the local emulators only.
- **Payments (Mollie) run only in `functions/`** (Cloud Functions, admin access). The app never sees the Mollie
  key and can't write `bizBilling`; the webhook trusts only what it fetches from Mollie. Keys other than
  `test_…` are refused unless the owner sets `MOLLIE_ALLOW_LIVE=yes`. Plan prices live in `functions/billing.js`
  and `BILLING_PLANS` in `app.js` (a test checks they match). Never take a live payment from a session.

## Commands

- `npm run build`: rebuild `cloud.js` from `src/cloud.js`.
- `npm test`: Firestore rules tests (starts the Firestore emulator).
- `npm run e2e`: end-to-end test in Chromium and WebKit (starts the Auth and Firestore emulators).
- `npm run test:xss`, `npm run test:chaos`, `npm run test:sw`, `npm run test:worklog`: HTML-injection fuzz,
  damaged-data test, service-worker test, work-log merge and café size limits (offline, no emulators).
- `npm run test:billing`: Mollie subscription logic against a fake Mollie, and the subscription panel (offline). `E2E_BROWSER=webkit` runs them in Safari's engine.
- Emulator ports (firebase.json): Firestore 8181, Auth 9199, hub 4410, logging 4510, UI off.
