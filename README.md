# Café Lab Business

Café training and management app: boss and trainee menus, house drinks, calculators, cleaning routines, coffee knowledge and a commercial equipment guide. Works offline; install it from the browser.

Live: https://tmdpereira2002-cmyk.github.io/cafe-lab-business/

## Accounts

- **Manager:** signs up with their own e-mail and a password (at least 10 characters) and confirms the
  e-mail address before the café is made. Only the manager changes café content.
- **Staff:** the manager makes a personal login for each barista (username like `ana-k3f9x`, at least
  8 characters of password). Staff see everything they need, and log shots, routine ticks and tests in their
  own work log. Removing a login signs that person out on every phone and deletes the login.
- **Your data** (account panel): download the café's data (manager) or your own (staff), delete the café and
  account or your own login (type the word and your password), and erase this device's copy.
- Legal pages: `privacy.html`, `terms.html`, `processing-agreement.html`, `contact.html`, `licenses.html`.

## Development

Needs Node 22 or newer (the Firebase packages ask for 24; 22 works), Java 11+ for the emulators, and the
Playwright browsers for the browser tests (`npx playwright install chromium webkit`).

```sh
npm ci
npm run build        # rebuild cloud.js from src/cloud.js (commit both)
npm test             # Firestore rules tests (Firestore emulator)
npm run e2e          # end-to-end, Chromium and WebKit (Auth and Firestore emulators)
npm run test:xss     # HTML-injection fuzz of every screen
npm run test:chaos   # damaged stored and synced data must not stop the app
npm run test:sw      # service worker: offline, updates, slow network
```

`E2E_BROWSER=webkit` (or `chromium`) runs the browser tests in one engine. The tests use only the local
emulators (project `demo-cafelab-biz`; ports in `firebase.json`: Firestore 8181, Auth 9199, hub 4410,
logging 4510) and never the live project. See `CLAUDE.md` for the code conventions.

## Releasing

1. Bump `VERSION` in `sw.js` (and add new offline files to `SHELL`).
2. Run the tests above, then push to `main`: GitHub Pages serves the site.

## Payments (Mollie subscriptions)

Cafés pay per month or year with [Mollie](https://www.mollie.com) (iDEAL, card, Bancontact; later payments by
SEPA direct debit or card). The code is in place and tested, **in test mode only**: no real money moves until
the owner deliberately switches to a live key.

- `functions/` holds three Cloud Functions (region `europe-west1`): `billingCheckout` (manager starts paying,
  returns Mollie's checkout page), `billingWebhook` (Mollie tells us a payment changed; we fetch it from Mollie
  with the secret key and never trust the posted data) and `billingCancel`. The logic is in `functions/billing.js`.
- The subscription is stored in `bizBilling/{cafe}`. Only the functions write it; the manager can read it.
- Plans (proposal, excl. VAT): Café €29/month or €290/year, Café Plus €49/month or €490/year, 30-day free trial
  with no card. Change them in `functions/billing.js` and `BILLING_PLANS` in `app.js` together.
- Nothing is locked when a trial ends yet: the panel only shows the status. Locking comes after the pilots.
- Changing plan starts the new plan when the paid period ends (no pro-rating). A café that is deleted has its
  subscription stopped first.

**Switch it on in test mode (owner, once):**

1. Make a Mollie account at mollie.com (free; test mode works before the company checks are done). In the
   Mollie dashboard: Developers → API keys → copy the **Test API key** (starts with `test_`).
2. The Firebase project must be on the **Blaze** (pay as you go) plan for Cloud Functions. Set a budget alert
   (for example €5) in Google Cloud → Billing → Budgets. Normal use stays inside the free tier.
3. On your own computer, in this folder:
   ```sh
   npm ci && (cd functions && npm ci)
   npx firebase login
   npx firebase functions:secrets:set MOLLIE_API_KEY --project <project id from config.js>   # paste the test_ key
   npx firebase deploy --only functions,firestore:rules --project <project id from config.js>
   ```
   When asked for `MOLLIE_ALLOW_LIVE`, answer `no`. `BILLING_VAT_PERCENT` is `21` (use `0` if you join the KOR).
   `BILLING_RETURN_URL` is the app's address followed by `?billing=done`.
4. In `config.js`, set `billing:{enabled:true,test:true,vat:21}`, bump `VERSION` in `sw.js` and push.
5. Try it: sign in as a manager, open Café → Subscription, pick a plan, pay on Mollie's test page (choose
   "Paid"). The panel shows the plan within a minute. In the Mollie dashboard (test mode) you see the customer,
   the payment and the subscription.

**Going live (later, after the company, bank account and Mollie checks are done):** set the secret to the live key,
set `MOLLIE_ALLOW_LIVE` to `yes`, set `test:false` in `config.js`, fill in the prices in `terms.html`, and deploy.

## Firestore rules

`firestore.rules` is shared with the Café Lab home app and must be identical in both repos. Rules are
deployed by the owner, from their own machine, never from CI or a shared computer:

```sh
npx firebase login
npx firebase deploy --only firestore:rules --project <project id from config.js>
```

Deploy after the rules tests pass, and before (or together with) the app release that needs them.

## Shared with Café Lab

`theme.css`, `icons.js`, `library.js`, `lib/`, `milk.js`, `fonts.css` and `fonts/` are straight copies from the Café Lab repo: change them there and copy them over. Everything that is only for this app's look lives in `biz.css`.
