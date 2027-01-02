// Updates arrive complete, by themselves, and never disturb anyone. The same file in both repos. Run: npm run test:update
// Every file the server sends carries the release it belongs to (A, B…), so a page made of two releases is caught at once.
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname, HOME = existsSync(join(root, "rescue.js")), KIND = process.env.E2E_BROWSER || "chromium";
const APP = HOME ? { old: "sw-azul-53.js", ready: "cafeLabReady", store: "setup", failed: "#rescue", lost: ["art.js"] } : { old: "sw-azul61.js", ready: "__clbOK", store: "cafeWork:guest", failed: "#startFail", lost: ["art.js"] };
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
const browser = await pw[KIND].launch();
async function open(first = {}) {
  const v = { rel: "A", old: !!first.old, broken: false, missing: "", slow: 0, down: false }, log = [], t0 = Date.now();
  const server = createServer(async (q, s) => {
    if (v.down) return q.socket.destroy();
    if (q.url.startsWith("/__sw")) { log.push(((Date.now() - t0) / 1000).toFixed(1) + " " + decodeURIComponent(q.url.slice(6))); return s.end(); }
    const name = new URL(q.url, "http://x").pathname.replace(/^\/$/, "/index.html").slice(1), f = join(root, name), send = v.rel, was = v.old, bad = v.broken;
    if (!existsSync(f) || v.missing === name || (was && name === "update.js")) { s.writeHead(404); return s.end(); }
    if (q.url.includes("?v=")) { v.n = (v.n || 0) + 1; s.on("close", () => { if (s.writableFinished) v.n--; }); }
    if (name === "sw.js") log.push(((Date.now() - t0) / 1000).toFixed(1) + (q.url.includes("again=1") ? " again" : "") + " asked, got " + send + (v.n ? ", files unfinished " + v.n : ""));
    let b = readFileSync(f), js = extname(f) === ".js";
    if (name === "sw.js") b = was ? String(readFileSync(join(root, "tests/old", APP.old))).replace('"./start.js",', "") : String(b).replace(/const VERSION\s*=\s*"([^"]+)"/, `const VERSION="$1-${send}"`).replace("e.waitUntil(install())", `e.waitUntil(install().then(()=>fetch("./__sw?${send}+installed"),x=>fetch("./__sw?${send}+"+encodeURIComponent(x)).then(()=>{throw x})))`);
    if (name === "sw.js" && v.hangs && !q.url.includes("again=1") && send !== "A") b = 'self.addEventListener("install",e=>e.waitUntil(new Promise(()=>{})));const VERSION="' + v.rel + '";';
    else if (js && name !== "sw.js") b = `(window.__rel=window.__rel||{})["${name}"]="${send}";\n` + (bad && name === "app.js" ? "throw new Error('broken')" : b) + (was && name === "config.js" ? '\nnavigator.serviceWorker.register("./sw.js");' : ""); // older versions registered it elsewhere
    if (name === "index.html") { b = String(b).replace("<title>", `<meta name="rel" content="${send}"><title>`); if (was) b = b.replace(/<script src="update\.js"[^>]*><\/script>/, ""); }
    if (v.slow && name === "app.js") await new Promise(r => setTimeout(r, v.slow));
    s.writeHead(200, { "content-type": TYPE[extname(f)] || "application/octet-stream", "cache-control": "max-age=600" }); s.end(b);
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r)); const url = `http://127.0.0.1:${server.address().port}/`;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: "reduce" }), seen = []; let p = await ctx.newPage();
  await ctx.route("**/*", r => new URL(r.request().url()).hostname === "127.0.0.1" ? r.continue() : r.abort());
  await ctx.exposeBinding("__seen", (_, x) => { seen.push(x); });
  await ctx.addInitScript(k => addEventListener("load", () => setTimeout(() => window.__seen({ page: document.querySelector("meta[name=rel]")?.content, files: [...new Set(Object.values(window.__rel || {}))].join(""), ready: !!window[k], cover: !!document.getElementById("updCover") }), 50)), APP.ready);
  await ctx.addInitScript(([k, home]) => { if (localStorage.getItem("keepMe")) return; localStorage.setItem("keepMe", "1"); localStorage.setItem(k, JSON.stringify(home ? { lang: "en", done: true } : { lang: "en" })); localStorage.setItem("cafeLabInstallHide", "1"); localStorage.setItem("cafeLabBusinessInstallHide", "1"); }, [APP.store, HOME]);
  const t = { ctx, seen, log, v, url, stop: () => server.close(), get p() { return p; }, async reopen(until = "load") { await p.close(); p = await ctx.newPage(); await p.goto(url, { waitUntil: until }); }, async is(r, ms = 25000) { await p.waitForFunction(([r, k]) => document.querySelector("meta[name=rel]")?.content === r && Object.values(window.__rel || {}).every(x => x === r) && window[k] && !document.getElementById("updCover"), [r, APP.ready], { timeout: ms }).catch(e => why(p, [seen, log], e)); const got = await p.evaluate(() => [...new Set(Object.values(window.__rel))].join("")); if (got !== r) await why(p, [seen, log], new Error("mixed: " + got)); },
    async end(name) { for (const s of seen) assert.ok(s.cover || s.files === s.page, name + ": old and new files on one page " + JSON.stringify(seen)); assert.equal(await p.evaluate(() => localStorage.getItem("keepMe")), "1"); await ctx.close(); server.close(); console.log("ok " + name); } };
  await p.goto(url); await p.waitForFunction(k => window[k], APP.ready); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller);
  if (!first.old) { await t.reopen(); await t.is("A"); } return t;
}
async function why(p, seen, e) { // what was going on when a wait ran out
  const now = await p.evaluate(async () => { const g = await navigator.serviceWorker.getRegistration(); const c = navigator.serviceWorker.controller; return { release: document.documentElement.dataset.release, controller: c && c.state, script: performance.getEntriesByType("resource").filter(x => /(app|art|update)\.js/.test(x.name)).map(x => [x.name.split("/").pop(), x.transferSize, x.decodedBodySize, Math.round(x.workerStart)].join(" ")), rel: document.querySelector("meta[name=rel]")?.content, app: window.__rel?.["app.js"], active: g?.active?.state, waiting: g?.waiting?.state, installing: g?.installing?.state, caches: await caches.keys(), dialogs: [...document.querySelectorAll("dialog[open]")].map(d => d.id), cover: !!document.getElementById("updCover"), bar: !!document.querySelector("#updBar"), rescue: !!document.querySelector("#rescue,#startFail"), state: document.readyState, session: { ...sessionStorage } }; }).catch(x => x.message);
  console.error(JSON.stringify(now), JSON.stringify(seen)); throw e; }
const closeWindows = p => p.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); document.getElementById("loginGate")?.remove(); });
const check = p => p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); for (let i = 0; ; i++) try { return void await r.update(); } catch (e) { if (i > 4) throw e; await new Promise(f => setTimeout(f, 500)); } }); // what coming back to the app does; Safari now and then loses a download when two windows ask at once, and the app then asks again too
const bar = p => p.locator("#updBar:visible");
const run = (p, on) => p.evaluate(on => { if (typeof timer !== "undefined") { timer = on ? { h: 0 } : null; } else shotT = on ? { t0: Date.now(), h: 0 } : null; }, on);

const all = [
async () => { // the release people have now mixed files: the first opening after it must already be complete
  const t = await open({ old: true }); await t.reopen(); await t.p.waitForFunction(k => window[k], APP.ready); t.v.old = false; t.v.rel = "B"; await t.reopen();
  // on a very slow connection the old service worker still opens its own old page: the new version is there the next time
  await t.p.waitForFunction(() => document.querySelector("meta[name=rel]")); if (!(await t.p.locator("script[src^='update.js']").count()) && await t.p.evaluate(() => document.querySelector("meta[name=rel]").content === "A")) { await t.p.waitForFunction(async () => (await navigator.serviceWorker.getRegistration()).waiting); await t.reopen(); }
  await t.is("B", 60000);
  assert.ok(await t.p.evaluate(() => document.documentElement.dataset.release && [...document.querySelectorAll("script[src],link[rel=stylesheet]")].every(x => (x.src || x.href).endsWith("?v=" + document.documentElement.dataset.release)))); t.v.down = true; await t.reopen(); await t.is("B"); await t.end("from the version that mixed files"); },
async () => { // the same without a working download: it still opens
  const t = await open({ old: true }); await t.reopen(); t.v.old = false; t.v.missing = "ui-kit.js"; await t.reopen(); await t.p.waitForFunction(k => window[k] && !document.getElementById("updCover"), APP.ready, { timeout: 60000 }); await t.ctx.close(); t.stop(); console.log("ok old version, download fails"); },
async () => { // opened: the new version comes by itself, on the same tab and at the same place
  const t = await open(); t.v.rel = "B"; t.v.slow = 5000; await t.reopen(); await t.p.waitForFunction(k => window[k], APP.ready); await closeWindows(t.p);
  if (HOME) { await t.p.tap('nav [data-g="learn"]'); await t.p.evaluate(() => scrollTo(0, 300)); }
  await t.is("B"); if (HOME) { await t.p.waitForFunction(() => page === "learn" && Math.abs(scrollY - 300) < 5).catch(async e => { console.error(await t.p.evaluate(() => [page, scrollY, document.documentElement.scrollHeight].join(" "))); return why(t.p, [t.seen, t.log], e); }); }
  assert.equal(await bar(t.p).count(), 0); await t.end("opened: arrives by itself"); },
async () => { // a running timer is left alone; when it stops the bar is there, and one tap updates
  const t = await open(); await closeWindows(t.p); await run(t.p, true); t.v.rel = "B"; await check(t.p); await t.p.waitForFunction(async () => (await navigator.serviceWorker.getRegistration()).waiting); await t.p.waitForTimeout(2500);
  await t.is("A"); assert.equal(await bar(t.p).count(), 0); await t.p.evaluate(() => { const b = document.createElement("button"); b.id = "tst"; b.textContent = "x"; Object.assign(b.style, { position: "fixed", top: "0", left: "0", zIndex: 99 }); document.body.append(b); }); await t.p.tap("#tst"); await run(t.p, false); await bar(t.p).waitFor(); await t.p.waitForTimeout(1200); await t.is("A");
  await t.p.tap("#updBar button"); await t.is("B"); await t.end("timer running"); },
async () => { // something typed: never by itself, and the bar warns first. Closing the app switches too
  const t = await open(); await closeWindows(t.p); await t.p.evaluate(() => { const i = document.createElement("input"); i.id = "tst"; Object.assign(i.style, { position: "fixed", top: "0", left: "0", zIndex: 99 }); document.body.append(i); }); await t.p.locator("#tst").pressSequentially("hi"); t.v.rel = "B"; await check(t.p); await bar(t.p).waitFor(); await t.p.waitForTimeout(1500);
  await t.p.tap("#updBar button"); await t.p.waitForTimeout(300); assert.equal(await t.p.inputValue("#tst"), "hi"); assert.match(await bar(t.p).innerText(), /lost/); await t.is("A"); await t.reopen(); await t.is("B"); await t.end("something typed"); },
async () => { // one file missing: the whole version waits, the app stays complete and works offline
  const t = await open(); t.v.rel = "B"; t.v.missing = APP.lost[0]; await t.reopen(); await t.p.waitForTimeout(2500); await t.is("A"); t.v.down = true; await t.reopen(); await t.is("A"); t.v.down = false; t.v.missing = ""; await t.reopen(); await t.is("B", 45000); await t.end("download broken off"); },
async () => { // two windows: the other one follows, and is never left with half of each
  const t = await open(); await closeWindows(t.p); const q = await t.ctx.newPage(); await q.goto(t.url); await q.waitForFunction(k => window[k], APP.ready); await closeWindows(q); t.v.rel = "B"; await check(t.p);
  for (const x of [t.p, q]) await x.waitForFunction(() => document.querySelector("meta[name=rel]")?.content === "B", null, { timeout: 25000 }); await t.is("B"); await t.end("two windows"); },
async () => { // the browser cleared the saved files: they come back
  const t = await open(); await t.p.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); }); await t.reopen(); await t.is("A"); await t.p.waitForFunction(async () => { for (const k of await caches.keys()) if (await (await caches.open(k)).match("./index.html")) return true; return false; }); t.v.down = true; await t.reopen(); await t.is("A"); await t.end("saved files cleared"); },
async () => { // a release that really is broken: the way out shows, no endless loop, and the repaired release arrives by itself
  const t = await open(); t.v.rel = "B"; t.v.broken = true; await t.reopen(); await t.p.waitForFunction(s => document.querySelector(s) && !document.getElementById("updCover") && document.querySelector("meta[name=rel]").content === "B", APP.failed, { timeout: 45000 }).catch(e => why(t.p, [t.seen, t.log], e)); await t.p.waitForTimeout(3000); assert.ok(t.seen.length < 7, "loop: " + t.seen.length);
  t.v.broken = false; t.v.rel = "C"; await check(t.p); await t.is("C"); await t.end("broken release repaired"); },
async () => { // Safari sometimes doesn't show a finished download to the page that was opening: only a reloaded page sees it
  const t = await open(); await t.ctx.addInitScript(() => { if (sessionStorage.getItem("updSeen")) return; for (const k of ["installing", "waiting"]) Object.defineProperty(ServiceWorkerRegistration.prototype, k, { get: () => null }); });
  t.v.rel = "B"; await t.reopen(); await t.is("B", 40000); assert.ok(t.seen.length < 7, "loop: " + t.seen.length); await t.end("finished download not shown"); },
async () => { // Safari can start a download that never moves (about 1 in 150, after one that failed): it is asked for at another address, which freed every real one.
  // A made-up one can't be freed (the engine waits for it), so this checks that the app asks, and stays complete meanwhile. Also when the page can't see the download, as Safari sometimes does
  // Three ways: the page sees it, Safari doesn't show it, and registering never answers because it waits behind it
  await Promise.all(["seen", "hidden", "silent"].map(async way => { const t = await open(); await t.ctx.addInitScript(way => { if (way === "hidden") Object.defineProperty(ServiceWorkerRegistration.prototype, "installing", { get: () => null }); const real = ServiceWorkerContainer.prototype.register; window.__reg = []; ServiceWorkerContainer.prototype.register = function (u, ...a) { window.__reg.push(u); const r = real.call(this, u, ...a); return way === "silent" ? new Promise(() => {}) : r; }; }, way);
  t.v.hangs = true; t.v.rel = "B"; await t.reopen(); await t.p.waitForFunction(() => window.__reg.includes("./sw.js?again=1"), null, { timeout: 35000 }).catch(e => { console.error(way); return why(t.p, [t.seen, t.log], e); }); await t.is("A"); await t.ctx.close(); t.stop(); })); console.log("ok download stands still"); },
async () => { // a slow download is not one that stands still: it is left alone
  const t = await open(); t.v.slow = 12000; t.v.rel = "B"; await t.reopen(); await t.is("B", 45000); assert.ok(!t.log.some(x => / again/.test(x)), "asked again: " + t.log); await t.end("slow download is left alone"); },
];
const only = process.argv[2]; // side by side; a number runs one of them
const todo = all.map((f, i) => [f, i]).filter(([, i]) => only === undefined || +only === i); let bad = 0;
const line = async () => { while (todo.length) { const [f, i] = todo.shift(); await f().catch(e => { bad++; console.error("FAIL " + i + " " + String(e.stack).slice(0, 700)); }); } };
await Promise.all(Array.from({ length: KIND === "webkit" ? 3 : 5 }, line)); // more at once makes a small computer too slow to say anything
await browser.close(); if (bad) process.exit(1); console.log("update: all good"); process.exit(0);
