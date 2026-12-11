/* Café Lab Business: the only code that talks to Firebase. Built into ../cloud.js with `npm run build`
   (never edit cloud.js by hand). Exposes window.CLB, a small promise-based API used by app.js.

   Data (see firestore.rules for what each login may do):
   - bizCafes/{ownerUid}: one document per manager account: owner, members[], createdAt, and the café
     content as a JSON string in `data` ({doc, ts}, merged by app.js).
   - bizUsers/{uid}: which café a login belongs to ({cafe, kind}).

   Config comes from config.js (window.BICA_FIREBASE). For tests, window.BICA_FIREBASE.emulator =
   {host, fsPort, authPort} points Auth and Firestore at the local emulators. */
import { initializeApp, deleteApp } from 'firebase/app';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence, connectAuthEmulator,
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut,
} from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentSingleTabManager, connectFirestoreEmulator,
  doc, getDoc, setDoc, updateDoc, onSnapshot, runTransaction, serverTimestamp,
} from 'firebase/firestore';

const CFG = window.BICA_FIREBASE;
const TEAM = '@team.cafelab.app';
const teamEmail = u => u.trim().toLowerCase() + TEAM;
const isTeam = e => (e || '').endsWith(TEAM);
const info = u => u ? { uid: u.uid, email: u.email || '', kind: isTeam(u.email) ? 'team' : 'owner', name: isTeam(u.email) ? (u.email || '').slice(0, -TEAM.length) : (u.email || '') } : null;

// only the Firebase web options go to initializeApp (config.js may carry app settings too)
const OPTS = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
const fbOptions = () => Object.fromEntries(OPTS.filter(k => CFG && CFG[k]).map(k => [k, CFG[k]]));
const emu = () => CFG && CFG.emulator && CFG.emulator.host ? CFG.emulator : null;

// Auth without a popup/redirect resolver: no hidden iframe and no Google API script, so the
// Content-Security-Policy can stay strict. Email and password are the only sign-in methods.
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
    if (!CFG || !CFG.projectId) throw Object.assign(new Error('no config'), { code: 'no-config' });
    app = initializeApp(fbOptions(), { name: 'clb', automaticDataCollectionEnabled: false });
    auth = makeAuth(app, [indexedDBLocalPersistence, browserLocalPersistence]);
    db = makeDb(app, true);
    await new Promise(res => { const off = onAuthStateChanged(auth, () => { off(); res(); }); });
    return true;
  })());
}
async function myCafe() {
  if (cafeId) return cafeId;
  const u = auth.currentUser;
  if (!u) return null;
  const s = await getDoc(doc(db, 'bizUsers', u.uid));
  cafeId = s.exists() ? s.data().cafe : null;
  return cafeId;
}
const cafeRef = id => doc(db, 'bizCafes', id);

window.CLB = {
  teamEmail,
  async current() { await start(); return info(auth.currentUser); },
  async signUpOwner(email, pw) {
    await start();
    const c = await createUserWithEmailAndPassword(auth, email.trim(), pw), uid = c.user.uid;
    await setDoc(cafeRef(uid), { owner: uid, members: [uid], team: null, createdAt: Date.now() });
    await setDoc(doc(db, 'bizUsers', uid), { cafe: uid, kind: 'owner' });
    cafeId = uid;
    return info(c.user);
  },
  async signIn(user, pw) {
    await start(); cafeId = null;
    const email = user.includes('@') ? user.trim() : teamEmail(user);
    return info((await signInWithEmailAndPassword(auth, email, pw)).user);
  },
  async resetPassword(email) { await start(); await sendPasswordResetEmail(auth, email.trim()); },
  async signOut() { await start(); cafeId = null; await signOut(auth); },
  async access() {
    await start();
    const id = await myCafe();
    if (!id) return { ok: false, reason: 'no-cafe' };
    try {
      const s = await getDoc(cafeRef(id));
      if (!s.exists()) return { ok: false, reason: 'no-cafe' };
      const d = s.data();
      return { ok: (d.members || []).includes(auth.currentUser.uid), team: d.team || null, owner: d.owner === auth.currentUser.uid };
    } catch (e) { return { ok: false, reason: e.code || 'denied' }; }
  },
  async load() { await start(); const id = await myCafe(); if (!id) return null; const s = await getDoc(cafeRef(id)); return s.exists() ? s.data() : null; },
  async watch(cb) {
    await start(); const id = await myCafe();
    return id ? onSnapshot(cafeRef(id), s => { if (s.exists()) cb(s.data(), s.metadata.hasPendingWrites); }, () => {}) : () => {};
  },
  async transact(fn) {
    await start(); const id = await myCafe(); if (!id) return null;
    const ref = cafeRef(id);
    return runTransaction(db, async tx => {
      const s = await tx.get(ref), out = fn(s.exists() ? s.data() : null);
      tx.set(ref, { ...out, serverAt: serverTimestamp() }, { merge: true });
      return out;
    });
  },
  async put(fields) { await start(); const id = await myCafe(); if (id) await setDoc(cafeRef(id), { ...fields, serverAt: serverTimestamp() }, { merge: true }); },
  // the manager makes the shared team login from a second, in-memory Firebase app, so the manager stays signed in
  async makeTeamLogin(user, pw) {
    await start();
    const me = auth.currentUser, id = await myCafe();
    if (!me || id !== me.uid) throw Object.assign(new Error('only the manager'), { code: 'not-owner' });
    const tmp = initializeApp(fbOptions(), { name: 'team-' + Date.now(), automaticDataCollectionEnabled: false });
    try {
      const tAuth = makeAuth(tmp, inMemoryPersistence), tDb = makeDb(tmp, false);
      const c = await createUserWithEmailAndPassword(tAuth, teamEmail(user), pw);
      await setDoc(doc(tDb, 'bizUsers', c.user.uid), { cafe: id, kind: 'team' });
      await signOut(tAuth);
      await updateDoc(cafeRef(id), { members: [me.uid, c.user.uid], team: { uid: c.user.uid, username: user.trim().toLowerCase(), at: Date.now() } });
      return { username: user.trim().toLowerCase() };
    } finally { deleteApp(tmp).catch(() => {}); }
  },
};
