// Made-up cups with every machine and grinder in the list, in Portuguese, Dutch and Italian: no piece of advice may
// stay in English. (test:lang walks through the screens; this one reaches the texts that only some cups or machines bring up.)
// Run: npm run test:advice   (nothing leaves this computer)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname, TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "text/plain" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(0, "127.0.0.1", r)); const port = server.address().port;
const browser = await pw[process.env.E2E_BROWSER || "chromium"].launch(), english = new Map(), errors = []; let looked = 0;
await Promise.all(["pt", "nl", "it"].map(async lang => {
  const p = await (await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 }, reducedMotion: "reduce" })).newPage(); p.on("pageerror", e => errors.push(`${lang}: ${e.message}`));
  await p.route("**/*", r => new URL(r.request().url()).hostname === "127.0.0.1" ? r.continue() : r.abort());
  await p.route("**/cloud.js", r => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await p.addInitScript(() => { for (const k of ["clbTour:boss", "clbTour:trainee", "cafeLabBusinessInstallHide"]) localStorage.setItem(k, "1"); });
  await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForFunction(() => window.__clbOK);
  await p.evaluate(async lang => { if (lang === "it") await XL.load("it"); startDemo(); S.lang = lang; go(); }, lang);
  for (let round = 0; round < 6; round++) {
    const r = await p.evaluate(async seed => {
      let x = seed * 7919 + 13; const R = () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = a => a[Math.floor(R() * a.length)], out = []; let n = 0;
      // words that only English has; two of them make an English sentence, names of products have one at most
      const EN = /(?<![\p{L}'’-])(the|and|with|your|you|this|that|these|it|its|are|were|to|so|if|when|used|went|keep|keeps|grind|grinder|hotter|cooler|finer|coarser|from|on|for|can|has|have|uses|next|time|bag|off|days|ago|more|less|change|too|but|then|balanced|sour|one)(?![\p{L}'’-])/giu;
      const look = () => { for (const w = document.createTreeWalker(document.querySelector("#view"), 4); w.nextNode();) { const t = w.currentNode.data.trim(), e = w.currentNode.parentElement; if (!/\p{L}{2}/u.test(t) || e.closest("option,script,style,a") || !e.checkVisibility()) continue; n++; const m = new Set((t.match(EN) || []).map(v => v.toLowerCase())); if (m.size > 1) out.push(t); } };
      const M = allM().map(m => m.id), G = allG().map(g => g.id);
      for (let i = 0; i < 40; i++) {
        S.machine = pick(M); S.grinder = pick(G); S.role = pick(["boss", "trainee"]); S.section = pick(["dial", "dial", "dial", "machine", "grinder", "filter"]); if (S.role === "boss" && /machine|grinder/.test(S.section)) S.section = "setup"; S.dialMode = pick(["daily", "full"]); go();
        document.querySelectorAll("#view details").forEach(d => d.open = true);
        for (const [k, log] of [["d", "#dLog"], ["f", "#fLog"]]) { const q = s => document.querySelector("#" + k + s); if (!document.querySelector(log) || !q("Dose")) continue;
          q("Dose").value = pick([9, 14, 18, 20]); q("Yield").value = pick([20, 30, 36, 45, 70]); q("Time").value = pick([9, 18, 24, 29, 36, 60]); const t = [...document.querySelectorAll("#view [data-taste]")]; if (t.length) pick(t).click(); document.querySelector(log).click(); }
        await new Promise(r => setTimeout(r, 12)); look();
      }
      return { out, n };
    }, round + 1); looked += r.n;
    for (const t of r.out) { const k = t.replace(/\d+([.,]\d+)?/g, "#"); if (!english.has(k)) english.set(k, `${lang}: ${t.slice(0, 160)}`); }
  }
}));
console.log(looked, "texts looked at"); assert.ok(looked > 2000); assert.deepEqual([...english.values()], [], "still in English"); assert.deepEqual(errors, []);
await browser.close(); server.close(); console.log("advice: all good");
