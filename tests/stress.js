// Stress test: odd numbers, odd names and slow windows. The app must give a hint, never a strange answer or a wrong total.
// Runs offline (cloud.js is replaced by a stub). Usage: node tests/stress.js   (E2E_BROWSER=webkit for Safari's engine)
const http = require('http'), fs = require('fs'), path = require('path');
const pw = require('playwright');
const BROWSER = process.env.E2E_BROWSER || 'chromium';
const { defaultBrowserType, ...PHONE } = pw.devices['iPhone 15'];
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const srv = http.createServer((req, rsp) => {
  const u = new URL(req.url, 'http://x'); let f = path.join(ROOT, decodeURIComponent(u.pathname));
  if (!f.startsWith(ROOT)) { rsp.writeHead(403); return rsp.end(); }
  if (u.pathname.endsWith('/')) f = path.join(f, 'index.html');
  fs.readFile(f, (e, b) => { if (e) { rsp.writeHead(404); return rsp.end(); } rsp.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); rsp.end(b); });
});
// the sync server, faked: it answers with whatever document the test puts in window.__remote
function stub({ uid, kind }) {
  window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.message)));
  const me = { uid, email: kind === 'owner' ? 'boss@example.com' : 'ana-abcd@staff.cafelab.invalid', kind, name: kind === 'owner' ? 'boss@example.com' : 'ana-abcd', verified: true };
  const noop = async () => {};
  window.CLB = new Proxy({
    current: async () => me, access: async () => ({ ok: true, owner: kind === 'owner', staff: { [uid]: { u: 'ana-abcd', n: 'Ana', at: 1 } }, code: 'abcd', members: [uid], v: 3 }),
    load: async () => window.__remote || null, transact: async () => null,
    watch: async cb => { if (window.__remote) setTimeout(() => { cb(window.__remote, false, null); window.__synced = true; }, 30); return () => {}; },
    watchWork: async cb => { if (window.__work) setTimeout(() => cb(window.__work), 60); return () => {}; },
  }, { get: (o, k) => k in o ? o[k] : k === 'then' ? undefined : noop });
  try { localStorage.setItem('clbTour:boss', '1'); localStorage.setItem('clbTour:trainee', '1'); localStorage.setItem('cafeLabBusinessInstallHide', '1'); } catch (e) {}
}

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await pw[BROWSER].launch(), errors = []; let failures = 0;
  const ok = (good, msg, got) => { if (good) console.log('ok   ' + msg); else { failures++; console.log('FAIL ' + msg, got === undefined ? '' : JSON.stringify(got)); } };
  async function open(kind = 'owner', extra = {}) {
    const uid = kind === 'owner' ? 'ownerUid' : 'staffUid', ctx = await browser.newContext({ serviceWorkers: 'block', ...(BROWSER === 'webkit' ? PHONE : {}), ...extra });
    await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== '127.0.0.1') return r.abort(); if (u.pathname.endsWith('/cloud.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }); return r.continue(); });
    await ctx.addInitScript(stub, { uid, kind });
    await ctx.addInitScript(({ uid, kind }) => { localStorage.setItem('clbActive', uid); localStorage.setItem('clbUser', kind === 'owner' ? 'boss@example.com' : 'ana-abcd'); localStorage.setItem('clbKind', kind); }, { uid, kind });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message.slice(0, 160))); page.on('dialog', d => d.dismiss());
    if (extra.now) await page.clock.install({ time: new Date(extra.now) });
    await page.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await page.waitForFunction(() => typeof S !== 'undefined' && document.querySelector('#view').children.length > 0);
    await page.evaluate(() => { S.lang = 'en'; S.staff = ['Ana', 'Bo|x']; save();
      window.type = (q, v) => { const e = document.querySelector(q); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }; });
    return { page, done: () => ctx.close() };
  }
  const { page, done } = await open(), ev = f => page.evaluate(f);

  const calc = await ev(() => { const bad = []; for (const [sec, id] of [...['ratio', 'gstep', 'ey', 'batch', 'milk'].map(x => ['tools', x]), ['cost', 'cost'], ['breakeven', 'be']]) { openSec(sec);
    for (const i of document.querySelectorAll(`#${id} input[data-k]`)) { const old = i.value; for (const v of ['', 'abc', '-3', '0']) { type(`#${id} [data-k="${i.dataset.k}"]`, v); const t = document.querySelector(`#${id} [data-out]`).innerText; if (/NaN|undefined|Infinity|-\d/.test(t) || (v === 'abc' && id !== 'ratio' && !/Fill in/.test(t))) bad.push([id, i.dataset.k, v, t.slice(0, 80)]); } type(`#${id} [data-k="${i.dataset.k}"]`, old); } } return bad; });
  ok(!calc.length, 'calculators give a hint for empty, zero or impossible numbers', calc);
  ok(/lose money/.test(await ev(() => { openSec('breakeven'); type('#be [data-k=avg]', '0.5'); return document.querySelector('#be [data-out]').innerText; })), 'break-even says so when every drink loses money');
  const kg = await ev(() => { openSec('order'); const read = () => +document.querySelector('#oOut .big').innerText.match(/[\d.]+/)[0]; type('#oCover', '7'); type('#oDays', '6'); const six = read(); type('#oDays', '3'); return [six, read()]; });
  ok(Math.abs(kg[0] / kg[1] - 2) < 0.05, 'the order planner counts only the days you are open', kg);

  const shots = await ev(() => { S.dialMode = 'daily'; openSec('dial'); const log = (d, t) => { type('#dDose', d); type('#dYield', '36'); type('#dTime', t); document.querySelector('[data-taste="0"]').click(); document.querySelector('#dLog').click(); return S.dial.log.length; }; return [log('1800', '28'), log('18', '99999'), log('18', '28')]; });
  ok(String(shots) === '0,0,1', 'impossible shots are not logged, a normal one is', shots);
  ok(await ev(() => { S.dialMode = 'full'; openSec('dial'); type('#hLo', '2500'); type('#hHi', '3000'); document.querySelector('#hSave').click(); const none = !S.dial.house; type('#hLo', '25'); type('#hHi', '32'); document.querySelector('#hSave').click(); return none && S.dial.house.hi === 32; }), 'impossible house settings are refused');

  ok(await ev(() => { openSec('staff'); const c = document.querySelector('[data-sign^="Bo|x|"]'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); return S.signoff['Bo|x'][c.dataset.sign.split('|').pop()] === 'ok'; }), 'signing off works for any name');
  ok(await ev(() => { document.querySelector('#slLogin').checked = false; document.querySelector('#slName').value = 'ANA'; document.querySelector('#slMake').click(); return S.staff.length === 2; }), 'the same name is not added twice');
  ok(await ev(() => { openSec('routine'); const id = S.routines[0].items[0].id; document.querySelector(`[data-edit="${id}"]`).click(); document.querySelector('[data-idel]').click(); openSec('staff'); document.querySelector('#undoBar button').click(); return S.routines[0].items[0].id === id && S.section === 'staff' && !!document.querySelector('#slName'); }), 'undo works after you moved to another page, and leaves you there');
  ok(await ev(() => { const d = S.menu.find(x => x.milk && x.price); d.hidden = false; d.price = 9; d.sizes = [{ label: 'Small', price: 9, dose: 9, yield: 18, milk: 50 }, { label: 'Large', price: 0.4, dose: 27, yield: 54, milk: 400 }]; openSec('today'); return document.querySelector('#view').innerText.includes(L(d.name)); }), 'a size that earns too little shows up on Today');

  await ev(() => { openSec('recipes'); editDrink(S.menu[0]); }); await page.click('#dlgX'); await page.waitForTimeout(100);
  ok(await ev(() => { const b = document.querySelector('#dlgBody'); return !b.oninput && !b.onchange && !b.onclick; }), 'a closed window lets go of its form');
  await ev(() => showDrink(S.menu[0].id)); await page.click('#dCopy'); await page.waitForTimeout(150);
  await page.click('[data-shot="9|18"]'); ok(await ev(() => document.querySelector('#eDose').value === '9' && document.body.style.position === 'fixed'), 'copying a drink opens a working form');
  await page.fill('#eDose', '-5'); await page.click('#eSave'); ok(await ev(() => S.menu.every(d => !(d.dose < 0))), 'a drink never has a negative dose');
  await done();

  const far = await open('owner', { timezoneId: 'America/Sao_Paulo', now: '2026-12-30T01:30:00Z' }); // 22:30 on the 29th
  ok(await far.page.evaluate(() => { rPrep(); return S.clean.day === '2026-12-29'; }), "the closing list keeps the café's own date in the evening"); await far.done();
  ok(!errors.length, 'no page errors', errors);
  await browser.close(); srv.close(); process.exit(failures ? 1 : 0);
})();
