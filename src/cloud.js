/* Café Lab Business: the only code that talks to Firebase. Built into ../cloud.js with `npm run build`
   (never edit cloud.js by hand). Exposes window.CLB, a small promise-based API used by app.js.

   Data (firestore.rules enforces who may do what):
   - bizCafes/{ownerUid}: one document per manager account.
       owner, members[] (the manager and every staff login), staff {uid: {u: username, n: name, at}},
       code (short café code used in staff usernames), v (3), createdAt, and the café content as a
       JSON string in `data` ({doc, ts}, merged by app.js). Only the manager writes it; a staff login
       may only take itself out of members/staff.
     bizCafes/{ownerUid}/work/{uid}: one document per staff login with that person's own work log
       (dial-in shots, cleaning ticks, training tests) as a JSON string in `data`. Only that login
       writes it; everyone in the café reads it.
   - bizUsers/{uid}: which café a login belongs to ({cafe, kind}).
   - bizBilling/{ownerUid}: the café's subscription (status, plan, interval, paidUntil, Mollie ids).
       Only the Cloud Functions in functions/ write it; the manager reads it.

   Staff logins are Firebase e-mail/password accounts with a synthetic address
   <username>@<staffDomain>. staffDomain (config.js) defaults to staff.cafelab.invalid, a name that can
   never receive mail (RFC 6761), so nobody can take over a staff login through "forgot password".
   Old shared team logins (<username>@team.cafelab.app) can still sign in during the move to staff logins.

   Config comes from config.js (window.BICA_FIREBASE). For tests, window.BICA_FIREBASE.emulator =
   {host, fsPort, authPort} points Auth and Firestore at the local emulators. */
import { initializeApp, deleteApp } from 'firebase/app';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence, connectAuthEmulator,
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail,
  sendEmailVerification, reload, signOut, reauthenticateWithCredential, EmailAuthProvider, deleteUser,
} from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentSingleTabManager, connectFirestoreEmulator,
  doc, collection, getDoc, getDocFromServer, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, runTransaction, serverTimestamp,
  arrayUnion, arrayRemove, deleteField, terminate, clearIndexedDbPersistence,
} from 'firebase/firestore';
import { getFunctions, httpsCallable, connectFunctionsEmulator } from 'firebase/functions';

const CFG = window.BICA_FIREBASE || {};
const STAFF_DOMAIN = String(CFG.staffDomain || 'staff.cafelab.invalid').trim().toLowerCase();
// every domain a staff login may have had, so switching staffDomain later keeps old logins recognised
const STAFF_DOMAINS = [...new Set([STAFF_DOMAIN, 'staff.cafelab.invalid', 'staff.cafelab.app'])];
const TEAM_DOMAIN = 'team.cafelab.app'; // old shared team logins: sign-in only, while cafés move to staff logins
const MAX_STAFF = 30;
const domainOf = e => String(e || '').toLowerCase().split('@')[1] || '';
const isStaffEmail = e => STAFF_DOMAINS.includes(domainOf(e));
const isTeamEmail = e => domainOf(e) === TEAM_DOMAIN;
const staffEmail = u => String(u).trim().toLowerCase() + '@' + STAFF_DOMAIN;
const err = (code, msg) => Object.assign(new Error(msg || code), { code });
function info(u) {
  if (!u) return null;
  const e = u.email || '', local = e.split('@')[0];
  const kind = isStaffEmail(e) ? 'staff' : isTeamEmail(e) ? 'team' : 'owner';
  return { uid: u.uid, email: e, kind, name: kind === 'owner' ? e : local, verified: !!u.emailVerified };
}
// short café code for staff usernames: 5 letters/digits without look-alikes (0/o, 1/l/i)
const CODE_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';
function newCode() { const b = new Uint8Array(5); crypto.getRandomValues(b); return [...b].map(x => CODE_CHARS[x % CODE_CHARS.length]).join(''); }
// "Ana Sofia" -> "ana-sofia" (letters and digits only, accents dropped), at most 16 characters
const slug = n => String(n).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 16).replace(/-+$/, '');

// only the Firebase web options go to initializeApp (config.js also carries app settings)
const OPTS = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
const fbOptions = () => Object.fromEntries(OPTS.filter(k => CFG[k]).map(k => [k, CFG[k]]));
const emu = () => CFG.emulator && CFG.emulator.host ? CFG.emulator : null;

// Auth without a popup/redirect resolver: no hidden iframe and no Google API script, so the
// Content-Security-Policy can stay strict. E-mail and password are the only sign-in method.
function makeAuth(app, persistence) {
  const a = initializeAuth(app, { persistence });
  const e = emu();
  if (e) connectAuthEmulator(a, `http://${e.host}:${e.authPort}`, { disableWarnings: true });
  return a;
}
function makeDb(app, cache) {
  let d;
  try { d = initializeFirestore(app, cache ? { localCache: persistentLocalCache({ tabManager: persistentSingleTabManager() }) } : {}); }
  catch (x) { d = initializeFirestore(app, {}); }
  const e = emu();
  if (e) connectFirestoreEmulator(d, e.host, e.fsPort);
  return d;
}

let app, auth, db, started, cafeId = null;
function start() {
  return started || (started = (async () => {
    if (!CFG.projectId) throw err('no-config');
    app = initializeApp(fbOptions(), { name: 'clb', automaticDataCollectionEnabled: false });
    auth = makeAuth(app, [indexedDBLocalPersistence, browserLocalPersistence]);
    db = makeDb(app, true);
    await new Promise(res => { const off = onAuthStateChanged(auth, () => { off(); res(); }); });
    return true;
  })());
}
// Cloud Functions (payments): made on first use, so the app loads no extra code path until then
const FN_REGION = 'europe-west1';
let fns = null;
function fn(name) {
  if (!fns) { fns = getFunctions(app, FN_REGION); const e = emu(); if (e && e.fnPort) connectFunctionsEmulator(fns, e.host, e.fnPort); }
  return httpsCallable(fns, name, { timeout: 30000 });
}
const me = () => { const u = auth.currentUser; if (!u) throw err('signed-out'); return u; };
async function myCafe() {
  if (cafeId) return cafeId;
  const u = auth.currentUser;
  if (!u) return null;
  const s = await getDoc(doc(db, 'bizUsers', u.uid));
  cafeId = s.exists() && typeof s.data().cafe === 'string' ? s.data().cafe : null;
  return cafeId;
}
const cafeRef = id => doc(db, 'bizCafes', id);
const workRef = (id, uid) => doc(db, 'bizCafes', id, 'work', uid);
async function ownCafe() {
  const u = me(), id = await myCafe();
  if (!id || id !== u.uid) throw err('not-owner', 'only the manager');
  return id;
}
// the public part of the café document (everything except the content blob)
const meta = d => d ? { members: Array.isArray(d.members) ? d.members : [], staff: d.staff && typeof d.staff === 'object' ? d.staff : {}, code: d.code || '', team: d.team || null, v: d.v || 0 } : null;
// fields every café document needs since version 3 (older documents get them when the manager opens the app)
const upgradeFields = d => (!d || !d.code || !d.staff || typeof d.staff !== 'object' || (d.v || 0) < 3) ? { code: d && d.code ? d.code : newCode(), staff: d && d.staff && typeof d.staff === 'object' ? d.staff : {}, v: 3 } : {};

window.CLB = {
  staffDomain: STAFF_DOMAIN,
  maxStaff: MAX_STAFF,
  isStaffEmail, isTeamEmail, staffEmail, slug,
  async current() { await start(); return info(auth.currentUser); },
  // New manager: makes the login and sends the verification e-mail. The café itself is made by
  // createCafe() once the address is verified (the rules refuse it before).
  async signUpOwner(email, pw) {
    await start();
    const e = String(email).trim();
    if (isStaffEmail(e) || isTeamEmail(e)) throw err('auth/invalid-email');
    const c = await createUserWithEmailAndPassword(auth, e, pw);
    cafeId = null;
    try { await sendEmailVerification(c.user); } catch (x) { /* can be sent again from the next screen */ }
    return info(c.user);
  },
  async resendVerification() { await start(); await sendEmailVerification(me()); },
  // after the manager clicked the link in the e-mail: reload the user and get a token that says so
  async refreshUser() { await start(); const u = me(); await reload(u); await u.getIdToken(true); return info(auth.currentUser); },
  async createCafe() {
    await start();
    const u = me();
    if (!u.emailVerified) throw err('unverified');
    const ref = cafeRef(u.uid), s = await getDoc(ref);
    if (!s.exists()) await setDoc(ref, { owner: u.uid, members: [u.uid], staff: {}, code: newCode(), v: 3, createdAt: Date.now() });
    await setDoc(doc(db, 'bizUsers', u.uid), { cafe: u.uid, kind: 'owner' });
    cafeId = u.uid;
    return true;
  },
  // Staff type their username (ana-k3f9x); managers their e-mail. Old team usernames still work for now.
  async signIn(user, pw) {
    await start(); cafeId = null;
    const u = String(user).trim().toLowerCase();
    if (u.includes('@')) return info((await signInWithEmailAndPassword(auth, u, pw)).user);
    try { return info((await signInWithEmailAndPassword(auth, staffEmail(u), pw)).user); }
    catch (x) {
      if (!/invalid-credential|user-not-found|wrong-password|invalid-login/.test(x.code || '')) throw x;
      return info((await signInWithEmailAndPassword(auth, u + '@' + TEAM_DOMAIN, pw)).user);
    }
  },
  // Password reset e-mails only for real manager addresses. Staff logins have no mailbox: the manager
  // removes the login and makes a new one.
  async resetPassword(email) {
    const e = String(email || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) || isStaffEmail(e) || isTeamEmail(e)) throw err('staff-no-reset');
    await start(); await sendPasswordResetEmail(auth, e);
  },
  async signOut() { await start(); cafeId = null; await signOut(auth); },
  // sign out and delete this browser's offline copy of the café (the page must reload afterwards)
  async wipeLocal() {
    await start(); cafeId = null;
    try { await signOut(auth); } catch (e) { /* already signed out */ }
    try { await terminate(db); } catch (e) { /* already stopped */ }
    try { await clearIndexedDbPersistence(db); } catch (e) { /* nothing stored */ }
  },
  // Can this login open its café? {ok, owner, reason, ...meta}
  async access() {
    await start();
    const u = auth.currentUser;
    if (!u) return { ok: false, reason: 'signed-out' };
    let id;
    try { id = await myCafe(); } catch (e) { return { ok: false, reason: e.code || 'unavailable' }; }
    if (!id) return { ok: false, reason: 'no-cafe', verified: u.emailVerified };
    try {
      const s = await getDoc(cafeRef(id));
      if (!s.exists()) return { ok: false, reason: 'no-cafe', verified: u.emailVerified };
      const d = s.data(), m = meta(d);
      const ok = m.members.includes(u.uid);
      return { ...m, ok, reason: ok ? '' : 'removed', owner: d.owner === u.uid, cafe: id, verified: u.emailVerified };
    } catch (e) { return { ok: false, reason: e.code === 'permission-denied' ? 'removed' : (e.code || 'unavailable') }; }
  },
  // manager: give an older café document the version-3 fields (code, staff list)
  async upgrade() {
    await start(); const id = await ownCafe(), ref = cafeRef(id);
    return runTransaction(db, async tx => { const s = await tx.get(ref); const f = upgradeFields(s.data()); if (Object.keys(f).length) tx.update(ref, f); return meta({ ...s.data(), ...f }); });
  },
  async load() { await start(); const id = await myCafe(); if (!id) return null; const s = await getDoc(cafeRef(id)); return s.exists() ? s.data() : null; },
  // live café document: cb(data, pendingWrites, meta); onError(code) when access ends (e.g. removed)
  async watch(cb, onError) {
    await start(); const id = await myCafe();
    return id ? onSnapshot(cafeRef(id), s => { if (s.exists()) cb(s.data(), s.metadata.hasPendingWrites, meta(s.data())); else onError && onError('no-cafe'); }, e => onError && onError(e.code || 'error')) : () => {};
  },
  // live work logs of everyone in the café: cb([{uid, data, updatedAt}])
  async watchWork(cb, onError) {
    await start(); const id = await myCafe();
    return id ? onSnapshot(collection(db, 'bizCafes', id, 'work'), q => cb(q.docs.map(d => ({ uid: d.id, ...d.data() }))), e => onError && onError(e.code || 'error')) : () => {};
  },
  // manager only: read, merge and write the café content in one transaction
  async transact(fn) {
    await start(); const id = await ownCafe(), ref = cafeRef(id);
    return runTransaction(db, async tx => {
      const s = await tx.get(ref), cur = s.exists() ? s.data() : null, out = fn(cur);
      tx.set(ref, { ...out, ...upgradeFields(cur), serverAt: serverTimestamp() }, { merge: true });
      return out;
    });
  },
  // Manager: the café's subscription ({trialFrom} only, before the first payment)
  async billing() {
    await start(); const id = await ownCafe();
    const s = await getDocFromServer(doc(db, 'bizBilling', id)).catch(() => getDoc(doc(db, 'bizBilling', id)));
    const c = await getDoc(cafeRef(id)).catch(() => null);
    const trialFrom = c && c.exists() && typeof c.data().createdAt === 'number' ? c.data().createdAt : 0;
    return { ...(s.exists() ? s.data() : {}), trialFrom };
  },
  // Manager: start paying, or change plan. Returns Mollie's checkout page address.
  async checkout(plan, interval, lang) {
    await start(); await ownCafe();
    const r = await fn('billingCheckout')({ plan, interval, lang });
    const url = r && r.data && r.data.url;
    if (typeof url !== 'string' || !/^https:\/\/([a-z0-9-]+\.)*mollie\.com\//.test(url)) throw err('billing-unavailable');
    return url;
  },
  // Manager: stop the subscription (the café keeps what it paid for)
  async cancelBilling() { await start(); await ownCafe(); const r = await fn('billingCancel')({}); return r && r.data ? r.data : {}; },
  async put(fields) { await start(); const id = await ownCafe(); await setDoc(cafeRef(id), { ...fields, serverAt: serverTimestamp() }, { merge: true }); },
  // staff: write my own work log
  async putWork(data) {
    await start(); const u = me(), id = await myCafe(); if (!id) throw err('no-cafe');
    await setDoc(workRef(id, u.uid), { data: String(data), updatedAt: Date.now(), v: 1 });
  },
  // Manager: make a login for one barista. "Ana" becomes ana-<café code>; if that exists (a removed
  // login keeps its name) ana2-<code>, ana3-<code>… The account is made from a second, in-memory
  // Firebase app so the manager stays signed in.
  async makeStaffLogin(name, pw) {
    await start();
    const u = me(), id = await ownCafe();
    const s = await getDoc(cafeRef(id)), d = s.data() || {};
    let m = meta(d);
    if (!m.code || (d.v || 0) < 3) m = await this.upgrade();
    if (Object.keys(m.staff).length >= MAX_STAFF) throw err('too-many-staff');
    const base = slug(name);
    if (!base) throw err('bad-name');
    const tmp = initializeApp(fbOptions(), { name: 'staff-' + Date.now(), automaticDataCollectionEnabled: false });
    try {
      const tAuth = makeAuth(tmp, inMemoryPersistence), tDb = makeDb(tmp, false);
      let c = null, username = '';
      for (let i = 1; i <= 9 && !c; i++) {
        username = (i === 1 ? base : base + i) + '-' + m.code;
        try { c = await createUserWithEmailAndPassword(tAuth, staffEmail(username), pw); }
        catch (x) { if (!/email-already-in-use/.test(x.code || '')) throw x; }
      }
      if (!c) throw err('name-taken');
      await setDoc(doc(tDb, 'bizUsers', c.user.uid), { cafe: id, kind: 'staff' });
      await signOut(tAuth);
      const entry = { u: username, n: String(name).trim().slice(0, 40), at: Date.now() };
      await updateDoc(cafeRef(id), { members: arrayUnion(c.user.uid), ['staff.' + c.user.uid]: entry });
      return { uid: c.user.uid, username, name: entry.n };
    } finally { deleteApp(tmp).catch(() => {}); }
  },
  // Manager: take a staff login out of the café. It loses access at once (the rules check members on
  // every read and write). Its work log is already merged into the café, so it is deleted too.
  async removeStaff(uid) {
    await start(); const id = await ownCafe();
    if (!uid || uid === id) throw err('bad-uid');
    await updateDoc(cafeRef(id), { members: arrayRemove(uid), ['staff.' + uid]: deleteField() });
    try { await deleteDoc(workRef(id, uid)); } catch (e) { /* nothing to delete */ }
    // its pointer to this café too; the sign-in account itself is deleted at its next sign-in (deleteIfRemoved)
    try { await deleteDoc(doc(db, 'bizUsers', uid)); } catch (e) { /* already gone */ }
  },
  // Staff or old team login: if the café no longer has this login (checked on the server, never from the
  // offline copy), delete its pointer and the sign-in account itself. Managers are never deleted this way.
  // Returns true when the login was deleted; false when it still belongs to a café, or when unsure.
  async deleteIfRemoved() {
    await start(); const u = auth.currentUser;
    if (!u || info(u).kind === 'owner') return false;
    let gone = false;
    try {
      const p = await getDocFromServer(doc(db, 'bizUsers', u.uid)), c = p.exists() ? p.data().cafe : null;
      if (typeof c !== 'string' || !c) gone = true;
      else {
        try { const s = await getDocFromServer(cafeRef(c)); gone = !s.exists() || !(s.data().members || []).includes(u.uid); }
        catch (e) { if (e.code === 'permission-denied') gone = true; else throw e; }
      }
    } catch (e) { return false; }
    if (!gone) return false;
    try { await deleteDoc(doc(db, 'bizUsers', u.uid)); } catch (e) { /* none */ }
    try { await deleteUser(u); cafeId = null; return true; } catch (e) { return false; }
  },
  // Everything stored for this login, as plain JSON: the café (manager) or this login's own work (staff),
  // plus the account itself. Used for "Download café data".
  async exportData() {
    await start(); const u = me(), id = await myCafe();
    const plain = v => v && typeof v.toDate === 'function' ? v.toDate().toISOString() : Array.isArray(v) ? v.map(plain) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)])) : v;
    const parse = d => { if (d && typeof d.data === 'string') { try { return { ...d, data: JSON.parse(d.data) }; } catch (e) { /* keep as text */ } } return d; };
    const out = { app: 'Café Lab Business', format: 1, exportedAt: new Date().toISOString(),
      account: { uid: u.uid, email: u.email, emailVerified: u.emailVerified, created: u.metadata.creationTime || null, lastSignIn: u.metadata.lastSignInTime || null, kind: info(u).kind } };
    const p = await getDoc(doc(db, 'bizUsers', u.uid)); out.login = p.exists() ? p.data() : null;
    if (id && id === u.uid) {
      const c = await getDoc(cafeRef(id)); out.cafe = c.exists() ? plain(parse(c.data())) : null;
      out.staffWork = (await getDocs(collection(db, 'bizCafes', id, 'work'))).docs.map(d => ({ login: d.id, ...plain(parse(d.data())) }));
      try { const b = await getDoc(doc(db, 'bizBilling', id)); out.subscription = b.exists() ? plain(b.data()) : null; } catch (e) { out.subscription = null; }
    } else if (id) {
      try { const w = await getDoc(workRef(id, u.uid)); out.myWork = w.exists() ? plain(parse(w.data())) : null; } catch (e) { out.myWork = null; }
    }
    return out;
  },
  // Manager: delete the café (with every staff work log) and the manager's own account. Staff logins
  // lose access at once; their accounts are removed by the clean-up described in README.md.
  async deleteCafeAndAccount(pw) {
    await start(); const u = me();
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, pw));
    const id = await myCafe();
    if (id === u.uid) {
      // a running subscription stops first, so a deleted café is never charged again (stops here if it can't)
      let b = null;
      try { const s = await getDoc(doc(db, 'bizBilling', id)); b = s.exists() ? s.data() : null; } catch (e) { if (e.code !== 'permission-denied') throw e; /* rules without payments: nothing to stop */ }
      if (b && typeof b.subscriptionId === 'string' && b.status !== 'canceled') await this.cancelBilling();
      const c = await getDoc(cafeRef(id)), d = c.exists() ? c.data() : {};
      const logins = new Set([...(d.members || []), ...Object.keys(d.staff || {}), ...(d.team && d.team.uid ? [d.team.uid] : [])]);
      logins.delete(u.uid);
      // first take every other login out, so no open app can write a work log again while the café is deleted
      if (c.exists()) await updateDoc(cafeRef(id), { members: [u.uid], staff: {} });
      for (const w of (await getDocs(collection(db, 'bizCafes', id, 'work'))).docs) await deleteDoc(w.ref);
      // every staff (and old team) login's pointer to this café; their sign-in accounts go at their next sign-in
      for (const x of logins) { try { await deleteDoc(doc(db, 'bizUsers', x)); } catch (e) { /* not ours or gone */ } }
      await deleteDoc(cafeRef(id));
    }
    await deleteDoc(doc(db, 'bizUsers', u.uid));
    await deleteUser(u); cafeId = null;
  },
  // Staff: leave the café and delete this login (its work log and the login itself).
  async deleteMyLogin(pw) {
    await start(); const u = me();
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, pw));
    const id = await myCafe();
    if (id && id !== u.uid) {
      try { await deleteDoc(workRef(id, u.uid)); } catch (e) { /* none */ }
      try { await updateDoc(cafeRef(id), { members: arrayRemove(u.uid), ['staff.' + u.uid]: deleteField() }); } catch (e) { /* already removed */ }
    }
    await deleteDoc(doc(db, 'bizUsers', u.uid));
    await deleteUser(u); cafeId = null;
  },
  // Manager: retire the old shared team login
  async removeTeamLogin() {
    await start(); const id = await ownCafe();
    const d = (await getDoc(cafeRef(id))).data() || {}, t = d.team && d.team.uid;
    const f = { team: deleteField() };
    if (t && t !== id) f.members = arrayRemove(t);
    await updateDoc(cafeRef(id), f);
    if (t && t !== id) { try { await deleteDoc(doc(db, 'bizUsers', t)); } catch (e) { /* already gone */ } }
  },
};
