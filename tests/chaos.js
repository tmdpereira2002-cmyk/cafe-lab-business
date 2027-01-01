// Damaged-data test: stored and synced café data with wrong types and odd keys ("constructor", numbers
// where lists belong, nulls...) must never stop the app. After each change the app must start, every
// screen must draw without falling back to the "couldn't be shown" panel, and the page must report no errors.
// Runs offline (cloud.js is replaced by a stub). Usage: node tests/chaos.js   (E2E_BROWSER=webkit for Safari's engine)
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
const WRONG = ['constructor', 7, [], {}, null, 'valueOf', true, '__proto__', -1e308, [['x']]];
// a small seeded random generator, so a failing round can be repeated
const rng = seed => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
function paths(v, p, out, depth) {
  if (depth > 5 || v === null || typeof v !== 'object') return out;
  for (const k of Object.keys(v)) { out.push(p.concat(k)); paths(v[k], p.concat(k), out, depth + 1); }
  return out;
}
function setPath(o, p, val) { let x = o; for (let i = 0; i < p.length - 1; i++) { if (x[p[i]] === null || typeof x[p[i]] !== 'object') return; x = x[p[i]]; } x[p[p.length - 1]] = val; }

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const browser = await pw[BROWSER].launch();
  let failures = 0, rounds = 0;
  for (const kind of ['owner', 'staff']) {
    const uid = kind === 'owner' ? 'ownerUid' : 'staffUid';
    const ctx = await browser.newContext({ serviceWorkers: 'block', ...(BROWSER === 'webkit' ? PHONE : {}) });
    await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== '127.0.0.1') return r.abort(); if (u.pathname.endsWith('/cloud.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }); return r.continue(); });
    await ctx.addInitScript(stub, { uid, kind });
    await ctx.addInitScript(({ uid, kind }) => { try { localStorage.setItem('clbActive', uid); localStorage.setItem('clbUser', kind === 'owner' ? 'boss@example.com' : 'ana-abcd'); localStorage.setItem('clbKind', kind); } catch (e) {} }, { uid, kind });
    await ctx.addInitScript(() => { try { const r = sessionStorage.getItem('__remote'); if (r) window.__remote = JSON.parse(r); } catch (e) {} });
    const page = await ctx.newPage();
    const pageErrors = []; page.on('pageerror', e => pageErrors.push(e.message.slice(0, 160)));
    page.on('dialog', d => d.dismiss());
    await page.goto(base); await page.waitForTimeout(300);
    // a full café: custom gear, staff with records, dial-in log, ticks, sizes, plan
    const good = await page.evaluate(() => {
      const now = Date.now(), day = dayKey();
      S.cafe = 'Corner'; S.staff = ['Ana', 'Bo']; S.signoff = { Ana: { 0: 'ok', 1: 'ask' } }; S.quiz = { Ana: { 1: true } }; S.milkSeen = { Ana: [1, 2] }; S.signAt = { Ana: { 0: now } };
      S.customM = [{ id: 'my-m1', brand: 'Acme', name: 'One', type: ['hx'], groups: '2', feat: ['vol', 'pid'], note: 'n', own: true }];
      S.customG = [{ id: 'my-g1', brand: 'Acme', name: 'Mill', burr: '64 mm flat', adj: 'dial', feat: ['gbw'], note: 'n', own: true }];
      S.machine = 'my-m1'; S.grinder = 'my-g1'; S.tamper = { model: 'puq-m2', kg: 20 };
      S.dial = { log: [{ dose: 18, yield: 36, time: 28, taste: 0, grind: '4.5', tamper: 20, mode: 'daily', at: new Date(now).toISOString(), day, by: 'Ana', ok: true }],
        full: [{ dose: 18, yield: 36, time: 28, taste: 0, grind: '4.5', at: new Date(now).toISOString(), day, ok: true }],
        house: { grind: '4.5', dose: 18, yield: 36, lo: 25, hi: 32, temp: 93, pre: 3, profile: 'flat', tamper: 20, beans: 'Beans', at: new Date(now).toISOString(), by: 'manager' },
        history: [{ grind: '4.5', dose: 18, yield: 36, lo: 25, hi: 32, temp: 93, pre: 3, profile: 'flat', tamper: 20, beans: 'Beans', at: new Date(now).toISOString(), by: 'manager' }],
        target: { dose: 18, yield: 36, lo: 25, hi: 32 }, sps: 2, every: 7, lastGrind: '4.5' };
      S.clean = { day: new Date().toISOString().slice(0, 10) }; const r = S.routines.find(x => !x.weekly); if (r && r.items[0]) S.clean[r.items[0].id] = { t: '08:00', by: 'Ana', at: now };
      S.filter = { on: true, brewer: 'moccamaster', grinder: 'ek43' }; S.coffee = { house: 'x', decaf: 'y' };
      S.costs = { cost: { bag: 28, kg: 1, vat: 9 }, ratio: { dose: 18, ratio: 2 } }; S.plan = { days: 6, cover: 7, buf: 15 };
      S.menu.forEach(d => { S.plan[d.id] = 20; }); S.menu[0].sizes = [{ label: 'Small', size: '100', dose: 9, yield: 18, milk: 0, price: 2 }];
      S.menu[0].layers = [['esp', 0.5], ['milk', 0.5]]; S.opts.milks.push({ n: 'Oat', p: 0.5 });
      stashCafe(); save(); return JSON.parse(JSON.stringify(S));
    });
    // bean freshness: whole calendar days, and a roast date in the future is refused instead of shown as negative days
    const fresh = await page.evaluate(() => { toolsHTML(); const at = n => CALCS.fresh({ date: dayKey(Date.now() - n * 864e5), rest: 7 }); return [at(0), at(10), at(-5), CALCS.fresh({ date: 'x', rest: 7 })]; });
    if (!/>0</.test(fresh[0]) || !/>10</.test(fresh[1]) || !/future/.test(fresh[2]) || !/roast date/.test(fresh[3])) { failures++; console.log(`FAIL ${kind} bean freshness:`, fresh); }
    // machine types are looked up with own(): a saved type such as "constructor" must not show code
    const mt = await page.evaluate(() => mtype({ type: ['constructor', 'hx', 'toString', '__proto__'] }));
    if (!mt || /function|native|object/i.test(mt)) { failures++; console.log(`FAIL ${kind} machine type names:`, mt); }
    const all = paths(good, [], [], 0).filter(p => !['role', 'section', 'savedAt'].includes(p[0]));
    const cases = [];
    // every top-level field (global and the open café's copy), each with every wrong value
    for (const v of WRONG) cases.push({ name: 'top-level = ' + JSON.stringify(v), muts: Object.keys(good).filter(k => !['role', 'section', 'savedAt', 'cafes', 'cur'].includes(k)).map(k => [[k], v]) });
    for (const v of WRONG) cases.push({ name: 'café copy = ' + JSON.stringify(v), muts: Object.keys(good.cafes[good.cur]).map(k => [['cafes', good.cur, k], v]) });
    // random deep changes
    const rand = rng(kind === 'owner' ? 7 : 11);
    for (let i = 0; i < 25; i++) { const m = []; for (let j = 0; j < 30; j++) m.push([all[Math.floor(rand() * all.length)], WRONG[Math.floor(rand() * WRONG.length)]]); cases.push({ name: 'random #' + i, muts: m }); }
    // whole structures replaced
    for (const v of WRONG) cases.push({ name: 'cafes = ' + JSON.stringify(v), muts: [[['cafes'], v]] });
    for (const c of cases) for (const via of ['storage', 'sync']) {
      if (via === 'sync' && kind !== 'owner' && !c.name.startsWith('random')) continue;
      rounds++;
      const bad = JSON.parse(JSON.stringify(good)); c.muts.forEach(([p, v]) => setPath(bad, p, JSON.parse(JSON.stringify(v))));
      pageErrors.length = 0;
      if (via === 'storage') await page.evaluate(({ bad, key }) => { localStorage.setItem(key, JSON.stringify(bad)); window.name = ''; }, { bad, key: 'cafeWork:' + uid });
      else await page.evaluate(({ good, bad, key }) => {
        // the server's copy is newer for every field, so the damaged values win the merge
        localStorage.setItem(key, JSON.stringify(good));
        const doc = { g: Object.fromEntries(Object.entries(bad).filter(([k]) => !PER_CAFE.includes(k) && !LOCAL_KEYS.includes(k))), cafes: bad.cafes };
        const ts = {}; Object.keys(doc.g).forEach(k => { ts['g' + SEP + k] = 9e12; });
        if (doc.cafes && typeof doc.cafes === 'object') Object.entries(doc.cafes).forEach(([id, c]) => { if (c && typeof c === 'object') Object.keys(c).forEach(k => { ts['c' + SEP + id + SEP + k] = 9e12; }); });
        sessionStorage.setItem('__remote', JSON.stringify({ data: JSON.stringify({ doc, ts }), by: 'other', updatedAt: 1 }));
      }, { good, bad, key: 'cafeWork:' + uid });
      await page.reload(); await page.waitForTimeout(250);
      const res = await page.evaluate(async ({ kind }) => {
        const out = { started: !!window.__clbOK && !document.getElementById('startFail'), synced: !!window.__synced, failed: [] };
        if (!out.started) return out;
        const roles = kind === 'owner' ? ['boss', 'trainee'] : ['trainee'];
        for (const role of roles) for (const [sec] of MENUS[role]) {
          try { S.role = role; S.dialMode = 'daily'; S.section = sec; go(); } catch (e) { out.failed.push(sec + ' threw ' + e.message); }
          if (document.getElementById('viewFail')) out.failed.push(role + '/' + sec);
        }
        if (kind === 'owner') { S.role = 'boss'; S.dialMode = 'full'; S.section = 'dial'; go(); if (document.getElementById('viewFail')) out.failed.push('dialFull'); }
        const tries = { showDrink: () => showDrink(S.menu[0] && S.menu[0].id), editDrink: () => S.menu[0] && editDrink(S.menu[0]), editPrices: () => editPrices(), editOpts: () => editOpts(), menuBoard: () => menuBoard(), lesson: () => openLesson(S.me || S.staff[0] || 'X', 1), milkLesson: () => openLesson(S.me || S.staff[0] || 'X', 7) };
        for (const [n, t] of Object.entries(tries)) { try { t(); } catch (e) { out.failed.push(n + ': ' + e.message); } try { $('#dlg').close(); } catch (e) {} }
        out.errs = window.__errs; return out;
      }, { kind });
      await page.evaluate(() => sessionStorage.removeItem('__remote'));
      const problems = (res.started ? [] : ['did not start']).concat(via === 'sync' && !res.synced ? ['the damaged server copy never arrived'] : []).concat(res.failed || [], (res.errs || []).map(e => 'error: ' + e), pageErrors.map(e => 'page: ' + e));
      if (problems.length) { failures++; console.log(`FAIL ${kind} ${via} ${c.name}:`, [...new Set(problems)].slice(0, 6)); }
    }
    await ctx.close();
  }
  console.log(failures ? `${failures} of ${rounds} rounds failed` : `ok   ${rounds} rounds: the app started and drew every screen each time`);
  await browser.close(); srv.close();
  process.exit(failures ? 1 : 0);
})();
