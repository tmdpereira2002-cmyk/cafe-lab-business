// Can everything be read? Every screen of the example café, light and dark, manager and barista: enough contrast
// (measured on the screen), nothing wider than a small phone, and no "undefined". Run: npm run test:look
// LOOK_LIST=1 lists the weak texts instead of stopping. Nothing leaves this computer.
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname, TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "application/octet-stream" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(0, "127.0.0.1", r)); const port = server.address().port;
const browser = await pw[process.env.E2E_BROWSER || "chromium"].launch(), problems = [], unread = new Map(), wide = new Map();
const lab = await (await browser.newContext()).newPage(); // an empty page to look at screenshots in
await lab.evaluate(() => {
  // the contrast of every text with what is really behind it: `b64` is the screen without its letters
  window.weak = async (b64, texts) => { const i = new Image(); i.src = "data:image/png;base64," + b64; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0); const s = x.getImageData(0, 0, i.width, i.height);
    const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, L = c => .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]);
    return texts.flatMap(t => { const r = []; for (let y = 1; y < 6; y++) for (let x = 1; x < 10; x++) { const X = Math.round(t.x + t.w * x / 10), Y = Math.round(t.y + t.h * y / 6); if (X < 0 || Y < 0 || X >= s.width || Y >= s.height) continue; const i = (Y * s.width + X) * 4, bg = [...s.data.slice(i, i + 3)], fg = t.c.map((v, k) => v * t.a + bg[k] * (1 - t.a)), a = L(fg), b = L(bg); r.push((Math.max(a, b) + .05) / (Math.min(a, b) + .05)); }
      if (r.length < 9) return []; r.sort((a, b) => a - b); const mid = r[r.length >> 2]; return mid < (t.big ? 3 : 4.5) - .05 ? [`${mid.toFixed(2)} ${t.where} "${t.text}"`] : []; }); };
});
async function readable(p, where) {
  await p.waitForTimeout(60);
  const { texts, lost, over } = await p.evaluate(() => { const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); c.canvas.width = c.canvas.height = 1; const rgba = s => { c.clearRect(0, 0, 1, 1); c.fillStyle = s; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
    const top = [...document.querySelectorAll("dialog[open]")].pop() || document.body, out = [], lost = [];
    for (const w = document.createTreeWalker(top, 4); w.nextNode();) { const t = w.currentNode, e = t.parentElement, text = t.data.trim(); if (!/[\p{L}\p{N}]/u.test(text) || /^(script|style|option|title|desc)$/i.test(e.tagName) || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (/\bundefined\b|\bNaN\b|\[object/.test(text)) lost.push(text.slice(0, 60)); if (e.closest(":disabled,[aria-disabled=true]")) continue;
      const r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect(); if (b.width < 3 || b.height < 5) continue;
      const m = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); if (!m || !(m === e || e.contains(m) || m.contains(e))) continue; // under a bar, or scrolled away
      const s = getComputedStyle(e), svg = !!e.closest("svg"), col = rgba(svg ? s.fill : s.color); let op = svg ? +s.fillOpacity : 1; for (let a = e; a; a = a.parentElement) op *= +getComputedStyle(a).opacity;
      const px = svg ? b.height * .8 : parseFloat(s.fontSize); out.push({ x: b.x, y: b.y, w: b.width, h: b.height, c: col.slice(0, 3), a: col[3] / 255 * op, big: px >= 24 || px >= 18.6 && +s.fontWeight >= 700, text: text.slice(0, 40), where: `${e.tagName.toLowerCase()}.${e.getAttribute("class") || ""} in ${(e.closest("[id]") || {}).id}` }); }
    return { texts: out, lost, over: document.documentElement.scrollWidth - innerWidth }; });
  assert.deepEqual(lost, [], `${where} shows something broken`); if (over > 1) wide.set(where, over);
  const st = await p.addStyleTag({ content: "*,*::before,*::after{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;transition:none!important}svg text{opacity:0!important}" });
  const shot = (await p.screenshot({ animations: "disabled" })).toString("base64"); await st.evaluate(e => e.remove());
  for (const x of await lab.evaluate(([s, t]) => weak(s, t), [shot, texts])) if (!unread.has(x)) unread.set(x, where);
  return texts.length;
}
async function look(theme, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 5000 }, serviceWorkers: "block", reducedMotion: "reduce", colorScheme: theme, locale: "en-GB" }), p = await ctx.newPage(); let n = 0; const at = `(${theme}, ${width} wide)`;
  p.on("pageerror", e => problems.push(e.message));
  await p.route("**/*", r => { const u = new URL(r.request().url()); if (u.hostname !== "127.0.0.1") return r.abort(); if (u.pathname.endsWith("/cloud.js")) return r.fulfill({ status: 200, contentType: "application/javascript", body: "" }); r.continue(); });
  await p.addInitScript(() => { for (const k of ["clbTour:boss", "clbTour:trainee", "cafeLabBusinessInstallHide"]) localStorage.setItem(k, "1"); });
  await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForFunction(() => window.__clbOK);
  const open = () => p.evaluate(() => document.querySelectorAll("details").forEach(d => d.open = true)), shut = () => p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
  n += await readable(p, "login " + at); await p.evaluate(() => document.querySelector("#loginGate [data-m]")?.click()); n += await readable(p, "sign up " + at);
  await p.evaluate(() => startDemo()); await p.waitForTimeout(200);
  for (const role of ["boss", "trainee"]) for (const s of await p.evaluate(r => MENUS[r].map(x => x[0]), role)) {
    const to = () => p.evaluate(([s, r]) => { S.role = r; S.section = s; go(); document.querySelectorAll("details").forEach(d => d.open = true); }, [s, role]);
    await to(); n += await readable(p, `${role} ${s} ${at}`);
    // every window that a button here opens
    const count = await p.evaluate(() => document.querySelectorAll("#view button").length);
    for (let i = 0; i < Math.min(count, 40); i++) { await to(); const did = await p.evaluate(i => { const b = [...document.querySelectorAll("#view button")][i]; if (!b || b.disabled || /dlData|eraseDev|delGo|signOut|Pdf|print|vfErase/i.test(b.id)) return ""; b.click(); return document.querySelector("dialog[open]") ? b.innerText.slice(0, 30) || "a button" : ""; }, i); if (did) { n += await readable(p, `${role} ${s}, ${did} ${at}`); await shut(); } }
  }
  for (const t of await p.evaluate(() => { S.role = "boss"; S.section = "know"; go(); return [...document.querySelectorAll("#view [data-kt]")].map(b => b.dataset.kt); })) { await p.evaluate(t => document.querySelector(`#view [data-kt="${t}"]`)?.click(), t); await p.waitForTimeout(250); await open(); n += await readable(p, `know ${t} ${at}`); }
  await ctx.close(); console.log(`${theme}, ${width} wide: ${n} texts looked at`);
}
await Promise.all([look("light", 390), look("dark", 320)]);
if (process.env.LOOK_LIST) { for (const [x, w] of unread) console.log(w, "|", x); for (const [x, w] of wide) console.log(x, "is", w, "px too wide"); }
else { assert.deepEqual([...unread].map(([x, w]) => `${w}: ${x}`), [], "text that is hard to read"); assert.deepEqual([...wide.keys()], [], "screens wider than the phone"); }
assert.deepEqual(problems, []); await browser.close(); server.close(); console.log("look: all good");
