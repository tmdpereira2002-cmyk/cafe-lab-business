// Every language: no screen shows a text in another language, every text has a translation, and switching works.
// It walks through all screens of the example café in English, Portuguese, Dutch and Italian. Run: npm run test:lang   (nothing leaves this computer)
// LANG_LIST=1 prints every text that is the same as in English (names are fine there).
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname, TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "application/octet-stream" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(0, "127.0.0.1", r)); const port = server.address().port;
const b = await pw[process.env.E2E_BROWSER || "chromium"].launch(), errs = [], SEEN = {};
const missing = [];
async function run(lang){const ctx=await b.newContext({viewport:{width:390,height:5000},serviceWorkers:"block",reducedMotion:"reduce",locale:{en:"en-GB",pt:"pt-PT",nl:"nl-NL",it:"it-IT"}[lang]}),p=await ctx.newPage();p.on("pageerror",e=>errs.push(lang+": "+e.message));
 await p.route("**/*",r=>{const u=new URL(r.request().url());if(u.hostname!=="127.0.0.1")return r.abort();if(u.pathname.endsWith("/cloud.js"))return r.fulfill({status:200,contentType:"application/javascript",body:""});r.continue()});
 await p.addInitScript(()=>{for(const k of["clbTour:boss","clbTour:trainee","cafeLabBusinessInstallHide"])localStorage.setItem(k,"1")});
 await p.goto(`http://127.0.0.1:${port}/index.html`);await p.waitForFunction(()=>window.__clbOK);
 const seen={};const grab=async w=>{await p.waitForTimeout(60);for(const t of await p.evaluate(()=>{const out=new Set(),top=[...document.querySelectorAll("dialog[open]")].pop()||document.body;
   for(const w=document.createTreeWalker(top,4);w.nextNode();){const e=w.currentNode.parentElement,t=w.currentNode.data.trim();if(!/\p{L}{2}/u.test(t)||/^(script|style)$/i.test(e.tagName))continue;if(e.tagName!=="OPTION"&&!e.checkVisibility())continue;out.add(t)}
   for(const e of top.querySelectorAll("[aria-label],[placeholder],[title]"))for(const a of["aria-label","placeholder","title"]){const v=e.getAttribute(a);if(v&&/\p{L}{2}/u.test(v)&&e.checkVisibility())out.add("@"+v)}return[...out]}))seen[t]??=w};
 const det=()=>p.evaluate(()=>document.querySelectorAll("details").forEach(d=>d.open=true));const shut=()=>p.evaluate(()=>document.querySelectorAll("dialog[open]").forEach(d=>d.close()));
 await grab("login");await p.evaluate(()=>{const b=document.querySelector("#loginGate [data-m]");b&&b.click()});await grab("signup");await p.evaluate(()=>{document.querySelector("#loginGate #lgForgot")?.click()});await grab("forgot");
 await p.evaluate(()=>startDemo());await p.waitForTimeout(200);
 for(const role of["boss","trainee"]){for(const s of await p.evaluate(r=>MENUS[r].map(x=>x[0]),role)){
   await p.evaluate(([s,r])=>{S.role=r;S.section=s;if(S.filter)S.filter.on=true;go()},[s,role]);await det();await grab(role+" "+s);
   // press every button that only opens something: collect the windows
   const n=await p.evaluate(()=>[...document.querySelectorAll("#view button")].length);
   for(let i=0;i<Math.min(n,45);i++){const did=await p.evaluate(([i,s,r])=>{S.role=r;S.section=s;go();document.querySelectorAll("details").forEach(d=>d.open=true);const b=[...document.querySelectorAll("#view button")][i];if(!b||b.disabled||/dlData|eraseDev|delGo|signOut|hygPdf|Pdf|print|vfErase/i.test(b.id))return false;try{b.click()}catch(e){}return true},[i,s,role]);if(did){await det();await grab(role+" "+s+" #"+i);await shut()}}
 }}
 await p.evaluate(()=>{S.role="boss";S.section="know";go()});
 for(const t of await p.evaluate(()=>[...document.querySelectorAll("#view [data-kt]")].map(b=>b.dataset.kt))){await p.evaluate(t=>document.querySelector(`#view [data-kt="${t}"]`)?.click(),t);await p.waitForTimeout(250);await grab("know "+t);
  const c=await p.evaluate(()=>[...document.querySelectorAll("#view [data-lb],#view [data-art],#view .lb button,#view .card button")].length);for(let i=0;i<Math.min(c,40);i++){await p.evaluate(([t,i])=>{S.section="know";go();document.querySelector(`#view [data-kt="${t}"]`)?.click()},[t,i]);await p.waitForTimeout(80);await p.evaluate(i=>[...document.querySelectorAll("#view [data-lb],#view [data-art],#view .lb button,#view .card button")][i]?.click(),i);await p.waitForTimeout(80);await grab(`know ${t} #${i}`);await shut()}}

 if (lang === "it") missing.push(...await p.evaluate(() => { const out = [], ph = s => (String(s).match(/\{\d/g) || []).sort().join();
   for (const en in XL.packs.it.D) if (ph(en) !== ph(XL.packs.it.D[en])) out.push("it blanks: " + en);
   const lib = (o, w) => { if (!o || typeof o !== "object") return; if (typeof o.en === "string") { for (const l of ["pt", "nl"]) if (!o[l]) out.push(l + " " + w + ": " + o.en); if (o.pt !== o.en && o.nl !== o.en && XL.tx("it", o.en) === o.en) out.push("it " + w + ": " + o.en); return; } for (const k in o) lib(o[k], w); };
   for (const k in window.LIB) lib(window.LIB[k], k); return out; }));
 SEEN[lang] = seen; await ctx.close()}
await Promise.all(["en", "pt", "nl", "it"].map(run));

// ---------- what language is a text in? By small words that only that language has.
const WORDS = {
  en: "the|and|with|your|you|for|from|are|how|what|not|this|that|when|every|after|than|about|by|it|its|to|be|can|which|has|have|will|too|if",
  nl: "het|een|van|voor|niet|met|je|zijn|wordt|naar|ook|meer|dan|op|de|bij|zonder|als|maar|deze|geen|nog",
  pt: "não|uma|um|com|para|mais|são|os|dos|das|teu|sem|muito|já|isto|ao|à|às|também|se",
  it: "il|che|di|della|dell|del|più|sono|gli|tuo|con|nel|senza|lo|è|dal|alla|questo|anche|ogni|dopo" };
const SHARED = { nl: ["de"], pt: ["se", "com"], it: ["di", "con"] };   // also in names from other countries: they never count alone
for (const l in WORDS) WORDS[l] = new RegExp(`(?<![\\p{L}'’-])(${WORDS[l]})(?![\\p{L}-])`, "giu");
const count = (l, t) => (t.match(WORDS[l]) || []).filter(w => !(SHARED[l] || []).includes(w.toLowerCase())).length;
const wrong = (l, t) => { const own = count(l, t); for (const x in WORDS) if (x !== l) { const n = count(x, t); if (n > own && (n > 1 || (x === "en" && t in SEEN.en && t.split(/\s+/).length > 3))) return x; } return ""; };
// the test itself: planted mistakes must be found
for (const [l, t] of [["it", "Grind a bit finer and keep the dose the same."], ["it", "Macina più fine e keep the dose the same."], ["pt", "Maal iets fijner, maar niet te veel van het goede."], ["nl", "Mói um pouco mais fino e mantém a dose, para não ficar ácido."], ["pt", "Macina un po' più fine con il macinacaffè, senza cambiare la dose."], ["en", "Laat het water even met rust, niet roeren."]]) assert.ok(wrong(l, t), "not found: " + t);

const NAME = /^Van Het Huis|uma bica \/ um café|"een koffie"|^(it: )?Kimbo for De'Longhi|^it: The Original$/;   // names, and foreign words that a text is about
const bad = [];
for (const l of ["pt", "nl", "it", "en"]) for (const [t, where] of Object.entries(SEEN[l])) {
  if (l !== "en" && ["en", "pt", "nl", "it"].every(x => t in SEEN[x]) || NAME.test(t)) continue;   // the same in all four: a name
  const x = wrong(l, t); if (x) bad.push(`${l}, ${where}: looks ${x}: ${t.slice(0, 160)}`);
  else if (process.env.LANG_LIST && l !== "en" && t in SEEN.en) console.log("same as English", l, where, "|", t.slice(0, 120));
}
await b.close(); server.close();
assert.deepEqual(bad, [], "texts in the wrong language");
assert.deepEqual(missing.filter(m => !NAME.test(m) && (!m.startsWith("it") || /blanks/.test(m) || count("en", m.replace(/^it/, "")))), [], "texts without a translation");
assert.deepEqual([...new Set(errs)], [], "no errors on the page");
for (const l in SEEN) { assert.ok(Object.keys(SEEN[l]).length > 1500, l + ": enough texts seen"); console.log("ok", l, Object.keys(SEEN[l]).length, "texts"); }
console.log("ok   every text is in its own language");
