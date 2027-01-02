// The café's records and extras (cafe-plus.js): hygiene record, allergens, more coffees, shot timer, weekly card,
// example café, adding a barista. Runs offline (cloud.js is replaced by a stub). Usage: node tests/plus.js
const http = require('http'), fs = require('fs'), path = require('path');
const pw = require('playwright');
const BROWSER = process.env.E2E_BROWSER || 'chromium';
const { defaultBrowserType, ...PHONE } = pw.devices['iPhone 15'];
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((req, rsp) => {
  const u = new URL(req.url, 'http://x'); let f = path.join(ROOT, decodeURIComponent(u.pathname));
  if (!f.startsWith(ROOT)) { rsp.writeHead(403); return rsp.end(); }
  fs.readFile(f, (e, b) => { if (e) { rsp.writeHead(404); return rsp.end(); } rsp.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); rsp.end(b); });
});
const BAD = '<img src=x onerror=window.__xss=1>';
function stub(uid) {
  try { ['clbTour:boss', 'clbTour:trainee', 'cafeLabBusinessInstallHide'].forEach(k => localStorage.setItem(k, '1')); } catch (e) {}
  if (!uid) return;
  const noop = async () => {}; let n = 0;
  window.CLB = new Proxy({
    current: async () => ({ uid, kind: 'owner', name: 'boss@example.com', verified: true }), access: async () => ({ ok: true, owner: true, staff: {}, code: 'abcd', members: [uid], v: 3 }),
    load: async () => null, transact: async () => null, watch: async () => () => {}, watchWork: async () => () => {},
    makeStaffLogin: async (name, pw) => { window.__made = [name, pw]; return { uid: 'st' + (++n), username: name.toLowerCase() + '-abcde', name }; },
    removeStaff: async u => { if (window.__offline) throw Object.assign(new Error('x'), { code: 'network-request-failed' }); window.__removed = u; },
  }, { get: (o, k) => k in o ? o[k] : k === 'then' ? undefined : noop });
  localStorage.setItem('clbActive', uid); localStorage.setItem('clbUser', 'boss@example.com'); localStorage.setItem('clbKind', 'owner');
}
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await pw[BROWSER].launch(), errors = []; let failures = 0;
  const ok = (good, msg, got) => { if (good) console.log('ok   ' + msg); else { failures++; console.log('FAIL ' + msg, got === undefined ? '' : JSON.stringify(got)); } };
  async function open(uid, size, now) {
    const ctx = await browser.newContext({ serviceWorkers: 'block', acceptDownloads: true, ...(BROWSER === 'webkit' ? PHONE : {}), viewport: size || { width: 390, height: 844 } });
    await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== '127.0.0.1') return r.abort(); if (u.pathname.endsWith('/cloud.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }); return r.continue(); });
    await ctx.addInitScript(stub, uid);
    const p = await ctx.newPage(); p.on('console', m => m.type() === 'error' && process.env.DEBUG && console.log(m.text().slice(0, 400))); p.on('pageerror', e => errors.push(e.message.slice(0, 200)));
    if (now) await p.clock.install({ time: new Date(now) });
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => window.__clbOK);
    return p;
  }
  const show = (p, s, role = 'boss') => p.evaluate(([s, role]) => { S.role = role; S.section = s; go(); }, [s, role]);

  /* found by the night test of 2 January 2027 */
  {
    const p = await open(''); await p.click('#lgLook'); await p.waitForSelector('.today');
    const wide = await p.evaluate(() => { const N = 'a'.repeat(200), o = []; S.cafe = N; S.staff = [N, 'Ana']; S.me = N; S.signoff = { [N]: {} }; S.menu[0].name = N; S.beans[0].name = N; S.routines[0].items[0].t = N; for (const role of ['boss', 'trainee']) for (const [s] of MENUS[role]) { S.role = role; S.section = s; go(); if (document.documentElement.scrollWidth > innerWidth) o.push([role, s, document.documentElement.scrollWidth]); } return o; });
    ok(!wide.length, 'a very long name never makes a screen too wide', wide);
    ok(await p.evaluate(() => !/NaN|Infinity/.test(cupSVG({ cup: 'mug', layers: [['milk', 1 / 0], ['esp', .3]] })) && isNaN(num('1e9999')) && num('18,5') === 18.5), 'an impossible number never breaks the picture of a drink');
    ok(await p.evaluate(() => { openDlg('', '<h2>' + 'a'.repeat(200) + '</h2>'); const d = document.querySelector('dialog[open]'), good = d.scrollWidth <= d.clientWidth; d.close(); return good; }), 'a very long name fits in a window');
    ok(await p.evaluate(async () => { const set = Storage.prototype.setItem; DEMO = false; Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; localOnlySave(); await new Promise(r => setTimeout(r, 50)); Storage.prototype.setItem = set; DEMO = true; return /no space left/.test(document.querySelector('.toastA')?.textContent); }), 'a phone without space says that nothing was saved');
    await p.context().close();
    const q = await open(''); await q.click('[data-lglang="it"]'); await q.click('#lgLook'); await q.waitForFunction(() => S.lang === 'it' && /Oggi/.test(document.querySelector('#bnav').innerText)); ok(true, 'opening the example while a language is still loading shows it in that language'); await q.context().close();
  }
  { // the language picked before signing in is still there after closing the app
    const q = await open(''); await q.click('[data-lglang="pt"]'); await q.waitForFunction(() => S.lang === 'pt'); await q.reload(); await q.waitForFunction(() => window.__clbOK); ok(await q.evaluate(() => S.lang) === 'pt', 'a language picked on the sign-in screen is kept after reopening'); await q.click('#lgLook'); await q.evaluate(() => useLang('en', go)); await q.evaluate(() => { leaveDemo('up'); }); await q.waitForFunction(() => window.__clbOK && !DEMO && document.querySelector('[data-lglang]')); await q.click('[data-lglang="nl"]'); await q.reload(); await q.waitForFunction(() => window.__clbOK); ok(await q.evaluate(() => S.lang) === 'nl', 'also after the example café was opened'); await q.context().close();
  }
  /* a café that was saved opens again as it was: ticks, team, menu, language (until azul77 one cleaning tick made the app start empty) */
  for (const kind of ['tick', 'damaged']) {
    const p = await open('ownerUid');
    const was = await p.evaluate(kind => {
      const t = Date.now(); S.lang = 'nl'; S.staff = ['Ana', 'Bo']; S.cafe = 'Mijn café'; S.menu = S.menu.slice(0, 3); S.menu[0].name = 'Huisdrank';
      S.hyg = { log: [[t - 5e6, 'cabc', 'ownerUid', 1], [t - 4e6, 'habc', 'ownerUid', 1], [t - 3e6, 'wabc', 'ownerUid', 1], [t - 2e6, 'tfridge', 'ownerUid', 4.5]], names: { cabc: { en: 'Flush', nl: 'Spoel' } } };
      S.dial.log = [{ at: new Date(t - 6e6).toISOString(), day: dayKey(t - 6e6), dose: 18, yield: 36, time: 28, grind: '5', by: 'Ana', c: 'b1' }]; save();
      SYNC.base = snapDoc(); SYNC.ts = {}; keepSync(); window.addEventListener('pagehide', () => { if (kind === 'damaged') localStorage.setItem(KEY, localStorage.getItem(KEY).slice(0, -40)); });
      return JSON.stringify([S.staff, S.cafe, S.menu, S.hyg, S.dial.log]);
    }, kind);
    await p.reload(); await p.waitForFunction(() => window.__clbOK);
    const now = await p.evaluate(() => [S.lang, JSON.stringify([S.staff, S.cafe, S.menu, S.hyg, S.dial.log])]);
    ok(now[1] === was && (kind === 'damaged' || now[0] === 'nl'), kind === 'tick' ? 'a café with ticked tasks opens again exactly as it was saved' : 'when the copy on the phone is damaged, the last copy from the account is used', now);
    const sent = await p.evaluate(() => { const d = snapDoc(); stamp(d); const other = JSON.parse(JSON.stringify(SYNC.base)), m = mergeDocs(d, SYNC.ts, other, {}).doc.cafes.c1; return [m.staff.join(), m.cafe, m.menu.length]; });
    ok(JSON.stringify(sent) === '["Ana,Bo","Mijn café",3]', 'and the account keeps the real café', sent);
    await p.context().close();
  }
  /* the phone's back button */
  {
    const p = await open(''); await p.click('#lgLook'); await p.waitForSelector('.today'); const at = () => p.evaluate(() => S.role + ':' + S.section), back = async () => { await p.evaluate(() => history.back()); await p.waitForTimeout(120); return at(); }, to = s => p.evaluate(s => { S.section = s; go(); }, s), first = await at();
    await to('staff'); await to('recipes'); await to('cost'); ok(await back() === 'boss:recipes', 'back goes to the screen before this one');
    await p.evaluate(() => openDlg('', '<p>x</p>')); ok(await back() === 'boss:recipes' && await p.evaluate(() => !document.querySelector('dialog[open]') && getComputedStyle(document.body).overflow !== 'hidden'), 'back first closes the open window');
    ok(await back() === 'boss:staff' && await back() === first, 'and then goes on, to the first screen'); await to('cost');
    await p.evaluate(() => { S.role = 'trainee'; S.section = null; go(); }); await to('path'); ok(/^trainee/.test(await back()), 'back stays in the barista part'); await p.evaluate(() => history.back()); await p.waitForTimeout(400); ok(await at().then(x => /^trainee/.test(x), () => p.url() === 'about:blank'), 'back never opens the manager part from the barista part');
    await p.context().close();
  }
  /* the example café */
  {
    const p = await open(''); const before = await p.evaluate(() => JSON.stringify(localStorage));
    await p.click('#lgLook'); await p.waitForSelector('.today');
    ok(await p.evaluate(() => !document.querySelector('#loginGate') && !!document.querySelector('#topBar') && !!document.querySelector('#weekCard')), 'look around first: an example café opens without an account');
    const bad = await p.evaluate(async () => { const o = []; for (const l of ['en', 'nl', 'pt']) for (const role of ['boss', 'trainee']) for (const [s] of MENUS[role]) { S.lang = l; S.role = role; S.section = s; go(); const t = document.querySelector('#view').innerText; if (document.querySelector('#viewFail') || /undefined|NaN|\[object/.test(t)) o.push([l, role, s]); if (document.documentElement.scrollWidth > innerWidth) o.push(['wide', l, role, s]); } S.lang = 'en'; return o; });
    ok(!bad.length, 'every screen of the example café works in three languages', bad);
    ok(await p.evaluate(() => { S.role = 'boss'; S.section = 'today'; go(); return JSON.stringify(localStorage); }) === before, 'nothing of the example is saved');
    ok(await p.evaluate(() => { document.querySelector('#roleTrainee').click(); return S.role === 'trainee' && !!document.querySelector('#roleBoss'); }), 'the barista view opens, with a way back');
    await p.click('#roleBoss'); ok(await p.evaluate(() => S.role === 'boss'), 'and back to the manager');
    await p.click('#langBtn'); await p.click('#langMenu [data-lang="nl"]'); ok(await p.evaluate(() => S.cafe === 'Voorbeeldcafé' && !/Example café|House (decaf|blend)/.test(JSON.stringify(S))), 'another language in the example changes its made-up names too'); ok(await p.evaluate(() => { S.section = 'cost'; go(); return [...document.querySelectorAll('#cost input')].every(i => !i.value.includes('.')) && [...document.querySelectorAll('#cost input')].some(i => i.value.includes(',')); }), 'number fields use the decimal comma'); await p.click('#demoUp'); await p.waitForSelector('#loginGate'); ok(await p.evaluate(() => S.lang === 'nl'), 'a language picked in the example stays'); ok(await p.evaluate(() => !!document.querySelector('#lgPass2')), 'create my café goes to the sign-up form');
    await p.context().close();
  }

  const p = await open('ownerUid'), ev = (f, a) => p.evaluate(f, a);
  await ev(() => { S.lang = 'en'; S.staff = ['Ana', 'Bo']; save(); });

  /* hygiene record */
  await show(p, 'routine'); await p.fill('[data-frtemp="milk"]', '4,3'); await p.click('[data-frsave="milk"]');
  ok(await ev(() => { const e = S.hyg.log.slice(-1)[0]; return e[1] === 'tmilk' && e[3] === 4.3 && !!tempsDone(); }), 'a fridge temperature is kept and ticks its task');
  await p.click('[data-fragain="milk"]'); await p.fill('[data-frtemp="milk"]', '9'); await p.click('[data-frsave="milk"]');
  ok(await p.isVisible('#fridgeCard [role=alert]') && await ev(() => S.hyg.log.filter(e => e[1] === 'tmilk').length === 1), 'above the limit: a warning, and a quick correction replaces the first reading');
  await p.click('[data-fragain="milk"]').catch(() => {}); await p.fill('[data-frtemp="milk"]', 'abc').catch(() => {}); await p.click('[data-frsave="milk"]').catch(() => {});
  ok(await ev(() => S.hyg.log.filter(e => e[1] === 'tmilk').every(e => isFinite(e[3]))), 'text is not a temperature');
  await ev(() => document.querySelector('#view input[data-c]').click());
  ok(await ev(() => { const t = S.hyg.log.find(e => e[1][0] !== 't'); return t && t[3] === 1 && !!S.hyg.names[t[1]]; }), 'a tick is copied into the record with its text');
  await ev(() => openHyg());
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#hygPdf')]); const pdf = fs.readFileSync(await dl.path());
  ok(pdf.slice(0, 5).toString() === '%PDF-' && /%%EOF\s*$/.test(pdf.toString('latin1')) && /\.pdf$/.test(dl.suggestedFilename()), 'the record saves as a PDF');
  await ev(() => document.querySelector('#dlg').close());
  const m = await ev(() => { const t = Date.now() - 3 * 864e5, a = { log: [[t, 'tmilk', 'Ana', 4]], names: {} }, b = { log: [[t + 36e5, 'tmilk', 'Bo', 5], [t, 'tmilk', 'Ana', 4]], names: {} }; const x = mHyg(a, b), y = mHyg(b, a), z = mHyg(x, y); return [x.log.length, JSON.stringify(x.log) === JSON.stringify(y.log), JSON.stringify(z.log) === JSON.stringify(x.log)]; });
  ok(String(m) === '2,true,true', 'two phones\' records merge the same way in any order', m);

  /* allergens */
  ok(await ev(() => { const milk = S.menu.find(d => d.key === 'latte'), esp = S.menu.find(d => d.key === 'espresso'); const has = d => JSON.stringify(drinkAlg(d)); return /milk/.test(has(milk)) && !/milk/.test(has(esp)); }), 'a latte lists milk, an espresso doesn\'t', await ev(() => [drinkAlg(S.menu.find(d => d.key === 'latte')), drinkAlg(S.menu.find(d => d.key === 'espresso'))]));
  await ev(() => openAlg()); ok(await ev(() => /milk/i.test(document.querySelector('#dlgBody').innerText)), 'the allergen overview opens'); await ev(() => document.querySelector('#dlg').close());

  /* more coffees */
  await ev(() => { S.dialMode = 'daily'; }); await show(p, 'dial');
  await p.click('[data-beannew="batch"]'); await p.fill('[data-bf="name"]', 'Kenya batch'); await p.fill('[data-bf="lo"]', '4:00'); await p.click('[data-beansave="new"]');
  ok(await ev(() => S.beans.length === 1 && S.beans[0].lo === 240 && curBean() === S.beans[0]), 'the manager adds batch brew with its own target', await ev(() => S.beans));
  const log = async (g, d, y, t, taste) => { await p.fill('#dGrind', g); await p.fill('#dDose', d); await p.fill('#dYield', y); await p.fill('#dTime', t); await p.click(`[data-taste="${taste}"]`); await p.click('#dLog'); return p.innerText('#dOut'); };
  ok(/finer/.test(await log('20', '60', '1000', '3:20', -1)), 'a fast, sour batch: grind finer');
  ok(/On target/.test(await log('19', '60', '1000', '5:00', 0)), 'a good batch is on target');
  ok(await ev(() => !dialOk() && !!dialOk(S.beans[0]) && !S.dial.lastGrind), 'batch brew doesn\'t count as the house espresso');
  await p.click('[data-bean=""]'); await log('4.4', '18', '36', '28', 0);
  ok(await ev(() => !!dialOk() && dialLog().length === 1 && S.dial.lastGrind === '4.4'), 'the house espresso has its own log');
  await p.click('[data-gstep="1"]'); ok(await p.inputValue('#dGrind') === '4.5', 'plus moves the grind by one step'); await p.click('[data-gstep="-1"]'); ok(await p.inputValue('#dGrind') === '4.4', 'minus moves it back');
  await p.click('#dTimer'); await p.waitForTimeout(1200); await ev(() => redraw()); ok(await ev(() => !!shotT && !!document.querySelector('#dTimer.run')), 'the timer keeps running when the screen is redrawn');
  await p.click('#dTimer'); ok(/^[1-3]$/.test(await p.inputValue('#dTime')), 'stopping fills in the time', await p.inputValue('#dTime'));
  await p.click('[data-beanedit]'); await p.click('[data-beandel]'); await p.click('[data-beandel]'); ok(await ev(() => !S.beans.length && dialLog().length === 1), 'removing a coffee leaves the house log alone');

  /* add a barista */
  await show(p, 'staff'); const pass = await p.inputValue('#slPass'); ok(/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/.test(pass), 'a strong password is suggested');
  await p.fill('#slName', 'Cleo'); await p.click('#slMake'); await p.waitForSelector('#slCopy');
  ok(await ev(pw => window.__made[0] === 'Cleo' && window.__made[1] === pw && S.staff.includes('Cleo') && document.querySelector('#slOut').innerText.includes('cleo-abcde') && document.querySelector('#slOut').innerText.includes(pw) && document.querySelector('#slPass').value !== pw, pass), 'one step gives a name, a login and a training list');
  ok(await ev(pw => !JSON.stringify(localStorage).includes(pw), pass), 'the password is not stored on the phone');
  await p.uncheck('#slLogin'); await p.fill('#slName', 'Dirk'); await p.click('#slMake'); ok(await ev(() => S.staff.includes('Dirk') && !loginOf('Dirk')), 'a barista can also be added without a login');
  await ev(() => { window.__offline = true; }); const del = `[data-del="${await ev(() => S.staff.indexOf('Cleo'))}"]`; await p.click(del); await p.click(del); await p.waitForTimeout(300);
  ok(await ev(() => S.staff.includes('Cleo') && !!loginOf('Cleo')), 'offline: the barista stays until the login can be removed');
  await ev(() => { window.__offline = false; VIEWS.staff(); }); await p.click(del); await p.click(del); await p.waitForTimeout(300);
  ok(await ev(() => !S.staff.includes('Cleo') && !loginOf('Cleo') && !!window.__removed), 'removing a barista removes the login too');

  /* damaged and hostile data */
  const hostile = await ev(async BAD => {
    const f = fixState({ cafes: {}, hyg: { log: [[Date.now(), 'tmilk', BAD, 5, BAD], [1, 2], null, ['x', BAD], [Date.now(), BAD, 'a', 1]], names: { tmilk: BAD, [BAD]: 'x', __proto__: 'y' } }, fridges: [{ id: BAD, name: BAD, max: 'x' }, 5, { id: 'milk', name: { en: BAD } }], beans: [{ id: BAD, name: BAD, kind: BAD, lo: 1e9 }, { id: '__proto__', name: 'x', kind: 'batch' }, null, 7], staff: [BAD], menu: [{ id: 'q', name: BAD, al: [BAD, 'milk'], layers: [[BAD, 1]], cup: BAD }] });
    Object.assign(S, f, { cafes: S.cafes, cur: S.cur, lang: 'en' }); ensureCafeDefaults(); const out = [];
    for (const role of ['boss', 'trainee']) for (const [s] of MENUS[role]) { S.role = role; S.section = s; go(); if (document.querySelector('#viewFail')) out.push([role, s]); if (document.querySelector('img[src="x"]')) out.push(['html', role, s]); }
    S.role = 'boss'; S.section = 'dial'; for (const b of beans()) { beanCur = b.id; go(); if (document.querySelector('#viewFail')) out.push(['bean', b.id]); }
    for (const w of [openHyg, openAlg, editAlg]) { w(); if (document.querySelector('img[src="x"]')) out.push(['html', w.name]); document.querySelector('#dlg').close(); } addWeek(); await new Promise(r => setTimeout(r, 100)); return out.concat(window.__xss ? ['ran'] : []); }, BAD);
  ok(!hostile.length, 'hostile and damaged records are shown as text', hostile);
  await p.context().close();

  /* the code on the manager part (lock.js) */
  {
    const k = await open('ownerUid'), kv = (f, a) => k.evaluate(f, a), role = () => kv(() => S.role), err = () => k.innerText('#lkErr');
    const type = async (sel, v) => { await k.click(sel); await k.locator(sel).pressSequentially(v); }, opens = () => k.waitForFunction(() => S.role === 'boss' && !document.querySelector('#dlg').open, null, { timeout: 8000 }).then(() => true, () => false);
    await kv(() => { S.lang = 'en'; S.section = 'setup'; go(); });
    await k.click('#lockBox [data-lock="change"]');
    ok(await kv(() => [...document.querySelectorAll('[data-lksize]')].map(b => b.textContent).join()) === '4 digits,6 digits', 'code: the manager chooses 4 or 6 digits');
    await type('#lkNew', '1234'); await type('#lkNew2', '1234'); await k.click('#lkGo'); ok(/easy to guess/.test(await err()), 'code: 1234 is refused');
    await k.fill('#lkNew', ''); await type('#lkNew', '2580'); await k.fill('#lkNew2', '2581'); await k.click('#lkGo'); ok(/not the same/.test(await err()), 'code: two different codes are refused');
    await type('#lkNew2', '25a80'); await k.click('#lkGo'); await k.waitForSelector('#lockBox [data-lock="now"]');
    ok(await kv(() => !JSON.stringify(localStorage).includes('2580') && !JSON.stringify(snapDoc()).includes(lockGet().h)), 'code: never saved readable, and never sent to the café');
    await k.click('#lockBtn');
    ok(await kv(() => S.role === 'trainee' && !document.querySelector('#lockBox') && document.querySelector('#lockBtn').hidden), 'lock: the button in the header leaves the barista view');
    await show(k, 'account', 'trainee');
    ok(await kv(() => !document.querySelector('#signOut,#dlData,#delGo,[data-rmstaff],#eraseDev') && !document.body.innerText.includes('boss@example.com')), 'locked: no staff logins, data, e-mail or sign-out');
    await k.click('#roleBoss'); ok(await role() === 'trainee' && await k.isVisible('#lkCode'), 'locked: "Manager" asks for the code');
    await type('#lkCode', '9999'); await k.waitForSelector('#lkErr:not([hidden])'); ok(/isn't right/.test(await err()) && await role() === 'trainee', 'a wrong code stays locked');
    await type('#lkCode', '2580'); ok(await opens(), 'the right code opens the manager part');
    await k.reload(); await k.waitForFunction(() => window.__clbOK); ok(await role() === 'boss', 'an update that reloads the app doesn\'t ask again');
    await kv(() => sessionStorage.clear()); await k.reload(); await k.waitForFunction(() => window.__clbOK); ok(await role() === 'trainee', 'closed and opened again: locked');
    await k.click('#roleBoss'); await type('#lkCode', '2580'); await opens();
    await kv(() => { S.section = 'recipes'; go(); editPrices(); lockUsed -= 5 * 60000; }); await k.mouse.click(5, 5);
    ok(await kv(() => S.role === 'trainee' && !document.querySelector('dialog[open]')), 'five minutes without a touch: locked, also with a window open');
    for (let i = 0; i < 5; i++) { await k.click('#roleBoss'); await type('#lkCode', '111' + i); await k.waitForSelector('#lkErr:not([hidden])'); await k.click('#dlgX'); }
    await k.click('#roleBoss'); await type('#lkCode', '2580'); await k.waitForSelector('#lkErr:not([hidden])');
    ok(/Try again in \d+ seconds/.test(await err()) && await role() === 'trainee', 'after 5 wrong codes even the right one has to wait');
    await kv(() => { CLB.checkPassword = async p => { if (p !== 'right-password') throw Object.assign(new Error('x'), { code: 'auth/invalid-credential' }); return true; }; });
    await k.click('#lkForgot'); await k.fill('#lkPw', 'nope'); await k.click('#lkGo'); await k.waitForSelector('#lkErr:not([hidden])'); ok(await role() === 'trainee', 'forgotten: a wrong password stays locked');
    await k.fill('#lkPw', 'right-password'); await k.click('#lkGo'); await k.waitForSelector('#lkNew');
    ok(await kv(() => S.role === 'boss' && !lockGet()), 'forgotten: the manager\'s password opens it and asks for a new code');
    await k.click('[data-lksize="6"]'); await type('#lkNew', '258013'); await type('#lkNew2', '258013'); await k.click('#lkGo'); await k.waitForSelector('#lockBox [data-lock="now"]');
    await k.click('#lockBtn'); await k.click('#roleBoss'); await type('#lkCode', '2580'); ok(await kv(() => document.querySelector('#lkErr').hidden && document.querySelector('#dlg').open), 'six digits: four are not enough');
    await k.locator('#lkCode').pressSequentially('13'); ok(await opens(), 'six digits open it');
    await show(k, 'setup'); await k.click('#lockBox [data-lock="off"]'); await type('#lkCode', '258013'); await k.waitForFunction(() => !lockGet()); ok(await role() === 'boss', 'switching it off asks for the code first');
    await kv(() => localStorage.setItem('clbLock:ownerUid', '{"n":4,"h":7')); await kv(() => sessionStorage.clear()); await k.reload(); await k.waitForFunction(() => window.__clbOK);
    await k.click('#roleBoss'); ok(await role() === 'trainee' && await k.isVisible('#lkPw'), 'a damaged code stays locked and opens with the password');
    await k.context().close();
  }

  /* Monday's card, and a tablet on the bar */
  {
    const t = await open('ownerUid', { width: 1180, height: 820 }, '2027-01-11T09:00:00');
    await t.evaluate(() => { S.lang = 'en'; S.staff = ['Ana']; S.dial.log = [['2027-01-04', true], ['2027-01-05', false], ['2027-01-10', true], ['2027-01-11', true]].map(([day, ok]) => ({ dose: 18, yield: 36, time: 28, taste: 0, at: day + 'T07:30:00.000Z', day, ok, by: 'Ana' })); save(); S.section = 'today'; go(); });
    ok(/2 of 3/.test(await t.innerText('#weekCard')), 'Monday: last week counts only last week\'s days', await t.innerText('#weekCard'));
    await t.click('#weekX'); await show(t, 'today'); ok(!(await t.$('#weekCard')) && !!(await t.$('#weekOpen')), 'hidden stays hidden, a link remains');
    await show(t, 'dial'); const c = await t.evaluate(() => [...document.querySelectorAll('.dial2>div')].map(e => e.getBoundingClientRect()).map(r => [r.left, r.top]));
    ok(c[1][0] > c[0][0] + 300 && Math.abs(c[0][1] - c[1][1]) < 4, 'tablet: the form left, today\'s shots right', c);
    await t.context().close();
  }
  /* small things found by pressing everything (2 January 2027) */
  {
    const p = await open(''); await p.click('#lgLook'); await p.waitForSelector('.today');
    ok(await p.evaluate(() => { const was = window.__clbOK; window.__clbOK = false; try { lockTouch(); return lockDue() === false; } catch (e) { return false; } finally { window.__clbOK = was; } }), 'a tap before the app has started does no harm');
    await p.evaluate(() => { S.lang = 'en'; }); await show(p, 'routine'); await p.click('#addSec'); ok(await p.evaluate(() => document.activeElement.id) === 'newSec', '"Add list" without a name puts you in the field');
    ok(await p.evaluate(() => eur(-3) === '−€3.00' && eur(-0.001) === '€0.00' && eur(3) === '€3.00'), 'a loss is written as −€3.00');
    await show(p, 'tools');
    ok(await p.evaluate(() => { S.lang = 'nl'; const a = CALCS.batch({ litres: 1.5, ratio: 16.7, cup: 250 }); S.lang = 'en'; return /1,5 L/.test(a) && /1:16,7/.test(a); }), 'the batch calculator writes numbers the Dutch way');
    ok(await p.evaluate(() => /2 × 1000 ml/.test(CALCS.milk({ cups: 8, size: 180, foam: 20 }))), 'more milk than one jug holds: two jugs');
    ok(await p.evaluate(() => ['Caffè senza caffeina', 'Decaf', 'Cafeïnevrij'].every(isDecaf) && !['Senza zucchero', 'House blend'].some(isDecaf)), 'decaf is recognised by its name, in every language');
    await show(p, 'dial'); const g = await p.evaluate(() => { const l = [...document.querySelectorAll('#view label.field')].find(l => l.querySelector('[data-gstep]')), i = l.querySelector('input'); i.value = '10'; l.querySelector('span').click(); return [i.value, l.control === i]; }); ok(g[0] === '10' && g[1], 'tapping the words "Grinder setting" never changes the setting', g);
    await p.context().close();
  }
  ok(!errors.length, 'no script errors', [...new Set(errors)]);
  await browser.close(); srv.close(); console.log(failures ? failures + ' failed' : 'all good'); process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
