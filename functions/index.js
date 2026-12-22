/* Café Lab Business Cloud Functions: Mollie subscriptions. The logic is in billing.js.

   Settings (the owner sets these once, see README "Payments"):
   - MOLLIE_API_KEY (secret): the Mollie API key. Only test_ keys work until MOLLIE_ALLOW_LIVE is "yes".
   - MOLLIE_ALLOW_LIVE: "no" (default). "yes" lets a live_ key take real payments.
   - BILLING_VAT_PERCENT: VAT added to the plan prices, 21 by default (0 under the KOR scheme).
   - BILLING_RETURN_URL: where Mollie sends the manager back after paying. */
'use strict';
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { onCall, onRequest, HttpsError } = require('firebase-functions/https');
const { setGlobalOptions, logger } = require('firebase-functions');
const { defineSecret, defineString } = require('firebase-functions/params');
const billing = require('./billing.js');

const REGION = 'europe-west1';
setGlobalOptions({ region: REGION, maxInstances: 5 });
initializeApp();
const db = getFirestore();

const MOLLIE_API_KEY = defineSecret('MOLLIE_API_KEY');
const MOLLIE_ALLOW_LIVE = defineString('MOLLIE_ALLOW_LIVE', { default: 'no' });
const BILLING_VAT_PERCENT = defineString('BILLING_VAT_PERCENT', { default: '21' });
const BILLING_RETURN_URL = defineString('BILLING_RETURN_URL', { default: 'https://tmdpereira2002-cmyk.github.io/cafe-lab-business/?billing=done' });

const store = {
  async get(cafe) { const s = await db.doc(`bizBilling/${cafe}`).get(); return s.exists ? s.data() : null; },
  async set(cafe, fields) { await db.doc(`bizBilling/${cafe}`).set({ ...fields, serverAt: FieldValue.serverTimestamp() }, { merge: true }); },
};
const cafes = { async get(uid) { const s = await db.doc(`bizCafes/${uid}`).get(); return s.exists ? s.data() : null; } };

function ctx() {
  const key = billing.assertKey(MOLLIE_API_KEY.value(), MOLLIE_ALLOW_LIVE.value());
  const project = process.env.GCLOUD_PROJECT || JSON.parse(process.env.FIREBASE_CONFIG || '{}').projectId;
  return {
    m: billing.mollie(key, fetch), store, cafes,
    vat: Number(BILLING_VAT_PERCENT.value()),
    webhookUrl: `https://${REGION}-${project}.cloudfunctions.net/billingWebhook`,
    returnUrl: BILLING_RETURN_URL.value(),
    now: () => Date.now(),
  };
}
const CODES = { unauthenticated: 'unauthenticated', unverified: 'failed-precondition', 'not-owner': 'permission-denied', 'bad-plan': 'invalid-argument', 'already-active': 'already-exists', 'no-subscription': 'not-found' };
const toHttps = e => {
  const c = e && CODES[e.code];
  if (c) return new HttpsError(c, e.code);
  logger.error('billing', e && e.code, e && e.message);
  return new HttpsError('internal', 'billing-unavailable');
};
const userOf = req => req.auth ? { uid: req.auth.uid, email: req.auth.token.email || '', emailVerified: req.auth.token.email_verified === true } : null;

exports.billingCheckout = onCall({ secrets: [MOLLIE_API_KEY] }, async req => {
  try { return await billing.checkout(ctx(), userOf(req), req.data || {}); } catch (e) { throw toHttps(e); }
});
exports.billingCancel = onCall({ secrets: [MOLLIE_API_KEY] }, async req => {
  try { return await billing.cancel(ctx(), userOf(req)); } catch (e) { throw toHttps(e); }
});
// Mollie posts application/x-www-form-urlencoded "id=tr_…". Answer 200 unless we failed, so Mollie retries
// only real failures.
exports.billingWebhook = onRequest({ secrets: [MOLLIE_API_KEY], invoker: 'public' }, async (req, res) => {
  if (req.method !== 'POST') { res.status(405).send(''); return; }
  const id = req.body && typeof req.body.id === 'string' ? req.body.id : '';
  try { await billing.webhook(ctx(), id); res.status(200).send(''); }
  catch (e) { logger.error('billing webhook', e && e.code, e && e.message); res.status(500).send(''); }
});
