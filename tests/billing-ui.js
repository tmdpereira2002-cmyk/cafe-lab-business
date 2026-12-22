// The subscription panel in the app, offline: cloud.js is replaced by a stub that records calls and
// answers with the subscription document the test chooses (also damaged ones). Checks prices, the
// checkout call, the return from Mollie, that staff never see it, and that it stays hidden unless
// config.js turns billing on. Usage: node tests/billing-ui.js   (E2E_BROWSER=webkit for Safari's engine)
const http = require('http'), fs = require('fs'), path = require('path');
const assert = require('assert/strict');
const pw = require('playwright');
const BROWSER = process.env.E2E_BROWSER || 'chromium';
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((req, rsp) => {
  const u = new URL(req.url, 'http://x'); let f = path.join(ROOT, decodeURIComponent(u.pathname));
  if (!f.startsWith(ROOT)) { rsp.writeHead(403); return rsp.end(); }
  if (u.pathname.endsWith('/')) f = path.join(f, 'index.html');
  fs.readFile(f, (e, b) => { if (e) { rsp.writeHead(404); return rsp.end(); } rsp.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); rsp.end(b); });
});
function stub({ uid, kind }) {
  window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.message)));
  window.__calls = [];
  const me = { uid, email: kind === 'owner' ? 'boss@example.com' : 'ana-abcd@staff.cafelab.invalid', kind, name: kind === 'owner' ? 'boss@example.com' : 'ana-abcd', verified: true };
  const noop = async () => {};
  window.CLB = new Proxy({
    current: async () => me, access: async () => ({ ok: true, owner: kind === 'owner', staff: {}, code: 'abcd', members: [uid], v: 3 }),
    load: async () => null, transact: async () => null, watch: async () => () => {}, watchWork: async () => () => {},
    billing: async () => { window.__calls.push(['billing']); const b = sessionStorage.getItem('__bill'); return b ? JSON.parse(b) : { trialFrom: Date.now() - 10 * 864e5 }; },
    checkout: async (plan, interval, lang) => { window.__calls.push(['checkout', plan, interval, lang]); await window.__rec(['checkout', plan, interval, lang]); return 'https://www.mollie.com/checkout/test-mode?id=x'; },
    cancelBilling: async () => { window.__calls.push(['cancel']); return { status: 'canceled' }; },
  }, { get: (o, k) => k in o ? o[k] : k === 'then' ? undefined : noop });
  try { localStorage.setItem('clbTour:boss', '1'); localStorage.setItem('clbTour:trainee', '1'); localStorage.setItem('cafeLabBusinessInstallHide', '1');
    localStorage.setItem('clbActive', uid); localStorage.setItem('clbUser', me.name); localStorage.setItem('clbKind', kind); } catch (e) {}
}

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const browser = await pw[BROWSER].launch();
  const config = fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8');
  assert.match(config, /billing:\{enabled:false/, 'billing stays off in config.js until the owner turns it on');
  const open = async (kind, { on = true, bill = null, query = '' } = {}) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const mollie = [], rec = [];
    await ctx.exposeBinding('__rec', (src, c) => { rec.push(c); });
    await ctx.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.hostname.endsWith('mollie.com')) { mollie.push(u.href); return r.fulfill({ status: 200, contentType: 'text/html', body: '<p>Mollie test page</p>' }); }
      if (u.hostname !== '127.0.0.1') return r.abort();
      if (u.pathname.endsWith('/cloud.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
      if (u.pathname.endsWith('/config.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: on ? config.replace('billing:{enabled:false', 'billing:{enabled:true') : config });
      return r.continue();
    });
    await ctx.addInitScript(stub, { uid: kind === 'owner' ? 'ownerUid' : 'staffUid', kind });
    if (bill) await ctx.addInitScript(b => sessionStorage.setItem('__bill', b), JSON.stringify(bill));
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + query); await page.waitForTimeout(400);
    await page.evaluate(() => { S.lang = 'en'; S.role = 'boss'; S.section = 'setup'; go(); });
    await page.waitForTimeout(300);
    return { ctx, page, errors, mollie, rec };
  };
  let n = 0;
  const ok = m => { n++; console.log('ok', n, m); };

  // trial, plan picker, prices with VAT, checkout
  {
    const { ctx, page, errors, mollie, rec } = await open('owner');
    const box = page.locator('#billBox');
    await box.waitFor();
    const text = await box.innerText();
    assert.match(text, /test mode/); assert.match(text, /Free trial: 20 days left/);
    assert.match(text, /€35\.09/); assert.match(text, /€59\.29/);
    ok('trial and monthly prices incl. VAT');
    await page.click('[data-billint="year"]');
    assert.match(await page.locator('#billBox').innerText(), /€350\.90/);
    await page.click('[data-billplan="plus"]');
    await page.click('#billPay');
    await page.waitForTimeout(500);
    assert.deepEqual(rec, [['checkout', 'plus', 'year', 'en']]);
    assert.equal(mollie.length, 1, 'went to Mollie');
    ok('checkout asks for the picked plan and opens Mollie');
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  // active, then stop
  {
    const { ctx, page, errors } = await open('owner', { bill: { status: 'active', plan: 'plus', interval: 'year', paidUntil: Date.UTC(2028, 0, 31), subscriptionId: 'sub_x1' } });
    await page.locator('#billStop').waitFor();
    const text = await page.locator('#billBox').innerText();
    assert.match(text, /Café Plus/); assert.match(text, /Paid until/); assert.match(text, /2028/);
    await page.click('#billStop'); await page.click('#billStop'); await page.waitForTimeout(300);
    assert.ok((await page.evaluate(() => window.__calls)).some(c => c[0] === 'cancel'));
    ok('active plan shows, stop asks twice and calls cancel');
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  // damaged or hostile subscription data never breaks the panel or injects HTML
  for (const bill of [null, [], 'x', { status: '<img src=x onerror=alert(1)>', plan: '__proto__', paidUntil: 'soon', pending: { at: 'now' } },
    { status: 'active', plan: 'constructor', interval: { a: 1 }, paidUntil: -5 }, { status: 'past_due', plan: 'cafe' }, { status: 'canceled', plan: 'cafe', paidUntil: 1e20 },
    { pending: { at: Date.now() } }]) {
    const { ctx, page, errors } = await open('owner', { bill });
    await page.locator('#billBox').waitFor();
    assert.equal(await page.locator('#billBox img').count(), 0);
    assert.equal(await page.locator('#viewFail').count(), 0);
    assert.deepEqual(errors, [], JSON.stringify(bill));
    assert.deepEqual(await page.evaluate(() => window.__errs), []);
    await ctx.close();
  }
  ok('damaged subscription data');
  // back from Mollie: the address is cleaned and the subscription is fetched again
  {
    const { ctx, page } = await open('owner', { query: '?billing=done', bill: { status: 'active', plan: 'cafe', interval: 'month', paidUntil: Date.now() + 30 * 864e5, subscriptionId: 'sub_x1' } });
    assert.equal(new URL(page.url()).search, '');
    await page.waitForTimeout(300);
    assert.ok((await page.evaluate(() => window.__calls)).filter(c => c[0] === 'billing').length >= 1);
    ok('return from Mollie');
    await ctx.close();
  }
  // staff never see it; with billing off nobody does
  for (const [kind, on] of [['staff', true], ['owner', false]]) {
    const { ctx, page } = await open(kind, { on });
    assert.equal(await page.locator('#billBox').count(), 0, kind + ' on=' + on);
    assert.ok(!(await page.evaluate(() => window.__calls)).some(c => c[0] === 'billing'));
    await ctx.close();
  }
  ok('hidden for staff and when billing is off');
  await browser.close(); srv.close();
  console.log(`billing-ui: ${n} checks passed (${BROWSER})`);
})().catch(e => { console.error(e); process.exit(1); });
