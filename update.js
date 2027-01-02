/* Updates: the app is always one complete version, never a mix, and a new version arrives by itself.
   Shared by Café Lab and Café Lab Business: keep this file identical in both, and the first script on the page.
   sw.js downloads a new version as a whole and lets it wait. This file switches to it (one quick reload) when that disturbs nobody:
   - just after the app is opened or comes back, or while it is in the background,
   - never while a timer runs, a window is open, something is being read aloud, or something was typed or chosen.
   Otherwise a small bar offers "Update now". Closing the app also switches: the next start is the new version.
   The app tells what it is doing in window.updateHooks (pwa.js in Café Lab, app-extras.js in Business):
   busy() a timer or something else that must go on, keep() and restore(x) the page someone was on. */
(function(){
 if(!("serviceWorker"in navigator)||window.top!==window.self)return;
 try{if(window.Capacitor&&window.Capacitor.isNativePlatform())return}catch(e){}
 const me=document.currentScript.dataset,SW=navigator.serviceWorker,root=document.documentElement,wait=ms=>new Promise(ok=>setTimeout(ok,ms));
 let had=!!SW.controller;                   // a service worker gave us this page
 const whole=!!root.dataset.release;        // sw.js writes the version into the page it hands out
 const store={get(k){try{return sessionStorage.getItem(k)}catch(e){return null}},set(k,v){try{sessionStorage.setItem(k,v);return sessionStorage.getItem(k)===v}catch(e){return false}},del(k){try{sessionStorage.removeItem(k)}catch(e){}}};
 const TRY="updTry",KEEP="updKeep",SEEN="updSeen",FRESH=30000,AWAY=30*60000;
 const lang=()=>{let l="";if(document.readyState==="complete")l=root.lang;else try{l=JSON.parse(localStorage.getItem(me.store==="cafeWork"?"cafeWork:"+(localStorage.getItem("clbActive")||"guest"):me.store)||"{}").lang}catch(e){}
  l=String(l||navigator.language||"en").slice(0,2).toLowerCase();return l==="pt"||l==="nl"||l==="it"?l:"en"};
 const say=(en,pt,nl,it)=>({pt,nl,it})[lang()]||en;
 const hook=(k,...a)=>{try{return window.updateHooks&&window.updateHooks[k]&&window.updateHooks[k](...a)}catch(e){return undefined}};

 function cover(){if(document.getElementById("updCover"))return;const dark=root.dataset.theme==="dark"||root.dataset.theme!=="light"&&matchMedia("(prefers-color-scheme:dark)").matches,d=document.createElement("div");
  d.id="updCover";d.setAttribute("role","status");d.textContent=say("Updating "+me.app+"…","A atualizar o "+me.app+"…",me.app+" bijwerken…","Aggiornamento di "+me.app+"…");
  Object.assign(d.style,{position:"fixed",inset:"0",zIndex:"10000",display:"grid",placeItems:"center",padding:"24px",textAlign:"center",background:dark?"#14110f":"#f2f0ea",color:dark?"#f3efe8":"#1b1a17",font:"600 18px system-ui,sans-serif"});root.append(d)}

 // ---------- the new version
 let reg=null,wants=false,next=false,fails=0,lastCheck=0,gone=0;
 const reload=()=>{if(Date.now()-gone<4000)return;gone=Date.now();location.reload();setTimeout(reload,5000)}; // again if a browser let the first one pass
 const done=w=>new Promise(ok=>{const f=()=>{if(/installed|activated|redundant/.test(w.state)){w.removeEventListener("statechange",f);ok(w.state)}};w.addEventListener("statechange",f);f()});
 // Very rarely (after a download that failed) Safari starts the next one and then nothing happens, for as long as the browser runs.
 // A download that is only slow says that it has begun; one that hangs doesn't, and asking for it at another address starts it again.
 let again=false;
 const restart=()=>{if(again)return;again=true;SW.register("./sw.js?again=1").catch(()=>{})};
 const alive=w=>new Promise(ok=>{const c=new MessageChannel();c.port1.onmessage=e=>ok(e.data===true);setTimeout(()=>ok(false),3000);w.postMessage("alive",[c.port2])});
 async function hangs(w){await wait(10000);if(again||w.state!=="installing"||await alive(w)||w.state!=="installing")return;restart()}
 // The same, when Safari doesn't even show this page that a download has started: the website has another version, but nothing comes.
 // (sw.js makes the place for its files first, so a download that is only slow can be told apart.)
 async function lost(){const mine=root.dataset.release,quiet=()=>!next&&!wants&&!again&&reg&&!reg.installing&&!reg.waiting;if(!mine||!quiet())return;
  try{const v=/VERSION\s*=\s*"([^"]+)"/.exec(await(await fetch("./sw.js",{cache:"no-store"})).text());if(v&&v[1]!==mine&&!await newer()&&quiet())restart()}catch(e){/* offline */}}
 setTimeout(lost,14000);
 const known=new WeakSet();
 async function watch(w){if(known.has(w))return;known.add(w);hangs(w);if(await done(w)==="redundant"){if(!next&&++fails<=6){await wait(fails<3?2000:20000*fails);check(true)}return} // the download broke off: again later
  fails=0;if(reg.active&&reg.waiting)next=true;decide()}
 async function check(force){if(!reg||!force&&Date.now()-lastCheck<60000)return;lastCheck=Date.now();try{await reg.update();await wait(1500);await unseen()}catch(e){/* offline */}}
 // Safari sometimes has the new version saved but never shows it to a page that was just opening. Its saved files give it away.
 // A reloaded page does see it. Once per version, so this can never go round in circles.
 async function newer(){const mine=root.dataset.release,ks=await caches.keys(),own=ks.find(k=>k.endsWith("-"+mine));return own&&ks.find(k=>k!==own&&k.startsWith(own.slice(0,-mine.length)+"azul"))}
 async function unseen(){const mine=root.dataset.release;if(!mine||next||reg.installing||reg.waiting)return;
  const other=await newer();
  if(other&&await(await caches.open(other)).match("./index.html")&&store.get(SEEN)!==other&&store.set(SEEN,other)){next=true;decide()}}
 SW.addEventListener("controllerchange",()=>{if(wants)reload();else if(had)passed();had=true}); // had, not wants: another window switched, so this page is the old one
 // our own version taking over (its saved files are still there) is no news: another reload would only lose the place
 async function passed(){let ours=false;try{ours=whole&&(await caches.keys()).some(k=>k.endsWith("-"+root.dataset.release))}catch(e){}if(!ours){next=true;decide()}}
 function switchNow(){if(wants)return;wants=true;cover();const k=hook("keep");if(k!=null&&!store.get(KEEP))store.set(KEEP,JSON.stringify(k));
  if(reg&&reg.waiting){reg.waiting.postMessage("skipWaiting");setTimeout(reload,5000)}else reload()}
 // Browsers look for a new version by themselves when a page opens, but not always. So ask as well, a moment later:
 // two checks at the same moment can make Safari lose the download.
 // Registering waits behind a download that hangs, so after 3 seconds take what is already there.
 const there=wait(3000).then(()=>SW.getRegistration()).then(r=>r||new Promise(()=>{}));
 const started=Promise.race([SW.register("./sw.js"),there]).then(r=>{reg=r;r.addEventListener("updatefound",()=>r.installing&&watch(r.installing));
  if(r.installing)watch(r.installing);if(r.waiting&&r.active){next=true;decide()}if(whole)wait(2500).then(()=>{if(!r.installing&&!r.waiting)check(true)});return r});started.catch(()=>{});

 const soon=p=>Promise.race([p,wait(8000).then(()=>{throw new Error("slow")})]); // nobody waits behind the cover for ever
 // The new version, downloaded as a whole, or null when there is none. A download that breaks off gets more tries.
 // Safari can say "checked" a moment before it shows the new version, so look a little longer. sure: there is one, keep asking.
 async function newest(r,sure){const seen=async()=>{for(let i=0;i<8&&!r.installing&&!r.waiting;i++)await wait(300);return r.installing||r.waiting};
  for(let n=0,bad=0;n<8&&bad<3;n++){let w=await seen();if(!w){try{await soon(r.update())}catch(e){if(!sure)throw e}w=await seen()}
   if(w){if(await done(w)!=="redundant")return w;bad++}else if(!sure)return null}
  return null}

 // ---------- a page from a service worker that still mixed files (before azul-55 and azul62): wait for the whole version, then open it
 if(whole)store.del(TRY);
 else if(had&&mixed())return;
 function mixed(){if(navigator.onLine===false||store.get(TRY)||!store.set(TRY,"1"))return false;
  window.stop();cover();wants=true;
  (async()=>{try{const r=await soon(started),w=await Promise.race([newest(r,true),wait(45000)]);if(w){w.postMessage("skipWaiting");await wait(5000)}}catch(e){/* no connection: open what there is */}
   reload()})();return true}

 // ---------- is this a good moment?
 let typed=false,tapped=false,down=0,since=Date.now(),hiddenAt=0;
 const NAV="nav,#updBar";
 const act=e=>{const t=e.target;if(!e.isTrusted||!(t instanceof Element)||t.closest(NAV))return;tapped=true;if(e.type!=="click"||t.closest("form,label,select,input,textarea,[aria-pressed]"))typed=true};
 for(const n of ["input","change","click"])document.addEventListener(n,act,true);
 // a finger on the screen: not now (some phones never say that it left, so it counts for 8 seconds at most)
 for(const n of ["touchstart","pointerdown"])addEventListener(n,()=>{down=Date.now()},{capture:true,passive:true});
 for(const n of ["touchend","touchcancel","pointerup","pointercancel"])addEventListener(n,()=>{down=0},{capture:true,passive:true});
 const ready=()=>!!window[me.ready],talking=()=>{try{return speechSynthesis.speaking}catch(e){return false}};
 const occupied=()=>!!hook("busy")||!!document.querySelector("dialog[open]")||talking();
 let bar=null;
 function offer(on){if(!on){if(bar)bar.hidden=true;return}
  if(!bar){bar=document.createElement("div");bar.id="updBar";bar.className="undoBar";bar.setAttribute("role","status");bar.setAttribute("translate","no");
   Object.assign(bar.style,{position:"fixed",left:"12px",right:"12px",margin:"0 auto",width:"fit-content",maxWidth:"520px",transform:"none",bottom:"calc(104px + env(safe-area-inset-bottom,0px))",zIndex:"40",alignItems:"center",gap:"12px",background:"var(--ink)",color:"var(--bg)",padding:"8px 8px 8px 16px",borderRadius:"16px",font:"600 15px/1.35 var(--body,system-ui)",boxShadow:"0 8px 24px rgba(20,12,6,.3)"});
   const t=document.createElement("span"),b=document.createElement("button");b.type="button";let sure=false;
   Object.assign(b.style,{flex:"none",minHeight:"44px",padding:"0 16px",border:"0",borderRadius:"12px",background:"var(--bg)",color:"var(--ink)",font:"inherit",cursor:"pointer"});
   t.textContent=say("A new version is ready.","Há uma nova versão pronta.","Er is een nieuwe versie klaar.","È pronta una nuova versione.");b.textContent=say("Update now","Atualizar","Nu bijwerken","Aggiorna ora");
   b.addEventListener("click",()=>{if(typed&&!sure){sure=true;t.textContent=say("Anything you typed but didn't save will be lost.","O que escreveste e não guardaste perde-se.","Wat je hebt getypt en niet bewaard, gaat verloren.","Quello che hai scritto e non salvato andrà perso.");b.textContent=say("Update anyway","Atualizar mesmo assim","Toch bijwerken","Aggiorna comunque");return}switchNow()});
   bar.append(t,b);document.body.append(bar)}
  bar.hidden=false;bar.style.display="flex"}
 function decide(){if(reg&&reg.installing)watch(reg.installing);if(reg&&reg.active&&reg.waiting)next=true; // looked at every second: Safari can list it a moment after it says "installed"
  if(!next||wants||document.readyState!=="complete")return;
  if(!ready())return switchNow();           // this version doesn't start: the new one may
  if(Date.now()-down<8000)return;const busy=occupied();
  if(!busy&&!typed&&!tapped&&(document.hidden||Date.now()-since<FRESH))return switchNow();
  offer(!busy);if(bar&&bar.hidden)bar.style.display="none"}
 setInterval(decide,1000);setInterval(()=>{if(!document.hidden&&!next)check()},300000);
 setTimeout(()=>{if(!next&&reg&&!reg.installing)check(true)},20000); // Safari can drop a finished download: ask once more
 addEventListener("online",()=>check());
 document.addEventListener("visibilitychange",()=>{if(document.hidden){hiddenAt=Date.now();decide();return}
  since=Date.now();if(hiddenAt&&since-hiddenAt>AWAY)tapped=false;check();decide()}); // back after half an hour: only what was typed still counts

 // ---------- after opening
 // a page that fills up a moment later is too short to scroll at once: try again for 3 seconds, unless a finger gets there first
 // the same place as before the update, held for 3 s: Safari sometimes jumps back to the top a moment later. Any touch, scroll or key ends it
 async function settle(y){let own=false;const stop=()=>{own=true},kinds=["pointerdown","touchstart","wheel","keydown"];for(const k of kinds)addEventListener(k,stop,{capture:true,passive:true});
  for(let i=0;i<15&&!own&&!tapped&&!down;i++){await wait(200);if(!own&&!tapped&&!down&&Math.abs(scrollY-y)>4)scrollTo({top:y,behavior:"instant"})}
  for(const k of kinds)removeEventListener(k,stop,{capture:true})}
 addEventListener("load",()=>setTimeout(async()=>{
  if(ready()){store.del("startAgain");let k=store.get(KEEP);store.del(KEEP);if(k)try{k=JSON.parse(k);hook("restore",k);settle(+k.y||0)}catch(e){}decide();return}
  // it didn't start: look for a new version and open again, once. After that the rescue screen offers a way out.
  if(navigator.onLine===false||store.get("startAgain")||!store.set("startAgain","1"))return;
  cover();try{const r=await soon(started),w=await Promise.race([newest(r),wait(20000)]);if(w){wants=true;w.postMessage("skipWaiting");await wait(1500)}}catch(e){/* no service worker */}
  reload()},0));
})();
