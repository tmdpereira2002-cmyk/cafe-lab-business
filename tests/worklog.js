// Work-log regression test (from the December 2026 attack test). Runs offline: cloud.js is replaced by a stub.
// 1. One login can't replace another login's shot by reusing its time.
// 2. Staff work logs (or a busy café) can't push the café document over the size the rules accept.
// 3. A refused save doesn't sign the manager out or erase the phone, unless the server confirms the login lost access.
// Usage: node tests/worklog.js   (E2E_BROWSER=webkit runs it in Safari's engine on an emulated iPhone)
const http = require('http'), fs = require('fs'), path = require('path');
const pw = require('playwright');
const BROWSER = process.env.E2E_BROWSER || 'chromium';
const { defaultBrowserType, ...PHONE } = pw.devices['iPhone 15'];
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };

function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      const u = new URL(req.url, 'http://x');
      let f = path.join(ROOT, decodeURIComponent(u.pathname));
      if (!f.startsWith(ROOT)) { rsp.writeHead(403); return rsp.end(); }
      if (u.pathname.endsWith('/')) f = path.join(f, 'index.html');
      fs.readFile(f, (e, b) => { if (e) { rsp.writeHead(404); return rsp.end(); } rsp.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); rsp.end(b); });
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

// Stub for window.CLB: the manager's phone, a café with 30 staff logins. The test feeds work logs through
// window.__work, decides whether saves are refused (window.__refuse) and what access() answers (window.__access).
function stub() {
  const staff = {}; for (let i = 0; i < 30; i++) staff['s' + i] = { u: 'staff' + i + '-abcd', n: 'Staff ' + i, at: 1 };
  staff.bo = { u: 'bo-abcd', n: 'Bo', at: 1 }; staff.ana = { u: 'ana-abcd', n: 'Ana', at: 1 };
  window.__access = { ok: true, owner: true, staff, code: 'abcd', members: ['ownerUid', ...Object.keys(staff)], v: 3 };
  const noop = async () => {};
  window.CLB = new Proxy({
    current: async () => ({ uid: 'ownerUid', email: 'boss@example.com', kind: 'owner', name: 'boss@example.com', verified: true }),
    access: async () => window.__access,
    load: async () => null, watch: async () => () => {},
    transact: async fn => { if (window.__refuse) throw Object.assign(new Error('refused'), { code: 'permission-denied' }); window.__saved = fn(null); return window.__saved; },
    watchWork: async cb => { window.__work = cb; return () => {}; },
  }, { get: (o, k) => k in o ? o[k] : k === 'then' ? undefined : noop });
  try { localStorage.setItem('clbTour:boss', '1'); localStorage.setItem('cafeLabBusinessInstallHide', '1'); localStorage.setItem('clbActive', 'ownerUid'); localStorage.setItem('clbUser', 'boss@example.com'); localStorage.setItem('clbKind', 'owner'); } catch (e) {}
}

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const browser = await pw[BROWSER].launch();
  const ctx = await browser.newContext({ serviceWorkers: 'block', ...(BROWSER === 'webkit' ? PHONE : {}) });
  await ctx.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== '127.0.0.1') return r.abort();
    if (u.pathname.endsWith('/cloud.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    return r.continue();
  });
  await ctx.addInitScript(stub);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message.slice(0, 160)));
  page.on('dialog', d => d.dismiss());
  let failures = 0;
  const ok = (cond, msg) => { if (cond) console.log('ok   ' + msg); else { failures++; console.log('FAIL ' + msg); } };
  try {
    await page.goto(base);
    await page.waitForFunction(() => typeof window.__work === 'function', null, { timeout: 15000 });

    // 1. Ana reuses the time of Bo's shot: both shots stay, Bo's unchanged
    const r1 = await page.evaluate(() => {
      const cafe = S.cur, at = new Date(Date.now() - 3600e3).toISOString(), day = dayKey();
      const doc = log => JSON.stringify({ v: 1, cafes: { [cafe]: { log } } });
      const bo = { uid: 'bo', data: doc([{ dose: 18, yield: 36, time: 28, taste: 0, grind: '12', at, day, ok: true }]) };
      window.__work([bo]);
      window.__work([bo, { uid: 'ana', data: doc([{ dose: 99, yield: 99, time: 99, taste: 0, grind: 'TAMPERED', at, day, ok: false }]) }]);
      const log = snapDoc().cafes[cafe].dial.log.filter(e => e.at === at);
      return log.map(e => [e.u, e.by, e.dose, e.grind]);
    });
    ok(r1.some(e => e[0] === 'bo' && e[1] === 'Bo' && e[2] === 18 && e[3] === '12'), "Bo's shot is kept as Bo logged it " + JSON.stringify(r1));
    ok(!r1.some(e => e[0] === 'bo' && e[2] === 99), "Ana's shot with the same time doesn't replace Bo's");

    // 1b. a phone with a wrong clock (or a made-up log) can't wipe today's ticks, freeze the grind setting or tick things for next year
    const rf = await page.evaluate(() => {
      const cafe = S.cur, now = Date.now(), day = dayKey(), wk = isoWeek(new Date()), far = now + 400 * 864e5, farDay = dayKey(far);
      const w = (uid, c) => ({ uid, data: JSON.stringify({ v: 1, cafes: { [cafe]: c } }) });
      const shot = (t, d, grind) => ({ dose: 18, yield: 36, time: 28, taste: 0, grind, at: new Date(t).toISOString(), day: d, ok: true });
      const good = w('bo', { clean: { day, t: { real1: { t: '08:00', at: now - 6e4 } } }, cleanW: { week: wk, t: { weekly1: { t: '08:00', at: now - 6e4 } } }, log: [shot(now - 6e4, day, '11')] });
      const bad = w('ana', { clean: { day: farDay, t: { fake1: { t: '08:00', at: far } } }, cleanW: { week: '2099-W10', t: { fake2: { t: '08:00', at: far } } }, log: [shot(far, farDay, 'FUTURE'), shot(now - 12e4, farDay, '10')] });
      const late = w('s1', { clean: { day, t: { real1: { off: true, at: far } } } });
      window.__work([good, bad, late]);
      const c = snapDoc().cafes[cafe], t = { day: farDay, x: { t: '', at: 1 } }, n = { day, y: { t: '', at: 1 } };
      return { day: c.clean.day === day, real: !!c.clean.real1 && !c.clean.real1.off, week: c.cleanW.week === wk && !!c.cleanW.weekly1, grind: c.dial.lastGrind, future: c.dial.log.some(e => e.grind === 'FUTURE' || e.day === farDay), kept: c.dial.log.some(e => e.grind === '10'),
        merge: [mTicks(t, n), mTicks(n, t)].every(x => x.day === day), order: mTicks({ day: '2026-01-02' }, { day: '2026-01-03' }).day, weeks: mTicks({ week: '2099-W1' }, { week: wk }).week === wk };
    });
    ok(JSON.stringify(rf) === JSON.stringify({ day: true, real: true, week: true, grind: '11', future: false, kept: true, merge: true, order: '2026-01-03', weeks: true }), "dates in the future don't touch today's ticks or the grind setting " + JSON.stringify(rf));

    // 2. 32 logins each send 300 fresh shots: the café stays under the limit, at most 120 shots per login
    const r2 = await page.evaluate(async () => {
      const cafe = S.cur, now = Date.now(), works = [];
      for (const uid of Object.keys(window.__access.staff)) {
        const log = [];
        for (let i = 0; i < 300; i++) { const t = new Date(now - (i + 1) * 60e3); log.push({ dose: 18.5, yield: 37.25, time: 28.5, taste: 0, tamper: 15, grind: 'grind-setting-' + i, at: t.toISOString(), day: dayKey(t.getTime()), ok: true }); }
        works.push({ uid, data: JSON.stringify({ v: 1, cafes: { [cafe]: { log } } }) });
      }
      window.__work(works);
      await new Promise(r => setTimeout(r, 1500)); // the save runs 700 ms after the change
      const log = snapDoc().cafes[cafe].dial.log, per = {};
      log.forEach(e => { per[e.u || ''] = (per[e.u || ''] || 0) + 1; });
      // and a café that is already far too big is trimmed before it is sent
      const big = snapDoc(); big.cafes[cafe].dial.log = Array.from({ length: 12000 }, (_, i) => ({ dose: 18, yield: 36, time: 28, taste: 0, grind: 'x'.repeat(40), at: new Date(now - i * 1000).toISOString(), day: dayKey(), ok: true, by: 'Staff', u: 's' + (i % 30) }));
      return { maxPer: Math.max(...Object.values(per)), saved: window.__saved ? window.__saved.data.length : -1, trimmed: docFields({ doc: big, ts: {} }).data.length };
    });
    ok(r2.maxPer <= 120, 'at most 120 shots per login in the café (' + r2.maxPer + ')');
    ok(r2.saved > 0 && r2.saved < 900000, 'the saved café stays under the 900,000 limit (' + r2.saved + ')');
    ok(r2.trimmed <= 850000, 'an oversized café is trimmed before saving (' + r2.trimmed + ')');

    // 3. a refused save while the manager still has the café: no sign-out, no erase, an error instead
    await page.evaluate(() => { window.__refuse = true; window.__stay = 1; S.cafe = 'Changed ' + Date.now(); save(); });
    await page.waitForTimeout(2000);
    const r3 = await page.evaluate(() => ({ stay: window.__stay, active: localStorage.getItem('clbActive'), state: syncState }));
    ok(r3.stay === 1 && r3.active === 'ownerUid', 'a refused save keeps the manager signed in and the phone intact');
    ok(r3.state === 'error', 'the save shows as failed (' + r3.state + ')');

    // a choice list that the browser closes itself (the phone's back button) must not leave the page unable to scroll
    const free = await page.evaluate(async () => {
      const s = document.createElement('select'); s.innerHTML = '<option>a</option><option>b</option>'; document.querySelector('main').prepend(s);
      Picker.attach(s); s.nextElementSibling.click(); const list = document.querySelector('.pkWrap'), locked = document.documentElement.style.overflow;
      list.close(); await new Promise(r => setTimeout(r, 200)); const out = [locked, document.documentElement.style.overflow, document.querySelectorAll('.pkWrap').length];
      s.nextElementSibling.remove(); s.remove(); return out;
    });
    ok(free.join() === 'hidden,,0', 'the page scrolls again after a choice list closes ' + JSON.stringify(free));

    // ... but when the server says the login was removed, the phone is cleared as before
    const nav = page.waitForEvent('load', { timeout: 15000 }).then(() => true, () => false);
    await page.evaluate(() => { window.__access = { ok: false, reason: 'removed' }; S.cafe = 'Again ' + Date.now(); save(); });
    ok(await nav, 'a removed login is signed out and the page reloads');
  } catch (e) { failures++; console.log('FAIL ' + e.message); }
  if (errors.length) { failures++; console.log('FAIL page errors:', [...new Set(errors)].slice(0, 5)); }
  await browser.close(); srv.close();
  console.log(failures ? `FAILED [${BROWSER}]: ${failures}` : `passed [${BROWSER}]`);
  process.exit(failures ? 1 : 0);
})();
