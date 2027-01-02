// Presses every button, link, switch and list on every screen of the example café, like an impatient visitor. After each press: no error, nothing
// broken on the screen, nothing wider than the phone, and a small thing to press is never under something else.
// Run: npm run test:press   (nothing leaves this computer)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname;
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".json": "application/json" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "text/plain" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(0, "127.0.0.1", r)); const port = server.address().port;
const browser = await pw[process.env.E2E_BROWSER || "chromium"].launch(), problems = [];
async function open(width = 390) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, serviceWorkers: "block", reducedMotion: "reduce", locale: "en-GB" }), p = await ctx.newPage();
  p.on("pageerror", e => problems.push(`${p.at || "start"}: ${e.message}`)); p.on("dialog", d => d.dismiss().catch(() => {}));
  ctx.on("page", x => { if (x !== p) x.close().catch(() => {}); }); // a link that opens a new tab
  await p.route("**/*", r => { const u = new URL(r.request().url()); if (u.hostname !== "127.0.0.1") return r.abort(); if (u.pathname.endsWith("/cloud.js")) return r.fulfill({ status: 200, contentType: "application/javascript", body: "" }); r.continue(); });
  await p.addInitScript(() => { for (const k of ["clbTour:boss", "clbTour:trainee", "cafeLabBusinessInstallHide"]) localStorage.setItem(k, "1"); });
  p.start = async () => { await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForFunction(() => window.__clbOK); await p.evaluate(() => startDemo()); await p.waitForTimeout(120); };
  await p.start(); return p;
}
const ACT = "button,a[href],summary,select,[role=button],[role=tab],[role=slider],input[type=checkbox],input[type=radio]";
let pressed = 0;
async function everything(p, name, to) {
  const go = async () => { await p.evaluate(to[0], to[1]); await p.evaluate(() => document.querySelectorAll("#view details").forEach(d => { d.open = true; })); };
  await go(); p.was = await p.evaluate(() => JSON.stringify(S)); const count = await p.evaluate(a => [...document.querySelectorAll(a)].filter(e => e.closest("#view") && e.checkVisibility()).length, ACT);
  for (let i = 0; i < Math.min(count, 60); i++) {
    p.at = `${name}, thing ${i}`;
    const look = () => p.evaluate(([a, i]) => { const e = [...document.querySelectorAll(a)].filter(e => e.closest("#view") && e.checkVisibility())[i]; if (!e || e.disabled) return null;
      e.scrollIntoView({ block: "center", behavior: "instant" }); const b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2, top = document.elementFromPoint(x, y);
      return { w: (e.getAttribute("aria-label") || e.innerText || e.id || e.tagName).trim().slice(0, 40), sel: e.tagName === "SELECT", away: e.tagName === "A" && !/^#/.test(e.getAttribute("href")), x, y, by: top && `${top.tagName} ${top.id} ${top.getAttribute("class") || ""}`, free: !top || e.contains(top) || top.contains(e) || !!top.closest("label")?.contains(e) || !!e.closest("svg"), out: b.width > 0 && (b.right > innerWidth + 1 || b.left < -1) && !e.closest(".lessonRow,[style*=overflow]") && (() => { for (let n = e.parentElement; n; n = n.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(n).overflowX) && n !== document.body && n !== document.documentElement) return false; return true; })() }; }, [ACT, i]); let t = await look(); if (t && !t.free) { await p.waitForTimeout(600); t = await look(); } // something may still be moving, or a message still showing
    if (!t) continue; p.at = `${name}, "${t.w}"`; pressed++;
    if (!t.free) problems.push(`${p.at} is under something else: ${t.by}`); if (t.out) problems.push(`${p.at} sticks out of the screen`);
    if (t.away) continue; // another page: nothing to press
    if (t.sel) await p.evaluate(([a, i]) => { const e = [...document.querySelectorAll(a)].filter(e => e.closest("#view") && e.checkVisibility())[i]; e.selectedIndex = e.options.length - 1; e.dispatchEvent(new Event("change", { bubbles: true })); }, [ACT, i]);
    else await p.mouse.click(t.x, t.y);
    await p.waitForTimeout(25);
    const after = await p.evaluate(() => { const D = [...document.querySelectorAll("dialog[open]")], top = D.at(-1) || document.querySelector("#view"), bad = (top.innerText.match(/[^\n]*(\bundefined\b|\bNaN\b|\[object)[^\n]*/) || [""])[0]; return { bad: bad.slice(0, 80), wide: document.documentElement.scrollWidth - innerWidth, blank: top.innerText.trim().length < 8, url: location.pathname }; }).catch(() => null);
    if (after) { if (after.bad) problems.push(`${p.at} shows "${after.bad}"`); if (after.wide > 1) problems.push(`${p.at}: the page is ${after.wide}px too wide`); if (after.blank) problems.push(`${p.at}: an empty screen`); }
    // clean up: the example café starts again for every press that could have changed something
    if (t.sel || t.w && await p.evaluate(was => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); return JSON.stringify(S) !== was; }, p.was).catch(() => true)) await p.start();
    await go();
  }
}
const jobs = [], first = await open();
for (const role of ["boss", "trainee"]) for (const k of await first.evaluate(r => MENUS[r].map(x => x[0]), role)) jobs.push([`${role} ${k}`, role === "boss" ? 390 : 320, [([r, k]) => { S.role = r; S.section = k; go(); }, [role, k]]]);
await first.context().close();
await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) { const p = await open(j[1]); await everything(p, j[0], j[2]); await p.context().close(); } }));
console.log(pressed, "things pressed"); assert.ok(pressed > 300, "far fewer things to press than expected");
assert.deepEqual([...new Set(problems)], []); await browser.close(); server.close(); console.log("press: all good");
