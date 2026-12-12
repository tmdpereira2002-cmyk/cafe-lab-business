/* Café Lab Business: small helpers that run right after app.js. */
/* older phones: pop-ups without <dialog> support */
(function(){if(typeof HTMLDialogElement!=="function"){document.documentElement.classList.add("noDialog");document.querySelectorAll("dialog").forEach(function(d){d.showModal=d.show=function(){d.setAttribute("open","")};d.close=function(){d.removeAttribute("open");d.dispatchEvent(new Event("close"))}})}})();
/* offline bar */
(function(){const T2=(en,nl,pt)=>{const l=(typeof S!=="undefined"&&S&&S.lang)||"en";return l==="nl"?nl:l==="pt"?pt:en};let bar=null;const upd=()=>{if(navigator.onLine){if(bar){bar.remove();bar=null}return}if(!bar){bar=document.createElement("div");bar.className="offBar";bar.setAttribute("role","status");document.body.prepend(bar)}bar.textContent=T2("Offline. Everything still works and saves on this device.","Offline. Alles werkt nog en wordt op dit apparaat bewaard.","Sem internet. Tudo continua a funcionar e a guardar neste aparelho.")};addEventListener("online",upd);addEventListener("offline",upd);document.addEventListener("click",()=>setTimeout(upd,0));upd()})();
/* Erase this app's data on this device. Every step is awaited (WebKit otherwise keeps the Firestore cache):
   sign out and stop Firestore, then delete this app's databases by name, then its storage keys. The Café Lab
   home app on the same site keeps its own data. */
window.clbErase=async function(){
 try{if(window.CLB&&window.CLB.wipeLocal)await Promise.race([window.CLB.wipeLocal(),new Promise(r=>setTimeout(r,10000))])}catch(e){}
 const del=n=>new Promise(res=>{try{const q=indexedDB.deleteDatabase(n);q.onsuccess=q.onerror=()=>res();q.onblocked=()=>setTimeout(res,1500)}catch(e){res()}});
 let names=[];try{if(indexedDB.databases)names=(await indexedDB.databases()).map(d=>d&&d.name).filter(Boolean)}catch(e){}
 const pid=(window.BICA_FIREBASE||{}).projectId,ours=new Set(names.filter(n=>n.indexOf("firestore/clb/")===0));if(pid)ours.add("firestore/clb/"+pid+"/main");
 for(const n of ours)await del(n);
 await del("firebase-heartbeat-database");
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
