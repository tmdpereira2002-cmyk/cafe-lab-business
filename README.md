# Café Lab Business

Café training and management app: boss and trainee menus, house drinks, calculators, cleaning routines, coffee knowledge and a commercial equipment guide. Works offline; install it from the browser.

Live: https://cafe-lab-business.web.app/

## Accounts

- **Manager:** signs up with their own e-mail and a password (at least 10 characters) and confirms the
  e-mail address before the café is made. Only the manager changes café content.
- **Staff:** the manager makes a personal login for each barista (username like `ana-k3f9x`, at least
  8 characters of password). Staff see everything they need, and log shots, routine ticks and tests in their
  own work log. Removing a login signs that person out on every phone and deletes the login.
- **Manager code:** on a phone or tablet that baristas use too, the manager can lock their part with a code of
  4 or 6 digits (Café setup, or the lock in the header). It locks after 5 minutes without use and when the app
  is closed. Per device; the manager's password takes a forgotten code off.
- **Your data** (account panel): download the café's data (manager) or your own (staff), delete the café and
  account or your own login (type the word and your password), and erase this device's copy.
- Legal pages: `privacy.html`, `terms.html`, `processing-agreement.html`, `contact.html`, `licenses.html`.

## Development

Needs Node 22 or newer (the Firebase packages ask for 24; 22 works), Java 25 or newer for the emulators (firebase-tools 16 needs it), and the
Playwright browsers for the browser tests (`npx playwright install chromium webkit`).

```sh
npm ci
npm run build        # rebuild cloud.js from src/cloud.js (commit both)
npm test             # Firestore rules tests (Firestore emulator)
npm run e2e          # end-to-end, Chromium and WebKit (Auth and Firestore emulators)
npm run test:xss     # HTML-injection fuzz of every screen
npm run test:chaos   # damaged stored and synced data must not stop the app
npm run test:plus    # hygiene record, allergens, coffees, timer, weekly card, example café
npm run test:sw      # service worker: offline, updates, slow network
```

`E2E_BROWSER=webkit` (or `chromium`) runs the browser tests in one engine. The tests use only the local
emulators (project `demo-cafelab-biz`; ports in `firebase.json`: Firestore 8181, Auth 9199, hub 4410,
logging 4510) and never the live project. See `CLAUDE.md` for the code conventions.

## Releasing

1. Bump `VERSION` in `sw.js` (and add new offline files to `SHELL`).
2. Run the tests above, then merge to `main`: that puts it online.

## Putting the app online

The app is on Firebase Hosting, project `cafe-lab-6fd23`, site `cafe-lab-business`: https://cafe-lab-business.web.app/. A merge to `main` puts it online by itself (`.github/workflows/deploy.yml`).

- **No key is stored at GitHub.** Google trusts runs of exactly these two repositories on branch `main` (Workload Identity Federation: pool `github`, provider `github`) and lets them act as `website-deploy@cafe-lab-6fd23.iam.gserviceaccount.com`, which can only publish websites.
- **By hand** (for example when GitHub's free minutes are used up): `npx firebase login`, `node scripts/build-www.mjs`, `npx firebase-tools deploy --only hosting --project cafe-lab-6fd23`.
- **Back to an older version:** Firebase console, Hosting, the site, Release history, the three dots, Roll back. Phones only take it when its `VERSION` differs from theirs, which it does.
- **Own domain later:** Firebase console, Hosting, the site, Add custom domain. Then follow "Web address" in the home app's `CLAUDE.md`.

## Firestore rules

`firestore.rules` is shared with the Café Lab home app and must be identical in both repos. Rules are
deployed by the owner, from their own machine, never from CI or a shared computer:

```sh
npx firebase login
npx firebase deploy --only firestore:rules --project <project id from config.js>
```

Deploy after the rules tests pass, and before (or together with) the app release that needs them.

## Shared with Café Lab

`theme.css`, `icons.js`, `library.js`, `lib/`, `milk.js`, `fonts.css` and `fonts/` are straight copies from the Café Lab repo: change them there and copy them over. `art.js` is the part of the Café Lab `art.js` that draws drinks, plus colours for matcha, chai, tea, syrup and filter. Everything that is only for this app's look lives in `biz.css`.
