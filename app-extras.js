/* Café Lab Business: small helpers that run right after app.js. */
/* older phones: pop-ups without <dialog> support */
(function(){if(typeof HTMLDialogElement!=="function"){document.documentElement.classList.add("noDialog");document.querySelectorAll("dialog").forEach(function(d){d.showModal=d.show=function(){d.setAttribute("open","")};d.close=function(){d.removeAttribute("open");d.dispatchEvent(new Event("close"))}})}})();
/* for update.js (it also registers sw.js): a running shot timer goes on, and the example café is never thrown away */
window.updateHooks={busy:()=>!!shotT||DEMO,keep:()=>({y:scrollY}),restore:x=>scrollTo({top:+x.y||0,behavior:"instant"})};
/* offline bar */
(function(){const T2=(en,nl,pt)=>{const l=(typeof S!=="undefined"&&S&&S.lang)||"en";return l==="nl"?nl:l==="pt"?pt:XL.tx(l,en)};let bar=null;const upd=()=>{if(navigator.onLine){if(bar){bar.remove();bar=null}return}if(!bar){bar=document.createElement("div");bar.className="offBar";bar.setAttribute("role","status");document.body.prepend(bar)}bar.textContent=T2("Offline. Everything still works and saves on this device.","Offline. Alles werkt nog en wordt op dit apparaat bewaard.","Sem internet. Tudo continua a funcionar e a guardar neste aparelho.")};addEventListener("online",upd);addEventListener("offline",upd);document.addEventListener("click",()=>setTimeout(upd,0));upd()})();
/* Erase this app's data on this device. Every step is awaited (WebKit otherwise keeps the Firestore cache):
   sign out and stop Firestore, then delete this app's databases by name, then its storage keys. The Café Lab
   home app on the same site keeps its own data. */
window.clbErase=async function(){
 try{if(window.CLB&&window.CLB.wipeLocal)await Promise.race([window.CLB.wipeLocal(),new Promise(r=>setTimeout(r,10000))])}catch(e){}
 const del=n=>new Promise(res=>{try{const q=indexedDB.deleteDatabase(n);q.onsuccess=q.onerror=()=>res();q.onblocked=()=>setTimeout(res,1500)}catch(e){res()}});
 let names=[];try{if(indexedDB.databases)names=(await indexedDB.databases()).map(d=>d&&d.name).filter(Boolean)}catch(e){}
 const pid=(window.BICA_FIREBASE||{}).projectId,ours=new Set(names.filter(n=>n.indexOf("firestore/clb/")===0));if(pid)ours.add("firestore/clb/"+pid+"/main");
 for(const n of ours)await del(n);
 // (firebase-heartbeat-database is shared with the home app and holds no café data: leave it)
 // the sign-in store is shared with the home app: remove this app's entries, and the store itself once it is empty
 const left=await new Promise(res=>{let q;try{q=indexedDB.open("firebaseLocalStorageDb")}catch(e){return res(-1)}
  q.onupgradeneeded=()=>{try{q.transaction.abort()}catch(e){}};q.onerror=q.onblocked=()=>res(-1);
  q.onsuccess=()=>{const db=q.result;if(!db.objectStoreNames.contains("firebaseLocalStorage")){db.close();return res(0)}
   const tx=db.transaction("firebaseLocalStorage","readwrite"),st=tx.objectStore("firebaseLocalStorage"),r=st.getAllKeys();let n=0;
   r.onsuccess=()=>{(r.result||[]).forEach(k=>{if(/:clb$/.test(String(k)))st.delete(k);else n++})};
   tx.oncomplete=()=>{db.close();res(n)};tx.onerror=tx.onabort=()=>{db.close();res(-1)}}});
 if(left===0)await del("firebaseLocalStorageDb");
 try{Object.keys(localStorage).forEach(k=>{if(/^(clb|cafeWork|cafeLabBusiness)/.test(k)||(/^firestore_/.test(k)&&k.indexOf("clb")>=0))localStorage.removeItem(k)})}catch(e){}
 try{sessionStorage.removeItem("clbNote")}catch(e){}
};
/* If the app couldn't start (for example because data saved on this device is damaged), offer a way out. */
(function(){if(window.__clbOK||window.top!==window.self)return;
 const l=String(navigator.language||"en").slice(0,2).toLowerCase(),T2=(en,nl,pt,it)=>l==="nl"?nl:l==="pt"?pt:l==="it"?it:en;
 const box=document.createElement("div");box.className="panel";box.id="startFail";box.setAttribute("role","alert");box.style.margin="16px";
 const h=document.createElement("h2");h.textContent=T2("Café Lab Business couldn't start","Café Lab Business kon niet starten","O Café Lab Business não conseguiu arrancar","Café Lab Business non è riuscita ad avviarsi");
 const p=document.createElement("p");p.textContent=T2("Some data saved on this device may be damaged. Erasing it fixes this: your café stays safe in your account and comes back when you sign in again.","Er zijn misschien beschadigde gegevens op dit apparaat bewaard. Wis ze om dit op te lossen: je café blijft veilig in je account en komt terug als je opnieuw inlogt.","Alguns dados guardados neste aparelho podem estar danificados. Apagá-los resolve isto: o teu café fica seguro na tua conta e volta quando entrares outra vez.","Alcuni dati salvati su questo dispositivo potrebbero essere danneggiati. Cancellarli risolve il problema: il tuo locale resta al sicuro nel tuo account e torna quando accedi di nuovo.");
 const b=document.createElement("button");b.type="button";b.className="btn";b.id="startErase";b.textContent=T2("Erase data on this device","Gegevens op dit apparaat wissen","Apagar os dados deste aparelho","Cancella i dati su questo dispositivo");
 b.addEventListener("click",async()=>{b.disabled=true;try{await window.clbErase()}catch(e){}location.reload()});
 const r=document.createElement("button");r.type="button";r.className="ghost";r.textContent=T2("Try again","Opnieuw proberen","Tentar outra vez","Riprova");r.addEventListener("click",()=>location.reload());
 const row=document.createElement("div");row.className="row";row.append(b,r);box.append(h,p,row);
 const gate=document.getElementById("loginGate");if(gate)gate.remove();document.body.classList.remove("gated");document.body.prepend(box)})();
