// A release reaches phones only when VERSION in sw.js goes up, and only the files in SHELL are saved on the phone.
// Checks both against the version before this change. The same file in both repos. Run: npm run check:version
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1e8 });
const version = s => (/const VERSION\s*=\s*"([^"]+)"/.exec(s) || [])[1], shellOf = s => [...(/const SHELL=\[(.*?)\]/s.exec(s) || ["", ""])[1].matchAll(/"\.\/([^"]*)"/g)].map(m => m[1]);
const sw = readFileSync("sw.js", "utf8"), shell = shellOf(sw), wrong = [];
for (const f of shell) if (!existsSync(f)) wrong.push(`${f} is in SHELL but does not exist: no phone could install this version`);
if (new Set(shell).size !== shell.length) wrong.push("a file is in SHELL twice");
const page = readFileSync("index.html", "utf8"), used = [...page.matchAll(/<(?:script|link)[^>]*\s(?:src|href)="([^":]+)"/g)].map(m => m[1]).concat(readdirSync("lib").map(f => "lib/" + f));
for (const f of new Set(used)) if (!shell.includes(f)) wrong.push(`${f} is used by the app but missing from SHELL in sw.js`);
if (!/<script src="update\.js"/.test(page) || page.indexOf('src="update.js"') !== page.indexOf('src="')) wrong.push("update.js must be the first script in index.html");
// on GitHub the commit before this one is what is live now; on your own computer that is origin/main
let base = process.argv[2] || (process.env.GITHUB_ACTIONS ? "HEAD^1" : "origin/main");
try { base = git("rev-parse", "--verify", "-q", base + "^{commit}").trim(); } catch { base = ""; }
if (base) {
  const changed = git("diff", "--name-only", base).split("\n").filter(f => f === "sw.js" || shell.includes(f)), was = version(git("show", base + ":sw.js"));
  if (changed.length && was === version(sw)) wrong.push(`${changed.join(", ")} changed, but VERSION in sw.js is still ${was}: phones would never get it. Give it a new number`);
} else console.log("check:version: nothing to compare with");
if (wrong.length) { console.error(wrong.map(w => "✗ " + w).join("\n")); process.exit(1); }
console.log(`check:version: ${version(sw)}, ${shell.length} files, all good`);
