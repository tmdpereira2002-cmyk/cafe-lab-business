// Café Lab Business service worker: keeps the app on the phone so it opens at once and without internet.
// A version is saved as a whole and used as a whole: every file comes from the same release, never a mix of old and new.
// So a change only reaches phones when VERSION goes up. Bump it on every release (npm run check:version, also run by GitHub),
// and add every new file the app needs offline to SHELL.
const VERSION="azul76";const CACHE="clbiz-"+VERSION;
const SHELL=["./index.html","./update.js","./lang.js","./lang/it.js","./app.js","./art.js","./cafe-plus.js","./lock.js","./app-extras.js","./keyboard.js","./theme.css","./biz.css","./icons.js","./library.js","./milk.js","./ui-kit.js","./config.js","./cloud.js","./manifest.webmanifest","./icon-v2-192.png","./icon-v2-512.png","./icon-v2-maskable-512.png","./apple-touch-icon.png","./favicon-48.png","./fonts.css","./fonts/bricolage-grotesque-latin-ext-wdth-normal.woff2","./fonts/bricolage-grotesque-latin-wdth-normal.woff2","./fonts/bricolage-grotesque-vietnamese-wdth-normal.woff2","./fonts/geist-mono-latin-ext-wght-normal.woff2","./fonts/geist-mono-latin-wght-normal.woff2","./fonts/instrument-sans-latin-ext-wght-normal.woff2","./fonts/instrument-sans-latin-wght-normal.woff2","./privacy.html","./terms.html","./processing-agreement.html","./contact.html","./licenses.html","./lib/decaf.js","./lib/history.js","./lib/learn.js","./lib/methods.js","./lib/preground.js","./lib/trad.js","./lib/words.js"];
self.addEventListener("install",e=>{e.waitUntil(install())});
// Get the whole version first, then save it. The ?v= makes the web server hand out this version, not a copy it kept of an older one.
// One missing file fails the install, and the phone simply stays on the version it has.
// a request that gets no answer is asked once more: Safari can leave one hanging, and the download would never end
async function get(u){for(const ms of [10000,90000]){const a=new AbortController(),t=setTimeout(()=>a.abort(),ms);
  try{return await fetch(new Request(u,{cache:"reload",signal:a.signal}))}catch(e){if(!a.signal.aborted||ms>10000)throw e}finally{clearTimeout(t)}}}
let begun=false;
async function install(){
  const had=await (await caches.open(CACHE)).match("./index.html"); // the same version once more: keep what is there
  try{await fill()}catch(x){if(!had)await caches.delete(CACHE);throw x}}
async function fill(){
  const c=await caches.open(CACHE);begun=true; // first, so update.js can see that the download has begun
  const got=await Promise.all(SHELL.map(async u=>{const r=await get(u+"?v="+VERSION);if(!r.ok)throw new Error(u+" "+r.status);return [u,u==="./index.html"?await stamp(r):r]}));
  await Promise.all(got.slice(1).map(([u,r])=>c.put(u,r)));await c.put(...got[0])} // the page itself last: when it is there, everything is
// The page carries its version, so update.js knows that all its files belong together. Scripts and styles get it in their address too:
// Safari can otherwise take an older one with the same name from its own memory, without asking here.
const stamp=async r=>new Response((await r.text()).replace("<html",`<html data-release="${VERSION}"`).replace(/(<script\b[^>]*? src="|<link rel="stylesheet" href=")([\w.\/-]+\.(?:js|css))"/g,`$1$2?v=${VERSION}"`),{headers:{"content-type":"text/html; charset=utf-8"}});
// No skipWaiting here: update.js asks for it at a moment that disturbs nobody. Until then an open page keeps its own files.
self.addEventListener("message",e=>{if(e.data==="skipWaiting")e.waitUntil(self.skipWaiting());if(e.data==="alive"&&e.ports[0])e.ports[0].postMessage(begun)});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("clbiz-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
let filling=null;
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
  e.respondWith((async()=>{const c=await caches.open(CACHE),nav=e.request.mode==="navigate",scope=new URL(self.registration.scope).pathname,isApp=u.pathname===scope||u.pathname===scope+"index.html";
    const hit=await c.match(nav&&isApp?"./index.html":e.request,{ignoreSearch:true});if(hit)return hit;
    // the browser cleared the saved files: use the network now, and save the whole version again
    if(nav&&isApp&&!filling){filling=fill().catch(()=>{}).finally(()=>{filling=null});e.waitUntil(filling)}
    try{const r=await fetch(e.request,{cache:"no-cache"});return nav&&isApp&&r.ok?await stamp(r):r}
    catch(x){return (nav&&await c.match("./index.html"))||new Response("Offline",{status:503,headers:{"content-type":"text/plain"}})}})())});
