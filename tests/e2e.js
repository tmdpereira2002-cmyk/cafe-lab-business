// End-to-end test of accounts, staff logins, sync, export and deletion, against the local Auth and Firestore
// emulators only (project demo-cafelab-biz, ports from firebase.json). It never talks to the live project.
//
// Usage: npm run e2e
//   Starts the emulators (firebase emulators:exec) unless they already run, then runs the whole story in
//   Chromium and in WebKit on an emulated iPhone 15. E2E_BROWSER=webkit (or chromium) runs one engine.
//   Needs the Playwright browsers (npx playwright install chromium webkit).
//
// The story: a manager signs up and passes the e-mail check; makes staff logins; a barista signs in, logs a
// dial-in shot and cannot change manager content (hidden in the app and refused by the rules); staff put
// HTML into every text field they can write and nothing runs; the manager removes a login and that phone is
// signed out; a barista deletes their own login; exports are valid JSON; erasing a phone keeps the café in the
// account; deleting the café and account removes everything; an old café document with a shared team login
// still opens and upgrades. Throughout: no Content-Security-Policy violations and no uncaught errors.
const { spawnSync } = require('child_process');
const fs = require('fs');
const pw = require('playwright');
const { serve, emulator, PROJECT, HOST, FS_PORT, AUTH_PORT, ROOT } = require('./lib/harness.js');

const AUTH = `http://${HOST}:${AUTH_PORT}`, FS = `http://${HOST}:${FS_PORT}`;
const DOCS = `${FS}/v1/projects/${PROJECT}/databases/(default)/documents`;
const STAFF_DOMAIN = 'staff.cafelab.invalid';
const XSS = '<img src=x onerror=window.__xss=1>';
// WebKit reports Firestore's long-polling requests to the emulator, cut when a page signs out or reloads, as
// errors "due to access control checks". The app frame guard throws on purpose inside a frame.
const NOISE = [/due to access control checks/, /does not run inside a frame/];

/* ---------- emulator REST helpers (the admin token "owner" bypasses the rules) ---------- */
async function req(url, opt = {}) { const r = await fetch(url, opt); const t = await r.text(); let b; try { b = JSON.parse(t); } catch (e) { b = t; } return { status: r.status, body: b }; }
const val = v => v === null ? { nullValue: null } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } }
  : typeof v === 'object' ? { mapValue: { fields: toFields(v) } } : typeof v === 'boolean' ? { booleanValue: v }
  : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : { stringValue: String(v) };
const toFields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
const fromVal = v => 'mapValue' in v ? fromFields(v.mapValue.fields || {}) : 'arrayValue' in v ? (v.arrayValue.values || []).map(fromVal)
  : 'integerValue' in v ? Number(v.integerValue) : 'nullValue' in v ? null : Object.values(v)[0];
const fromFields = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, fromVal(v)]));
async function readDoc(path) { const r = await req(`${DOCS}/${path}`, { headers: { authorization: 'Bearer owner' } }); return r.status === 200 ? fromFields(r.body.fields) : null; }
// write fields as a signed-in user (token) or as admin; returns the HTTP status
async function writeDoc(path, data, token = 'owner') {
  const mask = Object.keys(data).map(k => 'updateMask.fieldPaths=' + encodeURIComponent('`' + k + '`')).join('&');
  return (await req(`${DOCS}/${path}?${mask}`, { method: 'PATCH', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ fields: toFields(data) }) })).status;
}
async function idToken(email, password) {
  const r = await req(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
  if (!r.body.idToken) throw new Error('no token for ' + email); return r.body.idToken;
}
async function makeUser(email, password, verified) {
  const r = await req(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
  if (verified) await req(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { method: 'POST', headers: { authorization: 'Bearer owner', 'content-type': 'application/json' }, body: JSON.stringify({ localId: r.body.localId, emailVerified: true }) });
  return r.body.localId;
}
const userEmails = async () => (await emulator.users()).map(u => u.email);
const until = async (fn, ms = 20000) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await new Promise(r => setTimeout(r, 300)); } };

async function run(BROWSER, base) {
  let failed = 0;
  const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} [${BROWSER}] ${m}`); if (!c) failed++; return !!c; };
  const must = (c, m) => { if (!ok(c, m)) throw new Error('cannot continue after: ' + m); };
  await emulator.reset();
  const browser = await pw[BROWSER].launch();
  const { defaultBrowserType, ...PHONE } = pw.devices['iPhone 15'];
  const pages = [];
  const open = async (label) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', acceptDownloads: true, ...(BROWSER === 'webkit' ? PHONE : {}) });
    await ctx.route('**/*', r => new URL(r.request().url()).hostname !== HOST ? r.abort() : r.continue());
    await ctx.addInitScript(() => {
      window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + (e.blockedURI || '') + ' ' + (e.sample || '')));
      try { localStorage.setItem('clbTour:boss', '1'); localStorage.setItem('clbTour:trainee', '1'); localStorage.setItem('cafeLabBusinessInstallHide', '1'); } catch (e) {}
    });
    const p = await ctx.newPage(); const errors = [];
    p.on('pageerror', e => { if (!NOISE.some(r => r.test(e.message))) errors.push(e.message.slice(0, 200) + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).map(l => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\//, '')).join(' < ').slice(0, 200)); });
    p.on('dialog', d => d.dismiss());
    const pg = { label, ctx, p, errors, csp: [] };
    pages.push(pg); return pg;
  };
  const keepCsp = async pg => { try { pg.csp.push(...(await pg.p.evaluate(() => window.__csp || []))); } catch (e) {} };
  const signedIn = p => p.waitForFunction(() => window.__clbOK && !document.getElementById('loginGate'), null, { timeout: 30000 }).then(() => true, () => false);
  const atGate = p => p.waitForSelector('#loginGate', { timeout: 30000 }).then(() => true, () => false);
  const gateNote = async p => ((await p.textContent('#loginGate .out').catch(() => '')) || '').trim();
  const show = (p, sec) => p.evaluate(sec => { S.section = sec; go(); }, sec);
  const signIn = async (pg, user, pass) => { await keepCsp(pg); await pg.p.goto(base); await pg.p.waitForSelector('#lgUser'); await pg.p.fill('#lgUser', user); await pg.p.fill('#lgPass', pass); await pg.p.click('#lgGo'); };
  const loginError = p => p.waitForSelector('#lgErr:not([hidden])', { timeout: 20000 }).then(() => p.textContent('#lgErr'), () => '');
  const dataBox = p => p.evaluate(() => { const d = document.querySelector('details.dataBox:not(#legalBox)'); if (d) d.open = true; return !!d; });
  // HTML from staff never becomes elements: no <img src=x>, no onerror attributes, nothing ran
  const noInjected = p => p.evaluate(() => !document.querySelector('img[src="x"],[onerror]') && !window.__xss);
  const visitAll = (p, roles) => p.evaluate(async roles => {
    const bad = [];
    for (const role of roles) for (const [sec] of MENUS[role]) {
      S.role = role; S.section = sec; go(); await new Promise(r => setTimeout(r, 60));
      if (document.querySelector('img[src="x"],[onerror]') || window.__xss) bad.push(role + '/' + sec + ': injected');
      if (document.getElementById('viewFail')) bad.push(role + '/' + sec + ': screen failed');
    }
    return bad;
  }, roles);

  try {
    /* 1. the app refuses to run inside someone else's frame */
    {
      const F = await open('frame');
      await F.p.setContent(`<iframe src="${base}" width="390" height="600"></iframe>`);
      const fr = await until(async () => F.p.frames().find(f => f.url().startsWith(base)), 10000);
      await F.p.waitForTimeout(1500);
      const txt = fr ? (await fr.evaluate(() => [document.body.textContent.trim(), !!document.querySelector('a[target=_top]'), !!document.getElementById('view')]).catch(e => [e.message])) : ['no frame'];
      ok(txt[0] === 'Open Café Lab Business' && txt[1] && !txt[2], 'framed: shows only "Open Café Lab Business" (' + txt[0] + ')');
      await F.ctx.close(); pages.splice(pages.indexOf(F), 1);
    }

    /* 2. manager sign-up, e-mail check, café created */
    const A = await open('manager');
    await A.p.goto(base); await A.p.waitForSelector('#loginGate');
    await A.p.click('[data-m="up"]');
    const consent = await A.p.evaluate(() => { const c = document.getElementById('lgConsent'); return c ? [c.textContent.trim(), [...c.querySelectorAll('a')].map(a => a.getAttribute('href').split('#')[0])] : null; });
    ok(consent && /agree to the Terms/.test(consent[0]) && consent[1].join() === 'terms.html,privacy.html', 'sign-up: consent text links the terms and privacy notice');
    ok((await A.p.$$eval('#loginGate .legalNav a', as => as.map(a => a.getAttribute('href').split('#')[0]))).join() === 'privacy.html,terms.html,processing-agreement.html,contact.html,licenses.html', 'sign-in screen: footer links the five legal pages');
    await A.p.fill('#lgUser', 'boss@example.com'); await A.p.fill('#lgPass', 'short'); await A.p.fill('#lgPass2', 'short'); await A.p.click('#lgGo');
    ok(/10/.test(await loginError(A.p)), 'sign-up: a password under 10 characters is refused');
    await A.p.fill('#lgPass', 'manager-pass-1'); await A.p.fill('#lgPass2', 'manager-pass-1'); await A.p.click('#lgGo');
    {
      const shown = await A.p.waitForSelector('#vDone', { timeout: 30000 }).then(() => true, () => false);
      // if this ever fails, say what the page showed (CI once timed out here, once, in Chromium)
      if (!shown) console.log('     sign-up page state:', JSON.stringify(await A.p.evaluate(() => ({ err: document.getElementById('lgErr')?.textContent, errShown: !document.getElementById('lgErr')?.hidden, go: document.getElementById('lgGo')?.textContent, disabled: document.getElementById('lgGo')?.disabled, cloud: !!window.CLB }))));
      must(shown, 'sign-up: the e-mail check screen appears');
    }
    const ownerUid = (await emulator.users()).find(u => u.email === 'boss@example.com').localId;
    {
      const t = await idToken('boss@example.com', 'manager-pass-1');
      const st = await writeDoc('bizCafes/' + ownerUid, { owner: ownerUid, members: [ownerUid], staff: {}, code: 'abcde', v: 3, createdAt: Date.now() }, t);
      ok(st === 403, 'unverified manager cannot create a café through the API either (HTTP ' + st + ')');
    }
    await A.p.click('#vDone');
    ok(/Not confirmed/.test(await A.p.waitForSelector('#lgErr:not([hidden])').then(() => A.p.textContent('#lgErr'), () => '')), 'e-mail check: "I\'ve verified" before verifying says not confirmed yet');
    await emulator.verifyEmail('boss@example.com');
    await A.p.click('#vDone');
    must(await signedIn(A.p), 'after verifying, the manager is in the app');
    let cafe = await until(() => readDoc('bizCafes/' + ownerUid));
    must(cafe && cafe.owner === ownerUid && cafe.v === 3 && /^[a-z0-9]{5}$/.test(cafe.code) && cafe.members.join() === ownerUid, 'café created: owner, members, code ' + (cafe && cafe.code));

    /* 2b. a phone held sideways, and small phones: the header leaves room for the screen, nothing sticks out */
    {
      const was = A.p.viewportSize();
      await A.p.setViewportSize({ width: 667, height: 375 });
      const free = await A.p.evaluate(() => { S.section = 'setup'; go(); scrollTo(0, 400); return document.getElementById('bnav').getBoundingClientRect().top - Math.max(0, document.querySelector('header').getBoundingClientRect().bottom); });
      ok(free > 200, 'phone held sideways: ' + Math.round(free) + ' of 375 px free between the header and the bottom bar');
      await A.p.setViewportSize({ width: 320, height: 568 });
      const wide = await A.p.evaluate(() => { const out = [], user = ACCOUNT.user; ACCOUNT.user = 'a.manager.with.a.long.name@example.com'; for (const l of ['en', 'nl', 'pt']) for (const [sec] of MENUS.boss) { S.lang = l; S.section = sec; go(); if (document.documentElement.scrollWidth > innerWidth) out.push(l + '/' + sec); } ACCOUNT.user = user; S.lang = 'en'; S.section = 'today'; go(); return out; });
      ok(!wide.length, '320 px wide phone: every manager screen fits ' + wide.join(' '));
      await A.p.setViewportSize(was);
    }

    /* 3. sign-in messages give nothing away */
    const C = await open('Bo');
    await signIn(C, 'boss@example.com', 'wrong-password-1'); const m1 = await loginError(C.p);
    await C.p.fill('#lgUser', 'nobody@example.com'); await C.p.click('#lgGo'); await C.p.waitForTimeout(1500); const m2 = await C.p.textContent('#lgErr');
    ok(m1 && m1 === m2, 'wrong password and unknown e-mail get the same message: ' + m1);
    const forgot = async email => { await C.p.fill('#lgUser', email); await C.p.click('#lgForgot'); await C.p.waitForSelector('#lgOk:not([hidden])', { timeout: 15000 }).catch(() => {}); const t = await C.p.textContent('#lgOk'); await C.p.evaluate(() => { document.getElementById('lgOk').hidden = true; }); return t; };
    const f1 = await forgot('boss@example.com'), f2 = await forgot('nobody@example.com');
    ok(f1 && f1 === f2, 'password reset answers the same for any e-mail: ' + f1);

    /* 3b. a forgotten manager code: only the manager's own password takes it off (lock.js) */
    {
      const r = await A.p.evaluate(async () => { const t = async p => { try { return await CLB.checkPassword(p); } catch (e) { return e.code; } }; return [await t('not-the-password'), await t('manager-pass-1'), (await CLB.current()).kind]; });
      ok(/invalid-credential|wrong-password/.test(r[0]) && r[1] === true && r[2] === 'owner', 'forgotten manager code: a wrong password is refused, the right one accepted, and the manager stays signed in ' + JSON.stringify(r));
    }

    /* 4. the manager makes staff logins */
    await show(A.p, 'staff');
    const makeLogin = async (name, pass) => {
      await A.p.fill('#slName', name); await A.p.fill('#slPass', pass); await A.p.click('#slMake');
      await A.p.waitForFunction(n => { const o = document.querySelector('#slOut'); return o && o.textContent.includes(n); }, name, { timeout: 30000 });
      return A.p.textContent('#slOut b.selAll');
    };
    const ana = await makeLogin('Ana', 'ana-pass-12'), bo = await makeLogin('Bo', 'bo-pass-1234'), cy = await makeLogin(XSS, 'cy-pass-1234');
    ok(/^ana-[a-z0-9]{5}$/.test(ana) && /^bo-[a-z0-9]{5}$/.test(bo) && /^[a-z0-9-]+-[a-z0-9]{5}$/.test(cy), `three staff logins: ${ana}, ${bo}, ${cy}`);
    cafe = await readDoc('bizCafes/' + ownerUid);
    const uidOf = u => Object.keys(cafe.staff).find(k => cafe.staff[k].u === u);
    const anaUid = uidOf(ana), boUid = uidOf(bo), cyUid = uidOf(cy);
    must(anaUid && boUid && cyUid && cafe.members.length === 4, 'staff list and members updated in the café document');
    ok(await noInjected(A.p), 'a login named with HTML is shown as text');

    /* 5. a barista signs in, logs a shot, and cannot change manager content */
    const B = await open('Ana');
    await signIn(B, ana, 'ana-pass-12');
    must(await signedIn(B.p), 'Ana signs in with her username');
    ok(await B.p.evaluate(() => ACCOUNT.kind === 'staff' && S.role === 'trainee' && S.me === 'Ana' && !document.getElementById('roleBoss') && !document.getElementById('roleTrainee') && !MENUS.trainee.some(m => m[0] === 'setup')), 'Ana is a barista: no manager view, no café setup, her name only');
    await show(B.p, 'routine');
    ok(await B.p.evaluate(() => !document.querySelector('.rPen,#addSec,[data-add],#rReset')), 'routines: no edit, add or reset controls for staff');
    await show(B.p, 'dial'); await B.p.waitForSelector('#dLog');
    await B.p.fill('#dDose', '18'); await B.p.fill('#dYield', '36'); await B.p.fill('#dTime', '28'); await B.p.fill('#dGrind', XSS);
    await B.p.click('[data-taste="0"]');
    // a café update that arrives now redraws the screen: the half-logged shot must survive it
    await B.p.evaluate(() => { document.activeElement.blur(); redraw(); });
    ok(await B.p.evaluate(() => ['dDose', 'dYield', 'dTime'].map(i => document.getElementById(i).value).join() === '18,36,28' && document.querySelector('[data-taste="0"]').getAttribute('aria-pressed') === 'true'), 'a half-typed shot survives a café update');
    await B.p.click('#dLog');
    const work = await until(async () => { const w = await readDoc(`bizCafes/${ownerUid}/work/${anaUid}`); return w && w.data.includes('onerror') ? w : null; });
    ok(work, 'Ana\'s shot is saved in her own work log');
    await show(B.p, 'routine'); await B.p.evaluate(() => document.querySelector('#view input[data-c]').click()); // the list may be folded
    const tok = await idToken(`${ana}@${STAFF_DOMAIN}`, 'ana-pass-12');
    ok(await writeDoc('bizCafes/' + ownerUid, { data: '{"doc":{"g":{},"cafes":{}},"ts":{}}' }, tok) === 403, 'rules: Ana cannot overwrite the café document');
    ok(await writeDoc('bizCafes/' + ownerUid, { members: [ownerUid, anaUid] }, tok) === 403, 'rules: Ana cannot change who is in the café');
    ok(await writeDoc(`bizCafes/${ownerUid}/work/${boUid}`, { data: '{}', updatedAt: 1, v: 1 }, tok) === 403, 'rules: Ana cannot write a colleague\'s work log');
    ok(await writeDoc(`bizCafes/${ownerUid}/work/${anaUid}`, { data: '{}', updatedAt: 1, v: 1, owner: anaUid }, tok) === 403, 'rules: Ana\'s work log takes only its own fields');

    /* 6. HTML in everything staff can write: shown as text, nothing runs */
    {
      const w = JSON.parse(work.data), keep = new Set(['at', 'day', 'week']);
      const poison = (v, k) => typeof v === 'string' ? (keep.has(k) ? v : XSS) : Array.isArray(v) ? v.map(x => poison(x)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([kk, x]) => [kk, poison(x, kk)])) : v;
      const bad = poison(w);
      Object.values(bad.cafes || {}).forEach(c => { if (c.quiz && typeof c.quiz === 'object') c.quiz[XSS] = Date.now(); if (c.clean && c.clean.t) c.clean.t[XSS] = { t: XSS, at: Date.now(), by: XSS }; if (Array.isArray(c.milk)) c.milk.push(XSS); });
      ok(await writeDoc(`bizCafes/${ownerUid}/work/${anaUid}`, { data: JSON.stringify(bad), updatedAt: Date.now(), v: 1 }, tok) === 200, 'Ana writes HTML into every text field of her work log (allowed: it is hers)');
    }
    ok(await until(() => A.p.evaluate(() => JSON.stringify(S.dial || {}).includes('onerror')), 20000), 'the manager\'s app received Ana\'s log');
    let bad = await visitAll(A.p, ['boss', 'trainee']);
    ok(!bad.length && await noInjected(A.p), 'manager: every screen shows the HTML as text' + (bad.length ? ' ' + bad : ''));
    await A.p.evaluate(() => { S.role = 'boss'; try { openLesson('Ana', 1); } catch (e) {} try { $('#dlg').close(); } catch (e) {} });
    bad = await visitAll(B.p, ['trainee']);
    ok(!bad.length && await noInjected(B.p), 'Ana: every screen shows the HTML as text' + (bad.length ? ' ' + bad : ''));

    /* 7. the manager removes Bo: his open session is signed out and his sign-in account deleted */
    await signIn(C, bo, 'bo-pass-1234');
    must(await signedIn(C.p), 'Bo signs in');
    await show(A.p, 'setup');
    await A.p.click(`[data-rmstaff="${boUid}"]`); await A.p.click(`[data-rmstaff="${boUid}"]`);
    ok(await atGate(C.p), 'Bo\'s open session goes to the sign-in screen: ' + await gateNote(C.p));
    ok(await until(async () => !(await userEmails()).includes(`${bo}@${STAFF_DOMAIN}`)), 'Bo\'s sign-in account is deleted');
    ok(!(await readDoc('bizUsers/' + boUid)), 'Bo\'s pointer to the café is deleted');
    await C.p.fill('#lgUser', bo); await C.p.fill('#lgPass', 'bo-pass-1234'); await C.p.click('#lgGo');
    ok(/Wrong username/.test(await loginError(C.p)), 'Bo cannot sign in again');

    /* 8. a barista deletes their own login */
    const D = await open('Cy');
    await signIn(D, cy, 'cy-pass-1234');
    must(await signedIn(D.p), 'the barista whose name is HTML signs in');
    ok(await noInjected(D.p), 'their own name is shown as text');
    await show(D.p, 'account'); await dataBox(D.p);
    await D.p.fill('#delWord', 'DELETE'); await D.p.fill('#delPw', 'not-my-password'); await D.p.click('#delGo');
    ok(await D.p.waitForSelector('#delErr:not([hidden])', { timeout: 20000 }).then(() => true, () => false), 'delete my login: a wrong password is refused');
    await D.p.fill('#delPw', 'cy-pass-1234'); await D.p.click('#delGo');
    ok(await atGate(D.p) && /deleted/.test(await gateNote(D.p)), 'delete my login: ' + await gateNote(D.p));
    ok(!(await userEmails()).includes(`${cy}@${STAFF_DOMAIN}`) && !(await readDoc('bizUsers/' + cyUid)), 'their sign-in account and pointer are gone');
    cafe = await readDoc('bizCafes/' + ownerUid);
    ok(!cafe.members.includes(cyUid) && !cafe.staff[cyUid] && !(await readDoc(`bizCafes/${ownerUid}/work/${cyUid}`)), 'and they are out of the café');

    /* 9. exports */
    {
      await show(B.p, 'account'); await dataBox(B.p);
      const [dl] = await Promise.all([B.p.waitForEvent('download'), B.p.click('#dlData')]);
      const j = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
      ok(j.account && j.account.kind === 'staff' && j.myWork && !j.cafe, 'Ana\'s export is valid JSON with only her own data (' + dl.suggestedFilename() + ')');
      await show(A.p, 'setup'); await dataBox(A.p);
      const [dl2] = await Promise.all([A.p.waitForEvent('download'), A.p.click('#dlData')]);
      const k = JSON.parse(fs.readFileSync(await dl2.path(), 'utf8'));
      ok(k.app === 'Café Lab Business' && k.cafe && typeof k.cafe.data === 'object' && Array.isArray(k.staffWork) && k.staffWork.some(w => w.login === anaUid), 'the manager\'s export is valid JSON with the café and the work logs (' + dl2.suggestedFilename() + ')');
    }

    /* 10. erase this device: the phone is cleared, the café stays in the account */
    await show(B.p, 'account'); await dataBox(B.p);
    await keepCsp(B); await B.p.click('#eraseDev'); await B.p.click('#eraseDev');
    ok(await atGate(B.p), 'erase this device: back at the sign-in screen');
    const left = await B.p.evaluate(async () => ({ ls: Object.keys(localStorage).filter(k => /^(clb(Active|User|Kind|Sync|Meta|Own)|cafeWork)/.test(k)), db: indexedDB.databases ? (await indexedDB.databases()).map(d => d.name).filter(n => /^firestore\/clb\//.test(n)) : [] }));
    ok(!left.ls.length && !left.db.length, 'nothing of the café is left on the phone ' + JSON.stringify(left));
    await B.p.fill('#lgUser', ana); await B.p.fill('#lgPass', 'ana-pass-12'); await B.p.click('#lgGo');
    ok(await signedIn(B.p) && await until(() => B.p.evaluate(() => JSON.stringify(S.dial || {}).includes('onerror')), 15000), 'Ana signs in again and her log is back from the account');

    /* 11. the manager deletes the café and the account */
    await show(A.p, 'setup'); await dataBox(A.p);
    await A.p.fill('#delWord', 'DELETE'); await A.p.fill('#delPw', 'wrong-password-9'); await A.p.click('#delGo');
    ok(await A.p.waitForSelector('#delErr:not([hidden])', { timeout: 20000 }).then(() => true, () => false), 'delete café: a wrong password is refused');
    await A.p.fill('#delPw', 'manager-pass-1'); await keepCsp(A); await A.p.click('#delGo');
    ok(await atGate(A.p) && /deleted/.test(await gateNote(A.p)), 'delete café: ' + await gateNote(A.p));
    {
      const left = [];
      for (const p of ['bizCafes/' + ownerUid, `bizCafes/${ownerUid}/work/${anaUid}`, 'bizUsers/' + ownerUid, 'bizUsers/' + anaUid]) if (await readDoc(p)) left.push(p.replace(ownerUid, 'manager').replace(anaUid, 'ana'));
      ok(!left.length, 'the café, its work logs and every pointer are gone' + (left.length ? ' (left: ' + left.join(', ') + ')' : ''));
    }
    ok(!(await userEmails()).includes('boss@example.com'), 'the manager\'s sign-in account is gone');
    ok(await A.p.evaluate(() => !Object.keys(localStorage).some(k => /^(clb(Active|Sync|Meta|Own)|cafeWork)/.test(k))), 'the manager\'s phone is cleared');
    ok(await atGate(B.p), 'Ana\'s open session is signed out: ' + await gateNote(B.p));
    ok(await until(async () => !(await userEmails()).includes(`${ana}@${STAFF_DOMAIN}`)), 'Ana\'s sign-in account is deleted when her app notices');

    /* 12. an old café document with a shared team login still opens, upgrades, and the team login can be retired */
    {
      const oldUid = await makeUser('old@example.com', 'old-manager-1', true);
      const teamUid = await makeUser(`corner-team@team.cafelab.app`, 'team-pass-123', false);
      const legacy = { cafe: 'Old Corner', staff: ['Ana', 'Bo'], machine: 'lm-linea-pb', lang: 'en' };
      ok(await writeDoc('bizCafes/' + oldUid, { owner: oldUid, members: [oldUid, teamUid], json: JSON.stringify(legacy), team: { uid: teamUid, username: 'corner-team' }, updatedAt: Date.now() }) === 200
        && await writeDoc('bizUsers/' + oldUid, { cafe: oldUid, kind: 'owner' }) === 200 && await writeDoc('bizUsers/' + teamUid, { cafe: oldUid, kind: 'team' }) === 200, 'set up an old-style café (json field, shared team login)');
      const O = await open('old manager');
      await signIn(O, 'old@example.com', 'old-manager-1');
      must(await signedIn(O.p), 'the old manager signs in');
      ok(await until(() => O.p.evaluate(() => S.cafe === 'Old Corner')), 'the old café data opens');
      const up = await until(async () => { const d = await readDoc('bizCafes/' + oldUid); return d && d.v === 3 && d.code && d.data ? d : null; });
      ok(up && up.team && up.team.uid === teamUid, 'the document is upgraded (code, staff list, version 3) and keeps the team login');
      await show(O.p, 'today');
      ok(await O.p.waitForSelector('#teamBanner', { timeout: 10000 }).then(() => true, () => false), 'the manager is asked to move the team to personal logins');
      const T = await open('team');
      await signIn(T, 'corner-team', 'team-pass-123');
      ok(await signedIn(T.p) && await until(() => T.p.evaluate(() => ACCOUNT.kind === 'team' && S.cafe === 'Old Corner')), 'the shared team login still signs in (read-only)');
      await show(O.p, 'setup'); await O.p.click('#rmTeam'); await O.p.click('#rmTeam');
      ok(await atGate(T.p), 'after the manager removes it, the team session is signed out');
      ok(await until(async () => { const d = await readDoc('bizCafes/' + oldUid); return d && !d.team && !d.members.includes(teamUid); }) && !(await readDoc('bizUsers/' + teamUid)), 'the team login is out of the café and its pointer is deleted');
    }

    /* 13. an account made in the Café Lab home app (same sign-in, address never confirmed) opens a café */
    {
      await makeUser('home@example.com', 'home-pass-1', false);
      const mails = async type => (await emulator.oobCodes()).filter(x => x.email === 'home@example.com' && x.requestType === type);
      const sentBefore = (await mails('VERIFY_EMAIL')).length; // the emulator keeps the mails of an earlier browser's run
      const H = await open('home account');
      await signIn(H, 'home@example.com', 'home-pass-1');
      must(await H.p.waitForSelector('#vDone', { timeout: 20000 }).then(() => true, () => false), 'home account: the e-mail check screen appears');
      await until(async () => (await mails('VERIFY_EMAIL')).length > sentBefore); // the screen can appear just before the mail goes out
      ok((await mails('VERIFY_EMAIL')).length === sentBefore + 1, 'home account: the link the screen talks about was really sent');
      await H.p.click('#vOther'); await H.p.waitForSelector('#lgForgot');
      // forgotten password: the link in the reset e-mail sets a new one (and confirms the address), and that one signs in
      await H.p.fill('#lgUser', 'home@example.com'); await H.p.click('#lgForgot'); await H.p.waitForSelector('#lgOk:not([hidden])', { timeout: 15000 });
      const c = (await mails('PASSWORD_RESET')).pop();
      ok(c && (await fetch(c.oobLink.replace(/^https?:\/\/[^/]+/, AUTH) + '&newPassword=new-home-pass-1')).ok, 'home account: the reset link sets a new password');
      await signIn(H, 'home@example.com', 'home-pass-1');
      ok(/Wrong username/.test(await loginError(H.p)), 'home account: the old password no longer works');
      await signIn(H, 'home@example.com', 'new-home-pass-1');
      ok(await signedIn(H.p), 'home account: the new password opens the app and makes the café');
    }

    /* 14. the live rules are older than the app (no work logs yet): nobody is signed out because of it */
    {
      const rules = fs.readFileSync(ROOT + '/firestore.rules', 'utf8'), older = rules.replace('match /work/{uid}', 'match /notYet/{uid}');
      const setRules = async content => (await req(`${FS}/emulator/v1/projects/${PROJECT}:securityRules`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content }] } }) })).status;
      must(older !== rules && await setRules(older) === 200, 'older rules are loaded');
      try {
        await makeUser('early@example.com', 'early-pass-1', true);
        const E = await open('early manager');
        await signIn(E, 'early@example.com', 'early-pass-1');
        must(await signedIn(E.p), 'older rules: the manager signs in');
        await E.p.waitForTimeout(5000);
        ok(await E.p.evaluate(() => !document.getElementById('loginGate') && !!ACCOUNT.uid), 'older rules: still signed in after 5 seconds');
      } finally { await setRules(rules); }
    }
  } catch (e) {
    ok(false, 'stopped: ' + e.message.split('\n').slice(0, 3).join(' | ').slice(0, 300));
  }
  for (const pg of pages) { await keepCsp(pg); }
  const csp = pages.flatMap(pg => pg.csp.map(c => pg.label + ': ' + c)), errs = pages.flatMap(pg => pg.errors.map(e => pg.label + ': ' + e));
  ok(!csp.length, 'no Content-Security-Policy violations' + (csp.length ? ' ' + JSON.stringify([...new Set(csp)].slice(0, 8)) : ''));
  ok(!errs.length, 'no uncaught errors in the pages' + (errs.length ? ' ' + JSON.stringify([...new Set(errs)].slice(0, 8)) : ''));
  await browser.close();
  return failed;
}

(async () => {
  // start the emulators for this run unless they are already up
  const up = async port => { try { await fetch(`http://${HOST}:${port}/`); return true; } catch (e) { return false; } };
  if (!process.env.E2E_INNER && !(await up(FS_PORT) && await up(AUTH_PORT))) {
    const r = spawnSync('npx', ['firebase', 'emulators:exec', '--config', 'firebase.json', '--project', PROJECT, '--only', 'auth,firestore', 'node tests/e2e.js'],
      { cwd: ROOT, stdio: 'inherit', env: { ...process.env, E2E_INNER: '1' } });
    process.exit(r.status === null ? 1 : r.status);
  }
  const { srv, base } = await serve();
  let failed = 0;
  for (const b of (process.env.E2E_BROWSER || 'chromium,webkit').split(',').map(s => s.trim()).filter(Boolean)) {
    const t = Date.now(); const f = await run(b, base); failed += f;
    console.log(`${f ? 'FAILED' : 'passed'} [${b}] in ${Math.round((Date.now() - t) / 1000)} s${f ? `: ${f} check(s) failed` : ''}`);
  }
  srv.close();
  process.exit(failed ? 1 : 0);
})();
