/* Café Lab Business: small helpers that run right after app.js. */
/* older phones: pop-ups without <dialog> support */
(function(){if(typeof HTMLDialogElement!=="function"){document.documentElement.classList.add("noDialog");document.querySelectorAll("dialog").forEach(function(d){d.showModal=d.show=function(){d.setAttribute("open","")};d.close=function(){d.removeAttribute("open");d.dispatchEvent(new Event("close"))}})}})();
/* offline bar */
(function(){const T2=(en,nl,pt)=>{const l=(typeof S!=="undefined"&&S&&S.lang)||"en";return l==="nl"?nl:l==="pt"?pt:en};let bar=null;const upd=()=>{if(navigator.onLine){if(bar){bar.remove();bar=null}return}if(!bar){bar=document.createElement("div");bar.className="offBar";bar.setAttribute("role","status");document.body.prepend(bar)}bar.textContent=T2("Offline. Everything still works and saves on this device.","Offline. Alles werkt nog en wordt op dit apparaat bewaard.","Sem internet. Tudo continua a funcionar e a guardar neste aparelho.")};addEventListener("online",upd);addEventListener("offline",upd);document.addEventListener("click",()=>setTimeout(upd,0));upd()})();
/* update notice: when a new version of the app takes over this open page, offer a reload */
(function(){if(!("serviceWorker"in navigator))return;const had=!!navigator.serviceWorker.controller;let shown=false;
 const T2=(en,nl,pt)=>{const l=(typeof S!=="undefined"&&S&&S.lang)||"en";return l==="nl"?nl:l==="pt"?pt:en};
 navigator.serviceWorker.addEventListener("controllerchange",()=>{if(!had||shown)return;shown=true;
  const bar=document.createElement("div");bar.className="undoBar updBar";bar.setAttribute("role","status");
  const t=document.createElement("span");t.textContent=T2("A new version of Café Lab Business is ready.","Er is een nieuwe versie van Café Lab Business.","Há uma nova versão do Café Lab Business.");
  const b=document.createElement("button");b.type="button";b.textContent=T2("Reload","Vernieuwen","Recarregar");b.addEventListener("click",()=>location.reload());
  bar.append(t,b);document.body.appendChild(bar)})})();
