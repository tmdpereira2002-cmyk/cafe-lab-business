// Copies the app into www/ for the website (Firebase Hosting). Only what the app itself uses: what sw.js saves on the phone,
// and the licence texts. Tests, sources, rules and notes never reach the website. Run: npm run www
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
const root = new URL("..", import.meta.url).pathname, out = join(root, "www");
const shell = [.../const SHELL=\[(.*?)\]/s.exec(readFileSync(join(root, "sw.js"), "utf8"))[1].matchAll(/"\.\/([^"]*)"/g)].map(m => m[1]);
const files = [...new Set([...shell, "sw.js", "licenses"])], missing = files.filter(f => !existsSync(join(root, f)));
if (missing.length) { console.error("build-www: missing " + missing.join(", ")); process.exit(1); }
rmSync(out, { recursive: true, force: true });
for (const f of files) { mkdirSync(dirname(join(out, f)), { recursive: true }); cpSync(join(root, f), join(out, f), { recursive: true }); }
console.log(`build-www: ${files.length} entries copied to www/`);
