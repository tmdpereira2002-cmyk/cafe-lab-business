// Café Lab Business service worker: keeps the app on the phone so it opens without internet.
// Pages and code (HTML, JS, CSS) come from the network first, so a fixed release reaches everyone on
// the next launch; after 3 seconds without an answer, or offline, the cached copy is used.
// Images and fonts are served from the cache and refreshed in the background.
// Bump VERSION on every release, and add every new file the app needs offline to SHELL.
const VERSION="azul63";const CACHE="clbiz-"+VERSION;
const SHELL=["./","./index.html","./app.js","./art.js","./cafe-plus.js","./app-extras.js","./keyboard.js","./theme.css","./biz.css","./icons.js","./library.js","./milk.js","./ui-kit.js","./config.js","./cloud.js","./manifest.webmanifest","./icon-v2-192.png","./icon-v2-512.png","./icon-v2-maskable-512.png","./apple-touch-icon.png","./favicon-48.png","./fonts.css","./fonts/bricolage-grotesque-latin-ext-wdth-normal.woff2","./fonts/bricolage-grotesque-latin-wdth-normal.woff2","./fonts/bricolage-grotesque-vietnamese-wdth-normal.woff2","./fonts/geist-mono-latin-ext-wght-normal.woff2","./fonts/geist-mono-latin-wght-normal.woff2","./fonts/instrument-sans-latin-ext-wght-normal.woff2","./fonts/instrument-sans-latin-wght-normal.woff2","./privacy.html","./terms.html","./processing-agreement.html","./contact.html","./licenses.html","./lib/decaf.js","./lib/history.js","./lib/learn.js","./lib/methods.js","./lib/preground.js","./lib/trad.js","./lib/words.js"];
const TIMEOUT=3000;
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("clbiz-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const isCode=u=>/\.(html|js|css|webmanifest)$/.test(u.pathname)||u.pathname.endsWith("/");
// network first: the fresh copy when it arrives within TIMEOUT, otherwise (or offline) the cached one
function networkFirst(e,c,key){
  const net=fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok&&r.type==="basic")c.put(key,r.clone());return r});
  const late=new Promise(res=>setTimeout(res,TIMEOUT,null));
  e.waitUntil(net.catch(()=>null));
  return Promise.race([net.catch(()=>null),late]).then(async r=>r||await c.match(key,{ignoreSearch:true})||await net.catch(()=>null)||new Response("Offline",{status:503,headers:{"content-type":"text/plain"}}));
}
// stale while revalidate: answer from the cache at once, refresh it in the background
async function cacheFirst(e,c){
  const hit=await c.match(e.request,{ignoreSearch:true});
  const net=fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok&&r.type==="basic")c.put(e.request,r.clone());return r}).catch(()=>null);
  if(hit){e.waitUntil(net);return hit}
  return (await net)||new Response("Offline",{status:503,headers:{"content-type":"text/plain"}});
}
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
  e.respondWith(caches.open(CACHE).then(c=>{
    // the app itself is cached as index.html; other pages (privacy, terms…) under their own address
    if(e.request.mode==="navigate")return networkFirst(e,c,/\/(index\.html)?$/.test(u.pathname)?"./index.html":u.origin+u.pathname);
    if(isCode(u))return networkFirst(e,c,e.request);
    return cacheFirst(e,c)}))});
