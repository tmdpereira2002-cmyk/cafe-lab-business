// Release gate for the legal pages: lists every [PLACEHOLDER] that still needs the owner's real details
// (name, KvK number, address, e-mail, prices...). Run `npm run check:legal` before a public or App Store
// release; it exits with 1 while any placeholder is left. Offline, reads files only.
import { readFileSync, existsSync } from "node:fs";
const FILES = ["privacy.html", "terms.html", "contact.html", "processing-agreement.html", "licenses.html", "SECURITY.md"];
const re = /\[[A-Z][A-Z0-9 \/_-]{2,}\]/g;
let total = 0; const seen = new Map();
for (const f of FILES) {
  if (!existsSync(f)) continue;
  const lines = readFileSync(f, "utf8").split("\n");
  lines.forEach((l, i) => { for (const m of l.matchAll(re)) { total++; const k = m[0]; if (!seen.has(k)) seen.set(k, []); seen.get(k).push(`${f}:${i + 1}`); } });
}
if (!total) { console.log("Legal pages: no placeholders left."); process.exit(0); }
console.log(`Legal pages: ${total} placeholder(s) still to fill in, ${seen.size} different:\n`);
for (const [k, at] of [...seen].sort()) console.log(`  ${k.padEnd(34)} ${at.length}x  first at ${at[0]}`);
console.log("\nFill these in before a public or App Store release (see the legal to-do list).");
process.exit(1);
