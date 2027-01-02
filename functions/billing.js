/* Café Lab Business subscriptions with Mollie: the logic, without Firebase, so tests can run it with a
   fake Mollie and an in-memory store (tests/billing.test.js). index.js wires it to Cloud Functions.

   How a café pays:
   1. The manager picks a plan in the app. checkout() makes a Mollie customer for the café (once) and a
      "first" payment, and returns Mollie's checkout page. Paying it (iDEAL, card, Bancontact…) also gives
      Mollie a mandate to charge the same account later.
   2. Mollie calls the webhook. webhook() never trusts what was posted: it fetches the payment from Mollie
      with the secret key. A paid first payment starts a Mollie subscription that charges the next period
      on the day this one ends; each paid subscription payment moves paidUntil on by one period.
   3. cancel() stops the subscription. The café keeps what it paid for until paidUntil.

   State lives in bizBilling/{cafe} (cafe = the manager's uid). Only this server code writes it;
   firestore.rules lets the manager read it and nobody write it.

   TEST MODE ONLY: assertKey() refuses any Mollie key that doesn't start with "test_" unless
   MOLLIE_ALLOW_LIVE is "yes". Test keys never move real money. */
'use strict';

// Prices in euro cents, excluding VAT. Keep in step with BILLING_PLANS in app.js (a test checks).
const PLANS = {
  cafe: { name: 'Café', month: 2900, year: 29000 },
  plus: { name: 'Café Plus', month: 4900, year: 49000 },
};
const INTERVALS = { month: { mollie: '1 month', months: 1 }, year: { mollie: '12 months', months: 12 } };
const TRIAL_DAYS = 30;
const API = 'https://api.mollie.com/v2';
const KEEP_IDS = 30; // payment ids remembered, so a repeated webhook call does nothing twice

const err = (code, msg) => Object.assign(new Error(msg || code), { code });
const own = (o, k) => (o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);

function assertKey(key, allowLive) {
  const k = String(key || '').trim();
  if (!/^(test|live)_[A-Za-z0-9]{20,}$/.test(k)) throw err('no-key', 'MOLLIE_API_KEY is missing or not a Mollie API key');
  if (k.startsWith('live_') && allowLive !== 'yes') throw err('live-key-blocked', 'Live Mollie keys are blocked: set MOLLIE_ALLOW_LIVE=yes only when you are ready to take real payments');
  return k;
}

// cents excl. VAT -> Mollie's amount object incl. VAT ("35.09")
function amount(cents, vatPercent) {
  const vat = Number(vatPercent);
  if (!Number.isFinite(vat) || vat < 0 || vat > 30) throw err('bad-vat', 'BILLING_VAT_PERCENT must be 0 to 30');
  return { currency: 'EUR', value: (Math.round(cents * (100 + vat) / 100) / 100).toFixed(2) };
}
function price(plan, interval) {
  const p = own(PLANS, plan), i = own(INTERVALS, interval);
  if (!p || !i) throw err('bad-plan', 'unknown plan or interval');
  return p[interval];
}
// add whole months in UTC; the 31st becomes the last day of a shorter month
function addMonths(ms, n) {
  const d = new Date(ms), day = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.getTime();
}
const ymd = ms => new Date(ms).toISOString().slice(0, 10);

// A small Mollie REST client. fetchFn is the global fetch in production and a fake in tests.
function mollie(key, fetchFn) {
  const call = async (method, path, body, idemKey) => {
    const headers = { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' };
    if (idemKey) headers['Idempotency-Key'] = idemKey;
    const r = await fetchFn(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const text = await r.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    if (!r.ok) throw err(r.status === 404 ? 'mollie-not-found' : 'mollie-error', `Mollie ${method} ${path}: ${r.status} ${data && data.detail ? data.detail : ''}`.trim());
    return data || {};
  };
  return {
    createCustomer: b => call('POST', '/customers', b),
    getCustomer: id => call('GET', '/customers/' + encodeURIComponent(id)),
    createPayment: b => call('POST', '/payments', b),
    getPayment: id => call('GET', '/payments/' + encodeURIComponent(id)),
    // idemKey: Mollie answers a repeated POST with the same key with the first result instead of a new one
    createSubscription: (cid, b, idemKey) => call('POST', `/customers/${encodeURIComponent(cid)}/subscriptions`, b, idemKey),
    listSubscriptions: cid => call('GET', `/customers/${encodeURIComponent(cid)}/subscriptions?limit=250`),
    cancelSubscription: (cid, sid) => call('DELETE', `/customers/${encodeURIComponent(cid)}/subscriptions/${encodeURIComponent(sid)}`),
  };
}

const isId = (s, prefix) => typeof s === 'string' && new RegExp(`^${prefix}_[A-Za-z0-9]{4,40}$`).test(s);
const statusOf = b => (b && typeof b.status === 'string' ? b.status : 'trial');

/* ctx: { m (mollie client), store: {get(cafe), set(cafe, fields)}, cafes: {get(uid)},
          vat, webhookUrl, returnUrl, now() } */

// The manager starts paying (or changes plan). Returns { url } of Mollie's checkout page.
async function checkout(ctx, user, input) {
  if (!user || !user.uid) throw err('unauthenticated');
  if (!user.emailVerified) throw err('unverified');
  const plan = input && input.plan, interval = input && input.interval;
  const cents = price(plan, interval);
  const cafe = await ctx.cafes.get(user.uid);
  if (!cafe || cafe.owner !== user.uid) throw err('not-owner', 'only the manager of a café can pay for it');
  const b = (await ctx.store.get(user.uid)) || {};
  if (statusOf(b) === 'active' && b.plan === plan && b.interval === interval && b.subscriptionId) throw err('already-active', 'this plan is already running');
  let customerId = isId(b.customerId, 'cst') ? b.customerId : null;
  if (!customerId) {
    const c = await ctx.m.createCustomer({ email: user.email || undefined, metadata: { cafe: user.uid } });
    customerId = c.id;
    await ctx.store.set(user.uid, { customerId });
  }
  const lang = ({ nl: 'nl_NL', pt: 'pt_PT', en: 'en_GB' })[input && input.lang] || 'en_GB';
  const p = await ctx.m.createPayment({
    amount: amount(cents, ctx.vat),
    description: `Café Lab Business ${PLANS[plan].name}, ${interval === 'year' ? 'yearly' : 'monthly'}`,
    sequenceType: 'first',
    customerId,
    redirectUrl: ctx.returnUrl,
    webhookUrl: ctx.webhookUrl,
    locale: lang,
    metadata: { cafe: user.uid, plan, interval, kind: 'first' },
  });
  const url = p && p._links && p._links.checkout && p._links.checkout.href;
  if (!url) throw err('mollie-error', 'Mollie gave no checkout link');
  await ctx.store.set(user.uid, { pending: { paymentId: p.id, plan, interval, at: ctx.now() } });
  return { url };
}

// Mollie posted id=tr_… : fetch the payment and bring bizBilling up to date. Always ends quietly for
// ids that aren't ours, so the webhook gives nothing away.
async function webhook(ctx, id) {
  if (!isId(id, 'tr')) return { ignored: 'bad-id' };
  let p;
  try { p = await ctx.m.getPayment(id); } catch (e) { if (e.code === 'mollie-not-found') return { ignored: 'unknown' }; throw e; }
  if (!isId(p.customerId, 'cst')) return { ignored: 'no-customer' };
  // the café comes from the customer we made (its metadata), not from anything posted to us
  const c = await ctx.m.getCustomer(p.customerId);
  const cafe = c && c.metadata && typeof c.metadata.cafe === 'string' ? c.metadata.cafe : null;
  if (!cafe || cafe.length > 128) return { ignored: 'no-cafe' };
  const b = (await ctx.store.get(cafe)) || {};
  if (b.customerId !== p.customerId) return { ignored: 'other-customer' };
  const seen = Array.isArray(b.seen) ? b.seen : [];
  const key = id + ':' + p.status + ':' + (p.amountChargedBack ? p.amountChargedBack.value : '') + ':' + (p.amountRefunded ? p.amountRefunded.value : '');
  if (seen.includes(key)) return { ignored: 'repeat' };
  const remember = { seen: [...seen, key].slice(-KEEP_IDS), updatedAt: ctx.now(), mode: p.mode === 'live' ? 'live' : 'test' };
  const now = ctx.now();
  const back = p.amountChargedBack && Number(p.amountChargedBack.value) > 0;
  // Each payment gives its period exactly once, however often Mollie (or anyone who knows the id) calls: after a refund,
  // a chargeback that is turned back, or when `seen` has forgotten it. A map, so two saves at once can't lose an entry.
  const counted = own(b.credited, id) === true;
  const refunded = p.amountRefunded && p.amount && Number(p.amountRefunded.value) >= Number(p.amount.value);

  if (p.sequenceType === 'first') {
    const md = p.metadata || {};
    const plan = own(PLANS, md.plan) ? md.plan : null, interval = own(INTERVALS, md.interval) ? md.interval : null;
    if (!plan || !interval) return { ignored: 'bad-metadata' };
    const pendingDone = b.pending && b.pending.paymentId === id ? { pending: null } : {};
    if (p.status !== 'paid' || back || (refunded && !counted)) {
      // a chargeback on the first payment also stops the subscription it started
      if (back && isId(b.subscriptionId, 'sub')) {
        const list = await ctx.m.listSubscriptions(p.customerId);
        const subs = list && list._embedded && Array.isArray(list._embedded.subscriptions) ? list._embedded.subscriptions : [];
        const mine = subs.find(x => x && x.id === b.subscriptionId && x.metadata && x.metadata.firstPayment === id && x.status !== 'canceled');
        if (mine) { try { await ctx.m.cancelSubscription(p.customerId, mine.id); } catch (e) { if (e.code !== 'mollie-not-found') throw e; } }
      }
      await ctx.store.set(cafe, { ...remember, ...pendingDone, ...(back ? { status: 'past_due' } : {}), lastResult: back ? 'charged_back' : refunded ? 'refunded' : p.status });
      return { status: p.status };
    }
    if (counted) { await ctx.store.set(cafe, { ...remember, ...pendingDone, lastResult: refunded ? 'refunded' : 'paid' }); return { ignored: 'already-counted' }; }
    // the café was deleted while the payment was on its way: start nothing (the owner refunds it in Mollie)
    const home = await ctx.cafes.get(cafe);
    if (!home || home.owner !== cafe) { await ctx.store.set(cafe, { ...remember, ...pendingDone, lastResult: 'cafe-gone' }); return { ignored: 'cafe-gone' }; }
    // paid: a new period starts now (or after what is already paid, when changing plan)
    const from = Math.max(now, typeof b.paidUntil === 'number' && statusOf(b) === 'active' ? b.paidUntil : 0);
    const paidUntil = addMonths(from, INTERVALS[interval].months);
    // A run that made the subscription but failed before saving it is retried by Mollie (up to 26 hours).
    // Reuse the subscription this payment already started, so the café is never charged twice.
    const list = await ctx.m.listSubscriptions(p.customerId);
    const subs = list && list._embedded && Array.isArray(list._embedded.subscriptions) ? list._embedded.subscriptions.filter(x => x && isId(x.id, 'sub')) : [];
    const made = subs.find(x => x.metadata && x.metadata.firstPayment === id && x.status !== 'canceled');
    // the old plan's subscription stops (skipped when a failed earlier run already stopped it)
    const old = isId(b.subscriptionId, 'sub') && (!made || b.subscriptionId !== made.id) ? subs.find(x => x.id === b.subscriptionId) : null;
    if (isId(b.subscriptionId, 'sub') && (!made || b.subscriptionId !== made.id) && !(old && old.status === 'canceled')) {
      try { await ctx.m.cancelSubscription(p.customerId, b.subscriptionId); } catch (e) { if (e.code !== 'mollie-not-found') throw e; }
    }
    const sub = made || await ctx.m.createSubscription(p.customerId, {
      amount: p.amount,
      interval: INTERVALS[interval].mollie,
      startDate: ymd(paidUntil),
      description: `Café Lab Business ${PLANS[plan].name} ${interval} from ${ymd(now)} (${id})`,
      mandateId: isId(p.mandateId, 'mdt') ? p.mandateId : undefined,
      webhookUrl: ctx.webhookUrl,
      metadata: { cafe, plan, interval, firstPayment: id },
    }, 'sub-' + id);
    await ctx.store.set(cafe, { ...remember, ...pendingDone, credited: { [id]: true }, status: 'active', plan, interval, paidUntil, subscriptionId: sub.id, lastResult: 'paid', canceledAt: null });
    return { status: 'active' };
  }

  if (p.sequenceType === 'recurring' && isId(p.subscriptionId, 'sub') && p.subscriptionId === b.subscriptionId) {
    const interval = own(INTERVALS, b.interval) ? b.interval : 'month';
    if (p.status === 'paid' && !back && (counted || refunded)) {
      await ctx.store.set(cafe, { ...remember, ...(counted && b.lastResult === 'charged_back' ? { status: b.canceledAt ? 'canceled' : 'active' } : {}), lastResult: refunded ? 'refunded' : 'paid' });
      return { ignored: 'already-counted' };
    }
    if (p.status === 'paid' && !back) {
      const base = Math.max(typeof b.paidUntil === 'number' ? b.paidUntil : now, now - 7 * 864e5);
      await ctx.store.set(cafe, { ...remember, credited: { [id]: true }, status: b.canceledAt ? 'canceled' : 'active', paidUntil: addMonths(base, INTERVALS[interval].months), lastResult: 'paid' });
      return { status: 'active' };
    }
    if (back || p.status === 'failed' || p.status === 'expired' || p.status === 'canceled') {
      await ctx.store.set(cafe, { ...remember, status: 'past_due', lastResult: back ? 'charged_back' : p.status });
      return { status: 'past_due' };
    }
  }
  await ctx.store.set(cafe, remember);
  return { ignored: 'no-change' };
}

// The manager stops paying. Access stays until paidUntil.
async function cancel(ctx, user) {
  if (!user || !user.uid) throw err('unauthenticated');
  const cafe = await ctx.cafes.get(user.uid);
  if (!cafe || cafe.owner !== user.uid) throw err('not-owner');
  const b = (await ctx.store.get(user.uid)) || {};
  if (!isId(b.customerId, 'cst') || !isId(b.subscriptionId, 'sub')) throw err('no-subscription');
  try { await ctx.m.cancelSubscription(b.customerId, b.subscriptionId); } catch (e) { if (e.code !== 'mollie-not-found') throw e; }
  await ctx.store.set(user.uid, { status: 'canceled', canceledAt: ctx.now(), updatedAt: ctx.now() });
  return { status: 'canceled', paidUntil: b.paidUntil || null };
}

module.exports = { PLANS, INTERVALS, TRIAL_DAYS, assertKey, amount, price, addMonths, mollie, checkout, webhook, cancel };
