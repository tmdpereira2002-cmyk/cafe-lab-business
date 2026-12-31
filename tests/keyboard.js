// What you type stays above the on-screen keyboard (keyboard.js, the same file as in the Café Lab home app).
// A test browser has no real keyboard, so its two kinds are imitated: one that slides over the page (iPhone, iPad, Chrome on
// Android) and one that makes the page smaller (some other Android browsers). Runs offline. Usage: node tests/keyboard.js
const http = require('http'), fs = require('fs'), path = require('path'), pw = require('playwright');
const BROWSER = process.env.E2E_BROWSER || 'chromium', ROOT = path.resolve(__dirname, '..'), SHOTS = process.env.SHOTS;
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((req, rsp) => {
  let f = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(ROOT)) { rsp.writeHead(403); return rsp.end(); }
  fs.readFile(f, (e, b) => { if (e) { rsp.writeHead(404); return rsp.end(); } rsp.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); rsp.end(b); });
});
const DEVICES = [['iPhone', 390, 664, 336], ['small Android phone', 360, 640, 290], ['phone on its side', 844, 390, 210], ['iPad', 820, 1106, 400], ['tablet on its side', 1180, 800, 420], ['Android, page gets smaller', 360, 740, 290, true], ['iPhone, Safari moves the page', 390, 664, 336, false, 250]];
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await pw[BROWSER].launch(), errors = []; let failures = 0, fields = 0;
  const ok = (good, msg) => { if (good) console.log('ok   ' + msg); else { failures++; console.log('FAIL ' + msg); } };
  await Promise.all(DEVICES.map(async ([name, width, height, kb, shrinks, moves = 0]) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, hasTouch: true, reducedMotion: 'reduce' });
    await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== '127.0.0.1') return r.abort(); if (u.pathname.endsWith('/cloud.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }); return r.continue(); });
    await ctx.addInitScript(() => {
      const real = window.visualViewport, v = Object.assign(new EventTarget(), { kb: 0, offsetTop: 0, offsetLeft: 0, scale: 1, moves: 0, eye: () => v.pageTop + document.documentElement.getBoundingClientRect().top });
      Object.defineProperties(v, { height: { get: () => innerHeight - v.kb }, width: { get: () => innerWidth }, pageTop: { get: () => scrollY + (v.moves ? 0 : v.offsetTop) } });
      real.addEventListener('resize', () => v.dispatchEvent(new Event('resize')));
      Object.defineProperty(window, 'visualViewport', { value: v });
      window.keys = h => { v.kb = h; v.offsetTop = h ? v.moves : 0; v.dispatchEvent(new Event('resize')); };
      // iPhone: Safari reports that it moved the page, but its measurements moved along, and fixed windows are drawn that much higher
      window.iPhone = n => { v.moves = n; const st = document.createElement('style'); st.textContent = `html.kbOpen dialog[open]{translate:0 -${n}px}`; document.head.append(st); };
      ['clbTour:boss', 'clbTour:trainee', 'cafeLabBusinessInstallHide'].forEach(k => localStorage.setItem(k, '1'));
    });
    const p = await ctx.newPage(), hidden = []; p.on('pageerror', e => errors.push(e.message.slice(0, 200)));
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => window.__clbOK); if (moves) await p.evaluate(n => iPhone(n), moves);
    const keyboard = async up => { if (shrinks) await p.setViewportSize({ width, height: up ? height - kb : height }); else await p.evaluate(h => keys(h), up ? kb : 0); await p.waitForTimeout(80); };
    const look = sel => p.locator(sel).first().evaluate(e => { const r = e.getBoundingClientRect(), v = visualViewport, hit = document.elementFromPoint(Math.max(1, Math.min(innerWidth - 2, r.left + r.width / 2)), r.top + Math.min(r.height / 2, 20)); return r.top >= v.eye() - 1 && Math.min(r.bottom, r.top + 60) <= v.eye() + v.height + 1 && !!hit && (hit === e || !!hit.closest('label')?.contains(e)); });
    const seen = async sel => { for (let i = 0; i < 12; i++) { if (await look(sel)) return true; await p.waitForTimeout(60); } return false; }; // a phone needs a moment to settle too
    let n = 0;
    const each = async where => {
      const count = await p.evaluate(() => { const top = [...document.querySelectorAll('dialog[open]')].pop() || document.querySelector('#loginGate') || document.body; let n = 0; document.querySelectorAll('[data-kbt]').forEach(e => e.removeAttribute('data-kbt')); top.querySelectorAll('input,textarea').forEach(e => { if (!/^(button|checkbox|radio|range|file|color|date|hidden)$/.test(e.type) && !e.readOnly && !e.disabled && e.checkVisibility()) e.dataset.kbt = n++; }); return n; });
      for (const f of await p.evaluate(() => [...document.querySelectorAll('[data-kbt]')].filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.id || e.outerHTML.slice(0, 90)))) hidden.push([where, 'iPhones zoom in on letters under 16px', f]);
      // the first, the last and a spread in between: long lists repeat the same row
      const step = Math.max(1, Math.floor(count / 8));
      for (let i = 0; i < count; i = i < count - 1 ? Math.min(count - 1, i + step) : count) { const sel = `[data-kbt="${i}"]`; if (!(await p.locator(sel).count())) continue;
        await p.locator(sel).evaluate(e => e.focus()); await keyboard(true); n++; fields++;
        if (!(await seen(sel))) hidden.push([where, await p.locator(sel).evaluate(e => e.id || e.outerHTML.slice(0, 90))]);
        if (SHOTS && i === 0) await p.screenshot({ path: path.join(SHOTS, `biz-${name}-${where}.png`.replace(/[ ,]+/g, '-')) });
        if (i % 2) { await p.evaluate(() => document.activeElement.blur()); await keyboard(false); } }
      await p.evaluate(() => document.activeElement.blur()); await keyboard(false); await p.waitForTimeout(420); };
    await p.waitForSelector('#lgUser'); await each('sign in'); await p.click('[data-m="up"]'); await each('new café');
    await p.click('[data-m="in"]'); await p.click('#lgLook'); await p.waitForSelector('.today');
    const menus = await p.evaluate(() => ['boss', 'trainee'].flatMap(r => MENUS[r].map(([s]) => [r, s])));
    for (const [role, s] of menus) { await p.evaluate(([role, s]) => { S.role = role; S.section = s; go(); document.querySelectorAll('#view details').forEach(d => { d.open = true; }); }, [role, s]); await each(role + ' ' + s); }
    await p.evaluate(() => { S.role = 'boss'; S.section = 'recipes'; go(); });
    for (const w of ['editDrink(S.menu[0])', 'editPrices()', 'editOpts()', 'setCode()']) { await p.evaluate(w => { ({ 'editDrink(S.menu[0])': () => editDrink(S.menu[0]), 'editPrices()': editPrices, 'editOpts()': editOpts, 'setCode()': setCode })[w](); }, w); await each(w.replace(/\(.*/, '')); await p.evaluate(() => document.querySelector('#dlg').close()); }
    ok(n > 20 && !hidden.length, `${name}: ${n} fields, all above the keyboard ${hidden.length ? JSON.stringify(hidden) : ''}`);
    ok(await p.evaluate(() => !document.documentElement.className.includes('kb') && getComputedStyle(document.querySelector('#bnav')).visibility === 'visible'), `${name}: all back when the keyboard closes`);
    await ctx.close();
  }));
  ok(!errors.length, 'no script errors ' + [...new Set(errors)]);
  await browser.close(); srv.close(); console.log(failures ? failures + ' failed' : `all good, ${fields} fields`); process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
