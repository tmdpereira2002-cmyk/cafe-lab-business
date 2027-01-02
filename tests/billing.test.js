// Mollie subscriptions (functions/billing.js) against a fake Mollie and an in-memory store.
// Offline: no emulator, no network, no real Mollie account. Run: npm run test:billing
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const B = require('../functions/billing.js');

const DAY = 864e5;
const T0 = Date.UTC(2027, 0, 31, 10); // 31 January: the next month is shorter

// A fake Mollie that keeps customers, payments and subscriptions in memory, like the test API would.
function fakeMollie() {
  const db = { customers: {}, payments: {}, subs: {}, calls: [], idem: {} };
  let n = 0;
  const id = p => `${p}_${String(++n).padStart(8, 'x')}`;
  const send = (status, body) => ({ ok: status < 300, status, text: async () => JSON.stringify(body) });
  const fetchFn = async (url, opt) => {
    const u = url.replace('https://api.mollie.com/v2', ''), body = opt.body ? JSON.parse(opt.body) : null;
    db.calls.push([opt.method, u, body, opt.headers.Authorization]);
    let m;
    if (opt.method === 'POST' && u === '/customers') { const c = { id: id('cst'), ...body }; db.customers[c.id] = c; return send(201, c); }
    if (opt.method === 'GET' && (m = u.match(/^\/customers\/([^/]+)$/))) return db.customers[m[1]] ? send(200, db.customers[m[1]]) : send(404, { detail: 'no' });
    if (opt.method === 'POST' && u === '/payments') {
      const p = { id: id('tr'), status: 'open', mode: 'test', ...body, _links: { checkout: { href: 'https://www.mollie.com/checkout/test-mode?id=x' } } };
      db.payments[p.id] = p; return send(201, p);
    }
    if (opt.method === 'GET' && (m = u.match(/^\/payments\/([^/]+)$/))) return db.payments[m[1]] ? send(200, db.payments[m[1]]) : send(404, { detail: 'no' });
    if (opt.method === 'POST' && (m = u.match(/^\/customers\/([^/]+)\/subscriptions$/))) {
      const k = opt.headers['Idempotency-Key'];
      if (k && db.idem[k]) return send(201, db.subs[db.idem[k]]);
      const s = { id: id('sub'), customerId: m[1], status: 'active', ...body }; db.subs[s.id] = s; if (k) db.idem[k] = s.id; return send(201, s);
    }
    if (opt.method === 'GET' && (m = u.match(/^\/customers\/([^/]+)\/subscriptions\?limit=\d+$/))) return send(200, { _embedded: { subscriptions: Object.values(db.subs).filter(x => x.customerId === m[1]) } });
    if (opt.method === 'DELETE' && (m = u.match(/^\/customers\/([^/]+)\/subscriptions\/([^/]+)$/))) { if (!db.subs[m[2]]) return send(404, {}); if (db.subs[m[2]].status === 'canceled') return send(422, { detail: 'already canceled' }); db.subs[m[2]].status = 'canceled'; return send(200, db.subs[m[2]]); }
    return send(400, { detail: 'unexpected ' + opt.method + ' ' + u });
  };
  return { db, fetchFn };
}
function setup(opts = {}) {
  const fm = fakeMollie(), docs = {}, cafeDocs = { boss: { owner: 'boss', members: ['boss', 'ana'] }, ana: null };
  let now = T0;
  const ctx = {
    m: B.mollie('test_' + 'a'.repeat(30), fm.fetchFn),
    store: { get: async c => (docs[c] ? JSON.parse(JSON.stringify(docs[c])) : null), set: async (c, f) => { const o = docs[c] || {}; docs[c] = { ...o, ...f, ...(f.credited ? { credited: { ...o.credited, ...f.credited } } : {}) }; /* maps merge, as in Firestore */ } },
    cafes: { get: async uid => cafeDocs[uid] || null },
    vat: opts.vat ?? 21, webhookUrl: 'https://example.com/hook', returnUrl: 'https://example.com/?billing=done', now: () => now,
  };
  return { ...fm, docs, ctx, setNow: t => { now = t; } };
}
const boss = { uid: 'boss', email: 'boss@example.com', emailVerified: true };
const pay = (db, id, fields) => Object.assign(db.payments[id], { status: 'paid', mandateId: 'mdt_testmandate1', ...fields });

test('only test keys work unless live is allowed', () => {
  assert.equal(B.assertKey('test_' + 'a'.repeat(30)), 'test_' + 'a'.repeat(30));
  assert.throws(() => B.assertKey('live_' + 'a'.repeat(30)), { code: 'live-key-blocked' });
  assert.throws(() => B.assertKey('live_' + 'a'.repeat(30), 'true'), { code: 'live-key-blocked' });
  assert.equal(B.assertKey('live_' + 'a'.repeat(30), 'yes').slice(0, 5), 'live_');
  assert.throws(() => B.assertKey(''), { code: 'no-key' });
  assert.throws(() => B.assertKey('sk_test_123'), { code: 'no-key' });
});

test('prices include VAT and months roll over safely', () => {
  assert.deepEqual(B.amount(2900, 21), { currency: 'EUR', value: '35.09' });
  assert.deepEqual(B.amount(49000, 21), { currency: 'EUR', value: '592.90' });
  assert.deepEqual(B.amount(2900, 0), { currency: 'EUR', value: '29.00' });
  assert.throws(() => B.amount(2900, 'x'), { code: 'bad-vat' });
  assert.equal(new Date(B.addMonths(T0, 1)).toISOString().slice(0, 10), '2027-02-28');
  assert.equal(new Date(B.addMonths(T0, 12)).toISOString().slice(0, 10), '2028-01-31');
  assert.throws(() => B.price('constructor', 'month'), { code: 'bad-plan' });
  assert.throws(() => B.price('cafe', '__proto__'), { code: 'bad-plan' });
});

test('the app shows the same prices the server charges', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const m = src.match(/const BILLING_PLANS=(\{[^;]*\});/);
  assert.ok(m, 'BILLING_PLANS in app.js');
  const app = JSON.parse(m[1].replace(/(\w+):/g, '"$1":'));
  for (const k of Object.keys(B.PLANS)) { assert.equal(app[k].month, B.PLANS[k].month, k); assert.equal(app[k].year, B.PLANS[k].year, k); }
  assert.deepEqual(Object.keys(app).sort(), Object.keys(B.PLANS).sort());
});

test('checkout: only a verified manager, with a real plan', async () => {
  const s = setup();
  await assert.rejects(B.checkout(s.ctx, null, { plan: 'cafe', interval: 'month' }), { code: 'unauthenticated' });
  await assert.rejects(B.checkout(s.ctx, { ...boss, emailVerified: false }, { plan: 'cafe', interval: 'month' }), { code: 'unverified' });
  await assert.rejects(B.checkout(s.ctx, { uid: 'ana', emailVerified: true }, { plan: 'cafe', interval: 'month' }), { code: 'not-owner' });
  await assert.rejects(B.checkout(s.ctx, boss, { plan: 'gold', interval: 'month' }), { code: 'bad-plan' });
  assert.equal(s.db.calls.length, 0, 'nothing reached Mollie');
});

test('a café subscribes, renews, fails a payment, recovers and cancels', async () => {
  const s = setup();
  const r = await B.checkout(s.ctx, boss, { plan: 'cafe', interval: 'month', lang: 'nl' });
  assert.match(r.url, /^https:\/\/www\.mollie\.com\//);
  const [cid] = Object.keys(s.db.customers), [tr] = Object.keys(s.db.payments);
  assert.equal(s.db.customers[cid].metadata.cafe, 'boss');
  const p = s.db.payments[tr];
  assert.equal(p.sequenceType, 'first'); assert.equal(p.amount.value, '35.09'); assert.equal(p.locale, 'nl_NL');
  assert.equal(p.webhookUrl, 'https://example.com/hook');
  assert.equal(s.docs.boss.pending.paymentId, tr);
  assert.ok(s.db.calls.every(c => c[3] === 'Bearer test_' + 'a'.repeat(30)));

  // the webhook before payment changes nothing important
  await B.webhook(s.ctx, tr);
  assert.notEqual(s.docs.boss.status, 'active');

  pay(s.db, tr, { customerId: cid });
  assert.deepEqual(await B.webhook(s.ctx, tr), { status: 'active' });
  const b = s.docs.boss, [sid] = Object.keys(s.db.subs), sub = s.db.subs[sid];
  assert.equal(b.status, 'active'); assert.equal(b.plan, 'cafe'); assert.equal(b.subscriptionId, sid); assert.equal(b.pending, null);
  assert.equal(new Date(b.paidUntil).toISOString().slice(0, 10), '2027-02-28');
  assert.equal(sub.startDate, '2027-02-28'); assert.equal(sub.interval, '1 month'); assert.equal(sub.amount.value, '35.09'); assert.equal(sub.mandateId, 'mdt_testmandate1');
  // Mollie may call the webhook twice: nothing happens twice
  assert.deepEqual(await B.webhook(s.ctx, tr), { ignored: 'repeat' });
  assert.equal(Object.keys(s.db.subs).length, 1);

  // the first renewal
  s.setNow(Date.UTC(2027, 1, 28, 6));
  s.db.payments.tr_renew0001 = { id: 'tr_renew0001', status: 'paid', mode: 'test', sequenceType: 'recurring', customerId: cid, subscriptionId: sid, amount: sub.amount };
  await B.webhook(s.ctx, 'tr_renew0001');
  assert.equal(new Date(s.docs.boss.paidUntil).toISOString().slice(0, 10), '2027-03-28');

  // a failed renewal: past due, then a paid retry brings it back
  s.db.payments.tr_renew0002 = { id: 'tr_renew0002', status: 'failed', mode: 'test', sequenceType: 'recurring', customerId: cid, subscriptionId: sid };
  await B.webhook(s.ctx, 'tr_renew0002');
  assert.equal(s.docs.boss.status, 'past_due');
  s.db.payments.tr_renew0002.status = 'paid';
  await B.webhook(s.ctx, 'tr_renew0002');
  assert.equal(s.docs.boss.status, 'active');

  // a chargeback on a paid renewal
  s.db.payments.tr_renew0002.amountChargedBack = { currency: 'EUR', value: '35.09' };
  await B.webhook(s.ctx, 'tr_renew0002');
  assert.equal(s.docs.boss.status, 'past_due');

  // cancel: Mollie stops charging, the café keeps the time it paid for
  const until = s.docs.boss.paidUntil;
  const c = await B.cancel(s.ctx, boss);
  assert.equal(c.status, 'canceled'); assert.equal(c.paidUntil, until);
  assert.equal(s.db.subs[sid].status, 'canceled');
  await assert.rejects(B.cancel(s.ctx, { uid: 'ana' }), { code: 'not-owner' });
});

test('changing plan cancels the old subscription and starts after the paid time', async () => {
  const s = setup();
  await B.checkout(s.ctx, boss, { plan: 'cafe', interval: 'month' });
  const cid = Object.keys(s.db.customers)[0], tr1 = Object.keys(s.db.payments)[0];
  pay(s.db, tr1, { customerId: cid }); await B.webhook(s.ctx, tr1);
  const sid1 = s.docs.boss.subscriptionId, paid1 = s.docs.boss.paidUntil;
  await assert.rejects(B.checkout(s.ctx, boss, { plan: 'cafe', interval: 'month' }), { code: 'already-active' });
  await B.checkout(s.ctx, boss, { plan: 'plus', interval: 'year' });
  assert.equal(Object.keys(s.db.customers).length, 1, 'the same Mollie customer');
  const tr2 = Object.keys(s.db.payments)[1];
  assert.equal(s.db.payments[tr2].amount.value, '592.90');
  pay(s.db, tr2, { customerId: cid }); await B.webhook(s.ctx, tr2);
  assert.equal(s.db.subs[sid1].status, 'canceled');
  assert.equal(s.docs.boss.plan, 'plus'); assert.equal(s.docs.boss.interval, 'year');
  assert.equal(s.docs.boss.paidUntil, B.addMonths(paid1, 12));
  assert.equal(s.db.subs[s.docs.boss.subscriptionId].interval, '12 months');
});

test('the webhook ignores what it should not trust', async () => {
  const s = setup();
  for (const bad of ['', 'x', 'tr_', 'tr_../../customers', 'sub_abcdef', { id: 1 }, 'tr_' + 'a'.repeat(60)]) {
    assert.equal((await B.webhook(s.ctx, bad)).ignored, 'bad-id');
  }
  assert.equal(s.db.calls.length, 0);
  assert.equal((await B.webhook(s.ctx, 'tr_unknown01')).ignored, 'unknown');
  // a payment of another Mollie customer (or one this café never made) changes nothing
  s.db.customers.cst_stranger1 = { id: 'cst_stranger1', metadata: { cafe: 'boss' } };
  s.db.payments.tr_stranger1 = { id: 'tr_stranger1', status: 'paid', sequenceType: 'first', customerId: 'cst_stranger1', metadata: { cafe: 'boss', plan: 'plus', interval: 'year', kind: 'first' }, amount: { currency: 'EUR', value: '0.01' } };
  assert.equal((await B.webhook(s.ctx, 'tr_stranger1')).ignored, 'other-customer');
  assert.equal(s.docs.boss, undefined);
  // odd metadata on a payment of our own customer
  await B.checkout(s.ctx, boss, { plan: 'cafe', interval: 'month' });
  const cid = Object.keys(s.db.customers).find(k => k !== 'cst_stranger1');
  s.db.payments.tr_weird0001 = { id: 'tr_weird0001', status: 'paid', sequenceType: 'first', customerId: cid, metadata: { plan: '__proto__', interval: 'month' } };
  assert.equal((await B.webhook(s.ctx, 'tr_weird0001')).ignored, 'bad-metadata');
  assert.notEqual(s.docs.boss.status, 'active');
});

test('a failed first payment leaves the café as it was', async () => {
  const s = setup();
  await B.checkout(s.ctx, boss, { plan: 'cafe', interval: 'year' });
  const cid = Object.keys(s.db.customers)[0], tr = Object.keys(s.db.payments)[0];
  Object.assign(s.db.payments[tr], { status: 'expired', customerId: cid });
  await B.webhook(s.ctx, tr);
  assert.equal(s.docs.boss.status, undefined);
  assert.equal(s.docs.boss.pending, null);
  assert.equal(Object.keys(s.db.subs).length, 0);
});

test('a webhook retried after a failed save does not start a second subscription', async () => {
  for (const forgetKeys of [false, true]) { // true: the retry comes after Mollie forgot the idempotency key
    const s = setup();
    await B.checkout(s.ctx, boss, { plan: 'cafe', interval: 'month' });
    const id = Object.keys(s.db.payments)[0];
    pay(s.db, id, { customerId: s.docs.boss.customerId, sequenceType: 'first' });
    const realSet = s.ctx.store.set;
    let fail = true;
    s.ctx.store.set = async (c, f) => { if (fail && f.status === 'active') { fail = false; throw new Error('Firestore unavailable'); } return realSet(c, f); };
    await assert.rejects(B.webhook(s.ctx, id)); // Mollie sees a failure and calls again later
    if (forgetKeys) s.db.idem = {};
    assert.equal((await B.webhook(s.ctx, id)).status, 'active');
    const active = Object.values(s.db.subs).filter(x => x.status === 'active');
    assert.equal(active.length, 1, 'one subscription, charged once');
    assert.equal(s.docs.boss.subscriptionId, active[0].id);
  }
});

test('a plan change retried after a failed save still finishes', async () => {
  const s = setup();
  await B.checkout(s.ctx, boss, { plan: 'cafe', interval: 'month' });
  const cid = s.docs.boss.customerId, tr1 = Object.keys(s.db.payments)[0];
  pay(s.db, tr1, { customerId: cid }); await B.webhook(s.ctx, tr1);
  const sid1 = s.docs.boss.subscriptionId;
  await B.checkout(s.ctx, boss, { plan: 'plus', interval: 'year' });
  const tr2 = Object.keys(s.db.payments)[1];
  pay(s.db, tr2, { customerId: cid });
  const realSet = s.ctx.store.set; let fail = true;
  s.ctx.store.set = async (c, f) => { if (fail && f.status === 'active') { fail = false; throw new Error('Firestore unavailable'); } return realSet(c, f); };
  await assert.rejects(B.webhook(s.ctx, tr2));
  assert.equal((await B.webhook(s.ctx, tr2)).status, 'active');
  assert.equal(s.db.subs[sid1].status, 'canceled');
  assert.equal(Object.values(s.db.subs).filter(x => x.status === 'active').length, 1);
  assert.equal(s.docs.boss.plan, 'plus');
});

test('a chargeback on the first payment stops the subscription it started', async () => {
  const s = setup();
  await B.checkout(s.ctx, boss, { plan: 'cafe', interval: 'month' });
  const cid = s.docs.boss.customerId, tr = Object.keys(s.db.payments)[0];
  pay(s.db, tr, { customerId: cid }); await B.webhook(s.ctx, tr);
  const sid = s.docs.boss.subscriptionId;
  s.db.payments[tr].amountChargedBack = { currency: 'EUR', value: '35.09' };
  await B.webhook(s.ctx, tr);
  assert.equal(s.docs.boss.status, 'past_due');
  assert.equal(s.db.subs[sid].status, 'canceled');
});

test('a refund, or an old webhook called again, never gives an extra period', async () => {
  const s = setup();
  await B.checkout(s.ctx, boss, { plan: 'cafe', interval: 'month' });
  const cid = s.docs.boss.customerId, tr = Object.keys(s.db.payments)[0];
  pay(s.db, tr, { customerId: cid }); await B.webhook(s.ctx, tr);
  const sid = s.docs.boss.subscriptionId, until = s.docs.boss.paidUntil;
  // anyone who knows the id can call the webhook; 40 abandoned checkouts push the payment out of the short memory
  for (let i = 0; i < 40; i++) {
    s.db.payments['tr_abandon' + i] = { id: 'tr_abandon' + i, status: 'expired', sequenceType: 'first', customerId: cid, metadata: { plan: 'cafe', interval: 'month' } };
    await B.webhook(s.ctx, 'tr_abandon' + i);
  }
  await B.webhook(s.ctx, tr);
  assert.equal(s.docs.boss.paidUntil, until, 'an old webhook counts once');
  // the manager stops and gets (part of) the money back
  await B.cancel(s.ctx, boss); s.db.idem = {};
  for (const value of ['10.00', '35.09']) { s.db.payments[tr].amountRefunded = { currency: 'EUR', value }; await B.webhook(s.ctx, tr); }
  assert.equal(s.docs.boss.paidUntil, until); assert.equal(s.docs.boss.status, 'canceled');
  assert.equal(Object.values(s.db.subs).filter(x => x.status === 'active').length, 0, 'a refund after stopping never starts a new subscription');
  // the same for a renewal
  const t = setup();
  await B.checkout(t.ctx, boss, { plan: 'cafe', interval: 'month' });
  const c2 = t.docs.boss.customerId, t1 = Object.keys(t.db.payments)[0];
  pay(t.db, t1, { customerId: c2 }); await B.webhook(t.ctx, t1);
  const r = t.db.payments.tr_renew0009 = { id: 'tr_renew0009', status: 'paid', sequenceType: 'recurring', customerId: c2, subscriptionId: t.docs.boss.subscriptionId, amount: { currency: 'EUR', value: '35.09' } };
  await B.webhook(t.ctx, r.id); const u2 = t.docs.boss.paidUntil;
  r.amountRefunded = { currency: 'EUR', value: '5.00' }; await B.webhook(t.ctx, r.id);
  assert.equal(t.docs.boss.paidUntil, u2);
  // a chargeback that is turned back: active again, no extra month
  r.amountChargedBack = { currency: 'EUR', value: '35.09' }; await B.webhook(t.ctx, r.id); assert.equal(t.docs.boss.status, 'past_due');
  delete r.amountChargedBack; r.amountRefunded = { currency: 'EUR', value: '5.01' }; await B.webhook(t.ctx, r.id);
  assert.equal(t.docs.boss.status, 'active'); assert.equal(t.docs.boss.paidUntil, u2);
});

test('a payment that arrives after the café was deleted starts no subscription', async () => {
  const s = setup();
  await B.checkout(s.ctx, boss, { plan: 'cafe', interval: 'month' });
  const tr = Object.keys(s.db.payments)[0];
  pay(s.db, tr, { customerId: s.docs.boss.customerId });
  s.ctx.cafes.get = async () => null;
  assert.equal((await B.webhook(s.ctx, tr)).ignored, 'cafe-gone');
  assert.equal(Object.keys(s.db.subs).length, 0); assert.equal(s.docs.boss.lastResult, 'cafe-gone');
});
