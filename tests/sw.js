// Service-worker check (offline, local only): the app opens offline from the cache, a new release
// reaches an online phone on the next launch, and a hanging network falls back to the cache in ~3 s.
// Usage: node tests/sw.js   (E2E_BROWSER=webkit runs it in Safari's engine on an emulated iPhone)
const http = require('http'), fs = require('fs'), path = require('path');
const pw = require('playwright');
const BROWSER = process.env.E2E_BROWSER || 'chromium';
const { defaultBrowserType, ...PHONE } = pw.devices['iPhone 15'];
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
let release = 'A', hang = false, swRev = 0, down = false;
const srv = http.createServer((req, rsp) => {
  if (down) return req.socket.destroy(); // server unreachable, like a phone without signal
  const u = new URL(req.url, 'http://x');
  let f = path.join(ROOT, decodeURIComponent(u.pathname));
  if (!f.startsWith(ROOT)) { rsp.writeHead(403); return rsp.end(); }
  if (u.pathname.endsWith('/')) f = path.join(f, 'index.html');
  fs.readFile(f, (e, b) => {
    if (e) { rsp.writeHead(404); return rsp.end(); }
    if (f.endsWith('sw.js')) b = Buffer.from(b.toString().replace(/const VERSION="([^"]+)"/, `const VERSION="$1-${swRev}"`));
    if (f.endsWith('index.html')) b = Buffer.from(b.toString().replace('<title>', `<meta name="release" content="${release}"><title>`));
    const send = () => { rsp.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }); rsp.end(b); };
    if (hang && f.endsWith('index.html')) setTimeout(send, 8000); else send();
  });
});
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const ctx = await pw[BROWSER].launchPersistentContext('', BROWSER === 'webkit' ? PHONE : {});
  await ctx.route('**/*', r => new URL(r.request().url()).hostname !== '127.0.0.1' ? r.abort() : r.continue());
  const page = await ctx.newPage();
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  ok(!(await page.$('.updBar')), 'no update notice on the first visit');
  await page.reload();
  ok(await page.evaluate(() => !!navigator.serviceWorker.controller), 'service worker controls the page');
  const rel = () => page.evaluate(() => (document.querySelector('meta[name=release]') || {}).content);
  release = 'B';
  await page.reload();
  ok(await rel() === 'B', 'online: a new release shows on the next launch (got ' + await rel() + ')');
  // WebKit's offline emulation also blocks the service worker's cache, so there the server goes away instead
  const offline = on => BROWSER === 'webkit' ? (down = on) : ctx.setOffline(on);
  await offline(true);
  await page.reload();
  const appUp = () => page.waitForFunction(() => typeof VIEWS === 'object' && !!document.querySelector('#view'), null, { timeout: 8000 }).then(() => true, () => false);
  { const up = await appUp(), r = await rel().catch(e => 'error ' + e.message.slice(0, 80)); ok(up && r === 'B', `offline: the app opens from the cache (release ${r}, app ${up ? 'up' : 'not up: ' + (await page.evaluate(() => document.body ? document.body.innerText.slice(0, 120) : 'no body').catch(e => e.message.slice(0, 80)))})`); }
  await offline(false);
  hang = true; release = 'C';
  const t0 = Date.now();
  await page.reload();
  const dt = Date.now() - t0;
  ok(await rel() === 'B' && dt < 6500, `hanging network: cached copy after ${dt} ms`);
  hang = false;
  await new Promise(r => setTimeout(r, 6000)); // let the late answer land in the cache
  await page.reload();
  ok(await rel() === 'C', 'after the hang: the new release is served');
  // other pages are cached under their own address, never as the app
  await page.goto(base + 'manifest.webmanifest');
  await page.goto(base);
  ok(await page.evaluate(() => typeof VIEWS === 'object'), 'app still opens after visiting another file');
  // a new service worker taking over an open page shows the reload notice
  swRev++;
  await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
  ok(await page.waitForSelector('.updBar', { timeout: 10000 }).then(() => true, () => false), 'update notice appears when a new version takes over');
  await ctx.close(); srv.close();
});
