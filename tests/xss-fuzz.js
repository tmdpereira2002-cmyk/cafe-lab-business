// XSS regression test: every string (and, in a second pass, every number) in the café state is replaced
// with an HTML payload, then every screen and pop-up is drawn as manager and as barista.
// Nothing may execute, and the Content-Security-Policy must not report any violation. Runs offline: cloud.js is replaced by a stub, nothing leaves 127.0.0.1.
// Usage: node tests/xss-fuzz.js   (E2E_BROWSER=webkit runs it in Safari's engine on an emulated iPhone)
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

// Stub for window.CLB (the real one talks to Firebase). The café is "owned" by this device.
function stub({ uid, kind }) {
  window.__hits = []; window.__hit = t => window.__hits.push(String(t));
  window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI));
  const me = { uid, email: kind === 'owner' ? 'boss@example.com' : 'ana-abcd@staff.cafelab.invalid', kind, name: kind === 'owner' ? 'boss@example.com' : 'Ana', verified: true };
  const noop = async () => {};
  // the staff list, the old team login and a barista's work log carry payloads too
  const P = p => `"'><img src=x onerror="__hit('${p}')">`, now = Date.now(), day = new Date().toISOString().slice(0, 10);
  const staff = { [uid]: { u: P('meta.u'), n: kind === 'owner' ? 'Ana' : P('meta.n'), at: now }, other: { u: P('meta.u2'), n: P('meta.n2'), at: now } };
  const work = { v: 1, cafes: { c1: { log: [{ dose: 18, yield: 36, time: 28, taste: 0, grind: P('w.grind'), mode: P('w.mode'), at: new Date(now - 1000).toISOString(), day, ok: true, by: P('w.by') }],
    clean: { day, t: { open0: { t: P('w.t'), at: now, by: P('w.tb') } } }, cleanW: { week: P('w.week'), t: {} }, quiz: { 1: now, [P('w.qk')]: now }, milk: [P('w.milk')] } } };
  window.CLB = new Proxy({
    current: async () => me, access: async () => ({ ok: true, owner: kind === 'owner', team: { uid: 't', username: P('meta.team') }, staff, code: 'abcd', members: [uid, 'other'], v: 3 }),
    load: async () => null, watch: async () => () => {}, transact: async () => null,
    watchWork: async cb => { setTimeout(() => cb([{ uid: 'other', data: JSON.stringify(work), updatedAt: now }, { uid: 'stranger', data: JSON.stringify(work) }]), 50); return () => {}; },
  }, { get: (o, k) => k in o ? o[k] : k === 'then' ? undefined : noop }); // not a promise: cloudReady() resolves with it
  try { localStorage.setItem('clbTour:boss', '1'); localStorage.setItem('clbTour:trainee', '1'); localStorage.setItem('cafeLabBusinessInstallHide', '1'); } catch (e) {}
}

const SKIP = new Set(['role', 'section', 'lang', 'cur', 'lastSec', 'dialMode', 'savedAt', 'me']);
function poison(state, numbers) {
  let n = 0;
  const P = p => `"'><img src=x onerror="__hit('${p.replace(/'/g, '')}')">`;
  const walk = (v, p, depth) => {
    if (typeof v === 'string') return P(p + '#' + (n++));
    if (numbers && typeof v === 'number') return P(p + '#' + (n++));
    if (Array.isArray(v)) return v.map((x, i) => walk(x, p + '.' + i, depth + 1));
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) { if (depth === 0 && SKIP.has(k)) { o[k] = v[k]; continue; } o[k] = walk(v[k], p + '.' + k, depth + 1); } return o; }
    return v;
  };
  return walk(state, 'S', 0);
}

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const browser = await pw[BROWSER].launch();
  let failures = 0;
  for (const numbers of [false, true]) for (const kind of ['owner', 'staff']) {
    const uid = kind === 'owner' ? 'ownerUid' : 'staffUid';
    const ctx = await browser.newContext({ serviceWorkers: 'block', ...(BROWSER === 'webkit' ? PHONE : {}) });
    await ctx.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.hostname !== '127.0.0.1') return r.abort();
      if (u.pathname.endsWith('/cloud.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
      return r.continue();
    });
    await ctx.addInitScript(stub, { uid, kind });
    await ctx.addInitScript(({ uid, kind }) => { try { localStorage.setItem('clbActive', uid); localStorage.setItem('clbUser', kind === 'owner' ? 'boss@example.com' : 'Ana'); localStorage.setItem('clbKind', kind); } catch (e) {} }, { uid, kind });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message.slice(0, 140)));
    page.on('dialog', d => d.dismiss());
    await page.goto(base);
    await page.waitForTimeout(400);
    // build a rich state: a custom machine and grinder, a staff member with every kind of record
    await page.evaluate(() => {
      const now = Date.now(), day = dayKey();
      S.cafe = 'Corner'; S.staff = ['Ana', 'Bo']; S.signoff = { Ana: { 0: 'ok', 1: 'ask' } }; S.quiz = { Ana: { 1: true } }; S.milkSeen = { Ana: [1, 2] };
      S.customM = [{ id: 'my-m1', brand: 'Acme', name: 'One', type: ['hx'], groups: '2', feat: ['vol', 'pid'], note: 'n' }];
      S.customG = [{ id: 'my-g1', brand: 'Acme', name: 'Mill', burr: '64 mm flat', adj: 'dial', feat: ['gbw'], note: 'n' }];
      S.machine = 'my-m1'; S.grinder = 'my-g1'; S.tamper = { model: 'puq-m2', kg: 20 };
      S.dial = { log: [{ dose: 18, yield: 36, time: 28, taste: 0, grind: '4.5', tamper: 20, mode: 'daily', at: new Date(now).toISOString(), day, by: 'Ana', ok: true }],
        full: [{ dose: 18, yield: 36, time: 28, taste: 0, grind: '4.5', at: new Date(now).toISOString(), day, ok: true }],
        house: { grind: '4.5', dose: 18, yield: 36, lo: 25, hi: 32, temp: 93, pre: 3, profile: 'flat', tamper: 20, beans: 'Beans', at: new Date(now).toISOString(), by: 'manager' },
        history: [{ grind: '4.5', dose: 18, yield: 36, lo: 25, hi: 32, temp: 93, pre: 3, profile: 'flat', tamper: 20, beans: 'Beans', at: new Date(now).toISOString(), by: 'manager' }],
        target: { dose: 18, yield: 36, lo: 25, hi: 32 }, sps: 2, every: 7, lastGrind: '4.5' };
      S.clean = { day: new Date().toISOString().slice(0, 10) }; const r = S.routines.find(x => !x.weekly); if (r && r.items[0]) S.clean[r.items[0].id] = { t: '08:00', by: 'Ana', at: now };
      S.filter = { on: true, brewer: 'moccamaster', grinder: 'ek43' }; S.coffee = { house: 'x', decaf: 'y' };
      S.costs = { cost: { bag: 28, kg: 1, vat: 9 }, ratio: { dose: 18, ratio: 2 } }; S.plan = { days: 6, cover: 7, buf: 15 };
      S.menu.forEach(d => { S.plan[d.id] = 20; }); S.menu[0].sizes = [{ label: 'Small', size: '100', dose: 9, yield: 18, milk: 0, price: 2 }, { label: 'Big', size: '200', dose: 18, yield: 36, milk: 10, price: 3 }];
      S.menu[0].layers = [['esp', 0.5], ['milk', 0.5]]; S.menu[0].hidden = false; S.opts.milks.push({ n: 'Oat', p: 0.5 });
      save();
    });
    const state = await page.evaluate(() => JSON.parse(JSON.stringify(S)));
    const bad = poison(state, numbers);
    if (kind === 'staff') bad.me = bad.staff[0];
    await page.evaluate(({ bad, key }) => { localStorage.setItem(key, JSON.stringify(bad)); }, { bad, key: 'cafeWork:' + uid });
    await page.reload();
    await page.waitForTimeout(400);
    const roles = kind === 'owner' ? ['boss', 'trainee'] : ['trainee'];
    for (const role of roles) {
      const secs = await page.evaluate(role => (MENUS[role] || []).map(x => x[0]), role);
      for (const sec of secs.concat(role === 'boss' ? ['dialFull'] : [])) {
        await page.evaluate(({ role, sec }) => { try { S.role = role; if (sec === 'dialFull') { S.dialMode = 'full'; S.section = 'dial'; } else { S.dialMode = 'daily'; S.section = sec; } go(); } catch (e) { window.__err = (window.__err || []).concat(sec + ': ' + e.message) } }, { role, sec });
        await page.waitForTimeout(60);
      }
      // pop-ups
      await page.evaluate(role => {
        const tries = [() => showDrink(S.menu[0].id), () => editDrink(S.menu[0]), () => editPrices(), () => editOpts(), () => menuBoard(), () => pickTemplate(), () => openLesson(S.me || S.staff[0], 1), () => openLesson(S.me || S.staff[0], 7), () => openKTopic(0)];
        for (const t of tries) { try { t(); } catch (e) { window.__err = (window.__err || []).concat(String(e.message)) } try { $('#dlg').close() } catch (e) {} }
      }, role);
      await page.waitForTimeout(100);
    }
    // the poisoned server data must really have arrived (staff list and team login from access(), a colleague's work log)
    const arrived = await page.evaluate(kind => { S.role = kind === 'owner' ? 'boss' : 'trainee'; S.section = kind === 'owner' ? 'setup' : 'account'; go();
      const t = document.body.textContent; return { meta: t.includes(kind === 'owner' ? "__hit('meta.u')" : "__hit('meta.n')"), team: kind !== 'owner' || t.includes("__hit('meta.team')"), work: WORKS.some(w => w.uid === 'other') }; }, kind);
    if (!arrived.meta || !arrived.team || !arrived.work) { failures++; console.log(`FAIL ${kind}${numbers ? ' (numbers too)' : ''}: the stub's server data never reached the app`, arrived); }
    // the newer records (hygiene, fridges, allergens, extra coffees), with hostile names and notes, in every language:
    // Italian and later languages put a translated text together from parts, which is a path of its own
    if (kind === 'owner' && !numbers) {
      const drawn = await page.evaluate(async P => {
        await XL.load('it'); const seen = [];
        for (const l of ['it', 'en', 'nl', 'pt']) {
          const X = P.replace('#', 'new.' + l), now = Date.now();
          S.lang = l; S.staff = [X, 'Bo']; S.me = X; S.cafe = X;
          S.fridges = [{ id: 'milk', name: X, max: 7 }, { id: 'f2', name: { en: X, nl: X, pt: X, it: X }, max: 5 }];
          S.hyg = { log: [[now - 5000, 'tmilk', X, 9, X], [now - 4000, 'tgone', X, 4, X], [now - 3000, 'habc', X, 1]], names: { habc: X, tgone: X } };
          S.beans = [{ id: 'b2', name: X, role: 'guest', dose: 18, yield: 36 }];
          S.menu[0].n = X; S.menu[0].al = [X, 'milk']; S.opts.milks.push({ n: X, p: 1 }); S.opts.extras.push({ n: X, p: 1, al: [X] });
          S = fixState(JSON.parse(JSON.stringify(S)));
          for (const role of ['boss', 'trainee']) {
            for (const [sec] of MENUS[role]) { S.role = role; S.section = sec; go(); await new Promise(r => setTimeout(r, 15)); }
            for (const f of [openHyg, openAlg, () => showDrink(S.menu[0].id)]) { f(); if (f === openHyg) seen.push(dlg.textContent.includes('new.' + l)); await new Promise(r => setTimeout(r, 15)); dlg.close(); }
          }
        }
        return seen;
      }, `"'><img src=x onerror="__hit('#')">`);
      if (drawn.length !== 8 || drawn.includes(false)) { failures++; console.log('FAIL owner: the hostile hygiene record was not drawn in every language', drawn); }
      await page.waitForTimeout(100);
    }
    const hits = await page.evaluate(() => window.__hits);
    const errs = await page.evaluate(() => window.__err || []);
    const csp = await page.evaluate(() => window.__csp);
    if (csp.length) { failures++; console.log(`FAIL ${kind}: CSP violations`, [...new Set(csp)].slice(0, 10)); }
    const tag = `${kind}${numbers ? ' (numbers too)' : ''}`;
    if (hits.length) { failures++; console.log(`FAIL ${tag}: script ran from`, [...new Set(hits)].slice(0, 20)); }
    else console.log(`ok   ${tag}: no payload executed`);
    if (errs.length || errors.length) console.log(`     ${tag}: ${errs.length + errors.length} errors while drawing (robustness, not XSS):`, [...new Set(errs.concat(errors))].slice(0, 6));
    await ctx.close();
  }
  await browser.close(); srv.close();
  process.exit(failures ? 1 : 0);
})();
