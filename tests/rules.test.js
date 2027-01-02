// Firestore rules tests (Auth-free: tokens are simulated). Run with the emulator: npm test
// (firebase emulators:exec starts the Firestore emulator on 127.0.0.1:8181, project demo-cafelab-biz).
const { test, before, after, beforeEach, describe } = require('node:test');
const fs = require('fs'), path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, arrayUnion, arrayRemove, deleteField, serverTimestamp, setLogLevel, collectionGroup } = require('firebase/firestore');
setLogLevel('silent'); // refused writes are expected here; don't print each one

const PROJECT = 'demo-cafelab-biz';
let env;
// token claims: every login in both apps is e-mail/password (the home app also allows Sign in with Apple)
const pw = (verified = false) => ({ email_verified: verified, firebase: { sign_in_provider: 'password' } });
const as = (uid, tok = pw()) => env.authenticatedContext(uid, tok).firestore();
const anon = () => env.unauthenticatedContext().firestore();
const admin = fn => env.withSecurityRulesDisabled(c => fn(c.firestore()));

const OWNER = 'owner1', ANA = 'ana1', BO = 'bo1', TEAM = 'team1', STRANGER = 'x1';
const entry = (u, n) => ({ u, n, at: 1797000000000 });
const cafeDoc = () => ({
  owner: OWNER, members: [OWNER, ANA, BO, TEAM], code: 'k3f9x', v: 3, createdAt: 1797000000000,
  staff: { [ANA]: entry('ana-k3f9x', 'Ana'), [BO]: entry('bo-k3f9x', 'Bo') },
  team: { uid: TEAM, username: 'corner-team', at: 1700000000000 },
  data: JSON.stringify({ doc: { g: {}, cafes: {} }, ts: {} }), by: 'dev1', updatedAt: 1797000000000,
});
const work = (extra = {}) => ({ data: '{"v":1,"cafes":{}}', updatedAt: 1797000000000, v: 1, ...extra });

before(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT,
    firestore: { host: '127.0.0.1', port: 8181, rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8') },
  });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await admin(async db => {
    await setDoc(doc(db, 'bizCafes', OWNER), cafeDoc());
    await setDoc(doc(db, 'bizCafes', OWNER, 'work', ANA), work());
    await setDoc(doc(db, 'bizUsers', ANA), { cafe: OWNER, kind: 'staff' });
    await setDoc(doc(db, 'users', 'u1'), { v: 1, name: 'Tiago', updatedAt: '2026-12-01T10:00:00Z', json: '{}' });
  });
});

describe('Café Lab (home app): users/{uid}', () => {
  const ok = { v: 1, name: 'Me', updatedAt: '2026-12-01T10:00:00Z', json: '{"shots":[]}' };
  test('own document: create, read, update, delete', async () => {
    const db = as('u2');
    await assertSucceeds(setDoc(doc(db, 'users', 'u2'), ok));
    await assertSucceeds(getDoc(doc(db, 'users', 'u2')));
    await assertSucceeds(setDoc(doc(db, 'users', 'u2'), { ...ok, v: 2 }));
    await assertSucceeds(deleteDoc(doc(db, 'users', 'u2')));
  });
  test('Sign in with Apple works too; anonymous and custom tokens do not', async () => {
    await assertSucceeds(setDoc(doc(as('u3', { firebase: { sign_in_provider: 'apple.com' } }), 'users', 'u3'), ok));
    await assertFails(setDoc(doc(as('u4', { firebase: { sign_in_provider: 'anonymous' } }), 'users', 'u4'), ok));
    await assertFails(getDoc(doc(as('u1', { firebase: { sign_in_provider: 'custom' } }), 'users', 'u1')));
  });
  test('someone else\'s document, listing and signed-out access are refused', async () => {
    await assertFails(getDoc(doc(as('u2'), 'users', 'u1')));
    await assertFails(setDoc(doc(as('u2'), 'users', 'u1'), ok));
    await assertFails(deleteDoc(doc(as('u2'), 'users', 'u1')));
    await assertFails(getDocs(collection(as('u1'), 'users')));
    await assertFails(getDoc(doc(anon(), 'users', 'u1')));
  });
  test('shape: extra keys, wrong types and oversize data are refused', async () => {
    const db = as('u2'), ref = doc(db, 'users', 'u2');
    await assertFails(setDoc(ref, { ...ok, admin: true }));
    await assertFails(setDoc(ref, { ...ok, v: '1' }));
    await assertFails(setDoc(ref, { ...ok, name: 'x'.repeat(61) }));
    await assertFails(setDoc(ref, { ...ok, updatedAt: 5 }));
    await assertFails(setDoc(ref, { ...ok, json: 'x'.repeat(700001) }));
    await assertSucceeds(setDoc(ref, { ...ok, json: 'x'.repeat(700000) }));
  });
  test('old profiles collection is closed', async () => {
    await assertFails(getDoc(doc(as('u1'), 'profiles', 'tiago')));
    await assertFails(setDoc(doc(as('u1'), 'profiles', 'tiago'), { name: 'Tiago' }));
  });
});

describe('Business: making a café', () => {
  const fresh = uid => ({ owner: uid, members: [uid], staff: {}, code: 'ab12c', v: 3, createdAt: 1797000000000 });
  test('a manager with a confirmed e-mail can make their café', async () => {
    const db = as('m2', pw(true));
    await assertSucceeds(getDoc(doc(db, 'bizCafes', 'm2'))); // checking it doesn't exist yet
    await assertSucceeds(setDoc(doc(db, 'bizCafes', 'm2'), fresh('m2')));
  });
  test('an unconfirmed e-mail cannot', async () => {
    await assertFails(setDoc(doc(as('m2', pw(false)), 'bizCafes', 'm2'), fresh('m2')));
  });
  test('only under your own id, as the only member, with no staff or team yet', async () => {
    const db = as('m2', pw(true));
    await assertFails(setDoc(doc(db, 'bizCafes', 'm3'), fresh('m3')));
    await assertFails(setDoc(doc(db, 'bizCafes', 'm2'), { ...fresh('m2'), owner: 'm3' }));
    await assertFails(setDoc(doc(db, 'bizCafes', 'm2'), { ...fresh('m2'), members: ['m2', STRANGER] }));
    await assertFails(setDoc(doc(db, 'bizCafes', 'm2'), { ...fresh('m2'), staff: { [STRANGER]: entry('x-ab12c', 'X') } }));
    await assertFails(setDoc(doc(db, 'bizCafes', 'm2'), { ...fresh('m2'), team: { uid: 't' } }));
    await assertFails(setDoc(doc(db, 'bizCafes', 'm2'), { ...fresh('m2'), extra: 1 }));
    await assertFails(setDoc(doc(db, 'bizCafes', 'm2'), { ...fresh('m2'), code: 'BAD CODE' }));
    await assertFails(setDoc(doc(as('m2', { email_verified: true, firebase: { sign_in_provider: 'anonymous' } }), 'bizCafes', 'm2'), fresh('m2')));
  });
});

describe('Business: the manager', () => {
  const ref = () => doc(as(OWNER), 'bizCafes', OWNER);
  test('reads and saves the café (e-mail confirmation not needed for an existing café)', async () => {
    await assertSucceeds(getDoc(ref()));
    await assertSucceeds(setDoc(ref(), { data: '{"doc":{}}', by: 'dev2', updatedAt: 1797000000001, v: 3, serverAt: serverTimestamp() }, { merge: true }));
  });
  test('oversize data, extra keys and wrong types are refused', async () => {
    await assertFails(updateDoc(ref(), { data: 'x'.repeat(900001) }));
    await assertFails(updateDoc(ref(), { evil: true }));
    await assertFails(updateDoc(ref(), { updatedAt: 'yesterday' }));
    await assertFails(updateDoc(ref(), { by: 'x'.repeat(41) }));
    await assertFails(updateDoc(ref(), { members: 'everyone' }));
  });
  test('cannot hand the café to someone else or leave the members list', async () => {
    await assertFails(updateDoc(ref(), { owner: ANA }));
    await assertFails(updateDoc(ref(), { members: arrayRemove(OWNER) }));
  });
  test('adds one staff login at a time, well formed, up to 30', async () => {
    await assertSucceeds(updateDoc(ref(), { members: arrayUnion('cy1'), 'staff.cy1': entry('cy-k3f9x', 'Cy') }));
    await assertFails(updateDoc(ref(), { members: arrayUnion('d1', 'e1'), 'staff.d1': entry('d-k3f9x', 'D'), 'staff.e1': entry('e-k3f9x', 'E') }));
    await assertFails(updateDoc(ref(), { members: arrayUnion('d1'), 'staff.d1': { ...entry('d-k3f9x', 'D'), admin: true } }));
    await assertFails(updateDoc(ref(), { members: arrayUnion('d1'), 'staff.d1': { u: 'd', n: 'x'.repeat(41), at: 1 } }));
    await assertFails(updateDoc(ref(), { members: arrayUnion('d1'), 'staff.d1': { u: 'd', n: 'D', at: 'now' } }));
    // an entry can't be slipped in for someone else, or rewritten later
    await assertFails(updateDoc(ref(), { members: arrayUnion('d1'), 'staff.d1': entry('d-k3f9x', 'D'), 'staff.e1': entry('e-k3f9x', 'E') }));
    await assertFails(updateDoc(ref(), { ['staff.' + ANA + '.n']: 'Someone else' }));
    // a member must be on the staff list
    await assertFails(updateDoc(ref(), { members: arrayUnion(STRANGER) }));
    // the 31st login is refused
    const many = {}; for (let i = 0; i < 30; i++) many['s' + i] = entry('s' + i + '-k3f9x', 'S' + i);
    await admin(db => updateDoc(doc(db, 'bizCafes', OWNER), { staff: many, members: [OWNER, ...Object.keys(many)] }));
    await assertFails(updateDoc(ref(), { members: arrayUnion('s30'), 'staff.s30': entry('s30-k3f9x', 'S30') }));
    await assertSucceeds(updateDoc(ref(), { 'staff.s0': deleteField() }));
  });
  test('removes a staff login and the old team login, but cannot make a new team login', async () => {
    await assertSucceeds(updateDoc(ref(), { members: arrayRemove(BO), ['staff.' + BO]: deleteField() }));
    await assertFails(updateDoc(ref(), { team: { uid: STRANGER, username: 'new-team' } }));
    await assertSucceeds(updateDoc(ref(), { members: arrayRemove(TEAM), team: deleteField() }));
    await assertFails(updateDoc(ref(), { team: null }));
  });
  test('deletes a staff work log and the whole café', async () => {
    await assertSucceeds(deleteDoc(doc(as(OWNER), 'bizCafes', OWNER, 'work', ANA)));
    await assertSucceeds(deleteDoc(ref()));
  });
});

describe('Business: a staff login', () => {
  const db = () => as(ANA), cafe = () => doc(db(), 'bizCafes', OWNER);
  test('reads the café and everyone\'s work logs', async () => {
    await assertSucceeds(getDoc(cafe()));
    await assertSucceeds(getDocs(collection(db(), 'bizCafes', OWNER, 'work')));
    await assertSucceeds(getDoc(doc(as(BO), 'bizCafes', OWNER, 'work', ANA)));
  });
  test('cannot change the café: content, staff list, members, code', async () => {
    await assertFails(updateDoc(cafe(), { data: '{}' }));
    await assertFails(setDoc(cafe(), { data: '{}' }, { merge: true }));
    await assertFails(updateDoc(cafe(), { ['staff.' + ANA + '.n']: 'Boss' }));
    await assertFails(updateDoc(cafe(), { members: arrayUnion(STRANGER) }));
    await assertFails(updateDoc(cafe(), { code: 'abcde' }));
    await assertFails(deleteDoc(cafe()));
  });
  test('cannot take anyone else out', async () => {
    await assertFails(updateDoc(cafe(), { members: arrayRemove(BO), ['staff.' + BO]: deleteField() }));
    await assertFails(updateDoc(cafe(), { members: arrayRemove(OWNER) }));
  });
  test('can take only itself out of the café', async () => {
    await assertFails(updateDoc(cafe(), { members: arrayRemove(ANA), ['staff.' + ANA]: deleteField(), data: '{}' }));
    await assertFails(updateDoc(cafe(), { members: arrayRemove(ANA, BO), ['staff.' + ANA]: deleteField() }));
    await assertSucceeds(updateDoc(cafe(), { members: arrayRemove(ANA), ['staff.' + ANA]: deleteField() }));
  });
  test('after leaving, a login can still delete its own work log but not write it again', async () => {
    const db = as(ANA), mine = doc(db, 'bizCafes', OWNER, 'work', ANA);
    await assertSucceeds(updateDoc(doc(db, 'bizCafes', OWNER), { members: arrayRemove(ANA), ['staff.' + ANA]: deleteField() }));
    await assertFails(setDoc(mine, work()));
    await assertSucceeds(deleteDoc(mine));
    await assertFails(setDoc(mine, work()));
  });
  test('writes only its own work log, with the right shape and size', async () => {
    await assertSucceeds(setDoc(doc(db(), 'bizCafes', OWNER, 'work', ANA), work()));
    await assertFails(setDoc(doc(db(), 'bizCafes', OWNER, 'work', BO), work()));
    await assertFails(setDoc(doc(db(), 'bizCafes', OWNER, 'work', ANA), work({ by: 'Boss' })));
    await assertFails(setDoc(doc(db(), 'bizCafes', OWNER, 'work', ANA), work({ data: 'x'.repeat(200001) })));
    await assertFails(setDoc(doc(db(), 'bizCafes', OWNER, 'work', ANA), work({ updatedAt: 'now' })));
    await assertFails(deleteDoc(doc(db(), 'bizCafes', OWNER, 'work', BO)));
    await assertSucceeds(deleteDoc(doc(db(), 'bizCafes', OWNER, 'work', ANA)));
  });
});

describe('Business: a removed staff login', () => {
  beforeEach(async () => { await admin(db => updateDoc(doc(db, 'bizCafes', OWNER), { members: arrayRemove(ANA), ['staff.' + ANA]: deleteField() })); });
  test('loses all access at once', async () => {
    const db = as(ANA);
    await assertFails(getDoc(doc(db, 'bizCafes', OWNER)));
    await assertFails(getDocs(collection(db, 'bizCafes', OWNER, 'work')));
    await assertFails(getDoc(doc(db, 'bizCafes', OWNER, 'work', BO)));
    await assertFails(setDoc(doc(db, 'bizCafes', OWNER, 'work', ANA), work()));
  });
  test('a login still in members but taken off the staff list cannot write work either', async () => {
    await admin(db => updateDoc(doc(db, 'bizCafes', OWNER), { members: arrayUnion(ANA) }));
    await assertFails(setDoc(doc(as(ANA), 'bizCafes', OWNER, 'work', ANA), work()));
  });
});

describe('Business: the old shared team login', () => {
  test('reads, but writes neither the café nor a work log; may leave', async () => {
    const db = as(TEAM), cafe = doc(db, 'bizCafes', OWNER);
    await assertSucceeds(getDoc(cafe));
    await assertFails(updateDoc(cafe, { data: '{}' }));
    await assertFails(setDoc(doc(db, 'bizCafes', OWNER, 'work', TEAM), work()));
    await assertSucceeds(updateDoc(cafe, { members: arrayRemove(TEAM) }));
  });
});

describe('Business: strangers', () => {
  test('see nothing and change nothing', async () => {
    for (const db of [as(STRANGER), as(STRANGER, pw(true)), anon()]) {
      await assertFails(getDoc(doc(db, 'bizCafes', OWNER)));
      await assertFails(getDocs(collection(db, 'bizCafes')));
      await assertFails(getDocs(query(collection(db, 'bizCafes'), where('members', 'array-contains', STRANGER))));
      await assertFails(updateDoc(doc(db, 'bizCafes', OWNER), { members: arrayUnion(STRANGER) }));
      await assertFails(getDocs(collection(db, 'bizCafes', OWNER, 'work')));
      await assertFails(setDoc(doc(db, 'bizCafes', OWNER, 'work', STRANGER), work()));
      await assertFails(deleteDoc(doc(db, 'bizCafes', OWNER)));
      await assertFails(getDoc(doc(db, 'bizUsers', ANA)));
    }
  });
});

describe('Business: bizUsers and bizAccounts', () => {
  test('each login reads and writes only its own pointer, well formed', async () => {
    await assertSucceeds(getDoc(doc(as(ANA), 'bizUsers', ANA)));
    await assertSucceeds(setDoc(doc(as('n1'), 'bizUsers', 'n1'), { cafe: OWNER, kind: 'staff' }));
    await assertSucceeds(setDoc(doc(as('m9'), 'bizUsers', 'm9'), { cafe: 'm9', kind: 'owner' }));
    await assertFails(setDoc(doc(as('n1'), 'bizUsers', 'n2'), { cafe: OWNER, kind: 'staff' }));
    await assertFails(setDoc(doc(as('n1'), 'bizUsers', 'n1'), { cafe: OWNER, kind: 'owner' }));
    await assertFails(setDoc(doc(as('n1'), 'bizUsers', 'n1'), { cafe: OWNER, kind: 'boss' }));
    await assertFails(setDoc(doc(as('n1'), 'bizUsers', 'n1'), { cafe: OWNER, kind: 'staff', admin: true }));
    await assertFails(setDoc(doc(as('n1'), 'bizUsers', 'n1'), { cafe: 'x'.repeat(129), kind: 'staff' }));
    await assertFails(getDocs(collection(as(ANA), 'bizUsers')));
    await assertSucceeds(deleteDoc(doc(as(ANA), 'bizUsers', ANA)));
  });
  test('the manager deletes the pointer of a staff login of their café, nobody else\'s', async () => {
    await admin(async db => {
      await setDoc(doc(db, 'bizUsers', 'm2'), { cafe: 'm2', kind: 'owner' });
      await setDoc(doc(db, 'bizUsers', 'n3'), { cafe: 'm2', kind: 'staff' });
    });
    await assertFails(deleteDoc(doc(as(OWNER), 'bizUsers', 'm2')));   // another manager
    await assertFails(deleteDoc(doc(as(OWNER), 'bizUsers', 'n3')));   // staff of another café
    await assertFails(deleteDoc(doc(as(BO), 'bizUsers', ANA)));       // a colleague
    await assertFails(getDoc(doc(as(OWNER), 'bizUsers', ANA)));       // delete only, no reading
    await assertSucceeds(deleteDoc(doc(as(OWNER), 'bizUsers', ANA)));
  });
  test('the early bizAccounts collection is closed', async () => {
    await assertFails(getDoc(doc(as(ANA), 'bizAccounts', ANA)));
    await assertFails(setDoc(doc(as(ANA), 'bizAccounts', ANA), { a: 1 }));
  });
});

// ways in that an attacker would try around the edges of the rules (audit of 1 January 2027)
describe('Business: side doors', () => {
  test('nobody can search the work logs of every café at once', async () => {
    for (const db of [as(OWNER, pw(true)), as(ANA), as(STRANGER), anon()]) {
      await assertFails(getDocs(collectionGroup(db, 'work')));
      await assertFails(getDocs(query(collectionGroup(db, 'work'), where('v', '==', 1))));
    }
  });
  test('a place the rules do not name is closed, also under your own documents', async () => {
    for (const db of [as(OWNER, pw(true)), as(ANA)])
      for (const p of ['anything/x', `users/${OWNER}/sub/x`, `bizCafes/${OWNER}/other/x`, `bizCafes/${OWNER}/work/${ANA}/deep/x`]) {
        await assertFails(getDoc(doc(db, p)));
        await assertFails(setDoc(doc(db, p), { a: 1 }));
      }
  });
  test('a café opens only for a password login, whatever other way of signing in claims the same id', async () => {
    for (const p of ['anonymous', 'custom', 'apple.com', 'google.com', 'phone']) {
      const db = as(ANA, { email_verified: true, firebase: { sign_in_provider: p } });
      await assertFails(getDoc(doc(db, 'bizCafes', OWNER)));
      await assertFails(setDoc(doc(db, 'bizCafes', OWNER, 'work', ANA), work()));
      await assertFails(getDoc(doc(db, 'bizUsers', ANA)));
    }
  });
});

// Found by breaking the rules one condition at a time (2 January 2027): these could be taken out without a test noticing.
describe('Every check in the rules counts', () => {
  const mine = { v: 1, name: 'Me', updatedAt: '2026-12-01T10:00:00Z', json: '{}' };
  test('home app: a list with a few items is not a text, and a time has a limit', async () => {
    const ref = doc(as('u2'), 'users', 'u2');
    for (const bad of [{ name: ['a'] }, { json: ['a'] }, { updatedAt: ['a'] }, { updatedAt: 'x'.repeat(41) }]) await assertFails(setDoc(ref, { ...mine, ...bad }));
    await assertSucceeds(setDoc(ref, { ...mine, updatedAt: 'x'.repeat(40) }));
  });
  test('café: every field has its own kind of value', async () => {
    const ref = doc(as(OWNER), 'bizCafes', OWNER);
    for (const bad of [{ data: ['a'] }, { by: ['a'] }, { v: '3' }, { createdAt: 'now' }, { serverAt: 5 }, { code: 12345 }]) await assertFails(updateDoc(ref, bad));
  });
  test('café: at most 32 people', async () => {
    const ids = n => [OWNER, ...Array.from({ length: n - 1 }, (_, i) => 's' + i)];
    const ref = doc(as(OWNER), 'bizCafes', OWNER);
    await admin(db => updateDoc(doc(db, 'bizCafes', OWNER), { members: ids(33) }));
    await assertFails(updateDoc(ref, { updatedAt: 1797000000001 }));
    await admin(db => updateDoc(doc(db, 'bizCafes', OWNER), { members: ids(32) }));
    await assertSucceeds(updateDoc(ref, { updatedAt: 1797000000001 }));
  });
  test('a new staff login needs a real username and name', async () => {
    const ref = doc(as(OWNER), 'bizCafes', OWNER), add = e => updateDoc(ref, { members: arrayUnion('new1'), 'staff.new1': e });
    for (const bad of ['Eva', { u: '', n: 'Eva', at: 1 }, { u: 'eva', n: '', at: 1 }, { u: ['eva'], n: 'Eva', at: 1 }, { u: 'eva', n: ['Eva'], at: 1 }, { u: 'x'.repeat(41), n: 'Eva', at: 1 }]) await assertFails(add(bad));
    await assertSucceeds(add({ u: 'x'.repeat(40), n: 'E', at: 1 }));
  });
  test('the very old data field cannot be added, not by making a café either', async () => {
    await assertFails(updateDoc(doc(as(OWNER), 'bizCafes', OWNER), { json: '{}' }));
    const c = { owner: 'm2', members: ['m2'], staff: {}, code: 'abcd2', v: 3, createdAt: 1 };
    const ref = doc(as('m2', pw(true)), 'bizCafes', 'm2');
    await assertFails(setDoc(ref, { ...c, json: '{}' }));
    await assertSucceeds(setDoc(ref, c));
  });
  test('a barista who leaves cannot take a colleague off the staff list, rename one, or stay on it', async () => {
    const ref = doc(as(ANA), 'bizCafes', OWNER), out = { members: arrayRemove(ANA) };
    await assertFails(updateDoc(ref, { ...out, ['staff.' + ANA]: deleteField(), ['staff.' + BO]: deleteField() }));
    await assertFails(updateDoc(ref, { ...out, ['staff.' + ANA]: deleteField(), ['staff.' + BO + '.n']: 'Nobody' }));
    await assertFails(updateDoc(ref, out));
    await assertFails(updateDoc(ref, { ...out, ['staff.' + ANA + '.n']: 'Boss' }));
    await assertSucceeds(updateDoc(ref, { ...out, ['staff.' + ANA]: deleteField() }));
  });
  test('someone on the staff list but no longer a member can write neither the café nor a work log', async () => {
    await admin(db => updateDoc(doc(db, 'bizCafes', OWNER), { members: [OWNER, BO] }));
    await assertFails(setDoc(doc(as(ANA), 'bizCafes', OWNER, 'work', ANA), work()));
    await assertFails(updateDoc(doc(as(ANA), 'bizCafes', OWNER), { ['staff.' + ANA]: deleteField() }));
  });
  test('work log and login pointer: right kinds of values', async () => {
    const w = doc(as(ANA), 'bizCafes', OWNER, 'work', ANA), p = doc(as(ANA), 'bizUsers', ANA);
    for (const bad of [{ data: ['a'] }, { v: '1' }]) await assertFails(setDoc(w, work(bad)));
    for (const cafe of ['', ['a']]) await assertFails(setDoc(p, { cafe, kind: 'staff' }));
  });
  test('looking up a café that does not exist: only under your own id', async () => {
    await assertSucceeds(getDoc(doc(as('m9'), 'bizCafes', 'm9')));
    await assertFails(getDoc(doc(as('m9'), 'bizCafes', 'm8')));
  });
  test('a manager cannot make a second café under another id', async () => {
    const c = { owner: 'm2', members: ['m2'], staff: {}, code: 'abcd2', v: 3, createdAt: 1 };
    await assertFails(setDoc(doc(as('m2', pw(true)), 'bizCafes', 'free-spot'), c));
  });
  test('sign-ins without a password can do nothing at all in a café, even with the right id', async () => {
    const other = { email_verified: true, firebase: { sign_in_provider: 'anonymous' } };
    const o = as(OWNER, other), a = as(ANA, other);
    await assertFails(updateDoc(doc(o, 'bizCafes', OWNER), { updatedAt: 1797000000001 }));
    await assertFails(deleteDoc(doc(o, 'bizCafes', OWNER)));
    await assertFails(updateDoc(doc(a, 'bizCafes', OWNER), { members: arrayRemove(ANA), ['staff.' + ANA]: deleteField() }));
    await assertFails(getDocs(collection(a, 'bizCafes', OWNER, 'work')));
    await assertFails(setDoc(doc(a, 'bizCafes', OWNER, 'work', ANA), work()));
    await assertFails(deleteDoc(doc(a, 'bizCafes', OWNER, 'work', ANA)));
    await assertFails(getDoc(doc(a, 'bizUsers', ANA)));
    await assertFails(setDoc(doc(a, 'bizUsers', ANA), { cafe: OWNER, kind: 'staff' }));
    await assertFails(deleteDoc(doc(a, 'bizUsers', ANA)));
  });
});
